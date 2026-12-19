// Shapes Excalidraw does not have (cylinder, stick figure, component, 3D node, port…), built from lines around an
// invisible box. The box holds the text and the arrows; everything is grouped, so a symbol moves as one.
'use strict';
const ST = require('./styles.json');
const { measure, wrap, Scene } = require('./lib');

const DEPTH = 12, TAB = 16; // 3D edge of a deployment node, tab of a package
const ICON = { datastore: 'cylinder', queue: 'queue', actor: 'figure', cloud: 'cloud', component: 'component', artifact: 'artifact', device: 'cube', package: 'folder', store: 'store', ref: 'ref', interface: 'ball', port: 'port', person: 'person', event: 'event', eventmid: 'event', eventend: 'event', gateway: 'gateway', task: 'task' };
const symbolOf = (n) => (n.fields || n.attrs ? null : ICON[n.style]);
// extra room each symbol needs around its text: [width, height]
const EXTRA = { cylinder: [0, 22], queue: [44, 0], cloud: [56, 36], component: [40, 14], artifact: [40, 6], cube: [DEPTH, DEPTH], folder: [0, TAB], store: [24, 0], ref: [20, 34], person: [0, 34], task: [10, 8] };

// title + small lines (C4 boxes: name, [type: technology], description)
const richText = (n) => [{ t: n.text, fs: 20 }, ...n.rich];
function symbolSize(n) {
  const k = symbolOf(n);
  if (k === 'ball') { n.text = wrap(n.text, 13); return { w: 26, h: 26 }; }
  if (k === 'port') return { w: 16, h: 16 };
  if (k === 'event' || k === 'gateway') { n.text = wrap(n.text, 7); const d = k === 'event' ? 42 : 56; return { w: d, h: d }; }
  if (k === 'figure') { n.text = wrap(n.text, 10); const z = measure(n.text, 18); return { w: Math.max(z.w, 44), h: 66 + z.h }; }
  let s;
  if (n.rich) {
    n.text = wrap(n.text, 13);
    const z = richText(n).map((l) => measure(l.t, l.fs));
    s = { w: Math.max(170, ...z.map((x) => x.w + 36)), h: z.reduce((a, x) => a + x.h + 4, 0) + 26 };
  } else {
    n.text = wrap(n.text, 13);
    s = Scene.autoSize(n.text, 20, ST[n.style].shape || 'rectangle');
    s = { w: Math.max(s.w, 120), h: Math.max(s.h, 60) };
  }
  const [w, h] = EXTRA[k] || [0, 0];
  return { w: s.w + w, h: s.h + h };
}

const arc = (cx, cy, rx, ry, from, to, steps = 12) => Array.from({ length: steps + 1 }, (_, i) => { const a = from + ((to - from) * i) / steps; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });

