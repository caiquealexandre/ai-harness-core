/**
 * Regenera, sem modelo, o que o vault deriva das notas atômicas: a nota de índice, os
 * quatro MOCs e as três notas de área. Também repara o wikilink da linha `Projeto:` nas
 * dailies recentes e restaura as cores do grafo quando o Obsidian as zera.
 *
 * Chamado pelo hook de início de sessão. Grava só o que mudou.
 * As oito notas geradas levam `generated: true` no frontmatter, e o plugin só regrava um
 * arquivo que não existe ou que já tem essa marca: uma nota de mesmo nome escrita pela
 * pessoa fica como está, e o hook avisa.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { domainsOf, frontmatter, groupBy, localDate, projectsOf, writeAtomic } from "./lib.mjs";

/** A paleta mora no esqueleto do vault: uma fonte só para o setup e para a restauração. */
const PALETTE_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "vault", ".obsidian", "graph.json");

const NOTICE =
  "> Arquivo **gerado** pelo plugin `cerebro` a partir do frontmatter de\n" +
  "> `03-knowledge/`. Não editar à mão — a edição se perde na próxima sessão. Para mudar\n" +
  "> o que aparece aqui, editar a nota de origem (título e `description`).\n\n";

const groupTitle = (key) => (key === "transversal" ? "Transversal" : key);
const describe = (note) => `- [[${note.name}]] — ${note.desc || "(sem description)"}\n`;

/* ---------- escrita idempotente ---------- */

/** Tira o que muda só por virar o dia, para a comparação não regravar à toa. */
const normalize = (text) =>
  text
    .replace(/^date: .*$/m, "")
    .replace(/^\*\*\d+ notas?\.\*\* Atualizado em .*$/m, "")
    .replace(/^Atualizado em .*$/m, "");

