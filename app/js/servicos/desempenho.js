/* Indicadores do painel e da "Minha evolução". Somente dados reais da aluna: sem dados, sem número. */
(function () {
  "use strict";
  const { db, datas } = TJSP;
  const S = TJSP.servicos;

  const desempenho = {
    async resumo() {
      const [perfil, estat, tentativas, redacoes, revAtrasadas] = await Promise.all([
        S.perfil.obter(),
        S.cronograma.estatisticas(),
        db.todos("tentativas"),
        db.todos("redacoes"),
        S.revisoes.contarAtrasadas(),
      ]);
      const acertos = tentativas.filter((t) => t.acertou).length;
      const disciplinas = estat.porDisciplina.filter((d) => d.total > 0);
      return {
        perfil,
        estat,
        diasAteProva: datas.diasEntre(estat.hoje, perfil.dataProva),
        questoesResolvidas: tentativas.length,
        pctAcerto: tentativas.length ? Math.round((acertos / tentativas.length) * 100) : null,
        materiasConcluidas: disciplinas.filter((d) => d.concluidas === d.total),
        materiasPendentes: disciplinas.filter((d) => d.concluidas < d.total),
        redacoes: redacoes.length,
        revisoesAtrasadas: revAtrasadas,
      };
    },

    /** Minutos e sessões por semana (segunda a domingo), só das semanas com registro. */
    async porSemana() {
      const registros = await db.todos("registrosEstudo");
      const mapa = new Map();
      for (const r of registros) {
        const semana = datas.inicioDaSemana(r.data);
        const item = mapa.get(semana) || { semana, minutos: 0, sessoes: 0 };
        item.minutos += r.minutos || 0;
        if (r.origem === "sessao") item.sessoes += 1;
        mapa.set(semana, item);
      }
      return [...mapa.values()].sort((a, b) => (a.semana < b.semana ? -1 : 1));
    },
  };

  S.desempenho = desempenho;
})();
