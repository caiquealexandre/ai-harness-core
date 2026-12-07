import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { PARA, PLUGIN_ROOT, tmp, write } from "./helpers.mjs";

const TEMPLATES = ["project", "area", "knowledge", "resource", "daily"];
const SKELETON = path.join(PLUGIN_ROOT, "vault");

function setup(arg, env = {}) {
  const args = arg === undefined ? [] : [arg];
  const r = spawnSync(process.execPath, [path.join(PLUGIN_ROOT, "scripts", "setup.mjs"), ...args], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, HOME: tmp(), ...env },
  });
  return { status: r.status, out: r.stdout + r.stderr };
}

function assertSkeleton(vault) {
  for (const dir of PARA) assert.ok(fs.statSync(path.join(vault, dir)).isDirectory(), dir);
  for (const name of TEMPLATES) {
    assert.equal(
      fs.readFileSync(path.join(vault, "templates", `${name}.md`), "utf8"),
      fs.readFileSync(path.join(SKELETON, "templates", `${name}.md`), "utf8"),
      name,
    );
  }
  assert.ok(fs.existsSync(path.join(vault, ".obsidian", "graph.json")));
}

test("cria o esqueleto em pasta vazia", () => {
  const vault = tmp();
  const r = setup(vault);
  assert.equal(r.status, 0, r.out);
  assertSkeleton(vault);
  assert.ok(r.out.includes("criado: templates/project.md"));
});

test("cria a pasta do vault se não existe", () => {
  const vault = path.join(tmp(), "a", "b", "vault");
  assert.equal(setup(vault).status, 0);
  assertSkeleton(vault);
});

test("não toca no que existe", () => {
  const vault = tmp();
  write(vault, "templates/project.md", "meu modelo\n");
  write(vault, ".obsidian/graph.json", '{"minha":"config"}');
  write(vault, "03-knowledge/nota.md", "minha nota\n");
  const r = setup(vault);
  assert.equal(r.status, 0, r.out);
  assert.equal(fs.readFileSync(path.join(vault, "templates/project.md"), "utf8"), "meu modelo\n");
  assert.equal(fs.readFileSync(path.join(vault, ".obsidian/graph.json"), "utf8"), '{"minha":"config"}');
  assert.equal(fs.readFileSync(path.join(vault, "03-knowledge/nota.md"), "utf8"), "minha nota\n");
  assert.ok(r.out.includes("já existia: templates/project.md"));
  assert.ok(r.out.includes("já existia: 03-knowledge"));
  assert.ok(r.out.includes("criado: templates/daily.md"));
});

test("rodar de novo não muda nada", () => {
  const vault = tmp();
  setup(vault);
  const r = setup(vault);
  assert.equal(r.status, 0);
  assert.ok(!r.out.includes("criado:"), r.out);
});

test("caminho com espaço e til", () => {
  const home = tmp();
  const r = setup("~/meu vault", { HOME: home });
  assert.equal(r.status, 0, r.out);
  assertSkeleton(path.join(home, "meu vault"));
});

test("sem caminho, manda configurar o plugin", () => {
  for (const arg of [undefined, "", "  ", "${user_config.vault_path}"]) {
    const r = setup(arg);
    assert.equal(r.status, 1, String(arg));
    assert.ok(r.out.includes("/plugin configure cerebro@ai-harness-core"), String(arg));
  }
});

test("arquivo no lugar da pasta do vault", () => {
  const file = write(tmp(), "vault", "x");
  const r = setup(file);
  assert.equal(r.status, 1);
  assert.ok(r.out.includes("não é uma pasta"), r.out);
  assert.equal(fs.readFileSync(file, "utf8"), "x");
});

test("diz se o uvx está no PATH", () => {
  const bin = tmp();
  fs.symlinkSync(process.execPath, path.join(bin, "node"));
  assert.ok(/uvx: não encontrado/.test(setup(tmp(), { PATH: bin }).out));
  write(bin, "uvx", "#!/bin/sh\n");
  assert.ok(/uvx: ok/.test(setup(tmp(), { PATH: bin }).out));
});

test("os modelos são os que o servidor MCP espera", () => {
  const mcp = JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, ".mcp.json"), "utf8"));
  const rules = JSON.parse(mcp.mcpServers.obsidian.env.OBSIDIAN_FOLDER_TEMPLATES);
  assert.deepEqual(rules.map((rule) => rule.folder), PARA.filter((dir) => dir !== "templates"));
  for (const rule of rules) assert.ok(fs.existsSync(path.join(SKELETON, rule.template)), rule.template);

  const headings = (name) =>
    [...fs.readFileSync(path.join(SKELETON, "templates", `${name}.md`), "utf8").matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  assert.deepEqual(headings("project"), ["Objective", "Status", "Decisions", "Architecture", "Next steps", "Related"]);
  assert.deepEqual(headings("knowledge"), ["Concept", "Application", "Insights", "Related"]);
  assert.deepEqual(headings("area"), [
    "Overview", "Objectives & OKRs", "Key Metrics (KPIs)", "Ongoing Initiatives", "Stakeholders",
    "Risks & Dependencies", "Decision History", "Related",
  ]);
  assert.deepEqual(headings("resource"), ["Type", "Source", "Summary", "Key Points", "Application", "Related"]);
  assert.deepEqual(headings("daily"), []);
  assert.ok(fs.readFileSync(path.join(SKELETON, "templates", "daily.md"), "utf8").includes("\ncompiled: false\n"));
});

test("a paleta tem os 15 grupos, tag antes de pasta", () => {
  const graph = JSON.parse(fs.readFileSync(path.join(SKELETON, ".obsidian", "graph.json"), "utf8"));
  assert.equal(graph.showTags, true);
  assert.equal(graph.colorGroups.length, 15);
  assert.deepEqual(graph.colorGroups[0], { query: "tag:#stack", color: { a: 1, rgb: 0x4dd0e1 } });
  assert.deepEqual(graph.colorGroups[14], { query: "path:04-resources", color: { a: 1, rgb: 0xffd54f } });
  const firstPath = graph.colorGroups.findIndex((group) => group.query.startsWith("path:"));
  assert.ok(graph.colorGroups.slice(firstPath).every((group) => group.query.startsWith("path:")));
});

test("a skill de setup manda rodar o comando que a guarda libera", () => {
  const skill = fs.readFileSync(path.join(PLUGIN_ROOT, "skills", "setup", "SKILL.md"), "utf8");
  assert.ok(skill.includes('sh "${CLAUDE_PLUGIN_ROOT}/hooks/run.sh" setup "${user_config.vault_path}"'));
  assert.ok(/^disable-model-invocation: true$/m.test(skill));
  assert.ok(/^description: ".+"$/m.test(skill));
});

test("a skill de setup diz o que fazer quando a opção está em branco", () => {
  const skill = fs.readFileSync(path.join(PLUGIN_ROOT, "skills", "setup", "SKILL.md"), "utf8");
  const guard = skill.indexOf("não rode o comando");
  assert.ok(guard > 0 && guard < skill.indexOf('sh "${CLAUDE_PLUGIN_ROOT}'), "o aviso vem antes do comando");
  // O texto do aviso não pode citar a variável: ela seria trocada pelo caminho.
  assert.equal(skill.split("${user_config.vault_path}").length - 1, 1);
});
