/**
 * SessionStart: orienta a sessão pelo vault.
 *
 * Injeta no contexto do modelo, nesta ordem:
 *   1. a orientação do projeto atual (description e Next steps da nota do projeto);
 *   2. o índice: títulos de todas as notas atômicas, por domínio, com os domínios do
 *      projeto atual primeiro. O título de cada nota é a própria afirmação, e é isso que
 *      faz o aprendido num projeto aparecer no outro;
 *   3. o aviso de dailies pendentes de compilação;
 *   4. uma linha com o que foi regenerado.
 * Depois regenera, sem modelo, o índice, os MOCs, as notas de área e o mapa.
 *
 * Só trabalha num vault pronto (a pasta e as seis pastas do esqueleto). Nos outros casos
 * avisa a pessoa em uma linha e não injeta nem grava nada.
 * Nunca falha a sessão: qualquer erro é engolido e o código de saída é 0.
 */
import fs from "node:fs";
import path from "node:path";
import {
  dataDir,
  domainsOf,
  emit,
  frontmatter,
  groupBy,
  isSubsession,
  localDate,
  onPath,
  projectRoot,
  projectSlug,
  projectsOf,
  readEvent,
  readNotes,
  section,
  tagsOf,
  vaultStatus,
} from "./lib.mjs";

const MAX_DESC = 400; // teto da descrição do projeto
const MAX_NEXT_STEPS = 1200; // teto da seção Next steps
const INDEX_BUDGET = 6500; // teto dos títulos do índice (cerca de 1.600 tokens)
// Acima de 10.000 caracteres o Claude Code manda o contexto para um arquivo e o modelo
// só vê uma prévia de 2.000, o que apagaria o índice.
const TOTAL_CAP = 9500;
const MAX_PENDING_LISTED = 30;
const SEPARATOR = "\n\n---\n\n";
const SERVER = "do servidor `obsidian` do plugin cerebro";

function readDir(dir) {
  try {
    return fs.readdirSync(dir);
  } catch {
    return [];
  }
}

function output(text, warnings) {
  const out = {};
  if (text) out.hookSpecificOutput = { hookEventName: "SessionStart", additionalContext: text };
  if (warnings.length) out.systemMessage = warnings.join("\n");
  if (Object.keys(out).length) emit(out);
}

/** Orientação do projeto atual, ou o pedido para criar a nota dele. */
function orientation(vault, slug, root) {
  let raw = "";
  try {
    raw = fs.readFileSync(path.join(vault, "01-projects", `${slug}.md`), "utf8");
  } catch {}
  if (raw) {
    let block = `## Cérebro — orientação de ${slug}\n`;
    const description = frontmatter(raw).description;
    if (description) block += `\n${description.slice(0, MAX_DESC)}\n`;
    const next = section(raw, "Next steps");
    if (next) {
      block +=
        "\n### Próximos passos registrados\n\n" +
        (next.length > MAX_NEXT_STEPS
          ? `${next.slice(0, MAX_NEXT_STEPS)}\n…(nota completa em 01-projects/${slug}.md)`
          : next);
    }
    block += `\n\nContexto adicional: \`read_note_tool\` ${SERVER} em \`01-projects/${slug}.md\`.`;
    return { block, raw };
  }
  // Só em raiz de repositório git: evita pedir nota para a pasta do usuário, uma pasta
  // temporária ou o próprio vault.
  if (fs.existsSync(path.join(root, ".git"))) {
    return {
      block:
        `## Cérebro — projeto \`${slug}\` ainda não tem nota\n\n` +
        `Este projeto não existe em \`01-projects/${slug}.md\`. Ao final da primeira entrega ` +
        "desta sessão, criar a nota do projeto (`type: project`, `description` com o que o " +
        `projeto é e qual a stack, tags \`projeto/${slug}\` e \`stack/<tecnologias>\`) e linká-la ` +
        "na daily. Não perguntar antes; criar junto com o registro da sessão.",
      raw: "",
    };
  }
  return { block: "", raw: "" };
}

/** Bloco do índice, com os títulos limitados a `budget` caracteres. */
function indexBlock(notes, slug, rawProject, budget) {
  if (!notes.length) return "";

  // Domínios do projeto atual: as tags stack/ da nota do projeto e as das notas marcadas com ele.
  const mine = new Set();
  if (rawProject) {
    for (const tag of tagsOf(rawProject, frontmatter(rawProject))) {
      if (tag.startsWith("stack/")) mine.add(tag.slice(6));
    }
  }
  for (const note of notes) {
    if (projectsOf(note).includes(slug)) for (const domain of domainsOf(note)) mine.add(domain);
  }
  const groups = groupBy(notes, domainsOf).sort((a, b) => (mine.has(a[0]) ? 0 : 1) - (mine.has(b[0]) ? 0 : 1));

  let body = "";
  let cut = 0;
  for (const [domain, group] of groups) {
    const title = `\n**${domain}** — `;
    const line = `${group.map((note) => note.name).join(", ")}\n`;
    if (body.length + title.length + line.length > budget) {
      cut += group.length;
      continue;
    }
    body += title + line;
  }

  return (
    `## Cérebro — índice (${notes.length} notas de todos os projetos)\n\n` +
    "Cada nome abaixo é uma nota atômica cujo **título é a própria afirmação**. " +
    "Antes de investigar, projetar ou decidir qualquer coisa nesta sessão: varrer esta lista " +
    `e, se algum nome tocar a tarefa, ler a nota com \`read_note_tool\` ${SERVER} ` +
    "(`03-knowledge/<nome>.md`) — vale mesmo que a nota tenha vindo de outro projeto. " +
    "Não perguntar ao usuário se deve buscar; buscar.\n" +
    body +
    (cut ? `\n(+${cut} notas em domínios menos relacionados — lista completa em \`04-resources/indice.md\`)\n` : "") +
    "\nÍndices temáticos: `04-resources/indice.md`, `moc-decisoes`, `moc-armadilhas`, " +
    "`moc-padroes`, `moc-stack`. Áreas persistentes: `02-areas/`."
  );
}

