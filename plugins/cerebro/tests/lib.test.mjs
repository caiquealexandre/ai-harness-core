import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  ENTRY_SUBSECTIONS,
  PARA_DIRS,
  frontmatter,
  groupBy,
  domainsOf,
  localDate,
  projectSlug,
  readNotes,
  section,
  tagsOf,
} from "../hooks/lib.mjs";
import { PARA, PLUGIN_ROOT, makeVault, tmp, write } from "./helpers.mjs";

// vaultStatus lê o ambiente e a pasta do usuário, então roda em processo próprio.
function status(env) {
  const code = `import("${PLUGIN_ROOT}/hooks/lib.mjs").then((m) => console.log(JSON.stringify(m.vaultStatus())))`;
  const r = spawnSync(process.execPath, ["-e", code], { encoding: "utf8", env: { PATH: process.env.PATH, ...env } });
  return JSON.parse(r.stdout);
}

test("as pastas PARA e as subseções da entrada de daily são as do design", () => {
  assert.deepEqual(PARA_DIRS, PARA);
  assert.deepEqual(ENTRY_SUBSECTIONS, [
    "Context", "What I did", "Decisions", "Problems", "Consequences", "Preferences", "Stack", "Ideas", "Takeaway",
  ]);
});

test("frontmatter com CRLF", () => {
  const raw = "---\r\nname: a\r\ndescription: b c\r\ntags:\r\n  - stack/node\r\n  - decisao\r\n---\r\n\r\n## Next steps\r\n\r\n- um\r\n";
  assert.equal(frontmatter(raw).description, "b c");
  assert.deepEqual(tagsOf(raw, frontmatter(raw)), ["stack/node", "decisao"]);
  assert.equal(section(raw, "Next steps"), "- um");
});

test("frontmatter: tags em linha, valor entre aspas e descrição continuada", () => {
  const raw = '---\nname: "a"\ndescription: primeira\n  segunda\ntags: [stack/node, decisao]\n---\n\ncorpo\n';
  const fm = frontmatter(raw);
  assert.equal(fm.name, "a");
  assert.equal(fm.description, "primeira segunda");
  assert.deepEqual(tagsOf(raw, fm), ["stack/node", "decisao"]);
});

test("nota sem frontmatter não tem campos nem tags, mesmo com lista e régua no corpo", () => {
  const raw = "# título\n\n- item\n\n---\n\ntexto\n";
  assert.deepEqual(frontmatter(raw), {});
  assert.deepEqual(tagsOf(raw, frontmatter(raw)), []);
});

test("section devolve só o corpo da seção pedida", () => {
  const raw = "---\nname: a\n---\n\n## Status\n\nok\n\n## Next steps\n\n- um\n- dois\n\n## Related\n\n[[x]]\n";
  assert.equal(section(raw, "Next steps"), "- um\n- dois");
  assert.equal(section(raw, "Inexistente"), "");
});

test("slug em kebab-case", () => {
  assert.equal(projectSlug("/x/Meu Projeto"), "meu-projeto");
  assert.equal(projectSlug("/x/api_v2.Core"), "api-v2-core");
  assert.equal(projectSlug("/x/ai-harness-core"), "ai-harness-core");
  assert.equal(projectSlug(""), "projeto");
});

test("localDate usa o fuso local", () => {
  assert.equal(localDate(new Date(2026, 0, 5, 23, 30)), "2026-01-05");
});

test("vaultStatus: sem a opção, pasta inexistente, incompleto e pronto", () => {
  assert.equal(status({}).state, "unset");
  assert.equal(status({ CLAUDE_PLUGIN_OPTION_VAULT_PATH: "  " }).state, "unset");

  const missing = path.join(tmp(), "nao-existe");
  assert.deepEqual(status({ CLAUDE_PLUGIN_OPTION_VAULT_PATH: missing }), { state: "missing", path: missing, real: missing, missing: [] });

  const incomplete = makeVault({ skip: ["templates"] });
  const s = status({ CLAUDE_PLUGIN_OPTION_VAULT_PATH: incomplete });
  assert.equal(s.state, "incomplete");
  assert.deepEqual(s.missing, ["templates"]);

  const ready = makeVault();
  const r = status({ CLAUDE_PLUGIN_OPTION_VAULT_PATH: ready });
  assert.equal(r.state, "ready");
  assert.equal(r.path, ready);
  assert.equal(r.real, fs.realpathSync(ready));
});

test("vaultStatus: caminho com espaço e til", () => {
  const home = tmp();
  const vault = makeVault({ home, name: "meu vault" });
  const s = status({ HOME: home, CLAUDE_PLUGIN_OPTION_VAULT_PATH: "~/meu vault" });
  assert.equal(s.state, "ready");
  assert.equal(s.path, vault);
});

test("vaultStatus: arquivo no lugar da pasta conta como inexistente", () => {
  const file = write(tmp(), "vault", "não é pasta");
  assert.equal(status({ CLAUDE_PLUGIN_OPTION_VAULT_PATH: file }).state, "missing");
});

test("readNotes ignora o que não consegue ler e ordena por nome", () => {
  const vault = makeVault({
    knowledge: {
      "b-nota": { tags: ["stack/node"], description: "segunda" },
      "a-nota": { tags: ["decisao"], description: "primeira" },
    },
    files: { "03-knowledge/sem-frontmatter.md": "só texto\n", "03-knowledge/nao-e-nota.txt": "x" },
  });
  fs.mkdirSync(path.join(vault, "03-knowledge", "pasta.md"));
  const notes = readNotes(path.join(vault, "03-knowledge"));
  assert.deepEqual(notes.map((n) => n.name), ["a-nota", "b-nota", "sem-frontmatter"]);
  assert.deepEqual(notes[1], { name: "b-nota", desc: "segunda", tags: ["stack/node"] });
  assert.deepEqual(readNotes(path.join(vault, "nao-existe")), []);
});

test("groupBy põe transversal primeiro e depois o grupo maior", () => {
  const notes = [
    { name: "a", tags: ["stack/react"] },
    { name: "b", tags: ["stack/node"] },
    { name: "c", tags: ["stack/node"] },
    { name: "d", tags: ["decisao"] },
  ];
  assert.deepEqual(groupBy(notes, domainsOf).map(([key, ns]) => [key, ns.length]), [["transversal", 1], ["node", 2], ["react", 1]]);
});
