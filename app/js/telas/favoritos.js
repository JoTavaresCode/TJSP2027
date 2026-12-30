/* Favoritos: capítulos, mapas e questões marcados pela aluna. */
(function () {
  "use strict";
  const { h, agruparPor } = TJSP.util;
  const { ui, datas } = TJSP;
  const S = TJSP.servicos;
  const GRUPOS = { capitulo: "Capítulos", secao: "Seções", mapa: "Mapas mentais", questao: "Questões" };

  TJSP.telas.favoritos = {
    titulo: "Favoritos",
    async render(el) {
      const favs = await S.favoritos.listar();
      el.append(ui.cabecalho("Favoritos", "Use ☆ nos capítulos, mapas e questões para guardá-los aqui."));
      if (!favs.length) {
        el.append(ui.cartao(null, ui.vazio("Nenhum favorito ainda", "Abra um capítulo da Biblioteca e use o botão “Favoritar”.", ui.link("Abrir a Biblioteca", "biblioteca", "primario"))));
        return;
      }
      for (const [tipo, lista] of agruparPor(favs, "tipo")) {
        el.append(h("section", { class: "cartao mt" }, h("h2", { class: "cartao-titulo" }, `${GRUPOS[tipo] || tipo} (${lista.length})`),
          h("ul", { class: "lista" }, lista.map((f) => h("li", { class: "item" },
            h("div", { class: "item-principal" }, h("a", { href: `#/${f.rota}`, class: "item-titulo" }, f.rotulo),
              h("div", { class: "item-meta" }, `adicionado em ${datas.dataHora(f.criadoEm)}`)),
            h("div", { class: "item-acoes" }, ui.botao("Remover", async () => {
              await S.favoritos.alternar(f.tipo, f.ref);
              TJSP.rotas.recarregar();
            }, "secundario", { class: "botao botao-secundario botao-pequeno" })))))));
      }
    },
  };
})();
