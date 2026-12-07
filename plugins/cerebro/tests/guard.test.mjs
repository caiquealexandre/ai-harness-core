import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { PLUGIN_ROOT, makeVault, run, tmp } from "./helpers.mjs";

const V = makeVault();
const R = fs.realpathSync(V);
const SETUP = `sh "${PLUGIN_ROOT}/hooks/run.sh" setup "${V}"`;

const guard = (tool_name, tool_input, opts = {}) =>
  run("guard", { vault: V, ...opts, stdin: { tool_name, tool_input, cwd: opts.eventCwd ?? tmp() } });
const reason = (r) => r.json?.hookSpecificOutput?.permissionDecisionReason ?? "";
const denied = (r) => r.status === 0 && r.json?.hookSpecificOutput?.permissionDecision === "deny";
const allowed = (r) => r.status === 0 && r.out === "";

test("nega leitura de nota e diz o que usar no lugar", () => {
  const r = guard("Read", { file_path: `${V}/03-knowledge/x.md` });
  assert.ok(denied(r));
  assert.equal(r.json.hookSpecificOutput.hookEventName, "PreToolUse");
  for (const term of ["read_note_tool", "search_notes_tool", "add_daily_note_tool", "/mcp"]) assert.ok(reason(r).includes(term), term);
});

test("nega pelo caminho real", () => {
  assert.ok(denied(guard("Read", { file_path: `${R}/03-knowledge/x.md` })));
});

test("nega a raiz do vault e escrita em daily", () => {
  assert.ok(denied(guard("Grep", { pattern: "x", path: V })));
  assert.ok(denied(guard("Write", { file_path: `${V}/daily/2026-01-01.md`, content: "x" })));
  assert.ok(denied(guard("Edit", { file_path: `${V}/01-projects/a.md` })));
});

test("nega caminho relativo à pasta de trabalho", () => {
  assert.ok(denied(guard("Glob", { pattern: "03-knowledge/*.md" }, { eventCwd: V })));
});

test("nega Bash com o caminho absoluto, configurado ou real", () => {
  assert.ok(denied(guard("Bash", { command: `cat ${V}/01-projects/a.md` })));
  assert.ok(denied(guard("Bash", { command: `ls ${R}/03-knowledge` })));
});

test("nega Bash com til, $HOME e ${HOME}", () => {
  const home = tmp();
  const vault = makeVault({ home });
  for (const form of ["~/vault/x.md", "$HOME/vault/x.md", "${HOME}/vault/x.md"]) {
    const r = run("guard", { vault, env: { HOME: home }, stdin: { tool_name: "Bash", tool_input: { command: `cat ${form}` } } });
    assert.ok(denied(r), form);
  }
});

test("nega Bash com espaço escapado no caminho", () => {
  const home = tmp();
  const vault = makeVault({ home, name: "meu vault" });
  const escaped = vault.replace(/ /g, "\\ ");
  for (const command of [`cat ${escaped}/x.md`, `cat "${vault}/x.md"`, "cat ~/meu\\ vault/x.md"]) {
    const r = run("guard", { vault: "~/meu vault", env: { HOME: home }, stdin: { tool_name: "Bash", tool_input: { command } } });
    assert.ok(denied(r), command);
  }
});

test("nega git misturado com outro comando", () => {
  assert.ok(denied(guard("Bash", { command: `git status; cat ${V}/x.md` })));
  assert.ok(denied(guard("Bash", { command: `git log -- ${V} > /dev/null` })));
});

test("nega o setup seguido de outro comando", () => {
  assert.ok(denied(guard("Bash", { command: `${SETUP}; rm -rf ${V}` })));
  assert.ok(denied(guard("Bash", { command: `${SETUP} && cat ${V}/x.md` })));
  assert.ok(denied(guard("Bash", { command: `sh "${PLUGIN_ROOT}/hooks/run.sh" setup "$(cat ${V}/x.md)"` })));
});

test("libera fora do vault", () => {
  assert.ok(allowed(guard("Read", { file_path: `${tmp()}/arquivo.md` })));
  assert.ok(allowed(guard("Read", { file_path: `${V}-outro/x.md` })));
  assert.ok(allowed(guard("Bash", { command: "ls -la" })));
});

test("libera a configuração do Obsidian", () => {
  assert.ok(allowed(guard("Read", { file_path: `${V}/.obsidian/graph.json` })));
  assert.ok(allowed(guard("Bash", { command: `cat ${V}/.obsidian/graph.json` })));
});

test("libera leitura em daily", () => {
  assert.ok(allowed(guard("Read", { file_path: `${V}/daily/2026-01-01.md` })));
  assert.ok(allowed(guard("Grep", { pattern: "Session", path: `${V}/daily` })));
});

test("libera git seguro", () => {
  assert.ok(allowed(guard("Bash", { command: `git add ${V}/daily/x.md && git commit -m "vault"` })));
});

test("nega Bash que sai de .obsidian com .. ou usa pasta de nome parecido", () => {
  for (const command of [
    `cat ${V}/.obsidian/../03-knowledge/x.md`,
    `cat "${V}/.obsidian/a b/../../03-knowledge/x.md"`,
    `cat ${V}/.obsidian-antigo/x.md`,
  ]) {
    assert.ok(denied(guard("Bash", { command })), command);
  }
});

test("nega git que lê ou grava arquivo por opção", () => {
  for (const command of [
    `git diff --no-index /dev/null ${V}/03-knowledge/x.md`,
    `git diff --output=${V}/03-knowledge/x.md`,
    `git log --output ${V}/03-knowledge/x.md`,
  ]) {
    assert.ok(denied(guard("Bash", { command })), command);
  }
});

test("libera o comando de setup do plugin", () => {
  assert.ok(allowed(guard("Bash", { command: SETUP })));
});

test("falha aberta", () => {
  for (const stdin of ["null", "", "{", "[]", '"texto"']) {
    assert.ok(allowed(run("guard", { vault: V, stdin })), JSON.stringify(stdin));
  }
  const input = { tool_name: "Read", tool_input: { file_path: `${V}/03-knowledge/x.md` } };
  assert.ok(allowed(run("guard", { stdin: input })), "vault não configurado");
  assert.ok(allowed(run("guard", { vault: V, stdin: input, env: { CEREBRO_SUBSESSION: "1" } })), "subsessão");
  assert.ok(allowed(run("guard", { vault: V, stdin: { tool_name: "Read", tool_input: { file_path: 42 } } })), "campo de tipo errado");
});

test("libera comando em pasta vizinha com o mesmo prefixo, e segue negando o vault", () => {
  const home = tmp();
  const vault = makeVault({ home });
  const bash = (command) => run("guard", { vault, env: { HOME: home }, stdin: { tool_name: "Bash", tool_input: { command } } });
  for (const command of [
    `ls ${vault}-app/src`,
    `cd ${vault}-app && npm test`,
    `cat "${vault}.bak/a.md"`,
    "ls ~/vault-app/src",
    "ls $HOME/vault_antigo",
    "ls ~/vault2",
    "ls ~/vault\\ app",
  ]) {
    assert.ok(allowed(bash(command)), command);
  }
  for (const command of [`ls ${vault}`, `ls ${vault}/`, `cat "${vault}"`, "ls ~/vault", "ls ~/vault;pwd", "ls ~/vault && pwd", "(cd ~/vault)", "ls ~/vault/03-knowledge"]) {
    assert.ok(denied(bash(command)), command);
  }
});
