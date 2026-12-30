/* Renderização dos blocos de conteúdo das apostilas (usada na tela e na versão para impressão). */
(function () {
  "use strict";
  const { h } = TJSP.util;
  const { rico } = TJSP.texto;

  function textoTreino(t, opcoes = {}) {
    if (!t) return h("p", { class: "aviso aviso-atencao" }, "Texto não encontrado.");
    const corpo = t.svg
      ? h("div", { class: "texto-imagem", html: t.svg, style: t.larguraMax ? { "--largura-max": `${t.larguraMax}px` } : null }) // SVG estático, autoral, do próprio conteúdo
      : h("div", { class: t.versos ? "texto-versos" : "texto-prosa" },
          t.paragrafos.map((p, i) => h("p", null, !t.versos && t.paragrafos.length > 1 ? h("span", { class: "num-paragrafo", "aria-hidden": "true" }, `${i + 1}`) : null, rico(p))));
    return h("figure", { class: "texto-treino" + (opcoes.compacto ? " compacto" : ""), id: opcoes.ancora ? `texto-${t.id}` : null },
      h("div", { class: "texto-cabecalho" }, h("strong", null, t.titulo), h("span", null, t.genero)),
      corpo,
      h("figcaption", null, t.autoria));
  }

  function bloco(b, ctx) {
    switch (b.tipo) {
      case "p":
        return h("p", null, rico(b.texto));
      case "definicao":
        return h("div", { class: "bloco-definicao" }, h("dt", null, b.termo), h("dd", null, rico(b.texto)));
      case "atencao":
        return h("div", { class: "bloco-atencao" }, b.titulo ? h("strong", { class: "bloco-rotulo" }, b.titulo) : h("strong", { class: "bloco-rotulo" }, "Atenção"), h("p", null, rico(b.texto)));
      case "aviso":
        return h("div", { class: "aviso aviso-legal" }, rico(b.texto));
      case "complementar":
        return h("div", { class: "bloco-complementar" }, h("strong", { class: "bloco-rotulo" }, "Conteúdo complementar — não consta do edital"), h("p", null, rico(b.texto)));
      case "exemplo":
        return h("div", { class: "bloco-exemplo" }, h("strong", { class: "bloco-rotulo" }, b.titulo || "Exemplo"),
          b.texto ? h("p", null, rico(b.texto)) : null,
          b.itens ? h("ul", null, b.itens.map((i) => h("li", null, rico(i)))) : null);
      case "lista":
        return h(b.ordenada ? "ol" : "ul", { class: "bloco-lista" }, b.itens.map((i) => h("li", null, rico(i))));
      case "passos":
        return h("ol", { class: "bloco-passos" }, b.itens.map((i) => h("li", null, rico(i))));
      case "fluxo":
        return h("div", { class: "bloco-fluxo", role: "list" }, b.etapas.map((e, i) => [
          i ? h("span", { class: "fluxo-seta", "aria-hidden": "true" }, "→") : null,
          h("div", { class: "fluxo-etapa", role: "listitem" }, h("span", { class: "fluxo-num" }, i + 1), h("span", null, rico(e))),
        ]));
      case "tabela":
        return h("div", { class: "tabela-rolagem bloco-tabela" }, h("table", null,
          h("thead", null, h("tr", null, b.cabecalho.map((c) => h("th", null, rico(c))))),
          h("tbody", null, b.linhas.map((l) => h("tr", null, l.map((c) => h("td", null, rico(c))))))));
      case "frase":
        return h("div", { class: "bloco-frase" }, b.rotulo ? h("span", { class: "etiqueta etiqueta-info" }, b.rotulo) : null,
          h("p", null, b.partes.map((p) => (p.marca ? h("span", { class: "marcado", "data-rotulo": p.marca }, p.t) : rico(p.t)))));
      case "texto":
        return textoTreino(ctx.textos.get(b.ref), { ancora: true });
      case "figura":
        return h("figure", { class: "bloco-figura" },
          h("div", { class: "texto-imagem", html: b.svg, style: b.larguraMax ? { "--largura-max": `${b.larguraMax}px` } : null }), // SVG autoral do próprio conteúdo
          h("figcaption", null, rico(b.legenda)));
      case "artigo-de-lei":
        return h("blockquote", { class: "bloco-lei" }, h("p", null, rico(b.texto)),
          h("footer", null, `Fonte: ${b.fonte} · consultado em ${TJSP.datas.curta(b.consultadoEm)}`));
      default:
        return h("p", { class: "aviso aviso-atencao" }, `Bloco desconhecido: ${b.tipo}`);
    }
  }

  const blocos = (lista, ctx) => (lista || []).map((b) => bloco(b, ctx));

  /** As 20 seções obrigatórias (prompt mestre §5), na ordem de exibição. */
  const SECOES = [
    { n: 1, id: "materia", titulo: "Nome da matéria" },
    { n: 2, id: "edital", titulo: "Tópico correspondente do edital" },
    { n: 3, id: "objetivo", titulo: "Objetivo da aula" },
    { n: 4, id: "aprender", titulo: "O que você vai aprender" },
    { n: 5, id: "inicial", titulo: "Explicação inicial para iniciantes" },
    { n: 6, id: "conceitos", titulo: "Conceitos fundamentais" },
    { n: 7, id: "aprofundada", titulo: "Explicação aprofundada" },
    { n: 8, id: "praticos", titulo: "Exemplos práticos" },
    { n: 9, id: "resolvidos", titulo: "Exemplos resolvidos passo a passo" },
    { n: 10, id: "vunesp", titulo: "Atenção: como a VUNESP pode cobrar" },
    { n: 11, id: "erros", titulo: "Erros comuns dos candidatos" },
    { n: 12, id: "quadro", titulo: "Quadro de memorização" },
    { n: 13, id: "mapa", titulo: "Mapa mental" },
    { n: 14, id: "fixacao", titulo: "Exercícios de fixação" },
    { n: 15, id: "questoes", titulo: "Questões autorais no estilo VUNESP" },
    { n: 16, id: "gabarito", titulo: "Gabarito comentado" },
    { n: 17, id: "resumo", titulo: "Resumo da aula" },
    { n: 18, id: "revisao", titulo: "Revisão rápida" },
    { n: 19, id: "tarefa", titulo: "Tarefa prática" },
    { n: 20, id: "dominio", titulo: "Critério de domínio e avaliação final" },
  ];

  function exemploResolvido(ex, ctx) {
    return h("div", { class: "exemplo-resolvido" },
      h("h4", null, ex.titulo),
      ex.texto ? h("blockquote", { class: "citacao" }, rico(ex.texto)) : null,
      h("p", null, h("strong", null, "Pergunta: "), rico(ex.pergunta)),
      h("ol", { class: "bloco-passos" }, ex.passos.map((p) => h("li", null, rico(p)))),
      h("p", { class: "resposta-final" }, h("strong", null, "Resposta: "), rico(ex.resposta)));
  }

  function quadro(q) {
    return bloco({ tipo: "tabela", cabecalho: q.cabecalho, linhas: q.linhas });
  }

  TJSP.ui.apostila = { bloco, blocos, textoTreino, exemploResolvido, quadro, SECOES };
})();
