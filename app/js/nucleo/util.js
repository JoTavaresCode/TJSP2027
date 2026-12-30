/* Utilitários gerais: criação de elementos sem innerHTML, formatação e soma de verificação. */
(function () {
  "use strict";

  function anexar(el, filhos) {
    for (const f of filhos.flat(Infinity)) {
      if (f == null || f === false) continue;
      el.append(f instanceof Node ? f : document.createTextNode(String(f)));
    }
    return el;
  }

  /** h("div", { class: "x", onClick: fn }, "texto", outroNo) */
  function h(tag, attrs, ...filhos) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === "class") el.className = v;
        else if (k === "html") el.innerHTML = v; // somente para SVG/ícones estáticos do próprio app
        else if (k === "style" && typeof v === "object")
          for (const [p, valor] of Object.entries(v)) p.startsWith("--") ? el.style.setProperty(p, valor) : (el.style[p] = valor);
        else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === "value") el.value = v;
        else if (v === true) el.setAttribute(k, "");
        else el.setAttribute(k, v);
      }
    }
    return anexar(el, filhos);
  }

  /** Substitui o conteúdo de um elemento aceitando listas aninhadas e ignorando null/false. */
  function substituir(el, ...filhos) {
    el.replaceChildren();
    return anexar(el, filhos);
  }

  function minutosParaTexto(min) {
    min = Math.round(min || 0);
    const hrs = Math.floor(min / 60);
    const m = min % 60;
    if (!hrs) return `${m} min`;
    return m ? `${hrs}h ${m}min` : `${hrs}h`;
  }

  function pct(parte, total) {
    return total ? Math.round((parte / total) * 100) : 0;
  }

  /** FNV-1a 32 bits — soma de verificação do backup (funciona em file://). */
  function fnv1a(texto) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < texto.length; i++) {
      hash ^= texto.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash.toString(16).padStart(8, "0");
  }

  function agoraISO() {
    return new Date().toISOString();
  }

  function plural(n, singular, pluralTexto) {
    return `${n} ${n === 1 ? singular : pluralTexto || singular + "s"}`;
  }

  function agruparPor(lista, chave) {
    const mapa = new Map();
    for (const item of lista) {
      const k = typeof chave === "function" ? chave(item) : item[chave];
      if (!mapa.has(k)) mapa.set(k, []);
      mapa.get(k).push(item);
    }
    return mapa;
  }

  TJSP.util = { h, anexar, substituir, minutosParaTexto, pct, fnv1a, agoraISO, plural, agruparPor };
})();