function writeGenerated(vault, rel, content, warnings) {
  const target = path.join(vault, rel);
  let current = null;
  try {
    current = fs.readFileSync(target, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") return false;
  }
  // Arquivo vazio não é nota de ninguém: conta como ausente.
  if (current !== null && current.trim() !== "") {
    if (frontmatter(current).generated !== "true") {
      warnings.push(`${rel} existe e não foi gerada pelo plugin; ficou como está. Renomeie a sua nota se quiser a do plugin.`);
      return false;
    }
    if (normalize(current) === normalize(content)) return false;
  }
  writeAtomic(target, content);
  return true;
}

function header({ name, desc, type, tags, today }) {
  return (
    `---\nname: ${name}\ndescription: ${desc}\ntype: ${type}\n` +
    `tags: [${tags.join(", ")}]\ndate: ${today}\ngenerated: true\n---\n\n`
  );
}

/* ---------- 04-resources/indice.md ---------- */

function indexNote(notes, today) {
  let out =
    header({
      name: "indice",
      desc:
        "Índice de todas as notas atômicas do Cérebro agrupadas por domínio — ponto de " +
        "entrada para descobrir se um tema já foi resolvido em qualquer projeto",
      type: "resource",
      tags: ["moc", "indice"],
      today,
    }) +
    "# Índice do Cérebro\n\n" +
    NOTICE +
    `**${notes.length} notas.** Atualizado em ${today}.\n`;

  for (const [domain, group] of groupBy(notes, domainsOf)) {
    out += `\n## ${groupTitle(domain)} (${group.length})\n\n`;
    for (const note of group) out += `- [[${note.name}]]${note.desc ? ` — ${note.desc}` : ""}\n`;
  }

  out += "\n## Por projeto\n\n";
  for (const [project, group] of groupBy(notes.filter((note) => projectsOf(note).length), projectsOf)) {
    out += `- **${project}** (${group.length}): ${group.map((note) => `[[${note.name}]]`).join(", ")}\n`;
  }

  return `${out}\n## Related\n\n[[moc-decisoes]]\n[[moc-armadilhas]]\n[[moc-padroes]]\n[[moc-stack]]\n`;
}

/* ---------- MOCs ---------- */

const MOCS = [
  {
    file: "moc-decisoes",
    title: "MOC — Decisões",
    desc: "Índice das decisões técnicas registradas no Cérebro, com o motivo e o que foi descartado em cada uma",
    tags: ["moc", "decisao"],
    filter: (tags) => tags.includes("decisao"),
  },
  {
    file: "moc-armadilhas",
    title: "MOC — Armadilhas de ambiente e ferramenta",
    desc: "Índice de comportamentos não óbvios de ferramenta, build e ambiente que já custaram tempo — o que checar antes de investigar o código",
    tags: ["moc", "armadilha"],
    filter: (tags) => tags.includes("armadilha") || tags.includes("ambiente") || tags.includes("gotcha"),
  },
  {
    file: "moc-padroes",
    title: "MOC — Padrões e convenções",
    desc: "Índice dos padrões recorrentes e convenções de trabalho consolidados a partir das sessões",
    tags: ["moc", "padrao"],
    filter: (tags) => tags.includes("padrao") || tags.includes("workflow"),
  },
  {
    file: "moc-stack",
    title: "MOC — Stack",
    desc: "Índice do conhecimento acumulado por tecnologia, framework e ferramenta",
    tags: ["moc", "stack"],
    filter: (tags) => tags.some((tag) => tag.startsWith("stack/")),
  },
];

function mocNote(spec, notes, today) {
  const selected = notes.filter((note) => spec.filter(note.tags));
  if (!selected.length) return null;
  let out =
    header({ name: spec.file, desc: spec.desc, type: "resource", tags: spec.tags, today }) +
    `# ${spec.title}\n\n` +
    NOTICE +
    `**${selected.length} notas.** Atualizado em ${today}.\n`;
  for (const [domain, group] of groupBy(selected, domainsOf)) {
    out += `\n## ${groupTitle(domain)}\n\n`;
    for (const note of group) out += describe(note);
  }
  out += "\n## Related\n\n[[indice]]\n";
  for (const other of MOCS) if (other.file !== spec.file) out += `[[${other.file}]]\n`;
  return out;
}

/* ---------- 02-areas: preferências, padrões e decisões persistentes ---------- */

const AREAS = [
  {
    file: "preferencias-de-trabalho",
    title: "Preferências de trabalho",
    desc: "Como o trabalho deve ser feito — convenções de commit, formato de investigação, limites e vetos registrados nas sessões",
    tags: ["area", "preferencia"],
    filter: (tags) => tags.includes("preferencia"),
    by: "domain",
  },
  {
    file: "padroes-de-engenharia",
    title: "Padrões de engenharia",
    desc: "Padrões e convenções técnicas recorrentes consolidados a partir das sessões, por domínio",
    tags: ["area", "padrao"],
    filter: (tags) => tags.includes("padrao") || tags.includes("workflow"),
    by: "domain",
  },
  {
    file: "decisoes-de-arquitetura",
    title: "Decisões de arquitetura",
    desc: "Decisões técnicas tomadas, organizadas por projeto — o que foi escolhido, por quê e o que foi descartado",
    tags: ["area", "decisao"],
    filter: (tags) => tags.includes("decisao"),
    by: "project",
  },
];

function areaNote(spec, notes, today) {
  const selected = notes.filter((note) => spec.filter(note.tags));
  if (!selected.length) return null;
  const byProject = spec.by === "project";
  let out =
    header({ name: spec.file, desc: spec.desc, type: "area", tags: spec.tags, today }) +
    `# ${spec.title}\n\n` +
    NOTICE +
    `**${selected.length} notas.** Atualizado em ${today}.\n`;
  const keyed = byProject ? selected.filter((note) => projectsOf(note).length) : selected;
  for (const [key, group] of groupBy(keyed, byProject ? projectsOf : domainsOf)) {
    out += `\n## ${groupTitle(key)}\n\n`;
    for (const note of group) out += describe(note);
  }
  if (byProject) {
    const loose = selected.filter((note) => !projectsOf(note).length);
    if (loose.length) {
      out += "\n## Sem projeto declarado\n\n";
      for (const note of loose) out += describe(note);
    }
  }
  out += "\n## Related\n\n[[indice]]\n";
  for (const other of AREAS) if (other.file !== spec.file) out += `[[${other.file}]]\n`;
  return out;
}

/* ---------- reparo das dailies ---------- */

/**
 * O registrador escreve "Projeto: slug #projeto/slug", sem wikilink, porque o servidor
 * recusa link para nota que ele não confirmou. Sem o link a sessão não se liga ao
 * projeto no grafo; aqui ele entra, nas dailies dos últimos dias, quando a nota do
 * projeto existe.
 */
function repairDailies(vault, days = 7) {
  const dir = path.join(vault, "daily");
  const cutoff = localDate(new Date(Date.now() - days * 864e5));
  let repaired = 0;
  let files = [];
  try {
    files = fs.readdirSync(dir);
  } catch {}
  for (const file of files) {
    if (!file.endsWith(".md") || file.slice(0, 10) < cutoff) continue;
    const target = path.join(dir, file);
    try {
      const raw = fs.readFileSync(target, "utf8");
      // Só na própria linha, e só para projeto que tem nota: link para nota que não
      // existe ficaria quebrado no vault.
      const fixed = raw.replace(/^(Projeto:[ \t]*)(?!\[\[)([A-Za-z0-9._-]+)(\s|$)/gm, (line, label, slug, end) =>
        fs.existsSync(path.join(vault, "01-projects", `${slug}.md`)) ? `${label}[[${slug}]]${end}` : line,
      );
      if (fixed !== raw) {
        fs.writeFileSync(target, fixed, "utf8");
        repaired++;
      }
    } catch {}
  }
  return repaired;
}

/* ---------- cores do grafo ---------- */

/**
 * O Obsidian reescreve `.obsidian/graph.json` ao fechar a visão de grafo e pode zerar os
 * grupos de cor. Aqui a paleta volta sempre que estiver vazia. Não toca em zoom, em
 * forças nem em grupos que a pessoa tenha criado, e não cria o arquivo.
 */
function ensureColors(vault) {
  const target = path.join(vault, ".obsidian", "graph.json");
  let graph;
  try {
    graph = JSON.parse(fs.readFileSync(target, "utf8"));
  } catch {
    return false;
  }
  if (!graph || typeof graph !== "object" || Array.isArray(graph)) return false;
  if (Array.isArray(graph.colorGroups) && graph.colorGroups.length) return false;
  graph.colorGroups = JSON.parse(fs.readFileSync(PALETTE_FILE, "utf8")).colorGroups;
  graph.showTags = true;
  fs.writeFileSync(target, JSON.stringify(graph, null, 2), "utf8");
  return true;
}

/* ---------- entrada ---------- */

/**
 * @param {string} vault caminho real de um vault pronto
 * @param {{name: string, desc: string, tags: string[]}[]} notes notas de 03-knowledge/
 * @param {string} today data local, AAAA-MM-DD
 * @returns {{ notices: string[], warnings: string[] }} o que mudou, e o que a pessoa precisa saber
 */
export function regenerate(vault, notes, today) {
  const notices = [];
  const warnings = [];
  const attempt = (step) => {
    try {
      step();
    } catch {}
  };

  if (notes.length) {
    attempt(() => {
      if (writeGenerated(vault, "04-resources/indice.md", indexNote(notes, today), warnings)) notices.push("índice regenerado");
    });
    attempt(() => {
      let changed = 0;
      for (const spec of MOCS) {
        const content = mocNote(spec, notes, today);
        if (content && writeGenerated(vault, `04-resources/${spec.file}.md`, content, warnings)) changed++;
      }
      if (changed) notices.push(`${changed} MOC(s) regenerado(s)`);
    });
    attempt(() => {
      let changed = 0;
      for (const spec of AREAS) {
        const content = areaNote(spec, notes, today);
        if (content && writeGenerated(vault, `02-areas/${spec.file}.md`, content, warnings)) changed++;
      }
      if (changed) notices.push(`${changed} nota(s) de área regenerada(s)`);
    });
  }
  attempt(() => {
    const repaired = repairDailies(vault);
    if (repaired) notices.push(`${repaired} daily(s) com wikilink reparado`);
  });
  attempt(() => {
    if (ensureColors(vault)) notices.push("cores do grafo restauradas");
  });

  return { notices, warnings };
}
