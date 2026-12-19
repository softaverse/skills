// One arrow between two shapes of an existing drawing: right angles, around whatever is in the way.
'use strict';
const { bbox } = require('./lib');

class Heap {
  constructor() { this.a = []; }
  push(k, v) { const a = this.a; let i = a.push([k, v]) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, r = a[0], l = a.pop(); if (a.length) { a[0] = l; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } } return r; }
}
const D = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // right, down, left, up
const segs = (pts) => pts.slice(1).map((p, i) => [pts[i], p]);
const uniq = (a) => [...new Set(a.map(Math.round))].sort((x, y) => x - y);
// does the segment p-q touch the box (grown by m)?
function hits([p, q], b, m = 0) {
  let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1];
  for (const [d, o, lo, hi] of [[dx, p[0], b.x - m, b.x + b.w + m], [dy, p[1], b.y - m, b.y + b.h + m]]) {
    if (Math.abs(d) < 1e-9) { if (o <= lo || o >= hi) return false; continue; }
    const a = (lo - o) / d, c = (hi - o) / d; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
  }
  return t1 - t0 > 1e-6;
}
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const crosses = ([a, b], [c, d]) => side(a, b, c) * side(a, b, d) < -1e-6 && side(c, d, a) * side(c, d, b) < -1e-6;

// another line runs next to this stretch, so close that a label would cover both
const beside = (l, s, t) => { const k = t % 2, o = 1 - k; return Math.abs(l[0][o] - l[1][o]) < 2 && Math.abs(l[0][o] - s[0][o]) < 20 && Math.min(l[0][k], l[1][k]) < s[1][k] - 1 && Math.max(l[0][k], l[1][k]) > s[0][k] + 1; };

// near its own shape an arrow may only run straight out of a side, not along it
const grazes = (s, q, t) => hits(s, q, 10) && (hits(s, q, -1) || (t % 2 ? s[0][0] <= q.x + 2 || s[0][0] >= q.x + q.w - 2 : s[0][1] <= q.y + 2 || s[0][1] >= q.y + q.h - 2));

// places on the outline where an arrow may start; only rectangles have room next to the middle
function ports(b, type, aim) {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, out = [], rect = !/ellipse|diamond/.test(type);
  const spread = (c, size, want) => (rect ? [[c, 0], [c - size / 4, 25], [c + size / 4, 25], ...(want != null && Math.abs(want - c) < size / 2 - 8 ? [[want, Math.abs(want - c) < 1 ? 0 : 8]] : [])] : [[c, 0]]);
  const within = (lo, hi, l2, h2) => { const s = Math.max(lo, l2), e = Math.min(hi, h2); return e - s > 16 ? (s + e) / 2 : null; };
  for (const [y, w] of spread(cy, b.h, aim && within(b.y, b.y + b.h, aim.y, aim.y + aim.h))) out.push({ p: [b.x + b.w, y], d: 0, w }, { p: [b.x, y], d: 2, w });
  for (const [x, w] of spread(cx, b.w, aim && within(b.x, b.x + b.w, aim.x, aim.x + aim.w))) out.push({ p: [x, b.y + b.h], d: 1, w }, { p: [x, b.y], d: 3, w });
  return out;
}

