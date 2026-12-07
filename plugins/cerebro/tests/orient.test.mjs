import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { context, makeVault, run, tmp } from "./helpers.mjs";

const prompt = { hook_event_name: "UserPromptSubmit", prompt: "oi" };

test("lembra de buscar no vault, em poucas palavras", () => {
  const r = run("orient", { vault: makeVault(), stdin: prompt });
  assert.equal(r.status, 0);
  assert.equal(r.json.hookSpecificOutput.hookEventName, "UserPromptSubmit");
  assert.ok(context(r).includes("search_notes_tool"));
  assert.ok(context(r).includes("servidor `obsidian`"));
  assert.ok(context(r).length < 400, `tem ${context(r).length} caracteres`);
});

test("silencia sem vault utilizável e na subsessão do registrador", () => {
  const silent = (r) => r.status === 0 && r.out === "";
  assert.ok(silent(run("orient", { stdin: prompt })), "sem a opção");
  assert.ok(silent(run("orient", { vault: path.join(tmp(), "nao-existe"), stdin: prompt })), "pasta inexistente");
  assert.ok(silent(run("orient", { vault: makeVault({ skip: ["daily"] }), stdin: prompt })), "vault incompleto");
  assert.ok(silent(run("orient", { vault: makeVault(), stdin: prompt, env: { CEREBRO_SUBSESSION: "1" } })), "subsessão");
  assert.ok(silent(run("orient", { vault: makeVault(), stdin: "null" })), "entrada inválida");
});
