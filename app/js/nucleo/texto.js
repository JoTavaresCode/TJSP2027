/* Marcação leve do conteúdo, convertida em nós (sem innerHTML):
   **negrito**, *itálico*, ==destaque== e quebras de linha. */
(function () {
  "use strict";
  const { h } = TJSP.util;
  const PADRAO = /(\*\*[^*]+\*\*|==[^=]+==|\*[^*\s][^*]*\*)/g;

  function linha(texto) {
    const nos = [];
    let ultimo = 0;
    for (const m of texto.matchAll(PADRAO)) {
      if (m.index > ultimo) nos.push(texto.slice(ultimo, m.index));
      const t = m[0];
      if (t.startsWith("**")) nos.push(h("strong", null, t.slice(2, -2)));
      else if (t.startsWith("==")) nos.push(h("mark", null, t.slice(2, -2)));
      else nos.push(h("em", null, t.slice(1, -1)));
      ultimo = m.index + t.length;
    }
    if (ultimo < texto.length) nos.push(texto.slice(ultimo));
    return nos;
  }

  /** Retorna uma lista de nós; "\n" vira <br>. */
  function rico(texto) {
    if (texto == null) return [];
    const partes = String(texto).split("\n");
    return partes.flatMap((p, i) => (i ? [h("br"), ...linha(p)] : linha(p)));
  }

  /** Texto puro (para títulos de página, aria-label etc.). */
  const puro = (texto) => String(texto ?? "").replace(/\*\*|==|\*/g, "");

  TJSP.texto = { rico, puro };
})();
