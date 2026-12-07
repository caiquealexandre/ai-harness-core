// A skill de protocolo descreve em texto o que os hooks fazem em código. Estes testes
// seguram os dois juntos: se um formato muda no código, o texto tem de mudar também.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ENTRY_SUBSECTIONS, PARA_DIRS } from "../hooks/lib.mjs";
import { PLUGIN_ROOT } from "./helpers.mjs";

const dir = path.join(PLUGIN_ROOT, "skills", "protocolo");
const read = (rel) => fs.readFileSync(path.join(dir, rel), "utf8");
const skill = () => read("SKILL.md");
const compile = () => read("references/compile.md");

test("cita a entrada automática como o registrador escreve", () => {
  const text = skill();
  assert.ok(text.includes("## Session — HH:MM — [projeto] assunto"));
  assert.ok(text.includes("Projeto: <slug> #projeto/<slug>"));
  let last = -1;
  for (const title of ENTRY_SUBSECTIONS) {
    const at = text.indexOf(`### ${title}\n`);
    assert.ok(at > last, `${title} ausente ou fora de ordem`);
    last = at;
  }
});

test("cita as pastas do vault, as notas geradas e a referência de compile", () => {
  const text = skill();
  for (const folder of PARA_DIRS) assert.ok(text.includes(`\`${folder}/\``), folder);
  for (const generated of ["indice", "moc-decisoes", "moc-armadilhas", "moc-padroes", "moc-stack", "preferencias-de-trabalho", "padroes-de-engenharia", "decisoes-de-arquitetura"]) {
    assert.ok(text.includes(`\`${generated}\``), generated);
  }
  assert.ok(text.includes("references/compile.md"));
  assert.ok(compile().includes("compiled: true"));
  assert.ok(compile().includes("03-knowledge/"));
});

test("cita as tags que os índices e o mapa usam", () => {
  const text = skill();
  for (const tag of ["projeto/<slug>", "stack/<slug>", "decisao", "armadilha", "padrao", "preferencia"]) {
    assert.ok(text.includes(`#${tag}`), tag);
  }
});

test("frontmatter: acionável pelo modelo, com descrição curta entre aspas", () => {
  const text = skill();
  assert.ok(/^---\nname: protocolo\n/.test(text));
  const description = text.match(/^description: "(.+)"$/m);
  assert.ok(description, "description entre aspas");
  assert.ok(description[1].length <= 300, `descrição com ${description[1].length} caracteres`);
  assert.ok(!text.includes("disable-model-invocation"));
});

test("nada do setup de quem escreveu", () => {
  for (const text of [skill(), compile()]) {
    assert.ok(!text.includes("mcp__"), "ferramentas pelo nome curto");
    assert.ok(!/~\/\.claude|\.claude\//.test(text), "sem caminho de configuração pessoal");
    assert.ok(!/cerebro-start|vault-guard|\.mjs/.test(text), "sem nome de arquivo de hook");
    assert.ok(!text.includes("aia-harness"));
  }
});
