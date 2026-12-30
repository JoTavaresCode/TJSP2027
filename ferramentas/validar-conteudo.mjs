// Regras de qualidade do conteúdo. Retorna uma lista de mensagens de erro (vazia = válido).
// Edital, catálogo, cronograma, apostilas (20 seções), exercícios e banco de questões.

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const TIPOS_SESSAO = new Set(["conteudo", "redacao", "revisao", "simulado", "descanso"]);
const LETRAS = ["A", "B", "C", "D", "E"];
const MIN_QUESTOES_CAPITULO = 15; // prompt mestre §6: no mínimo 15 questões autorais por capítulo
const SECOES_OBRIGATORIAS = [
  "objetivo", "oQueVaiAprender", "explicacaoInicial", "conceitosFundamentais", "explicacaoAprofundada",
  "exemplosPraticos", "exemplosResolvidos", "comoVunespCobra", "errosComuns", "quadroMemorizacao", "mapaMental",
  "exerciciosFixacao", "questoesEstiloVunesp", "resumo", "revisaoRapida", "tarefaPratica", "criterioDominio", "avaliacaoFinal",
];
const TIPOS_BLOCO = new Set(["p", "definicao", "atencao", "aviso", "exemplo", "lista", "tabela", "texto", "frase", "passos", "fluxo", "complementar", "artigo-de-lei", "figura"]);
const TIPOS_EXERCICIO = new Set(["multipla", "certo-errado", "lacuna", "associacao", "resposta-curta"]);
const CATEGORIAS = new Set(["autoral", "oficial", "revisao"]);

function vazio(v) {
  return v == null || (Array.isArray(v) && !v.length) || (typeof v === "string" && !v.trim()) || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length);
}

function validarBlocos(blocos, onde, textos, erros) {
  for (const [i, b] of (blocos || []).entries()) {
    const local = `${onde}, bloco ${i + 1}`;
    if (!TIPOS_BLOCO.has(b.tipo)) erros.push(`${local}: tipo de bloco desconhecido "${b.tipo}"`);
    if (b.tipo === "texto" && !textos.has(b.ref)) erros.push(`${local}: texto inexistente ${b.ref}`);
    if (b.tipo === "tabela" && b.linhas?.some((l) => l.length !== b.cabecalho.length)) erros.push(`${local}: linha de tabela com número de colunas diferente do cabeçalho`);
    if (b.tipo === "artigo-de-lei" && (!b.fonte || !b.consultadoEm)) erros.push(`${local}: artigo de lei sem fonte oficial ou data de consulta`);
    if (b.tipo === "figura" && (!String(b.svg || "").startsWith("<svg") || vazio(b.legenda))) erros.push(`${local}: figura sem SVG ou sem legenda`);
  }
}

function validarExercicio(ex, onde, textos, erros) {
  const local = `${onde} ${ex.id}`;
  if (!TIPOS_EXERCICIO.has(ex.tipo)) return erros.push(`${local}: tipo desconhecido "${ex.tipo}"`);
  if (vazio(ex.enunciado)) erros.push(`${local}: sem enunciado`);
  if (ex.textoBase && !textos.has(ex.textoBase)) erros.push(`${local}: texto-base inexistente`);
  if (ex.tipo === "multipla" && !(Number.isInteger(ex.correta) && ex.alternativas?.[ex.correta])) erros.push(`${local}: resposta correta inválida`);
  if (ex.tipo === "certo-errado" && typeof ex.correta !== "boolean") erros.push(`${local}: resposta deve ser verdadeiro/falso`);
  if (ex.tipo === "lacuna" && ex.lacunas?.some((l) => !l.opcoes.includes(l.resposta))) erros.push(`${local}: resposta fora das opções`);
  if (ex.tipo === "associacao" && ex.itens?.some((it) => !ex.opcoes.includes(it.resposta))) erros.push(`${local}: resposta fora das opções`);
  if (ex.tipo === "resposta-curta" && (vazio(ex.modelo) || vazio(ex.criterios))) erros.push(`${local}: sem resposta-modelo ou critérios`);
  if (ex.tipo !== "resposta-curta" && vazio(ex.explicacao)) erros.push(`${local}: sem explicação`);
}

