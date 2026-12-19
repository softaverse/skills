// Swimlane and BPMN: steps sit in the lane of whoever does them, columns follow the flow, and every arrow gets a
// right-angled path around the boxes (shortest path on a grid of free tracks between rows and columns).
'use strict';
const { measure, wrap } = require('./lib');

const TRACK = 14, PADY = 34, ROWGAP = 60, POOLGAP = 64, HFS = 18;
const ins = (g, n) => g.edges.filter((e) => e.to === n.id), outs = (g, n) => g.edges.filter((e) => e.from === n.id);
const HAND = '#e8590c';

// ---------------------------------------------------------------- rules of each type

// Nodes nobody placed: starts and ends go with their neighbour, real steps are reported.
function settle(g, laneOf, strict) {
  for (let pass = 0; pass < 3; pass++) for (const n of g.nodes) if (!n.group && (!strict || /^(initial|final|event)/.test(n.style || ''))) {
    const near = [...outs(g, n).map((e) => e.to), ...ins(g, n).map((e) => e.from)].map(laneOf).find(Boolean);
    if (near) n.group = near;
  }
}
const add = (g, o) => { const n = { id: 'x' + g.nodes.length, text: '', ...o }; g.nodes.push(n); return n; };
// a first step that others return to has arrows coming in: then it is where the first line starts
const firstSteps = (g, list, into = ins) => { const free = list.filter((n) => !into(g, n).length && outs(g, n).length), e = g.edges.find((x) => list.some((n) => n.id === x.from)); return free.length || !e ? free : list.filter((n) => n.id === e.from); };

// an arrow to a lane instead of a step means its first step (or from its last one)
function inLane(g, when) {
  for (const e of g.edges) for (const k of ['from', 'to']) {
    const mine = g.groups.some((x) => x.id === e[k]) && when(e) && g.nodes.filter((n) => n.group === e[k]);
    if (mine && mine.length) e[k] = (k === 'to' ? mine.find((n) => !ins(g, n).length) || mine[0] : [...mine].reverse().find((n) => !outs(g, n).length) || mine[mine.length - 1]).id;
  }
  g.edges = g.edges.filter((e) => e.from !== e.to || g.nodes.some((n) => n.id === e.from));
}
const REDO = /^(重新|重[試送做寫改]|再|修改|改|補)/;
// A step may be mentioned in one lane and belong to another: its own description counts, then where it goes on from
const owner = (g) => g.nodes.forEach((n) => { n.group = n.saidIn || n.goesIn || n.group; });
function swimlane(g) {
  owner(g);
  if (!g.groups.length) throw new Error('泳道圖要寫出每個角色：「角色 { 步驟 }」');
  const top = (id) => { let x = g.groups.find((y) => y.id === id); while (x && x.parent) x = g.groups.find((y) => y.id === x.parent); return x && x.id; };
  g.nodes.forEach((n) => {
    n.group = top(n.group) || null;
    if (n.style === 'start') Object.assign(n, { style: 'initial', text: '', size: 24 });
    else if (n.style === 'end') Object.assign(n, { style: 'final', text: '', size: 30 });
  });
  g.groups = g.groups.filter((x) => !x.parent);
  inLane(g, () => true);
  const by = (id) => (g.nodes.find((n) => n.id === id) || {}).group;
  settle(g, by, true);
  const lost = g.nodes.filter((n) => !n.group);
  if (lost.length) { const id = 'g' + g.groups.length; g.groups.push({ id, label: '未指定', parent: null }); for (const n of lost) n.group = id; g.alerts.push(`沒說是誰負責：${lost.map((n) => n.text).join('、')}`); }
  g.groups = g.groups.filter((x) => g.nodes.some((n) => n.group === x.id));
  g.groups.forEach((x) => { x.look = 'lane'; });
  for (const n of g.nodes) if (!n.style) n.style = /[？?]$/.test(n.text) || (outs(g, n).length > 1 && outs(g, n).every((e) => e.label)) ? 'decision' : 'process';
  const steps = [...g.nodes];
  if (!steps.some((n) => n.style === 'initial')) for (const f of firstSteps(g, steps).slice(0, 1)) g.edges.unshift({ from: add(g, { style: 'initial', size: 24, group: f.group }).id, to: f.id });
  for (const n of steps) if (!outs(g, n).length && REDO.test(n.text)) g.alerts.push(`「${n.text}」之後沒說接到哪裡`);
  // one end per lane keeps the lines short
  for (const n of steps) if (!outs(g, n).length && n.style !== 'final' && n.style !== 'decision') {
    const f = g.nodes.find((x) => x.style === 'final' && x.group === n.group) || add(g, { style: 'final', size: 30, group: n.group });
    g.edges.push({ from: n.id, to: f.id });
  }
  for (const n of steps) if (n.style === 'decision' && outs(g, n).length < 2) g.alerts.push(`「${n.text}」${outs(g, n).length ? `只有「${outs(g, n)[0].label || '一條'}」一個出口` : '沒有出口'}`);
  let hand = 0;
  for (const e of g.edges) if (by(e.from) !== by(e.to)) { e.color = HAND; hand++; }
  if (hand) g.notes.push('橘色箭頭：交給另一個角色');
}

