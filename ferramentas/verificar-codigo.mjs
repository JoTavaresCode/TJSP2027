// Verifica a sintaxe de todos os arquivos JavaScript da aplicação (app/js e app/dados).
// Uso: node ferramentas/verificar-codigo.mjs
import { readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function listar(dir) {
  const saida = [];
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const caminho = path.join(dir, item.name);
    if (item.isDirectory()) saida.push(...(await listar(caminho)));
    else if (item.name.endsWith(".js")) saida.push(caminho);
  }
  return saida;
}

const arquivos = [...(await listar(path.join(raiz, "app", "js"))), ...(await listar(path.join(raiz, "app", "dados"))), path.join(raiz, "app", "sw.js")];
let erros = 0;
for (const arquivo of arquivos) {
  const r = spawnSync(process.execPath, ["--check", arquivo], { encoding: "utf8" });
  if (r.status !== 0) {
    erros++;
    console.error(`✖ ${path.relative(raiz, arquivo)}\n${r.stderr.trim()}\n`);
  }
}
console.log(erros ? `\n${erros} arquivo(s) com erro de sintaxe.` : `✔ ${arquivos.length} arquivos JavaScript sem erros de sintaxe.`);
process.exit(erros ? 1 : 0);
