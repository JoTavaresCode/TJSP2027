// Empacota o conteúdo (conteudo/**/*.json) em scripts clássicos (app/dados/*.js),
// para que a aplicação funcione também aberta por file:// (sem fetch nem módulos).
// Apostilas e questões geram um arquivo por disciplina, carregado sob demanda pela aplicação.
// Uso: node ferramentas/empacotar.mjs
import { readFile, writeFile, mkdir, readdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { validarTudo, validarApostilas, validarQuestoes } from "./validar-conteudo.mjs";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lerJson = async (rel) => JSON.parse(await readFile(path.join(raiz, rel), "utf8"));

async function listarJson(relDir) {
  const dir = path.join(raiz, relDir);
  if (!existsSync(dir)) return [];
  const saida = [];
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const rel = path.join(relDir, item.name);
    if (item.isDirectory()) saida.push(...(await listarJson(rel)));
    else if (item.name.endsWith(".json")) saida.push(rel);
  }
  return saida.sort();
}

const edital = await lerJson("conteudo/edital/topicos.json");
const biblioteca = await lerJson("conteudo/biblioteca/capitulos.json");
const cronograma = await lerJson("conteudo/cronograma/plano-base.json");
const apostilas = await Promise.all((await listarJson("conteudo/apostilas")).map(lerJson));
const bancos = await Promise.all((await listarJson("conteudo/questoes")).map(lerJson));

// Validação
const topicos = new Set(edital.topicos.map((t) => t.id));
const catalogo = new Map(biblioteca.capitulos.map((c) => [c.id, c]));
const questoes = new Map(bancos.flatMap((b) => b.questoes).map((q) => [q.id, q]));
const erros = validarTudo({ edital, biblioteca, cronograma });
const resultadoApostilas = validarApostilas(apostilas, { topicos, catalogo, questoes });
erros.push(...resultadoApostilas.erros);
erros.push(...validarQuestoes(bancos, { topicos, capitulos: new Set(catalogo.keys()), textos: resultadoApostilas.textos }));
if (erros.length) {
  console.error(`\n✖ Conteúdo inválido (${erros.length} problema(s)):`);
  for (const e of erros) console.error("  - " + e);
  process.exit(1);
}

// Índice do que já foi publicado (a interface usa para saber o que carregar)
const publicados = Object.fromEntries(
  apostilas.map((a) => [a.id, {
    versao: a.versao,
    atualizadoEm: a.atualizadoEm,
    questoes: a.secoes.questoesEstiloVunesp.length + a.secoes.avaliacaoFinal.questoes.length,
  }])
);
const disciplinasApostilas = [...new Set(apostilas.map((a) => a.disciplina))].sort();
const disciplinasQuestoes = [...new Set(bancos.map((b) => b.disciplina))].sort();

const destino = path.join(raiz, "app", "dados");
await rm(destino, { recursive: true, force: true });
await mkdir(destino, { recursive: true });
const geradoEm = new Date().toISOString();

async function gravar(nome, dados) {
  const js =
    `/* GERADO por ferramentas/empacotar.mjs em ${geradoEm} — NÃO EDITAR.\n` +
    `   Fonte: conteudo/ (edite os arquivos JSON e rode o empacotador novamente). */\n` +
    `TJSP.dados.registrar(${JSON.stringify(nome)}, ${JSON.stringify(dados)});\n`;
  await writeFile(path.join(destino, `${nome}.js`), js, "utf8");
  console.log(`✔ app/dados/${nome}.js (${(Buffer.byteLength(js) / 1024).toFixed(0)} KB)`);
}

await gravar("edital", edital);
await gravar("biblioteca", { ...biblioteca, publicados, pacotes: { apostilas: disciplinasApostilas, questoes: disciplinasQuestoes } });
await gravar("cronograma", cronograma);
for (const disc of disciplinasApostilas) {
  const daDisciplina = apostilas.filter((a) => a.disciplina === disc);
  await gravar(`apostilas-${disc}`, { capitulos: Object.fromEntries(daDisciplina.map((a) => [a.id, a])) });
}
for (const disc of disciplinasQuestoes) {
  await gravar(`questoes-${disc}`, { questoes: bancos.filter((b) => b.disciplina === disc).flatMap((b) => b.questoes) });
}

console.log(
  `\nTópicos: ${edital.topicos.length} · Capítulos no catálogo: ${biblioteca.capitulos.length} · ` +
    `Apostilas publicadas: ${apostilas.length} · Questões: ${questoes.size} · Sessões: ${cronograma.sessoes.length}`
);
