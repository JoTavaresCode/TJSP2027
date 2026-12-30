/* Inicialização: banco local, perfil, cronograma, menu, rotas, Service Worker. */
(function () {
  "use strict";
  const { h } = TJSP.util;
  const { db, datas } = TJSP;
  const S = TJSP.servicos;

  // Ícones de traço simples (desenho próprio)
  const P = {
    inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    revisar: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/><path d="M12 8v4l3 2"/>',
    cronograma: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    biblioteca: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
    mapas: '<circle cx="12" cy="12" r="3"/><circle cx="4" cy="5" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="4" cy="19" r="2"/><circle cx="20" cy="19" r="2"/><path d="M6 6l4 4M18 6l-4 4M6 18l4-4M18 18l-4-4"/>',
    edital: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7M9 9h3"/>',
    questoes: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.5"/>',
    simulados: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
    redacao: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    evolucao: '<path d="M3 20h18"/><path d="M5 16l5-5 4 3 6-7"/>',
    erros: '<path d="M6 3h12v18l-6-4-6 4z"/><path d="M10 8l4 4M14 8l-4 4"/>',
    favoritos: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
    historico: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 3"/>',
    configuracoes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  };

  const MENU = [
    ["Hoje", [["inicio", "Início", "inicio"], ["revisar-hoje", "Revisar hoje", "revisar"], ["cronograma", "Cronograma", "cronograma"]]],
    ["Estudar", [["biblioteca", "Biblioteca", "biblioteca"], ["mapas", "Mapas mentais", "mapas"], ["edital", "Edital e Rastreabilidade", "edital"]]],
    ["Praticar", [["questoes", "Banco de questões", "questoes"], ["simulados", "Simulados", "simulados"], ["redacao", "Redação", "redacao"]]],
    ["Acompanhar", [["evolucao", "Minha evolução", "evolucao"], ["caderno-erros", "Caderno de erros", "erros"], ["favoritos", "Favoritos", "favoritos"], ["historico", "Histórico", "historico"]]],
    ["Sistema", [["configuracoes", "Configurações", "configuracoes"]]],
  ];

  const icone = (nome) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[nome]}</svg>`;

  function montarMenu() {
    const nav = document.getElementById("menu-navegacao");
    nav.replaceChildren(...MENU.map(([grupo, itens]) =>
      h("div", { class: "menu-grupo" }, h("div", { class: "menu-grupo-titulo" }, grupo),
        itens.map(([rota, texto, ic]) => h("a", { href: `#/${rota}`, "data-rota": rota },
          h("span", { html: icone(ic), style: { display: "contents" } }), h("span", null, texto), h("span", { class: "contador", hidden: true, "data-contador": rota }))))));
  }

  async function atualizarContadores() {
    const [fila, estat] = await Promise.all([S.revisoes.fila(), S.cronograma.estatisticas()]);
    const definir = (rota, n) => {
      const el = document.querySelector(`[data-contador="${rota}"]`);
      if (!el) return;
      el.textContent = n;
      el.hidden = !n;
    };
    definir("revisar-hoje", fila.hoje.length);
    definir("cronograma", estat.atrasadas.length);
  }

  function erroFatal(mensagem) {
    document.getElementById("conteudo").replaceChildren(h("div", { class: "cartao alerta erro" },
      h("h1", null, "Não foi possível abrir a plataforma"),
      h("p", null, mensagem),
      h("p", null, "Tente abrir pelo arquivo \"Iniciar TJSP 2027.cmd\" usando o Microsoft Edge ou o Google Chrome. Se estiver em uma janela anônima/privada, abra uma janela normal: nela os dados não ficam salvos.")));
  }

  async function iniciar() {
    montarMenu();
    document.getElementById("botao-menu").addEventListener("click", () => document.body.classList.toggle("menu-aberto"));
    document.addEventListener("keydown", (ev) => ev.key === "Escape" && document.body.classList.remove("menu-aberto"));
    if (datas.simulada)
      document.querySelector(".principal").prepend(h("div", { class: "faixa-teste" }, `Modo de teste: a data atual está simulada como ${datas.curta(datas.simulada)}.`));

    try {
      await db.abrir();
      await S.perfil.garantir();
      await S.cronograma.inicializar();
      await S.cronograma.atualizarAtrasos();
    } catch (e) {
      console.error(e);
      erroFatal(e.message || String(e));
      return;
    }

    // Pede ao navegador para não apagar os dados automaticamente (quando suportado).
    navigator.storage?.persist?.().catch(() => {});
    if ("serviceWorker" in navigator && location.protocol.startsWith("http"))
      navigator.serviceWorker.register("sw.js").catch((e) => console.warn("Service Worker não registrado:", e));

    await TJSP.rotas.iniciar(document.getElementById("conteudo")); // atualiza os contadores a cada tela
  }

  TJSP.app = { atualizarContadores };
  document.addEventListener("DOMContentLoaded", iniciar);
})();
