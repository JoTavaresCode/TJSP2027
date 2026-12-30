/* "Revisar hoje" (prompt mestre §10): fila priorizada de revisões. */
(function () {
  "use strict";
  const { h, plural } = TJSP.util;
  const { ui, datas } = TJSP;
  const S = TJSP.servicos;

  function item(r, recarregar) {
    const responder = (resultado) => async () => {
      await S.revisoes.concluir(r.id, resultado);
      ui.notificar(resultado === "nao" ? "Registrado. Uma revisão extra foi agendada para amanhã." : "Revisão registrada.");
      recarregar();
    };
    return h("li", { class: "item" },
      h("div", { class: "item-principal" },
        h("div", { class: "item-titulo" }, r.capitulo && S.conteudo.publicado(r.ref)
          ? h("a", { href: `#/capitulo/${r.ref}?secao=resumo` }, r.capitulo.titulo) : r.capitulo ? r.capitulo.titulo : r.ref),
        h("div", { class: "item-meta" },
          r.capitulo ? ui.disciplina(r.capitulo.disciplina) : null,
          ui.etiqueta(r.numero === "extra" ? "Revisão extra" : `Revisão ${r.numero} de 4`, "info"),
          h("span", null, `prevista para ${datas.curta(r.dataPrevista)}`)),
        h("div", { class: "texto-pequeno texto-suave" }, "Por que agora: " + r.motivos.join(" · "))),
      h("div", { class: "item-acoes" },
        ui.botao("Lembrei bem", responder("bem"), "secundario", { class: "botao botao-secundario botao-pequeno" }),
        ui.botao("Em parte", responder("parcial"), "secundario", { class: "botao botao-secundario botao-pequeno" }),
        ui.botao("Não lembrei", responder("nao"), "secundario", { class: "botao botao-secundario botao-pequeno" })));
  }

  TJSP.telas["revisar-hoje"] = {
    titulo: "Revisar hoje",
    async render(el) {
      const [fila, proximas] = await Promise.all([S.revisoes.fila(), S.revisoes.proximas(6)]);
      const recarregar = () => TJSP.rotas.recarregar();

      el.append(ui.cabecalho("Revisar hoje", "Revisões em 1, 7, 15 e 30 dias depois de cada conteúdo estudado, em ordem de prioridade."));

      const errosAbertos = await S.questoes.contarErrosAbertos();
      if (errosAbertos)
        el.append(h("div", { class: "cartao destaque", style: { marginBottom: "16px" } },
          h("div", { class: "linha-flex espaco-entre" },
            h("div", null, h("strong", null, `${plural(errosAbertos, "questão errada", "questões erradas")} para refazer`),
              h("p", { class: "texto-pequeno texto-suave sem-margem" }, "Refazer o que você errou é a revisão mais eficiente.")),
            ui.link("Abrir caderno de erros", "caderno-erros", "primario"))));

      const cartaoHoje = ui.cartao(`Para hoje (${fila.hoje.length})`);
      if (fila.hoje.length) cartaoHoje.append(h("ul", { class: "lista" }, fila.hoje.map((r) => item(r, recarregar))));
      else cartaoHoje.append(ui.vazio("Nenhuma revisão para hoje",
        proximas.length || fila.emBreve.length ? "Você está em dia com as revisões." : "As revisões começam a aparecer depois que você concluir a primeira sessão do cronograma."));
      el.append(cartaoHoje);

      if (fila.emBreve.length)
        el.append(h("div", { class: "mt" }, ui.cartao(`Em breve: próximos 2 dias (${fila.emBreve.length})`,
          h("p", { class: "texto-pequeno texto-suave" }, "Você pode adiantar estas revisões se sobrar tempo."),
          h("ul", { class: "lista" }, fila.emBreve.map((r) => item(r, recarregar))))));

      if (proximas.length)
        el.append(h("div", { class: "mt" }, ui.cartao("Agenda", h("ul", { class: "lista" }, proximas.map((r) =>
          h("li", { class: "item" },
            h("div", { class: "item-data" }, h("strong", null, datas.diaMes(r.dataPrevista)), h("span", null, datas.diaCurto(r.dataPrevista))),
            h("div", { class: "item-principal" }, h("div", null, r.capitulo ? r.capitulo.titulo : r.ref),
              h("div", { class: "item-meta" }, ui.etiqueta(r.numero === "extra" ? "Extra" : `Revisão ${r.numero}`), h("span", null, `em ${plural(datas.diasEntre(datas.hoje(), r.dataPrevista), "dia")}`)))))))));

      el.append(h("div", { class: "mt" }, ui.aviso(
        "Como a fila é ordenada: primeiro os conteúdos com baixo desempenho nas questões, depois os que têm questões erradas pendentes, os ainda não dominados (avaliação final abaixo de 80%) e, por fim, os mais próximos da data.")));
    },
  };
})();
