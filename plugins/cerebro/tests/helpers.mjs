// Apoio dos testes: vaults em pasta temporária e execução dos hooks como o Claude Code
// executa, por processo, com entrada em JSON e configuração no ambiente.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const PARA = ["01-projects", "02-areas", "03-knowledge", "04-resources", "daily", "templates"];

const created = [];
process.on("exit", () => {
  for (const dir of created) fs.rmSync(dir, { recursive: true, force: true });
});

/** Pasta temporária nova, apagada quando o processo de teste termina. */
export function tmp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cerebro-"));
  created.push(dir);
  return dir;
}

export function write(root, rel, content) {
  const target = path.join(root, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  return target;
}

export function note({ name, type, tags = [], description = "", body = "", extra = "" }) {
  return (
    `---\nname: ${name}\ndescription: ${description}\ntype: ${type}\n` +
    `tags: [${tags.join(", ")}]\ndate: 2026-01-01\n${extra}---\n\n${body}\n`
  );
}

/**
 * Cria um vault com as pastas PARA.
 * spec: { home, name, skip: [pastas], knowledge: { nome: { tags, description, body } },
 *         projects: { slug: { tags, description, nextSteps } },
 *         dailies: { "AAAA-MM-DD": { compiled, body } }, files: { "rel/caminho": "conteúdo" } }
 */
export function makeVault(spec = {}) {
  const vault = path.join(spec.home ?? tmp(), spec.name ?? "vault");
  fs.mkdirSync(vault, { recursive: true });
  for (const dir of PARA) {
    if (!(spec.skip ?? []).includes(dir)) fs.mkdirSync(path.join(vault, dir), { recursive: true });
  }
  for (const [name, n] of Object.entries(spec.knowledge ?? {})) {
    write(vault, `03-knowledge/${name}.md`, note({ name, type: "knowledge", ...n }));
  }
  for (const [slug, p] of Object.entries(spec.projects ?? {})) {
    const body = p.nextSteps ? `## Status\n\nem andamento\n\n## Next steps\n\n${p.nextSteps}\n\n## Related\n` : "";
    write(vault, `01-projects/${slug}.md`, note({ name: slug, type: "project", tags: p.tags, description: p.description, body }));
  }
  for (const [date, d] of Object.entries(spec.dailies ?? {})) {
    const extra = d.compiled === undefined ? "" : `compiled: ${d.compiled}\n`;
    write(vault, `daily/${date}.md`, note({ name: date, type: "daily", tags: ["daily"], body: d.body ?? "", extra }));
  }
  for (const [rel, content] of Object.entries(spec.files ?? {})) write(vault, rel, content);
  return vault;
}

/** Roda hooks/<mode>.mjs. O ambiente é montado do zero: nada da máquina entra no teste. */
export function run(mode, { vault, stdin = {}, env = {}, cwd } = {}) {
  const r = spawnSync(process.execPath, [path.join(PLUGIN_ROOT, "hooks", `${mode}.mjs`)], {
    input: typeof stdin === "string" ? stdin : JSON.stringify(stdin),
    cwd: cwd ?? tmp(),
    encoding: "utf8",
    env: {
      PATH: process.env.PATH,
      HOME: tmp(),
      CLAUDE_PLUGIN_ROOT: PLUGIN_ROOT,
      CLAUDE_PLUGIN_DATA: tmp(),
      ...(vault ? { CLAUDE_PLUGIN_OPTION_VAULT_PATH: vault } : {}),
      ...env,
    },
  });
  let json = null;
  try {
    json = JSON.parse(r.stdout);
  } catch {}
  return { status: r.status, out: r.stdout, err: r.stderr, json };
}

export const context = (r) => r.json?.hookSpecificOutput?.additionalContext ?? "";
export const warning = (r) => r.json?.systemMessage ?? "";

/** Data local no formato das dailies, deslocada em dias. */
export function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Pasta para usar como PATH: o node de verdade e, se pedido, um uvx de mentira. */
export function binDir({ uvx = true } = {}) {
  const dir = tmp();
  fs.symlinkSync(process.execPath, path.join(dir, "node"));
  if (uvx) write(dir, "uvx", "#!/bin/sh\n");
  return dir;
}
