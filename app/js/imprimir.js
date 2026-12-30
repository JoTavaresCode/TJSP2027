/* Versão imprimível de um capítulo (imprimir.html?cap=ID): capa, sumário, as 20 seções,
   exercícios e questões sem respostas e, ao final, o gabarito comentado e as referências. */
(function () {
  "use strict";
  const { h } = TJSP.util;
  const { rico } = TJSP.texto;
  const { ui, datas } = TJSP;
  const S = TJSP.servicos;
  const LETRAS = ["A", "B", "C", "D", "E"];

  function secao(def, ...conteudo) {
    return h("section", { class: "secao-apostila", id: `sec-${def.id}` }, h("h2", null, h("span", { class: "secao-num" }, def.n), def.titulo), conteudo);
  }

  function questaoImpressa(q, n, textosMostrados, textos) {
    const partes = [];
    if (q.textoBase && !textosMostrados.has(q.textoBase)) {
      textosMostrados.add(q.textoBase);
      partes.push(h("p", { class: "instrucao-texto" }, `Leia o texto “${textos.get(q.textoBase).titulo}” para responder às questões seguintes.`), ui.apostila.textoTreino(textos.get(q.textoBase)));
    }
    partes.push(h("div", { class: "questao-impressa" },
      h("p", null, h("strong", null, `${n}. `), h("span", { class: "id-topico" }, `(${q.id}) `), rico(q.enunciado)),
      h("ol", { class: "alternativas-impressas", type: "A" }, LETRAS.map((l) => h("li", null, rico(q.alternativas[l]))))));
    return partes;
  }

  function exercicioImpresso(ex, n) {
    const corpo = [h("p", null, h("strong", null, `${n}. `), rico(ex.tipo === "lacuna" ? ex.enunciado.replace(/\[(\d+)\]/g, " ( ____ ) ") : ex.enunciado))];
    if (ex.tipo === "certo-errado") corpo.push(h("p", { class: "texto-pequeno" }, "(   ) Certo     (   ) Errado"));
    if (ex.tipo === "multipla") corpo.push(h("ol", { class: "alternativas-impressas", type: "A" }, ex.alternativas.map((a) => h("li", null, rico(a)))));
    if (ex.tipo === "lacuna") corpo.push(h("p", { class: "texto-pequeno" }, `Opções: ${[...new Set(ex.lacunas.flatMap((l) => l.opcoes))].join(" / ")}`));
    if (ex.tipo === "associacao") corpo.push(h("p", { class: "texto-pequeno" }, `Opções: ${ex.opcoes.join(" · ")}`), h("ul", null, ex.itens.map((it) => h("li", null, "(______________) ", rico(it.texto)))));
    if (ex.tipo === "resposta-curta") corpo.push(h("div", { class: "linhas-resposta" }, Array.from({ length: 5 }, () => h("div", { class: "linha-resposta" }))));
    return h("div", { class: "questao-impressa" }, corpo);
  }

  function respostaExercicio(ex) {
    if (ex.tipo === "certo-errado") return `${ex.correta ? "Certo" : "Errado"}. ${ex.explicacao}`;
    if (ex.tipo === "multipla") return `${"ABCDE"[ex.correta]}. ${ex.explicacao}`;
    if (ex.tipo === "lacuna") return `${ex.lacunas.map((l) => l.resposta).join(" / ")}. ${ex.explicacao}`;
    if (ex.tipo === "associacao") return `${ex.itens.map((it) => `${TJSP.texto.puro(it.texto)} → ${it.resposta}`).join("; ")}. ${ex.explicacao}`;
    return `Resposta-modelo: ${ex.modelo}`;
  }

  function gabaritoQuestao(q, n) {
    return h("div", { class: "gabarito-item" },
      h("p", null, h("strong", null, `${n}. ${q.id} — ${q.correta}. `), rico(q.justificativa)),
      h("ul", { class: "texto-pequeno" }, LETRAS.filter((l) => l !== q.correta).map((l) => h("li", null, h("strong", null, `${l}) `), rico(q.porQueErradas[l])))));
  }

  async function montar() {
    const raiz = document.getElementById("documento");
    const id = new URLSearchParams(location.search).get("cap");
    const cat = S.conteudo.catalogo(id);
    if (!cat || !S.conteudo.publicado(id)) {
      raiz.replaceChildren(h("p", null, "Capítulo não encontrado ou ainda não publicado."));
      return;
    }
    const edital = TJSP.dados.obter("edital");
    const disc = edital.disciplinas.find((d) => d.id === cat.disciplina);
    const [cap, textos] = await Promise.all([S.conteudo.capitulo(id), S.conteudo.textos()]);
    const s = cap.secoes;
    const [qAula, qAval] = await Promise.all([S.conteudo.questoesPorId(s.questoesEstiloVunesp), S.conteudo.questoesPorId(s.avaliacaoFinal.questoes)]);
    const ctx = { textos };
    const SEC = Object.fromEntries(ui.apostila.SECOES.map((d) => [d.id, d]));
    const rotulo = `${disc.nome} — Capítulo ${cap.numero}: ${cap.titulo}`;
    document.title = `${rotulo} · TJSP Aprovação 2027`;
    // Cabeçalho das páginas (margem superior) com o nome do capítulo
    document.head.append(h("style", null,
      `@page { @top-left { content: ${JSON.stringify(`TJSP Aprovação 2027 · ${disc.nome} — Cap. ${cap.numero}`)}; font-size: 8pt; color: #555; } }\n` +
      "@page :first { @top-left { content: none; } }"));

    const topicos = edital.topicos.filter((t) => cap.topicosEdital.includes(t.id));
    const textosQuestoes = new Set();
    const textosAval = new Set();

    TJSP.util.substituir(raiz,
      // Capa
      h("section", { class: "capa" },
        h("img", { src: "assets/icone.svg", alt: "", class: "capa-logo" }),
        h("p", { class: "capa-marca" }, "TJSP Aprovação 2027"),
        h("p", { class: "capa-cargo" }, "Preparação para Escrevente Técnico Judiciário"),
        h("h1", null, disc.nome),
        h("p", { class: "capa-capitulo" }, `Capítulo ${cap.numero}`),
        h("p", { class: "capa-titulo" }, cap.titulo),
        h("div", { class: "capa-edital" }, h("strong", null, "Tópicos do edital:"), h("ul", null, topicos.map((t) => h("li", null, `${t.id} — ${t.texto}`)))),
        h("p", { class: "capa-versao" }, `Versão ${cap.versao} · ${datas.curta(cap.atualizadoEm)}`),
        h("p", { class: "capa-aviso" }, "Este é um material independente de preparação para concursos públicos. Não possui vínculo oficial com o Tribunal de Justiça do Estado de São Paulo ou com a Fundação VUNESP.")),
      // Sumário
      h("section", { class: "sumario-impresso" }, h("h2", null, "Sumário"),
        h("ol", null, ui.apostila.SECOES.map((d) => h("li", null, d.titulo)), h("li", { value: 21 }, "Gabarito comentado completo"), h("li", { value: 22 }, "Referências normativas"))),
      // Seções
      secao(SEC.materia, h("p", null, h("strong", null, disc.nome), ` — Bloco ${disc.bloco}${disc.questoes ? ` (${disc.questoes} questões)` : ""}.`)),
      secao(SEC.edital, h("ul", null, topicos.map((t) => h("li", null, `${t.id} — ${t.texto} (${t.referencia})`)))),
      secao(SEC.objetivo, h("p", null, rico(s.objetivo))),
      secao(SEC.aprender, h("ul", null, s.oQueVaiAprender.map((i) => h("li", null, rico(i))))),
      secao(SEC.inicial, ui.apostila.blocos(s.explicacaoInicial, ctx)),
      secao(SEC.conceitos, h("dl", { class: "grade-definicoes" }, ui.apostila.blocos(s.conceitosFundamentais, ctx))),
      secao(SEC.aprofundada, s.explicacaoAprofundada.map((sub) => h("div", { class: "subsecao" }, h("h3", null, sub.titulo), ui.apostila.blocos(sub.blocos, ctx)))),
      secao(SEC.praticos, ui.apostila.blocos(s.exemplosPraticos, ctx)),
      secao(SEC.resolvidos, s.exemplosResolvidos.map((ex) => ui.apostila.exemploResolvido(ex, ctx))),
      secao(SEC.vunesp, ui.apostila.blocos(s.comoVunespCobra, ctx)),
      secao(SEC.erros, ui.apostila.bloco({ tipo: "tabela", cabecalho: ["Erro comum", "Como evitar"], linhas: s.errosComuns.map((e) => [e.erro, e.correcao]) })),
      secao(SEC.quadro, ui.apostila.quadro(s.quadroMemorizacao)),
      secao(SEC.mapa, h("div", { class: "mapa-container" }, ui.mapaMental(s.mapaMental, cap.titulo))),
      secao(SEC.fixacao, s.exerciciosFixacao.map((ex, i) => exercicioImpresso(ex, i + 1)), h("p", { class: "texto-pequeno" }, "Respostas no gabarito comentado, ao final.")),
      secao(SEC.questoes, h("p", { class: "texto-pequeno" }, "Questões autorais no estilo da banca — não são questões oficiais."), qAula.flatMap((q, i) => questaoImpressa(q, i + 1, textosQuestoes, textos))),
      secao(SEC.gabarito, h("table", { class: "gabarito-tabela" },
        h("tbody", null, h("tr", null, qAula.map((q, i) => h("td", null, h("strong", null, i + 1), h("br"), q.correta))))),
        h("p", { class: "texto-pequeno" }, "Os comentários de cada questão estão no gabarito comentado completo, ao final.")),
      secao(SEC.resumo, h("ul", null, s.resumo.map((r) => h("li", null, rico(r))))),
      secao(SEC.revisao, h("dl", { class: "revisao-impressa" }, s.revisaoRapida.flatMap((c) => [h("dt", null, rico(c.pergunta)), h("dd", null, rico(c.resposta))]))),
      secao(SEC.tarefa, h("h3", null, s.tarefaPratica.titulo), h("ol", null, s.tarefaPratica.instrucoes.map((i) => h("li", null, rico(i))))),
      secao(SEC.dominio, h("p", null, rico(s.criterioDominio.descricao)),
        h("ul", { class: "checklist-impresso" }, s.criterioDominio.checklist.map((c) => h("li", null, "☐ ", rico(c)))),
        h("h3", null, "Avaliação final"), h("p", null, rico(s.avaliacaoFinal.instrucoes)),
        qAval.flatMap((q, i) => questaoImpressa(q, i + 1, textosAval, textos))),
      // Gabarito completo
      h("section", { class: "secao-apostila quebra-antes" }, h("h2", null, h("span", { class: "secao-num" }, 21), "Gabarito comentado completo"),
        h("h3", null, "Exercícios de fixação"), h("ol", null, s.exerciciosFixacao.map((ex) => h("li", null, rico(respostaExercicio(ex))))),
        h("h3", null, "Questões da aula"), qAula.map((q, i) => gabaritoQuestao(q, i + 1)),
        h("h3", null, "Avaliação final"), qAval.map((q, i) => gabaritoQuestao(q, i + 1))),
      h("section", { class: "secao-apostila" }, h("h2", null, h("span", { class: "secao-num" }, 22), "Referências normativas"),
        h("ul", null, cap.referencias.map((r) => h("li", null, r)), h("li", null, `Fonte primária: ${edital.edital.nome} — ${edital.edital.organizadora}, assinado em ${datas.curta(edital.edital.assinadoEm)}.`)),
        h("p", { class: "texto-pequeno" }, cap.autoria)));
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("botao-imprimir").addEventListener("click", () => window.print());
    montar().catch((e) => {
      console.error(e);
      document.getElementById("documento").textContent = "Não foi possível montar a versão para impressão: " + e.message;
    });
  });
})();
