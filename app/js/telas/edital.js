/* Edital e Rastreabilidade (prompt mestre §2): cada tópico do edital → capítulo → data → situação. */
(function () {
  "use strict";
  const { h, agruparPor, pct } = TJSP.util;
  const { ui, datas } = TJSP;
  const S = TJSP.servicos;

  TJSP.telas.edital = {
    titulo: "Edital e Rastreabilidade",
    async render(el, rota) {
      const edital = TJSP.dados.obter("edital");
      const topicos = await S.progresso.topicos();
      const filtroDisc = rota.query.disciplina || "";
      const filtroStatus = rota.query.status || "";
      const estudados = topicos.filter((t) => t.status === "estudado" || t.status === "dominado").length;

      el.append(ui.cabecalho("Edital e Rastreabilidade", `${edital.edital.nome} · ${edital.edital.organizadora}`));

      // Estrutura da prova
      el.append(h("div", { class: "grade grade-2" },
        ui.cartao("Estrutura da prova objetiva",
          h("div", { class: "tabela-rolagem" }, h("table", { class: "tabela-compacta" },
            h("thead", null, h("tr", null, h("th", null, "Bloco"), h("th", null, "Conteúdo"), h("th", null, "Questões"), h("th", null, "Caráter"))),
            h("tbody", null,
              edital.blocos.filter((b) => b.questoes).map((b) => h("tr", null, h("td", null, b.id), h("td", null, b.nome), h("td", null, b.questoes),
                h("td", null, b.eliminatorio ? "Eliminatório (mín. 50%) e classificatório" : "Classificatório"))),
              h("tr", null, h("td", null, ""), h("td", null, h("strong", null, "Total")), h("td", null, h("strong", null, edital.prova.totalQuestoes)), h("td", null, "5 alternativas por questão"))))),
          h("p", { class: "texto-pequeno texto-suave mt sem-margem" },
            "Bloco III: Atualidades 4 · Matemática 4 · Informática 9 · Raciocínio Lógico 7. O edital não distribui as 30 questões do Bloco II entre as matérias de Direito.")),
        ui.cartao("Regras essenciais",
          h("ul", { class: "texto-pequeno", style: { paddingLeft: "18px", margin: 0 } },
            h("li", null, `Prova em ${datas.curta(edital.prova.data)}, à tarde, com ${edital.prova.duracaoHoras} horas para a objetiva e a redação.`),
            h("li", null, edital.prova.regraHabilitacao),
            h("li", null, `Redação: 0 a ${edital.prova.redacao.escala} pontos, aprovação com ${edital.prova.redacao.minimo} ou mais (${String(edital.prova.redacao.minimoCotas).replace(".", ",")} para vagas reservadas). Caráter eliminatório.`),
            h("li", null, "Só tem a redação corrigida quem fica entre os mais bem classificados da sua Circunscrição Judiciária (Cap. XI). Os mínimos acima não são nota de corte.")),
          h("p", { class: "texto-pequeno texto-suave mt sem-margem" }, `Fonte primária: ${edital.edital.arquivo} (assinado em ${datas.curta(edital.edital.assinadoEm)}).`))));

      // Cobertura
      el.append(h("div", { class: "mt" }, ui.cartao("Seu progresso no edital",
        h("div", { class: "linha-flex espaco-entre" }, h("strong", null, `${estudados} de ${topicos.length} tópicos estudados (${pct(estudados, topicos.length)}%)`),
          h("span", { class: "texto-pequeno texto-suave" }, "Um tópico é \"estudado\" quando todos os capítulos que o cobrem foram concluídos.")),
        h("div", { class: "mt" }, ui.barra(pct(estudados, topicos.length))))));

      // Filtros
      const selDisc = h("select", { id: "e-disc", onChange: aplicar }, h("option", { value: "" }, "Todas as disciplinas"),
        edital.disciplinas.map((d) => h("option", { value: d.id, selected: d.id === filtroDisc }, d.nome)));
      const selStatus = h("select", { id: "e-status", onChange: aplicar }, h("option", { value: "" }, "Todas as situações"),
        Object.entries(S.progresso.ROTULOS).map(([v, t]) => h("option", { value: v, selected: v === filtroStatus }, t)));
      function aplicar() {
        const q = new URLSearchParams();
        if (selDisc.value) q.set("disciplina", selDisc.value);
        if (selStatus.value) q.set("status", selStatus.value);
        TJSP.rotas.ir("edital" + (q.toString() ? "?" + q : ""));
      }
      el.append(h("div", { class: "filtros mt" },
        h("div", { class: "campo sem-margem" }, h("label", { for: "e-disc" }, "Disciplina"), selDisc),
        h("div", { class: "campo sem-margem" }, h("label", { for: "e-status" }, "Situação"), selStatus)));

      // Matriz
      const visiveis = topicos.filter((t) => (!filtroDisc || t.disciplina === filtroDisc) && (!filtroStatus || t.status === filtroStatus));
      if (!visiveis.length) el.append(ui.cartao(null, ui.vazio("Nenhum tópico com esses filtros")));
      for (const [disc, lista] of agruparPor(visiveis, "disciplina")) {
        const info = edital.disciplinas.find((d) => d.id === disc);
        el.append(h("section", { class: "cartao mt" },
          h("h2", { class: "cartao-titulo" }, `${info.nome} · Bloco ${info.bloco}${info.questoes ? ` · ${info.questoes} questões` : ""}`),
          h("div", { class: "tabela-rolagem" }, h("table", { class: "tabela-compacta" },
            h("thead", null, h("tr", null, h("th", null, "Tópico"), h("th", null, "Texto do edital"), h("th", null, "Capítulo(s)"), h("th", null, "Data prevista"), h("th", null, "Situação"))),
            h("tbody", null, lista.map((t) => h("tr", null,
              h("td", { class: "id-topico" }, t.id),
              h("td", null, t.texto, h("div", { class: "texto-pequeno texto-suave" }, t.referencia)),
              h("td", null, t.capitulos.map((c, i) => [i ? h("br") : null, h("a", { href: `#/capitulo/${c.id}` }, `${c.id}`)])),
              h("td", { style: { whiteSpace: "nowrap" } }, t.datasPlanejadas.length ? t.datasPlanejadas.map((d, i) => [i ? h("br") : null, datas.curta(d)]) : "—"),
              h("td", null, ui.selo(t.status)))))))));
      }
    },
  };
})();
