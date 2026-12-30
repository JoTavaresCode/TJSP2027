/* Progresso por capítulo, por tópico do edital (rastreabilidade) e por disciplina. */
(function () {
  "use strict";
  const { db } = TJSP;

  const ROTULOS = {
    "nao-iniciado": "Não iniciado",
    "em-andamento": "Em andamento",
    estudado: "Estudado",
    dominado: "Dominado",
  };

  const progresso = {
    ROTULOS,

    async capitulos() {
      return new Map((await db.todos("progressoCapitulo")).map((p) => [p.id, p]));
    },

    /** Status de cada tópico a partir dos capítulos que o cobrem. */
    async topicos() {
      const { topicos } = TJSP.dados.obter("edital");
      const { capitulos } = TJSP.dados.obter("biblioteca");
      const prog = await progresso.capitulos();
      const sessoes = await TJSP.servicos.cronograma.listar();
      return topicos.map((t) => {
        const caps = capitulos.filter((c) => c.topicos.includes(t.id));
        const estudados = caps.filter((c) => prog.get(c.id)?.concluido || prog.get(c.id)?.dominado);
        const dominados = caps.filter((c) => prog.get(c.id)?.dominado);
        let status = "nao-iniciado";
        if (caps.length && dominados.length === caps.length) status = "dominado";
        else if (caps.length && estudados.length === caps.length) status = "estudado";
        else if (estudados.length) status = "em-andamento";
        const datasPlanejadas = sessoes
          .filter((s) => s.capitulos.some((c) => caps.some((x) => x.id === c)))
          .map((s) => s.data)
          .filter(Boolean);
        return { ...t, capitulos: caps, status, datasPlanejadas };
      });
    },
  };

  TJSP.servicos.progresso = progresso;
})();
