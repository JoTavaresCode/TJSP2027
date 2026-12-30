/* Caderno de erros automático: cada questão errada, com o assunto do edital, para refazer até superar. */
(function () {
  "use strict";
  const { h, plural, agruparPor } = TJSP.util;
  const { ui, datas } = TJSP;
  const S = TJSP.servicos;
  const STATUS = { aberto: ["Para refazer", "atencao"], revisando: ["Acertou 1 vez", "info"], superado: ["Superado", "sucesso"] };

  TJSP.telas["caderno-erros"] = {
    titulo: "Caderno de erros",
    async render(el, rota) {
      const mostrarSuperados = rota.query.superados === "1";
      const [registros, todas, textos, marcas, favoritas] = await Promise.all([
        S.questoes.caderno(), S.conteudo.questoes(), S.conteudo.textos(), S.questoes.marcas(), S.favoritos.ids("questao"),
      ]);
      const porId = new Map(todas.map((q) => [q.id, q]));
      const abertos = registros.filter((r) => r.status !== "superado");
      const visiveis = mostrarSuperados ? registros : abertos;
      const edital = TJSP.dados.obter("edital");

      el.append(ui.cabecalho("Caderno de erros",
        `Toda questão errada entra aqui automaticamente. Ela é superada depois de ${S.questoes.ACERTOS_PARA_SUPERAR} acertos seguidos.`,
        abertos.length ? ui.botao(`Refazer todas (${abertos.length})`, () => {
          try { sessionStorage.setItem("tjsp2027.filaQuestoes", JSON.stringify(abertos.map((r) => r.id))); } catch { /* sem sessão */ }
          TJSP.rotas.ir("questoes?modo=resolver&i=0&aval=1");
        }, "primario") : null,
        ui.link(mostrarSuperados ? "Ocultar superados" : "Mostrar superados", mostrarSuperados ? "caderno-erros" : "caderno-erros?superados=1")));

      if (!registros.length) {
        el.append(ui.cartao(null, ui.vazio("Seu caderno de erros está vazio", "Quando você errar uma questão, ela aparecerá aqui com o assunto do edital, para revisão.", ui.link("Ir para o banco de questões", "questoes", "primario"))));
        return;
      }

      // Assuntos que mais geram erros
      const porAssunto = [...agruparPor(abertos, (r) => `${ui.nomeDisciplina(r.disciplina)} · ${r.subassunto}`)].map(([k, l]) => ({ rotulo: k, valor: l.length })).sort((a, b) => b.valor - a.valor).slice(0, 8);
      if (porAssunto.length) el.append(ui.cartao("Assuntos com mais erros pendentes", ui.graficoBarras(porAssunto)));

      for (const [disc, lista] of agruparPor(visiveis, "disciplina")) {
        const cartao = h("section", { class: "cartao mt" }, h("h2", { class: "cartao-titulo" }, `${ui.nomeDisciplina(disc)} · ${plural(lista.length, "questão", "questões")}`));
        for (const r of lista) {
          const q = porId.get(r.id);
          const area = h("div");
          const nota = h("textarea", { rows: 2, placeholder: "Por que errei? O que preciso lembrar?", "aria-label": `Anotação sobre ${r.id}` }, r.nota || "");
          nota.value = r.nota || "";
          const [rotulo, tom] = STATUS[r.status];
          const topicos = edital.topicos.filter((t) => r.topicos?.includes(t.id)).map((t) => t.id).join(", ");
          cartao.append(h("div", { class: "item item-erro" },
            h("div", { class: "item-principal" },
              h("div", { class: "item-titulo" }, h("span", { class: "id-topico" }, r.id), " ", r.assunto, " › ", r.subassunto),
              h("div", { class: "item-meta" }, ui.etiqueta(rotulo, tom), h("span", null, `${plural(r.erros, "erro", "erros")} · último em ${datas.curta(r.ultimaData)} · edital: ${topicos}`),
                h("a", { href: `#/capitulo/${r.capitulo}` }, "rever o capítulo")),
              h("details", null, h("summary", null, "Minha anotação"), nota,
                ui.botao("Salvar anotação", async () => { await S.questoes.anotarErro(r.id, nota.value.trim()); ui.notificar("Anotação salva."); }, "secundario", { class: "botao botao-secundario botao-pequeno" })),
              area),
            h("div", { class: "item-acoes" }, q ? ui.botao("Refazer", (ev) => {
              ev.target.disabled = true;
              area.replaceChildren(ui.questao(q, {
                texto: q.textoBase ? textos.get(q.textoBase) : null, favorita: favoritas.has(q.id), dificil: marcas.get(q.id)?.dificil,
                contexto: { origem: "caderno" },
              }).el);
            }, "marinho", { class: "botao botao-marinho botao-pequeno" }) : null)));
        }
        el.append(cartao);
      }
    },
  };
})();
