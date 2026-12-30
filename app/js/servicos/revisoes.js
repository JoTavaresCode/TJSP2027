/* Revisões programadas (D+1, D+7, D+15, D+30) e a fila priorizada do "Revisar hoje".
   Prioridade (prompt mestre §10, na ordem): 1) baixo desempenho, 2) questões erradas,
   3) assunto não dominado, 4) proximidade da data de revisão. */
(function () {
  "use strict";
  const { db, util, datas } = TJSP;
  const S = TJSP.servicos;

  const INTERVALOS = [1, 7, 15, 30];
  const DIAS_EM_BREVE = 2;

  const capitulo = (id) => TJSP.dados.obter("biblioteca").capitulos.find((c) => c.id === id);

  async function contexto() {
    const [tentativas, erros, progresso] = await Promise.all([
      db.todos("tentativas"), db.todos("cadernoErros"), db.todos("progressoCapitulo"),
    ]);
    return { tentativas, erros, progresso: new Map(progresso.map((p) => [p.id, p])) };
  }

  function avaliar(rev, ctx, hoje) {
    const tents = ctx.tentativas.filter((t) => t.capitulo === rev.ref);
    const acerto = tents.length ? tents.filter((t) => t.acertou).length / tents.length : null;
    const errosAbertos = ctx.erros.filter((e) => e.capitulo === rev.ref && e.status !== "superado").length;
    const dominado = !!ctx.progresso.get(rev.ref)?.dominado;
    const atraso = Math.max(0, datas.diasEntre(rev.dataPrevista, hoje));
    const faltam = Math.max(0, datas.diasEntre(hoje, rev.dataPrevista));

    let pontos = 0;
    const motivos = [];
    if (acerto !== null) {
      pontos += 40 * (1 - acerto);
      if (acerto < 0.7) motivos.push(`acerto de ${Math.round(acerto * 100)}% neste capítulo`);
    }
    if (errosAbertos) {
      pontos += Math.min(25, errosAbertos * 8);
      motivos.push(util.plural(errosAbertos, "questão errada pendente", "questões erradas pendentes"));
    }
    if (!dominado) {
      pontos += 20;
      motivos.push("conteúdo ainda não dominado");
    }
    if (atraso) {
      pontos += Math.min(15, atraso * 1.5);
      motivos.push(`atrasada há ${util.plural(atraso, "dia")}`);
    } else if (faltam === 0) {
      pontos += 10;
      motivos.push("prevista para hoje");
    } else {
      pontos = pontos * 0.5 + (DIAS_EM_BREVE - faltam + 1) * 2;
      motivos.push(`vence em ${util.plural(faltam, "dia")}`);
    }
    return { ...rev, capitulo: capitulo(rev.ref), pontos: Math.round(pontos), motivos, atraso, faltam };
  }

  const revisoes = {
    INTERVALOS,

    async agendar(capitulos, base, origemSessao) {
      const agora = util.agoraISO();
      const novas = [];
      for (const cap of capitulos) {
        INTERVALOS.forEach((dias, i) => {
          novas.push({
            id: `${cap}-R${i + 1}`, tipo: "capitulo", ref: cap, numero: i + 1,
            dataPrevista: datas.somarDias(base, dias), status: "pendente", origemSessao, criadoEm: agora, atualizadoEm: agora,
          });
        });
      }
      await db.putVarios("revisoes", novas);
    },

    async removerDaSessao(sessaoId) {
      const ids = (await db.todos("revisoes")).filter((r) => r.origemSessao === sessaoId && r.status === "pendente").map((r) => r.id);
      await db.apagarVarios("revisoes", ids);
    },

    /** Fila do "Revisar hoje": vencidas (até hoje) e em breve (próximos 2 dias), por prioridade. */
    async fila() {
      const hoje = datas.hoje();
      const limite = datas.somarDias(hoje, DIAS_EM_BREVE);
      const pendentes = (await db.todos("revisoes")).filter((r) => r.status === "pendente" && r.dataPrevista <= limite);
      const ctx = await contexto();
      const avaliadas = pendentes.map((r) => avaliar(r, ctx, hoje)).sort((a, b) => b.pontos - a.pontos || (a.dataPrevista < b.dataPrevista ? -1 : 1));
      return {
        hoje: avaliadas.filter((r) => r.dataPrevista <= hoje),
        emBreve: avaliadas.filter((r) => r.dataPrevista > hoje),
      };
    },

    async proximas(limite = 5) {
      const hoje = datas.hoje();
      return (await db.todos("revisoes"))
        .filter((r) => r.status === "pendente" && r.dataPrevista > datas.somarDias(hoje, DIAS_EM_BREVE))
        .sort((a, b) => (a.dataPrevista < b.dataPrevista ? -1 : 1))
        .slice(0, limite)
        .map((r) => ({ ...r, capitulo: capitulo(r.ref) }));
    },

    async contarAtrasadas() {
      const hoje = datas.hoje();
      return (await db.todos("revisoes")).filter((r) => r.status === "pendente" && r.dataPrevista < hoje).length;
    },

    /** resultado: "bem" | "parcial" | "nao". "Não lembrei" cria uma revisão extra no dia seguinte. */
    async concluir(id, resultado) {
      const r = await db.get("revisoes", id);
      if (!r || r.status !== "pendente") throw new Error("Revisão não encontrada.");
      const hoje = datas.hoje();
      const agora = util.agoraISO();
      await db.put("revisoes", { ...r, status: "feita", concluidaEm: hoje, resultado, atualizadoEm: agora });
      if (resultado === "nao") {
        await db.put("revisoes", {
          id: `${r.ref}-X${Date.now()}`, tipo: r.tipo, ref: r.ref, numero: "extra",
          dataPrevista: datas.somarDias(hoje, 1), status: "pendente", origemSessao: r.origemSessao, criadoEm: agora, atualizadoEm: agora,
        });
      }
      const rotulo = { bem: "lembrei bem", parcial: "lembrei em parte", nao: "não lembrei" }[resultado];
      const titulo = capitulo(r.ref)?.titulo || r.ref;
      await S.historico.registrar("revisao-feita", `Revisão ${r.numero} de "${titulo}": ${rotulo}.`, { id, resultado });
    },
  };

  S.revisoes = revisoes;
})();
