/* Minha evolução: apenas dados reais registrados pela aluna. */
(function () {
  "use strict";
  const { h, minutosParaTexto, pct } = TJSP.util;
  const { ui, datas } = TJSP;
  const S = TJSP.servicos;

  TJSP.telas.evolucao = {
    titulo: "Minha evolução",
    async render(el) {
      const [semanas, estat] = await Promise.all([S.desempenho.porSemana(), S.cronograma.estatisticas()]);
      el.append(ui.cabecalho("Minha evolução", "Seu ritmo de estudo ao longo das semanas. Os gráficos usam somente o que você registrou."));

      if (!semanas.length) {
        el.append(ui.cartao(null, ui.vazio("Ainda não há dados para mostrar",
          "Conclua sua primeira sessão no cronograma. A partir daí, esta página mostra suas horas por semana e o ritmo do plano.",
          ui.link("Abrir cronograma", "cronograma", "primario"))));
      } else {
        const ultimas = semanas.slice(-10);
        el.append(h("div", { class: "grade grade-2" },
          ui.cartao("Horas estudadas por semana",
            ui.graficoColunas(ultimas.map((s) => ({ rotulo: datas.diaMes(s.semana), valor: Math.round(s.minutos / 6) / 10, texto: minutosParaTexto(s.minutos) }))),
            h("p", { class: "texto-pequeno texto-suave sem-margem" }, "Semana identificada pela segunda-feira.")),
          ui.cartao("Sessões concluídas por semana",
            ui.graficoColunas(ultimas.map((s) => ({ rotulo: datas.diaMes(s.semana), valor: s.sessoes }))),
            h("p", { class: "texto-pequeno texto-suave sem-margem" }, "O plano prevê até 5 sessões por semana."))));

        // Tendência: compara as últimas 4 semanas com as 4 anteriores (só com dados suficientes).
        const recentes = semanas.slice(-4);
        const anteriores = semanas.slice(-8, -4);
        let tendencia = "Ainda são necessárias pelo menos 8 semanas com registros para indicar uma tendência.";
        if (anteriores.length === 4) {
          const media = (l) => l.reduce((s, x) => s + x.minutos, 0) / l.length;
          const variacao = media(recentes) - media(anteriores);
          tendencia = Math.abs(variacao) < 15
            ? "Seu tempo de estudo está estável em relação às 4 semanas anteriores."
            : variacao > 0
              ? `Você está estudando mais: +${minutosParaTexto(variacao)} por semana em relação às 4 semanas anteriores.`
              : `Seu tempo de estudo caiu ${minutosParaTexto(-variacao)} por semana em relação às 4 semanas anteriores.`;
        }
        el.append(h("div", { class: "mt" }, ui.cartao("Tendência", h("p", { class: "sem-margem" }, tendencia))));
      }

      el.append(h("div", { class: "grade grade-2 mt" },
        ui.cartao("Ritmo do cronograma",
          h("p", null, `${estat.concluidas} de ${estat.total} sessões concluídas (${pct(estat.concluidas, estat.total)}%).`),
          ui.barra(pct(estat.concluidas, estat.total)),
          h("p", { class: "mt sem-margem" }, estat.atrasadas.length ? `${estat.atrasadas.length} sessões atrasadas.` : "Nenhuma sessão atrasada.")),
        ui.cartao("Em breve nesta página",
          h("p", { class: "texto-pequeno sem-margem" }, "Evolução nos simulados e nas redações (Passo 4)."))));

      // Acertos nas questões, por semana e por disciplina
      const tentativas = await S.questoes.tentativas();
      if (!tentativas.length) {
        el.append(h("div", { class: "mt" }, ui.cartao("Acertos nas questões", ui.vazio("Nenhuma questão resolvida ainda", "Resolva as questões dos capítulos ou do banco de questões para acompanhar seus acertos aqui."))));
        return;
      }
      const porSemana = new Map();
      for (const t of tentativas) {
        const s = datas.inicioDaSemana(t.data);
        const v = porSemana.get(s) || { total: 0, acertos: 0 };
        v.total += 1;
        v.acertos += t.acertou ? 1 : 0;
        porSemana.set(s, v);
      }
      const estatQuestoes = await S.questoes.estatisticas();
      el.append(h("div", { class: "grade grade-2 mt" },
        ui.cartao("Acertos por semana",
          ui.graficoColunas([...porSemana].sort().slice(-10).map(([s, v]) => ({ rotulo: datas.diaMes(s), valor: pct(v.acertos, v.total), texto: `${pct(v.acertos, v.total)}%` }))),
          h("p", { class: "texto-pequeno texto-suave sem-margem" }, "Percentual de acertos em todas as questões respondidas na semana.")),
        ui.cartao("Acertos por disciplina",
          ui.graficoBarras([...estatQuestoes.porDisciplina].map(([d, v]) => ({ rotulo: ui.nomeDisciplina(d), valor: pct(v.acertos, v.total), texto: `${pct(v.acertos, v.total)}% (${v.total})` })), { maximo: 100 }))));
    },
  };
})();
