/* Mapas mentais por disciplina, com visualização ampliada e impressão. */
(function () {
  "use strict";
  const { h, agruparPor } = TJSP.util;
  const { ui } = TJSP;
  const S = TJSP.servicos;

  TJSP.telas.mapas = {
    titulo: "Mapas mentais",
    async render(el, rota) {
      const apostilas = await S.conteudo.apostilas();
      const edital = TJSP.dados.obter("edital");

      if (rota.query.cap) {
        const cap = apostilas.find((a) => a.id === rota.query.cap);
        if (!cap) return TJSP.telas["nao-encontrada"].render(el);
        const disc = edital.disciplinas.find((d) => d.id === cap.disciplina);
        el.append(ui.cabecalho(`Mapa mental — ${cap.titulo}`, `${disc.nome} · Capítulo ${cap.numero}`,
          ui.botao("Imprimir mapa", () => window.print(), "marinho"), ui.link("Abrir o capítulo", `capitulo/${cap.id}`), ui.link("Todos os mapas", "mapas")));
        el.append(h("div", { class: "cartao mapa-ampliado" }, ui.mapaMental(cap.secoes.mapaMental, cap.titulo)));
        return;
      }

      el.append(ui.cabecalho("Mapas mentais", "Um mapa para cada capítulo publicado, com os conceitos principais e as relações entre eles."));
      if (!apostilas.length) {
        el.append(ui.cartao(null, ui.vazio("Nenhum mapa publicado ainda")));
        return;
      }
      for (const [disc, lista] of agruparPor(apostilas.sort((a, b) => a.numero - b.numero), "disciplina")) {
        el.append(h("h2", { class: "semana-titulo", style: { fontSize: "1rem" } }, edital.disciplinas.find((d) => d.id === disc).nome));
        el.append(h("div", { class: "grade grade-2" }, lista.map((cap) => h("a", { class: "capitulo-cartao", href: `#/mapas?cap=${cap.id}` },
          h("div", { class: "capitulo-numero" }, `Capítulo ${cap.numero}`),
          h("div", { class: "capitulo-titulo" }, cap.titulo),
          h("div", { class: "mapa-miniatura" }, ui.mapaMental(cap.secoes.mapaMental, cap.titulo))))));
      }
      el.append(h("p", { class: "texto-pequeno texto-suave mt" }, `Os mapas das demais disciplinas aparecem aqui à medida que as apostilas forem publicadas (${S.conteudo.publicados().length} de ${TJSP.dados.obter("biblioteca").capitulos.length}).`));
    },
  };
})();
