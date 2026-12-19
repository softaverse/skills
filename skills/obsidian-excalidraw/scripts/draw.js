#!/usr/bin/env node
// One-shot drawing: short syntax / Mermaid / source file → layout → checks → backup → write → verify.
//
//   node draw.js "<file.excalidraw.md>" [schema.sql|schema.prisma|docker-compose.yml|src/module|x.ts] < diagram.txt
//   node draw.js "<file.excalidraw.md>" --edit "old text" "new text"
//
// Creates the file if it does not exist; otherwise draws below the current content.
// Prints one result line. Exit code 1 + a reason when nothing was written.
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib');
const ST = require('./styles.json');
const { parse } = require('./dsl');

const { Scene, measure, wrap, intersects, contains } = L;
const SEQ = require('./sequence');
const { symbolOf, symbolSize, drawSymbol, drawGroup, PAD, TAB } = require('./symbols');
const { drawTable } = require('./matrix');
const isMatrix = (g) => !!g.rows;
const FIELD_FS = 16, HEAD_H = 40;

// ---------------------------------------------------------------- sizes

const fieldText = (n) => n.fields.map((f) => {
  const flags = [f.pk && 'PK', f.fk && 'FK', f.uq && !f.pk && 'UQ'].filter(Boolean).join(',');
  return `${flags ? flags + ' ' : ''}${f.name}${f.type ? ' : ' + f.type : ''}${f.ref ? ' → ' + f.ref : ''}${f.def !== undefined ? ' = ' + f.def : ''}`;
}).join('\n');
const CARD_FS = 16, stereoOf = (n) => (n.stereo ? `«${n.stereo}»` : '');
const cardParts = (n) => [n.attrs, n.ops || []].filter((x) => x.length).map((x) => x.join('\n'));
const cardHead = (n) => (n.stereo ? 60 : HEAD_H);
function sizeOf(n) {
  if (n.size) return n.size === 'bar' ? { w: n.lr ? 10 : 110, h: n.lr ? 110 : 10 } : { w: n.size, h: n.size };
  if (n.attrs) {
    const z = cardParts(n).map((t) => measure(t, CARD_FS));
    return { w: Math.max(measure(n.text, 20).w + 40, measure(stereoOf(n), 14).w + 40, 150, ...z.map((x) => x.w + 32)), h: cardHead(n) + z.reduce((s, x) => s + x.h + 20, 0) };
  }
  if (n.fields) {
    const t = measure(fieldText(n), FIELD_FS), h = measure(n.text, 20);
    return { w: Math.max(t.w + 32, h.w + 40, 160), h: HEAD_H + (n.fields.length ? t.h + 20 : 0) };
  }
  if (symbolOf(n) || n.rich) return symbolSize(n);
  n.text = wrap(n.text, n.style === 'decision' ? 9 : 13);
  const s = Scene.autoSize(n.text, 20, ST[n.style].shape || 'rectangle');
  return { w: Math.max(s.w, 120), h: Math.max(s.h, 60) };
}

// ---------------------------------------------------------------- layout

const labelSize = (e) => (e.label ? measure(e.label, 14) : { w: 0, h: 0 });

function layoutDagre(g) {
  const dagre = require('@dagrejs/dagre');
  const d = new dagre.graphlib.Graph({ multigraph: true });
  d.setGraph({ rankdir: g.dir, nodesep: 50, ranksep: 80 });
  d.setDefaultEdgeLabel(() => ({}));
  g.nodes.forEach((n) => d.setNode(n.id, { width: n.w, height: n.h }));
  g.edges.forEach((e, i) => { const l = labelSize(e); d.setEdge(e.from, e.to, { width: l.w + 10, height: l.h + 6, labelpos: 'c' }, 'e' + i); });
  dagre.layout(d);
  g.nodes.forEach((n) => { const v = d.node(n.id); n.x = v.x - n.w / 2; n.y = v.y - n.h / 2; });
  g.edges.forEach((e, i) => { e.pts = d.edge(e.from, e.to, 'e' + i).points.map((p) => [p.x, p.y]); });
}

