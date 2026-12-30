/* Questão de múltipla escolha interativa (5 alternativas), com gabarito comentado,
   favorito e marcação de "difícil". Modos:
   - imediato: corrige ao responder (aula, banco de questões, caderno de erros);
   - prova: só guarda a resposta; quem chama decide quando corrigir (avaliação final, simulados). */
(function () {
  "use strict";
  const { h } = TJSP.util;
  const { rico } = TJSP.texto;
  const { ui } = TJSP;
  const S = TJSP.servicos;
  const LETRAS = ["A", "B", "C", "D", "E"];
  const DIFICULDADE = { 1: "Fácil", 2: "Médio", 3: "Difícil" };

  function origemTexto(q) {
    if (q.categoria === "autoral") return "Questão autoral no estilo da banca — não é questão oficial.";
    if (q.categoria === "oficial") return `Questão oficial: ${q.origem.banca}, ${q.origem.prova} (${q.origem.ano}).`;
    return "Questão de revisão (autoral).";
  }

  /**
   * opcoes: { numero, texto (objeto do texto-base), mostrarTexto, modo, contexto, favorita, dificil, aoResponder(acertou, letra) }
   * Retorna { el, resposta(), corrigir() }.
   */
  function questao(q, opcoes = {}) {
    const modo = opcoes.modo || "imediato";
    const nome = `q-${q.id}-${Math.random().toString(36).slice(2, 7)}`;
    let escolhida = null;
    let corrigida = false;
    const inicio = Date.now();

    const alternativas = LETRAS.map((l) => {
      const input = h("input", { type: "radio", name: nome, value: l, onChange: () => { escolhida = l; botao.disabled = false; } });
      return { l, input, label: h("label", { class: "alternativa" }, input, h("span", { class: "alt-letra" }, l), h("span", { class: "alt-texto" }, rico(q.alternativas[l]))) };
    });
    const feedback = h("div", { class: "questao-feedback", hidden: true });
    const botao = ui.botao(modo === "prova" ? "Confirmar resposta" : "Responder", () => (modo === "prova" ? confirmar() : corrigir(true)), "primario", { disabled: true });

    const btnFav = ui.botao(opcoes.favorita ? "★ Favorita" : "☆ Favoritar", async () => {
      const agora = await S.favoritos.alternar("questao", q.id, `${q.id} — ${TJSP.texto.puro(q.enunciado).slice(0, 70)}`, `questoes?id=${q.id}`);
      btnFav.textContent = agora ? "★ Favorita" : "☆ Favoritar";
    }, "secundario", { class: "botao botao-secundario botao-pequeno" });
    const btnDif = ui.botao(opcoes.dificil ? "⚑ Marcada como difícil" : "⚐ Marcar como difícil", async () => {
      const agora = await S.questoes.alternarDificil(q.id);
      btnDif.textContent = agora ? "⚑ Marcada como difícil" : "⚐ Marcar como difícil";
    }, "secundario", { class: "botao botao-secundario botao-pequeno" });

    let blocoTexto = null;
    if (opcoes.texto) {
      const conteudoTexto = ui.apostila.textoTreino(opcoes.texto, { compacto: true });
      blocoTexto = h("details", { class: "questao-texto", open: opcoes.mostrarTexto !== false }, h("summary", null, `Texto: ${opcoes.texto.titulo}`), conteudoTexto);
    }

    const el = h("article", { class: "questao", id: `questao-${q.id}` },
      h("header", { class: "questao-cabecalho" },
        h("strong", null, opcoes.numero ? `Questão ${opcoes.numero}` : "Questão"),
        h("span", { class: "id-topico" }, q.id),
        ui.etiqueta(DIFICULDADE[q.dificuldade]),
        ui.etiqueta(q.subassunto, "info")),
      blocoTexto,
      h("p", { class: "questao-enunciado" }, rico(q.enunciado)),
      h("div", { class: "alternativas", role: "radiogroup" }, alternativas.map((a) => a.label)),
      h("div", { class: "linha-flex questao-acoes" }, botao, btnFav, btnDif),
      feedback,
      h("p", { class: "questao-origem" }, origemTexto(q)));

    function travar() {
      alternativas.forEach((a) => (a.input.disabled = true));
    }

    function confirmar() {
      travar();
      botao.disabled = true;
      botao.textContent = `Resposta registrada: ${escolhida}`;
      opcoes.aoResponder?.(null, escolhida);
    }

    async function corrigir(registrar) {
      if (corrigida) return;
      corrigida = true;
      travar();
      botao.hidden = true;
      const acertou = escolhida === q.correta;
      for (const a of alternativas) {
        if (a.l === q.correta) a.label.classList.add("correta");
        else if (a.l === escolhida) a.label.classList.add("errada");
      }
      feedback.hidden = false;
      const topicos = TJSP.dados.obter("edital").topicos.filter((t) => q.topicosEdital.includes(t.id));
      TJSP.util.substituir(feedback,
        h("p", { class: acertou ? "resultado acerto" : "resultado erro" },
          escolhida == null ? `Sem resposta. Gabarito: ${q.correta}.` : acertou ? `Você acertou! Gabarito: ${q.correta}.` : `Resposta incorreta. Você marcou ${escolhida}; o gabarito é ${q.correta}.`),
        h("p", null, h("strong", null, "Por que está certa: "), rico(q.justificativa)),
        h("div", null, h("strong", null, "Por que as outras estão erradas:"),
          h("ul", null, LETRAS.filter((l) => l !== q.correta).map((l) => h("li", null, h("strong", null, `${l}) `), rico(q.porQueErradas[l]))))),
        h("p", { class: "texto-pequeno texto-suave" }, "Edital: ", topicos.map((t) => `${t.id} — ${t.texto}`).join(" · ")),
        !acertou && registrar ? h("p", { class: "texto-pequeno texto-suave" }, "Esta questão foi registrada no seu caderno de erros.") : null);
      if (registrar && escolhida != null) {
        await S.questoes.responder(q, escolhida, { ...(opcoes.contexto || {}), segundos: Math.round((Date.now() - inicio) / 1000) });
        opcoes.aoResponder?.(acertou, escolhida);
      }
      return acertou;
    }

    return { el, resposta: () => escolhida, corrigir };
  }

  TJSP.ui.questao = questao;
})();
