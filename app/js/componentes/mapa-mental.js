/* Mapa mental em SVG: árvore da esquerda para a direita, fundo claro, poucas cores, legível na impressão. */
(function () {
  "use strict";
  const { svg } = TJSP.ui;

  const ALTURA_LINHA = 34;
  const ESPACO_COLUNA = 44;
  const FONTE = [15, 13.5, 12.5];

  const largura = (rotulo, nivel) => Math.min(260, Math.round(rotulo.length * FONTE[Math.min(nivel, 2)] * 0.56) + 26);

  function preparar(no, nivel = 0) {
    const filhos = (no.filhos || []).map((f) => preparar(f, nivel + 1));
    const folhas = filhos.length ? filhos.reduce((s, f) => s + f.folhas, 0) : 1;
    return { rotulo: no.rotulo, nivel, filhos, folhas, w: largura(no.rotulo, nivel) };
  }

  function larguraColunas(raiz) {
    const cols = [];
    (function visitar(no) {
      cols[no.nivel] = Math.max(cols[no.nivel] || 0, no.w);
      no.filhos.forEach(visitar);
    })(raiz);
    return cols;
  }

  function posicionar(no, topo, xCols) {
    no.x = xCols[no.nivel];
    if (!no.filhos.length) {
      no.y = topo + ALTURA_LINHA / 2;
      return;
    }
    let cursor = topo;
    for (const f of no.filhos) {
      posicionar(f, cursor, xCols);
      cursor += f.folhas * ALTURA_LINHA;
    }
    no.y = (no.filhos[0].y + no.filhos[no.filhos.length - 1].y) / 2;
  }

  function desenhar(no, g) {
    for (const f of no.filhos) {
      const x1 = no.x + no.w;
      const x2 = f.x;
      const meio = (x1 + x2) / 2;
      g.append(svg("path", { d: `M${x1},${no.y} C${meio},${no.y} ${meio},${f.y} ${x2},${f.y}`, class: "mapa-ligacao" }));
      desenhar(f, g);
    }
    const h = no.nivel === 0 ? 40 : no.nivel === 1 ? 30 : 24;
    const classe = no.nivel === 0 ? "mapa-raiz" : no.nivel === 1 ? "mapa-ramo" : "mapa-folha";
    g.append(
      svg("rect", { x: no.x, y: no.y - h / 2, width: no.w, height: h, rx: no.nivel === 0 ? 10 : 7, class: classe }),
      svg("text", { x: no.x + no.w / 2, y: no.y + FONTE[Math.min(no.nivel, 2)] * 0.36, "text-anchor": "middle", class: `${classe}-texto`, "font-size": FONTE[Math.min(no.nivel, 2)] }, no.rotulo)
    );
  }

  TJSP.ui.mapaMental = function (mapa, titulo) {
    const raiz = preparar(mapa);
    const cols = larguraColunas(raiz);
    const xCols = cols.reduce((acc, w, i) => (acc.push(i ? acc[i - 1] + cols[i - 1] + ESPACO_COLUNA : 8), acc), []);
    posicionar(raiz, 8, xCols);
    const larguraTotal = xCols[xCols.length - 1] + cols[cols.length - 1] + 8;
    const alturaTotal = raiz.folhas * ALTURA_LINHA + 16;
    const el = svg("svg", { viewBox: `0 0 ${larguraTotal} ${alturaTotal}`, class: "mapa-mental", role: "img", "aria-label": `Mapa mental: ${titulo || mapa.rotulo}` });
    desenhar(raiz, el);
    return el;
  };
})();