// a, b: { box, type }; blocks: boxes to avoid; texts: boxes better not touched; lines: polylines of other arrows
function route(a, b, { blocks = [], texts = [], lines = [], label = null, near = null }) {
  const R = 260, area = { x: Math.min(a.box.x, b.box.x) - R, y: Math.min(a.box.y, b.box.y) - R };
  area.w = Math.max(a.box.x + a.box.w, b.box.x + b.box.w) + R - area.x; area.h = Math.max(a.box.y + a.box.h, b.box.y + b.box.h) + R - area.y;
  const inArea = (q) => q.x < area.x + area.w && q.x + q.w > area.x && q.y < area.y + area.h && q.y + q.h > area.y;
  const B = blocks.filter(inArea), T = texts.filter(inArea), L = lines.flatMap(segs).filter((s) => hits(s, area));
  const from = ports(a.box, a.type, b.box), to = ports(b.box, b.type, a.box), all = [a.box, b.box, ...B], G = 22;
  const gaps = (k, s) => { const mid = []; const A = a.box, Z = b.box, lo = Math.min(A[k] + A[s], Z[k] + Z[s]), hi = Math.max(A[k], Z[k]); if (hi > lo) mid.push((lo + hi) / 2); return mid; };
  let xs = uniq([...from, ...to].map((q) => q.p[0]).concat(all.flatMap((q) => [q.x - G, q.x + q.w + G]), gaps('x', 'w'))), ys = uniq([...from, ...to].map((q) => q.p[1]).concat(all.flatMap((q) => [q.y - G, q.y + q.h + G]), gaps('y', 'h')));
  xs = xs.filter((x) => x >= area.x && x <= area.x + area.w); ys = ys.filter((y) => y >= area.y && y <= area.y + area.h);
  const nx = xs.length, ny = ys.length, P = (i, j) => j * nx + i, memo = new Map();
  // cost of one grid step, Infinity when it runs through a shape
  const step = (i, j, t) => {
    const k = P(i, j) * 2 + (t % 2);
    if (memo.has(k)) return memo.get(k);
    const s = [[xs[i], ys[j]], t % 2 ? [xs[i], ys[j + 1]] : [xs[i + 1], ys[j]]], len = Math.abs(s[1][0] - s[0][0]) + Math.abs(s[1][1] - s[0][1]);
    let c = len;
    if (grazes(s, a.box, t) || grazes(s, b.box, t) || B.some((q) => hits(s, q, 6))) c = Infinity;
    else {
      c += T.filter((q) => hits(s, q, 2)).length * 220;
      for (const l of L) {
        const along = t % 2 ? Math.abs(l[0][0] - l[1][0]) < 2 && Math.abs(l[0][0] - s[0][0]) < 8 && Math.min(l[0][1], l[1][1]) < s[1][1] - 1 && Math.max(l[0][1], l[1][1]) > s[0][1] + 1 : Math.abs(l[0][1] - l[1][1]) < 2 && Math.abs(l[0][1] - s[0][1]) < 8 && Math.min(l[0][0], l[1][0]) < s[1][0] - 1 && Math.max(l[0][0], l[1][0]) > s[0][0] + 1;
        if (along) c += 400; else if (beside(l, s, t)) c += 25 + len * 0.3; else if (hits(l, { x: s[0][0] - (t % 2), y: s[0][1] - 1 + (t % 2), w: s[1][0] - s[0][0] + 2 * (t % 2), h: s[1][1] - s[0][1] + 2 * (1 - (t % 2)) })) c += 260;
      }
    }
    memo.set(k, c); return c;
  };
  const at = (q) => [xs.indexOf(Math.round(q.p[0])), ys.indexOf(Math.round(q.p[1]))];
  const taken = (p) => (L.some((l) => l.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 9)) ? 90 : 0);
  const dist = new Map(), prev = new Map(), q = new Heap(), goal = new Map(), start = new Map();
  for (const o of from) { const [i, j] = at(o); if (i < 0 || j < 0) continue; const s = P(i, j) * 4 + o.d, c = o.w + taken(o.p) + (near && near.from ? Math.hypot(near.from[0] - o.p[0], near.from[1] - o.p[1]) * 0.6 : 0); if (c < (dist.get(s) ?? Infinity)) { dist.set(s, c); start.set(s, o); q.push(c, s); } }
  for (const o of to) { const [i, j] = at(o); if (i < 0 || j < 0) continue; goal.set(P(i, j) * 4 + ((o.d + 2) % 4), { o, c: o.w + taken(o.p) + (near && near.to ? Math.hypot(near.to[0] - o.p[0], near.to[1] - o.p[1]) * 0.6 : 0) }); }
  let best = null;
  while (q.a.length) {
    const [c, s] = q.pop(); if (c > dist.get(s)) continue;
    if (best && c >= best.c) break;
    if (goal.has(s) && prev.has(s)) { const t = c + goal.get(s).c; if (!best || t < best.c) best = { c: t, s }; }
    const p = s >> 2, d = s & 3, i = p % nx, j = (p / nx) | 0;
    for (let t = 0; t < 4; t++) {
      if (t === (d + 2) % 4 || (!prev.has(s) && t !== d)) continue;
      const ni = i + D[t][0], nj = j + D[t][1]; if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
      const w = step(Math.min(i, ni), Math.min(j, nj), t); if (w === Infinity) continue;
      const ns = P(ni, nj) * 4 + t, nc = c + w + (t !== d ? 70 : 0);
      if (nc < (dist.get(ns) ?? Infinity)) { dist.set(ns, nc); prev.set(ns, s); q.push(nc, ns); }
    }
  }
  if (!best) return null;
  const path = []; for (let s = best.s; s != null; s = prev.get(s)) path.unshift(s);
  const pts = path.map((s) => [xs[(s >> 2) % nx], ys[((s >> 2) / nx) | 0]]);
  const out = pts.filter((p, k) => !k || k === pts.length - 1 || !((pts[k - 1][0] === p[0] && p[0] === pts[k + 1][0]) || (pts[k - 1][1] === p[1] && p[1] === pts[k + 1][1])));
  // the grid is whole pixels; the ends go exactly to their spot, or Excalidraw misses the tip of a diamond later
  const exact = (k, n, o) => { const c = o.d % 2 ? 0 : 1, v = o.p[c]; out[k] = [...o.p]; if (n !== (k ? 0 : out.length - 1)) out[n] = c ? [out[n][0], v] : [v, out[n][1]]; };
  const s0 = path[0], o0 = start.get(s0), o1 = goal.get(best.s).o;
  if (out.length > 1) { exact(0, 1, o0); exact(out.length - 1, out.length - 2, o1); if (out.length === 2) { const c = o0.d % 2 ? 0 : 1, tip = /diamond|ellipse/.test(b.type) ? out[1][c] : out[0][c]; out[0][c] = out[1][c] = tip; } }
  return out;
}

