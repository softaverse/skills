// Sequence and request-response diagrams: Mermaid sequenceDiagram → own layout (columns = participants, rows = events).
'use strict';
const { lines } = require('./dsl');
const { common } = require('./uml');
const { measure, wrap, intersects } = require('./lib');
const ST = require('./styles.json');

const BLOCKS = /^(alt|opt|loop|par|critical|break|rect)\b\s*(.*)$/, BRANCH = /^(else|and|option)\b\s*(.*)$/;
const MSG = /^(.+?)\s*(<<-->>|<<->>|-->>|->>|--x|-x|--\)|-\)|-->|->)\s*([+-])?\s*([^:]+?)\s*(?:[:：]\s*(.*))?$/;
const BAD = /(^|\D)[45]\d\d(\D|$)|失敗|錯誤|逾時|拒絕|駁回|失效|過期|無效|不足|缺貨|不符|不存在|超過|error|timeout|denied/i;
const br = (s) => s.trim().replace(/<br\s*\/?>|\\n/g, '\n');

function parseSequence(src) {
  const g = { kind: 'sequence', title: '', notes: [], alerts: [], nodes: [], groups: [], edges: [], events: [], boxes: [], unit: ['個角色', '則訊息'] };
  const by = new Map(), blocks = [];
  let box = null, number = 0;
  const who = (raw, o = {}) => {
    const id = raw.trim().replace(/^"(.*)"$/, '$1');
    if (!id) throw new Error('訊息少了角色');
    let p = by.get(id);
    if (!p) { p = { id, text: id, i: by.size, actor: /^(使用者|用戶|客戶|顧客|客人|會員|訪客|管理員|user)$/i.test(id) }; by.set(id, p); if (box) box.ids.push(p); }
    return Object.assign(p, o);
  };
  const ls = lines(src);
  for (let i = 1; i < ls.length; i++) {
    const l = ls[i].replace(/;$/, '');
    let m;
    if (common(g, l)) continue;
    if (/^autonumber/.test(l)) { number = 1; continue; }
    if ((m = l.match(/^(create\s+)?(participant|actor)\s+(.+?)(?:\s+as\s+(.+))?$/))) {
      const p = who(m[3]);
      if (m[4]) p.text = br(m[4]);
      p.actor = m[2] === 'actor' || /^(使用者|用戶|客戶|顧客|客人|會員|訪客|管理員)$/.test(p.text);
      continue;
    }
    if ((m = l.match(/^box\s+(?:(?:transparent|rgba?\([^)]*\)|aqua|gray|grey|blue|green|yellow|red|purple|pink|orange|light\w+)\s+)?(.*)$/i))) { box = { text: m[1], ids: [] }; g.boxes.push(box); continue; }
    if (l === 'end') { if (box) box = null; else if (blocks.pop()) g.events.push({ t: 'end' }); else throw new Error('多了一個 end'); continue; }
    if ((m = l.match(/^destroy\s+(.+)$/))) { g.events.push({ t: 'destroy', p: who(m[1]) }); continue; }
    if ((m = l.match(/^(de)?activate\s+(.+)$/))) { g.events.push({ t: m[1] ? 'off' : 'on', p: who(m[2]) }); continue; }
    if ((m = l.match(/^note\s+(left of|right of|over)\s+([^:：]+)\s*[:：]\s*(.+)$/i))) { g.events.push({ t: 'note', side: m[1].split(' ')[0].toLowerCase(), over: m[2].split(',').map((x) => who(x)), text: wrap(br(m[3]), 16) }); continue; }
    if ((m = l.match(BLOCKS))) { blocks.push(1); g.events.push({ t: 'open', kind: m[1], text: br(m[2]) }); continue; }
    if ((m = l.match(BRANCH)) && blocks.length) { g.events.push({ t: 'else', text: br(m[2]) }); continue; }
    if ((m = l.match(MSG))) {
      const from = who(m[1]), to = who(m[4]), a = m[2], text = br(m[5] || '');
      const e = { t: 'msg', from, to, text: wrap((number ? `${number++}. ` : '') + text, 20), reply: a.startsWith('--') || a.startsWith('<<--'), async: a.endsWith(')'), both: a.startsWith('<<'), lost: a.endsWith('x'), on: m[3] === '+', off: m[3] === '-' };
      e.bad = e.lost || (e.reply && BAD.test(text));
      g.events.push(e); g.edges.push(e); continue;
    }
    throw new Error(`看不懂這一行：${l}`);
  }
  if (blocks.length) throw new Error('少了一個 end');
  // an alt with one branch is an opt
  const st = [];
  for (const e of g.events) { if (e.t === 'open') { st.push(e); e.n = 0; } else if (e.t === 'else') st[st.length - 1].n++; else if (e.t === 'end') { const o = st.pop(); if (o.kind === 'alt' && !o.n) o.kind = 'opt'; } }
  g.nodes = [...by.values()];
  if (!g.edges.length) throw new Error('沒有任何訊息');
  const legend = [['同步呼叫：實心箭頭', (e) => !e.reply && !e.async], ['非同步：開口箭頭，不等回應', (e) => e.async], ['回應：虛線', (e) => e.reply]].filter(([, f]) => g.edges.some(f)).map(([t]) => t);
  if (g.edges.some((e) => e.async)) g.notes.push(...legend);
  return g;
}