const EV = (stage, icon) => ({ style: stage, mark: icon });
const BPMN_ALIAS = {
  start: EV('event'), starttimer: EV('event', 'timer'), startmessage: EV('event', 'message'),
  timer: EV('eventmid', 'timer'), message: EV('eventmid', 'message'), error: EV('eventmid', 'error'), event: EV('eventmid'),
  end: EV('eventend'), endmessage: EV('eventend', 'message'), enderror: EV('eventend', 'error'), terminate: EV('eventend', 'stop'),
  xor: EV('gateway', 'xor'), and: EV('gateway', 'and'), or: EV('gateway', 'or'),
  task: EV('task'), user: EV('task', 'user'), manual: EV('task', 'manual'), service: EV('task', 'service'), script: EV('task', 'script'), send: EV('task', 'send'), receive: EV('task', 'receive'), sub: EV('task', 'sub'),
};
function bpmn(g) {
  owner(g);
  const G = (id) => g.groups.find((x) => x.id === id);
  const poolOf = (id) => { let x = G(id) || G((g.nodes.find((n) => n.id === id) || {}).group); while (x && x.parent) x = G(x.parent); return x && x.id; };
  if (!g.groups.length) { g.groups.push({ id: 'g0', label: g.title || '流程', parent: null }); g.nodes.forEach((n) => { n.group = 'g0'; }); }
  settle(g, (id) => (g.nodes.find((n) => n.id === id) || {}).group, true);
  // an outside party that only exchanges messages is a closed pool
  for (const n of g.nodes.filter((x) => !x.group)) {
    const id = 'g' + g.groups.length;
    if (!n.style) { g.groups.push({ id, label: n.text, parent: null }); for (const e of g.edges) { if (e.from === n.id) e.from = id; if (e.to === n.id) e.to = id; } g.nodes = g.nodes.filter((x) => x !== n); } else n.group = g.groups[0].id;
  }
  // steps written next to the lanes of a pool move into the lane of a neighbour
  const kids = (id) => g.groups.filter((x) => x.parent === id);
  for (let i = 0; i < 3; i++) for (const n of g.nodes) if (kids(n.group).length) {
    const near = [...ins(g, n).map((e) => e.from), ...outs(g, n).map((e) => e.to)].map((id) => (g.nodes.find((x) => x.id === id) || {}).group).find((x) => x && !kids(x).length && poolOf(x) === poolOf(n.group));
    n.group = near || (i === 2 ? kids(n.group)[0].id : n.group);
  }
  for (const n of g.nodes) {
    if (!n.style) Object.assign(n, /[？?]$/.test(n.text) ? BPMN_ALIAS.xor : BPMN_ALIAS.task);
    if (n.style === 'gateway' && n.mark !== 'and' && (/[？?]$/.test(n.text) || outs(g, n).length > 1)) n.ask = true;
    if (/^(開始|結束|start|end|分開|會合|合併)\d*$/i.test(n.text) && /^(event|gateway)/.test(n.style)) n.text = '';
  }
  // a message to a role of the same organisation says nothing new when the flow already goes on
  g.edges = g.edges.filter((e) => !(e.dashed && poolOf(e.from) === poolOf(e.to) && (G(e.to) || G(e.from)) && (G(e.from) || outs(g, { id: e.from }).length > 1)));
  inLane(g, (e) => poolOf(e.from) === poolOf(e.to));
  for (const e of g.edges) for (const k of ['from', 'to']) if (G(e[k])) e[k] = poolOf(e[k]); // messages go to the organisation
  for (const x of g.groups) x.look = x.parent ? 'lane' : 'pool';
  for (const e of g.edges) {
    const cross = poolOf(e.from) !== poolOf(e.to);
    if (cross) {
      if (!e.dashed) g.alerts.push(`「${name(g, e.from)} → ${name(g, e.to)}」跨組織只能傳訊息，已改畫成訊息流`);
      Object.assign(e, { dashed: true, startHead: 'circle_outline', endHead: 'triangle_outline', color: '#1971c2', msg: true });
    } else if (e.dashed) { e.dashed = false; }
  }
  const seq = (n) => outs(g, n).filter((e) => !e.msg), back = (n) => ins(g, n).filter((e) => !e.msg);
  for (const p of g.groups.filter((x) => !x.parent)) {
    const mine = g.nodes.filter((n) => poolOf(n.id) === p.id);
    if (!mine.length) continue;
    const first = firstSteps(g, mine, (_, n) => back(n));
    if (!mine.some((n) => n.style === 'event')) for (const f of first.slice(0, 1)) g.edges.push({ from: add(g, { style: 'event', group: f.group }).id, to: f.id });
    const open = mine.filter((n) => !seq(n).length && n.style !== 'eventend' && !n.ask);
    if (open.length && !mine.some((n) => n.style === 'eventend')) g.alerts.push(`「${p.label}」沒說在哪裡結束，先補上結束事件`);
    for (const n of open) g.edges.push({ from: n.id, to: add(g, { style: 'eventend', group: n.group }).id });
    const fork = mine.filter((n) => n.mark === 'and' && seq(n).length > 1), join = mine.filter((n) => n.mark === 'and' && back(n).length > 1);
    if (fork.length > join.length) g.alerts.push(`「${p.label}」有同時進行的分支沒有會合`);
  }
  for (const n of g.nodes) if (n.ask && seq(n).length < 2) g.alerts.push(`「${n.text || '閘道'}」${seq(n).length ? `只有「${seq(n)[0].label || '一條'}」一個出口` : '沒有出口'}`);
  const marks = new Set(g.nodes.filter((n) => n.style === 'gateway').map((n) => n.mark));
  const gw = [['xor', '× 只走一條'], ['and', '＋ 同時進行'], ['or', '○ 可走多條']].filter(([k]) => marks.has(k)).map(([, t]) => t);
  if (gw.length) g.notes.push('菱形：' + gw.join('、'));
  g.notes.push('圓圈：細框開始、雙框中間、粗框結束');
  if (g.edges.some((e) => e.msg)) g.notes.push('藍色虛線：組織之間的訊息');
}
const name = (g, id) => ((g.nodes.find((n) => n.id === id) || {}).text || (g.groups.find((x) => x.id === id) || {}).label || '').replace(/\n/g, '');

