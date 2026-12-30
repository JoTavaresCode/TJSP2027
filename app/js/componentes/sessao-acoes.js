/* Ações sobre uma sessão do cronograma (concluir, reprogramar, desfazer), usadas no painel e no cronograma. */
(function () {
  "use strict";
  const { h, minutosParaTexto } = TJSP.util;
  const { ui, datas } = TJSP;
  const S = TJSP.servicos;

  async function concluir(sessao, aoTerminar, minutosSugeridos) {
    const perfil = await S.perfil.obter();
    const minutos = h("input", { type: "number", id: "min", min: 1, max: 600, step: 1, value: minutosSugeridos || perfil.minutosPorDia });
    const obs = h("textarea", { id: "obs", rows: 3, placeholder: "Dúvidas, dificuldades ou observações (opcional)" });
    const corpo = h("div", null,
      h("p", null, h("strong", null, sessao.titulo), h("br"), h("span", { class: "texto-suave texto-pequeno" }, `Planejada para ${datas.curta(sessao.data)}`)),
      h("div", { class: "campo" }, h("label", { for: "min" }, "Quanto tempo você estudou? (minutos)"), minutos,
        h("small", null, minutosSugeridos ? "Valor medido pelo cronômetro da sessão. Ajuste se precisar." : "Esse tempo entra em \"horas estudadas\" no painel.")),
      h("div", { class: "campo" }, h("label", { for: "obs" }, "Anotações"), obs),
      sessao.capitulos.length ? ui.aviso("Ao concluir, as revisões deste conteúdo serão agendadas para daqui a 1, 7, 15 e 30 dias.") : null);
    ui.modal("Concluir sessão", corpo, [
      { texto: "Cancelar", aoClicar: (f) => f() },
      {
        texto: "Concluir", tipo: "primario",
        aoClicar: async (f) => {
          try {
            await S.cronograma.concluir(sessao.id, { minutos: minutos.value, observacao: obs.value.trim() });
            f();
            ui.notificar(`Sessão concluída: ${minutosParaTexto(minutos.value)} registrados.`);
            aoTerminar?.();
          } catch (e) {
            ui.notificar(e.message, "erro");
          }
        },
      },
    ]);
  }

  async function reprogramar(sessao, aoTerminar) {
    const perfil = await S.perfil.obter();
    const hoje = datas.hoje();
    const sugestao = await S.cronograma.proximaDataLivre(hoje);
    const campo = h("input", { type: "date", id: "nova", min: hoje, max: datas.somarDias(perfil.dataProva, -1), value: sugestao || hoje });
    const corpo = h("div", null,
      h("p", null, h("strong", null, sessao.titulo)),
      h("p", { class: "texto-suave texto-pequeno" },
        sessao.data ? `Data atual: ${datas.curta(sessao.data)}` : "Esta sessão está sem data.",
        sessao.dataOriginal && sessao.dataOriginal !== sessao.data ? ` · Data original: ${datas.curta(sessao.dataOriginal)}` : ""),
      h("div", { class: "campo" }, h("label", { for: "nova" }, "Nova data"), campo,
        sugestao ? h("small", null, `Próximo dia livre: ${datas.curta(sugestao)} (${datas.nomeDia(sugestao)}).`) : null),
      ui.aviso("Só é permitida uma sessão por dia, para não passar das 2 horas diárias. A data original fica guardada no histórico."));
    ui.modal("Reprogramar sessão", corpo, [
      { texto: "Cancelar", aoClicar: (f) => f() },
      {
        texto: "Reprogramar", tipo: "primario",
        aoClicar: async (f) => {
          try {
            await S.cronograma.reprogramar(sessao.id, campo.value);
            f();
            ui.notificar(`Sessão remarcada para ${datas.curta(campo.value)}.`);
            aoTerminar?.();
          } catch (e) {
            ui.notificar(e.message, "erro");
          }
        },
      },
    ]);
  }

  async function desfazer(sessao, aoTerminar) {
    const ok = await ui.confirmar("Desfazer conclusão",
      `A sessão "${sessao.titulo}" voltará a ficar pendente, o tempo registrado será removido e as revisões ainda não feitas serão canceladas. O fato ficará registrado no histórico.`,
      "Desfazer", "perigo");
    if (!ok) return;
    await S.cronograma.desfazer(sessao.id);
    ui.notificar("Conclusão desfeita.");
    aoTerminar?.();
  }

  /** Botões adequados ao status da sessão. */
  function botoes(sessao, aoTerminar) {
    if (S.cronograma.ehAberta(sessao))
      return [
        h("a", { class: "botao botao-marinho botao-pequeno", href: `#/sessao/${sessao.id}` }, "Iniciar sessão"),
        ui.botao("Concluir", () => concluir(sessao, aoTerminar), "primario", { class: "botao botao-primario botao-pequeno" }),
        ui.botao("Reprogramar", () => reprogramar(sessao, aoTerminar), "secundario", { class: "botao botao-secundario botao-pequeno" }),
      ];
    if (sessao.status === "sem-vaga")
      return [ui.botao("Escolher data", () => reprogramar(sessao, aoTerminar), "primario", { class: "botao botao-primario botao-pequeno" })];
    if (sessao.status === "concluida")
      return [ui.botao("Desfazer", () => desfazer(sessao, aoTerminar), "secundario", { class: "botao botao-secundario botao-pequeno" })];
    return [];
  }

  TJSP.ui.sessao = { concluir, reprogramar, desfazer, botoes };
})();