// Loops: back edges found by DFS in reading order; ELK gets them reversed so the main flow keeps its direction.
function backEdges(g) {
  const out = {}, seen = {}, indeg = {}, back = new Set();
  g.edges.forEach((e, i) => { (out[e.from] = out[e.from] || []).push(i); indeg[e.to] = 1; });
  const dfs = (v) => {
    seen[v] = 1;
    for (const i of out[v] || []) { const w = g.edges[i].to; if (seen[w] === 1) back.add(i); else if (!seen[w]) dfs(w); }
    seen[v] = 2;
  };
  [...g.nodes.filter((n) => !indeg[n.id]), ...g.nodes].forEach((n) => { if (!seen[n.id]) dfs(n.id); });
  return back;
}

let elk;
async function layoutElk(g) {
  if (!elk) { const ELK = require('elkjs/lib/elk.bundled.js'); elk = new ELK(); }
  const back = backEdges(g);
  // spacing is not inherited by nested containers, so every container gets it
  const sp = { 'elk.spacing.nodeNode': '50', 'elk.layered.spacing.nodeNodeBetweenLayers': '80', 'elk.spacing.edgeNode': '30', 'elk.spacing.edgeEdge': '20', 'elk.spacing.nodeSelfLoop': '30', 'elk.layered.spacing.edgeNodeBetweenLayers': '30', 'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX', ...(g.cards || g.kind !== 'flow' && !g.tables ? { 'elk.layered.spacing.edgeEdgeBetweenLayers': '28' } : {}), ...(g.cards ? { 'elk.spacing.portPort': '34', 'elk.spacing.nodeNode': '60' } : {}) };
  const used = new Set([...g.nodes.map((n) => n.group), ...g.edges.flatMap((e) => [e.from, e.to])]);
  const alive = (x) => used.has(x.id) || g.groups.some((c) => c.parent === x.id && alive(c));
  g.groups = g.groups.filter(alive);
  const size = (t, fs) => { const z = measure(t, fs); return { width: z.w, height: z.h }; };
  const box = (x) => {
    const p = [...(PAD[x.look] || [50, 35, 30, 35])], ports = g.nodes.filter((n) => n.style === 'port' && n.group === x.id), min = measure(x.label, 20).w + 50;
    if (ports.length) p[1] = p[3] = Math.max(60, ...ports.map((n) => measure(n.text, 14).w + 45)); // port names sit inside the frame
    return { layoutOptions: { ...sp, 'elk.padding': `[top=${p[0]},left=${p[1]},bottom=${p[2]},right=${p[3]}]`, 'elk.nodeSize.constraints': 'MINIMUM_SIZE', 'elk.nodeSize.minimum': `(${min},90)`, 'elk.spacing.portPort': '40' }, ports: ports.map((n) => ({ id: n.id, width: 16, height: 16, layoutOptions: { 'elk.port.borderOffset': '-8' } })) };
  };
  const kids = (pid) => [
    ...g.groups.filter((x) => x.parent === pid).map((x) => ({ id: x.id, ...box(x), children: kids(x.id) })),
    ...g.nodes.filter((n) => (n.group || null) === pid && n.style !== 'port').map((n) => ({ id: n.id, width: n.w, height: n.h, ...(n.style === 'interface' ? { labels: [{ text: n.text, ...size(n.text, 16) }], layoutOptions: { 'elk.nodeLabels.placement': '[H_CENTER, V_BOTTOM, OUTSIDE]' } } : {}) })),
  ];
  const r = await elk.layout({
    id: 'root',
    layoutOptions: { 'elk.algorithm': 'layered', 'elk.direction': g.dir === 'LR' ? 'RIGHT' : 'DOWN', 'elk.hierarchyHandling': 'INCLUDE_CHILDREN', 'elk.edgeRouting': 'ORTHOGONAL', 'elk.json.shapeCoords': 'ROOT', 'elk.json.edgeCoords': 'ROOT', ...sp },
    children: kids(null),
    edges: g.edges.map((e, i) => {
      const l = labelSize(e), [a, b] = back.has(i) ? [e.to, e.from] : [e.from, e.to];
      return { id: 'e' + i, sources: [a], targets: [b], labels: e.label ? [{ text: e.label, width: l.w + 8, height: l.h + 4, layoutOptions: { 'elk.edgeLabels.inline': String(a !== b) } }] : [] };
    }),
  });
  const pos = {}, es = {};
  (function walk(c) { for (const e of c.edges || []) es[e.id] = e; for (const x of c.children || []) { pos[x.id] = x; for (const q of x.ports || []) pos[q.id] = q; walk(x); } })(r);
  for (const x of [...g.nodes, ...g.groups]) { const p = pos[x.id]; Object.assign(x, { x: p.x, y: p.y, w: p.width, h: p.height }); }
  g.edges.forEach((e, i) => {
    const s = es['e' + i].sections[0];
    e.pts = [s.startPoint, ...(s.bendPoints || []), s.endPoint].map((p) => [p.x, p.y]);
    if (back.has(i)) e.pts.reverse();
    const l = es['e' + i].labels;
    if (e.from === e.to && e.label) e.beside = { x: l[0].x + 4, y: l[0].y + 2 };
  });
}

