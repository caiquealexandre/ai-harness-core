import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { frontmatter } from "../hooks/lib.mjs";
import { PLUGIN_ROOT, binDir, context, day, makeVault, run, tmp, warning, write } from "./helpers.mjs";

const BIN = binDir();
const start = (opts = {}) => run("start", { ...opts, env: { PATH: BIN, ...opts.env } });
const read = (vault, rel) => fs.readFileSync(path.join(vault, rel), "utf8");

const RESOURCES = ["indice", "moc-decisoes", "moc-armadilhas", "moc-padroes", "moc-stack"].map((n) => `04-resources/${n}.md`);
const AREAS = ["preferencias-de-trabalho", "padroes-de-engenharia", "decisoes-de-arquitetura"].map((n) => `02-areas/${n}.md`);
const EIGHT = [...RESOURCES, ...AREAS];

const spec = () => ({
  knowledge: {
    "decidimos-x": { tags: ["decisao", "stack/node", "projeto/meu-projeto"], description: "porque y" },
    "armadilha-z": { tags: ["armadilha", "stack/node"], description: "cuidado com z" },
    "padrao-w": { tags: ["padrao"], description: "sempre assim" },
    "prefere-k": { tags: ["preferencia"] },
  },
});

test("gera as oito notas, todas marcadas como geradas", () => {
  const vault = makeVault(spec());
  const r = start({ vault });
  for (const rel of EIGHT) {
    const fm = frontmatter(read(vault, rel));
    assert.equal(fm.generated, "true", rel);
    assert.equal(fm.type, rel.startsWith("02-areas") ? "area" : "resource", rel);
  }
  assert.ok(context(r).includes("## Cérebro\n\níndice regenerado, 4 MOC(s) regenerado(s), 3 nota(s) de área regenerada(s)"));

  const index = read(vault, "04-resources/indice.md");
  assert.ok(index.includes("**4 notas.**"));
  assert.ok(index.includes("## node (2)"));
  assert.ok(index.includes("- [[decidimos-x]] — porque y"));
  assert.ok(index.includes("- [[prefere-k]]\n"));
  assert.ok(index.includes("- **meu-projeto** (1): [[decidimos-x]]"));
  assert.ok(index.includes("plugin `cerebro`") && !index.includes(".mjs"));

  assert.ok(read(vault, "04-resources/moc-decisoes.md").includes("- [[decidimos-x]] — porque y"));
  assert.ok(read(vault, "04-resources/moc-armadilhas.md").includes("[[armadilha-z]]"));
  assert.ok(read(vault, "04-resources/moc-stack.md").includes("[[moc-decisoes]]"));
  assert.ok(read(vault, "02-areas/preferencias-de-trabalho.md").includes("- [[prefere-k]] — (sem description)"));
  const decisions = read(vault, "02-areas/decisoes-de-arquitetura.md");
  assert.ok(decisions.includes("## meu-projeto") && decisions.includes("[[padroes-de-engenharia]]"));
});

test("idempotente: a segunda execução não grava nada", () => {
  const vault = makeVault(spec());
  start({ vault });
  const snapshot = () => EIGHT.map((rel) => [read(vault, rel), fs.statSync(path.join(vault, rel)).mtimeMs]);
  const before = snapshot();
  const r = start({ vault });
  assert.deepEqual(snapshot(), before);
  assert.ok(!context(r).includes("regenerad"), context(r).slice(-200));
});

test("virar o dia, sozinho, não regrava", () => {
  const vault = makeVault(spec());
  start({ vault });
  const target = path.join(vault, "04-resources/indice.md");
  const aged = fs.readFileSync(target, "utf8").replace(/^date: .*$/m, "date: 2020-01-01").replace(/Atualizado em .*\.$/m, "Atualizado em 2020-01-01.");
  assert.ok(aged.includes("date: 2020-01-01") && aged.includes("Atualizado em 2020-01-01."));
  fs.writeFileSync(target, aged);
  start({ vault });
  assert.equal(fs.readFileSync(target, "utf8"), aged);
});

