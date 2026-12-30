/* Configurações: perfil, dias e horário, backup e restauração, armazenamento, avisos legais. */
(function () {
  "use strict";
  const { h, plural } = TJSP.util;
  const { ui, datas, db } = TJSP;
  const S = TJSP.servicos;

  function campo(rotulo, controle, ajuda) {
    return h("div", { class: "campo" }, h("label", { for: controle.id }, rotulo), controle, ajuda ? h("small", null, ajuda) : null);
  }

  async function importar(arquivo) {
    let lido;
    try {
      lido = await S.backup.ler(arquivo);
    } catch (e) {
      ui.notificar(e.message, "erro");
      return;
    }
    const { pacote, resumo } = lido;
    const modo = h("div", { class: "campo" },
      h("span", { class: "rotulo" }, "Como importar?"),
      h("label", null, h("input", { type: "radio", name: "modo", value: "mesclar", checked: true }), " Mesclar: junta o backup com os dados atuais (em conflito, vale o registro mais recente)"),
      h("label", null, h("input", { type: "radio", name: "modo", value: "substituir" }), " Substituir tudo: apaga os dados atuais e usa só o backup (antes, uma cópia de segurança do estado atual é baixada automaticamente)"));
    ui.modal("Importar backup", h("div", null,
      h("p", null, `Backup gerado em ${datas.dataHora(pacote.exportadoEm)} (versão ${pacote.versaoApp}).`),
      h("ul", { class: "texto-pequeno" },
        h("li", null, `${resumo.concluidas} de ${resumo.sessoes} sessões concluídas`),
        h("li", null, plural(resumo.registrosEstudo, "registro de estudo", "registros de estudo")),
        h("li", null, plural(resumo.tentativas, "questão respondida", "questões respondidas")),
        h("li", null, plural(resumo.redacoes, "redação", "redações")),
        h("li", null, plural(resumo.revisoes, "revisão", "revisões")),
        h("li", null, plural(resumo.historico, "evento no histórico", "eventos no histórico"))),
      modo), [
      { texto: "Cancelar", aoClicar: (f) => f() },
      {
        texto: "Importar", tipo: "primario",
        aoClicar: async (f) => {
          const escolhido = modo.querySelector("input:checked").value;
          try {
            await S.backup.aplicar(pacote, escolhido);
            f();
            ui.notificar("Backup importado com sucesso.");
            await S.cronograma.atualizarAtrasos();
            TJSP.rotas.recarregar();
          } catch (e) {
            ui.notificar("Falha ao importar: " + e.message, "erro");
          }
        },
      },
    ]);
  }

  async function apagarTudo() {
    const confirmacao = h("input", { type: "text", id: "conf", autocomplete: "off" });
    ui.modal("Apagar todos os dados", h("div", null,
      h("p", null, "Isto apaga progresso, tempo estudado, revisões, histórico e configurações deste navegador. As apostilas não são afetadas."),
      ui.aviso("Antes de apagar, um backup completo será baixado automaticamente.", "atencao"),
      campo("Para confirmar, digite APAGAR", confirmacao)), [
      { texto: "Cancelar", aoClicar: (f) => f() },
      {
        texto: "Apagar tudo", tipo: "perigo",
        aoClicar: async (f) => {
          if (confirmacao.value.trim().toUpperCase() !== "APAGAR") return ui.notificar("Digite APAGAR para confirmar.", "erro");
          await S.backup.exportar("tjsp2027-antes-de-apagar");
          await db.limparTudo();
          f();
          location.reload();
        },
      },
    ]);
  }

  TJSP.telas.configuracoes = {
    titulo: "Configurações",
    async render(el) {
      const perfil = await S.perfil.obter();
      const diasBackup = await S.backup.diasDesdeUltimo();
      el.append(ui.cabecalho("Configurações"));

      // Perfil
      const nome = h("input", { type: "text", id: "c-nome", value: perfil.nome, maxlength: 60, autocomplete: "given-name" });
      const dataProva = h("input", { type: "date", id: "c-prova", value: perfil.dataProva });
      const experiencia = h("select", { id: "c-exp" }, ["Nenhuma", "Básica", "Intermediária", "Avançada"].map((v) => h("option", { selected: v === perfil.experienciaRedacao }, v)));
      // Dias e horário
      const dias = h("div", { class: "dias-semana" }, [1, 2, 3, 4, 5, 6, 0].map((d) =>
        h("label", null, h("input", { type: "checkbox", value: d, checked: perfil.diasSemana.includes(d) }), datas.DIAS_CURTOS[d])));
      const minutos = h("input", { type: "number", id: "c-min", min: 30, max: 480, step: 10, value: perfil.minutosPorDia });
      const horario = h("input", { type: "time", id: "c-hora", value: perfil.horarioEstudo });
      const feriados = h("input", { type: "checkbox", id: "c-feriados", checked: perfil.estudarEmFeriados });

      async function salvar() {
        const diasSemana = [...dias.querySelectorAll("input:checked")].map((i) => Number(i.value)).sort();
        if (!diasSemana.length) return ui.notificar("Escolha pelo menos um dia de estudo.", "erro");
        if (!datas.valida(dataProva.value)) return ui.notificar("Informe a data da prova.", "erro");
        const mudouAgenda = diasSemana.join() !== [...perfil.diasSemana].sort().join() ||
          feriados.checked !== perfil.estudarEmFeriados || dataProva.value !== perfil.dataProva;
        await S.perfil.salvar({
          nome: nome.value.trim(), dataProva: dataProva.value, experienciaRedacao: experiencia.value, diasSemana,
          minutosPorDia: Math.max(30, Math.min(480, Number(minutos.value) || 120)), horarioEstudo: horario.value, estudarEmFeriados: feriados.checked,
        });
        await S.historico.registrar("perfil-alterado", "Perfil e preferências de estudo atualizados.");
        ui.notificar("Configurações salvas.");
        if (mudouAgenda && (await ui.confirmar("Recalcular o cronograma?",
          "Você alterou os dias de estudo, a opção de feriados ou a data da prova. Deseja abrir o recálculo do cronograma agora? Você verá as mudanças antes de aplicá-las.", "Abrir cronograma"))) {
          TJSP.rotas.ir("cronograma");
        } else TJSP.rotas.recarregar();
      }

      el.append(h("div", { class: "grade grade-2" },
        ui.cartao("Perfil",
          campo("Nome (usado na saudação)", nome),
          h("div", { class: "campo" }, h("span", { class: "rotulo" }, "Nível e objetivo"),
            h("span", null, `${perfil.nivel} · ${perfil.objetivo}`)),
          campo("Data da prova", dataProva, "Prevista no edital para 14/03/2027. Altere apenas se houver nova publicação oficial."),
          campo("Experiência com redação", experiencia)),
        ui.cartao("Dias e horário de estudo",
          h("div", { class: "campo" }, h("span", { class: "rotulo" }, "Dias da semana"), dias),
          campo("Minutos por dia", minutos, "As 5 etapas da sessão (revisão, conteúdo novo, exemplos, questões e registro) são ajustadas a esse tempo."),
          campo("Horário preferido", horario, "Aparece no painel e no cronograma."),
          h("label", { class: "linha-flex" }, feriados, "Estudar também nos feriados opcionais (Finados, Consciência Negra, Carnaval)"))));
      el.append(h("div", { class: "linha-flex mt" }, ui.botao("Salvar configurações", salvar, "primario")));

      // Backup
      const arquivo = h("input", { type: "file", accept: "application/json,.json", class: "oculto-visualmente", id: "c-arquivo",
        onChange: () => { if (arquivo.files[0]) importar(arquivo.files[0]); arquivo.value = ""; } });
      el.append(h("div", { class: "mt" }, ui.cartao("Backup e restauração",
        h("p", null, "Seus dados ficam guardados apenas neste navegador, neste computador. Faça backup com frequência e guarde o arquivo em local seguro (pen drive ou nuvem pessoal)."),
        h("p", { class: "texto-suave texto-pequeno" }, diasBackup === null ? "Nenhum backup feito ainda." : `Último backup: há ${plural(diasBackup, "dia")}.`),
        h("div", { class: "linha-flex" },
          ui.botao("Exportar backup (.json)", async () => { await S.backup.exportar(); ui.notificar("Backup exportado."); TJSP.rotas.recarregar(); }, "marinho"),
          h("label", { for: "c-arquivo", class: "botao botao-secundario", tabindex: 0,
            onKeydown: (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); arquivo.click(); } } }, "Importar backup"), arquivo))));

      // Armazenamento
      const modoArquivo = location.protocol === "file:";
      const infoArmazenamento = h("p", { class: "texto-pequeno texto-suave sem-margem" }, "Verificando…");
      el.append(h("div", { class: "grade grade-2 mt" },
        ui.cartao("Armazenamento",
          h("p", null, h("strong", null, "Modo de abertura: "), modoArquivo ? "arquivo local (duplo clique em app/index.html)" : `inicializador local (${location.host})`),
          ui.aviso(modoArquivo
            ? "Recomendação: use o arquivo \"Iniciar TJSP 2027.cmd\" para o uso diário. O navegador guarda os dados separadamente para cada modo de abertura. Para levar seus dados de um modo para o outro, use o backup."
            : "Use sempre o inicializador para abrir a plataforma. Os dados de outro modo de abertura (duplo clique no arquivo) ficam separados e podem ser trazidos pelo backup."),
          h("div", { class: "mt" }, infoArmazenamento)),
        ui.cartao("Sobre e avisos legais",
          h("p", null, h("strong", null, "TJSP Aprovação 2027"), ` · versão ${TJSP.versao}`),
          h("p", { class: "texto-pequeno" }, "Sua preparação começa aqui. Aprenda do zero, pratique todos os dias e chegue preparado à prova."),
          h("div", { class: "aviso aviso-legal" },
            "Este é um material independente de preparação para concursos públicos. Não possui vínculo oficial com o Tribunal de Justiça do Estado de São Paulo ou com a Fundação VUNESP."),
          h("ul", { class: "texto-pequeno", style: { paddingLeft: "18px" } },
            h("li", null, "Fonte primária: Edital de Abertura nº 02/2026 — Escrevente Técnico Judiciário (2ª a 10ª RAJ)."),
            h("li", null, "Apostilas, exemplos e questões são de autoria própria e identificados como tal. Questões autorais não são questões oficiais."),
            h("li", null, "A plataforma não promete aprovação, não divulga nota de corte e não atribui nota oficial à redação.")))));

      if (navigator.storage?.estimate) {
        Promise.all([navigator.storage.estimate(), navigator.storage.persisted?.() ?? Promise.resolve(false)]).then(([est, persistido]) => {
          const mb = (b) => (b / 1048576).toFixed(1).replace(".", ",");
          infoArmazenamento.textContent = `Uso atual: ${mb(est.usage || 0)} MB. Armazenamento persistente: ${persistido ? "concedido (o navegador não apagará os dados automaticamente)" : "não concedido (em caso de pouco espaço, o navegador pode limpar os dados; mantenha backups)"}.`;
        }).catch(() => (infoArmazenamento.textContent = "Não foi possível consultar o uso de armazenamento."));
      } else infoArmazenamento.textContent = "Este navegador não informa o uso de armazenamento.";

      el.append(h("div", { class: "mt" }, ui.cartao("Zona de cuidado",
        h("p", { class: "texto-pequeno" }, "Apaga todos os seus dados deste navegador e recria o cronograma original."),
        ui.botao("Apagar todos os dados…", apagarTudo, "perigo"))));
    },
  };
})();