// ---------------------------------------------------------------- geometry

const shapeOf = (n) => (n.fields || n.attrs || !n.style ? 'rectangle' : ST[n.style].shape || 'rectangle');
const segs = (p) => p.slice(1).map((b, i) => [p[i], b]);

// Layout engines end edges on the bounding box; move the end onto the real outline.
function snap(n, p, q, orthogonal) {
  if (n.style === 'port') return [q[0] < n.x + n.w / 2 ? n.x : n.x + n.w, p[1]];
  if (n.style === 'package' && Math.abs(p[1] - n.y) < 2 && p[0] > n.x + Math.min(60, n.w / 2)) return [p[0], n.y + TAB]; // beside the tab
  const sh = shapeOf(n);
  if (sh === 'rectangle') return p;
  const cx = n.x + n.w / 2, cy = n.y + n.h / 2, a = n.w / 2, b = n.h / 2;
  if (orthogonal) {
    const f = (u) => (sh === 'diamond' ? 1 - Math.min(1, Math.abs(u)) : Math.sqrt(Math.max(0, 1 - u * u)));
    if (Math.abs(p[1] - q[1]) < 1) return [cx + Math.sign(p[0] - cx) * a * f((p[1] - cy) / b), p[1]];
    return [p[0], cy + Math.sign(p[1] - cy) * b * f((p[0] - cx) / a)];
  }
  return outlineToward(sh, cx, cy, a, b, p);
}
// point where the ray centre → p leaves the diamond / ellipse
function outlineToward(sh, cx, cy, a, b, p) {
  const u = (p[0] - cx) / a, v = (p[1] - cy) / b;
  const k = sh === 'diamond' ? Math.abs(u) + Math.abs(v) : Math.hypot(u, v);
  return k ? [cx + (p[0] - cx) / k, cy + (p[1] - cy) / k] : p;
}
// distance (in shape units × size) from a point to the outline — used by the check below
function offOutline(n, p) {
  const u = (p[0] - n.x - n.w / 2) / (n.w / 2), v = (p[1] - n.y - n.h / 2) / (n.h / 2), sh = shapeOf(n);
  const k = sh === 'diamond' ? Math.abs(u) + Math.abs(v) : sh === 'ellipse' ? Math.hypot(u, v) : Math.max(Math.abs(u), Math.abs(v));
  return Math.abs(k - 1) * Math.min(n.w, n.h) / 2;
}

const crosses = (a, b, c, d) => {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};
function segHits([a, b], r, m = 3) {
  let t0 = 0, t1 = 1;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - r.x - m], [dx, r.x + r.w - m - a[0]], [-dy, a[1] - r.y - m], [dy, r.y + r.h - m - a[1]]]) {
    if (p === 0) { if (q < 0) return false; } else if (p < 0) t0 = Math.max(t0, q / p); else t1 = Math.min(t1, q / p);
  }
  return t0 < t1;
}

