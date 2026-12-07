import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { context, day, makeVault, run, tmp, warning, write } from "./helpers.mjs";

// PATH controlado: o node de verdade e um uvx de mentira, para o aviso de uvx não depender da máquina.
const BIN = tmp();
fs.symlinkSync(process.execPath, path.join(BIN, "node"));
write(BIN, "uvx", "#!/bin/sh\n");
const start = (opts = {}) => run("start", { ...opts, env: { PATH: BIN, ...opts.env } });

function projectDir(name = "Meu Projeto", { git = false } = {}) {
  const dir = path.join(tmp(), name);
  fs.mkdirSync(dir);
  if (git) fs.mkdirSync(path.join(dir, ".git"));
  return dir;
}

const SESSION = "## Session — 10:00 — [x] assunto\n\nProjeto: x #projeto/x\n";

test("sem vault_path: avisa como configurar e não injeta nada", () => {
  const r = start();
  assert.equal(r.status, 0);
  assert.equal(context(r), "");
  assert.ok(warning(r).startsWith("cerebro: "));
  assert.ok(warning(r).includes("/plugin configure cerebro@ai-harness-core"));
});

test("pasta inexistente: avisa com o caminho e aponta o setup", () => {
  const vault = path.join(tmp(), "nao-existe");
  const r = start({ vault });
  assert.equal(r.status, 0);
  assert.equal(context(r), "");
  assert.ok(warning(r).includes(vault));
  assert.ok(warning(r).includes("/cerebro:setup"));
});

test("pasta do esqueleto faltando: avisa, não injeta e não grava", () => {
  const vault = makeVault({ skip: ["templates"], knowledge: { "uma-nota": { tags: ["decisao"] } } });
  const before = fs.readdirSync(vault).sort();
  const r = start({ vault });
  assert.equal(context(r), "");
  assert.ok(warning(r).includes("templates"));
  assert.ok(warning(r).includes("/cerebro:setup"));
  assert.deepEqual(fs.readdirSync(vault).sort(), before);
  assert.deepEqual(fs.readdirSync(path.join(vault, "04-resources")), []);
});

test("vault pronto e vazio: nenhuma saída", () => {
  const r = start({ vault: makeVault() });
  assert.equal(r.status, 0);
  assert.equal(r.out, "");
});

test("orientação do projeto, com os tetos de 400 e 1.200 caracteres", () => {
  const vault = makeVault({
    projects: { "meu-projeto": { tags: ["projeto/meu-projeto"], description: "d".repeat(600), nextSteps: "- passo\n".repeat(250) } },
  });
  const r = start({ vault, cwd: projectDir() });
  const c = context(r);
  assert.equal(r.json.hookSpecificOutput.hookEventName, "SessionStart");
  assert.ok(c.includes("## Cérebro — orientação de meu-projeto"));
  assert.ok(c.includes("d".repeat(400)) && !c.includes("d".repeat(401)));
  assert.equal(c.split("- passo").length - 1, 150);
  assert.ok(c.includes("(nota completa em 01-projects/meu-projeto.md)"));
  assert.ok(c.includes("`read_note_tool`"));
});

test("projeto sem nota: pede a criação só em raiz de repositório git", () => {
  const vault = makeVault({ knowledge: { "uma-nota": { tags: ["decisao"] } } });
  const withGit = context(start({ vault, cwd: projectDir("Meu Projeto", { git: true }) }));
  assert.ok(withGit.includes("projeto `meu-projeto` ainda não tem nota"));
  assert.ok(withGit.includes("projeto/meu-projeto"));
  assert.ok(!context(start({ vault, cwd: projectDir() })).includes("ainda não tem nota"));
});

test("CLAUDE_PROJECT_DIR define o projeto, não a pasta de trabalho", () => {
  const vault = makeVault({ projects: { "meu-projeto": { description: "x" } } });
  const c = context(start({ vault, cwd: tmp(), env: { CLAUDE_PROJECT_DIR: projectDir() } }));
  assert.ok(c.includes("orientação de meu-projeto"));
});

