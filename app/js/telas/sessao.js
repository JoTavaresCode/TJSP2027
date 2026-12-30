/* Modo sessão: conduz as 5 etapas da rotina diária (prompt mestre §4) com cronômetro. */
(function () {
  "use strict";
  const { h, minutosParaTexto } = TJSP.util;
  const { ui, db } = TJSP;
  const S = TJSP.servicos;
  const A = () => TJSP.ui.sessaoAtiva;
  let relogio = null;

  function acoesDaEtapa(i, sessao, capId, publicado) {
    const cap = (secao, texto) => (publicado ? ui.link(texto, `capitulo/${capId}?secao=${secao}`, "marinho") : null);
    const semApostila = capId && !publicado ? h("p", { class: "texto-pequeno texto-suave" }, "A apostila deste conteúdo ainda não foi publicada. Use o material de sua preferência e registre o tempo normalmente.") : null;
    return [
      [h("p", null, "Revise o conteúdo da aula anterior e as revisões programadas para hoje."), ui.link("Abrir “Revisar hoje”", "revisar-hoje", "marinho")],
      [h("p", null, "Estude o conteúdo novo: objetivo, explicação inicial, conceitos e explicação aprofundada (seções 3 a 7)."), cap("objetivo", "Abrir a apostila no início"), semApostila],
      [h("p", null, "Leia os exemplos práticos e os resolvidos passo a passo, faça anotações e os exercícios de fixação (seções 8 a 14)."), cap("praticos", "Ir para os exemplos"), cap("fixacao", "Ir para os exercícios"), semApostila],
      [h("p", null, "Resolva as questões no estilo da banca e confira o gabarito comentado (seções 15 e 16)."), cap("questoes", "Ir para as questões"), publicado ? null : ui.link("Abrir o banco de questões", "questoes", "marinho")],
      [h("p", null, "Registre erros e dúvidas: confira o caderno de erros e anote o que ficou difícil. A anotação pode ser escrita ao concluir a sessão."), ui.link("Abrir o caderno de erros", "caderno-erros", "marinho")],
    ][i];
  }

  TJSP.telas.sessao = {
    titulo: "Sessão de estudo",
    async render(el, rota) {
      if (relogio) clearInterval(relogio);
      const sessao = await db.get("planoSessoes", rota.args[0]);
      if (!sessao) return TJSP.telas["nao-encontrada"].render(el);
      const perfil = await S.perfil.obter();
      const plano = TJSP.dados.obter("cronograma");
      const fator = perfil.minutosPorDia / plano.minutosPorSessao;
      const etapas = plano.etapas.map((e) => ({ ...e, minutos: Math.round(e.minutos * fator) }));
      const capId = sessao.capitulos[0] || null;
      const publicado = capId && S.conteudo.publicado(capId);
      const recarregar = () => TJSP.rotas.recarregar();

      el.append(ui.cabecalho(sessao.titulo,
        `${sessao.disciplina ? ui.nomeDisciplina(sessao.disciplina) + " · " : ""}${minutosParaTexto(perfil.minutosPorDia)} em 5 etapas`,
        ui.link("Voltar ao cronograma", "cronograma")));

      if (sessao.status === "concluida") {
        el.append(ui.cartao(null, ui.vazio("Esta sessão já foi concluída", `${minutosParaTexto(sessao.minutosEstudados)} registrados.`, ui.link("Ver cronograma", "cronograma", "primario"))));
        return;
      }

      let estado = A().obter();
      if (estado && estado.id !== sessao.id) {
        el.append(ui.aviso(h("span", null, `Há outra sessão em andamento: “${estado.titulo}”. `, h("a", { href: `#/sessao/${estado.id}` }, "Voltar a ela"), " ou descarte-a para começar esta."), "atencao"),
          h("div", { class: "linha-flex mt" }, ui.botao("Descartar a outra sessão e começar esta", () => { A().iniciar(sessao); recarregar(); }, "primario")));
        return;
      }
      if (!estado) {
        el.append(ui.cartao("Como funciona",
          h("ol", null, etapas.map((e) => h("li", null, `${e.nome}: ${e.minutos} min`))),
          h("p", { class: "texto-suave texto-pequeno" }, "O cronômetro continua contando mesmo se você abrir outra tela (uma barra no topo mostra o tempo). Ao final, o tempo estudado é sugerido automaticamente na conclusão da sessão."),
          ui.botao("Começar sessão", () => { A().iniciar(sessao); recarregar(); }, "primario")));
        return;
      }

      // Sessão em andamento
      const relogioGrande = h("div", { class: "relogio" });
      const linhas = etapas.map((e, i) => h("li", { class: "etapa" + (i === estado.etapa ? " atual" : ""), onClick: () => { A().irPara(i); recarregar(); } },
        h("span", { class: "etapa-num" }, i + 1), h("span", { class: "etapa-nome" }, e.nome), h("span", { class: "etapa-tempo", "data-etapa": i })));
      const etapa = etapas[estado.etapa];
      const btnPausa = ui.botao(estado.inicioEtapa ? "Pausar" : "Retomar", () => { estado.inicioEtapa ? A().pausar() : A().retomar(); recarregar(); });

      const concluir = () => {
        const atual = A().obter();
        const minutos = Math.max(1, Math.round(A().totalSegundos(atual) / 60));
        A().pausar();
        TJSP.ui.sessao.concluir(sessao, () => { A().encerrar(); TJSP.rotas.ir("cronograma"); }, minutos);
      };

      el.append(h("div", { class: "grade grade-2" },
        h("section", { class: "cartao destaque" },
          h("h2", { class: "cartao-titulo" }, `Etapa ${estado.etapa + 1} de 5 · ${etapa.nome}`),
          relogioGrande,
          h("p", { class: "texto-suave texto-pequeno sem-margem" }, `Tempo sugerido: ${etapa.minutos} min`),
          h("div", { class: "mt pilha-pequena" }, acoesDaEtapa(estado.etapa, sessao, capId, publicado)),
          h("div", { class: "linha-flex mt" }, btnPausa,
            estado.etapa < 4 ? ui.botao("Próxima etapa →", () => { A().irPara(estado.etapa + 1); recarregar(); }, "marinho") : null,
            ui.botao("Concluir sessão", concluir, "primario"))),
        ui.cartao("Etapas", h("ol", { class: "lista-etapas" }, linhas),
          h("p", { class: "texto-pequeno texto-suave" }, "Clique em uma etapa para ir até ela."),
          ui.botao("Descartar cronômetro", async () => {
            if (await ui.confirmar("Descartar cronômetro?", "O tempo contado nesta tela será perdido. A sessão continua pendente no cronograma.", "Descartar", "perigo")) { A().encerrar(); recarregar(); }
          }, "perigo", { class: "botao botao-perigo botao-pequeno" }))));

      const atualizar = () => {
        const e = A().obter();
        if (!e || !document.body.contains(relogioGrande)) return clearInterval(relogio);
        const seg = A().segundosEtapa(e, e.etapa);
        relogioGrande.textContent = A().mmss(seg);
        relogioGrande.classList.toggle("passou", seg > etapas[e.etapa].minutos * 60);
        el.querySelectorAll(".etapa-tempo").forEach((s) => (s.textContent = A().mmss(A().segundosEtapa(e, Number(s.dataset.etapa)))));
      };
      atualizar();
      relogio = setInterval(atualizar, 1000);
    },
  };
})();
