/* Camada de armazenamento local (IndexedDB) com migrações versionadas.
   Para acrescentar uma store no futuro: aumente VERSAO e adicione uma entrada em MIGRACOES —
   os dados existentes são preservados. */
(function () {
  "use strict";
  const NOME = "tjsp2027";
  const VERSAO = 1;

  const ESQUEMA_V1 = {
    perfil: { keyPath: "id" },
    config: { keyPath: "id" },
    planoSessoes: { keyPath: "id", indices: ["data", "status", "disciplina"] },
    registrosEstudo: { keyPath: "id", autoIncrement: true, indices: ["data", "planoSessaoId"] },
    progressoCapitulo: { keyPath: "id" },
    tentativas: { keyPath: "id", autoIncrement: true, indices: ["questaoId", "data"] },
    marcasQuestao: { keyPath: "id" },
    favoritos: { keyPath: "id", indices: ["tipo"] },
    cadernoErros: { keyPath: "id" },
    revisoes: { keyPath: "id", indices: ["dataPrevista", "status"] },
    simulados: { keyPath: "id" },
    redacoes: { keyPath: "id" },
    atualidades: { keyPath: "id" },
    historico: { keyPath: "id", autoIncrement: true, indices: ["data"] },
    meta: { keyPath: "id" },
  };

  const MIGRACOES = {
    1(banco) {
      for (const [nome, def] of Object.entries(ESQUEMA_V1)) {
        const store = banco.createObjectStore(nome, { keyPath: def.keyPath, autoIncrement: !!def.autoIncrement });
        for (const indice of def.indices || []) store.createIndex(indice, indice);
      }
    },
  };

  const STORES = Object.keys(ESQUEMA_V1);
  const AUTO_INCREMENTO = STORES.filter((s) => ESQUEMA_V1[s].autoIncrement);
  let conexao = null;

  const promessa = (req) =>
    new Promise((ok, falha) => {
      req.onsuccess = () => ok(req.result);
      req.onerror = () => falha(req.error);
    });

  function abrir() {
    if (conexao) return Promise.resolve(conexao);
    if (!("indexedDB" in window)) return Promise.reject(new Error("Este navegador não oferece IndexedDB."));
    return new Promise((ok, falha) => {
      const req = indexedDB.open(NOME, VERSAO);
      req.onupgradeneeded = (ev) => {
        for (let v = ev.oldVersion + 1; v <= VERSAO; v++) MIGRACOES[v](req.result, req.transaction);
      };
      req.onsuccess = () => {
        conexao = req.result;
        conexao.onversionchange = () => {
          conexao.close();
          conexao = null;
          alert("A plataforma foi atualizada em outra aba. Esta página será recarregada.");
          location.reload();
        };
        ok(conexao);
      };
      req.onerror = () => falha(req.error);
      req.onblocked = () => falha(new Error("Feche as outras abas da plataforma e recarregue a página."));
    });
  }

  async function tx(stores, modo, fn) {
    const banco = await abrir();
    return new Promise((ok, falha) => {
      const t = banco.transaction(stores, modo);
      let resultado;
      Promise.resolve(fn(t)).then((r) => (resultado = r), falha);
      t.oncomplete = () => ok(resultado);
      t.onerror = () => falha(t.error);
      t.onabort = () => falha(t.error || new Error("Transação cancelada"));
    });
  }

  const db = {
    NOME,
    VERSAO,
    STORES,
    AUTO_INCREMENTO,
    abrir,
    get: (store, chave) => tx([store], "readonly", (t) => promessa(t.objectStore(store).get(chave))),
    todos: (store) => tx([store], "readonly", (t) => promessa(t.objectStore(store).getAll())),
    contar: (store) => tx([store], "readonly", (t) => promessa(t.objectStore(store).count())),
    porIndice: (store, indice, valor) =>
      tx([store], "readonly", (t) => promessa(t.objectStore(store).index(indice).getAll(valor))),
    put: (store, obj) => tx([store], "readwrite", (t) => promessa(t.objectStore(store).put(obj))),
    putVarios: (store, lista) =>
      tx([store], "readwrite", (t) => {
        const s = t.objectStore(store);
        for (const obj of lista) s.put(obj);
      }),
    apagar: (store, chave) => tx([store], "readwrite", (t) => promessa(t.objectStore(store).delete(chave))),
    apagarVarios: (store, chaves) =>
      tx([store], "readwrite", (t) => {
        const s = t.objectStore(store);
        for (const c of chaves) s.delete(c);
      }),
    tx,

    async exportarTudo() {
      // Todas as leituras são disparadas de uma vez, dentro da mesma transação (leitura consistente).
      return tx(STORES, "readonly", async (t) => {
        const listas = await Promise.all(STORES.map((s) => promessa(t.objectStore(s).getAll())));
        return Object.fromEntries(STORES.map((s, i) => [s, listas[i]]));
      });
    },

    /** Substitui todas as stores numa única transação (tudo ou nada). */
    substituirTudo(dados) {
      return tx(STORES, "readwrite", (t) => {
        for (const s of STORES) {
          const store = t.objectStore(s);
          store.clear();
          for (const obj of dados[s] || []) store.put(obj);
        }
      });
    },

    limparTudo() {
      return tx(STORES, "readwrite", (t) => {
        for (const s of STORES) t.objectStore(s).clear();
      });
    },
  };

  TJSP.db = db;
})();
