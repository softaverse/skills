// Reads a drawing back as things and arrows, whoever drew it, plus the marks the user left with the 「標注修改」 script.
'use strict';
const { bbox, contains, intersects } = require('./lib');

const union = (bs) => { const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y)); return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y }; };
const markOf = (e) => e.customData && e.customData.exMark;
const SHAPES = /^(rectangle|ellipse|diamond|image|embeddable|iframe)$/;
const LINES = /^(arrow|line|freedraw)$/;
const flat = (s) => String(s).replace(/\s+/g, '');
const dist = (p, b) => Math.hypot(Math.max(b.x - p[0], 0, p[0] - b.x - b.w), Math.max(b.y - p[1], 0, p[1] - b.y - b.h));
const ends = (a) => [a.points[0], a.points[a.points.length - 1]].map((p) => [a.x + p[0], a.y + p[1]]);

// The lid of a cylinder and the like: a shape without text that sits on one with text, as wide (or as high) and clearly thinner.
// Returns a function: shape → the shape it belongs to, or null. Judged by place and size, whoever drew it.
function lids(els) {
  const texts = els.filter((e) => e.type === 'text'), shapes = els.filter((e) => SHAPES.test(e.type)), like = (a, b) => Math.abs(a - b) <= 0.15 * Math.max(a, b);
  const named = new Set(shapes.filter((e) => texts.some((t) => t.containerId === e.id || (!t.containerId && contains(bbox(e), bbox(t)) && (t.groupIds || []).some((g) => (e.groupIds || []).includes(g))))));
  const grown = (b) => ({ x: b.x - 3, y: b.y - 3, w: b.w + 6, h: b.h + 6 });
  const of = new Map();
  for (const e of shapes) {
    if (named.has(e) || !(e.groupIds || []).length) continue;
    const host = shapes.find((o) => named.has(o) && (o.groupIds || []).some((g) => e.groupIds.includes(g)) && intersects(grown(bbox(o)), bbox(e))
      && ((like(e.width, o.width) && Math.abs(e.x - o.x) <= 0.15 * o.width && e.height <= 0.6 * o.height) || (like(e.height, o.height) && Math.abs(e.y - o.y) <= 0.15 * o.height && e.width <= 0.6 * o.width)));
    if (host) of.set(e, host);
  }
  return (e) => of.get(e) || null;
}

// A thing (unit) is a shape with its text and everything grouped with it: box, cylinder, stick figure, class card.
function read(S) {
  const els = S.live().filter((e) => !markOf(e)), by = new Map(els.map((e) => [e.id, e]));
  const groups = new Map(), host = lids(els);
  for (const e of els) for (const g of e.groupIds || []) (groups.get(g) || groups.set(g, []).get(g)).push(e);
  // a group is one thing unless it holds several separate shapes that have their own text or arrows
  const single = new Map([...groups].map(([g, list]) => {
    const own = list.filter((e) => SHAPES.test(e.type) && (e.boundElements || []).length && !list.includes(host(e))), top = own.filter((e) => !own.some((o) => o !== e && contains(bbox(o), bbox(e)) && (o.width * o.height > e.width * e.height)));
    return [g, top.length <= 1 && !list.some((e) => e.type === 'arrow')];
  }));
  const units = new Map(), unitOf = new Map();
  for (const e of els) {
    if (e.type === 'frame' || e.type === 'arrow') continue;
    if (e.containerId && (by.get(e.containerId) || {}).type === 'arrow') continue;
    const g = [...(e.groupIds || [])].reverse().find((x) => single.get(x)), box = e.containerId && by.get(e.containerId);
    const hg = box && [...(box.groupIds || [])].reverse().find((x) => single.get(x));
    const key = g || hg || (box ? box.id : e.id);
    if (!units.has(key)) units.set(key, { key, parts: [] });
    units.get(key).parts.push(e); unitOf.set(e.id, units.get(key));
  }
  for (const u of units.values()) {
    const shapes = u.parts.filter((e) => SHAPES.test(e.type)), area = (e) => e.width * e.height;
    const bound = [...new Set(shapes.filter((e) => (e.boundElements || []).some((b) => b.type === 'arrow')).map((e) => (shapes.includes(host(e)) ? host(e) : e)))];
    u.main = (bound.length ? bound : shapes).sort((a, b) => area(b) - area(a))[0] || u.parts[0];
    u.texts = u.parts.filter((e) => e.type === 'text').sort((a, b) => a.y - b.y || a.x - b.x);
    u.id = u.main.id;
    u.kind = SHAPES.test(u.main.type) ? 'box' : u.main.type;
  }
  const list = [...units.values()];
  const M = { S, units: list, unitOf, box: (u) => bbox(u.main), full: (u) => union(u.parts.map(bbox)) };
  // boundaries: shapes with other things inside; a loose text inside, at the top, is their title
  for (const u of list) {
    if (u.kind !== 'box') { u.holds = []; continue; }
    const b = M.box(u); u.holds = list.filter((v) => v !== u && contains(b, M.full(v)));
    if (u.texts.length || !u.holds.length) continue;
    const t = u.holds.filter((v) => v.kind === 'text' && v.main.y - b.y < 60).sort((p, q) => p.main.y - q.main.y)[0];
    if (t) u.title = t;
  }
  for (const u of list) { u.area = u.holds.some((v) => v !== u.title && v.kind === 'box'); if (u.kind === 'box' && !u.area && u.title) { u.parts.push(u.title.main); u.texts.push(u.title.main); u.title.gone = true; unitOf.set(u.title.main.id, u); u.title = null; } }
  M.units = list.filter((u) => !u.gone);
  for (const u of M.units) u.holds = u.holds.filter((v) => !v.gone);
  for (const u of M.units) u.label = (u.title ? [u.title.main] : u.texts).map((t) => t.originalText || t.text).join('\n');
  M.labelOf = (a) => { const t = (a.boundElements || []).map((b) => by.get(b.id) || S.byId(b.id)).find((e) => e && e.type === 'text' && !e.isDeleted); return t || null; };
  const solid = M.units.filter((u) => u.kind === 'box' || u.kind === 'text');
  M.edges = els.filter((e) => e.type === 'arrow').map((a) => {
    const [p, q] = ends(a), at = (bind, pt) => {
      if (bind && unitOf.has(bind.elementId)) return [unitOf.get(bind.elementId), false];
      const near = solid.filter((u) => !u.area && dist(pt, M.full(u)) < 14).sort((x, y) => dist(pt, M.full(x)) - dist(pt, M.full(y)))[0];
      return [near || null, !!near];
    };
    const [from, g1] = at(a.startBinding, p), [to, g2] = at(a.endBinding, q);
    return { a, from, to, guess: g1 || g2, label: M.labelOf(a) };
  });
  M.frames = els.filter((e) => e.type === 'frame');
  fixedAreas(M, els);
  return M;
}