// Excalidraw centres a label on the middle point (odd count) or the middle segment (even count).
const labelBox = (e) => { const z = labelSize(e), q = e.beside ? [e.beside.x + z.w / 2, e.beside.y + z.h / 2] : labelAt(e.pts); return { x: q[0] - z.w / 2, y: q[1] - z.h / 2, w: z.w, h: z.h }; };
const labelAt = (p) => { const k = p.length >> 1; return p.length % 2 ? p[k] : [(p[k - 1][0] + p[k][0]) / 2, (p[k - 1][1] + p[k][1]) / 2]; };
function labelHit(g, e, [mx, my]) {
  const z = labelSize(e), b = { x: mx - z.w / 2 - 4, y: my - z.h / 2 - 2, w: z.w + 8, h: z.h + 4 };
  return g.nodes.some((n) => intersects(b, n) || (n.lab && intersects(b, n.lab))) || g.groups.some((x) => intersects(b, x) && !contains(x, b)) || g.edges.some((o) => o !== e && (segs(o.pts).some((s) => segHits(s, b)) || (o.label && intersects(b, labelBox(o)))));
}
// Choose the free spot nearest the middle of the path and make it the path's middle point.
function placeLabel(g, e) {
  if (!labelHit(g, e, labelAt(e.pts)) && e.pts.length === 2) return;
  const p = e.pts, len = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]), total = segs(p).reduce((s, x) => s + len(x), 0);
  let best = null;
  for (let k = 1; k < 40; k++) {
    let d = (total * k) / 40;
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], l = len([a, b]);
      if (d > l) { d -= l; continue; }
      if (!l) break;
      const q = [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l];
      const cost = Math.abs(k - 20) + (Math.abs(a[1] - b[1]) < 1 ? 0 : 15); // prefer horizontal runs
      if ((!best || cost < best.cost) && !labelHit(g, e, q)) best = { cost, i, q };
      break;
    }
  }
  if (!best) return;
  const left = p.slice(0, best.i), right = p.slice(best.i), diff = right.length - left.length;
  const between = (a, b, n) => Array.from({ length: n }, (_, i) => [a[0] + ((b[0] - a[0]) * (i + 1)) / (n + 1), a[1] + ((b[1] - a[1]) * (i + 1)) / (n + 1)]);
  e.pts = [...left, ...(diff > 0 ? between(left[left.length - 1], best.q, diff) : []), best.q, ...(diff < 0 ? between(best.q, right[0], -diff) : []), ...right];
}

// Slide a container's name along its top edge to where no arrow runs through it
function titleSpot(g, x) {
  if (!x.label || x.look === 'class') return;
  const z = measure(x.label, 18), free = (lx) => !g.edges.some((e) => segs(e.pts).some((s) => segHits(s, { x: x.x + lx + 4, y: x.y, w: z.w + 16, h: 34 }, 0)));
  for (let lx = 0; lx + z.w + 30 < x.w; lx += 20) if (free(lx)) { x.lx = lx; return; }
}

// UML multiplicities sit beside the line, next to the class they count
function placeCards(g, e) {
  const p = e.pts, k = p.length - 1;
  e.cards = [];
  for (const [text, a, b, head] of [[e.cardFrom, p[0], p[1], e.startHead], [e.cardTo, p[k], p[k - 1], e.endHead]]) {
    if (!text) continue;
    const z = measure(text, 14), vert = Math.abs(a[0] - b[0]) < 1, d = vert ? Math.sign(b[1] - a[1]) : Math.sign(b[0] - a[0]);
    const lab = e.label && labelSize(e), m = lab && labelAt(p), busy = [...(lab ? [{ x: m[0] - lab.w / 2, y: m[1] - lab.h / 2, ...lab }] : []), ...g.edges.flatMap((o) => o.cards || [])];
    const spots = [1, -1].flatMap((s) => [head ? 20 : 6, 4, 34].map((off) => (vert
      ? { x: a[0] + (s > 0 ? 8 : -8 - z.w), y: d > 0 ? a[1] + off : a[1] - off - z.h }
      : { x: d > 0 ? a[0] + off : a[0] - off - z.w, y: a[1] + (s > 0 ? -z.h - 4 : 4) })));
    const cost = (c) => { const b2 = { ...c, w: z.w, h: z.h }; return g.nodes.filter((n) => intersects(b2, n)).length + busy.filter((n) => intersects(b2, n)).length + g.edges.filter((o) => segs(o.pts).some((s) => segHits(s, b2, 0))).length; };
    const best = spots.map((c) => [cost(c), c]).sort((x, y) => x[0] - y[0])[0];
    e.cards.push({ text, ...best[1], w: z.w, h: z.h, hit: best[0] > 0 });
  }
}