const FS = 16, BAR = 6;
// Everything is computed first, then drawn back to front (build), so lifelines can stop where text sits.
function layoutSequence(g) {
  const P = g.nodes, hasActor = P.some((p) => p.actor);
  for (const p of P) { p.text = wrap(p.text, 10); const z = measure(p.text, 18); Object.assign(p, { tw: z.w, th: z.h, w: p.actor ? Math.max(z.w, 50) : Math.max(z.w + 36, 110), h: p.actor ? 66 + z.h : Math.max(z.h + 24, 50) }); }
  const headH = Math.max(...P.map((p) => p.h));
  // ---- columns: wide enough for every label between its two ends
  const gap = P.slice(1).map((p, i) => (P[i].w + p.w) / 2 + 40);
  const need = (a, b, w) => { const have = gap.slice(a, b).reduce((s, x) => s + x, 0); if (b <= gap.length && have < w) for (let i = a; i < b; i++) gap[i] += (w - have) / (b - a); };
  const spans = [];
  for (const e of g.events) {
    if (e.t === 'msg') { const z = measure(e.text, FS); Object.assign(e, { tw: e.text ? z.w : 0, th: e.text ? z.h : 0 }); const a = Math.min(e.from.i, e.to.i), b = Math.max(e.from.i, e.to.i); spans.push(a === b ? [a, a + 1, e.tw + 80] : [a, b, e.tw + 44]); }
    if (e.t === 'note') { const z = measure(e.text, FS); Object.assign(e, { tw: z.w, th: z.h }); const is = e.over.map((p) => p.i), a = Math.min(...is), b = Math.max(...is); spans.push(e.side === 'left' ? [a - 1, a, z.w + 60] : e.side === 'right' ? [a, a + 1, z.w + 60] : a === b ? [a, a + 1, z.w / 2 + 70] : [a, b, z.w - 20]); }
  }
  spans.filter(([a]) => a >= 0).sort((x, y) => x[1] - x[0] - y[1] + y[0]).forEach((s) => need(...s));
  let cx = P[0].w / 2;
  P.forEach((p, i) => { if (i) cx += gap[i - 1]; p.cx = cx; p.x = cx - p.w / 2; p.y = headH - p.h; });
  // ---- rows
  const out = { frames: [], notes: [], texts: [], ends: [] }, open = [];
  const grow = (x0, x1, cx = 1e9) => { for (const f of open) { f.lo = Math.min(f.lo, cx); f.x0 = Math.min(f.x0, x0); f.x1 = Math.max(f.x1, x1); } };
  let y = headH + 26;
  for (const e of g.events) {
    e.y = y;
    if (e.t === 'msg') {
      y += e.th + 12; e.y = y;
      if (e.from === e.to) { e.y = y - e.th; e.h = Math.max(30, e.th + 6); y = e.y + e.h; grow(e.from.cx - 20, e.from.cx + 64 + e.tw, e.from.cx); e.lab = { x: e.from.cx + 60, y: e.y + e.h / 2 - e.th / 2, w: e.tw, h: e.th }; }
      else { const a = Math.min(e.from.cx, e.to.cx), b = Math.max(e.from.cx, e.to.cx); grow(a - 20, b + 20, a); e.lab = { x: (a + b) / 2 - e.tw / 2, y: y - e.th - 5, w: e.tw, h: e.th }; }
      if (e.text) out.texts.push({ ...e.lab, text: e.text, bad: e.bad, over: [Math.min(e.from.i, e.to.i), Math.max(e.from.i, e.to.i)] });
      y += 14;
    } else if (e.t === 'note') {
      const cs = e.over.map((p) => p.cx), a = Math.min(...cs), b = Math.max(...cs), w = Math.max(e.tw + 28, e.side === 'over' && b > a ? b - a + 60 : 0);
      const x = e.side === 'left' ? a - 16 - w : e.side === 'right' ? a + 16 : (a + b) / 2 - w / 2;
      Object.assign(e, { box: { x, y: y + 6, w, h: e.th + 18 } });
      out.notes.push(e); grow(x - 10, x + w + 10); y += e.th + 18 + 18;
    } else if (e.t === 'open') {
      const f = { kind: e.kind, lo: 1e9, y: y + 8, x0: 1e9, x1: -1e9, rows: [], depth: open.length };
      const t = e.text && e.kind !== 'rect' ? `[${e.text}]` : '', z = measure(t, 15), k = measure(e.kind, 15);
      Object.assign(f, { guard: t, gw: z.w, kw: k.w + 24 });
      open.push(f); out.frames.push(f); y += 46;
    } else if (e.t === 'else') {
      const f = open[open.length - 1], t = e.text ? `[${e.text}]` : '';
      y += 8; f.rows.push({ y, text: t, w: measure(t, 15).w }); y += t ? 30 : 12;
    } else if (e.t === 'end') {
      const f = open.pop();
      if (f.x0 > f.x1) { f.x0 = P[0].cx - 20; f.x1 = P[P.length - 1].cx + 20; }
      // the label tab stays left of the first lifeline, clear of its activation bar
      f.x0 = Math.min(f.x0 - 16, f.kind === 'rect' ? 1e9 : f.lo - BAR - 8 - Math.max(f.kw, ...f.rows.map((r) => Math.min(r.w + 14, 60)))); f.x1 = Math.max(f.x1 + 16, f.x0 + f.kw + f.gw + 30, ...f.rows.map((r) => f.x0 + r.w + 30));
      y += 10; f.h = y - f.y; grow(f.x0, f.x1, f.lo); y += 10;
    } else if (e.t === 'destroy') out.ends.push({ p: e.p, y: y + 4 });
  }
  const bottom = y + 16;
  // ---- activation bars: explicit marks, else from a call to the last reply that answers it
  const bars = new Map(P.map((p) => [p, []])), ev = g.events;
  if (ev.some((e) => e.on || e.off || e.t === 'on' || e.t === 'off')) {
    const st = new Map(P.map((p) => [p, []]));
    const off = (p, at) => { const s = st.get(p).pop(); if (s != null) bars.get(p).push([s, at]); };
    for (const e of ev) { if (e.t === 'on') st.get(e.p).push(e.y - 8); if (e.on) st.get(e.to).push(e.y); if (e.t === 'off') off(e.p, e.y - 8); if (e.off) off(e.from, e.y); }
    const last = Math.max(...g.edges.map((e) => e.y));
    for (const [p, s] of st) while (s.length) off(p, last + 10);
  } else {
    ev.forEach((c, i) => {
      if (c.t !== 'msg' || c.reply || c.from === c.to || c.lost) return;
      let end = null, sent = null;
      for (let j = i + 1; j < ev.length; j++) {
        const e = ev[j];
        if (e.t !== 'msg') continue;
        if (!e.reply && e.from === c.from && e.to === c.to) break;
        if (e.from === c.to) { if (e.reply && e.to === c.from) end = e.y; else sent = e.y + (e.h || 0); }
      }
      bars.get(c.to).push([c.y, c.async ? Math.max(sent || 0, c.y + 22) : end || Math.max(sent || 0, c.y + 22)]);
    });
  }
  for (const [p, b] of bars) {
    b.sort((x, z) => x[0] - z[0]);
    p.bars = b.reduce((r, [s, t]) => { const l = r[r.length - 1]; if (l && s <= l[1] + 4) l[1] = Math.max(l[1], t); else r.push([s, t]); return r; }, []);
  }
  const edge = (p, at, dir) => p.cx + (p.bars.some(([s, t]) => at >= s - 1 && at <= t + 1) ? dir * BAR : 0);
  for (const e of g.edges) {
    const d = e.from === e.to ? 1 : Math.sign(e.to.cx - e.from.cx);
    e.x1 = edge(e.from, e.y, d); e.x2 = e.from === e.to ? edge(e.from, e.y + e.h, 1) : edge(e.to, e.y, -d);
  }
  // ---- lifelines, broken where a label, note or branch title sits on them
  const blocksOf = (p) => [
    ...out.texts.filter((t) => t.x - 4 < p.cx && t.x + t.w + 4 > p.cx).map((t) => [t.y - 1, t.y + t.h + 1]),
    ...out.notes.filter((n) => n.box.x < p.cx && n.box.x + n.box.w > p.cx).map((n) => [n.box.y, n.box.y + n.box.h]),
    ...out.frames.flatMap((f) => [[f.x0, f.kw + f.gw + 14, f.y, 28], ...f.rows.map((r) => [f.x0 + 4, r.w + 14, r.y + 2, 24])]).filter(([x, w]) => x < p.cx && x + w > p.cx).map(([, , t, h]) => [t, t + h]),
  ].sort((a, b) => a[0] - b[0]);
  for (const p of P) {
    const stop = (out.ends.find((x) => x.p === p) || { y: bottom }).y;
    p.life = []; let at = headH;
    for (const [s, t] of [...blocksOf(p), [stop, stop]]) { if (Math.min(s, stop) - at > 3) p.life.push([at, Math.min(s, stop)]); at = Math.max(at, t); }
  }
  return Object.assign(g, { out, headH, bottom, foot: g.edges.length > 10, hasActor });
}