export function validarQuestoes(bancos, { topicos, capitulos, textos }) {
  const erros = [];
  const todas = bancos.flatMap((b) => b.questoes);
  for (const id of duplicados(todas.map((q) => q.id))) erros.push(`Questão duplicada: ${id}`);
  for (const q of todas) {
    const local = `Questão ${q.id}`;
    if (!CATEGORIAS.has(q.categoria)) erros.push(`${local}: categoria inválida`);
    if (q.categoria === "oficial" && ["banca", "prova", "ano", "fonteUrl", "permissaoReproducao"].some((k) => vazio(q.origem?.[k])))
      erros.push(`${local}: questão oficial sem origem completa (banca, prova, ano, fonte e permissão)`);
    if (!capitulos.has(q.capitulo)) erros.push(`${local}: capítulo inexistente ${q.capitulo}`);
    if (vazio(q.topicosEdital)) erros.push(`${local}: sem tópico do edital`);
    for (const t of q.topicosEdital || []) if (!topicos.has(t)) erros.push(`${local}: tópico inexistente ${t}`);
    if (q.textoBase && !textos.has(q.textoBase)) erros.push(`${local}: texto-base inexistente ${q.textoBase}`);
    if (![1, 2, 3].includes(q.dificuldade)) erros.push(`${local}: dificuldade deve ser 1, 2 ou 3`);
    if (vazio(q.enunciado) || vazio(q.assunto) || vazio(q.subassunto)) erros.push(`${local}: enunciado, assunto ou subassunto ausente`);
    const letras = Object.keys(q.alternativas || {});
    if (letras.join() !== LETRAS.join() || letras.some((l) => vazio(q.alternativas[l]))) erros.push(`${local}: precisa ter exatamente 5 alternativas (A a E)`);
    if (!LETRAS.includes(q.correta)) erros.push(`${local}: resposta correta inválida`);
    if (vazio(q.justificativa)) erros.push(`${local}: sem justificativa do gabarito`);
    const erradas = LETRAS.filter((l) => l !== q.correta);
    if (erradas.some((l) => vazio(q.porQueErradas?.[l]))) erros.push(`${local}: falta explicar por que cada alternativa errada está errada`);
    if (q.porQueErradas?.[q.correta]) erros.push(`${local}: a alternativa correta não deve ter explicação de erro`);
    if (new Set(Object.values(q.alternativas || {})).size !== 5) erros.push(`${local}: alternativas repetidas`);
  }
  return erros;
}

export function validarApostilas(apostilas, { topicos, catalogo, questoes }) {
  const erros = [];
  const textos = new Set();
  for (const ap of apostilas) for (const t of ap.textos || []) {
    if (textos.has(t.id)) erros.push(`Texto duplicado: ${t.id}`);
    textos.add(t.id);
    if (vazio(t.autoria)) erros.push(`Texto ${t.id}: sem identificação de autoria/fonte`);
    if (!t.svg && vazio(t.paragrafos)) erros.push(`Texto ${t.id}: sem conteúdo`);
  }
  const exercicios = new Set();
  for (const ap of apostilas) {
    const local = `Apostila ${ap.id}`;
    const cat = catalogo.get(ap.id);
    if (!cat) { erros.push(`${local}: não existe no catálogo`); continue; }
    if (ap.disciplina !== cat.disciplina || ap.numero !== cat.numero) erros.push(`${local}: disciplina/número diferente do catálogo`);
    for (const t of ap.topicosEdital || []) if (!topicos.has(t)) erros.push(`${local}: tópico inexistente ${t}`);
    if ((ap.topicosEdital || []).join() !== cat.topicos.join()) erros.push(`${local}: tópicos diferentes do catálogo (${cat.topicos.join(", ")})`);
    if (vazio(ap.autoria) || vazio(ap.referencias)) erros.push(`${local}: sem autoria ou referências`);
    const s = ap.secoes || {};
    for (const chave of SECOES_OBRIGATORIAS) if (vazio(s[chave])) erros.push(`${local}: seção obrigatória ausente ou vazia: ${chave}`);
    for (const chave of ["explicacaoInicial", "conceitosFundamentais", "exemplosPraticos", "comoVunespCobra"]) validarBlocos(s[chave], `${local} › ${chave}`, textos, erros);
    for (const sub of s.explicacaoAprofundada || []) validarBlocos(sub.blocos, `${local} › ${sub.titulo}`, textos, erros);
    for (const ex of s.exerciciosFixacao || []) {
      if (exercicios.has(ex.id)) erros.push(`Exercício duplicado: ${ex.id}`);
      exercicios.add(ex.id);
      validarExercicio(ex, local, textos, erros);
    }
    const doCapitulo = (ids, nome) => {
      for (const id of ids || []) {
        const q = questoes.get(id);
        if (!q) erros.push(`${local} › ${nome}: questão inexistente ${id}`);
        else if (q.capitulo !== ap.id) erros.push(`${local} › ${nome}: questão ${id} pertence a ${q.capitulo}`);
      }
    };
    doCapitulo(s.questoesEstiloVunesp, "questões");
    doCapitulo(s.avaliacaoFinal?.questoes, "avaliação final");
    const autorais = (s.questoesEstiloVunesp || []).length + (s.avaliacaoFinal?.questoes || []).length;
    if (autorais < MIN_QUESTOES_CAPITULO) erros.push(`${local}: tem ${autorais} questões; o mínimo é ${MIN_QUESTOES_CAPITULO}`);
    const repetidas = (s.questoesEstiloVunesp || []).filter((id) => (s.avaliacaoFinal?.questoes || []).includes(id));
    if (repetidas.length) erros.push(`${local}: questões repetidas entre a aula e a avaliação final: ${repetidas.join(", ")}`);
    if (s.avaliacaoFinal?.textoBase && !textos.has(s.avaliacaoFinal.textoBase)) erros.push(`${local}: texto da avaliação final inexistente`);
    if (!(s.criterioDominio?.acertoMinimo > 0 && s.criterioDominio.acertoMinimo <= 1)) erros.push(`${local}: critério de domínio inválido`);
    const mapa = s.mapaMental;
    if (mapa && (vazio(mapa.rotulo) || vazio(mapa.filhos))) erros.push(`${local}: mapa mental sem raiz ou ramos`);
  }
  return { erros, textos };
}

