/**
 * Desenha `cerebro-mapa-sinaptico.canvas`: o vault como um cérebro em corte sagital,
 * virado para a esquerda. Cada nota é uma célula; cada wikilink real é uma sinapse.
 *
 * A anatomia é o próprio fluxo do vault, não enfeite:
 *
 *   tronco cerebral  entrada automática (os modelos que o servidor valida)
 *   hipocampo        consolidação: daily -> conhecimento (o compile)
 *   corpo caloso     o que liga os hemisférios: índice, MOCs, notas de área
 *   lobo frontal     decisões e preferências (função executiva)
 *   lobo parietal    padrões e convenções (integração)
 *   lobo temporal    memória dos projetos
 *   lobo occipital   stack: como as ferramentas se comportam
 *   cerebelo         armadilhas: os reflexos, o que checar antes de investigar
 *
 * As células são distribuídas DENTRO da silhueta de cada região (elipses), não em grade,
 * para o conjunto fechar como um cérebro. Nada é inventado: nota que não existe não vira
 * célula, e aresta só existe onde existe wikilink. O mesmo vault gera sempre o mesmo
 * arquivo, que só é regravado quando muda.
 *
 * Chamado pelo hook de início de sessão.
 */
import fs from "node:fs";
import path from "node:path";
import { frontmatter, tagsOf, writeAtomic } from "./lib.mjs";

const CELL_W = 170; // célula = nota
const CELL_H = 56;
const STEP_X = 196; // distância entre centros: garante que nada encosta
const STEP_Y = 84;
const MIN_AREA = 7; // região quase vazia ainda precisa ser visível
const CANVAS_FILE = "cerebro-mapa-sinaptico.canvas";

/* Espaço de unidades, 0..1000 na horizontal. Corte sagital virado para a esquerda:
   frontal na frente, occipital atrás, temporal embaixo na frente, cerebelo atrás
   embaixo, tronco descendo. Devolve cópia nova: o redimensionamento altera as elipses. */
const regions = () => [
  { id: "frontal", label: "Lobo frontal · decisões e preferências", color: "#2979ff",
    ellipses: [{ cx: 250, cy: 300, rx: 185, ry: 185 }, { cx: 330, cy: 215, rx: 150, ry: 115 }] },
  { id: "parietal", label: "Lobo parietal · padrões e convenções", color: "#00c853",
    ellipses: [{ cx: 545, cy: 195, rx: 190, ry: 130 }] },
  { id: "occipital", label: "Lobo occipital · stack", color: "#4dd0e1",
    ellipses: [{ cx: 790, cy: 300, rx: 125, ry: 125 }] },
  { id: "caloso", label: "Corpo caloso · índice, MOCs e áreas", color: "#ffd54f",
    ellipses: [{ cx: 500, cy: 395, rx: 215, ry: 52 }] },
  { id: "temporal", label: "Lobo temporal · memória dos projetos", color: "#00b8d4",
    ellipses: [{ cx: 330, cy: 500, rx: 215, ry: 92 }] },
  { id: "hipocampo", label: "Hipocampo · consolidação (daily → conhecimento)", color: "#9e9e9e",
    ellipses: [{ cx: 620, cy: 487, rx: 150, ry: 80 }] },
  { id: "cerebelo", label: "Cerebelo · armadilhas (os reflexos)", color: "#ff5252",
    ellipses: [{ cx: 845, cy: 545, rx: 175, ry: 128 }] },
  { id: "tronco", label: "Tronco cerebral · entrada automática", color: "#aa00ff",
    ellipses: [{ cx: 640, cy: 640, rx: 58, ry: 115 }] },
];

/* ---------- leitura ---------- */

