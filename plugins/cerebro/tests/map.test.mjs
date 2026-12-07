import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { drawMap } from "../hooks/map.mjs";
import { PARA, makeVault, write } from "./helpers.mjs";

const CANVAS = "cerebro-mapa-sinaptico.canvas";
const EG_DATA = ".obsidian/plugins/extended-graph/data.json";
const canvasOf = (vault) => JSON.parse(fs.readFileSync(path.join(vault, CANVAS), "utf8"));
const cells = (canvas) => canvas.nodes.filter((node) => node.type === "file");
const countNotes = (vault) =>
  PARA.reduce((total, dir) => total + fs.readdirSync(path.join(vault, dir)).filter((file) => file.endsWith(".md")).length, 0);

const spec = () => ({
  knowledge: {
    "decidimos-x": { tags: ["decisao", "stack/node"], body: "ver [[armadilha-z]] e [[nao-existe]] e [[decidimos-x]]" },
    "armadilha-z": { tags: ["armadilha"], body: "volta para [[decidimos-x|a decisão]]" },
    "padrao-w": { tags: ["padrao"] },
    "prefere-k": { tags: ["preferencia"] },
    "sobre-node": { tags: ["stack/node"], body: "[[meu-projeto#Status]]" },
  },
  projects: { "meu-projeto": { tags: ["projeto/meu-projeto"], description: "x" } },
  dailies: { "2026-01-02": { body: "## Session\n\n[[meu-projeto]]\n" } },
  files: {
    "04-resources/indice.md": "---\nname: indice\ngenerated: true\n---\n",
    "02-areas/uma-area.md": "---\nname: uma-area\n---\n",
    "templates/project.md": "---\nname:\n---\n",
  },
});

test("determinístico: o mesmo vault gera o mesmo arquivo, e só grava quando muda", () => {
  const a = makeVault(spec());
  const b = makeVault(spec());
  assert.deepEqual(drawMap(a), { changed: true });
  drawMap(b);
  assert.equal(fs.readFileSync(path.join(a, CANVAS), "utf8"), fs.readFileSync(path.join(b, CANVAS), "utf8"));
  const mtime = fs.statSync(path.join(a, CANVAS)).mtimeMs;
  assert.deepEqual(drawMap(a), { changed: false });
  assert.equal(fs.statSync(path.join(a, CANVAS)).mtimeMs, mtime);

  write(a, "03-knowledge/nova.md", "---\nname: nova\ntags: [decisao]\n---\n");
  assert.deepEqual(drawMap(a), { changed: true });
});

test("uma célula por nota, e nenhuma célula sem nota", () => {
  const vault = makeVault(spec());
  drawMap(vault);
  const files = cells(canvasOf(vault)).map((node) => node.file);
  assert.equal(files.length, countNotes(vault));
  assert.equal(new Set(files).size, files.length);
  for (const file of files) assert.ok(fs.existsSync(path.join(vault, file)), file);
});

test("arestas só de wikilinks reais, uma por par de notas", () => {
  const vault = makeVault(spec());
  drawMap(vault);
  const canvas = canvasOf(vault);
  const fileOf = Object.fromEntries(cells(canvas).map((node) => [node.id, node.file]));
  const pairs = canvas.edges.map((edge) => [fileOf[edge.fromNode], fileOf[edge.toNode]].sort().join(" <-> ")).sort();
  assert.deepEqual(pairs, [
    "01-projects/meu-projeto.md <-> 03-knowledge/sobre-node.md",
    "01-projects/meu-projeto.md <-> daily/2026-01-02.md",
    "03-knowledge/armadilha-z.md <-> 03-knowledge/decidimos-x.md",
  ]);
});

test("cada nota cai na região do seu conteúdo", () => {
  const vault = makeVault(spec());
  drawMap(vault);
  const color = Object.fromEntries(cells(canvasOf(vault)).map((node) => [node.file, node.color]));
  assert.equal(color["03-knowledge/decidimos-x.md"], "#2979ff", "lobo frontal");
  assert.equal(color["03-knowledge/prefere-k.md"], "#2979ff", "lobo frontal");
  assert.equal(color["03-knowledge/padrao-w.md"], "#00c853", "lobo parietal");
  assert.equal(color["03-knowledge/sobre-node.md"], "#4dd0e1", "lobo occipital");
  assert.equal(color["03-knowledge/armadilha-z.md"], "#ff5252", "cerebelo");
  assert.equal(color["01-projects/meu-projeto.md"], "#00b8d4", "lobo temporal");
  assert.equal(color["04-resources/indice.md"], "#ffd54f", "corpo caloso");
  assert.equal(color["02-areas/uma-area.md"], "#ffd54f", "corpo caloso");
  assert.equal(color["daily/2026-01-02.md"], "#9e9e9e", "hipocampo");
  assert.equal(color["templates/project.md"], "#aa00ff", "tronco cerebral");
});

