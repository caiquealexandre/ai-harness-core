/**
 * SessionEnd: portões do registrador de fim de sessão.
 *
 * Decide, barato e rápido, se a sessão que terminou vale um registro na daily do vault.
 * Se vale, dispara o executor (log-runner.mjs) destacado e sai: o trabalho com o modelo
 * acontece depois que o hook já devolveu o controle, sem segurar o fim da sessão.
 *
 * Portões, em ordem. Qualquer um encerra sem registrar:
 *   1. é a subsessão do próprio registrador;
 *   2. a opção `session_log` está desligada;
 *   3. entrada inválida, ou o arquivo de transcrição não existe;
 *   4. o vault não está pronto;
 *   5. a transcrição tem menos de MIN_TURNS turnos com texto;
 *   6. a mesma sessão já foi registrada nos últimos DEDUP_WINDOW_MS.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dataDir, isSubstantiveTurn, isSubsession, projectRoot, readEvent, vaultStatus } from "./lib.mjs";

const MIN_TURNS = 4;
const DEDUP_WINDOW_MS = 60_000;
const STATE_MAX_AGE_MS = 3_600_000;

function countTurns(transcriptPath) {
  let raw;
  try {
    raw = fs.readFileSync(transcriptPath, "utf8");
  } catch {
    return 0;
  }
  let turns = 0;
  for (const line of raw.split("\n")) {
    if (!line.trim()) continue;
    try {
      if (isSubstantiveTurn(JSON.parse(line))) turns++;
    } catch {}
    if (turns >= MIN_TURNS) break;
  }
  return turns;
}

/** True se esta sessão já passou por aqui há pouco. Marca a passagem e limpa as antigas. */
function alreadyLogged(sessionId) {
  const dir = path.join(dataDir(), "state");
  const file = path.join(dir, `${sessionId.replace(/[^A-Za-z0-9._-]/g, "_")}.json`);
  const now = Date.now();
  try {
    const state = JSON.parse(fs.readFileSync(file, "utf8"));
    if (state && typeof state.loggedAt === "number" && now - state.loggedAt < DEDUP_WINDOW_MS) return true;
  } catch {}
  try {
    fs.mkdirSync(dir, { recursive: true });
    for (const name of fs.readdirSync(dir)) {
      const old = path.join(dir, name);
      if (now - fs.statSync(old).mtimeMs > STATE_MAX_AGE_MS) fs.rmSync(old, { force: true });
    }
    fs.writeFileSync(file, JSON.stringify({ session_id: sessionId, loggedAt: now }));
  } catch {
    // Sem a marca, o pior caso é um registro repetido.
  }
  return false;
}

function main() {
  if (isSubsession()) return;
  if (/^(false|0)$/i.test((process.env.CLAUDE_PLUGIN_OPTION_SESSION_LOG || "").trim())) return;

  const event = readEvent();
  if (event === null) return;
  const transcriptPath = typeof event.transcript_path === "string" ? event.transcript_path : "";
  if (!transcriptPath || !fs.existsSync(transcriptPath)) return;

  if (vaultStatus().state !== "ready") return;
  if (!dataDir()) return;
  if (countTurns(transcriptPath) < MIN_TURNS) return;

  const sessionId = typeof event.session_id === "string" && event.session_id ? event.session_id : "nosession";
  if (alreadyLogged(sessionId)) return;

  const runner = path.join(path.dirname(fileURLToPath(import.meta.url)), "log-runner.mjs");
  const args = [runner, transcriptPath, sessionId, projectRoot(event)];
  if (process.env.CEREBRO_LOG_SYNC) {
    // Só nos testes: espera o executor para poder conferir o resultado.
    spawnSync(process.execPath, args, { stdio: "ignore" });
    return;
  }
  const child = spawn(process.execPath, args, { detached: true, stdio: "ignore", windowsHide: true });
  child.on("error", () => {});
  child.unref();
}

try {
  main();
} catch {
  // falha aberta
}
process.exitCode = 0;