function check(g) {
  if (g.kind === 'sequence') return SEQ.checkSequence(g);
  if (isMatrix(g)) return {};
  if (g.check) return g.check();
  const r = { overlap: 0, through: 0, cross: 0, label: 0, detached: 0 };
  const N = g.nodes, by = Object.fromEntries([...N, ...g.groups].map((n) => [n.id, n]));
  N.forEach((a, i) => N.slice(i + 1).forEach((b) => { if (intersects(a, b)) r.overlap++; }));
  g.edges.forEach((e, i) => {
    const s = segs(e.pts);
    for (const n of N) if (n.id !== e.from && n.id !== e.to && s.some((x) => segHits(x, n))) r.through++;
    if (offOutline(by[e.from], e.pts[0]) > (by[e.from].style === 'package' ? TAB + 1 : 6)) r.detached++;
    if (offOutline(by[e.to], e.pts[e.pts.length - 1]) > (by[e.to].style === 'package' ? TAB + 1 : 6)) r.detached++;
    if (e.label) { const b = labelBox(e); if (labelHit(g, e, [b.x + b.w / 2, b.y + b.h / 2])) r.label++; }
    r.label += (e.cards || []).filter((c) => c.hit).length;
    for (const f of g.edges.slice(i + 1)) if (s.some((x) => segs(f.pts).some((y) => crosses(...x, ...y)))) r.cross++;
  });
  return r;
}
const WARN = { overlap: '個方塊重疊', through: '條箭頭穿過方塊', cross: '處箭頭交叉', label: '個標籤碰到其他東西', detached: '個箭頭沒貼齊圖形', overflow: '段文字超出方塊' };
const warnings = (c) => Object.entries(WARN).filter(([k]) => c[k]).map(([k, t]) => `${c[k]} ${t}`);

// ---------------------------------------------------------------- build & write

const HEADS = { one: 'crowfoot_one', zero_one: 'crowfoot_one', many: 'crowfoot_one_or_many', zero_many: 'crowfoot_many' };

