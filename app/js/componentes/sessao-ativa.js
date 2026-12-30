/* Cronômetro da sessão de estudo (5 etapas). O estado fica no localStorage do navegador
   (conveniência local), para sobreviver à troca de tela e ao recarregamento da página. */
(function () {
  "use strict";
  const { h } = TJSP.util;
  const CHAVE = "tjsp2027.sessaoAtiva";

  function ler() {
    try { return JSON.parse(localStorage.getItem(CHAVE) || "null"); } catch { return null; }
  }
  function gravar(estado) {
    try { estado ? localStorage.setItem(CHAVE, JSON.stringify(estado)) : localStorage.removeItem(CHAVE); } catch { /* sem armazenamento local */ }
    atualizarBarra();
  }
  function fecharEtapa(estado) {
    if (estado.inicioEtapa) {
      estado.acumulado[estado.etapa] += Math.round((Date.now() - estado.inicioEtapa) / 1000);
      estado.inicioEtapa = null;
    }
    return estado;
  }

  const ativa = {
    obter: ler,
    segundosEtapa(estado, i) {
      return estado.acumulado[i] + (i === estado.etapa && estado.inicioEtapa ? Math.round((Date.now() - estado.inicioEtapa) / 1000) : 0);
    },
    totalSegundos(estado) {
      return estado.acumulado.reduce((s, _, i) => s + ativa.segundosEtapa(estado, i), 0);
    },
    iniciar(sessao) {
      gravar({ id: sessao.id, titulo: sessao.titulo, etapa: 0, inicioEtapa: Date.now(), acumulado: [0, 0, 0, 0, 0] });
    },
    pausar() {
      const e = ler();
      if (e) gravar(fecharEtapa(e));
    },
    retomar() {
      const e = ler();
      if (e && !e.inicioEtapa) gravar({ ...e, inicioEtapa: Date.now() });
    },
    irPara(i) {
      const e = ler();
      if (!e) return;
      const rodando = !!e.inicioEtapa;
      fecharEtapa(e);
      gravar({ ...e, etapa: Math.max(0, Math.min(4, i)), inicioEtapa: rodando ? Date.now() : null });
    },
    encerrar() {
      gravar(null);
    },
  };

  const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  function atualizarBarra() {
    const barra = document.getElementById("barra-sessao");
    if (!barra) return;
    const e = ler();
    const naTelaDaSessao = location.hash.startsWith("#/sessao/");
    barra.hidden = !e || naTelaDaSessao;
    if (!e || naTelaDaSessao) return;
    const etapas = TJSP.dados.obter("cronograma").etapas;
    barra.replaceChildren(
      h("span", null, h("strong", null, e.inicioEtapa ? "Sessão em andamento" : "Sessão pausada"), ` · Etapa ${e.etapa + 1}/5: ${etapas[e.etapa].nome} · ${mmss(ativa.segundosEtapa(e, e.etapa))} (total ${mmss(ativa.totalSegundos(e))})`),
      h("a", { href: `#/sessao/${e.id}`, class: "botao botao-primario botao-pequeno" }, "Voltar à sessão"));
  }

  setInterval(atualizarBarra, 1000);
  window.addEventListener("hashchange", atualizarBarra);
  window.addEventListener("storage", atualizarBarra);

  TJSP.ui.sessaoAtiva = { ...ativa, mmss, atualizarBarra };
})();
