// Gera os PDFs de todos os capítulos publicados em pdf/<ID>.pdf, usando o Edge ou o Chrome
// instalado no computador (modo headless, perfil temporário). Não usa internet.
// Uso: node ferramentas/gerar-pdfs.mjs [ID-DO-CAPITULO ...]
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, writeFile, readFile, rm, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NAVEGADORES = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
];
const navegador = NAVEGADORES.find(existsSync);
if (!navegador) {
  console.error("Edge ou Chrome não encontrado.");
  process.exit(1);
}

// Capítulos publicados = arquivos em conteudo/apostilas
const indice = await readFile(path.join(raiz, "app/dados/biblioteca.js"), "utf8");
const publicados = Object.keys(JSON.parse(indice.slice(indice.indexOf(", {") + 2, indice.lastIndexOf(");"))).publicados);
const alvos = process.argv.slice(2).length ? process.argv.slice(2) : publicados;

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const porta = 9555;
const perfil = await mkdtemp(path.join(tmpdir(), "tjsp2027-pdf-"));
const proc = spawn(navegador, ["--headless=new", "--disable-gpu", "--no-first-run", `--user-data-dir=${perfil}`, `--remote-debugging-port=${porta}`, "about:blank"], { stdio: "ignore" });

try {
  let alvo;
  for (let i = 0; i < 60 && !alvo; i++) {
    await espera(250);
    try { alvo = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((t) => t.type === "page"); } catch { /* ainda iniciando */ }
  }
  if (!alvo) throw new Error("Não foi possível controlar o navegador.");
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let n = 0;
  const pend = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); pend.get(d.id)?.(d); pend.delete(d.id); };
  const cmd = (method, params = {}) => new Promise((r) => { const id = ++n; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const avaliar = async (expr) => (await cmd("Runtime.evaluate", { expression: expr, returnByValue: true })).result.result?.value;

  await mkdir(path.join(raiz, "pdf"), { recursive: true });
  for (const id of alvos) {
    const url = pathToFileURL(path.join(raiz, "app/imprimir.html")).href + `?cap=${encodeURIComponent(id)}`;
    await cmd("Page.navigate", { url });
    let pronto = false;
    for (let i = 0; i < 40 && !pronto; i++) {
      await espera(250);
      pronto = await avaliar("!!document.querySelector('.capa')");
    }
    if (!pronto) throw new Error(`O capítulo ${id} não foi montado.`);
    await espera(500);
    let pdf = await cmd("Page.printToPDF", { preferCSSPageSize: true, printBackground: true });
    if (!pdf.result?.data) {
      // Nova tentativa após uma pausa (o navegador pode ainda estar carregando recursos)
      await espera(1500);
      pdf = await cmd("Page.printToPDF", { preferCSSPageSize: true, printBackground: true });
    }
    if (!pdf.result?.data) throw new Error(`Falha ao gerar o PDF de ${id}: ${JSON.stringify(pdf.error || pdf)}`);
    const destino = path.join(raiz, "pdf", `${id}.pdf`);
    await writeFile(destino, Buffer.from(pdf.result.data, "base64"));
    console.log(`✔ pdf/${id}.pdf`);
  }
  ws.close();
} finally {
  proc.kill();
  await espera(500);
  await rm(perfil, { recursive: true, force: true }).catch(() => {});
}
