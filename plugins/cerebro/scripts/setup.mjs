/**
 * Cria o esqueleto do vault e confere os pré-requisitos do plugin cerebro.
 * Uso: sh hooks/run.sh setup "<pasta do vault>"   (é o que a skill /cerebro:setup roda)
 *
 * Cria só o que falta. Nunca sobrescreve um arquivo que já existe.
 * Sai com código 0 quando o esqueleto fica completo e 1 quando não pôde trabalhar.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PARA_DIRS, expandHome, isDir, onPath } from "../hooks/lib.mjs";

const SKELETON = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "vault");
const say = (line) => console.log(line);

/** Arquivos do esqueleto, em caminho relativo. */
function skeletonFiles(dir = SKELETON) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? skeletonFiles(full) : [path.relative(SKELETON, full)];
  });
}

function main() {
  const arg = (process.argv[2] || "").trim();
  // "${" sobra quando a opção do plugin ainda não foi preenchida e a skill não foi substituída.
  if (!arg || arg.includes("${")) {
    say("cerebro: a pasta do vault não está configurada.");
    say("Rode /plugin configure cerebro@ai-harness-core, informe a pasta do vault e rode /cerebro:setup de novo.");
    return 1;
  }
  const vault = path.resolve(expandHome(arg));
  if (fs.existsSync(vault) && !isDir(vault)) {
    say(`cerebro: ${vault} existe e não é uma pasta.`);
    return 1;
  }

  fs.mkdirSync(vault, { recursive: true });
  for (const dir of PARA_DIRS) {
    if (isDir(path.join(vault, dir))) {
      say(`já existia: ${dir}`);
    } else {
      fs.mkdirSync(path.join(vault, dir), { recursive: true });
      say(`criado: ${dir}`);
    }
  }
  for (const rel of skeletonFiles().sort()) {
    const target = path.join(vault, rel);
    if (fs.existsSync(target)) {
      say(`já existia: ${rel}`);
      continue;
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(SKELETON, rel), target, fs.constants.COPYFILE_EXCL);
    say(`criado: ${rel}`);
  }

  const major = Number(process.versions.node.split(".")[0]);
  say(major >= 18 ? `node ${process.versions.node}: ok` : `node ${process.versions.node}: antigo demais, o plugin pede o Node 18 ou mais novo`);
  const uvx = onPath("uvx");
  say(
    uvx
      ? "uvx: ok"
      : "uvx: não encontrado. O servidor obsidian não sobe sem ele. Instale o uv: https://docs.astral.sh/uv/getting-started/installation/",
  );
  say(`Vault pronto em ${vault}.${major >= 18 && uvx ? "" : " Falta resolver o que está acima."}`);
  return 0;
}

try {
  process.exitCode = main();
} catch (error) {
  say(`cerebro: o setup falhou: ${error.message}`);
  process.exitCode = 1;
}