function build(S, g, ox, oy) {
  const orthogonal = g.engine !== 'dagre';
  const fid = S.frame(g.title || '圖', ox, oy, 10, 10).id, els = {};
  if (g.kind === 'sequence') { const z = SEQ.buildSequence(S, g, ox, oy, fid); footer(S, g, fid, ox + z.left, oy + z.bottom + 40); return; }
  if (isMatrix(g)) { const z = drawTable(S, g.rows, g.em, ox, oy, fid); footer(S, g, fid, ox, oy + z.H + 40); return; }
  if (g.build) { const z = g.build(S, ox, oy, fid); footer(S, g, fid, ox + (z.left || 0), oy + z.bottom + 40); return; }
  for (const x of g.groups) {
    els[x.id] = drawGroup(S, g, x, ox + x.x, oy + x.y, fid);
  }
  for (const n of g.nodes) {
    const x = ox + n.x, y = oy + n.y;
    if (symbolOf(n) || n.rich) { els[n.id] = drawSymbol(S, n, x, y, fid); continue; }
    if (n.attrs) { els[n.id] = card(S, n, x, y, g.kind, fid); continue; }
    if (n.style === 'final') {
      els[n.id] = S.box(null, x, y, n.w, n.h, { ...ST.final, frameId: fid });
      const dot = S.box(null, x + 7, y + 7, n.w - 14, n.h - 14, { ...ST.initial, frameId: fid });
      dot.groupIds = els[n.id].groupIds = ['end-' + dot.id]; continue;
    }
    if (!n.fields) { els[n.id] = S.box(n.text || null, x, y, n.w, n.h, { ...ST[n.style], fontSize: 20, align: 'center', frameId: fid }); continue; }
    // table: outline + header + field list, grouped so it moves as one
    const before = S.els.length, o = { stroke: '#495057', square: true, frameId: fid };
    els[n.id] = S.box(null, x, y, n.w, n.h, { ...o, bg: '#ffffff' });
    S.box(n.text, x, y, n.w, HEAD_H, { ...o, bg: '#e7f5ff', fontSize: 20 });
    if (n.fields.length) S.text(fieldText(n), x + 14, y + HEAD_H + 10, { fontSize: FIELD_FS, frameId: fid });
    for (const e of S.els.slice(before)) e.groupIds = ['tbl-' + els[n.id].id];
  }
  for (const e of g.edges) {
    const p = e.pts.map((q) => [ox + q[0], oy + q[1]]);
    const ar = S.arrow(els[e.from], els[e.to], {
      label: e.beside ? undefined : e.label, fromPoint: p[0], toPoint: p[p.length - 1], via: p.slice(1, -1), route: orthogonal ? 'orthogonal' : undefined, frameId: fid,
      dashed: e.dashed, color: e.color || (e.dashed && g.kind === 'flow' ? '#d9480f' : undefined),
      ...('startHead' in e ? { startArrowhead: e.startHead, endArrowhead: e.endHead } : {}),
      ...(e.toCard ? { startArrowhead: HEADS[e.fromCard], endArrowhead: HEADS[e.toCard] } : {}),
    });
    if (orthogonal) ar.roundness = null;
    if (e.beside) S.text(e.label, ox + e.beside.x, oy + e.beside.y, { fontSize: 14, frameId: fid });
    else if (e.label) { const q = labelAt(p), t = S.byId(ar.boundElements[0].id); t.x = q[0] - t.width / 2; t.y = q[1] - t.height / 2; }
    for (const c of e.cards || []) S.text(c.text, ox + c.x, oy + c.y, { fontSize: 14, frameId: fid });
  }
  // legend and findings under the drawing
  const all = [...g.nodes, ...g.groups, ...g.edges.flatMap((e) => e.pts.map(([x, y]) => ({ x, y, w: 0, h: 0 })))];
  const left = ox + Math.min(...all.map((b) => b.x));
  let low = oy + Math.max(...all.map((b) => b.y + b.h), ...g.nodes.filter((n) => n.lab).map((n) => n.lab.y + n.lab.h)) + 50;
  if (g.table) low += drawTable(S, g.table.rows, g.table.em, left, low, fid).H + 40;
  footer(S, g, fid, left, low);
}
function footer(S, g, fid, x, y) {
  for (const [head, list, style] of [['圖例', [...(g.notes || []), ...legend(g)], 'note'], ['注意', g.alerts || [], 'warning']]) {
    if (!list.length) continue;
    const text = `${head}\n${list.map((t) => '• ' + t).join('\n')}`, z = measure(text, 16);
    S.box(text, x, y, z.w + 40, z.h + 30, { ...ST[style], fontSize: 16, align: 'left', frameId: fid });
    x += z.w + 80;
  }
  S.fitFrame(S.byId(fid), 40);
}
// Class, object or state with compartments: outline, title bar, then one block per compartment, moving as one.
const HEAD_BG = [[/interface|介面/i, '#f3f0ff'], [/abstract|抽象/i, '#f1f3f5'], [/enum|列舉/i, '#fff4e6'], [/metaclass/i, '#f1f3f5'], [/stereotype/i, '#fff0f6'], [/external|外部/i, '#f8f9fa'], [/・部署$/, '#ffe3e3'], [/可重用/, '#f3f0ff']];
function card(S, n, x, y, kind, frameId) {
  const at = S.els.length, o = { stroke: n.round ? ST[n.style].stroke : '#495057', square: !n.round, frameId }, hh = cardHead(n), color = o.stroke;
  const box = S.box(null, x, y, n.w, n.h, { ...o, bg: n.round ? ST[n.style].bg : '#ffffff' });
  if (!n.round) S.box(null, x, y, n.w, hh, { ...o, bg: (HEAD_BG.find(([re]) => re.test(n.stereo)) || [0, '#e7f5ff'])[1] });
  const mid = (t, ty, fontSize) => { const e = S.text(t, x, ty, { fontSize, align: 'center', frameId }); e.x = x + (n.w - e.width) / 2; return e; };
  if (n.stereo) mid(stereoOf(n), y + 6, 14);
  const name = mid(n.text, y + hh - 33, 20);
  if (kind === 'object') S.line([[name.x, name.y + 26], [name.x + name.width, name.y + 26]], { frameId, color: '#1e1e1e' });
  let cy = y + hh;
  cardParts(n).forEach((t, i) => {
    if (i || n.round) S.line([[x, cy], [x + n.w, cy]], { color, frameId });
    cy += S.text(t, x + 14, cy + 10, { fontSize: CARD_FS, frameId }).height + 20;
  });
  for (const e of S.els.slice(at)) { e.groupIds = ['card-' + box.id]; if (e.type === 'line') e.roundness = null; }
  return box;
}
function legend(g) {
  const has = (s) => g.nodes.some((n) => n.style === s);
  if (g.tables) return ['PK 主鍵／FK 外鍵／UQ 唯一／型別後的 ? 可為空', '線上的 1 : N 依線的方向讀，0..1 表示可以沒有'].slice(0, g.edges.length ? 2 : 1);
  return has('cacheop') && has('dbop') ? ['橘色：快取操作', '青色：資料庫操作'] : [];
}