function readFolder(vault, folder) {
  const dir = path.join(vault, folder);
  const out = [];
  let files = [];
  try {
    files = fs.readdirSync(dir);
  } catch {
    return out;
  }
  for (const file of files) {
    if (!file.endsWith(".md")) continue;
    let raw;
    try {
      raw = fs.readFileSync(path.join(dir, file), "utf8");
    } catch {
      continue;
    }
    out.push({
      name: file.replace(/\.md$/, ""),
      file: `${folder}/${file}`,
      tags: tagsOf(raw, frontmatter(raw)),
      links: [...new Set([...raw.matchAll(/\[\[([^\]|#]+)/g)].map((match) => match[1].trim()))],
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, "pt"));
}

const has = (note, ...tags) => tags.some((tag) => note.tags.includes(tag));
function classify(note) {
  if (has(note, "armadilha", "ambiente", "gotcha")) return "cerebelo";
  if (has(note, "decisao", "preferencia")) return "frontal";
  if (has(note, "padrao", "workflow")) return "parietal";
  return "occipital";
}

/* ---------- distribuição dentro da silhueta ---------- */

// Ruído determinístico: o mesmo vault gera sempre o mesmo desenho.
function noise(i, seed) {
  const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x); // 0..1
}

/**
 * A anatomia é o esqueleto: diz onde cada região fica e que forma tem. O TAMANHO não é
 * fixo: a área de cada região é proporcional ao número de notas que ela guarda, mantendo
 * a proporção largura/altura do desenho original. Assim o cerebelo é grande porque é
 * grande de verdade, e o lobo occipital não finge ter mais do que tem.
 *
 * Depois de redimensionar, as regiões são afastadas umas das outras por relaxamento:
 * cada uma é puxada de volta para a sua âncora anatômica e empurrada para fora de quem
 * ela invadir. O cérebro muda de proporção, nunca de ordem.
 */
function proportion(regionList, content) {
  const area = (region) => region.ellipses.reduce((total, e) => total + Math.PI * e.rx * e.ry, 0);
  const center = (region) => {
    let sx = 0;
    let sy = 0;
    let weight = 0;
    for (const e of region.ellipses) {
      const a = Math.PI * e.rx * e.ry;
      sx += e.cx * a;
      sy += e.cy * a;
      weight += a;
    }
    return { x: sx / weight, y: sy / weight };
  };

  const target = regionList.map((region) => Math.max(MIN_AREA, content[region.id].length));
  const targetSum = target.reduce((a, b) => a + b, 0);
  const areaSum = regionList.reduce((total, region) => total + area(region), 0);
  // K mantém a área total do cérebro parecida com a do esqueleto.
  const K = areaSum / targetSum;

  const bodies = regionList.map((region, i) => {
    const factor = Math.sqrt((K * target[i]) / area(region));
    const c = center(region);
    return {
      region,
      anchor: { ...c },
      c: { ...c },
      // raio do círculo equivalente, usado só para separar as regiões
      radius: Math.sqrt((K * target[i]) / Math.PI),
      ellipses: region.ellipses.map((e) => ({
        dx: (e.cx - c.x) * factor,
        dy: (e.cy - c.y) * factor,
        rx: e.rx * factor,
        ry: e.ry * factor,
      })),
    };
  });

  // Relaxamento RADIAL: cada região só pode se afastar ou se aproximar do centro do
  // cérebro ao longo da própria direção anatômica. A direção nunca muda, então frontal
  // continua na frente, cerebelo atrás embaixo e tronco embaixo, não importa quanto uma
  // região cresça. Só a distância ao centro é negociada.
  const cgx = bodies.reduce((total, b) => total + b.anchor.x, 0) / bodies.length;
  const cgy = bodies.reduce((total, b) => total + b.anchor.y, 0) / bodies.length;
  for (const b of bodies) {
    const dx = b.anchor.x - cgx;
    const dy = b.anchor.y - cgy;
    const d = Math.hypot(dx, dy);
    b.dir = d < 1 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d }; // região central fica fixa
    b.dist0 = d;
    b.dist = d;
  }
  for (let step = 0; step < 400; step++) {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        let dx = b.c.x - a.c.x;
        let dy = b.c.y - a.c.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const min = (a.radius + b.radius) * 0.86; // encostar é bom; invadir, não
        if (d >= min) continue;
        const push = (min - d) / 2;
        dx /= d;
        dy /= d;
        // só a componente radial do empurrão é aceita
        a.dist -= (dx * a.dir.x + dy * a.dir.y) * push * 0.5;
        b.dist += (dx * b.dir.x + dy * b.dir.y) * push * 0.5;
      }
    }
    for (const b of bodies) {
      b.dist += (b.dist0 - b.dist) * 0.02; // puxa de volta para a anatomia
      b.dist = Math.max(b.dist, b.dist0 * 0.75); // nunca colapsa para dentro
      b.c.x = cgx + b.dir.x * b.dist;
      b.c.y = cgy + b.dir.y * b.dist;
    }
  }

  for (const b of bodies) {
    b.region.ellipses = b.ellipses.map((e) => ({ cx: b.c.x + e.dx, cy: b.c.y + e.dy, rx: e.rx, ry: e.ry }));
  }
}

const inside = (e, x, y, scale) => {
  const dx = (x - e.cx * scale) / (e.rx * scale);
  const dy = (y - e.cy * scale) / (e.ry * scale);
  return dx * dx + dy * dy <= 0.92;
};

/**
 * Uma única malha para o cérebro inteiro, em empacotamento hexagonal. Cada ponto pertence
 * à primeira região cuja elipse o contém: assim duas regiões vizinhas nunca disputam o
 * mesmo ponto, e nenhuma célula pode sobrepor outra.
 */
function mesh(regionList, scale) {
  const all = regionList.flatMap((region) => region.ellipses);
  const x0 = Math.min(...all.map((e) => (e.cx - e.rx) * scale));
  const x1 = Math.max(...all.map((e) => (e.cx + e.rx) * scale));
  const y0 = Math.min(...all.map((e) => (e.cy - e.ry) * scale));
  const y1 = Math.max(...all.map((e) => (e.cy + e.ry) * scale));
  const slots = new Map(regionList.map((region) => [region.id, []]));
  let row = 0;
  for (let y = y0; y <= y1; y += STEP_Y, row++) {
    for (let x = x0 + (row % 2 ? STEP_X / 2 : 0); x <= x1; x += STEP_X) {
      const owner = regionList.find((region) => region.ellipses.some((e) => inside(e, x, y, scale)));
      if (owner) slots.get(owner.id).push({ x, y });
    }
  }
  // Embaralhamento determinístico por posição: uma região pouco povoada ocupa pontos
  // espalhados por toda a sua silhueta, em vez de empilhar numa coluna ou no miolo.
  for (const points of slots.values()) {
    points.sort((a, b) => noise(a.x * 31 + a.y, 7) - noise(b.x * 31 + b.y, 7));
  }
  return slots;
}

/* ---------- Extended Graph ---------- */

/**
 * Leva o mesmo desenho para a visão de grafo do Obsidian: grava no plugin Extended Graph
 * um estado "Cérebro" com cada nota FIXADA (pinNodes, chave = caminho do arquivo) na
 * posição da sua região. Sem o plugin instalado no vault, não faz nada. Só regrava quando
 * as posições mudam, porque o Obsidian precisa recarregar para ler.
 *
 * O que é da pessoa fica como está: o filtro de busca do estado, e qual estado abre
 * primeiro. O estado "Cérebro" só vira o inicial quando é criado.
 */
function writeGraphPins(vault, skeleton, content) {
  const target = path.join(vault, ".obsidian", "plugins", "extended-graph", "data.json");
  if (!fs.existsSync(target)) return false;
  const data = JSON.parse(fs.readFileSync(target, "utf8"));
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;

  // Silhueta FIXA (não proporcional, ao contrário do canvas): o cérebro mantém a forma
  // e cada região só fica mais densa ou mais rala conforme o número de notas.
  const SCALE = 2.6;
  const within = (region, x, y) =>
    region.ellipses.some((e) => ((x - e.cx) / e.rx) ** 2 + ((y - e.cy) / e.ry) ** 2 <= 1);
  // o ponto pertence à primeira região que o contém (mesma regra da malha do canvas)
  const owner = (x, y) => skeleton.find((region) => within(region, x, y));
  let seed = 1;
  const random = () => {
    const v = Math.sin(seed++ * 12.9898) * 43758.5453;
    return v - Math.floor(v);
  };
  const points = [];
  const pinNodes = {};
  for (const region of skeleton) {
    const x0 = Math.min(...region.ellipses.map((e) => e.cx - e.rx));
    const x1 = Math.max(...region.ellipses.map((e) => e.cx + e.rx));
    const y0 = Math.min(...region.ellipses.map((e) => e.cy - e.ry));
    const y1 = Math.max(...region.ellipses.map((e) => e.cy + e.ry));
    // amostragem "best candidate" (Mitchell): espalha uniforme até a borda, sem grade
    for (const note of content[region.id] || []) {
      let best = null;
      let bestDistance = -1;
      for (let k = 0, found = 0; k < 400 && found < 24; k++) {
        const x = x0 + random() * (x1 - x0);
        const y = y0 + random() * (y1 - y0);
        if (owner(x, y) !== region) continue;
        found++;
        let d = Infinity;
        for (const q of points) d = Math.min(d, (q.x - x) ** 2 + (q.y - y) ** 2);
        if (d > bestDistance) {
          bestDistance = d;
          best = { x, y };
        }
      }
      if (!best) continue;
      points.push(best);
      pinNodes[note.file] = best;
    }
  }
  if (!points.length) return false;
  // centraliza no (0,0) do grafo
  const mx = (Math.min(...points.map((q) => q.x)) + Math.max(...points.map((q) => q.x))) / 2;
  const my = (Math.min(...points.map((q) => q.y)) + Math.max(...points.map((q) => q.y))) / 2;
  for (const key of Object.keys(pinNodes)) {
    const q = pinNodes[key];
    pinNodes[key] = { x: Math.round((q.x - mx) * SCALE), y: Math.round((q.y - my) * SCALE) };
  }

  const ID = "cerebro";
  const states = Array.isArray(data.states) ? data.states : [];
  const previous = states.find((state) => state.id === ID);
  if (previous && JSON.stringify(previous.pinNodes) === JSON.stringify(pinNodes)) return false;

  let colors = [];
  try {
    colors = JSON.parse(fs.readFileSync(path.join(vault, ".obsidian", "graph.json"), "utf8")).colorGroups || [];
  } catch {}
  const base = states.find((state) => state.id === "default-vault")?.engineOptions || {};
  const state = {
    ...(previous || {}),
    id: ID,
    name: "Cérebro",
    pinNodes,
    engineOptions: {
      ...base,
      ...(previous?.engineOptions || {}),
      colorGroups: colors.length ? colors : base.colorGroups || [],
      showTags: false, // tag não tem posição na anatomia; solta, borraria o desenho
      showAttachments: false,
      showOrphans: true,
      showArrow: false,
      textFadeMultiplier: -3,
    },
  };
  data.states = [...states.filter((s) => s.id !== ID), state];
  if (!previous) {
    data.startingStateID = ID;
    data.enableFeatures = data.enableFeatures || {};
    data.enableFeatures.graph = { ...(data.enableFeatures.graph || {}), "auto-enabled": true };
  }
  fs.writeFileSync(target, JSON.stringify(data, null, 2), "utf8");
  return true;
}

/* ---------- entrada ---------- */

/**
 * @param {string} vault caminho real de um vault pronto
 * @returns {{ changed: boolean }} se o arquivo do canvas foi regravado
 */
export function drawMap(vault) {
  const regionList = regions();
  const projects = readFolder(vault, "01-projects");
  const areas = readFolder(vault, "02-areas");
  const knowledge = readFolder(vault, "03-knowledge");
  const resources = readFolder(vault, "04-resources");
  const dailies = readFolder(vault, "daily").reverse();
  const templates = readFolder(vault, "templates");

  const content = Object.fromEntries(regionList.map((region) => [region.id, []]));
  content.temporal = [...projects];
  content.caloso = [...resources, ...areas];
  content.hipocampo = [...dailies];
  content.tronco = [...templates];
  for (const note of knowledge) content[classify(note)].push(note);
  if (!Object.values(content).some((notes) => notes.length)) return { changed: false };

  // esqueleto anatômico intacto, antes da proporção: é ele que a visão de grafo usa
  const skeleton = regionList.map((region) => ({ id: region.id, ellipses: region.ellipses.map((e) => ({ ...e })) }));
  proportion(regionList, content);

  // menor escala em que todas as regiões cabem
  let scale = 2.0;
  let slots = null;
  for (let attempt = 0; attempt < 60; attempt++) {
    slots = mesh(regionList, scale);
    if (regionList.every((region) => slots.get(region.id).length >= content[region.id].length)) break;
    scale *= 1.06;
  }

  const nodes = [];
  const edges = [];
  const idOf = new Map();
  let sequence = 0;
  const newId = (prefix) => `${prefix}-${(++sequence).toString(36)}`;

  for (const region of regionList) {
    const points = slots.get(region.id);
    content[region.id].forEach((note, i) => {
      const point = points[i];
      if (!point) return;
      const jx = (noise(i, 1) - 0.5) * (STEP_X - CELL_W) * 0.8;
      const jy = (noise(i, 2) - 0.5) * (STEP_Y - CELL_H) * 0.8;
      const id = newId("no");
      idOf.set(note.name, id);
      nodes.push({
        id,
        type: "file",
        file: note.file,
        x: Math.round(point.x - CELL_W / 2 + jx),
        y: Math.round(point.y - CELL_H / 2 + jy),
        width: CELL_W,
        height: CELL_H,
        color: region.color,
      });
    });
  }

  // sinapses: só wikilink real entre duas células presentes
  const seen = new Set();
  for (const note of [...projects, ...areas, ...knowledge, ...resources, ...dailies]) {
    const from = idOf.get(note.name);
    if (!from) continue;
    for (const link of note.links) {
      const to = idOf.get(link);
      if (!to || to === from) continue;
      const key = from < to ? `${from}|${to}` : `${to}|${from}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ id: newId("ar"), fromNode: from, fromSide: "right", toNode: to, toSide: "left" });
    }
  }

  // legenda à esquerda do cérebro, fora da silhueta
  const minX = Math.min(...nodes.map((node) => node.x));
  const minY = Math.min(...nodes.map((node) => node.y));
  const maxY = Math.max(...nodes.map((node) => node.y + node.height));
  const legendX = minX - 760;
  nodes.push({
    id: "titulo",
    type: "text",
    x: legendX,
    y: minY,
    width: 640,
    height: 150,
    color: "#ffd54f",
    text: `# Cérebro\n\n${nodes.length} notas · ${edges.length} sinapses · gerado pelo plugin \`cerebro\``,
  });
  regionList.forEach((region, i) => {
    nodes.push({
      id: `leg-${region.id}`,
      type: "text",
      x: legendX,
      y: minY + 200 + i * 118,
      width: 640,
      height: 96,
      color: region.color,
      text: `**${region.label}** — ${content[region.id].length}`,
    });
  });
  nodes.push({
    id: "nota-rodape",
    type: "text",
    x: legendX,
    y: Math.max(minY + 200 + regionList.length * 118 + 40, maxY - 150),
    width: 640,
    height: 190,
    color: "#9e9e9e",
    text:
      "Mapa **gerado**. Mover célula à mão não adianta: o desenho é refeito quando o conjunto " +
      "de notas muda.\n\nCada linha é um wikilink real — a densidade de sinapses de uma região " +
      "mostra onde o conhecimento está de fato ligado, e onde está solto.",
  });

  const target = path.join(vault, CANVAS_FILE);
  const text = JSON.stringify({ nodes, edges }, null, 2);
  let same = false;
  try {
    same = fs.readFileSync(target, "utf8") === text;
  } catch {}
  if (!same) writeAtomic(target, text);

  try {
    writeGraphPins(vault, skeleton, content);
  } catch {}

  return { changed: !same };
}
