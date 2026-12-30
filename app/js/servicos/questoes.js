/* Resolução de questões: tentativas, caderno automático de erros, marcações, avaliação final e domínio.
   Regra do caderno de erros (prompt mestre §8): toda questão errada entra no caderno com o assunto
   do edital; ela é considerada "superada" depois de 2 acertos seguidos. */
(function () {
  "use strict";
  const { db, util, datas } = TJSP;
  const S = TJSP.servicos;
  const ACERTOS_PARA_SUPERAR = 2;

  const questoes = {
    ACERTOS_PARA_SUPERAR,

    /** contexto: { origem: "capitulo" | "banco" | "avaliacao" | "caderno" | "simulado", ref?: string, segundos?: number } */
    async responder(q, resposta, contexto = {}) {
      const hoje = datas.hoje();
      const agora = util.agoraISO();
      const acertou = resposta === q.correta;
      await db.put("tentativas", {
        questaoId: q.id, capitulo: q.capitulo, disciplina: q.disciplina || S.conteudo.catalogo(q.capitulo)?.disciplina,
        topicos: q.topicosEdital, resposta, correta: q.correta, acertou, data: hoje, momento: agora,
        origem: contexto.origem || "banco", ref: contexto.ref || null, segundos: contexto.segundos ?? null,
      });

      const registro = await db.get("cadernoErros", q.id);
      if (!acertou) {
        await db.put("cadernoErros", {
          id: q.id, capitulo: q.capitulo, disciplina: S.conteudo.catalogo(q.capitulo)?.disciplina,
          topicos: q.topicosEdital, assunto: q.assunto, subassunto: q.subassunto,
          primeiraData: registro?.primeiraData || hoje, ultimaData: hoje, erros: (registro?.erros || 0) + 1,
          acertosSeguidos: 0, status: "aberto", ultimaResposta: resposta, nota: registro?.nota || "", atualizadoEm: agora,
        });
      } else if (registro && registro.status !== "superado") {
        const seguidos = (registro.acertosSeguidos || 0) + 1;
        await db.put("cadernoErros", {
          ...registro, acertosSeguidos: seguidos, status: seguidos >= ACERTOS_PARA_SUPERAR ? "superado" : "revisando", atualizadoEm: agora,
        });
      }
      return acertou;
    },

    async tentativas() {
      return db.todos("tentativas");
    },

    /** Situação de cada questão a partir da última tentativa: "nunca" | "acertou" | "errou". */
    async situacoes() {
      const mapa = new Map();
      for (const t of (await db.todos("tentativas")).sort((a, b) => (a.momento < b.momento ? -1 : 1))) mapa.set(t.questaoId, t.acertou ? "acertou" : "errou");
      return mapa;
    },

    async estatisticas() {
      const tents = await db.todos("tentativas");
      const porDisciplina = new Map();
      for (const t of tents) {
        const d = porDisciplina.get(t.disciplina) || { total: 0, acertos: 0 };
        d.total += 1;
        d.acertos += t.acertou ? 1 : 0;
        porDisciplina.set(t.disciplina, d);
      }
      const acertos = tents.filter((t) => t.acertou).length;
      return { total: tents.length, acertos, pct: tents.length ? Math.round((acertos / tents.length) * 100) : null, porDisciplina };
    },

    // Caderno de erros
    async caderno() {
      return (await db.todos("cadernoErros")).sort((a, b) => (a.ultimaData < b.ultimaData ? 1 : -1));
    },
    async anotarErro(id, nota) {
      const r = await db.get("cadernoErros", id);
      if (r) await db.put("cadernoErros", { ...r, nota, atualizadoEm: util.agoraISO() });
    },
    async contarErrosAbertos() {
      return (await db.todos("cadernoErros")).filter((e) => e.status !== "superado").length;
    },

    // Marcações (difícil + anotação); favoritas ficam em S.favoritos
    async marca(id) {
      return (await db.get("marcasQuestao", id)) || { id, dificil: false, anotacao: "" };
    },
    async alternarDificil(id) {
      const m = await questoes.marca(id);
      const nova = { ...m, dificil: !m.dificil, atualizadoEm: util.agoraISO() };
      await db.put("marcasQuestao", nova);
      return nova.dificil;
    },
    async marcas() {
      return new Map((await db.todos("marcasQuestao")).map((m) => [m.id, m]));
    },

    // Exercícios de fixação (resultado guardado no progresso do capítulo)
    async registrarExercicio(capituloId, exercicioId, acertou) {
      const prog = (await db.get("progressoCapitulo", capituloId)) || { id: capituloId, concluido: false, dominado: false };
      const exercicios = { ...(prog.exercicios || {}), [exercicioId]: { acertou, data: datas.hoje() } };
      await db.put("progressoCapitulo", { ...prog, exercicios, atualizadoEm: util.agoraISO() });
    },

    /** Avaliação final: registra o resultado e marca o capítulo como dominado se atingir o critério. */
    async registrarAvaliacao(capitulo, acertos, total) {
      const minimo = capitulo.secoes.avaliacaoFinal.acertoMinimo;
      const aprovado = total > 0 && acertos / total >= minimo;
      const prog = (await db.get("progressoCapitulo", capitulo.id)) || { id: capitulo.id, concluido: false, dominado: false };
      const avaliacoes = [...(prog.avaliacoes || []), { data: datas.hoje(), acertos, total, aprovado }];
      await db.put("progressoCapitulo", {
        ...prog, avaliacoes, dominado: prog.dominado || aprovado, dominadoEm: prog.dominadoEm || (aprovado ? datas.hoje() : null), atualizadoEm: util.agoraISO(),
      });
      await S.historico.registrar("avaliacao-final",
        `Avaliação final de "${capitulo.titulo}": ${acertos} de ${total} acertos${aprovado ? " — conteúdo dominado" : ""}.`, { capitulo: capitulo.id, acertos, total });
      return aprovado;
    },
  };

  S.questoes = questoes;
})();
