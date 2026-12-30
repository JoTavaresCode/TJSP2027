/* Cronograma: criação a partir do plano-base, conclusão, atrasos, reprogramação e recálculo.
   Regras (docs/05-validacao-da-arquitetura.md §3):
   - uma sessão = um dia de estudo (nunca mais de uma sessão por dia);
   - sessões concluídas nunca mudam de data (histórico preservado);
   - o recálculo mantém a ordem pedagógica e, se faltar espaço, lista o que não coube antes de aplicar. */
(function () {
  "use strict";
  const { db, util, datas } = TJSP;
  const S = TJSP.servicos;

  const plano = () => TJSP.dados.obter("cronograma");
  const edital = () => TJSP.dados.obter("edital");

  const ehEstudo = (s) => s.tipo !== "descanso";
  const ehAberta = (s) => s.status === "pendente" || s.status === "atrasada";
  const chaveData = (s) => s.data || s.dataOriginal;
  const ordenar = (a, b) => (chaveData(a) < chaveData(b) ? -1 : chaveData(a) > chaveData(b) ? 1 : a.id < b.id ? -1 : 1);

  function disciplinaEliminatoria(id) {
    const d = edital().disciplinas.find((x) => x.id === id);
    return !!(d && d.eliminatoria);
  }

  /** Quanto maior, mais importante manter no cronograma quando falta espaço. */
  function prioridade(s) {
    if (s.tipo === "conteudo") return disciplinaEliminatoria(s.disciplina) ? 5 : 4;
    if (s.tipo === "redacao") return 5;
    if (s.tipo === "simulado") return 3;
    if (s.tipo === "revisao") return 2;
    return 1;
  }

  function feriadoDe(data) {
    return plano().feriados.find((f) => f.data === data) || null;
  }

  function diasDisponiveis(perfil, aPartir, ocupadas) {
    const fim = datas.somarDias(perfil.dataProva, -1);
    const lista = [];
    for (let d = aPartir; d <= fim; d = datas.somarDias(d, 1)) {
      if (!perfil.diasSemana.includes(datas.diaSemana(d))) continue;
      const fer = feriadoDe(d);
      if (fer && (fer.descanso || !perfil.estudarEmFeriados)) continue;
      if (ocupadas.has(d)) continue;
      lista.push(d);
    }
    return lista;
  }

  const cronograma = {
    ehAberta,
    feriadoDe,

    async inicializar() {
      if (await db.contar("planoSessoes")) return false;
      const agora = util.agoraISO();
      const sessoes = plano().sessoes.map((s) => ({
        ...s,
        capitulos: [...s.capitulos],
        dataOriginal: s.data,
        status: s.tipo === "descanso" ? "descanso" : "pendente",
        minutosEstudados: 0,
        concluidaEm: null,
        observacao: "",
        reprogramada: false,
        atualizadoEm: agora,
      }));
      await db.putVarios("planoSessoes", sessoes);
      await db.put("meta", { id: "meta", versaoEsquema: db.VERSAO, versaoPlano: plano().versao, criadoEm: agora });
      await S.historico.registrar("plano-criado", `Cronograma criado com ${sessoes.length} dias (${plano().inicio} a ${plano().fim}).`);
      return true;
    },

    async listar() {
      return (await db.todos("planoSessoes")).sort(ordenar);
    },

    /** Marca como atrasadas as sessões pendentes com data passada (e desfaz se a data voltou a ser futura). */
    async atualizarAtrasos() {
      const hoje = datas.hoje();
      const alteradas = [];
      for (const s of await db.todos("planoSessoes")) {
        if (s.status === "pendente" && s.data && s.data < hoje) alteradas.push({ ...s, status: "atrasada" });
        else if (s.status === "atrasada" && s.data && s.data >= hoje) alteradas.push({ ...s, status: "pendente" });
      }
      if (alteradas.length) await db.putVarios("planoSessoes", alteradas);
      return alteradas.length;
    },

    async concluir(id, { minutos, observacao = "" }) {
      const s = await db.get("planoSessoes", id);
      if (!s || !ehAberta(s)) throw new Error("Esta sessão não pode ser concluída.");
      minutos = Math.max(1, Math.min(600, Math.round(Number(minutos) || 0)));
      const hoje = datas.hoje();
      const agora = util.agoraISO();
      await db.put("planoSessoes", { ...s, status: "concluida", concluidaEm: hoje, minutosEstudados: minutos, observacao, atualizadoEm: agora });
      await db.put("registrosEstudo", {
        data: hoje, momento: agora, minutos, planoSessaoId: id, disciplina: s.disciplina, capitulos: s.capitulos, origem: "sessao",
      });
      for (const cap of s.capitulos) {
        const prog = (await db.get("progressoCapitulo", cap)) || { id: cap, dominado: false };
        await db.put("progressoCapitulo", { ...prog, concluido: true, concluidoEm: prog.concluidoEm || hoje, atualizadoEm: agora });
      }
      if (s.capitulos.length) await S.revisoes.agendar(s.capitulos, hoje, id);
      await S.historico.registrar("sessao-concluida", `Concluiu "${s.titulo}" (${util.minutosParaTexto(minutos)}).`, { id });
    },

    async desfazer(id) {
      const s = await db.get("planoSessoes", id);
      if (!s || s.status !== "concluida") throw new Error("Só é possível desfazer uma sessão concluída.");
      const hoje = datas.hoje();
      const registros = await db.porIndice("registrosEstudo", "planoSessaoId", id);
      await db.apagarVarios("registrosEstudo", registros.map((r) => r.id));
      await db.put("planoSessoes", {
        ...s, status: s.data && s.data < hoje ? "atrasada" : "pendente", concluidaEm: null, minutosEstudados: 0, atualizadoEm: util.agoraISO(),
      });
      const outras = (await db.todos("planoSessoes")).filter((x) => x.id !== id && x.status === "concluida");
      for (const cap of s.capitulos) {
        if (outras.some((x) => x.capitulos.includes(cap))) continue;
        const prog = await db.get("progressoCapitulo", cap);
        if (prog) await db.put("progressoCapitulo", { ...prog, concluido: false, concluidoEm: null, atualizadoEm: util.agoraISO() });
      }
      await S.revisoes.removerDaSessao(id);
      await S.historico.registrar("sessao-desfeita", `Desfez a conclusão de "${s.titulo}".`, { id });
    },

    /** Retorna a sessão (de estudo ou descanso) que já ocupa a data, se houver. */
    async ocupante(data, excetoId = null) {
      return (await db.porIndice("planoSessoes", "data", data)).find((s) => s.id !== excetoId) || null;
    },

    async proximaDataLivre(aPartir) {
      const perfil = await S.perfil.obter();
      const ocupadas = new Set((await db.todos("planoSessoes")).map((s) => s.data).filter(Boolean));
      return diasDisponiveis(perfil, aPartir, ocupadas)[0] || null;
    },

    async reprogramar(id, novaData) {
      const s = await db.get("planoSessoes", id);
      if (!s || !(ehAberta(s) || s.status === "sem-vaga")) throw new Error("Esta sessão não pode ser reprogramada.");
      const perfil = await S.perfil.obter();
      const hoje = datas.hoje();
      if (!datas.valida(novaData)) throw new Error("Data inválida.");
      if (novaData < hoje) throw new Error("Escolha hoje ou uma data futura.");
      if (novaData >= perfil.dataProva) throw new Error("A data precisa ser anterior ao dia da prova.");
      const ocupante = await cronograma.ocupante(novaData, id);
      if (ocupante) throw new Error(`Já existe uma sessão nesse dia ("${ocupante.titulo}"). Para não passar de uma sessão por dia, escolha outra data.`);
      const anterior = s.data;
      await db.put("planoSessoes", {
        ...s, data: novaData, status: "pendente", reprogramada: novaData !== s.dataOriginal, atualizadoEm: util.agoraISO(),
      });
      await S.historico.registrar("sessao-reprogramada", `"${s.titulo}": ${datas.curta(anterior)} → ${datas.curta(novaData)}.`, { id, de: anterior, para: novaData });
    },

    /** Calcula (sem gravar) a nova distribuição das sessões não concluídas. */
    async previaRecalculo() {
      const perfil = await S.perfil.obter();
      const hoje = datas.hoje();
      const todas = await cronograma.listar();
      const ocupadas = new Set(todas.filter((s) => s.status === "concluida" || s.status === "descanso").map((s) => s.data));
      const abertas = todas.filter((s) => ehAberta(s) || s.status === "sem-vaga").sort(ordenar);
      const inicio = hoje > plano().inicio ? hoje : plano().inicio; // nunca antecipa o início do plano
      const dias = diasDisponiveis(perfil, inicio, ocupadas);

      let alocar = abertas;
      let semVaga = [];
      if (abertas.length > dias.length) {
        const excesso = abertas.length - dias.length;
        semVaga = [...abertas]
          .sort((a, b) => prioridade(a) - prioridade(b) || (chaveData(b) > chaveData(a) ? 1 : -1))
          .slice(0, excesso);
        const ids = new Set(semVaga.map((s) => s.id));
        alocar = abertas.filter((s) => !ids.has(s.id));
      }
      const alocacao = alocar.map((s, i) => ({ id: s.id, titulo: s.titulo, de: s.data, para: dias[i] }));
      return {
        hoje,
        totalAbertas: abertas.length,
        totalDias: dias.length,
        alocacao,
        mudancas: alocacao.filter((m) => m.de !== m.para),
        semVaga: semVaga.sort(ordenar).map((s) => ({ id: s.id, titulo: s.titulo, de: s.data })),
      };
    },

    async aplicarRecalculo(previa) {
      const porId = new Map((await db.todos("planoSessoes")).map((s) => [s.id, s]));
      const agora = util.agoraISO();
      const alteradas = [];
      for (const m of previa.alocacao) {
        const s = porId.get(m.id);
        if (s.data === m.para && s.status !== "sem-vaga") continue;
        alteradas.push({ ...s, data: m.para, status: "pendente", reprogramada: m.para !== s.dataOriginal, atualizadoEm: agora });
      }
      for (const m of previa.semVaga) alteradas.push({ ...porId.get(m.id), data: null, status: "sem-vaga", atualizadoEm: agora });
      await db.putVarios("planoSessoes", alteradas);
      await S.historico.registrar(
        "cronograma-recalculado",
        `Cronograma recalculado: ${util.plural(previa.mudancas.length, "sessão remarcada", "sessões remarcadas")}` +
          (previa.semVaga.length ? `; ${util.plural(previa.semVaga.length, "sessão ficou", "sessões ficaram")} sem data.` : "."),
        { mudancas: previa.mudancas.length, semVaga: previa.semVaga.map((s) => s.id) }
      );
    },

    async estatisticas() {
      const hoje = datas.hoje();
      const todas = await cronograma.listar();
      const estudo = todas.filter(ehEstudo);
      const registros = await db.todos("registrosEstudo");
      const porDisciplina = edital().disciplinas.map((d) => {
        const lista = estudo.filter((s) => s.disciplina === d.id && (s.tipo === "conteudo" || s.tipo === "redacao"));
        return {
          id: d.id,
          nome: d.nome,
          total: lista.length,
          concluidas: lista.filter((s) => s.status === "concluida").length,
          atrasadas: lista.filter((s) => s.status === "atrasada").length,
        };
      });
      return {
        hoje,
        total: estudo.length,
        concluidas: estudo.filter((s) => s.status === "concluida").length,
        atrasadas: estudo.filter((s) => s.status === "atrasada"),
        semVaga: estudo.filter((s) => s.status === "sem-vaga"),
        minutos: registros.reduce((soma, r) => soma + (r.minutos || 0), 0),
        porDisciplina,
        proxima: estudo.filter(ehAberta).sort(ordenar)[0] || null,
        doDia: todas.filter((s) => s.data === hoje),
      };
    },
  };

  S.cronograma = cronograma;
})();