function drawSymbol(S, n, x, y, frameId) {
  const k = symbolOf(n), st = ST[n.style], at = S.els.length, { w, h } = n, c = { color: st.stroke, frameId };
  const poly = (pts, bg) => { const e = S.line([...pts, pts[0]], c); e.backgroundColor = bg || st.bg; return e; };
  const box = (X, Y, W, H, o = {}) => S.box(null, X, Y, W, H, { ...st, shape: 'rectangle', frameId, ...o });
  let inner = [x, y, w, h], hidden = true; // where the text goes
  if (k === 'cylinder') {
    const r = 9;
    poly([...arc(x + w / 2, y + r, w / 2, r, Math.PI, 0, 1), ...arc(x + w / 2, y + h - r, w / 2, r, 0, Math.PI)]);
    box(x, y, w, r * 2, { shape: 'ellipse' });
    inner = [x, y + 14, w, h - 14];
  } else if (k === 'queue') {
    box(x, y, w, h, { square: true });
    for (const d of [12, 24]) S.line([[x + w - d, y], [x + w - d, y + h]], c);
    inner = [x, y, w - 24, h];
  } else if (k === 'cloud') {
    // bumps that only touch, so the outline never crosses itself
    const ry = h * 0.2, side = w * 0.05, bump = [0.2, 0.5, 0.8], rx = w * 0.15;
    poly([...bump.flatMap((f) => arc(x + w * f, y + ry, rx, ry, Math.PI, 2 * Math.PI, 8)), ...arc(x + w - side, y + h / 2, side, h / 2 - ry, -Math.PI / 2, Math.PI / 2, 8), ...[...bump].reverse().flatMap((f) => arc(x + w * f, y + h - ry, rx, ry, 0, Math.PI, 8)), ...arc(x + side, y + h / 2, side, h / 2 - ry, Math.PI / 2, 1.5 * Math.PI, 8)]);
  } else if (k === 'component') {
    box(x, y, w, h, { square: true });
    box(x + w - 30, y + 8, 18, 22, { square: true });
    for (const d of [12, 20]) box(x + w - 35, y + d, 10, 5, { square: true });
    inner = [x, y + 8, w - 24, h - 8];
  } else if (k === 'artifact') {
    box(x, y, w, h, { square: true });
    poly([[x + w - 28, y + 8], [x + w - 17, y + 8], [x + w - 10, y + 15], [x + w - 10, y + 32], [x + w - 28, y + 32]], '#ffffff');
    S.line([[x + w - 17, y + 8], [x + w - 17, y + 15], [x + w - 10, y + 15]], c);
    inner = [x, y, w - 20, h];
  } else if (k === 'cube') { cube(S, x, y, w, h, st, frameId); inner = [x, y + DEPTH, w - DEPTH, h - DEPTH]; }
  else if (k === 'folder') { box(x, y, Math.min(60, w / 2), TAB, { square: true }); box(x, y + TAB, w, h - TAB, { square: true }); inner = [x, y + TAB, w, h - TAB]; }
  else if (k === 'store') {
    const e = box(x, y, w, h, { square: true }); e.strokeColor = 'transparent';
    S.line([[x + w, y], [x, y], [x, y + h], [x + w, y + h]], c); S.line([[x + 12, y], [x + 12, y + h]], c);
    inner = [x + 12, y, w - 12, h];
  } else if (k === 'ref') { box(x, y, w, h, { square: true }); box(x, y, 42, 24, { square: true, bg: '#e5dbff' }); S.text('ref', x + 9, y + 3, { fontSize: 14, frameId }); inner = [x, y + 22, w, h - 22]; }
  else if (k === 'person') {
    box(x, y + 30, w, h - 30); box(x + w / 2 - 21, y, 42, 42, { shape: 'ellipse' });
    inner = [x, y + 38, w, h - 38];
  } else if (k === 'ball') {
    const b = box(x, y, w, h, { shape: 'ellipse' }), z = measure(n.text, 16);
    S.text(n.text, x + w / 2 - z.w / 2, y + h + 6, { fontSize: 16, align: 'center', frameId });
    return group(S, at, b);
  } else if (k === 'port') {
    const b = box(x, y, w, h, { square: true });
    S.text(n.text, n.lab.x + x - n.x, n.lab.y + y - n.y, { fontSize: 14, frameId });
    return group(S, at, b);
  } else if (k === 'event' || k === 'gateway') {
    const b = box(x, y, w, h, { shape: st.shape }), cx = x + w / 2, cy = y + h / 2;
    if (n.style === 'eventmid') box(x + 5, y + 5, w - 10, h - 10, { shape: 'ellipse', bg: 'transparent', strokeWidth: 1 });
    drawMark(S, n.mark, cx, cy, { color: st.stroke, frameId });
    if (n.text && n.lab) S.text(n.text, n.lab.x + x - n.x, n.lab.y + y - n.y, { fontSize: 16, align: 'center', frameId });
    return group(S, at, b);
  } else if (k === 'task') {
    const b = box(x, y, w, h);
    if (n.mark === 'sub') { box(x + w / 2 - 8, y + h - 18, 16, 16, { square: true, strokeWidth: 1 }); S.line([[x + w / 2 - 5, y + h - 10], [x + w / 2 + 5, y + h - 10]], c); S.line([[x + w / 2, y + h - 15], [x + w / 2, y + h - 5]], c); }
    else if (TASK[n.mark]) S.text(TASK[n.mark], x + 6, y + 4, { fontSize: 14, frameId });
    S.box(n.text, x, y + (n.mark === 'sub' ? 0 : 6), w, h - (n.mark === 'sub' ? 14 : 6), { stroke: 'transparent', fontSize: 20, align: 'center', frameId });
    return group(S, at, b);
  } else if (k === 'figure') {
    const cx = x + w / 2, black = { color: st.stroke, frameId };
    box(cx - 10, y, 20, 20, { shape: 'ellipse' });
    S.line([[cx, y + 20], [cx, y + 42]], black); S.line([[cx - 18, y + 28], [cx + 18, y + 28]], black); S.line([[cx - 14, y + 60], [cx, y + 42], [cx + 14, y + 60]], black);
    const z = measure(n.text, 18);
    S.text(n.text, cx - z.w / 2, y + 64, { fontSize: 18, align: 'center', frameId });
    return group(S, at, S.box(null, x, y, w, h, { stroke: 'transparent', square: true, frameId }));
  } else { hidden = false; }
  if (n.rich) {
    const b = hidden ? null : S.box(null, x, y, w, h, { ...st, frameId }), lines = richText(n), tot = lines.reduce((s, l) => s + measure(l.t, l.fs).h + 4, -4);
    let cy = inner[1] + (inner[3] - tot) / 2;
    for (const l of lines) { const z = measure(l.t, l.fs); S.text(l.t, inner[0] + (inner[2] - z.w) / 2, cy, { fontSize: l.fs, align: 'center', color: l.color, frameId }); cy += z.h + 4; }
    return group(S, at, b || S.box(null, x, y, w, h, { stroke: 'transparent', square: true, frameId }));
  }
  // text in its own box; arrows hold on to the same box
  return group(S, at, S.box(n.text, ...inner, { stroke: 'transparent', square: true, fontSize: 20, align: 'center', frameId }));
}
// signs inside BPMN events and gateways
const TASK = { user: '👤', manual: '✋', service: '⚙️', script: '📜', send: '📤', receive: '📥' };
function drawMark(S, mark, cx, cy, c) {
  const L = (...p) => S.line(p.map(([a, b]) => [cx + a, cy + b]), c);
  if (mark === 'xor') { L([-8, -8], [8, 8]); L([-8, 8], [8, -8]); }
  else if (mark === 'and') { L([-11, 0], [11, 0]); L([0, -11], [0, 11]); }
  else if (mark === 'or') S.box(null, cx - 10, cy - 10, 20, 20, { stroke: c.color, shape: 'ellipse', frameId: c.frameId });
  else if (mark === 'timer') { S.box(null, cx - 10, cy - 10, 20, 20, { stroke: c.color, bg: '#ffffff', shape: 'ellipse', strokeWidth: 1, frameId: c.frameId }); L([0, -7], [0, 0], [5, 3]); }
  else if (mark === 'message') { S.box(null, cx - 10, cy - 7, 20, 14, { stroke: c.color, bg: '#ffffff', square: true, strokeWidth: 1, frameId: c.frameId }); L([-10, -7], [0, 1], [10, -7]); }
  else if (mark === 'error') L([-8, 8], [-3, -6], [3, 4], [8, -8]);
  else if (mark === 'stop') S.box(null, cx - 10, cy - 10, 20, 20, { stroke: c.color, bg: c.color, shape: 'ellipse', frameId: c.frameId });
}
function group(S, at, main) {
  for (const e of S.els.slice(at)) e.groupIds = ['sym-' + main.id];
  return main;
}

