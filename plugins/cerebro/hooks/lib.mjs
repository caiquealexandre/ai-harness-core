/**
 * O que os hooks do plugin cerebro compartilham. Não é um hook.
 *
 * Três coisas só existem aqui, e todo hook usa estas: de onde vem o caminho do vault
 * (vaultStatus), como se calcula o slug do projeto (projectSlug) e quais são as pastas
 * do vault (PARA_DIRS).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const PARA_DIRS = ["01-projects", "02-areas", "03-knowledge", "04-resources", "daily", "templates"];

/** Subseções de uma entrada de daily, na ordem em que o registrador as escreve. */
export const ENTRY_SUBSECTIONS = [
  "Context",
  "What I did",
  "Decisions",
  "Problems",
  "Consequences",
  "Preferences",
  "Stack",
  "Ideas",
  "Takeaway",
];

/* ---------- evento e saída ---------- */

/**
 * Evento do hook, lido da entrada padrão. Devolve null para o que não é um objeto,
 * inclusive o JSON `null`, que passa pelo JSON.parse sem erro e quebraria o primeiro
 * acesso a propriedade. Entrada vazia vale como evento vazio.
 */
export function readEvent() {
  let raw = "";
  try {
    raw = fs.readFileSync(0, "utf8");
  } catch {}
  try {
    const event = JSON.parse(raw || "{}");
    return typeof event === "object" && event !== null ? event : null;
  } catch {
    return null;
  }
}

export function emit(output) {
  process.stdout.write(JSON.stringify(output));
}

/** A subsessão que o registrador abre define esta variável; nela nenhum hook trabalha. */
export function isSubsession() {
  return Boolean(process.env.CEREBRO_SUBSESSION);
}

/* ---------- vault ---------- */

export function expandHome(p) {
  if (p === "~") return os.homedir();
  if (p.startsWith("~/")) return path.join(os.homedir(), p.slice(2));
  return p;
}

