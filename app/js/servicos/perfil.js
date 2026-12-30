/* Perfil da aluna (configuração inicial definida no prompt mestre, §3) e configurações. */
(function () {
  "use strict";
  const { db, util } = TJSP;

  const PADRAO = {
    id: "aluna",
    nome: "",
    nivel: "Iniciante absoluto",
    objetivo: "Aprovação no concurso de Escrevente Técnico Judiciário do TJSP",
    dataProva: "2027-03-14",
    diasSemana: [1, 2, 3, 4, 5], // 0 = domingo ... 6 = sábado
    minutosPorDia: 120,
    horarioEstudo: "",
    experienciaRedacao: "Básica",
    metodo: "Explicações progressivas, exemplos práticos, exercícios, revisões e simulados",
    estudarEmFeriados: false,
  };

  const perfil = {
    PADRAO,
    async garantir() {
      const atual = await db.get("perfil", "aluna");
      if (atual) return atual;
      const novo = { ...PADRAO, criadoEm: util.agoraISO(), atualizadoEm: util.agoraISO() };
      await db.put("perfil", novo);
      return novo;
    },
    obter: () => db.get("perfil", "aluna"),
    async salvar(alteracoes) {
      const atual = (await perfil.obter()) || PADRAO;
      const novo = { ...atual, ...alteracoes, id: "aluna", atualizadoEm: util.agoraISO() };
      await db.put("perfil", novo);
      return novo;
    },
    async config(chave, padrao = null) {
      const reg = await db.get("config", chave);
      return reg ? reg.valor : padrao;
    },
    definirConfig: (chave, valor) => db.put("config", { id: chave, valor, atualizadoEm: util.agoraISO() }),
  };

  TJSP.servicos.perfil = perfil;
})();
