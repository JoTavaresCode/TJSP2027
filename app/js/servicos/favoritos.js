/* Favoritos de capítulos, seções, mapas e questões. */
(function () {
  "use strict";
  const { db, util } = TJSP;

  const chave = (tipo, ref) => `${tipo}:${ref}`;

  TJSP.servicos.favoritos = {
    async existe(tipo, ref) {
      return !!(await db.get("favoritos", chave(tipo, ref)));
    },
    /** Retorna true se passou a ser favorito. */
    async alternar(tipo, ref, rotulo, rota) {
      const id = chave(tipo, ref);
      if (await db.get("favoritos", id)) {
        await db.apagar("favoritos", id);
        return false;
      }
      await db.put("favoritos", { id, tipo, ref, rotulo, rota, criadoEm: util.agoraISO(), atualizadoEm: util.agoraISO() });
      return true;
    },
    async listar() {
      return (await db.todos("favoritos")).sort((a, b) => (a.criadoEm < b.criadoEm ? 1 : -1));
    },
    async ids(tipo) {
      return new Set((await db.porIndice("favoritos", "tipo", tipo)).map((f) => f.ref));
    },
  };
})();