export function isDir(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Estado do vault configurado na opção `vault_path` do plugin.
 * `path` é o caminho como configurado, com o til expandido; `real` é o mesmo caminho com
 * os links simbólicos resolvidos. Quem compara caminhos precisa dos dois.
 * @returns {{ state: "unset"|"missing"|"incomplete"|"ready", path: string, real: string, missing: string[] }}
 */
export function vaultStatus() {
  const raw = (process.env.CLAUDE_PLUGIN_OPTION_VAULT_PATH || "").trim();
  if (!raw) return { state: "unset", path: "", real: "", missing: [] };
  const configured = path.resolve(expandHome(raw));
  if (!isDir(configured)) return { state: "missing", path: configured, real: configured, missing: [] };
  let real = configured;
  try {
    real = fs.realpathSync(configured);
  } catch {}
  const missing = PARA_DIRS.filter((dir) => !isDir(path.join(real, dir)));
  return { state: missing.length ? "incomplete" : "ready", path: configured, real, missing };
}

/* ---------- projeto ---------- */

export function projectRoot(event) {
  const cwd = typeof event?.cwd === "string" && event.cwd ? event.cwd : "";
  return process.env.CLAUDE_PROJECT_DIR || cwd || process.cwd();
}

/** Nome da pasta do projeto em kebab-case: é o nome da nota em 01-projects/ e a tag projeto/<slug>. */
export function projectSlug(root) {
  const base = path.basename(root || "") || "projeto";
  return (
    base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "projeto"
  );
}

/** Data local. O servidor nomeia a daily pela data local, então os hooks também. */
export function localDate(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/* ---------- leitura de notas ---------- */

const lf = (raw) => raw.replace(/\r\n?/g, "\n");
const unquote = (value) => value.replace(/^['"]|['"]$/g, "");

/** Campos simples do frontmatter. Itens de lista ficam de fora (ver tagsOf). */
export function frontmatter(raw) {
  const text = lf(raw);
  if (!text.startsWith("---")) return {};
  const end = text.indexOf("\n---", 3);
  if (end === -1) return {};
  const out = {};
  let key = null;
  for (const line of text.slice(4, end).split("\n")) {
    const field = line.match(/^([a-zA-Z_][\w-]*):\s*(.*)$/);
    if (field) {
      key = field[1];
      out[key] = unquote(field[2].trim());
    } else if (key && /^\s+\S/.test(line) && !/^\s*-\s/.test(line)) {
      out[key] = `${out[key]} ${line.trim()}`.trim();
    } else if (/^\s*-\s/.test(line)) {
      key = null;
    }
  }
  return out;
}

/** Tags da nota, na forma em linha (`tags: [a, b]`) ou em lista. */
export function tagsOf(raw, fm) {
  const text = lf(raw);
  if (!text.startsWith("---")) return [];
  const tags = [];
  const inline = fm.tags || "";
  if (inline.startsWith("[")) {
    tags.push(...inline.replace(/^\[|\]$/g, "").split(",").map((tag) => unquote(tag.trim())));
  }
  const end = text.indexOf("\n---", 3);
  for (const item of text.slice(0, end + 1).matchAll(/^\s*-\s+(\S+)\s*$/gm)) tags.push(unquote(item[1]));
  return [...new Set(tags.filter(Boolean))];
}

/** Corpo da seção `## title`, até a próxima seção de mesmo nível. */
export function section(raw, title) {
  const text = lf(raw);
  const heading = text.match(new RegExp(`^##\\s+${title}\\s*$`, "im"));
  if (!heading) return "";
  const rest = text.slice(heading.index + heading[0].length);
  const next = rest.search(/^##\s+/m);
  return (next === -1 ? rest : rest.slice(0, next)).trim();
}

/** Notas de uma pasta: nome, descrição e tags. Pula o que não consegue ler. */
export function readNotes(dir) {
  const notes = [];
  let files = [];
  try {
    files = fs.readdirSync(dir);
  } catch {
    return notes;
  }
  for (const file of files) {
    if (!file.endsWith(".md")) continue;
    let raw;
    try {
      raw = fs.readFileSync(path.join(dir, file), "utf8");
    } catch {
      continue;
    }
    const fm = frontmatter(raw);
    notes.push({
      name: file.replace(/\.md$/, ""),
      desc: (fm.description || "").replace(/\s+/g, " ").trim(),
      tags: tagsOf(raw, fm),
    });
  }
  return notes.sort((a, b) => a.name.localeCompare(b.name, "pt"));
}

export const domainsOf = (note) => {
  const domains = note.tags.filter((tag) => tag.startsWith("stack/")).map((tag) => tag.slice(6));
  return domains.length ? domains : ["transversal"];
};

export const projectsOf = (note) =>
  note.tags.filter((tag) => tag.startsWith("projeto/")).map((tag) => tag.slice(8));

/** Agrupa pelas chaves de cada nota: "transversal" primeiro, depois o grupo maior. */
export function groupBy(notes, keysOf) {
  const groups = new Map();
  for (const note of notes) {
    for (const key of keysOf(note)) {
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(note);
    }
  }
  return [...groups.entries()].sort((a, b) => {
    if (a[0] === "transversal") return -1;
    if (b[0] === "transversal") return 1;
    return b[1].length - a[1].length || a[0].localeCompare(b[0], "pt");
  });
}

/* ---------- transcrição ---------- */

// Entradas de usuário que o Claude Code escreve na transcrição e que não são conversa:
// comandos locais (/model, /mcp), a saída deles e avisos de tarefa em segundo plano.
const NOT_CONVERSATION_RE = /^<(command-name|command-message|local-command-|task-notification)/;

/**
 * Turno substantivo: mensagem que a pessoa escreveu, ou resposta do assistente com texto.
 * Não contam retorno de ferramenta, mensagem só com chamada de ferramenta, entrada de
 * sistema (isMeta) nem comando local. Uma sessão só de /model e /mcp é trivial.
 */
export function isSubstantiveTurn(entry) {
  if (!entry || (entry.type !== "user" && entry.type !== "assistant") || entry.isMeta === true) return false;
  const content = entry.message && entry.message.content;
  const texts =
    typeof content === "string"
      ? [content]
      : Array.isArray(content)
        ? content.filter((block) => block && typeof block === "object" && block.type === "text" && typeof block.text === "string").map((block) => block.text)
        : [];
  return texts.some((text) => text.trim().length > 0 && !(entry.type === "user" && NOT_CONVERSATION_RE.test(text.trim())));
}

/* ---------- ambiente e log ---------- */

/**
 * Grava por arquivo temporário e troca de nome: quem lê ao mesmo tempo vê o arquivo antigo
 * ou o novo, nunca um arquivo pela metade. Só para arquivos que o plugin gera; num arquivo
 * da pessoa a troca de nome desfaria um link simbólico.
 */
export function writeAtomic(target, content) {
  const partial = `${target}.tmp-${process.pid}`;
  try {
    fs.writeFileSync(partial, content, "utf8");
    fs.renameSync(partial, target);
  } catch (error) {
    fs.rmSync(partial, { force: true });
    throw error;
  }
}

/** True se o programa está em alguma pasta do PATH (já estendido pelo lançador). */
export function onPath(program) {
  return (process.env.PATH || "")
    .split(path.delimiter)
    .some((dir) => dir && fs.existsSync(path.join(dir, program)));
}

/** Pasta de dados do plugin, que sobrevive a atualizações. Vazia se o Claude Code não a informou. */
export function dataDir() {
  return process.env.CLAUDE_PLUGIN_DATA || "";
}

/** Uma linha de resultado em <dados>/log/<slug>/session-log.log. Nunca lança erro. */
export function appendLog(slug, field, value, outcome) {
  try {
    if (!dataDir()) return;
    const dir = path.join(dataDir(), "log", slug);
    fs.mkdirSync(dir, { recursive: true });
    const clean = (text) => String(text).replace(/[\r\n]/g, " ");
    fs.appendFileSync(
      path.join(dir, "session-log.log"),
      `${new Date().toISOString()} ${field}=${clean(value)} outcome=${clean(outcome)}\n`,
    );
  } catch {}
}
