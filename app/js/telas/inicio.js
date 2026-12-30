/* Painel inicial (prompt mestre §11). */
(function () {
  "use strict";
  const { h, minutosParaTexto, pct, plural } = TJSP.util;
  const { ui, datas } = TJSP;
  const S = TJSP.servicos;

  function saudacao() {
    const hora = new Date().getHours();
    return hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
  }

  function itemSessao(s, recarregar) {
    return h("li", { class: `item ${s.status}` },
      h("div", { class: "item-principal" },
        h("div", { class: "item-titulo" }, s.titulo),
        h("div", { class: "item-meta" }, s.disciplina ? ui.disciplina(s.disciplina) : null, ui.etiqueta(ui.TIPOS[s.tipo]), ui.selo(s.status),
          s.opcional ? ui.etiqueta("Feriado: opcional", "atencao") : null)),
      h("div", { class: "item-acoes" }, ui.sessao.botoes(s, recarregar)));
  }

  TJSP.telas.inicio = {
    titulo: "Início",
    async render(el) {
      const r = await S.desempenho.resumo();
      const { perfil, estat } = r;
      const recarregar = () => TJSP.rotas.recarregar();
      const hoje = estat.hoje;
      const nome = perfil.nome ? `, ${perfil.nome}` : "";
      const progressoGeral = pct(estat.concluidas, estat.total);
      const datasOficiais = TJSP.dados.obter("edital").datasOficiais.filter((d) => d.data >= hoje).slice(0, 3);
      const diasBackup = await S.backup.diasDesdeUltimo();
      const temDados = estat.concluidas > 0;

      // Cabeçalho com contagem regressiva
      el.append(h("div", { class: "heroi" },
        h("div", null, h("h1", null, `${saudacao()}${nome}!`), h("p", null, datas.longa(hoje) + (perfil.horarioEstudo ? ` · Horário de estudo: ${perfil.horarioEstudo}` : ""))),
        h("div", { class: "heroi-contagem" },
          h("strong", null, r.diasAteProva > 0 ? r.diasAteProva : r.diasAteProva === 0 ? "Hoje" : "—"),
          h("span", null, r.diasAteProva > 0 ? `dias até a prova (${datas.curta(perfil.dataProva)})` : r.diasAteProva === 0 ? "é o dia da prova" : "a data da prova já passou"))));

      if (!perfil.nome)
        el.append(h("div", { class: "mt" }, ui.aviso(h("span", null, "Bem-vinda! Para personalizar o painel, informe seu nome em ", h("a", { href: "#/configuracoes" }, "Configurações"), "."))));
      if (temDados && (diasBackup === null || diasBackup >= 7))
        el.append(h("div", { class: "mt" }, ui.aviso(h("span", null,
          diasBackup === null ? "Você ainda não fez nenhum backup. " : `Seu último backup foi há ${diasBackup} dias. `,
          "Os dados ficam guardados só neste navegador. ", h("a", { href: "#/configuracoes" }, "Fazer backup agora"), "."), "atencao")));

      // Próxima atividade + sessões do dia
      const proxima = estat.proxima;
      const cartaoProxima = h("section", { class: "cartao destaque" }, h("h2", { class: "cartao-titulo" }, "Próxima atividade"));
      if (proxima) {
        TJSP.util.anexar(cartaoProxima, [
          h("p", { class: "item-titulo sem-margem", style: { fontSize: "1.15rem" } }, proxima.titulo),
          h("div", { class: "item-meta", style: { margin: "6px 0 12px" } },
            proxima.disciplina ? ui.disciplina(proxima.disciplina) : null, ui.selo(proxima.status),
            h("span", null, proxima.data === hoje ? "Hoje" : `${datas.diaCurto(proxima.data)}, ${datas.curta(proxima.data)}`)),
          h("div", { class: "linha-flex" }, ui.sessao.botoes(proxima, recarregar),
            proxima.capitulos[0] && S.conteudo.publicado(proxima.capitulos[0]) ? ui.link("Abrir apostila", `capitulo/${proxima.capitulos[0]}`) : ui.link("Ver cronograma", "cronograma")),
          proxima.capitulos[0] && !S.conteudo.publicado(proxima.capitulos[0])
            ? h("p", { class: "texto-pequeno texto-suave mt sem-margem" }, "A apostila deste conteúdo ainda está em produção.") : null]);
      } else {
        cartaoProxima.append(ui.vazio("Nenhuma atividade pendente", "Todo o cronograma foi concluído."));
      }

      const cartaoDia = ui.cartao("Cronograma de hoje");
      if (estat.doDia.length) cartaoDia.append(h("ul", { class: "lista" }, estat.doDia.map((s) => itemSessao(s, recarregar))));
      else {
        const fer = S.cronograma.feriadoDe(hoje);
        cartaoDia.append(ui.vazio(fer ? fer.nome : "Sem sessão hoje", fer ? "Dia de descanso." : "Hoje não há sessão programada. Aproveite para revisar ou descansar."));
      }
      if (estat.atrasadas.length)
        cartaoDia.append(ui.aviso(h("span", null, `Você tem ${plural(estat.atrasadas.length, "sessão atrasada", "sessões atrasadas")}. `, h("a", { href: "#/cronograma?status=atrasada" }, "Ver e reprogramar")), "atencao"));

      el.append(h("div", { class: "grade grade-2 mt" }, cartaoProxima, cartaoDia));

      // Indicadores
      el.append(h("div", { class: "grade grade-4 mt" },
        h("div", { class: "metrica" },
          h("span", { class: "metrica-rotulo" }, "Progresso geral"),
          h("strong", { class: "metrica-valor" }, `${progressoGeral}%`),
          ui.barra(progressoGeral, "Progresso geral do cronograma"),
          h("span", { class: "metrica-detalhe" }, `${estat.concluidas} de ${estat.total} sessões`)),
        ui.metrica("Horas estudadas", estat.minutos ? minutosParaTexto(estat.minutos) : "0h", temDados ? "registradas nas sessões" : "nenhuma sessão concluída ainda"),
        ui.metrica("Questões resolvidas", String(r.questoesResolvidas), r.questoesResolvidas ? null : "nenhuma resolvida ainda"),
        ui.metrica("Percentual de acertos", r.pctAcerto === null ? "—" : `${r.pctAcerto}%`, r.pctAcerto === null ? "sem questões resolvidas" : null),
        ui.metrica("Matérias concluídas", String(r.materiasConcluidas.length), `${r.materiasPendentes.length} pendentes`),
        ui.metrica("Redações produzidas", String(r.redacoes), r.redacoes ? null : "o laboratório chega no Passo 4"),
        ui.metrica("Revisões atrasadas", String(r.revisoesAtrasadas), r.revisoesAtrasadas ? "veja em \"Revisar hoje\"" : "nenhuma", { alerta: r.revisoesAtrasadas > 0 }),
        ui.metrica("Sessões atrasadas", String(estat.atrasadas.length), estat.semVaga.length ? `${estat.semVaga.length} sem data` : "no cronograma", { alerta: estat.atrasadas.length > 0 })));

      // Progresso por matéria + datas oficiais
      const barras = estat.porDisciplina.filter((d) => d.total).map((d) => ({
        rotulo: d.nome.replace("Direito Processual", "Proc.").replace("Direito ", "Dir. ").replace("Atualidades e Estatuto da Pessoa com Deficiência", "Atualidades e EPD"),
        valor: pct(d.concluidas, d.total), texto: `${d.concluidas}/${d.total}`,
      }));
      const cartaoMaterias = ui.cartao("Progresso por matéria", ui.graficoBarras(barras, { maximo: 100 }),
        h("p", { class: "texto-pequeno texto-suave mt sem-margem" }, "Sessões de conteúdo e de redação concluídas em cada matéria."));
      const cartaoDatas = ui.cartao("Próximas datas oficiais",
        datasOficiais.length
          ? h("ul", { class: "lista" }, datasOficiais.map((d) => h("li", { class: "item" },
              h("div", { class: "item-data" }, h("strong", null, datas.diaMes(d.data)), h("span", null, d.data.slice(0, 4))),
              h("div", { class: "item-principal" }, h("div", null, d.evento),
                h("div", { class: "item-meta" }, d.data === hoje ? ui.etiqueta("Hoje", "atencao") : h("span", null, `em ${plural(datas.diasEntre(hoje, d.data), "dia")}`))))))
          : ui.vazio("Sem datas futuras"),
        h("p", { class: "texto-pequeno texto-suave mt sem-margem" }, "Fonte: Edital 02/2026. Confira sempre as publicações oficiais no DEJESP."));
      el.append(h("div", { class: "grade grade-2 mt" }, cartaoMaterias, cartaoDatas));
    },
  };
})();
