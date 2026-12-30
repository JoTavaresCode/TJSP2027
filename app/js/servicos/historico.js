/* Registro de eventos (auditoria): nada é alterado sem deixar rastro. */
(function () {
  "use strict";
  const { db, util, datas } = TJSP;

  TJSP.servicos.historico = {
    registrar(tipo, descricao, dados = null) {
      return db.put("historico", { data: datas.hoje(), momento: util.agoraISO(), tipo, descricao, dados });
    },
    async listar() {
      const todos = await db.todos("historico");
      return todos.sort((a, b) => (b.momento > a.momento ? 1 : b.momento < a.momento ? -1 : b.id - a.id));
    },
  };
})();