function duplicados(lista) {
  const vistos = new Set();
  const dup = new Set();
  for (const x of lista) (vistos.has(x) ? dup : vistos).add(x);
  return [...dup];
}

function diaSemana(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}

function diasUteisEntre(inicio, fim) {
  const lista = [];
  const [a, m, d] = inicio.split("-").map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d));
  for (;;) {
    const iso = dt.toISOString().slice(0, 10);
    if (iso > fim) break;
    const ds = dt.getUTCDay();
    if (ds >= 1 && ds <= 5) lista.push(iso);
    dt.setUTCDate(dt.getUTCDate() + 1);
  }
  return lista;
}

export function validarTudo({ edital, biblioteca, cronograma }) {
  const erros = [];

  // Edital
  const disciplinas = new Set(edital.disciplinas.map((d) => d.id));
  const topicos = new Set(edital.topicos.map((t) => t.id));
  for (const id of duplicados(edital.topicos.map((t) => t.id))) erros.push(`Tópico duplicado: ${id}`);
  for (const t of edital.topicos) {
    if (!disciplinas.has(t.disciplina)) erros.push(`Tópico ${t.id}: disciplina inexistente "${t.disciplina}"`);
    if (!t.texto || !t.referencia) erros.push(`Tópico ${t.id}: texto ou referência ausente`);
  }
  const somaBlocos = edital.blocos.reduce((s, b) => s + (b.questoes || 0), 0);
  if (somaBlocos !== edital.prova.totalQuestoes)
    erros.push(`Soma das questões dos blocos (${somaBlocos}) difere do total (${edital.prova.totalQuestoes})`);

  // Biblioteca
  const capitulos = new Set(biblioteca.capitulos.map((c) => c.id));
  for (const id of duplicados(biblioteca.capitulos.map((c) => c.id))) erros.push(`Capítulo duplicado: ${id}`);
  const cobertos = new Set();
  for (const c of biblioteca.capitulos) {
    if (!disciplinas.has(c.disciplina)) erros.push(`Capítulo ${c.id}: disciplina inexistente`);
    if (!c.topicos?.length) erros.push(`Capítulo ${c.id}: sem tópicos do edital`);
    for (const t of c.topicos || []) {
      if (!topicos.has(t)) erros.push(`Capítulo ${c.id}: tópico inexistente ${t}`);
      cobertos.add(t);
    }
  }
  for (const t of topicos) if (!cobertos.has(t)) erros.push(`Tópico do edital sem capítulo: ${t}`);

  // Cronograma
  const sessoes = cronograma.sessoes;
  for (const id of duplicados(sessoes.map((s) => s.id))) erros.push(`Sessão duplicada: ${id}`);
  for (const d of duplicados(sessoes.map((s) => s.data))) erros.push(`Duas sessões na mesma data: ${d}`);
  const capsNoPlano = new Set();
  for (const s of sessoes) {
    if (!ISO.test(s.data)) erros.push(`Sessão ${s.id}: data inválida`);
    const ds = diaSemana(s.data);
    if (ds === 0 || ds === 6) erros.push(`Sessão ${s.id} (${s.data}) cai no fim de semana`);
    if (!TIPOS_SESSAO.has(s.tipo)) erros.push(`Sessão ${s.id}: tipo inválido "${s.tipo}"`);
    if (s.disciplina && !disciplinas.has(s.disciplina)) erros.push(`Sessão ${s.id}: disciplina inexistente`);
    if (s.tipo === "conteudo" && !s.capitulos.length) erros.push(`Sessão ${s.id}: conteúdo sem capítulo`);
    for (const c of s.capitulos) {
      if (!capitulos.has(c)) erros.push(`Sessão ${s.id}: capítulo inexistente ${c}`);
      capsNoPlano.add(c);
    }
    if (s.data >= edital.prova.data) erros.push(`Sessão ${s.id} está no dia da prova ou depois`);
  }
  for (const c of capitulos) if (!capsNoPlano.has(c)) erros.push(`Capítulo fora do cronograma: ${c}`);
  const esperado = diasUteisEntre(cronograma.inicio, cronograma.fim);
  const datas = new Set(sessoes.map((s) => s.data));
  for (const d of esperado) if (!datas.has(d)) erros.push(`Dia útil sem sessão: ${d}`);
  const somaEtapas = cronograma.etapas.reduce((s, e) => s + e.minutos, 0);
  if (somaEtapas !== cronograma.minutosPorSessao)
    erros.push(`Etapas somam ${somaEtapas} min, esperado ${cronograma.minutosPorSessao}`);

  return erros;
}