test("índice: domínios do projeto primeiro, ferramentas pelo nome curto", () => {
  const vault = makeVault({
    knowledge: {
      "nota-node-um": { tags: ["stack/node"] },
      "nota-node-dois": { tags: ["stack/node"] },
      "nota-react": { tags: ["stack/react"] },
      "nota-geral": { tags: ["decisao"] },
    },
    projects: { "meu-projeto": { tags: ["stack/react"], description: "x" } },
  });
  const c = context(start({ vault, cwd: projectDir() }));
  assert.ok(c.includes("## Cérebro — índice (4 notas de todos os projetos)"));
  assert.ok(c.includes("**node** — nota-node-dois, nota-node-um"));
  assert.ok(c.indexOf("**react**") < c.indexOf("**transversal**"));
  assert.ok(c.indexOf("**transversal**") < c.indexOf("**node**"));
  assert.ok(c.includes("`read_note_tool` do servidor `obsidian`"));
  assert.ok(!c.includes("mcp__"));
  assert.ok(!c.includes("menos relacionados"));
});

test("índice: nota marcada com o projeto traz o domínio dela para a frente", () => {
  const vault = makeVault({
    knowledge: {
      "nota-go": { tags: ["stack/go", "projeto/meu-projeto"] },
      "nota-node-um": { tags: ["stack/node"] },
      "nota-node-dois": { tags: ["stack/node"] },
    },
  });
  const c = context(start({ vault, cwd: projectDir() }));
  assert.ok(c.indexOf("**go**") < c.indexOf("**node**"));
});

// 60 domínios de 12 notas com nome de 80 caracteres: cada domínio ocupa cerca de 1.000 caracteres.
function bigVault(extra = {}) {
  const knowledge = {};
  for (let d = 0; d < 60; d++) {
    for (let i = 0; i < 12; i++) {
      const name = `nome-${String(d).padStart(2, "0")}-${String(i).padStart(2, "0")}-${"x".repeat(69)}`;
      knowledge[name] = { tags: [`stack/d${String(d).padStart(2, "0")}`] };
    }
  }
  return makeVault({ knowledge, ...extra });
}