// Sequence diagrams and tables: positions carry meaning there, so only words and looks may change.
function fixedAreas(M, els) {
  const lifelines = els.filter((e) => e.type === 'line' && Math.abs(e.width) < 3 && e.height > 150), on = (x, y) => lifelines.find((l) => Math.abs(l.x - x) < 14 && y >= l.y - 5 && y <= l.y + l.height + 5);
  const calls = els.filter((e) => e.type === 'arrow').map((a) => { const [p, q] = ends(a), l = on(...p), m = on(...q); return l && m && l !== m ? [a, l, m] : null; }).filter(Boolean);
  M.fixed = [];
  if (calls.length > 1) {
    const b = union([...new Set(calls.flatMap((c) => [c[1], c[2]]))].map(bbox));
    M.fixed.push({ kind: 'sequence diagram', x: b.x - 90, y: b.y - 110, w: b.w + 180, h: b.h + 170 });
  }
  const cells = M.units.filter((u) => u.main.type === 'rectangle' && !u.area).map((u) => ({ u, b: M.box(u) })), near = (a, b) => Math.abs(a - b) < 2;
  const inGrid = cells.filter(({ b }) => cells.some((c) => near(c.b.y, b.y) && near(c.b.h, b.h) && (near(c.b.x, b.x + b.w) || near(b.x, c.b.x + c.b.w))) && cells.some((c) => near(c.b.x, b.x) && near(c.b.w, b.w) && (near(c.b.y, b.y + b.h) || near(b.y, c.b.y + c.b.h))));
  if (inGrid.length > 3) M.fixed.push(...inGrid.map(({ b }) => ({ kind: 'table', ...b })));
  M.fixedAt = (b) => (M.fixed.find((f) => intersects(f, b) && contains({ x: f.x - 5, y: f.y - 5, w: f.w + 10, h: f.h + 10 }, b)) || {}).kind;
}

function marks(S) {
  const M = read(S), all = new Map(), out = [];
  for (const e of S.live()) {
    const m = markOf(e); if (!m) continue;
    const key = m.id + '|' + ((e.groupIds || []).slice(-1)[0] || ''); // a copied mark keeps its id but gets a new group
    if (!all.has(key)) all.set(key, { n: m.n, parts: [], targets: [] });
    const k = all.get(key); k.parts.push(e);
    if (m.targets) k.targets = m.targets;
    if (e.type === 'text') k.text = (e.originalText || e.text).replace(/^\s*(?:[\u2460-\u2473]|\(\d+\))\s*/, '').trim();
  }
  for (const k of all.values()) {
    const seen = new Set(); k.hits = []; k.missing = [];
    for (const t of k.targets) {
      let e = S.byId(t.id);
      if (!e || e.isDeleted) { k.missing.push(t); continue; }
      const moved = Math.hypot(e.x - t.x, e.y - t.y) > 20;
      const u = M.unitOf.get(e.id) || null, edge = e.type === 'arrow' ? M.edges.find((x) => x.a === e) : null, id = u ? u.id : e.id;
      if (seen.has(id)) continue; seen.add(id);
      k.hits.push({ e, u, edge, moved });
    }
    out.push(k);
  }
  return { M, list: out.sort((a, b) => a.n - b.n) };
}

module.exports = { read, lids, marks, markOf, union, flat, dist, ends, SHAPES, LINES };