// Straight line between two shapes, from outline to outline.
function straight(a, b) {
  const mid = (q) => [q.box.x + q.box.w / 2, q.box.y + q.box.h / 2], ca = mid(a), cb = mid(b);
  const edge = (q, c, o) => {
    const dx = o[0] - c[0], dy = o[1] - c[1], w = q.box.w / 2, h = q.box.h / 2; if (!dx && !dy) return c;
    const k = q.type === 'ellipse' ? 1 / Math.hypot(dx / w, dy / h) : q.type === 'diamond' ? 1 / (Math.abs(dx) / w + Math.abs(dy) / h) : Math.min(dx ? w / Math.abs(dx) : Infinity, dy ? h / Math.abs(dy) : Infinity);
    return [c[0] + dx * k, c[1] + dy * k];
  };
  return [edge(a, ca, cb), edge(b, cb, ca)];
}

// Excalidraw itself puts an arrow's label on the middle point (odd count) or the middle of the middle stretch (even
// count), whatever x/y the text has.
function labelPoint(pts) {
  const n = pts.length, k = n >> 1;
  return n % 2 ? pts[k] : [(pts[k - 1][0] + pts[k][0]) / 2, (pts[k - 1][1] + pts[k][1]) / 2];
}
// Best spot for a label of size z. When the natural one is taken, extra points on the line move the middle there.
function pinLabel(pts, z, busy) {
  const S = segs(pts), len = S.map(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1])), total = len.reduce((s, l) => s + l, 0);
  const box = ([x, y]) => ({ x: x - z.w / 2, y: y - z.h / 2, w: z.w, h: z.h }), natural = labelPoint(pts), tries = [{ p: natural, c: busy(box(natural)) * 200 }];
  for (let f = 0.11; f < 0.9; f += 0.03) {
    let r = f * total, i = 0; while (i < S.length - 1 && r > len[i]) r -= len[i++];
    const k = len[i] ? r / len[i] : 0, p = [S[i][0][0] + (S[i][1][0] - S[i][0][0]) * k, S[i][0][1] + (S[i][1][1] - S[i][0][1]) * k];
    tries.push({ p, i, c: 30 + Math.abs(f - 0.5) * 60 + busy(box(p)) * 200 });
  }
  const best = tries.sort((a, b) => a.c - b.c)[0];
  if (best.i == null) return pts;
  const left = pts.slice(0, best.i + 1), right = pts.slice(best.i + 1), cut = (a, b, n) => Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * (k + 1)) / (n + 1), a[1] + ((b[1] - a[1]) * (k + 1)) / (n + 1)]);
  const d = left.length - right.length;
  if (d < 0) left.push(...cut(left[left.length - 1], best.p, -d)); else if (d > 0) right.unshift(...cut(best.p, right[0], d));
  return [...left, best.p, ...right];
}
module.exports = { route, straight, labelPoint, pinLabel, segs, hits, crosses, bbox };
