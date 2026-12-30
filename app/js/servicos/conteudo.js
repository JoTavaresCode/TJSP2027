/* Acesso ao conteúdo publicado (apostilas, textos e questões), com carregamento sob demanda. */
(function () {
  "use strict";
  const D = TJSP.dados;
  const biblioteca = () => D.obter("biblioteca");

  async function carregarApostilas() {
    const pacotes = await Promise.all(biblioteca().pacotes.apostilas.map((d) => D.carregar(`apostilas-${d}`)));
    return pacotes.flatMap((p) => Object.values(p.capitulos));
  }

  let cacheQuestoes = null;

  const conteudo = {
    catalogo: (id) => biblioteca().capitulos.find((c) => c.id === id) || null,
    publicado: (id) => !!biblioteca().publicados[id],
    publicados: () => Object.keys(biblioteca().publicados),

    async capitulo(id) {
      const cat = conteudo.catalogo(id);
      if (!cat || !conteudo.publicado(id)) return null;
      return (await D.carregar(`apostilas-${cat.disciplina}`)).capitulos[id];
    },

    async apostilas() {
      return carregarApostilas();
    },

    async textos() {
      const mapa = new Map();
      for (const ap of await carregarApostilas()) for (const t of ap.textos || []) mapa.set(t.id, t);
      return mapa;
    },

    async texto(id) {
      return (await conteudo.textos()).get(id) || null;
    },

    async questoes() {
      if (cacheQuestoes) return cacheQuestoes;
      const pacotes = await Promise.all(biblioteca().pacotes.questoes.map((d) => D.carregar(`questoes-${d}`)));
      cacheQuestoes = pacotes.flatMap((p) => p.questoes);
      return cacheQuestoes;
    },

    async questoesPorId(ids) {
      const mapa = new Map((await conteudo.questoes()).map((q) => [q.id, q]));
      return ids.map((id) => mapa.get(id)).filter(Boolean);
    },
  };

  TJSP.servicos.conteudo = conteudo;
})();
