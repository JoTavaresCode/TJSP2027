/* Histórico de tudo o que foi feito na plataforma. */
(function () {
  "use strict";
  const { h } = TJSP.util;
  const { ui, datas } = TJSP;

  const TIPOS = {
    "plano-criado": "Cronograma",
    "cronograma-recalculado": "Cronograma",
    "sessao-concluida": "Sessão",
    "sessao-desfeita": "Sessão",
    "sessao-reprogramada": "Sessão",
    "revisao-feita": "Revisão",
    "avaliacao-final": "Avaliação final",
    "backup-exportado": "Backup",
    "backup-importado": "Backup",
    "perfil-alterado": "Configurações",
  };

  TJSP.telas.historico = {
    titulo: "Histórico",
    async render(el, rota) {
      const eventos = await TJSP.servicos.historico.listar();
      const categoria = rota.query.categoria || "";
      const categorias = [...new Set(Object.values(TIPOS))];
      const visiveis = eventos.filter((e) => !categoria || (TIPOS[e.tipo] || "Outros") === categoria);

      el.append(ui.cabecalho("Histórico", "Registro de tudo o que foi feito: conclusões, reprogramações, recálculos, revisões e backups."));
      const sel = h("select", { id: "h-cat", onChange: () => TJSP.rotas.ir("historico" + (sel.value ? "?categoria=" + encodeURIComponent(sel.value) : "")) },
        h("option", { value: "" }, "Todos os eventos"), categorias.map((c) => h("option", { value: c, selected: c === categoria }, c)));
      el.append(h("div", { class: "filtros" }, h("div", { class: "campo sem-margem" }, h("label", { for: "h-cat" }, "Categoria"), sel)));

      const cartao = h("section", { class: "cartao mt" });
      if (!visiveis.length) cartao.append(ui.vazio("Nenhum evento registrado"));
      else cartao.append(h("ul", { class: "lista" }, visiveis.slice(0, 500).map((e) => h("li", { class: "item" },
        h("div", { class: "item-principal" }, h("div", null, e.descricao),
          h("div", { class: "item-meta" }, ui.etiqueta(TIPOS[e.tipo] || "Outros"), h("span", null, datas.dataHora(e.momento))))))));
      if (visiveis.length > 500) cartao.append(h("p", { class: "texto-pequeno texto-suave" }, "Mostrando os 500 eventos mais recentes."));
      el.append(cartao);
    },
  };
})();