// The plugin reads the plain-text index too (search, links); blank drawings do not have the section yet.
function ensureTextSection(doc) {
  if (!doc.src.includes('## Text Elements\n')) doc.src = doc.src.replace('## Drawing\n', () => '# Excalidraw Data\n\n## Text Elements\n%%\n## Drawing\n');
}

function commit(doc, file) {
  const out = L.serialize(doc);
  let backup = null;
  if (doc.isNew) fs.writeFileSync(file, out, { flag: 'wx' });
  else {
    if (L.hashFile(file) !== doc.hash) throw new Error('檔案剛剛被改過，所以沒有寫入，請再試一次');
    fs.mkdirSync(L.BACKUP_DIR, { recursive: true });
    backup = path.join(L.BACKUP_DIR, `${path.basename(file)}.${new Date().toISOString().replace(/[:.]/g, '-')}.bak`);
    fs.copyFileSync(file, backup);
    fs.writeFileSync(file, out);
  }
  if (L.load(file).hash !== L.sha256(Buffer.from(out, 'utf8'))) {
    if (backup) fs.copyFileSync(backup, file);
    throw new Error('寫入後驗證失敗，已還原成原本的檔案');
  }
  fs.mkdirSync(L.SNAPSHOT_DIR, { recursive: true });
  fs.copyFileSync(file, L.snapshotPathFor(file));
  return backup;
}

const open = (file) => {
  if (!file.endsWith('.excalidraw.md')) throw new Error('檔名要以 .excalidraw.md 結尾');
  if (fs.existsSync(file)) return L.load(file);
  if (!fs.existsSync(path.dirname(file))) throw new Error(`資料夾不存在：${path.dirname(file)}`);
  return L.create(file);
};

const LANES = /^(swimlane|bpmn)$/;
const CARD_TEXT = { one: '1', zero_one: '0..1', many: '1..N', zero_many: 'N' };
async function layoutGraph(g) {
  await arrange(g);
  // dagre sometimes runs an arrow through a box; ELK routes around them
  if (g.engine === 'dagre') {
    const bad = (c) => c.through + c.overlap + c.label + c.detached, c = check(g);
    if (bad(c)) { const h = await arrange({ ...g, nodes: g.nodes.map((n) => ({ ...n })), edges: g.edges.map((e) => ({ ...e })), engine: 'elk' }); if (bad(check(h)) < bad(c)) Object.assign(g, h); }
  }
  return g;
}
async function arrange(g) {
  if (g.tables) for (const e of g.edges) e.label = [e.label, `${CARD_TEXT[e.fromCard]} : ${CARD_TEXT[e.toCard]}`].filter(Boolean).join('\n');
  if (g.kind === 'sequence') return SEQ.layoutSequence(g);
  if (isMatrix(g)) return g;
  if (g.layout) { g.layout(); return g; }
  if (g.cards || !/^(flow|er|state)$/.test(g.kind)) for (const e of g.edges) if (e.label && !e.msgs) e.label = wrap(e.label, 12);
  for (const n of g.nodes) Object.assign(n, { lr: g.dir === 'LR' }, sizeOf(n));
  // dagre is quicker to load; nested groups and tables need ELK (hierarchy, right-angle routing)
  g.engine = g.engine || (g.groups.length || g.tables || g.cards || g.kind !== 'flow' ? 'elk' : 'dagre');
  if (LANES.test(g.kind)) { g.engine = 'lanes'; require('./lanes').layoutLanes(g, backEdges(g)); } else if (g.engine === 'elk') await layoutElk(g); else layoutDagre(g);
  const by = Object.fromEntries([...g.nodes, ...g.groups].map((n) => [n.id, n]));
  for (const n of g.nodes) { // names next to the shape instead of inside it
    if (n.style === 'interface') { const z = measure(n.text, 16); n.lab = { x: n.x + n.w / 2 - z.w / 2, y: n.y + n.h + 6, ...z }; }
    if (n.style === 'port') { const z = measure(n.text, 14), left = n.x + 8 < by[n.group].x + by[n.group].w / 2; n.lab = { x: left ? n.x + 22 : n.x - 6 - z.w, y: n.y - 14, ...z }; }
  }
  for (const e of g.edges) {
    const p = e.pts, k = p.length - 1, ortho = g.engine !== 'dagre', a = snap(by[e.from], p[0], p[1], ortho), b = snap(by[e.to], p[k], p[k - 1], ortho);
    p[0] = a; p[k] = b;
  }
  if (g.engine === 'elk') for (const x of g.groups) titleSpot(g, x);
  if (g.engine !== 'dagre') for (const e of g.edges) if (e.label && !e.beside) placeLabel(g, e);
  require('./graphs').pointMessages(g);
  for (const e of g.edges) placeCards(g, e);
  return g;
}