// front face plus top and right side
function cube(S, x, y, w, h, st, frameId) {
  const d = DEPTH, c = { color: st.stroke, frameId };
  const side = (pts) => { const e = S.line([...pts, pts[0]], c); e.backgroundColor = '#dee2e6'; return e; };
  side([[x, y + d], [x + d, y], [x + w, y], [x + w - d, y + d]]);
  side([[x + w - d, y + d], [x + w, y], [x + w, y + h - d], [x + w - d, y + h]]);
  return S.box(null, x, y + d, w - d, h - d, { ...st, square: true, frameId });
}

// Containers: system boundary, 3D node, package folder, class with parts, trust boundary.
const RED = '#e03131';
function drawGroup(S, g, x, X, Y, frameId) {
  const at = S.els.length, { w, h } = x, look = x.look;
  const label = (t, dx, dy, color = '#495057', fontSize = 18) => t && S.text(t, X + dx, Y + dy, { fontSize, color, frameId });
  let b;
  if (look === 'lane' || look === 'pool') {
    const pool = look === 'pool', odd = g.groups.filter((y) => y.look === 'lane').indexOf(x) % 2, z = measure(x.label, 18), hw = x.closed ? w : x.headW;
    b = S.box(null, X, Y, w, h, { stroke: pool ? '#495057' : '#adb5bd', bg: pool ? '#ffffff' : odd ? '#ffffff' : '#f8f9fa', square: true, frameId });
    if (!x.closed) S.box(null, X, Y, hw, h, { stroke: pool ? '#495057' : '#adb5bd', bg: pool ? '#dee2e6' : '#e9ecef', square: true, frameId });
    for (const e of S.els.slice(at)) e.roughness = 0; // long hand-drawn borders bend into the lanes
    S.text(x.label, X + (hw - z.w) / 2, Y + (h - z.h) / 2, { fontSize: 18, align: 'center', frameId });
    return group(S, at, b);
  }
  if (look === 'cube') { b = cube(S, X, Y, w, h, { stroke: '#495057', bg: '#f8f9fa' }, frameId); label(x.label, 12 + (x.lx || 0), DEPTH + 8); }
  else if (look === 'folder') {
    const tw = Math.max(measure(x.label, 18).w + 24, 70), o = { stroke: '#5f3dc4', square: true, frameId };
    S.box(null, X + (x.lx || 0), Y, tw, 32, { ...o, bg: '#f3f0ff' }); b = S.box(null, X, Y + 32, w, h - 32, { ...o, bg: '#ffffff' }); label(x.label, 12 + (x.lx || 0), 5);
  } else if (look === 'class') {
    b = S.box(null, X, Y, w, h, { stroke: '#1971c2', bg: '#ffffff', square: true, frameId });
    const t = label(x.label, 0, 8, '#1e1e1e', 20); t.x = X + (w - t.width) / 2;
    S.line([[X, Y + 40], [X + w, Y + 40]], { color: '#1971c2', frameId });
  } else if (look === 'trust') { b = S.box(null, X, Y, w, h, { stroke: RED, dashed: true, frameId }); label(x.label, 12 + (x.lx || 0), 10, RED); }
  else if (look === 'solid') { b = S.box(null, X, Y, w, h, { stroke: '#495057', square: true, frameId }); label(x.label, 12 + (x.lx || 0), 10); }
  else { b = S.box(null, X, Y, w, h, { ...ST.group, ...(x.solid ? { dashed: false, stroke: '#1971c2' } : {}), frameId }); label(x.label, 12 + (x.lx || 0), 10); return b; }
  return look === 'solid' || look === 'trust' ? b : group(S, at, b);
}
// room inside each container: [top, left, bottom, right]
const PAD = { cube: [62, 35, 30, 47], folder: [70, 35, 30, 35], class: [75, 35, 35, 35] };

module.exports = { TAB, symbolOf, symbolSize, drawSymbol, drawGroup, PAD };
