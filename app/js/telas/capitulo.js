/* Leitor de apostila: as 20 seções obrigatórias, exercícios, questões, avaliação final e progresso. */
(function () {
  "use strict";
  const { h, plural } = TJSP.util;
  const { rico } = TJSP.texto;
  const { ui, datas, db } = TJSP;
  const S = TJSP.servicos;

  function irPara(idSecao) {
    document.getElementById(`sec-${idSecao}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function emProducao(el, cat, disc, edital, dataPrevista) {
    el.append(h("p", { class: "texto-pequeno sem-margem" }, h("a", { href: "#/biblioteca" }, "Biblioteca"), " › ", h("a", { href: `#/biblioteca?disciplina=${disc.id}` }, disc.nome)));
    el.append(ui.cabecalho(`${disc.nome} — Capítulo ${cat.numero}`, cat.titulo));
    el.append(ui.cartao("Tópicos do edital cobertos", h("ul", { class: "lista" }, cat.topicos.map((id) => {
      const t = edital.topicos.find((x) => x.id === id);
      return h("li", { class: "item" }, h("div", { class: "item-principal" }, h("div", null, h("span", { class: "id-topico" }, id), " ", t.texto), h("div", { class: "item-meta" }, t.referencia)));
    }))));
    el.append(h("div", { class: "mt" }, ui.cartao("Apostila", ui.vazio("Apostila em produção",
      `O conteúdo completo deste capítulo será publicado progressivamente no Passo 3, na ordem do cronograma.${dataPrevista ? ` Data prevista de estudo: ${datas.curta(dataPrevista)}.` : ""}`))));
  }

  function secao(def, ...conteudo) {
    return h("section", { class: "secao-apostila", id: `sec-${def.id}` }, h("h2", null, h("span", { class: "secao-num" }, def.n), def.titulo), conteudo);
  }

  async function avaliacaoFinal(cap, questoesAval, textos, prog, aoTerminar) {
    const af = cap.secoes.avaliacaoFinal;
    const area = h("div", { class: "avaliacao-area" });
    const historico = (prog?.avaliacoes || []).slice(-5).reverse();
    const iniciar = () => {
      const componentes = questoesAval.map((q, i) => ui.questao(q, { numero: i + 1, modo: "prova", contexto: { origem: "avaliacao", ref: cap.id } }));
      const resultado = h("div");
      const btnCorrigir = ui.botao("Corrigir avaliação", async () => {
        const semResposta = componentes.filter((c) => c.resposta() == null).length;
        if (semResposta && !(await ui.confirmar("Corrigir agora?", `${plural(semResposta, "questão está", "questões estão")} sem resposta e ${semResposta === 1 ? "será contada" : "serão contadas"} como erro.`, "Corrigir"))) return;
        btnCorrigir.disabled = true;
        let acertos = 0;
        for (const c of componentes) acertos += (await c.corrigir(true)) ? 1 : 0;
        const aprovado = await S.questoes.registrarAvaliacao(cap, acertos, componentes.length);
        resultado.replaceChildren(ui.aviso(h("div", null,
          h("strong", null, `Resultado: ${acertos} de ${componentes.length} acertos (${Math.round((acertos / componentes.length) * 100)}%).`),
          h("p", { class: "sem-margem" }, aprovado
            ? "Critério de domínio atingido! O capítulo agora aparece como dominado na Biblioteca e no Edital."
            : `O mínimo para dominar o conteúdo é ${Math.round(af.acertoMinimo * 100)}%. Revise os comentários abaixo e as seções indicadas, e refaça a avaliação quando quiser.`)), aprovado ? "sucesso" : "atencao"));
        resultado.scrollIntoView({ behavior: "smooth", block: "center" });
        aoTerminar?.();
      }, "primario");
      TJSP.util.substituir(area,
        ui.aviso(af.instrucoes),
        af.textoBase ? ui.apostila.textoTreino(textos.get(af.textoBase)) : null,
        componentes.map((c) => c.el),
        h("div", { class: "linha-flex mt" }, btnCorrigir),
        resultado);
    };
    TJSP.util.anexar(area, [
      h("p", null, af.instrucoes),
      historico.length ? h("div", null, h("strong", null, "Suas tentativas recentes:"), h("ul", null, historico.map((a) => h("li", null, `${datas.curta(a.data)}: ${a.acertos}/${a.total}${a.aprovado ? " — dominado" : ""}`)))) : null,
      ui.botao(historico.length ? "Refazer avaliação final" : "Iniciar avaliação final", iniciar, "marinho")]);
    return area;
  }

  TJSP.telas.capitulo = {
    titulo: "Capítulo",
    async render(el, rota) {
      const id = rota.args[0];
      const cat = S.conteudo.catalogo(id);
      if (!cat) return TJSP.telas["nao-encontrada"].render(el);
      const edital = TJSP.dados.obter("edital");
      const disc = edital.disciplinas.find((d) => d.id === cat.disciplina);
      const sessoes = await S.cronograma.listar();
      const sessaoDoCap = sessoes.find((s) => s.capitulos.includes(id));
      if (!S.conteudo.publicado(id)) return emProducao(el, cat, disc, edital, sessaoDoCap?.data);

      const [cap, textos, prog, marcas, favQuestoes, favCap, favMapa] = await Promise.all([
        S.conteudo.capitulo(id), S.conteudo.textos(), db.get("progressoCapitulo", id), S.questoes.marcas(),
        S.favoritos.ids("questao"), S.favoritos.existe("capitulo", id), S.favoritos.existe("mapa", id),
      ]);
      const s = cap.secoes;
      const [questoesAula, questoesAval] = await Promise.all([S.conteudo.questoesPorId(s.questoesEstiloVunesp), S.conteudo.questoesPorId(s.avaliacaoFinal.questoes)]);
      const ctx = { textos };
      const SEC = Object.fromEntries(ui.apostila.SECOES.map((d) => [d.id, d]));
      this.titulo = `${disc.nome} — Cap. ${cap.numero}`;

      // Cabeçalho e ações
      const btnFav = ui.botao(favCap ? "★ Nos favoritos" : "☆ Favoritar capítulo", async () => {
        const agora = await S.favoritos.alternar("capitulo", id, `${disc.nome} — Cap. ${cap.numero}: ${cap.titulo}`, `capitulo/${id}`);
        btnFav.textContent = agora ? "★ Nos favoritos" : "☆ Favoritar capítulo";
      });
      const status = prog?.dominado ? "dominado" : prog?.concluido ? "estudado" : "nao-iniciado";
      el.append(h("p", { class: "texto-pequeno sem-margem" }, h("a", { href: "#/biblioteca" }, "Biblioteca"), " › ", h("a", { href: `#/biblioteca?disciplina=${disc.id}` }, disc.nome)));
      el.append(ui.cabecalho(`${disc.nome} — Capítulo ${cap.numero}`, cap.titulo,
        sessaoDoCap && S.cronograma.ehAberta(sessaoDoCap) ? ui.link("Iniciar sessão de estudo", `sessao/${sessaoDoCap.id}`, "primario") : null,
        btnFav,
        h("a", { class: "botao botao-secundario", href: `imprimir.html?cap=${id}`, target: "_blank", rel: "noopener" }, "Imprimir / PDF")));
      el.append(h("div", { class: "linha-flex texto-pequeno texto-suave" }, ui.selo(status),
        h("span", null, `Versão ${cap.versao} · atualizada em ${datas.curta(cap.atualizadoEm)}`),
        sessaoDoCap?.data ? h("span", null, `· Cronograma: ${datas.curta(sessaoDoCap.data)}`) : null));

      // Sumário lateral (desktop) e seletor (celular)
      const sumario = h("nav", { class: "sumario-capitulo", "aria-label": "Seções do capítulo" },
        h("strong", null, "Seções"),
        h("ol", null, ui.apostila.SECOES.map((d) => h("li", null, h("a", { href: `#/capitulo/${id}?secao=${d.id}`, onClick: (ev) => { ev.preventDefault(); irPara(d.id); } }, d.titulo)))));
      const seletor = h("select", { class: "seletor-secao", "aria-label": "Ir para a seção", onChange: (ev) => irPara(ev.target.value) },
        ui.apostila.SECOES.map((d) => h("option", { value: d.id }, `${d.n}. ${d.titulo}`)));

      const topicos = edital.topicos.filter((t) => cap.topicosEdital.includes(t.id));
      const errosPorCap = (await S.questoes.caderno()).filter((e) => e.capitulo === id && e.status !== "superado").length;
      const exFeitos = Object.keys(prog?.exercicios || {}).length;

      // Revisão rápida: cartões que revelam a resposta
      const cartoesRevisao = s.revisaoRapida.map((c) => {
        const resp = h("p", { class: "cartao-resposta", hidden: true }, rico(c.resposta));
        return h("div", { class: "cartao-revisao" }, h("p", { class: "cartao-pergunta" }, rico(c.pergunta)), resp,
          ui.botao("Mostrar resposta", (ev) => { resp.hidden = !resp.hidden; ev.target.textContent = resp.hidden ? "Mostrar resposta" : "Esconder"; }, "secundario", { class: "botao botao-secundario botao-pequeno" }));
      });

      // Checklist de domínio (persistido no progresso do capítulo)
      const marcados = new Set(prog?.checklist || []);
      const checklist = s.criterioDominio.checklist.map((item, i) => h("label", { class: "linha-flex item-checklist" },
        h("input", { type: "checkbox", checked: marcados.has(i), onChange: async (ev) => {
          ev.target.checked ? marcados.add(i) : marcados.delete(i);
          const atual = (await db.get("progressoCapitulo", id)) || { id, concluido: false, dominado: false };
          await db.put("progressoCapitulo", { ...atual, checklist: [...marcados], atualizadoEm: TJSP.util.agoraISO() });
        } }), rico(item)));

      // Questões da aula: o texto aparece aberto só na primeira questão de cada texto
      const textoJaMostrado = new Set();
      const listaQuestoes = questoesAula.map((q, i) => {
        const primeira = q.textoBase && !textoJaMostrado.has(q.textoBase);
        if (q.textoBase) textoJaMostrado.add(q.textoBase);
        return ui.questao(q, {
          numero: i + 1, texto: q.textoBase ? textos.get(q.textoBase) : null, mostrarTexto: primeira,
          favorita: favQuestoes.has(q.id), dificil: marcas.get(q.id)?.dificil, contexto: { origem: "capitulo", ref: id },
        }).el;
      });

      const artigo = h("article", { class: "apostila" },
        seletor,
        secao(SEC.materia, h("p", { class: "destaque-materia" }, disc.nome),
          h("p", { class: "texto-suave" }, `Bloco ${disc.bloco} da prova objetiva${disc.questoes ? ` · ${disc.questoes} questões` : disc.bloco === "II" ? " · Conhecimentos em Direito (30 questões no bloco)" : ""}${disc.eliminatoria ? " · bloco eliminatório (mínimo de 50%)" : ""}.`)),
        secao(SEC.edital,
          h("ul", { class: "lista" }, topicos.map((t) => h("li", { class: "item" }, h("div", { class: "item-principal" }, h("div", null, h("span", { class: "id-topico" }, t.id), " ", t.texto), h("div", { class: "item-meta" }, t.referencia))))),
          h("ul", { class: "texto-pequeno texto-suave" }, cap.referencias.map((r) => h("li", null, r)))),
        secao(SEC.objetivo, h("p", { class: "paragrafo-destaque" }, rico(s.objetivo))),
        secao(SEC.aprender, h("ul", { class: "lista-check" }, s.oQueVaiAprender.map((i) => h("li", null, rico(i))))),
        secao(SEC.inicial, ui.apostila.blocos(s.explicacaoInicial, ctx)),
        secao(SEC.conceitos, h("dl", { class: "grade-definicoes" }, ui.apostila.blocos(s.conceitosFundamentais, ctx))),
        secao(SEC.aprofundada, s.explicacaoAprofundada.map((sub) => h("div", { class: "subsecao" }, h("h3", null, sub.titulo), ui.apostila.blocos(sub.blocos, ctx)))),
        secao(SEC.praticos, ui.apostila.blocos(s.exemplosPraticos, ctx)),
        secao(SEC.resolvidos, s.exemplosResolvidos.map((ex) => ui.apostila.exemploResolvido(ex, ctx))),
        secao(SEC.vunesp, ui.apostila.blocos(s.comoVunespCobra, ctx)),
        secao(SEC.erros, h("div", { class: "tabela-rolagem" }, h("table", null,
          h("thead", null, h("tr", null, h("th", null, "Erro comum"), h("th", null, "Como evitar"))),
          h("tbody", null, s.errosComuns.map((e) => h("tr", null, h("td", null, rico(e.erro)), h("td", null, rico(e.correcao)))))))),
        secao(SEC.quadro, ui.apostila.quadro(s.quadroMemorizacao)),
        secao(SEC.mapa, h("div", { class: "mapa-container" }, ui.mapaMental(s.mapaMental, cap.titulo)),
          h("div", { class: "linha-flex" },
            ui.link("Ver em tela cheia", `mapas?cap=${id}`),
            (() => { const b = ui.botao(favMapa ? "★ Mapa nos favoritos" : "☆ Favoritar mapa", async () => {
              const agora = await S.favoritos.alternar("mapa", id, `Mapa mental — ${cap.titulo}`, `mapas?cap=${id}`);
              b.textContent = agora ? "★ Mapa nos favoritos" : "☆ Favoritar mapa";
            }); return b; })())),
        secao(SEC.fixacao,
          h("p", { class: "texto-suave" }, `${s.exerciciosFixacao.length} exercícios curtos para fixar os conceitos.${exFeitos ? ` Você já fez ${exFeitos}.` : ""}`),
          s.exerciciosFixacao.map((ex, i) => ui.exercicio(ex, { capituloId: id, numero: i + 1, textos }))),
        secao(SEC.questoes,
          ui.aviso("Questões autorais criadas para este material, no estilo das provas da banca. Não são questões oficiais. Cada resposta fica registrada no seu desempenho; os erros vão para o caderno de erros."),
          errosPorCap ? h("p", { class: "texto-pequeno" }, `Você tem ${plural(errosPorCap, "questão errada", "questões erradas")} deste capítulo no `, h("a", { href: "#/caderno-erros" }, "caderno de erros"), ".") : null,
          listaQuestoes),
        secao(SEC.gabarito, h("details", { class: "gabarito" }, h("summary", null, "Mostrar o gabarito comentado das questões da aula"),
          h("ol", null, questoesAula.map((q) => h("li", null, h("strong", null, `${q.id}: ${q.correta}`), " — ", rico(q.justificativa)))),
          h("p", { class: "texto-pequeno texto-suave" }, "As explicações de cada alternativa errada aparecem na própria questão, depois de respondida."))),
        secao(SEC.resumo, h("ul", { class: "lista-resumo" }, s.resumo.map((r) => h("li", null, rico(r))))),
        secao(SEC.revisao, h("div", { class: "grade grade-2" }, cartoesRevisao)),
        secao(SEC.tarefa, h("h3", null, s.tarefaPratica.titulo), h("ol", null, s.tarefaPratica.instrucoes.map((i) => h("li", null, rico(i)))),
          s.tarefaPratica.tempoEstimado ? h("p", { class: "texto-suave texto-pequeno" }, `Tempo estimado: ${s.tarefaPratica.tempoEstimado}`) : null),
        secao(SEC.dominio, h("p", null, rico(s.criterioDominio.descricao)), h("div", { class: "checklist" }, checklist),
          h("h3", null, "Avaliação final"), await avaliacaoFinal(cap, questoesAval, textos, prog)),
        h("p", { class: "aviso aviso-legal mt" }, cap.autoria));

      el.append(h("div", { class: "capitulo-layout" }, sumario, artigo));
      if (rota.query.secao) setTimeout(() => irPara(rota.query.secao), 50);
    },
  };
})();
