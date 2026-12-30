/* Exercícios de fixação interativos: múltipla escolha, certo/errado, lacuna, associação e resposta curta. */
(function () {
  "use strict";
  const { h } = TJSP.util;
  const { rico } = TJSP.texto;
  const { ui } = TJSP;
  const S = TJSP.servicos;

  function resultado(acertou, explicacao) {
    return h("div", { class: "questao-feedback" },
      h("p", { class: acertou ? "resultado acerto" : "resultado erro" }, acertou ? "Correto!" : "Ainda não."),
      explicacao ? h("p", null, rico(explicacao)) : null);
  }

  TJSP.ui.exercicio = function (ex, { capituloId, numero, textos }) {
    const area = h("div");
    const el = h("article", { class: "exercicio", id: `exercicio-${ex.id}` },
      h("header", { class: "questao-cabecalho" }, h("strong", null, `Exercício ${numero}`), ui.etiqueta({
        multipla: "Múltipla escolha", "certo-errado": "Certo ou errado", lacuna: "Complete", associacao: "Associe", "resposta-curta": "Resposta escrita",
      }[ex.tipo], "info")),
      area);

    const registrar = (acertou) => S.questoes.registrarExercicio(capituloId, ex.id, acertou);
    const enunciado = h("p", { class: "questao-enunciado" }, rico(ex.enunciado));

    if (ex.tipo === "certo-errado") {
      const saida = h("div");
      const responder = (valor) => {
        const acertou = valor === ex.correta;
        botoes.forEach((b) => (b.disabled = true));
        saida.replaceChildren(resultado(acertou, `Gabarito: ${ex.correta ? "Certo" : "Errado"}. ${ex.explicacao}`));
        registrar(acertou);
      };
      const botoes = [ui.botao("Certo", () => responder(true)), ui.botao("Errado", () => responder(false))];
      area.append(enunciado, h("div", { class: "linha-flex" }, botoes), saida);
    }

    if (ex.tipo === "multipla") {
      const nome = `ex-${ex.id}`;
      const labels = ex.alternativas.map((a, i) => h("label", { class: "alternativa" }, h("input", { type: "radio", name: nome, value: i }), h("span", { class: "alt-letra" }, "ABCDE"[i]), h("span", { class: "alt-texto" }, rico(a))));
      const saida = h("div");
      area.append(enunciado, h("div", { class: "alternativas" }, labels), ui.botao("Verificar", () => {
        const marcada = area.querySelector(`input[name="${nome}"]:checked`);
        if (!marcada) return ui.notificar("Escolha uma alternativa.", "erro");
        const acertou = Number(marcada.value) === ex.correta;
        labels.forEach((l, i) => { l.classList.toggle("correta", i === ex.correta); l.classList.toggle("errada", i === Number(marcada.value) && !acertou); l.querySelector("input").disabled = true; });
        saida.replaceChildren(resultado(acertou, ex.explicacao));
        registrar(acertou);
      }, "primario"), saida);
    }

    if (ex.tipo === "lacuna") {
      const selects = ex.lacunas.map((l, i) => h("select", { "aria-label": `Lacuna ${i + 1}` }, h("option", { value: "" }, "—"), l.opcoes.map((o) => h("option", { value: o }, o))));
      const partes = ex.enunciado.split(/\[(\d+)\]/);
      const frase = h("p", { class: "questao-enunciado" }, partes.map((p, i) => (i % 2 ? selects[Number(p) - 1] : rico(p))));
      const saida = h("div");
      area.append(frase, ui.botao("Verificar", () => {
        if (selects.some((s) => !s.value)) return ui.notificar("Preencha todas as lacunas.", "erro");
        const acertou = selects.every((s, i) => s.value === ex.lacunas[i].resposta);
        selects.forEach((s, i) => { s.disabled = true; s.classList.add(s.value === ex.lacunas[i].resposta ? "campo-certo" : "campo-errado"); });
        saida.replaceChildren(resultado(acertou, `Respostas: ${ex.lacunas.map((l) => l.resposta).join(" / ")}. ${ex.explicacao}`));
        registrar(acertou);
      }, "primario"), saida);
    }

    if (ex.tipo === "associacao") {
      const linhas = ex.itens.map((it) => ({ it, select: h("select", { "aria-label": it.texto }, h("option", { value: "" }, "Escolha…"), ex.opcoes.map((o) => h("option", { value: o }, o))) }));
      const saida = h("div");
      area.append(enunciado,
        h("table", { class: "tabela-compacta tabela-associacao" }, h("tbody", null, linhas.map(({ it, select }) => h("tr", null, h("td", null, rico(it.texto)), h("td", null, select))))),
        ui.botao("Verificar", () => {
          if (linhas.some((l) => !l.select.value)) return ui.notificar("Associe todos os itens.", "erro");
          let certos = 0;
          for (const { it, select } of linhas) {
            const ok = select.value === it.resposta;
            certos += ok;
            select.disabled = true;
            select.classList.add(ok ? "campo-certo" : "campo-errado");
            if (!ok) select.after(h("span", { class: "texto-pequeno correcao" }, ` → ${it.resposta}`));
          }
          const acertou = certos === linhas.length;
          saida.replaceChildren(resultado(acertou, `${certos} de ${linhas.length} corretos. ${ex.explicacao}`));
          registrar(acertou);
        }, "primario"), saida);
    }

    if (ex.tipo === "resposta-curta") {
      const campo = h("textarea", { rows: 4, placeholder: "Escreva sua resposta aqui…", "aria-label": "Sua resposta" });
      const saida = h("div");
      const texto = ex.textoBase ? textos.get(ex.textoBase) : null;
      TJSP.util.anexar(area, [enunciado,
        texto ? h("details", { class: "questao-texto" }, h("summary", null, `Texto: ${texto.titulo}`), ui.apostila.textoTreino(texto, { compacto: true })) : null,
        campo,
        ui.botao("Comparar com a resposta-modelo", () => {
          if (!campo.value.trim()) return ui.notificar("Escreva sua resposta antes de comparar.", "erro");
          const marcas = ex.criterios.map((c) => h("label", { class: "linha-flex" }, h("input", { type: "checkbox" }), rico(c)));
          saida.replaceChildren(h("div", { class: "questao-feedback" },
            h("p", null, h("strong", null, "Resposta-modelo: "), rico(ex.modelo)),
            h("p", null, h("strong", null, "Autoavaliação — marque o que a sua resposta cumpre:")),
            marcas,
            h("p", { class: "texto-pequeno texto-suave" }, "Respostas escritas não recebem correção automática: compare com o modelo e com os critérios. Se tiver dúvida, peça a revisão de um professor."),
            ui.botao("Registrar autoavaliação", (ev) => {
              const acertou = marcas.every((m) => m.querySelector("input").checked);
              ev.target.disabled = true;
              registrar(acertou);
              ui.notificar(acertou ? "Registrado: todos os critérios atendidos." : "Registrado. Revise os critérios não marcados.");
            }, "primario")));
        }, "primario"), saida]);
    }

    return el;
  };
})();
