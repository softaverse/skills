// UML timing diagram: one lifeline per object, its states as levels, all on one time axis drawn to scale.
'use strict';
const { lines } = require('./dsl');
const { measure, wrap, intersects } = require('./lib');

const STEP = 34, GAP = 64, FS = 16, SFS = 14, RED = '#e03131';
const COLORS = ['#1971c2', '#2f9e44', '#e8590c', '#5f3dc4', '#c2255c', '#0c8599'];
const r3 = (x) => Math.round(x * 1000) / 1000;
const OPS = { '<=': (a, b) => a <= b, '<': (a, b) => a < b, '>=': (a, b) => a >= b, '>': (a, b) => a > b, '=': (a, b) => a === b };

function parse(src) {
  const g = { kind: 'timing', title: '', rows: null, nodes: [], edges: [], groups: [], notes: [], alerts: [], limits: [], unitOf: '', ordered: false, unit: ['個對象', '個觸發'] };
  const todo = [];
  let stop = null;
  for (const l of lines(src)) {
    let m;
    if ((m = l.match(/^(?:timingDiagram|title)\s*(.*)$/))) g.title = m[1] || g.title;
    else if ((m = l.match(/^#(!)?\s*(.+)$/))) (m[1] ? g.alerts : g.notes).push(m[2]);
    else if ((m = l.match(/^單位[\s:：|]*(.*)$/))) { g.unitOf = m[1].trim(); if (/^(無|順序|沒有|)$/.test(g.unitOf)) { g.ordered = true; g.unitOf = ''; } }
    else if ((m = l.match(/^結束[\s:：|]*(-?[\d.]+)/))) stop = +m[1];
    else if ((m = l.match(/^觸發\s+(.+?)\s*[>＞→]\s*([^|]+?)\s*\|\s*(-?[\d.]+)(?:\s*[-~～]\s*([\d.]+))?[^|]*(?:\|\s*(.*))?$/))) todo.push({ from: m[1], to: m[2], t0: +m[3], t1: m[4] ? +m[4] : +m[3], text: m[5] || '' });
    else if ((m = l.match(/^限制\s+(-?[\d.]+)[^\d|]*?\s*[-~～]\s*([\d.]+)[^|]*\|\s*(.*?)\s*(?:\|\s*(.*))?$/))) {
      const c = m[3].replace(/≤|＜=|不超過|最多/, '<=').replace(/≥|至少/, '>=').match(/^(<=|>=|<|>|=)?\s*([\d.]+)?/);
      g.limits.push({ t0: +m[1], t1: +m[2], op: c[1] || '<=', max: c[2] ? +c[2] : null, rule: m[3], text: m[4] || '' });
    } else if (l.includes('|')) {
      const [name, ...cells] = l.split('|').map((x) => x.trim()).filter(Boolean);
      const pts = cells.map((c) => { const k = c.match(/^(-?[\d.]+)\s*[a-zA-Zμ秒毫分時]*?[\s:：]+(.+)$/) || c.match(/^(-?[\d.]+)\s*(.+)$/); if (!k) throw new Error(`看不懂「${c}」，要寫成「時間 狀態」`); return { t: +k[1], s: k[2].trim() }; }).sort((a, b) => a.t - b.t);
      if (!pts.length) throw new Error(`「${name}」沒有任何狀態`);
      g.nodes.push({ id: 'n' + g.nodes.length, text: name, pts: pts.filter((p, i) => !i || p.s !== pts[i - 1].s) });
    } else throw new Error(`看不懂這一行：${l}`);
  }
  if (!g.nodes.length) throw new Error('時序圖要有至少一個對象和它的狀態');
  for (const e of todo) {
    const f = (t) => g.nodes.find((n) => n.text === t.trim()), a = f(e.from), b = f(e.to);
    if (a && b && a !== b) g.edges.push({ ...e, a, b, from: a.id, to: b.id }); else g.alerts.push(`觸發「${e.from} → ${e.to}」的對象不在圖上`);
  }
  const ts = [...g.nodes.flatMap((n) => n.pts.map((p) => p.t)), ...g.edges.flatMap((e) => [e.t0, e.t1]), ...g.limits.flatMap((l) => [l.t0, l.t1])];
  g.t0 = Math.min(...ts); g.t1 = Math.max(...ts);
  const span = g.t1 - g.t0 || 1;
  g.t1 = stop != null && stop > g.t1 ? stop : g.t1 + span * (stop === g.t1 && !g.nodes.some((n) => n.pts[n.pts.length - 1].t >= stop) ? 0 : 0.12); // a change at the very end still shows
  g.times = [...new Set([...ts, ...(stop != null ? [stop] : [])])].sort((a, b) => a - b);
  for (const l of g.limits) {
    l.real = r3(l.t1 - l.t0); l.bad = !g.ordered && l.max != null && !OPS[l.op](l.real, l.max);
    const rule = `${{ '<=': '≤', '>=': '≥' }[l.op] || l.op} ${l.max} ${g.unitOf}`.trim();
    l.label = `${l.text ? l.text + ' ' : ''}{${l.max == null ? l.rule : rule}}${g.ordered || l.max == null ? '' : `，實際 ${l.real} ${g.unitOf}`.trimEnd()}`;
    if (l.bad) g.alerts.push(`${l.text || `${l.t0}–${l.t1}`}超過限制：要 ${rule}，實際 ${l.real} ${g.unitOf}`.trim());
  }
  if (g.ordered) g.notes.push('沒有說時間，只表示先後順序，未按比例'); else g.notes.push(`橫軸按比例${g.unitOf ? `，單位：${g.unitOf}` : ''}`);
  if (g.nodes.length) g.notes.push('線的高低是狀態，轉折的地方就是狀態改變');
  g.rows = undefined; g.size = [g.nodes.length, g.edges.length];
  g.layout = () => layout(g);
  g.check = () => check(g);
  g.build = (S, ox, oy, fid) => build(S, g, ox, oy, fid);
  return g;
}

function layout(g) {
  const T = g.times, gaps = T.slice(1).map((t, i) => t - T[i]), span = g.t1 - g.t0;
  // to scale, but the shortest step stays visible
  const k = g.ordered ? 110 : Math.min(Math.max(900 / span, 46 / Math.min(...(gaps.length ? gaps : [span]))), 2400 / span);
  for (const n of g.nodes) {
    n.states = [...new Set(n.pts.map((p) => p.s))];
    n.name = wrap(n.text, 8); n.nz = measure(n.name, 20);
    n.sw = Math.max(...n.states.map((s) => measure(s, SFS).w));
  }
  const nameW = Math.max(...g.nodes.map((n) => n.nz.w)) + 30, sw = Math.max(...g.nodes.map((n) => n.sw)) + 24;
  g.left = nameW + sw; g.W = g.left + span * k + 30; g.nameW = nameW;
  const X = (t) => g.left + 10 + (t - g.t0) * k;
  let y = 0;
  for (const n of g.nodes) {
    n.y = y; n.h = Math.max((n.states.length - 1) * STEP + 44, n.nz.h + 20, 64);
    const base = y + n.h / 2 + ((n.states.length - 1) * STEP) / 2;
    n.at = (s) => base - n.states.indexOf(s) * STEP;
    n.line = [];
    n.pts.forEach((p, i) => { if (i) n.line.push([X(p.t), n.at(n.pts[i - 1].s)]); n.line.push([X(p.t), n.at(p.s)]); });
    n.line.push([X(g.t1), n.at(n.pts[n.pts.length - 1].s)]);
    n.level = (t, after) => n.at((n.pts.filter((p) => (after ? p.t <= t : p.t < t)).pop() || n.pts[0]).s);
    y += n.h + GAP;
  }
  // ---- triggers between two lifelines, the text in the empty strip between rows
  const boxes = [];
  for (const e of g.edges) {
    const down = e.a.y < e.b.y;
    e.p = [[X(e.t0), e.a.level(e.t0, true)], [X(e.t1), e.b.level(e.t1, true)]];
    // end on the near side of the state line
    e.p[0][1] += down ? 3 : -3; e.p[1][1] += down ? -3 : 3;
    if (!e.text) continue;
    e.text = wrap(e.text, 9);
    const z = measure(e.text, SFS), y0 = down ? e.a.y + e.a.h : e.a.y - GAP, mx = (f) => e.p[0][0] + (e.p[1][0] - e.p[0][0]) * f;
    const spots = [1, -1].flatMap((s) => [0, 1, 2].map((r) => ({ x: s > 0 ? mx(0.5) + 16 : mx(0.5) - 16 - z.w, y: y0 + 4 + r * 18, ...z })));
    e.lab = spots.find((b) => b.x > g.left && !boxes.some((o) => intersects(b, o))) || spots[0];
    boxes.push(e.lab);
  }
  g.boxes = boxes;
  y -= GAP;
  // ---- time limits, then the axis
  y += 24;
  const rows = [];
  for (const l of g.limits) {
    const z = measure(l.label, SFS), x0 = X(l.t0), x1 = X(l.t1), box = { x0: Math.min(x0, (x0 + x1) / 2 - z.w / 2) - 8, x1: Math.max(x1, (x0 + x1) / 2 + z.w / 2) + 8 };
    let r = 0; while ((rows[r] || []).some((b) => b.x0 < box.x1 && box.x0 < b.x1)) r++;
    (rows[r] = rows[r] || []).push(box);
    Object.assign(l, { x0, x1, y: y + r * 48 + 26, z });
  }
  y += rows.length * 48 + (rows.length ? 10 : 0);
  g.axis = y;
  const ends = [];
  g.ticks = T.map((t, i) => {
    const text = g.ordered ? String(i + 1) : `${r3(t)}`, w = measure(text, SFS).w, x = X(t);
    let r = 0; while (ends[r] != null && x - w / 2 < ends[r] + 6) r++;
    ends[r] = x + w / 2;
    return { x, text, r, w };
  });
  g.bottom = y + 14 + ends.length * 20;
  g.end = X(g.t1) + 24;
}
const check = (g) => ({ label: g.boxes.filter((b, i) => g.boxes.some((o, j) => j > i && intersects(b, o)) || g.nodes.some((n) => n.line.slice(1).some((p, k) => { const q = n.line[k]; return intersects(b, { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), w: Math.abs(p[0] - q[0]) || 1, h: Math.abs(p[1] - q[1]) || 1 }); }))).length });

function build(S, g, ox, oy, fid) {
  const f = { frameId: fid }, L = (p, o) => S.line(p.map(([a, b]) => [ox + a, oy + b]), { ...f, ...o });
  for (const n of g.nodes) {
    const b = S.box(null, ox, oy + n.y, g.end, n.h, { stroke: '#dee2e6', bg: '#f8f9fa', square: true, strokeWidth: 1, ...f }); b.roughness = 0;
    const h = S.box(n.name, ox, oy + n.y, g.nameW, n.h, { stroke: '#adb5bd', bg: '#e9ecef', square: true, strokeWidth: 1, ...f }); h.roughness = 0;
  }
  for (const t of g.ticks) L([[t.x, 0], [t.x, g.axis]], { color: '#ced4da', dashed: true, strokeWidth: 1 }).roughness = 0;
  g.nodes.forEach((n, i) => {
    for (const s of n.states) { const z = measure(s, SFS); S.text(s, ox + g.left - 12 - z.w, oy + n.at(s) - z.h / 2, { fontSize: SFS, color: '#495057', ...f }); }
    const e = L(n.line, { color: COLORS[i % COLORS.length], strokeWidth: 4 }); e.roughness = 0;
  });
  for (const e of g.edges) {
    S.arrow(null, null, { fromPoint: [ox + e.p[0][0], oy + e.p[0][1]], toPoint: [ox + e.p[1][0], oy + e.p[1][1]], ...f });
    if (e.text) S.box(e.text, ox + e.lab.x - 10, oy + e.lab.y - 2, e.lab.w + 20, e.lab.h + 8, { stroke: 'transparent', bg: '#ffffff', square: true, fontSize: SFS, ...f });
  }
  for (const l of g.limits) {
    const color = l.bad ? RED : '#495057';
    for (const x of [l.x0, l.x1]) L([[x, l.y - 9], [x, l.y + 9]], { color });
    S.arrow(null, null, { fromPoint: [ox + l.x0, oy + l.y], toPoint: [ox + l.x1, oy + l.y], startArrowhead: 'arrow', color, ...f });
    S.text(l.label, ox + (l.x0 + l.x1) / 2 - l.z.w / 2, oy + l.y - 28, { fontSize: SFS, color, ...f });
  }
  S.arrow(null, null, { fromPoint: [ox + g.left, oy + g.axis], toPoint: [ox + g.end + 20, oy + g.axis], color: '#495057', ...f });
  if (g.unitOf) S.text(g.unitOf, ox + g.end + 28, oy + g.axis - 10, { fontSize: FS, color: '#495057', ...f });
  for (const t of g.ticks) { L([[t.x, g.axis - 5], [t.x, g.axis + 5]], { color: '#495057' }); S.text(t.text, ox + t.x - t.w / 2, oy + g.axis + 10 + t.r * 20, { fontSize: SFS, color: '#495057', ...f }); }
  return { bottom: g.bottom };
}
module.exports = { parse };