/** Dailies anteriores a hoje, com alguma sessão registrada e sem `compiled: true`. */
function pendingBlock(vault, today) {
  const dir = path.join(vault, "daily");
  const pending = [];
  for (const file of readDir(dir).sort()) {
    if (!file.endsWith(".md") || file.slice(0, 10) >= today) continue;
    try {
      const raw = fs.readFileSync(path.join(dir, file), "utf8");
      if (String(frontmatter(raw).compiled).toLowerCase() === "true") continue;
      if (/^##\s+Session/m.test(raw)) pending.push(file);
    } catch {}
  }
  if (!pending.length) return "";
  const rest = pending.length - MAX_PENDING_LISTED;
  return (
    `## Cérebro — ${pending.length} daily(s) pendente(s) de compilação\n\n` +
    `Arquivos: ${pending.slice(0, MAX_PENDING_LISTED).join(", ")}${rest > 0 ? ` (+${rest})` : ""}\n\n` +
    "Antes de começar a tarefa do usuário, rodar o protocolo de compilação da skill " +
    "`cerebro:protocolo` (`references/compile.md`): para cada daily pendente, promover " +
    "decisão, falha com causa, armadilha de ambiente e preferência a notas atômicas em " +
    "`03-knowledge/` (título = a afirmação), linkar ao projeto e marcar a daily com " +
    "`compiled: true`. Avisar o usuário em uma linha do que foi promovido. " +
    "Se ele pedir para deixar para depois, deixar — não insistir."
  );
}

/** Registros de sessão que o registrador não conseguiu gravar no vault. */
function failedLogsWarning() {
  if (!dataDir()) return "";
  const base = path.join(dataDir(), "log");
  let count = 0;
  for (const slug of readDir(base)) count += readDir(path.join(base, slug, "pending")).length;
  return count
    ? `cerebro: ${count} registro(s) de sessão não foram gravados no vault; os resumos estão em ${base} (pasta pending/ de cada projeto).`
    : "";
}

async function main() {
  if (isSubsession()) return;
  const event = readEvent() ?? {};
  const vault = vaultStatus();

  if (vault.state === "unset") {
    return output("", [
      "cerebro: a pasta do vault não está configurada. Rode /plugin configure cerebro@ai-harness-core e informe a pasta; até lá o plugin fica desligado.",
    ]);
  }
  if (vault.state === "missing") {
    return output("", [`cerebro: a pasta do vault não existe: ${vault.path}. Rode /cerebro:setup para criar.`]);
  }
  if (vault.state === "incomplete") {
    return output("", [
      `cerebro: faltam pastas no vault (${vault.missing.join(", ")}). Rode /cerebro:setup; nada foi injetado nem gravado.`,
    ]);
  }

  const root = projectRoot(event);
  const slug = projectSlug(root);
  const today = localDate();
  const notes = readNotes(path.join(vault.real, "03-knowledge"));
  const warnings = [];

  const { block: orientationBlock, raw: rawProject } = orientation(vault.real, slug, root);
  const pending = pendingBlock(vault.real, today);

  // Índice, MOCs, áreas e mapa sempre frescos: leitura e escrita de arquivo, sem modelo.
  // Cada módulo é opcional: se faltar ou falhar, o resto do hook segue.
  const notices = [];
  try {
    const { regenerate } = await import("./generate.mjs");
    const result = regenerate(vault.real, notes, today);
    notices.push(...result.notices);
    warnings.push(...result.warnings.map((line) => `cerebro: ${line}`));
  } catch {}
  try {
    const { drawMap } = await import("./map.mjs");
    if (drawMap(vault.real).changed) notices.push("mapa do cérebro redesenhado");
  } catch {}

  // Trava de tamanho: se o texto inteiro passa do limite, só o índice encolhe.
  let budget = INDEX_BUDGET;
  let text = "";
  for (;;) {
    const parts = [orientationBlock, indexBlock(notes, slug, rawProject, budget), pending].filter(Boolean);
    if (notices.length && parts.length) parts.push(`## Cérebro\n\n${notices.join(", ")}.`);
    text = parts.join(SEPARATOR);
    if (text.length <= TOTAL_CAP || budget === 0) break;
    budget = Math.max(0, budget - (text.length - TOTAL_CAP));
  }
  if (text.length > TOTAL_CAP) text = text.slice(0, TOTAL_CAP);

  if (!onPath("uvx")) {
    warnings.push(
      "cerebro: uvx não encontrado; o servidor `obsidian` não vai subir. Instale o uv: https://docs.astral.sh/uv/getting-started/installation/",
    );
  }
  const failed = failedLogsWarning();
  if (failed) warnings.push(failed);

  output(text, warnings);
}

try {
  await main();
} catch {
  // silêncio: o hook nunca derruba a sessão
}
process.exitCode = 0;