// source: short syntax string, or an already parsed graph
async function draw(file, source) {
  const g = await layoutGraph(typeof source === 'string' ? parse(source) : source);
  const checks = check(g);
  // load → build → write runs without awaiting, so nothing can interleave
  const doc = open(file), S = new Scene(doc), b = S.bounds();
  build(S, g, b ? b.x + 40 : 0, b ? b.y + b.h + 150 : 0);
  ensureTextSection(doc);
  const backup = commit(doc, file);
  checks.overflow = S.warnings.length;
  return { nodes: g.size ? g.size[0] : g.nodes.filter((n) => n.text).length + (g.kind === 'deployment' || g.kind === 'package' ? g.groups.length : 0), edges: g.size ? g.size[1] : g.edges.length, title: g.title, unit: g.unit, checks, warnings: warnings(checks), backup };
}

// labels may have been wrapped when drawn
const flat = (s) => s.replace(/\s+/g, '');
function findLabel(S, label) {
  const hits = S.live().filter((e) => e.type === 'text' && flat(e.text) === flat(label));
  return hits.length === 1 ? hits[0] : S.findText({ find: label });
}
function edit(file, from, to) {
  if (!fs.existsSync(file)) throw new Error('找不到這張圖');
  const doc = open(file), S = new Scene(doc), t = findLabel(S, from);
  const c = t.containerId && S.byId(t.containerId);
  S.setText(t, to);
  if (c && c.type !== 'arrow') {
    const z = Scene.autoSize(to, t.fontSize, c.type);
    if (z.w > c.width || z.h > c.height) {
      const fx = Math.max(1, z.w / c.width), fy = Math.max(1, z.h / c.height), { x, y } = c, gid = (c.groupIds || []).find((i) => i.startsWith('sym-'));
      S.resize(c, { w: c.width * fx, h: c.height * fy });
      // a symbol's lines grow with its box
      if (gid) for (const e of S.live()) if (e !== c && e !== t && e.groupIds.includes(gid)) { e.x = x + (e.x - x) * fx; e.y = y + (e.y - y) * fy; if (e.type !== 'text') { e.width *= fx; e.height *= fy; } if (e.points) e.points = e.points.map((q) => [q[0] * fx, q[1] * fy]); S.bump(e); }
    }
  }
  ensureTextSection(doc);
  return { edited: true, warnings: [], backup: commit(doc, file) };
}

module.exports = { draw, edit, flat, backEdges, layoutGraph, check, outlineToward };

if (require.main === module) {
  (async () => {
    const [file, a, from, to] = process.argv.slice(2);
    if (!file) throw new Error('usage: node draw.js "<file.excalidraw.md>" [source file | --edit old new] < diagram.txt');
    let r;
    if (a === '--edit') r = edit(path.resolve(file), from, to);
    else r = await draw(path.resolve(file), a ? require('./importers').importFile(path.resolve(a)) : fs.readFileSync(0, 'utf8'));
    console.log(`${r.edited ? 'edited' : `ok: ${r.nodes} nodes, ${r.edges} edges`}${r.warnings.length ? ' | 注意：' + r.warnings.join('、') : ' | checks clean'}${r.backup ? ` | restore: cp "${r.backup}" "${path.resolve(file)}"` : ''}`);
  })().catch((e) => { console.error('ERROR: ' + e.message.split('\n')[0]); process.exit(1); });
}