test("mudou uma nota de origem: regrava", () => {
  const vault = makeVault(spec());
  start({ vault });
  write(vault, "03-knowledge/nova-decisao.md", "---\nname: nova-decisao\ndescription: nova\ntags: [decisao]\n---\n");
  const r = start({ vault });
  assert.ok(read(vault, "04-resources/moc-decisoes.md").includes("[[nova-decisao]] — nova"));
  assert.ok(context(r).includes("índice regenerado"));
});

test("nota sem a marca fica intacta, com aviso", () => {
  const vault = makeVault(spec());
  const mine = "# meu índice\n\nescrito à mão\n";
  const area = "---\nname: padroes-de-engenharia\ndescription: minha\ntype: area\ntags: [area]\n---\n\nminha área\n";
  write(vault, "04-resources/indice.md", mine);
  write(vault, "02-areas/padroes-de-engenharia.md", area);
  const r = start({ vault });
  assert.equal(read(vault, "04-resources/indice.md"), mine);
  assert.equal(read(vault, "02-areas/padroes-de-engenharia.md"), area);
  assert.ok(warning(r).includes("04-resources/indice.md"));
  assert.ok(warning(r).includes("02-areas/padroes-de-engenharia.md"));
  assert.equal(frontmatter(read(vault, "04-resources/moc-decisoes.md")).generated, "true");
});

test("sem notas, ou sem nota do tema, não cria arquivo", () => {
  const empty = makeVault();
  start({ vault: empty });
  assert.deepEqual(fs.readdirSync(path.join(empty, "04-resources")), []);
  assert.deepEqual(fs.readdirSync(path.join(empty, "02-areas")), []);

  const one = makeVault({ knowledge: { "decidimos-x": { tags: ["decisao"] } } });
  start({ vault: one });
  assert.deepEqual(fs.readdirSync(path.join(one, "04-resources")).sort(), ["indice.md", "moc-decisoes.md"]);
  assert.deepEqual(fs.readdirSync(path.join(one, "02-areas")), ["decisoes-de-arquitetura.md"]);
});

test("reparo de daily: wikilink na linha Projeto das dailies recentes", () => {
  const recent =
    "## Session — 10:00 — [meu-projeto] x\n\nProjeto: meu-projeto #projeto/meu-projeto\n\n" +
    "## Session — 11:00 — [outro] y\n\nProjeto: [[outro]] #projeto/outro\n";
  const vault = makeVault({
    projects: { "meu-projeto": { description: "x" } },
    dailies: { [day(-1)]: { body: recent }, [day(-30)]: { body: "## Session — 09:00\n\nProjeto: antigo #projeto/antigo\n" } },
  });
  const r = start({ vault });
  const fixed = read(vault, `daily/${day(-1)}.md`);
  assert.ok(fixed.includes("Projeto: [[meu-projeto]] #projeto/meu-projeto"));
  assert.ok(fixed.includes("Projeto: [[outro]] #projeto/outro"));
  assert.ok(read(vault, `daily/${day(-30)}.md`).includes("Projeto: antigo #projeto/antigo"));
  assert.ok(context(r).includes("1 daily(s) com wikilink reparado"));
});

test("cores do grafo: restaura quando os grupos estão vazios e mantém o resto", () => {
  const vault = makeVault(spec());
  write(vault, ".obsidian/graph.json", JSON.stringify({ colorGroups: [], scale: 2 }));
  const r = start({ vault });
  const graph = JSON.parse(read(vault, ".obsidian/graph.json"));
  assert.equal(graph.colorGroups.length, 15);
  assert.deepEqual(graph.colorGroups[0], { query: "tag:#stack", color: { a: 1, rgb: 0x4dd0e1 } });
  assert.equal(graph.showTags, true);
  assert.equal(graph.scale, 2);
  assert.ok(context(r).includes("cores do grafo restauradas"));
});

