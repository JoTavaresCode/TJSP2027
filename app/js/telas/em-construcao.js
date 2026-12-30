/* Telas dos próximos passos: dizem com clareza o que virá e quando, sem simular dados. */
(function () {
  "use strict";
  const { ui } = TJSP;

  const FUTURAS = {
    simulados: ["Simulados", "Passo 4 (Redação e simulados)", "Simulados de 10, 20, 35 e 70 questões, na distribuição do edital, com cronômetro, navegação, marcação para revisão e resultado por disciplina."],
    redacao: ["Laboratório de redação", "Passo 4 (Redação e simulados)", "Editor com contagem de palavras, linhas e parágrafos, alertas das regras de nota zero e penalização do edital, autoavaliação pelos 4 critérios oficiais, versões e evolução."],
  };

  for (const [rota, [titulo, passo, descricao]] of Object.entries(FUTURAS)) {
    TJSP.telas[rota] = {
      titulo,
      render(el) {
        el.append(ui.cabecalho(titulo));
        el.append(ui.cartao(null, ui.vazio(`Disponível no ${passo}`, descricao, ui.link("Voltar ao início", "inicio"))));
      },
    };
  }

  TJSP.telas["nao-encontrada"] = {
    titulo: "Página não encontrada",
    render(el) {
      el.append(ui.cabecalho("Página não encontrada"));
      el.append(ui.cartao(null, ui.vazio("Este endereço não existe na plataforma.", null, ui.link("Ir para o início", "inicio", "primario"))));
    },
  };
})();