function checkSequence(g) {
  const { out } = g, r = { overlap: 0, label: 0 };
  const t = [...out.texts, ...out.notes.map((n) => n.box), ...out.frames.flatMap((f) => [{ x: f.x0, y: f.y, w: f.kw + f.gw + 8, h: 26 }, ...f.rows.filter((x) => x.text).map((x) => ({ x: f.x0 + 10, y: x.y + 5, w: x.w, h: 19 }))])];
  t.forEach((a, i) => t.slice(i + 1).forEach((b) => { if (intersects(a, b)) r.label++; }));
  g.nodes.forEach((a, i) => g.nodes.slice(i + 1).forEach((b) => { if (intersects(a, b)) r.overlap++; }));
  return r;
}

// UML stick figure with its name underneath
function figure(S, cx, y, text, o) {
  const at = S.els.length, c = { color: '#1e1e1e', frameId: o.frameId };
  S.box(null, cx - 10, y, 20, 20, { stroke: '#1e1e1e', bg: '#f8f9fa', shape: 'ellipse', frameId: o.frameId });
  S.line([[cx, y + 20], [cx, y + 42]], c);
  S.line([[cx - 18, y + 28], [cx + 18, y + 28]], c);
  S.line([[cx - 14, y + 60], [cx, y + 42], [cx + 14, y + 60]], c);
  const t = S.text(text, 0, y + 64, { fontSize: 18, align: 'center', frameId: o.frameId });
  t.x = cx - t.width / 2;
  for (const e of S.els.slice(at)) { e.groupIds = ['act-' + t.id]; e.roundness = e.type === 'line' ? null : e.roundness; }
}