test("cores do grafo: não mexe nas da pessoa nem cria o arquivo", () => {
  const withGroups = makeVault(spec());
  const own = JSON.stringify({ colorGroups: [{ query: "tag:#meu", color: { a: 1, rgb: 1 } }] });
  write(withGroups, ".obsidian/graph.json", own);
  start({ vault: withGroups });
  assert.equal(read(withGroups, ".obsidian/graph.json"), own);

  const without = makeVault(spec());
  start({ vault: without });
  assert.ok(!fs.existsSync(path.join(without, ".obsidian", "graph.json")));
});

test("nada pessoal nas descrições geradas", () => {
  const vault = makeVault(spec());
  start({ vault });
  assert.ok(frontmatter(read(vault, "02-areas/preferencias-de-trabalho.md")).description.startsWith("Como o trabalho deve ser feito"));
});

/* ---------- achados da revisão ---------- */

test("reparo de daily: só liga a projeto que tem nota, e não atravessa a linha", () => {
  const body =
    "## Session — 10:00 — [meu-projeto] x\n\nProjeto: meu-projeto #projeto/meu-projeto\n\n" +
    "## Session — 11:00 — [sem-nota] y\n\nProjeto: sem-nota #projeto/sem-nota\n\n" +
    "## Session — 12:00 — z\n\nProjeto:\nlinha-seguinte texto\n";
  const vault = makeVault({ projects: { "meu-projeto": { description: "x" } }, dailies: { [day(-1)]: { body } } });
  start({ vault });
  const fixed = read(vault, `daily/${day(-1)}.md`);
  assert.ok(fixed.includes("Projeto: [[meu-projeto]] #projeto/meu-projeto"));
  assert.ok(fixed.includes("Projeto: sem-nota #projeto/sem-nota"), "sem nota do projeto, o link sairia quebrado");
  assert.ok(fixed.includes("Projeto:\nlinha-seguinte texto"), "a linha seguinte não é o projeto");
});

test("arquivo vazio com nome de nota gerada conta como ausente", () => {
  const vault = makeVault(spec());
  write(vault, "04-resources/indice.md", "");
  const r = start({ vault });
  assert.equal(frontmatter(read(vault, "04-resources/indice.md")).generated, "true");
  assert.ok(!warning(r).includes("indice.md"));
});

test("sessões iniciando ao mesmo tempo não acusam nota alheia", async () => {
  const startAsync = (vault) =>
    new Promise((resolve) => {
      const child = spawn(process.execPath, [`${PLUGIN_ROOT}/hooks/start.mjs`], {
        cwd: tmp(),
        env: { PATH: BIN, HOME: tmp(), CLAUDE_PLUGIN_ROOT: PLUGIN_ROOT, CLAUDE_PLUGIN_DATA: tmp(), CLAUDE_PLUGIN_OPTION_VAULT_PATH: vault },
      });
      let out = "";
      child.stdout.on("data", (chunk) => (out += chunk));
      child.on("close", () => resolve(out));
      child.stdin.end("{}");
    });
  const knowledge = {};
  for (let i = 0; i < 400; i++) knowledge[`decisao-${i}`] = { tags: ["decisao", `stack/d${i % 20}`, "padrao", "preferencia", "armadilha"], description: "d".repeat(200) };
  // Um vault só, com as notas geradas já no lugar: a cada rodada uma nota nova obriga
  // todos os processos a regravar os mesmos arquivos ao mesmo tempo.
  const vault = makeVault({ knowledge });
  start({ vault });
  for (let round = 0; round < 10; round++) {
    write(vault, `03-knowledge/nova-${round}.md`, `---\nname: nova-${round}\ndescription: nova\ntags: [decisao, padrao, preferencia, armadilha, stack/d1]\n---\n`);
    const outputs = await Promise.all(Array.from({ length: 8 }, () => startAsync(vault)));
    for (const out of outputs) assert.ok(!out.includes("não foi gerada pelo plugin"), `rodada ${round}`);
    for (const rel of EIGHT) assert.equal(frontmatter(read(vault, rel)).generated, "true", rel);
    assert.deepEqual(fs.readdirSync(`${vault}/04-resources`).filter((f) => f.includes(".tmp-")), []);
  }
});
