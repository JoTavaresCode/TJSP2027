/* Namespace global da aplicação e registro do conteúdo empacotado (app/dados/*.js).
   Scripts clássicos (sem módulos) para funcionar também por file://. */
(function () {
  "use strict";
  const TJSP = (window.TJSP = window.TJSP || {});
  TJSP.versao = "0.3.1";
  TJSP.servicos = {};
  TJSP.telas = {};

  const conteudo = {};
  const carregando = {};
  TJSP.dados = {
    registrar(nome, dados) {
      conteudo[nome] = Object.freeze(dados);
    },
    obter(nome) {
      if (!conteudo[nome]) throw new Error(`Conteúdo "${nome}" não carregado. Rode ferramentas/empacotar.mjs.`);
      return conteudo[nome];
    },
    /** Carrega sob demanda um pacote de app/dados/ (tag <script>, compatível com file://). */
    carregar(nome) {
      if (conteudo[nome]) return Promise.resolve(conteudo[nome]);
      if (!carregando[nome]) {
        carregando[nome] = new Promise((ok, falha) => {
          const s = document.createElement("script");
          s.src = `dados/${nome}.js`;
          s.onload = () => (conteudo[nome] ? ok(conteudo[nome]) : falha(new Error(`Pacote "${nome}" inválido.`)));
          s.onerror = () => {
            delete carregando[nome];
            falha(new Error(`Não foi possível carregar "${nome}". Rode ferramentas/empacotar.mjs.`));
          };
          document.head.append(s);
        });
      }
      return carregando[nome];
    },
  };
})();
