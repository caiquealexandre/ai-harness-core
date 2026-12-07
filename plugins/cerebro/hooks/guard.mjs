/**
 * PreToolUse: nega acesso direto aos arquivos do vault e diz qual ferramenta do servidor
 * `obsidian` usar no lugar. Ler ou escrever o arquivo direto pula a validação de modelo,
 * de wikilink e de slug que o servidor faz.
 *
 * Duas checagens, com garantias diferentes:
 * 1. Campos de caminho da ferramenta (file_path, path, pattern, glob, notebook_path):
 *    comparação de prefixo sobre o caminho absoluto.
 * 2. Texto do comando em Bash e PowerShell: melhor esforço, por busca do caminho no texto.
 *
 * A guarda orienta o modelo. Não é barreira de segurança contra um comando escrito para
 * contorná-la. Qualquer falha libera a ferramenta: um hook nunca trava a sessão.
 */
import os from "node:os";
import path from "node:path";
import { emit, expandHome, isSubsession, readEvent, vaultStatus } from "./lib.mjs";

const READ_ONLY_TOOLS = new Set(["Read", "Grep", "Glob"]);
const DANGEROUS_CHAR_RE = /[`<>\\\n\r$]/;
const SAFE_GIT_SUBCOMMAND_RE = /^\s*git\s+(add|status|diff|commit|push|log)\b/;
// Opções com que o git lê ou grava um arquivo qualquer, fora do repositório.
const FILE_GIT_OPTION_RE = /(^|\s)--(output|no-index)(?=[=\s]|$)/;
const RTK_PREFIX_RE = /^\s*rtk\s+/;

const posix = (p) => p.replace(/\\/g, "/");
const under = (candidate, root) => candidate === root || candidate.startsWith(`${root}/`);

// Caractere que continua um nome de arquivo: `~/vault-app` não é o vault `~/vault`.
const NAME_CHAR_RE = /[\p{L}\p{N}._~+@%\\-]/u;

/** True se o texto cita o caminho inteiro, e não só uma pasta vizinha com o mesmo começo. */
function mentions(text, needle) {
  for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + 1)) {
    const next = text[at + needle.length];
    if (next === undefined || !NAME_CHAR_RE.test(next)) return true;
  }
  return false;
}

/** Tira `needle` do texto onde ele é o caminho inteiro, e não o começo de outro nome. */
function strip(text, needle) {
  let out = "";
  let from = 0;
  for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, from)) {
    const end = at + needle.length;
    const whole = text[end] === undefined || !NAME_CHAR_RE.test(text[end]);
    out += text.slice(from, whole ? at : end);
    from = end;
  }
  return out + text.slice(from);
}

/** Só git de leitura e de registro, sem redirecionamento, substituição nem segundo plano. */
function isSafeGit(command) {
  if (DANGEROUS_CHAR_RE.test(command)) return false;
  if (FILE_GIT_OPTION_RE.test(command)) return false;
  if (command.replace(/&&/g, "").includes("&")) return false;
  const segments = command
    .split(/&&|;|\|/)
    .map((segment) => segment.trim().replace(RTK_PREFIX_RE, ""))
    .filter(Boolean);
  return segments.length > 0 && segments.every((segment) => SAFE_GIT_SUBCOMMAND_RE.test(segment));
}

/** O comando que a skill /cerebro:setup manda rodar, inteiro e sem nada depois. */
function isSetup(command) {
  const root = process.env.CLAUDE_PLUGIN_ROOT || "";
  if (!root) return false;
  const prefix = `sh "${root}/hooks/run.sh" setup`;
  const text = command.trim();
  if (!text.startsWith(prefix)) return false;
  const rest = text.slice(prefix.length);
  return rest === "" || /^ "[^"`$\\<>|;&\n\r]*"$/.test(rest);
}

function reason(vaultPath) {
  return [
    `O vault em ${vaultPath} é servido pelo servidor MCP \`obsidian\` do plugin cerebro.`,
    "Acesso direto ao arquivo pula a validação de modelo, de wikilink e de slug que o servidor faz.",
    "Use as ferramentas do servidor:",
    "  ler uma nota        -> read_note_tool",
    "  buscar notas        -> search_notes_tool",
    "  listar uma pasta    -> list_notes_tool",
    "  criar uma nota      -> create_note_tool",
    "  editar uma seção    -> edit_note_section_tool",
    "  acrescentar à daily -> add_daily_note_tool",
    "Se essas ferramentas não aparecem, o servidor não conectou: peça à pessoa para rodar /mcp e reconectar.",
  ].join("\n");
}

function main() {
  if (isSubsession()) return;
  const event = readEvent();
  if (event === null) return;
  const vault = vaultStatus();
  if (vault.state === "unset") return;

  const roots = [...new Set([vault.path, vault.real])].map(posix);
  const input = event.tool_input && typeof event.tool_input === "object" ? event.tool_input : {};
  const cwd = posix(typeof event.cwd === "string" && event.cwd ? event.cwd : process.cwd());
  const toAbs = (p) => {
    const normalized = posix(expandHome(p));
    return path.posix.normalize(path.posix.isAbsolute(normalized) ? normalized : path.posix.join(cwd, normalized));
  };

  // 1) campos de caminho
  const readOnly = READ_ONLY_TOOLS.has(event.tool_name);
  const pathHit = [input.file_path, input.path, input.pattern, input.glob, input.notebook_path]
    .filter((value) => typeof value === "string")
    .map(toAbs)
    .some((candidate) =>
      roots.some((root) => {
        if (!under(candidate, root)) return false;
        // .obsidian/ é configuração do aplicativo, que o servidor não alcança.
        if (under(candidate, `${root}/.obsidian`)) return false;
        // Ler daily direto é permitido: o protocolo de compile lê várias de uma vez.
        if (readOnly && under(candidate, `${root}/daily`)) return false;
        return true;
      }),
    );

  // 2) texto do comando
  const rawCommand = typeof input.command === "string" ? input.command : "";
  let commandHit = false;
  if (rawCommand) {
    const needles = [...roots];
    const home = posix(os.homedir());
    for (const root of roots) {
      if (root !== home && under(root, home)) {
        const rel = root.slice(home.length + 1);
        needles.push(`~/${rel}`, `$HOME/${rel}`, `\${HOME}/${rel}`);
      }
    }
    // Um caminho com espaço pode vir entre aspas ou com o espaço escapado.
    for (const needle of [...needles]) {
      if (needle.includes(" ")) needles.push(needle.replace(/ /g, "\\ "));
    }
    // Caminho dentro de .obsidian/ é liberado e sai do texto. Com `..` no comando nada sai:
    // `.obsidian/../nota.md` aponta para fora de lá.
    let text = rawCommand;
    if (!rawCommand.includes("..")) {
      for (const needle of needles) text = strip(text, `${needle}/.obsidian`);
    }
    commandHit = needles.some((needle) => mentions(text, needle)) && !isSafeGit(rawCommand) && !isSetup(rawCommand);
  }

  if (!pathHit && !commandHit) return;
  emit({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: reason(vault.path),
    },
  });
}

try {
  main();
} catch {
  // falha aberta
}
process.exitCode = 0;