function buildSequence(S, g, ox, oy, fid) {
  const { out, headH, bottom } = g, f = { frameId: fid };
  for (const b of g.boxes) {
    if (!b.ids.length) continue;
    const x0 = Math.min(...b.ids.map((p) => p.x)) - 14, x1 = Math.max(...b.ids.map((p) => p.x + p.w)) + 14;
    S.box(null, ox + x0, oy - 34, x1 - x0, bottom + 44 + (g.foot ? headH : 0), { ...ST.lane, ...f });
    if (b.text) S.text(b.text, ox + x0 + 10, oy - 28, { fontSize: 16, color: '#495057', ...f });
  }
  for (const p of g.nodes) {
    const at = S.els.length;
    for (const [a, b] of p.life) S.line([[ox + p.cx, oy + a], [ox + p.cx, oy + b]], { color: '#adb5bd', dashed: true, ...f });
    for (const e of S.els.slice(at)) { e.groupIds = ['life-' + S.els[at].id]; }
  }
  for (const r of out.frames) {
    S.box(null, ox + r.x0, oy + r.y, r.x1 - r.x0, r.h, { stroke: '#5f3dc4', square: true, ...f });
    if (r.kind === 'rect') continue;
    S.box(null, ox + r.x0, oy + r.y, r.kw, 26, { stroke: '#5f3dc4', bg: '#f3f0ff', square: true, ...f });
    S.text(r.kind, ox + r.x0 + 12, oy + r.y + 4, { fontSize: 15, ...f });
    if (r.guard) S.text(r.guard, ox + r.x0 + r.kw + 8, oy + r.y + 4, { fontSize: 15, color: '#5f3dc4', ...f });
    for (const e of r.rows) {
      S.line([[ox + r.x0, oy + e.y], [ox + r.x1, oy + e.y]], { color: '#5f3dc4', dashed: true, ...f });
      if (e.text) S.text(e.text, ox + r.x0 + 10, oy + e.y + 5, { fontSize: 15, color: '#5f3dc4', ...f });
    }
  }
  for (const p of g.nodes) for (const [a, b] of p.bars) S.box(null, ox + p.cx - BAR, oy + a, BAR * 2, Math.max(b - a, 12), { stroke: '#1971c2', bg: '#d0ebff', square: true, ...f });
  for (const top of g.foot ? [0, bottom] : [0]) {
    for (const p of g.nodes) {
      const y = oy + top + (top ? 0 : p.y);
      if (p.actor) figure(S, ox + p.cx, y, p.text, f);
      else S.box(p.text, ox + p.x, y, p.w, p.h, { ...ST[/資料庫|DB$|SQL|Redis|快取|Mongo/i.test(p.text) ? 'datastore' : /第三方|金流|綠界|Stripe|Google|LINE|外部/i.test(p.text) ? 'external' : /前端|瀏覽器|App|網頁|client/i.test(p.text) ? 'ui' : /queue|佇列|Kafka|MQ|SQS/i.test(p.text) ? 'queue' : 'service'], fontSize: 18, ...f });
    }
  }
  for (const n of out.notes) S.box(n.text, ox + n.box.x, oy + n.box.y, n.box.w, n.box.h, { ...ST.note, fontSize: FS, align: 'center', square: true, ...f });
  for (const e of g.edges) {
    const self = e.from === e.to, y = oy + e.y, color = e.bad ? '#e03131' : '#1e1e1e', head = e.reply || e.async ? 'arrow' : 'triangle';
    const to = e.lost ? [ox + e.x2 - Math.sign(e.x2 - e.x1) * 26, y] : [ox + e.x2, self ? y + e.h : y];
    S.arrow(null, null, { fromPoint: [ox + e.x1, y], toPoint: to, via: self ? [[ox + e.from.cx + 46, y], [ox + e.from.cx + 46, y + e.h]] : [], route: 'orthogonal', dashed: e.reply, color, endArrowhead: head, startArrowhead: e.both ? head : null, ...f });
    if (e.lost) { const t = S.text('✕', to[0], y, { fontSize: 20, color, ...f }); t.x += Math.sign(e.x2 - e.x1) * 10 - t.width / 2; t.y -= t.height / 2; }
    if (e.text) S.text(e.text, ox + e.lab.x, oy + e.lab.y, { fontSize: FS, color, align: self ? 'left' : 'center', ...f });
  }
  for (const x of out.ends) { const t = S.text('✕', ox + x.p.cx, oy + x.y, { fontSize: 24, color: '#e03131', ...f }); t.x -= t.width / 2; t.y -= t.height / 2; }
  const xs = [...g.nodes.flatMap((p) => [p.x, p.x + p.w]), ...out.frames.flatMap((r) => [r.x0, r.x1]), ...out.notes.map((n) => n.box.x)];
  return { left: Math.min(...xs), bottom: bottom + (g.foot ? headH : 0) };
}

module.exports = { parseSequence, layoutSequence, checkSequence, buildSequence };
