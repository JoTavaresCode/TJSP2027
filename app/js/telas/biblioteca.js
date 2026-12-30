/* Biblioteca de apostilas: catálogo dos 80 capítulos por disciplina (o leitor das apostilas chega no Passo 3). */
(function () {
  "use strict";
  const util = TJSP.util;
  const { h, agruparPor, pct } = util;
  const { ui, datas } = TJSP;
  const S = TJSP.servicos;

  async function dadosBase() {
    const { capitulos } = TJSP.dados.obter("biblioteca");
    const [prog, sessoes] = await Promise.all([S.progresso.capitulos(), S.cronograma.listar()]);
    const dataDe = (id) => sessoes.find((s) => s.capitulos.includes(id))?.data || null;
    return { capitulos, prog, dataDe };
  }

  function statusCapitulo(p) {
    return p?.dominado ? "dominado" : p?.concluido ? "estudado" : "nao-iniciado";
  }

  TJSP.telas.biblioteca = {
    titulo: "Biblioteca",
    async render(el, rota) {
      const { capitulos, prog, dataDe } = await dadosBase();
      const discFiltro = rota.query.disciplina || "";
      const disciplinas = TJSP.dados.obter("edital").disciplinas;
      const estudados = capitulos.filter((c) => prog.get(c.id)?.concluido || prog.get(c.id)?.dominado).length;

      el.append(ui.cabecalho("Biblioteca de apostilas",
        `${capitulos.length} capítulos organizados conforme o conteúdo programático do edital · ${estudados} estudados (${pct(estudados, capitulos.length)}%)`));
      const nPublicados = S.conteudo.publicados().length;
      el.append(ui.aviso(`${util.plural(nPublicados, "apostila disponível", "apostilas disponíveis")} de ${capitulos.length}. As demais são publicadas progressivamente, na ordem do cronograma. O catálogo já mostra todos os capítulos, os tópicos do edital que cada um cobre e a data prevista de estudo.`));

      const sel = h("select", { id: "b-disc", onChange: () => TJSP.rotas.ir("biblioteca" + (sel.value ? "?disciplina=" + sel.value : "")) },
        h("option", { value: "" }, "Todas as disciplinas"),
        disciplinas.map((d) => h("option", { value: d.id, selected: d.id === discFiltro }, d.nome)));
      el.append(h("div", { class: "filtros mt" }, h("div", { class: "campo sem-margem" }, h("label", { for: "b-disc" }, "Disciplina"), sel)));

      const grupos = agruparPor(capitulos.filter((c) => !discFiltro || c.disciplina === discFiltro), "disciplina");
      for (const [disc, lista] of grupos) {
        const info = disciplinas.find((d) => d.id === disc);
        const feitos = lista.filter((c) => prog.get(c.id)?.concluido || prog.get(c.id)?.dominado).length;
        el.append(h("h2", { class: "semana-titulo", style: { fontSize: "1rem" } },
          `${info.nome} · ${lista.length} capítulos · ${feitos} estudados`,
          info.questoes ? ` · ${info.questoes} questões na prova` : info.bloco === "II" ? " · Bloco II (30 questões no total)" : ""));
        el.append(h("div", { class: "grade grade-3" }, lista.map((c) => {
          const data = dataDe(c.id);
          return h("a", { class: "capitulo-cartao", href: `#/capitulo/${c.id}` },
            h("div", { class: "capitulo-numero" }, `Capítulo ${c.numero}`),
            h("div", { class: "capitulo-titulo" }, c.titulo),
            h("div", { class: "item-meta" }, ui.selo(statusCapitulo(prog.get(c.id))),
              S.conteudo.publicado(c.id) ? ui.etiqueta(`Disponível · ${TJSP.dados.obter("biblioteca").publicados[c.id].questoes} questões`, "sucesso") : ui.etiqueta("Em produção"),
              c.complementar ? ui.etiqueta("Tem introdução complementar", "info") : null),
            h("div", { class: "texto-pequeno texto-suave", style: { marginTop: "6px" } },
              `Edital: ${c.topicos.join(", ")}`, data ? ` · Previsto: ${datas.curta(data)}` : ""));
        })));
      }
    },
  };

})();
