/* Cronograma de estudos (prompt mestre §4): marcar, atrasos, reprogramar, recalcular, tempo e % de conclusão. */
(function () {
  "use strict";
  const { h, minutosParaTexto, pct, plural, agruparPor } = TJSP.util;
  const { ui, datas } = TJSP;
  const S = TJSP.servicos;

  const FILTROS = [
    ["todas", "Todas"], ["pendente", "Pendentes"], ["atrasada", "Atrasadas"],
    ["concluida", "Concluídas"], ["sem-vaga", "Sem data"],
  ];

  async function abrirRecalculo() {
    const previa = await S.cronograma.previaRecalculo();
    const corpo = h("div", null,
      h("p", null, `Sessões não concluídas: ${previa.totalAbertas} · Dias disponíveis até a véspera da prova: ${previa.totalDias}.`),
      h("p", { class: "texto-suave texto-pequeno" }, "As sessões concluídas não mudam. As demais ocupam, na ordem original, os próximos dias de estudo definidos em Configurações."));
    if (!previa.mudancas.length && !previa.semVaga.length) {
      corpo.append(ui.aviso("O cronograma já está organizado. Nenhuma mudança é necessária.", "sucesso"));
      ui.modal("Recalcular cronograma", corpo, [{ texto: "Fechar", aoClicar: (f) => f() }]);
      return;
    }
    if (previa.mudancas.length) {
      corpo.append(h("p", null, h("strong", null, plural(previa.mudancas.length, "sessão será remarcada", "sessões serão remarcadas") + ":")));
      const lista = h("ul", { class: "texto-pequeno" }, previa.mudancas.slice(0, 12).map((m) =>
        h("li", null, `${m.titulo}: ${m.de ? datas.curta(m.de) : "sem data"} → ${datas.curta(m.para)}`)));
      if (previa.mudancas.length > 12) lista.append(h("li", null, `… e mais ${previa.mudancas.length - 12}.`));
      corpo.append(lista);
    }
    if (previa.semVaga.length) {
      corpo.append(ui.aviso(h("div", null,
        h("strong", null, `Não há dias suficientes: ${plural(previa.semVaga.length, "sessão ficará", "sessões ficarão")} sem data.`),
        h("p", { class: "sem-margem" }, "Foram escolhidas as de menor prioridade (revisões e matérias não eliminatórias). Você poderá marcar uma data para cada uma depois, ou incluir mais dias de estudo em Configurações."),
        h("ul", { class: "sem-margem" }, previa.semVaga.map((s) => h("li", null, s.titulo))))), "atencao");
    }
    ui.modal("Recalcular cronograma", corpo, [
      { texto: "Cancelar", aoClicar: (f) => f() },
      {
        texto: "Aplicar", tipo: "primario",
        aoClicar: async (f) => {
          await S.cronograma.aplicarRecalculo(previa);
          f();
          ui.notificar("Cronograma recalculado. O histórico foi preservado.");
          TJSP.rotas.recarregar();
        },
      },
    ]);
  }

  function linha(s, hoje, recarregar) {
    const fer = s.data ? S.cronograma.feriadoDe(s.data) : null;
    return h("li", { class: `item ${s.status}${s.data === hoje ? " hoje" : ""}`, id: `sessao-${s.id}` },
      h("div", { class: "item-data" }, s.data ? [h("span", null, datas.diaCurto(s.data)), h("strong", null, datas.diaMes(s.data))] : h("span", null, "sem data")),
      h("div", { class: "item-principal" },
        h("div", { class: "item-titulo" }, s.titulo),
        h("div", { class: "item-meta" },
          s.disciplina ? ui.disciplina(s.disciplina) : null,
          s.tipo !== "conteudo" ? ui.etiqueta(ui.TIPOS[s.tipo]) : null,
          ui.selo(s.status),
          fer && s.tipo !== "descanso" ? ui.etiqueta(`${fer.nome}: opcional`, "atencao") : null,
          s.reprogramada ? ui.etiqueta(`Remarcada (original: ${datas.diaMes(s.dataOriginal)})`, "info") : null,
          s.status === "concluida" ? h("span", null, `${minutosParaTexto(s.minutosEstudados)} em ${datas.curta(s.concluidaEm)}`) : null),
        s.observacao ? h("div", { class: "texto-pequeno texto-suave" }, `Anotação: ${s.observacao}`) : null),
      h("div", { class: "item-acoes" }, ui.sessao.botoes(s, recarregar)));
  }

  TJSP.telas.cronograma = {
    titulo: "Cronograma",
    async render(el, rota) {
      const filtro = rota.query.status || "todas";
      const discFiltro = rota.query.disciplina || "";
      const [sessoes, estat, perfil] = await Promise.all([S.cronograma.listar(), S.cronograma.estatisticas(), S.perfil.obter()]);
      const hoje = estat.hoje;
      const recarregar = () => TJSP.rotas.recarregar();
      const inicioPlano = TJSP.dados.obter("cronograma").inicio;
      const nomesDias = perfil.diasSemana.map((d) => datas.DIAS_CURTOS[d]).join(", ");

      el.append(ui.cabecalho("Cronograma de estudos",
        `${datas.curta(inicioPlano)} a ${datas.curta(datas.somarDias(perfil.dataProva, -1))} · ${nomesDias} · ${minutosParaTexto(perfil.minutosPorDia)} por dia` +
          (perfil.horarioEstudo ? ` · às ${perfil.horarioEstudo}` : ""),
        ui.botao("Ir para hoje", () => {
          const alvo = document.querySelector(".item.hoje") || [...document.querySelectorAll(".item[id]")].find((li) => li.querySelector(".selo-neutro, .selo-atencao"));
          alvo?.scrollIntoView({ behavior: "smooth", block: "center" });
        }),
        ui.botao("Recalcular cronograma", abrirRecalculo, "marinho"),
        ui.link("Alterar dias e horário", "configuracoes")));

      const porcentagem = pct(estat.concluidas, estat.total);
      el.append(h("div", { class: "grade grade-4" },
        h("div", { class: "metrica" }, h("span", { class: "metrica-rotulo" }, "Conclusão"), h("strong", { class: "metrica-valor" }, `${porcentagem}%`),
          ui.barra(porcentagem), h("span", { class: "metrica-detalhe" }, `${estat.concluidas} de ${estat.total} sessões`)),
        ui.metrica("Tempo estudado", estat.minutos ? minutosParaTexto(estat.minutos) : "0h", `meta do plano: ${minutosParaTexto(estat.total * perfil.minutosPorDia)}`),
        ui.metrica("Sessões atrasadas", String(estat.atrasadas.length), estat.atrasadas.length ? "reprograme ou recalcule" : "em dia", { alerta: estat.atrasadas.length > 0 }),
        ui.metrica("Sem data", String(estat.semVaga.length), estat.semVaga.length ? "precisam de uma data" : "nenhuma", { alerta: estat.semVaga.length > 0 })));

      const atrasadasPorMateria = estat.porDisciplina.filter((d) => d.atrasadas > 0);
      if (atrasadasPorMateria.length)
        el.append(h("div", { class: "mt" }, ui.aviso(h("span", null, h("strong", null, "Matérias atrasadas: "),
          atrasadasPorMateria.map((d, i) => [i ? " · " : "", `${d.nome} (${d.atrasadas})`])), "atencao")));

      // Filtros
      const selStatus = h("select", { id: "f-status", onChange: aplicar }, FILTROS.map(([v, t]) => h("option", { value: v, selected: v === filtro }, t)));
      const selDisc = h("select", { id: "f-disc", onChange: aplicar },
        h("option", { value: "" }, "Todas as matérias"),
        TJSP.dados.obter("edital").disciplinas.map((d) => h("option", { value: d.id, selected: d.id === discFiltro }, d.nome)));
      function aplicar() {
        const q = new URLSearchParams();
        if (selStatus.value !== "todas") q.set("status", selStatus.value);
        if (selDisc.value) q.set("disciplina", selDisc.value);
        TJSP.rotas.ir("cronograma" + (q.toString() ? "?" + q : ""));
      }
      el.append(h("div", { class: "filtros mt" },
        h("div", { class: "campo sem-margem" }, h("label", { for: "f-status" }, "Situação"), selStatus),
        h("div", { class: "campo sem-margem" }, h("label", { for: "f-disc" }, "Matéria"), selDisc)));

      // Lista por semana
      const visiveis = sessoes
        .filter((s) => (filtro === "todas" || s.status === filtro) && (!discFiltro || s.disciplina === discFiltro))
        .sort((a, b) => (a.data ? 0 : 1) - (b.data ? 0 : 1)); // sessões sem data no fim (ordenação estável)
      const cartao = h("section", { class: "cartao mt" });
      if (!visiveis.length) cartao.append(ui.vazio("Nenhuma sessão com esses filtros"));
      const grupos = agruparPor(visiveis, (s) => (s.data ? datas.inicioDaSemana(s.data) : "sem-data"));
      for (const [semana, lista] of grupos) {
        const numero = Math.floor(datas.diasEntre(inicioPlano, semana) / 7) + 1;
        const titulo = semana === "sem-data"
          ? "Sem data"
          : `${numero >= 1 ? `Semana ${numero}` : "Antes do início do plano"} · ${datas.diaMes(semana)} a ${datas.diaMes(datas.somarDias(semana, 6))}`;
        cartao.append(h("h3", { class: "semana-titulo" }, titulo), h("ul", { class: "lista" }, lista.map((s) => linha(s, hoje, recarregar))));
      }
      el.append(cartao);
    },
  };
})();