const LANE_TYPED = {
  swimlaneDiagram: { dir: 'LR', alias: {}, unit: ['個步驟', '條連線'], finish: swimlane },
  bpmnDiagram: { dir: 'LR', alias: BPMN_ALIAS, unit: ['個任務與事件', '條連線'], finish: bpmn },
};

// ---------------------------------------------------------------- layout

// small shapes carry their name outside: events below, gateways above left, so the line straight up stays free
const labelOf = (n) => {
  if (!n.text || !/^(event|gateway)/.test(n.style)) return null;
  const z = measure(n.text, 16);
  return n.style === 'gateway' ? { dx: -z.w - 6, dy: -n.h / 2 - z.h + 10, ...z } : { dx: -z.w / 2, dy: n.h / 2 + 5, ...z };
};

function place(g, back) {
  const by = new Map(g.nodes.map((n) => [n.id, n]));
  const fwd = g.edges.map((e, i) => ({ e, i })).filter(({ e, i }) => !back.has(i) && by.has(e.from) && by.has(e.to) && e.from !== e.to).map(({ e }) => e);
  // ---- columns: longest path from a start
  const rank = (n, seen = new Set()) => { if (n.col != null) return n.col; if (seen.has(n)) return 0; seen.add(n); const p = fwd.filter((e) => e.to === n.id).map((e) => rank(by.get(e.from), seen) + 1); return (n.col = Math.max(0, ...p)); };
  g.nodes.forEach((n) => rank(n));
  for (const n of g.nodes) if (!fwd.some((e) => e.to === n.id)) { const next = fwd.filter((e) => e.from === n.id).map((e) => by.get(e.to).col); if (next.length) n.col = Math.max(0, Math.min(...next) - 1); }
  const used = [...new Set(g.nodes.map((n) => n.col))].sort((a, b) => a - b);
  g.nodes.forEach((n) => { n.col = used.indexOf(n.col); n.at = labelOf(n); n.cw = Math.max(n.w, n.at ? 2 * Math.max(-n.at.dx, n.at.dx + n.at.w) : 0); n.ch = Math.max(n.h, n.at ? 2 * Math.max(-n.at.dy, n.at.dy + n.at.h) : 0); });
  // ---- rows: stay on the row of the step before, side branches go below
  const lanes = g.groups.filter((x) => !g.groups.some((c) => c.parent === x.id));
  const order = [...g.nodes].sort((a, b) => a.col - b.col);
  for (const l of lanes) { l.rows = []; l.taken = new Set(); }
  for (const n of order) {
    const l = lanes.find((x) => x.id === n.group), before = fwd.filter((e) => e.to === n.id).map((e) => by.get(e.from)).filter((p) => p.group === n.group && p.row != null);
    const want = before.length ? Math.min(...before.map((p) => p.row)) : 0;
    const clear = (r) => { // the stretch from the step before must be empty too, else the arrow needs a detour
      if (l.taken.has(`${r},${n.col}`)) return false;
      return !before.some((p) => p.row === r && [...Array(n.col - p.col - 1)].some((_, k) => l.taken.has(`${r},${p.col + 1 + k}`)));
    };
    let r = want;
    if (!clear(r)) { r = 0; while (!clear(r) && r < 12) r++; }
    n.row = r; l.taken.add(`${r},${n.col}`); l.rows[r] = Math.max(l.rows[r] || 0, n.ch);
  }
  for (const l of lanes) for (let r = 0; r < l.rows.length; r++) l.rows[r] = l.rows[r] || 50;
  // ---- sizes
  const head = (x, em) => { x.label = wrap(x.label, em); return measure(x.label, HFS).w + 26; };
  const pools = g.groups.filter((x) => x.look === 'pool'), inPool = g.groups.filter((x) => x.look === 'lane');
  const poolW = pools.length ? Math.max(...pools.map((x) => head(x, 5))) : 0, laneW = inPool.length ? Math.max(...inPool.map((x) => head(x, 6))) : 0, left = poolW + laneW;
  const cols = used.map((_, c) => Math.max(...g.nodes.filter((n) => n.col === c).map((n) => n.cw)));
  const gap = cols.map((_, c) => Math.max(72, ...g.edges.filter((e) => e.label && [e.from, e.to].some((id) => (by.get(id) || {}).col === c) && (by.get(e.from) || { col: c }).col <= (by.get(e.to) || { col: 99 }).col && (by.get(e.from) || {}).col === c).map((e) => measure(e.label, 14).w + 44)));
  const X = []; let x = left + 50;
  cols.forEach((w, c) => { X[c] = x + w / 2; x += w + gap[c]; });
  const W = x - gap[gap.length - 1] + 50;
  // ---- vertical positions
  let y = 0;
  const bands = [], all = g.groups.filter((p) => !p.parent), full0 = all.filter((p) => g.nodes.some((n) => n.group === p.id || (g.groups.find((q) => q.id === n.group) || {}).parent === p.id)), shutters = all.filter((p) => !full0.includes(p));
  // closed pools go around the others, so their messages need not cross one another
  const tops = [...shutters.filter((_, i) => i % 2 === 0), ...full0, ...shutters.filter((_, i) => i % 2)];
  tops.forEach((p, pi) => {
    if (pi && p.look === 'pool') { bands.push([y, y + POOLGAP]); y += POOLGAP; }
    Object.assign(p, { x: 0, y, w: W });
    const inner = lanes.filter((l) => l === p || l.parent === p.id || (l.parent && g.groups.find((q) => q.id === l.parent)?.parent === p.id));
    const full = g.nodes.some((n) => inner.some((l) => l.id === n.group));
    if (!full) { p.closed = true; p.h = 60; y += 60; return; }
    for (const l of inner) {
      const rows = l.rows.length ? l.rows : [50], sum = rows.reduce((a, h) => a + h, 0) + ROWGAP * (rows.length - 1), h = Math.max(sum + PADY * 2, 120, measure(l.label, HFS).h + 24);
      if (l !== p) Object.assign(l, { x: poolW, y, w: W - poolW, h });
      let ry = y + (h - sum) / 2; l.cy = [];
      bands.push([y, ry]);
      rows.forEach((rh, r) => { l.cy[r] = ry + rh / 2; ry += rh; bands.push([ry, r < rows.length - 1 ? ry + ROWGAP : y + h]); ry += ROWGAP; });
      y += h;
    }
    p.h = y - p.y; p.headW = p.look === 'pool' ? poolW : laneW;
  });
  for (const l of lanes) { l.headW = l.look === 'pool' ? poolW : laneW; }
  for (const n of g.nodes) {
    const l = lanes.find((q) => q.id === n.group), cx = X[n.col], cy = l.cy[n.row];
    Object.assign(n, { cx, cy, x: cx - n.w / 2, y: cy - n.h / 2 });
    if (n.at) n.lab = { x: cx + n.at.dx, y: cy + n.at.dy, w: n.at.w, h: n.at.h };
  }
  // ---- free tracks for the arrows
  const xs = new Set(X), ys = new Set(lanes.flatMap((l) => l.cy || []));
  const tracks = (a, b, into, m = 8) => { const k = Math.max(1, Math.floor((b - a - 2 * m) / TRACK)); for (let i = 0; i <= k; i++) into.add(Math.round(a + m + ((b - a - 2 * m) * i) / k)); };
  tracks(left, X[0] - cols[0] / 2, xs);
  cols.forEach((w, c) => tracks(X[c] + w / 2, c < cols.length - 1 ? X[c + 1] - cols[c + 1] / 2 : W, xs));
  for (const [a, b] of bands) if (b - a > 26) tracks(a, b, ys, 12); // room for a label between the arrow and the lane border
  for (const p of tops) if (p.closed) ys.add(p.y + p.h / 2); else if (g.edges.some((e) => e.from === p.id || e.to === p.id)) { ys.add(p.y); ys.add(p.y + p.h); }
  return { xs: [...xs].sort((a, b) => a - b), ys: [...ys].sort((a, b) => a - b), tops };
}