test("índice dentro do teto de 6.500 caracteres, com o resto resumido em uma linha", () => {
  const c = context(start({ vault: bigVault() }));
  const cut = Number(c.match(/\(\+(\d+) notas em domínios menos relacionados/)[1]);
  const listed = c.split("nome-").length - 1;
  assert.equal(listed + cut, 720);
  assert.ok(listed >= 60 && listed * 80 <= 6500, `listou ${listed}`);
  assert.ok(c.includes("04-resources/indice.md"));
});

test("trava total: a injeção inteira cabe em 9.500 caracteres e só o índice encolhe", () => {
  const dailies = {};
  for (let i = 1; i <= 40; i++) dailies[day(-i)] = { body: SESSION };
  const vault = bigVault({
    dailies,
    projects: { "meu-projeto": { tags: ["projeto/meu-projeto"], description: "d".repeat(600), nextSteps: "- passo\n".repeat(250) } },
  });
  const c = context(start({ vault, cwd: projectDir() }));
  assert.ok(c.length <= 9500, `tem ${c.length} caracteres`);
  assert.ok(c.length > 8000, `encolheu demais: ${c.length}`);
  assert.equal(c.split("- passo").length - 1, 150);
  assert.ok(c.includes("d".repeat(400)));
  assert.ok(c.includes("40 daily(s) pendente(s)"));
  assert.ok(c.includes("não insistir"));
  assert.ok(/\*\*d\d\d\*\* — nome-/.test(c), "o índice sumiu inteiro");
  assert.ok(c.includes("notas em domínios menos relacionados"));
});

test("daily pendente: só as anteriores a hoje, com sessão e sem compiled", () => {
  const vault = makeVault({
    dailies: {
      [day(-1)]: { body: SESSION },
      [day(0)]: { body: SESSION },
      "2020-01-01": { compiled: true, body: SESSION },
      "2020-01-02": { compiled: false, body: "sem sessão registrada\n" },
    },
  });
  const c = context(start({ vault }));
  assert.ok(c.includes("## Cérebro — 1 daily(s) pendente(s) de compilação"));
  assert.ok(c.includes(`Arquivos: ${day(-1)}.md\n`));
  assert.ok(!c.includes(`${day(0)}.md`) && !c.includes("2020-01-01.md") && !c.includes("2020-01-02.md"));
  assert.ok(c.includes("Antes de começar a tarefa do usuário"));
  assert.ok(c.includes("`cerebro:protocolo`"));
  assert.ok(!c.includes("~/.claude"));
});

test("daily pendente: lista até 30 arquivos e conta o resto", () => {
  const dailies = {};
  for (let i = 1; i <= 35; i++) dailies[day(-i)] = { body: SESSION };
  const c = context(start({ vault: makeVault({ dailies }) }));
  assert.ok(c.includes("35 daily(s) pendente(s)"));
  assert.equal(c.split(".md").length - 1 - 1, 30, "30 arquivos e uma citação de references/compile.md");
  assert.ok(c.includes("(+5)"));
});

test("arquivo estranho não derruba a injeção", () => {
  const vault = makeVault({
    knowledge: { "nota-boa": { tags: ["stack/node"] } },
    dailies: { [day(-1)]: { body: SESSION } },
    files: {
      "03-knowledge/sem-frontmatter.md": "só texto, sem cabeçalho\n",
      "03-knowledge/vazia.md": "",
      "03-knowledge/nota-crlf.md": "---\r\nname: nota-crlf\r\ndescription: veio do Windows\r\ntags:\r\n  - stack/node\r\n---\r\n\r\ncorpo\r\n",
      "01-projects/meu-projeto.md": "nota de projeto sem frontmatter\n",
    },
  });
  fs.mkdirSync(path.join(vault, "03-knowledge", "pasta.md"));
  fs.mkdirSync(path.join(vault, "daily", "2020-01-01.md"));
  const r = start({ vault, cwd: projectDir() });
  const c = context(r);
  assert.equal(r.status, 0);
  assert.ok(c.includes("**node** — nota-boa, nota-crlf"));
  assert.ok(c.includes("**transversal** — sem-frontmatter, vazia"));
  assert.ok(c.includes(`${day(-1)}.md`));
  assert.ok(c.includes("orientação de meu-projeto"));
});

test("uvx ausente: avisa que o servidor não vai subir", () => {
  const onlyNode = tmp();
  fs.symlinkSync(process.execPath, path.join(onlyNode, "node"));
  const vault = makeVault({ knowledge: { "uma-nota": { tags: ["decisao"] } } });
  assert.ok(/uvx não encontrado.*uv/.test(warning(start({ vault, env: { PATH: onlyNode } }))));
  assert.ok(!warning(start({ vault })).includes("uvx"));
});

test("registros de sessão com falha: avisa quantos e onde estão", () => {
  const data = tmp();
  write(data, "log/meu-projeto/pending/sessao-1.md", "resumo");
  write(data, "log/outro/pending/sessao-2.md", "resumo");
  write(data, "log/outro/session-log.log", "linha");
  const w = warning(start({ vault: makeVault(), env: { CLAUDE_PLUGIN_DATA: data } }));
  assert.ok(w.includes("2 registro(s)"), w);
  assert.ok(w.includes(path.join(data, "log")));
});

test("subsessão do registrador: nenhuma saída", () => {
  const vault = makeVault({ knowledge: { "uma-nota": { tags: ["decisao"] } } });
  const r = start({ vault, env: { CEREBRO_SUBSESSION: "1" } });
  assert.equal(r.status, 0);
  assert.equal(r.out, "");
});

test("caminho com espaço e til", () => {
  const home = tmp();
  makeVault({ home, name: "meu vault", knowledge: { "uma-nota": { tags: ["decisao"] } } });
  const c = context(start({ vault: "~/meu vault", env: { HOME: home } }));
  assert.ok(c.includes("**transversal** — uma-nota"));
});

test("entrada padrão inválida não impede a injeção", () => {
  const vault = makeVault({ knowledge: { "uma-nota": { tags: ["decisao"] } } });
  for (const stdin of ["null", "", "{"]) assert.ok(context(start({ vault, stdin })).includes("uma-nota"), JSON.stringify(stdin));
});
