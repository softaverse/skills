// Mind map: an indented outline → topic in the middle, branches left and right, one colour per main branch.
'use strict';
const { measure, wrap } = require('./lib');

const COLORS = [['#1971c2', '#e7f5ff'], ['#2f9e44', '#ebfbee'], ['#e8590c', '#fff4e6'], ['#5f3dc4', '#f3f0ff'], ['#c2255c', '#fff0f6'], ['#0c8599', '#e3fafc'], ['#e67700', '#fff9db'], ['#495057', '#f1f3f5']];
const LOOK = [{ fs: 28, em: 9, px: 60, py: 44 }, { fs: 20, em: 11, px: 36, py: 24 }, { fs: 16, em: 15, px: 24, py: 16 }]; // by depth
const VG = [0, 34, 14], HG = [90, 70, 50];
const look = (d) => LOOK[Math.min(d, 2)];

function parse(src) {
  const g = { kind: 'mindmap', title: '', nodes: [], edges: [], groups: [], notes: [], alerts: [], unit: ['個主題', '條連線'] }, stack = [];
  const clean = (t) => t.replace(/^(?:[-*•+]|\d+[.)、])\s+/, '').replace(/^\w*(?:\(\((.*)\)\)|\[(.*)\]|\{\{(.*)\}\})$/, '$1$2$3').replace(/<br\s*\/?>|\\n/g, '\n').trim();
  const push = (text, depth, up) => { const n = { id: 'n' + g.nodes.length, text, depth, kids: [], up }; g.nodes.push(n); if (up) { up.kids.push(n); g.edges.push({ from: up.id, to: n.id }); } return n; };
  let root = null;
  for (const raw of src.split('\n')) {
    const l = raw.trim();
    if (!l || l.startsWith('%%') || l.startsWith('```')) continue;
    let m;
    if ((m = l.match(/^mindMap\s+(.+)$/i))) { g.title = clean(m[1]); root = push(g.title, 0); continue; }
    if (/^mindmap$/i.test(l)) continue;
    if ((m = l.match(/^title\s+(.+)$/))) { g.title = m[1]; continue; }
    if ((m = l.match(/^#(!)?\s*(.+)$/))) { (m[1] ? g.alerts : g.notes).push(m[2]); continue; }
    const text = clean(l), col = raw.replace(/[\t\u3000]/g, '  ').match(/^ */)[0].length;
    if (!root) { root = push(text, 0); g.title = g.title || text; continue; }
    if (text === root.text && !root.kids.length) continue; // the topic repeated on the first line
    while (stack.length && stack[stack.length - 1].col >= col) stack.pop();
    const up = stack.length ? stack[stack.length - 1].n : root;
    stack.push({ col, n: push(text, up.depth + 1, up) });
  }
  if (!root || !root.kids.length) throw new Error('心智圖要有中心主題和至少一個分支');
  root.kids.forEach((b, i) => (function paint(n) { n.color = COLORS[i % COLORS.length]; n.kids.forEach(paint); })(b));
  g.layout = () => layout(g, root);
  g.build = (S, ox, oy, fid) => build(S, g, ox, oy, fid);
  return g;
}

function layout(g, root) {
  for (const n of g.nodes) { const k = look(n.depth); n.text = wrap(n.text, k.em); const z = measure(n.text, k.fs); n.w = Math.max(z.w + k.px, 60); n.h = z.h + k.py; if (!n.depth) { n.w = z.w / 0.72 + 40; n.h = z.h / 0.72 + 40; } }
  const gapY = (d) => VG[Math.min(d, 2)];
  const tall = (n) => (n.tall = Math.max(n.h, n.kids.reduce((s, c) => s + tall(c), 0) + gapY(n.depth + 1) * Math.max(0, n.kids.length - 1)));
  tall(root);
  // clockwise: the first branches go right, the rest left, both sides about equally tall
  const B = root.kids, sum = (a) => a.reduce((s, b) => s + b.tall + VG[1], 0);
  let cut = B.length;
  if (B.length > 2) { let best = Infinity; for (let k = 1; k < B.length; k++) { const d = Math.abs(sum(B.slice(0, k)) - sum(B.slice(k))); if (d < best) { best = d; cut = k; } } } else if (B.length === 2) cut = 1;
  Object.assign(root, { x: -root.w / 2, y: -root.h / 2 });
  const put = (n, kids, dir) => {
    let y = n.y + n.h / 2 - (sumOf(kids, n.depth + 1)) / 2;
    for (const c of kids) { c.dir = dir; c.x = dir > 0 ? n.x + n.w + HG[Math.min(n.depth, 2)] : n.x - HG[Math.min(n.depth, 2)] - c.w; c.y = y + c.tall / 2 - c.h / 2; y += c.tall + gapY(n.depth + 1); put(c, c.kids, dir); }
  };
  const sumOf = (kids, d) => kids.reduce((s, c) => s + c.tall, 0) + gapY(d) * Math.max(0, kids.length - 1);
  put(root, B.slice(0, cut), 1); put(root, B.slice(cut).reverse(), -1);
  const x0 = Math.min(...g.nodes.map((n) => n.x)), y0 = Math.min(...g.nodes.map((n) => n.y)), by = Object.fromEntries(g.nodes.map((n) => [n.id, n]));
  for (const n of g.nodes) { n.x -= x0; n.y -= y0; }
  for (const e of g.edges) {
    const a = by[e.from], b = by[e.to], q = [b.dir > 0 ? b.x : b.x + b.w, b.y + b.h / 2];
    let p = [b.dir > 0 ? a.x + a.w : a.x, a.y + a.h / 2];
    if (!a.depth) { const cx = a.x + a.w / 2, cy = a.y + a.h / 2, u = (q[0] - cx) / (a.w / 2), v = (q[1] - cy) / (a.h / 2), k = Math.hypot(u, v); p = [cx + (q[0] - cx) / k, cy + (q[1] - cy) / k]; a.style = 'final'; }
    e.pts = [p, q];
  }
}

function build(S, g, ox, oy, fid) {
  const els = {};
  for (const n of g.nodes) {
    const k = look(n.depth), [stroke, bg] = n.color || ['#1e1e1e', '#ffec99'];
    els[n.id] = S.box(n.text, ox + n.x, oy + n.y, n.w, n.h, { stroke, bg: n.depth < 2 ? bg : '#ffffff', shape: n.depth ? 'rectangle' : 'ellipse', strokeWidth: n.depth < 2 ? 2 : 1, fontSize: k.fs, frameId: fid });
  }
  // bound lines without heads: they follow when a topic is dragged
  for (const e of g.edges) { const n = g.nodes.find((x) => x.id === e.to); S.arrow(els[e.from], els[e.to], { fromPoint: [ox + e.pts[0][0], oy + e.pts[0][1]], toPoint: [ox + e.pts[1][0], oy + e.pts[1][1]], endArrowhead: null, color: n.color[0], strokeWidth: n.depth === 1 ? 4 : 2, frameId: fid }); }
  return { bottom: Math.max(...g.nodes.map((n) => n.y + n.h)) };
}
module.exports = { parse };
