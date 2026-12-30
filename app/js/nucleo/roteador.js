/* Roteamento por #hash (funciona em file://): #/tela/parametro?chave=valor */
(function () {
  "use strict";
  const { h } = TJSP.util;
  let alvo = null;
  let renderizando = 0;

  function ler() {
    const bruto = location.hash.replace(/^#\/?/, "");
    const [caminho, consulta = ""] = bruto.split("?");
    const partes = caminho.split("/").filter(Boolean).map(decodeURIComponent);
    return { nome: partes[0] || "inicio", args: partes.slice(1), query: Object.fromEntries(new URLSearchParams(consulta)) };
  }

  async function renderizar() {
    const rota = ler();
    const tela = TJSP.telas[rota.nome] || TJSP.telas["nao-encontrada"];
    const minha = ++renderizando;
    document.querySelectorAll("[data-rota]").forEach((a) => a.classList.toggle("ativo", a.dataset.rota === rota.nome));
    document.body.classList.remove("menu-aberto");
    const container = h("div", { class: "tela" });
    try {
      await tela.render(container, rota);
    } catch (erro) {
      console.error(erro);
      container.replaceChildren(
        h("div", { class: "cartao alerta erro" }, h("h2", null, "Algo deu errado ao abrir esta tela"), h("p", null, String(erro.message || erro)))
      );
    }
    if (minha !== renderizando) return; // outra navegação começou enquanto esta carregava
    alvo.replaceChildren(container);
    document.title = `${tela.titulo || "TJSP Aprovação 2027"} · TJSP Aprovação 2027`;
    const titulo = alvo.querySelector("h1");
    if (titulo) {
      titulo.setAttribute("tabindex", "-1");
      titulo.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
    TJSP.app?.atualizarContadores().catch(() => {});
  }

  TJSP.rotas = {
    iniciar(elemento) {
      alvo = elemento;
      window.addEventListener("hashchange", renderizar);
      return renderizar();
    },
    ir: (caminho) => (location.hash = "#/" + caminho),
    recarregar: () => renderizar(),
    atual: ler,
  };
})();
