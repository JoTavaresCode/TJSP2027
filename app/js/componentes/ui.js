/* Componentes de interface reutilizáveis: cartões, métricas, barras, gráficos SVG, modal, avisos. */
(function () {
  "use strict";
  const { h } = TJSP.util;
  const SVG = "http://www.w3.org/2000/svg";

  function svg(tag, attrs, ...filhos) {
    const el = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) el.setAttribute(k, v);
    for (const f of filhos.flat()) if (f != null) el.append(f instanceof Node ? f : document.createTextNode(String(f)));
    return el;
  }

  const nomeDisciplina = (id) => TJSP.dados.obter("edital").disciplinas.find((d) => d.id === id)?.nome || "Geral";

  const STATUS = {
    pendente: ["Pendente", "neutro"],
    atrasada: ["Atrasada", "atencao"],
    concluida: ["Concluída", "sucesso"],
    descanso: ["Descanso", "suave"],
    "sem-vaga": ["Sem data", "atencao"],
    "nao-iniciado": ["Não iniciado", "neutro"],
    "em-andamento": ["Em andamento", "info"],
    estudado: ["Estudado", "sucesso"],
    dominado: ["Dominado", "destaque"],
  };

  const TIPOS = { conteudo: "Conteúdo", redacao: "Redação", revisao: "Revisão", simulado: "Simulado", descanso: "Descanso" };

  const ui = {
    svg,
    nomeDisciplina,
    TIPOS,

    cabecalho(titulo, subtitulo, ...acoes) {
      return h("header", { class: "cabecalho-tela" },
        h("div", null, h("h1", null, titulo), subtitulo ? h("p", { class: "subtitulo" }, subtitulo) : null),
        acoes.length ? h("div", { class: "acoes" }, acoes) : null);
    },

    cartao(titulo, ...conteudo) {
      return h("section", { class: "cartao" }, titulo ? h("h2", { class: "cartao-titulo" }, titulo) : null, conteudo);
    },

    metrica(rotulo, valor, detalhe, opcoes = {}) {
      return h("div", { class: "metrica" + (opcoes.destaque ? " destaque" : "") + (opcoes.alerta ? " alerta" : "") },
        h("span", { class: "metrica-rotulo" }, rotulo),
        h("strong", { class: "metrica-valor" }, valor),
        detalhe ? h("span", { class: "metrica-detalhe" }, detalhe) : null);
    },

    barra(percentual, rotulo) {
      const p = Math.max(0, Math.min(100, Math.round(percentual)));
      return h("div", { class: "barra", role: "progressbar", "aria-valuenow": p, "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": rotulo || `${p}%` },
        h("div", { class: "barra-preenchida", style: { width: p + "%" } }));
    },

    selo(status) {
      const [texto, tom] = STATUS[status] || [status, "neutro"];
      return h("span", { class: `selo selo-${tom}` }, texto);
    },

    etiqueta(texto, tom = "neutro") {
      return h("span", { class: `etiqueta etiqueta-${tom}` }, texto);
    },

    disciplina(id) {
      return h("span", { class: `disc disc-${id || "geral"}` }, nomeDisciplina(id));
    },

    vazio(titulo, texto, acao) {
      return h("div", { class: "vazio" }, h("p", { class: "vazio-titulo" }, titulo), texto ? h("p", null, texto) : null, acao || null);
    },

    botao(texto, aoClicar, tipo = "secundario", attrs = {}) {
      return h("button", { type: "button", class: `botao botao-${tipo}`, onClick: aoClicar, ...attrs }, texto);
    },

    link(texto, rota, tipo = "secundario") {
      return h("a", { class: `botao botao-${tipo}`, href: "#/" + rota }, texto);
    },

    aviso(texto, tom = "info") {
      return h("div", { class: `aviso aviso-${tom}`, role: "note" }, texto);
    },

    /** Barras horizontais em SVG. itens: [{ rotulo, valor, total?, texto? }] */
    graficoBarras(itens, { maximo, sufixo = "" } = {}) {
      const max = maximo || Math.max(1, ...itens.map((i) => i.valor));
      const alturaLinha = 30;
      const larguraRotulo = 210;
      const largura = 640;
      const area = largura - larguraRotulo - 70;
      const g = svg("svg", { viewBox: `0 0 ${largura} ${itens.length * alturaLinha + 6}`, class: "grafico", role: "img", "aria-label": "Gráfico de barras" });
      itens.forEach((item, i) => {
        const y = i * alturaLinha + 4;
        const w = Math.round((item.valor / max) * area);
        g.append(
          svg("text", { x: larguraRotulo - 10, y: y + 17, "text-anchor": "end", class: "grafico-rotulo" }, item.rotulo),
          svg("rect", { x: larguraRotulo, y: y + 4, width: area, height: 18, rx: 4, class: "grafico-fundo" }),
          svg("rect", { x: larguraRotulo, y: y + 4, width: Math.max(w, item.valor ? 3 : 0), height: 18, rx: 4, class: "grafico-barra" }),
          svg("text", { x: larguraRotulo + area + 8, y: y + 17, class: "grafico-valor" }, item.texto ?? `${item.valor}${sufixo}`)
        );
      });
      return g;
    },

    /** Colunas verticais em SVG (séries temporais curtas). itens: [{ rotulo, valor, texto? }] */
    graficoColunas(itens, { sufixo = "" } = {}) {
      const max = Math.max(1, ...itens.map((i) => i.valor));
      const largura = 640;
      const altura = 200;
      const base = altura - 28;
      const passo = largura / Math.max(itens.length, 1);
      const larg = Math.min(46, passo * 0.6);
      const g = svg("svg", { viewBox: `0 0 ${largura} ${altura}`, class: "grafico", role: "img", "aria-label": "Gráfico de colunas" });
      g.append(svg("line", { x1: 0, y1: base, x2: largura, y2: base, class: "grafico-eixo" }));
      itens.forEach((item, i) => {
        const hBarra = Math.round((item.valor / max) * (base - 24));
        const x = i * passo + (passo - larg) / 2;
        g.append(
          svg("rect", { x, y: base - hBarra, width: larg, height: hBarra, rx: 3, class: "grafico-barra" }),
          svg("text", { x: x + larg / 2, y: base - hBarra - 6, "text-anchor": "middle", class: "grafico-valor" }, item.texto ?? `${item.valor}${sufixo}`),
          svg("text", { x: x + larg / 2, y: altura - 8, "text-anchor": "middle", class: "grafico-rotulo" }, item.rotulo)
        );
      });
      return g;
    },

    /** Janela modal acessível. acoes: [{ texto, tipo, aoClicar(fechar) }]. Retorna a função fechar. */
    modal(titulo, corpo, acoes = []) {
      const anterior = document.activeElement;
      const fundo = h("div", { class: "modal-fundo" });
      const caixa = h("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "modal-titulo" },
        h("h2", { id: "modal-titulo" }, titulo),
        h("div", { class: "modal-corpo" }, corpo),
        h("div", { class: "modal-acoes" }, acoes.map((a) => ui.botao(a.texto, () => a.aoClicar(fechar), a.tipo || "secundario"))));
      fundo.append(caixa);
      function fechar() {
        fundo.remove();
        document.removeEventListener("keydown", tecla);
        anterior?.focus?.();
      }
      function tecla(ev) {
        if (ev.key === "Escape") fechar();
      }
      fundo.addEventListener("click", (ev) => ev.target === fundo && fechar());
      document.addEventListener("keydown", tecla);
      document.body.append(fundo);
      (caixa.querySelector("input, select, textarea") || caixa.querySelector(".botao-primario") || caixa).focus();
      return fechar;
    },

    confirmar(titulo, mensagem, textoOk = "Confirmar", tipoOk = "primario") {
      return new Promise((ok) => {
        ui.modal(titulo, h("p", null, mensagem), [
          { texto: "Cancelar", aoClicar: (f) => { f(); ok(false); } },
          { texto: textoOk, tipo: tipoOk, aoClicar: (f) => { f(); ok(true); } },
        ]);
      });
    },

    notificar(texto, tom = "sucesso") {
      const area = document.getElementById("notificacoes");
      const el = h("div", { class: `notificacao notificacao-${tom}`, role: "status" }, texto);
      area.append(el);
      setTimeout(() => el.remove(), 4500);
    },
  };

  TJSP.ui = ui;
})();