test("legenda: conta as notas e diz quem gerou", () => {
  const vault = makeVault(spec());
  drawMap(vault);
  const text = Object.fromEntries(canvasOf(vault).nodes.filter((node) => node.type === "text").map((node) => [node.id, node.text]));
  assert.ok(text.titulo.includes("10 notas · 3 sinapses"));
  assert.ok(text.titulo.includes("plugin `cerebro`") && !text.titulo.includes(".mjs"));
  assert.ok(text["leg-frontal"].endsWith("— 2"));
  assert.ok(text["leg-cerebelo"].endsWith("— 1"));
});

test("região cheia: todas as notas ganham célula e nenhuma célula encosta em outra", () => {
  const knowledge = {};
  for (let i = 0; i < 300; i++) knowledge[`armadilha-${String(i).padStart(3, "0")}`] = { tags: ["armadilha"] };
  const vault = makeVault({ knowledge });
  drawMap(vault);
  const all = cells(canvasOf(vault));
  assert.equal(all.length, 300);
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const apart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
      assert.ok(apart, `${a.file} sobre ${b.file}`);
    }
  }
});

test("vault vazio: não lança erro e não cria o arquivo", () => {
  const vault = makeVault();
  assert.deepEqual(drawMap(vault), { changed: false });
  assert.ok(!fs.existsSync(path.join(vault, CANVAS)));
});

test("sem o Extended Graph, nada é criado em .obsidian", () => {
  const vault = makeVault(spec());
  drawMap(vault);
  assert.ok(!fs.existsSync(path.join(vault, ".obsidian")));

  const dirOnly = makeVault(spec());
  fs.mkdirSync(path.join(dirOnly, ".obsidian/plugins/extended-graph"), { recursive: true });
  drawMap(dirOnly);
  assert.deepEqual(fs.readdirSync(path.join(dirOnly, ".obsidian/plugins/extended-graph")), []);
});

test("com o Extended Graph: cria o estado Cérebro, com um pin por nota, e o torna o inicial", () => {
  const vault = makeVault(spec());
  write(vault, EG_DATA, "{}");
  drawMap(vault);
  const data = JSON.parse(fs.readFileSync(path.join(vault, EG_DATA), "utf8"));
  const state = data.states.find((s) => s.id === "cerebro");
  assert.equal(state.name, "Cérebro");
  assert.equal(Object.keys(state.pinNodes).length, countNotes(vault));
  for (const [file, pin] of Object.entries(state.pinNodes)) {
    assert.ok(fs.existsSync(path.join(vault, file)), file);
    assert.ok(Number.isInteger(pin.x) && Number.isInteger(pin.y), file);
  }
  assert.equal(data.startingStateID, "cerebro");
  assert.equal(data.enableFeatures.graph["auto-enabled"], true);
  assert.ok(!("search" in state.engineOptions), "o plugin não impõe filtro de busca");

  const before = fs.readFileSync(path.join(vault, EG_DATA), "utf8");
  drawMap(vault);
  assert.equal(fs.readFileSync(path.join(vault, EG_DATA), "utf8"), before, "sem mudança de posição, não regrava");
});

test("com o Extended Graph: atualiza os pins sem desfazer a escolha da pessoa", () => {
  const vault = makeVault(spec());
  const own = {
    states: [
      { id: "cerebro", name: "Cérebro", pinNodes: {}, engineOptions: { search: "-path:privado" } },
      { id: "outro", name: "Outro" },
    ],
    startingStateID: "outro",
    enableFeatures: { graph: { "auto-enabled": false } },
    outraChave: 1,
  };
  write(vault, EG_DATA, JSON.stringify(own));
  drawMap(vault);
  const data = JSON.parse(fs.readFileSync(path.join(vault, EG_DATA), "utf8"));
  const state = data.states.find((s) => s.id === "cerebro");
  assert.equal(Object.keys(state.pinNodes).length, countNotes(vault));
  assert.equal(state.engineOptions.search, "-path:privado");
  assert.equal(data.startingStateID, "outro");
  assert.equal(data.enableFeatures.graph["auto-enabled"], false);
  assert.equal(data.outraChave, 1);
  assert.ok(data.states.some((s) => s.id === "outro"));
});

test("arquivo de dados do Extended Graph inválido não impede o canvas", () => {
  const vault = makeVault(spec());
  write(vault, EG_DATA, "{ isto não é json");
  assert.deepEqual(drawMap(vault), { changed: true });
  assert.equal(fs.readFileSync(path.join(vault, EG_DATA), "utf8"), "{ isto não é json");
});
