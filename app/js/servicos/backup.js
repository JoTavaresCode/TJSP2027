/* Backup e restauração dos dados da aluna em arquivo JSON (prompt mestre §13; arquitetura §7.8). */
(function () {
  "use strict";
  const { db, util, datas } = TJSP;
  const S = TJSP.servicos;
  const APP = "tjsp-aprovacao-2027";

  function baixarArquivo(nome, texto) {
    const blob = new Blob([texto], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = util.h("a", { href: url, download: nome });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function resumir(stores) {
    const sessoes = stores.planoSessoes || [];
    return {
      sessoes: sessoes.length,
      concluidas: sessoes.filter((s) => s.status === "concluida").length,
      registrosEstudo: (stores.registrosEstudo || []).length,
      tentativas: (stores.tentativas || []).length,
      redacoes: (stores.redacoes || []).length,
      revisoes: (stores.revisoes || []).length,
      historico: (stores.historico || []).length,
    };
  }

  const backup = {
    async gerar() {
      const stores = await db.exportarTudo();
      return {
        app: APP,
        versaoApp: TJSP.versao,
        versaoEsquema: db.VERSAO,
        exportadoEm: util.agoraISO(),
        soma: util.fnv1a(JSON.stringify(stores)),
        stores,
      };
    },

    async exportar(prefixo = "tjsp2027-backup") {
      const pacote = await backup.gerar();
      baixarArquivo(`${prefixo}-${datas.hoje()}.json`, JSON.stringify(pacote, null, 1));
      await S.perfil.definirConfig("ultimoBackup", util.agoraISO());
      await S.historico.registrar("backup-exportado", "Backup exportado para arquivo JSON.");
      return pacote;
    },

    /** Lê e valida um arquivo de backup. Não altera nada. */
    async ler(arquivo) {
      let pacote;
      try {
        pacote = JSON.parse(await arquivo.text());
      } catch {
        throw new Error("O arquivo não é um JSON válido.");
      }
      if (!pacote || pacote.app !== APP || typeof pacote.stores !== "object")
        throw new Error("Este arquivo não é um backup do TJSP Aprovação 2027.");
      if (pacote.versaoEsquema > db.VERSAO)
        throw new Error("Este backup foi gerado por uma versão mais nova da plataforma. Atualize a plataforma antes de importar.");
      if (util.fnv1a(JSON.stringify(pacote.stores)) !== pacote.soma)
        throw new Error("A soma de verificação não confere: o arquivo pode estar corrompido ou ter sido editado.");
      const desconhecidas = Object.keys(pacote.stores).filter((s) => !db.STORES.includes(s));
      if (desconhecidas.length) throw new Error(`O backup contém dados desconhecidos: ${desconhecidas.join(", ")}.`);
      return { pacote, resumo: resumir(pacote.stores) };
    },

    /** modo: "substituir" (com cópia de segurança automática antes) ou "mesclar". */
    async aplicar(pacote, modo) {
      if (modo === "substituir") {
        await backup.exportar("tjsp2027-antes-da-restauracao");
        await db.substituirTudo(pacote.stores);
      } else {
        for (const store of db.STORES) {
          const entrada = pacote.stores[store] || [];
          if (!entrada.length) continue;
          const atuais = await db.todos(store);
          if (db.AUTO_INCREMENTO.includes(store)) {
            // Registros de log: acrescenta apenas os que ainda não existem (comparação pelo conteúdo).
            const assinatura = (r) => { const { id, ...resto } = r; return JSON.stringify(resto); };
            const existentes = new Set(atuais.map(assinatura));
            const novos = entrada.filter((r) => !existentes.has(assinatura(r))).map(({ id, ...resto }) => resto);
            await db.putVarios(store, novos);
          } else {
            // Demais: em conflito, prevalece o registro alterado mais recentemente.
            const porId = new Map(atuais.map((r) => [r.id, r]));
            const vencedores = entrada.filter((r) => {
              const atual = porId.get(r.id);
              return !atual || (r.atualizadoEm || "") > (atual.atualizadoEm || "");
            });
            await db.putVarios(store, vencedores);
          }
        }
      }
      await S.historico.registrar("backup-importado", `Backup de ${datas.dataHora(pacote.exportadoEm)} importado (modo: ${modo}).`);
    },

    async diasDesdeUltimo() {
      const ultimo = await S.perfil.config("ultimoBackup");
      if (!ultimo) return null;
      return Math.floor((Date.now() - new Date(ultimo).getTime()) / 86400000);
    },
  };

  S.backup = backup;
})();