// ---------------------------------------------------------------- arrows

class Heap {
  constructor() { this.a = []; }
  push(k, v) { const a = this.a; let i = a.push([k, v]) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, r = a[0], l = a.pop(); if (a.length) { a[0] = l; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } } return r; }
}
const D = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // right, down, left, up

function route(g, back, { xs, ys, tops }) {
  const nx = xs.length, ny = ys.length, P = (i, j) => j * nx + i;
  const by = Object.fromEntries([...g.nodes, ...g.groups].map((n) => [n.id, n]));
  const boxes = [...g.nodes.flatMap((n) => [{ r: n, id: n.id, m: 7 }, ...(n.lab ? [{ r: n.lab, id: null, m: 2 }] : [])]), ...tops.filter((p) => p.closed).map((p) => ({ r: p, id: p.id, m: 4 }))];
  // owner of the stretch leaving each grid point to the right / down: -1 blocked for everyone, id = only for that shape
  const own = [new Array(nx * ny), new Array(nx * ny)];
  const hit = (b, x0, y0, x1, y1) => x1 > b.r.x - b.m && x0 < b.r.x + b.r.w + b.m && y1 > b.r.y - b.m && y0 < b.r.y + b.r.h + b.m;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const at = (k, x1, y1) => { const h = boxes.filter((b) => hit(b, xs[i], ys[j], x1, y1)); if (h.length) own[k][P(i, j)] = h.every((b) => b.id) ? h.map((b) => b.id) : []; };
    if (i + 1 < nx) at(0, xs[i + 1], ys[j]);
    if (j + 1 < ny) at(1, xs[i], ys[j + 1]);
  }
  const rims = new Set(tops.filter((p) => !p.closed).flatMap((p) => [p.y, p.y + p.h])); // nothing runs along the border of a pool
  ys.forEach((y, j) => { if (rims.has(y)) for (let i = 0; i < nx; i++) own[0][P(i, j)] = []; });
  const line = [new Map(), new Map()]; // stretch → arrows on it
  const through = [new Map(), new Map()]; // grid point → arrows passing it horizontally / vertically
  const shut = new Set(tops.filter((p) => p.closed).map((p) => p.id)); // messages may run across a closed pool, if they must
  const sides = {}; // shape → side → { in, out }
  const side = (id, d) => ((sides[id] = sides[id] || [0, 1, 2, 3].map(() => ({ in: 0, out: 0 }))))[d];
  const near = (e) => { const a = by[e.from], b = by[e.to]; return a.cx != null && b.cx != null ? Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy) * 2 : 500; };
  const jobs = g.edges.map((e, i) => ({ e, i, d: near(e) + (back.has(i) ? 5000 : 0) })).sort((a, b) => a.d - b.d);
  const laid = new Map(); // arrow → undo
  const one = ({ e, i: ei }, force) => { // force: no clear way, so go over as little as possible (reported by the checks)
    const a = by[e.from], b = by[e.to], isBack = back.has(ei);
    const spots = (n) => (n.cx != null ? [[xs.indexOf(n.cx), ys.indexOf(n.cy)]] : (n.closed ? [n.y + n.h / 2] : [n.y, n.y + n.h]).flatMap((y) => xs.map((_, i) => [i, ys.indexOf(y)])));
    const goal = new Set(spots(b).map(([i, j]) => P(i, j))), dist = new Float64Array(nx * ny * 4).fill(Infinity), prev = new Int32Array(nx * ny * 4).fill(-1), q = new Heap();
    const closed = (n) => n.cx == null;
    for (const [i, j] of spots(a)) for (let d = 0; d < 4; d++) {
      if (closed(a) && (!(d % 2) || (!a.closed && (d === 1) !== (ys[j] === a.y + a.h)))) continue; // out of an open pool, not into it
      const s = side(a.id, d), c = closed(a) ? 0 : (isBack ? [120, 0, 60, 0] : [0, 25, 160, 30])[d] + (s.in ? 160 : 0) + (s.out ? ((/^(decision|gateway)$/.test(a.style) && a.mark !== 'and') || e.msg ? 260 : 40) : 0);
      dist[P(i, j) * 4 + d] = c; q.push(c, P(i, j) * 4 + d);
    }
    let end = -1;
    while (q.a.length) {
      const [c, s] = q.pop();
      if (c > dist[s]) continue;
      const p = s >> 2, d = s & 3, i = p % nx, j = (p / nx) | 0;
      if (goal.has(p) && prev[s] >= 0 && (b.cx != null || b.closed || (d === 1) === (ys[j] === b.y))) { end = s; break; }
      for (let t = 0; t < 4; t++) {
        if (t === (d + 2) % 4 || (prev[s] < 0 && t !== d)) continue;
        const ni = i + D[t][0], nj = j + D[t][1];
        if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
        const k = t % 2, cell = t < 2 ? p : P(ni, nj), o = own[k][cell], np = P(ni, nj);
        const pass = o && o.length && o.every((id) => id === a.id || id === b.id || (k === 1 && shut.has(id)));
        if (o && !pass && !force) continue;
        if (o && pass && t !== d) continue; // inside a shape only straight out or straight in
        let w = (o && !pass ? 2000 : 0) + (o && o.some((id) => shut.has(id) && id !== a.id && id !== b.id) ? 300 : 0) + Math.abs(xs[ni] - xs[i]) + Math.abs(ys[nj] - ys[j]) + (t !== d ? 60 : 0);
        for (const f of line[k].get(cell) || []) w += f.to === e.to && !e.msg === !f.msg ? (e.label || f.label ? 30 : 4) : f.from === e.from && (e.label || '') === (f.label || '') && !e.msg === !f.msg ? 6 : 700;
        for (const f of through[1 - k].get(np) || []) if (f.to !== e.to && f.from !== e.from) w += 130;
        if (goal.has(np)) { const sd = (t + 2) % 4, u = side(b.id, sd); w += closed(b) ? 0 : (u.out ? 160 : 0) + [90, 25, 0, 20][sd]; }
        const ns = np * 4 + t;
        if (c + w < dist[ns]) { dist[ns] = c + w; prev[ns] = s; q.push(c + w, ns); }
      }
    }
    if (end < 0 && !force) return one({ e, i: ei }, true);
    if (end < 0) throw new Error('箭頭排不進去，請拆成兩張圖');
    const path = []; for (let s = end; s >= 0; s = prev[s]) path.unshift(s);
    const so = side(a.id, path[1] & 3), si = side(b.id, ((end & 3) + 2) % 4), undo = [() => { so.out--; si.in--; }];
    so.out++; si.in++;
    const push = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); undo.push(() => m.get(k).splice(m.get(k).indexOf(v), 1)); };
    for (let s = 1; s < path.length; s++) { const t = path[s] & 3, p = path[s - 1] >> 2, np = path[s] >> 2; push(line[t % 2], t < 2 ? p : np, e); push(through[t % 2], np, e); if (s > 1) push(through[t % 2], p, e); }
    let pts = path.map((s) => [xs[(s >> 2) % nx], ys[((s >> 2) / nx) | 0]]);
    pts = pts.filter((p, k) => !k || k === pts.length - 1 || !((pts[k - 1][0] === p[0] && p[0] === pts[k + 1][0]) || (pts[k - 1][1] === p[1] && p[1] === pts[k + 1][1])));
    const exit = (n, p, r) => (Math.abs(p[1] - r[1]) < 1 ? [r[0] > p[0] ? n.x + n.w : n.x, p[1]] : [p[0], r[1] > p[1] ? n.y + n.h : n.y]);
    const l = pts.length - 1, s0 = exit(a, pts[0], pts[1]), s1 = exit(b, pts[l], pts[l - 1]);
    pts[0] = s0; pts[l] = s1;
    e.pts = pts;
    laid.set(e, () => undo.forEach((f) => f()));
  };
  jobs.forEach((j) => one(j));
  // the first arrows did not know about the later ones: take each out and lay it again, keep the best round
  const crossings = () => { let n = 0; for (const [k, h] of through[0]) for (const f of h) for (const v of through[1].get(k) || []) if (f !== v && f.to !== v.to && f.from !== v.from) n++; return n + [...line[0].values(), ...line[1].values()].reduce((s, l) => s + (l.some((f) => l.some((v) => f.to !== v.to && f.from !== v.from)) ? 2 : 0), 0); };
  let best = { n: crossings(), pts: g.edges.map((e) => e.pts) };
  for (let r = 0; r < 4 && best.n; r++) {
    for (const j of r % 2 ? jobs : [...jobs].reverse()) { laid.get(j.e)(); one(j); }
    const n = crossings(); if (n < best.n) best = { n, pts: g.edges.map((e) => e.pts) };
  }
  g.edges.forEach((e, i) => { e.pts = best.pts[i]; });
}

function layoutLanes(g, back) {
  route(g, back, place(g, back));
}

module.exports = { LANE_TYPED, layoutLanes, HFS };
