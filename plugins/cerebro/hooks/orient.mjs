/**
 * UserPromptSubmit: lembrete curto, em todo prompt, de consultar o vault antes de
 * responder algo que dependa de contexto anterior. As regras completas ficam na skill
 * cerebro:protocolo e no índice injetado no início da sessão.
 *
 * Só injeta contexto: nunca decide permissão e nunca trava o prompt.
 */
import { emit, isSubsession, readEvent, vaultStatus } from "./lib.mjs";

const REMINDER = [
  "Cérebro (vault Obsidian, memória entre projetos): antes de projetar, implementar ou responder",
  "algo que dependa de decisão, preferência, tentativa ou armadilha anterior, de qualquer",
  "projeto, busque com `search_notes_tool` do servidor `obsidian` do plugin cerebro. Acesso ao",
  "vault só pelas ferramentas desse servidor.",
].join("\n");

try {
  if (!isSubsession() && readEvent() !== null && vaultStatus().state === "ready") {
    emit({ hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: REMINDER } });
  }
} catch {
  // falha aberta
}
process.exitCode = 0;
