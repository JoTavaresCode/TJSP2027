/* Banco de questões (prompt mestre §8): filtros, uma questão por vez, refazer erradas, desempenho. */
(function () {
  "use strict";
  const { h, plural, pct } = TJSP.util;
  const { puro } = TJSP.texto;
  const { ui } = TJSP;
  const S = TJSP.servicos;
  const CHAVE_FILA = "tjsp2027.filaQuestoes";
  const DIF = { 1: "Fácil", 2: "Médio", 3: "Difícil" };
  const SITUACAO = { nunca: "Nunca respondida", acertou: "Acertou na última vez", errou: "Errou na última vez" };

  function salvarFila(ids) {
    try { sessionStorage.setItem(CHAVE_FILA, JSON.stringify(ids)); } catch { /* sem armazenamento de sessão: a fila é recalculada */ }
  }
  function lerFila() {
    try { return JSON.parse(sessionStorage.getItem(CHAVE_FILA) || "null"); } catch { return null; }
  }

  function filtrar(todas, f, ctx) {
    return todas.filter((q) =>
      (f.aval === "1" || !q.avaliacaoFinal) &&
      (!f.disciplina || ctx.disciplinaDe(q) === f.disciplina) &&
      (!f.assunto || q.subassunto === f.assunto) &&
      (!f.dificuldade || String(q.dificuldade) === f.dificuldade) &&
      (!f.categoria || q.categoria === f.categoria) &&
      (!f.situacao || (ctx.situacoes.get(q.id) || "nunca") === f.situacao) &&
      (f.favoritas !== "1" || ctx.favoritas.has(q.id)) &&
      (f.dificeis !== "1" || ctx.marcas.get(q.id)?.dificil));
  }

  async function opcoesQuestao(q, ctx) {
    return {
      texto: q.textoBase ? ctx.textos.get(q.textoBase) : null,
      favorita: ctx.favoritas.has(q.id), dificil: ctx.marcas.get(q.id)?.dificil, contexto: { origem: "banco" },
    };
  }

  TJSP.telas.questoes = {
    titulo: "Banco de questões",
    async render(el, rota) {
      const f = rota.query;
      const [todas, textos, situacoes, marcas, favoritas, estat] = await Promise.all([
        S.conteudo.questoes(), S.conteudo.textos(), S.questoes.situacoes(), S.questoes.marcas(), S.favoritos.ids("questao"), S.questoes.estatisticas(),
      ]);
      const disciplinaDe = (q) => S.conteudo.catalogo(q.capitulo)?.disciplina;
      const ctx = { textos, situacoes, marcas, favoritas, disciplinaDe };
      const edital = TJSP.dados.obter("edital");

      // Uma questão específica (link de favoritos)
      if (f.id) {
        const q = todas.find((x) => x.id === f.id);
        el.append(ui.cabecalho("Banco de questões", null, ui.link("Voltar ao banco", "questoes")));
        el.append(q ? ui.questao(q, await opcoesQuestao(q, ctx)).el : ui.cartao(null, ui.vazio("Questão não encontrada")));
        return;
      }

      // Modo: uma questão por vez
      if (f.modo === "resolver") {
        const fila = lerFila() || filtrar(todas, f, ctx).map((q) => q.id);
        const i = Math.max(0, Math.min(Number(f.i) || 0, fila.length - 1));
        const q = todas.find((x) => x.id === fila[i]);
        const ir = (n) => { const qs = new URLSearchParams(f); qs.set("i", n); TJSP.rotas.ir(`questoes?${qs}`); };
        el.append(ui.cabecalho("Resolver questões", fila.length ? `Questão ${i + 1} de ${fila.length}` : null, ui.link("Encerrar e voltar ao banco", "questoes")));
        if (!q) { el.append(ui.cartao(null, ui.vazio("Nenhuma questão nesta seleção"))); return; }
        el.append(ui.barra(pct(i + 1, fila.length)));
        el.append(h("div", { class: "mt" }, ui.questao(q, await opcoesQuestao(q, ctx)).el));
        el.append(h("div", { class: "linha-flex espaco-entre mt" },
          ui.botao("← Anterior", () => ir(i - 1), "secundario", { disabled: i === 0 }),
          i < fila.length - 1 ? ui.botao("Próxima →", () => ir(i + 1), "marinho") : ui.link("Concluir", "questoes", "primario")));
        return;
      }

      // Lista com filtros (descarta a fila de uma resolução anterior)
      try { sessionStorage.removeItem(CHAVE_FILA); } catch { /* sem armazenamento de sessão */ }
      const visiveis = filtrar(todas, f, ctx);
      el.append(ui.cabecalho("Banco de questões", `${todas.filter((q) => !q.avaliacaoFinal).length} questões disponíveis para treino · fonte de cada questão identificada`));
      el.append(h("div", { class: "grade grade-4" },
        ui.metrica("Respostas registradas", String(estat.total), estat.total ? null : "nenhuma ainda"),
        ui.metrica("Percentual de acertos", estat.pct === null ? "—" : `${estat.pct}%`, estat.total ? `${estat.acertos} acertos` : "sem dados"),
        ui.metrica("Questões erradas pendentes", String(await S.questoes.contarErrosAbertos()), "no caderno de erros"),
        ui.metrica("Favoritas", String(favoritas.size))));

      if (estat.porDisciplina.size) {
        el.append(h("div", { class: "mt" }, ui.cartao("Acertos por disciplina", ui.graficoBarras([...estat.porDisciplina].map(([d, v]) => ({
          rotulo: ui.nomeDisciplina(d), valor: pct(v.acertos, v.total), texto: `${pct(v.acertos, v.total)}% (${v.acertos}/${v.total})`,
        })), { maximo: 100 }))));
      }

      const campos = {};
      const aplicar = () => {
        const qs = new URLSearchParams();
        for (const [k, c] of Object.entries(campos)) {
          const v = c.type === "checkbox" ? (c.checked ? "1" : "") : c.value;
          if (v) qs.set(k, v);
        }
        TJSP.rotas.ir("questoes" + (qs.toString() ? "?" + qs : ""));
      };
      const sel = (k, rotulo, opcoes) => {
        campos[k] = h("select", { id: `fq-${k}`, onChange: aplicar }, h("option", { value: "" }, "Todos"), opcoes.map(([v, t]) => h("option", { value: v, selected: f[k] === v }, t)));
        return h("div", { class: "campo sem-margem" }, h("label", { for: `fq-${k}` }, rotulo), campos[k]);
      };
      const chk = (k, rotulo) => {
        campos[k] = h("input", { type: "checkbox", id: `fq-${k}`, checked: f[k] === "1", onChange: aplicar });
        return h("label", { class: "linha-flex", for: `fq-${k}` }, campos[k], rotulo);
      };
      const discComQuestoes = [...new Set(todas.map(disciplinaDe))];
      const assuntos = [...new Set(todas.filter((q) => !f.disciplina || disciplinaDe(q) === f.disciplina).map((q) => q.subassunto))].sort();
      el.append(h("div", { class: "filtros mt" },
        sel("disciplina", "Disciplina", edital.disciplinas.filter((d) => discComQuestoes.includes(d.id)).map((d) => [d.id, d.nome])),
        sel("assunto", "Assunto", assuntos.map((a) => [a, a])),
        sel("dificuldade", "Dificuldade", Object.entries(DIF)),
        sel("situacao", "Situação", Object.entries(SITUACAO)),
        sel("categoria", "Origem", [["autoral", "Autoral"], ["oficial", "Oficial (fonte identificada)"], ["revisao", "Revisão"]])));
      el.append(h("div", { class: "filtros" }, chk("favoritas", "Só favoritas"), chk("dificeis", "Só marcadas como difíceis"),
        chk("aval", "Incluir questões das avaliações finais")));
      if (f.aval === "1") el.append(ui.aviso("Atenção: as questões das avaliações finais servem para medir o domínio do capítulo. Resolvê-las antes da avaliação pode distorcer o resultado.", "atencao"));

      const iniciar = (lista) => { salvarFila(lista.map((q) => q.id)); const qs = new URLSearchParams(f); qs.set("modo", "resolver"); qs.set("i", "0"); TJSP.rotas.ir(`questoes?${qs}`); };
      const erradas = todas.filter((q) => situacoes.get(q.id) === "errou");
      el.append(h("div", { class: "linha-flex mt" },
        ui.botao(`Resolver uma por vez (${visiveis.length})`, () => iniciar(visiveis), "primario", { disabled: !visiveis.length }),
        ui.botao(`Refazer as erradas (${erradas.length})`, () => { salvarFila(erradas.map((q) => q.id)); TJSP.rotas.ir("questoes?modo=resolver&situacao=errou&i=0"); }, "marinho", { disabled: !erradas.length })));

      const cartao = h("section", { class: "cartao mt" }, h("h2", { class: "cartao-titulo" }, plural(visiveis.length, "questão encontrada", "questões encontradas")));
      if (!visiveis.length) cartao.append(ui.vazio("Nenhuma questão com esses filtros"));
      else cartao.append(h("ul", { class: "lista" }, visiveis.map((q) => {
        const sit = situacoes.get(q.id) || "nunca";
        return h("li", { class: "item" },
          h("div", { class: "item-principal" },
            h("div", { class: "item-titulo" }, h("span", { class: "id-topico" }, q.id), " ", puro(q.enunciado).slice(0, 110) + (q.enunciado.length > 110 ? "…" : "")),
            h("div", { class: "item-meta" }, ui.disciplina(disciplinaDe(q)), ui.etiqueta(q.subassunto, "info"), ui.etiqueta(DIF[q.dificuldade]),
              sit !== "nunca" ? ui.etiqueta(sit === "acertou" ? "Acertou" : "Errou", sit === "acertou" ? "sucesso" : "atencao") : null,
              favoritas.has(q.id) ? ui.etiqueta("★ Favorita") : null, marcas.get(q.id)?.dificil ? ui.etiqueta("⚑ Difícil", "atencao") : null,
              q.avaliacaoFinal ? ui.etiqueta("Avaliação final") : null)),
          h("div", { class: "item-acoes" }, ui.link("Abrir", `questoes?id=${q.id}`)));
      })));
      el.append(cartao);
    },
  };
})();
