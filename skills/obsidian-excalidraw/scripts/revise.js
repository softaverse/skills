#!/usr/bin/env node
// Change an existing drawing in place: only what is asked for, everything else stays where the user put it.
//   node revise.js "<file.excalidraw.md>" --out <candidate.excalidraw.md> [--preview p.png] [--hash <from marks.js>] [--write] < ops.json
// --write: write the file right away when the checks are clean
// Writes a candidate (the file itself is untouched) for commit.js. Format: references/revise.md
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib');
const { read, lids, marks, markOf, union, flat, dist, ends } = require('./shapes');
const { route, straight, labelPoint, pinLabel, segs, hits, crosses } = require('./route');
const STYLES = require('./styles.json');
const { Scene, measure, bbox, intersects, contains } = L;

const GAP = { x: 70, y: 60 };
const grow = (b, m) => ({ x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m });
const START = { x: 'x', y: 'y' }, SIZE = { x: 'w', y: 'h' };
const one = (s) => String(s || '').replace(/\s*\n\s*/g, ' ');

class Reviser {
  constructor(doc) {
    this.doc = doc; this.S = new Scene(doc); this.ids = {}; this.laid = new Set(); this.log = []; this.notes = [];
    this.marks = marks(this.S).list; this.was = new Map(this.S.live().map((e) => [e.id, [e.x, e.y]])); this.refresh();
    this.aimed = new Set(); this.square = new Map(this.M.edges.map((e) => [e.a.id, legs(this.path(e.a))]).filter(([, d]) => d)); // arrows made of level and upright pieces only
    const live = this.S.live().filter((e) => !markOf(e)), host = lids(live);
    this.lids = live.filter(host).map((e) => { const o = host(e); return { e, o, w: e.width / o.width, h: e.height / o.height, wide: e.width / o.width > e.height / o.height }; });
    this.before = this.problems();
    this.linked = new Set(this.M.edges.flatMap((e) => [e.from, e.to]).filter(Boolean).map((u) => u.id));
  }
  refresh() { this.M = read(this.S); return this.M; }

  // ---------------------------------------------------------------- what the caller points at
  // ref: id given earlier in this call, element id (or its unique start), or the exact label
  find(ref) {
    if (typeof ref !== 'string' || !ref) throw new Error(`bad reference ${JSON.stringify(ref)}`);
    const id = this.ids[ref] || ref, live = this.S.live();
    let e = live.find((x) => x.id === id);
    if (!e && id.length > 3) { const c = live.filter((x) => x.id.startsWith(id)); if (c.length === 1) e = c[0]; }
    if (!e) {
      const c = [...this.M.units.filter((u) => flat(u.label) === flat(ref)), ...this.M.edges.filter((x) => x.label && flat(x.label.text) === flat(ref))];
      if (c.length > 1) throw new Error(`"${ref}" is written in ${c.length} places, use the id: ${c.map((x) => (x.a ? x.a.id : x.id)).join(', ')}`);
      if (!c.length) throw new Error(`"${ref}" is not in the drawing`);
      return c[0].a ? { edge: c[0] } : { unit: c[0] };
    }
    if (e.type === 'arrow') return { edge: this.M.edges.find((x) => x.a === e) };
    if (e.type === 'frame') return { frame: e };
    const host = e.containerId && this.S.byId(e.containerId);
    if (host && host.type === 'arrow') return { edge: this.M.edges.find((x) => x.a === host) };
    const unit = this.M.unitOf.get(e.id);
    if (!unit) throw new Error(`"${ref}" is a mark, not part of the drawing`);
    return { unit, text: e.type === 'text' ? e : null };
  }
  unit(ref) { const r = this.find(ref); if (!r.unit) throw new Error(`"${ref}" is not a shape`); return r.unit; }
  edge(ref) {
    if (Array.isArray(ref)) {
      const [a, b] = ref.map((r) => this.unit(r)), c = this.M.edges.filter((e) => e.from === a && e.to === b);
      if (c.length !== 1) throw new Error(`${c.length} arrows from "${one(a.label)}" to "${one(b.label)}"`);
      return c[0];
    }
    const r = this.find(ref); if (!r.edge) throw new Error(`"${ref}" is not an arrow`); return r.edge;
  }
  free(u) { const k = this.M.fixedAt(u.main ? this.M.box(u) : bbox(u)); if (k) throw new Error(`FIXED: this is part of a ${k}, where position has a meaning. Only "text" and "style" work here; offer the user to redraw it instead.`); }
  shape(u) { return { box: bbox(u.main), type: u.main.type }; }

  // ---------------------------------------------------------------- problems (only new ones are reported)
  solids() { return this.M.units.filter((u) => u.kind === 'box' && !u.area); }
  problems() {
    const M = this.M, out = new Map(), N = this.solids().map((u) => ({ u, b: M.full(u) })), name = (u) => `"${one(u.label).slice(0, 20) || u.kind}"`;
    const add = (k, t) => out.set(k, t);
    N.forEach((p, i) => N.slice(i + 1).forEach((q) => { if (intersects(grow(p.b, -1), grow(q.b, -1)) && !contains(p.b, q.b) && !contains(q.b, p.b)) add(`o|${[p.u.id, q.u.id].sort()}`, `${name(p.u)} overlaps ${name(q.u)}`); }));
    for (const u of M.units.filter((x) => x.kind === 'text')) for (const q of N) if (intersects(grow(M.full(u), -3), grow(q.b, -3)) && !contains(q.b, M.full(u))) add(`t|${u.id}|${q.u.id}`, `text ${name(u)} overlaps ${name(q.u)}`);
    const E = M.edges.map((e) => ({ e, s: segs(e.a.points.map((p) => [e.a.x + p[0], e.a.y + p[1]])) })), en = (e) => `arrow ${name(e.from || { label: '?' })}→${name(e.to || { label: '?' })}`;
    E.forEach(({ e, s }, i) => {
      for (const { u } of N) if (u !== e.from && u !== e.to && s.some((x) => hits(x, M.box(u), -2))) add(`h|${e.a.id}|${u.id}`, `${en(e)} runs through ${name(u)}`);
      for (const { e: f, s: z } of E.slice(i + 1)) if (s.some((x) => z.some((y) => crosses(x, y)))) add(`x|${[e.a.id, f.a.id].sort()}`, `${en(e)} crosses ${en(f)}`);
      const [p, q] = ends(e.a);
      for (const [bind, u, pt] of [[e.a.startBinding, e.from, p], [e.a.endBinding, e.to, q]]) if (bind && u) { const z = M.box(u); if (dist(pt, z) > 16) add(`d|${e.a.id}|${u.id}`, `${en(e)} no longer touches ${name(u)}`); else if (u.main.type === 'rectangle' && !u.area && contains(grow(z, -6), { x: pt[0], y: pt[1], w: 0, h: 0 })) add(`i|${e.a.id}|${u.id}`, `${en(e)} ends inside ${name(u)}`); }
      if (this.square.has(e.a.id) && !this.laid.has(e.a.id) && !legs(this.path(e.a))) add(`s|${e.a.id}`, `${en(e)} became slanted`);
      if (e.label) {
        const b = grow(this.labelBox(e), -3);
        for (const { u } of N) if (intersects(b, M.box(u))) add(`l|${e.a.id}|${u.id}`, `label "${one(e.label.text)}" covers ${name(u)}`);
        for (const { e: f, s: z } of E) if (f !== e && z.some((y) => hits(y, b))) add(`m|${e.a.id}|${f.a.id}`, `label "${one(e.label.text)}" lies on ${en(f)}`);
        for (const { e: f } of E) if (f !== e && f.label && e.a.id < f.a.id && intersects(b, this.labelBox(f))) add(`n|${e.a.id}|${f.a.id}`, `labels "${one(e.label.text)}" and "${one(f.label.text)}" overlap`);
      }
    });
    for (const { e, o, w, h, wide } of this.lids) if (!e.isDeleted || !o.isDeleted) {
      const q = wide ? (e.width / o.width) / w : (e.height / o.height) / h;
      if (e.isDeleted !== o.isDeleted || !intersects(grow(bbox(o), 4), bbox(e)) || q > 1.05 || q < 0.95) add(`g|${e.id}|${o.id}`, `the parts of ${name(M.unitOf.get(o.id) || { label: '?' })} came apart`);
    }
    for (const u of N.map((x) => x.u)) for (const t of u.texts) if (t.containerId && t.containerId === u.main.id) {
      const k = u.main.type === 'diamond' ? 0.55 : u.main.type === 'ellipse' ? 0.78 : 1, z = measure(t.text, t.fontSize);
      if (z.w > u.main.width * k + 2 || z.h > u.main.height * (k < 1 ? k + 0.1 : 1) + 2) add(`w|${u.id}`, `text does not fit in ${name(u)}`);
    }
    return out;
  }

  // ---------------------------------------------------------------- moving things
  shiftUnit(u, dx, dy) { for (const e of u.parts) this.S.move(e, dx, dy); }
  setPath(a, pts) {
    const S = this.S, [x, y] = pts[0];
    a.x = x; a.y = y; a.points = pts.map((p) => [p[0] - x, p[1] - y]);
    const xs = a.points.map((p) => p[0]), ys = a.points.map((p) => p[1]);
    a.width = Math.max(...xs) - Math.min(...xs); a.height = Math.max(...ys) - Math.min(...ys);
    S.bump(a);
  }
  path(a) { return a.points.map((p) => [a.x + p[0], a.y + p[1]]); }

  // things that belong to the same diagram: same frame, else joined by arrows, boundaries or being close together
  cluster(u) {
    const M = this.M, items = [...M.units.map((x) => ({ x, b: M.full(x), f: x.main.frameId })), ...M.edges.map((x) => ({ x, b: bbox(x.a), f: x.a.frameId }))];
    const fid = u.main.frameId;
    if (fid) return { set: new Set(items.filter((i) => i.f === fid).map((i) => i.x)), frame: this.S.byId(fid), rest: items.filter((i) => i.f !== fid) };
    const pool = items.filter((i) => !i.f), seen = new Set([pool.find((i) => i.x === u)]), todo = [...seen];
    while (todo.length) {
      const c = todo.pop(), cb = grow(c.b, 45);
      for (const i of pool) if (!seen.has(i) && (intersects(cb, i.b) || i.x.from === c.x || i.x.to === c.x || c.x.from === i.x || c.x.to === i.x)) { seen.add(i); todo.push(i); }
    }
    return { set: new Set([...seen].map((i) => i.x)), frame: null, rest: items.filter((i) => !seen.has(i)) };
  }
  // Open `by` pixels along an axis: everything of this diagram from `cut` on moves, boundaries around it grow.
  makeRoom(u, axis, cut, by) {
    if (by < 1) return;
    const M = this.M, S = this.S, k = START[axis], s = SIZE[axis], { set, frame, rest } = this.cluster(u);
    const things = [...set].filter((x) => x.parts), arrows = [...set].filter((x) => x.a), old = union([...things.map((x) => M.full(x)), ...arrows.map((x) => bbox(x.a))]);
    const moved = new Set(things.filter((x) => M.box(x)[k] >= cut && !(x.kind === 'line')));
    const paths = new Map(arrows.map((x) => [x, this.path(x.a)]));
    const grown = things.filter((x) => !moved.has(x) && x.kind === 'box' && x.area && M.box(x)[k] + M.box(x)[s] > cut);
    for (const x of moved) this.shiftUnit(x, axis === 'x' ? by : 0, axis === 'y' ? by : 0);
    for (const x of grown) { if (axis === 'x') x.main.width += by; else x.main.height += by; S.bump(x.main); }
    for (const x of things) if (x.kind === 'line') this.stretch(x.main, axis, cut, by);
    for (const x of arrows) {
      const i = axis === 'x' ? 0 : 1, P = paths.get(x), n = P.length - 1;
      const at = (p, v) => { const q = [...p]; if (v ? moved.has(v) || (grown.includes(v) && p[i] >= cut) : p[i] >= cut) q[i] += by; return q; };
      const Q = P.map((p, j) => at(p, j === 0 ? x.from : j === n ? x.to : null));
      // keep right angles: an upright piece next to an end moves as one
      if (n > 1) { if (Math.abs(P[0][i] - P[1][i]) < 1) Q[1][i] = Q[0][i]; if (Math.abs(P[n][i] - P[n - 1][i]) < 1) Q[n - 1][i] = Q[n][i]; }
      if (P.some((p, j) => p[0] !== Q[j][0] || p[1] !== Q[j][1])) this.repath(x, Q);
    }
    if (frame) { if (axis === 'x') frame.width += by; else frame.height += by; S.bump(frame); }
    this.pushOthers(frame ? bbox(frame) : { ...old, [s]: old[s] + by }, old, rest, axis, by, new Set([frame && frame.id]));
    this.notes.push(`made ${Math.round(by)}px of room ${axis === 'x' ? 'sideways' : 'downwards'}, ${moved.size} things moved along`);
    this.refresh();
  }
  stretch(l, axis, cut, by) {
    const i = axis === 'x' ? 0 : 1, P = this.path(l), Q = P.map((p) => { const q = [...p]; if (p[i] >= cut) q[i] += by; return q; });
    if (P.some((p, j) => p[i] !== Q[j][i])) this.setPath(l, Q);
  }
  // other diagrams on the canvas that the grown one would run into
  pushOthers(now, old, rest, axis, by, skip) {
    const S = this.S, frames = this.M.frames.filter((f) => !skip.has(f.id)), left = new Set(rest), blocks = [];
    for (const f of frames) { const inner = rest.filter((i) => i.f === f.id); inner.forEach((i) => left.delete(i)); blocks.push({ b: bbox(f), list: inner.map((i) => i.x), f }); }
    while (left.size) {
      const first = [...left][0], c = this.cluster(first.x.parts ? first.x : first.x.from || first.x.to || first.x), list = first.x.parts || first.x.from || first.x.to ? [...left].filter((i) => c.set.has(i.x)) : [first];
      if (!list.length) list.push(first);
      list.forEach((i) => left.delete(i)); blocks.push({ b: union(list.map((i) => i.b)), list: list.map((i) => i.x) });
    }
    const todo = [[old, now]];
    while (todo.length) {
      const [was, is] = todo.pop();
      for (const c of blocks) {
        if (c.done || intersects(was, c.b) || !intersects(grow(is, 20), c.b)) continue;
        if (c.b[START[axis]] < was[START[axis]]) continue;
        c.done = true; const dx = axis === 'x' ? by : 0, dy = axis === 'y' ? by : 0;
        for (const x of c.list) if (x.parts) this.shiftUnit(x, dx, dy); else { S.move(x.a, dx, dy); if (x.label) S.move(x.label, dx, dy); }
        if (c.f) S.move(c.f, dx, dy);
        todo.push([c.b, { ...c.b, x: c.b.x + dx, y: c.b.y + dy }]);
        this.notes.push('moved the neighbouring diagram along');
      }
    }
  }
  repath(x, Q) {
    this.setPath(x.a, Q); this.syncLabel(x);
  }

  // ---------------------------------------------------------------- arrows
  // an arrow whose shape only grew keeps its course: the end moves with the edge, and the turn after it only if it got too near
  follow(P, Q) {
    const flatLeg = (p, q) => Math.abs(p[0] - q[0]) < 1 || Math.abs(p[1] - q[1]) < 1, n = P.length - 1, R = Q.map((p) => [...p]);
    for (const [j, i, k] of [[0, 1, 2], [n, n - 1, n - 2]]) {
      const d = Math.abs(Q[j][0] - P[j][0]) > 0.5 ? 0 : Math.abs(Q[j][1] - P[j][1]) > 0.5 ? 1 : -1;
      if (d < 0) continue;
      if (Math.abs(P[j][1 - d] - P[i][1 - d]) >= 1) return null; // leaves sideways or slanted
      const way = Math.sign(P[i][d] - P[j][d]), gap = (R[i][d] - R[j][d]) * way;
      if (gap >= 12) continue;
      if (n < 3 || !P[k] || !flatLeg(P[i], P[k]) || Math.abs(P[i][d] - P[k][d]) >= 1) return null;
      const far = k + (k - i), to = R[j][d] + 12 * way;
      if (!P[far] || (P[far][d] - to) * way < 12) return null;
      R[i][d] = to; R[k][d] = to;
    }
    return R;
  }
  slanted() { // does this drawing use slanted straight arrows?
    const two = this.M.edges.filter((e) => e.from && e.to && !this.M.fixedAt(bbox(e.a))), bent = two.filter((e) => e.a.points.length > 2 && e.a.roundness == null).length;
    return two.filter((e) => e.a.points.length === 2 && Math.abs(e.a.width) > 20 && Math.abs(e.a.height) > 20).length > bent;
  }
  layArrow(x, near) {
    const M = this.M, a = this.shape(x.from), b = this.shape(x.to), others = M.edges.filter((e) => e !== x && e.a !== x.a);
    const blocks = this.solids().filter((u) => u !== x.from && u !== x.to).map((u) => M.full(u)), texts = [...M.units.filter((u) => u.kind === 'text').map((u) => M.full(u)), ...others.filter((e) => e.label).map((e) => this.labelBox(e))], lines = others.map((e) => this.path(e.a));
    let pts = null;
    if (this.slant ?? (this.slant = this.slanted())) { const s = straight(a, b); if (!blocks.some((q) => hits(s, q, 2))) pts = s; }
    if (!pts) pts = route(a, b, { blocks, texts, lines, near }) || straight(a, b);
    this.setPath(x.a, pts);
    x.a.elbowed = false; delete x.a.fixedSegments;
    x.a.roundness = pts.length > 2 ? null : x.a.roundness;
    this.laid.add(x.a.id);
    this.labelArrow(x);
  }
  // Excalidraw lays the ends anew whenever a shape changes: `focus` says where on the side (-1..1) the line goes to.
  // An arrow of level and upright pieces whose end was moved: the pieces next to the end come along, so the corners stay square.
  squareUp(x) {
    const dir = this.square.get(x.a.id), P = this.path(x.a), n = P.length - 1;
    if (!dir || dir.length !== n || !x.from || !x.to) return false;
    const runs = []; dir.forEach((d, i) => { const r = runs[runs.length - 1]; if (r && r.d === d) r.to = i + 1; else runs.push({ d, from: i, to: i + 1 }); });
    const c = (d) => (d === 'h' ? 1 : 0), last = runs[runs.length - 1], Q = P.map((p) => [...p]);
    if (runs.length === 1) { // one straight line: a height (or place) both shapes share
      const i = c(dir[0]), k = i ? 'y' : 'x', s = i ? 'h' : 'w', A = this.M.box(x.from), B = this.M.box(x.to), lo = Math.max(A[k], B[k]) + 8, hi = Math.min(A[k] + A[s], B[k] + B[s]) - 8;
      if (hi < lo) return false;
      const at = Math.min(hi, Math.max(lo, P[0][i])); Q.forEach((p) => { p[i] = at; });
    } else {
      runs.forEach((r) => { r.at = r === last ? P[n][c(r.d)] : P[r.from][c(r.d)]; });
      for (const r of runs) for (let j = r.from; j <= r.to; j++) Q[j][c(r.d)] = r.at;
    }
    const b = [this.M.box(x.from), this.M.box(x.to)], leaves = (p, q, z, d) => { const i = d === 'h' ? 0 : 1, k = i ? 'y' : 'x', s = i ? 'h' : 'w', mid = z[k] + z[s] / 2; return (q[i] - p[i]) * (p[i] - mid) > 0 && Math.abs(q[i] - p[i]) >= 8; };
    if (!leaves(Q[0], Q[1], b[0], dir[0]) || !leaves(Q[n], Q[n - 1], b[1], dir[n - 1])) return false;
    this.setPath(x.a, Q); this.syncLabel(x); this.aimed.add(x.a.id); return true;
  }
  // The second look after all changes: arrows that ended up slanted, loose, inside a shape or in the way are put right,
  // first by moving their corners, then by laying them again. Kept only when the drawing gets better.
  tidy() {
    const fresh = () => [...this.problems().keys()].filter((k) => !this.before.has(k) && !k.startsWith('w'));
    const hurt = (ks) => this.M.edges.filter((x) => x.from && x.to && !this.M.fixedAt(bbox(x.a)) && ks.some((k) => k.split(/[|,]/).includes(x.a.id)));
    let ks = fresh(); if (!ks.length) return;
    const first = ks.length;
    for (const x of hurt(ks.filter((k) => /^[sid]\|/.test(k)))) {
      if (this.squareUp(x) && !fresh().some((k) => /^[sidh]\|/.test(k) && k.includes(x.a.id))) continue;
      this.layArrow(x);
    }
    ks = fresh(); if (ks.length) this.settle(hurt(ks));
    const left = fresh().length; if (left < first) this.notes.push(`second look: put ${first - left} thing${first - left > 1 ? 's' : ''} right`);
  }
  // lay arrows again: those given, or all arrows of the shapes given
  op_tidy({ at }) {
    const list = new Set(); for (const ref of [at].flat()) { const r = this.find(ref); if (r.edge) list.add(r.edge); else if (r.unit) this.M.edges.filter((e) => e.from === r.unit || e.to === r.unit).forEach((e) => list.add(e)); }
    const todo = [...list].filter((x) => x.from && x.to); if (!todo.length) throw new Error('no arrows there');
    todo.forEach((x) => this.free(x.a)); for (const x of todo) this.layArrow(x); this.settle(todo); this.log.push(`laid ${todo.length} arrows again`);
  }
  aimAll() {
    for (const x of this.M.edges) if ((this.laid.has(x.a.id) || this.aimed.has(x.a.id)) && x.from && x.to) {
      for (const [k, u] of [['start', x.from], ['end', x.to]]) { const b = x.a[k + 'Binding']; if (b && b.elementId !== u.main.id && u.parts.some((e) => e.id === b.elementId)) this.bind(x.a, k, u); } // from the lid to the body
      const P = this.path(x.a), n = P.length - 1; this.aim(x.a.startBinding, this.shape(x.from), P[0], P[1]); this.aim(x.a.endBinding, this.shape(x.to), P[n], P[n - 1]); }
  }
  aim(bind, { box }, p, next) {
    if (!bind) return;
    delete bind.fixedPoint; delete bind.mode; bind.gap = 5;
    const upright = Math.abs(p[0] - next[0]) < 1, flatOn = Math.abs(p[1] - next[1]) < 1;
    if (upright === flatOn) { bind.focus = 0; return; }
    const d = upright ? (p[0] - box.x - box.w / 2) / (box.w / 2) : (p[1] - box.y - box.h / 2) / (box.h / 2), sign = upright ? (next[1] > p[1] ? -1 : 1) : next[0] > p[0] ? 1 : -1;
    // a hair further out than the line: exactly on it, Excalidraw may pick the opposite corner
    bind.focus = Math.abs(d) < 0.03 ? 0 : Math.round((d + Math.sign(d) * 0.01) * sign * 1000) / 1000;
  }
  // Arrows laid one after another do not know the later ones: lay each again and keep what got better.
  settle(list) {
    const score = () => [...this.problems().keys()].filter((k) => !k.startsWith('w')).length;
    let best = score();
    for (let round = 0; round < 3 && best; round++) {
      const start = best;
      for (const x of round % 2 ? [...list].reverse() : list) {
        if (!x.from || !x.to || x.a.isDeleted) continue;
        const old = this.path(x.a), lab = x.label && { x: x.label.x, y: x.label.y }, rn = x.a.roundness;
        this.layArrow(x); const now = score();
        if (now < best) best = now; else { this.setPath(x.a, old); x.a.roundness = rn; if (lab) Object.assign(x.label, lab); }
      }
      for (const x of list) if (x.label && !x.a.isDeleted) { const old = this.path(x.a), lab = { x: x.label.x, y: x.label.y }; this.labelArrow(x); const now = score(); if (now < best) best = now; else { this.setPath(x.a, old); Object.assign(x.label, lab); } }
      if (best === start) break;
    }
  }
  labelBox(x) { const [cx, cy] = labelPoint(this.path(x.a)), t = x.label; return { x: cx - t.width / 2, y: cy - t.height / 2, w: t.width, h: t.height }; }
  syncLabel(x) { if (!x.label) return; const b = this.labelBox(x); if (Math.abs(b.x - x.label.x) + Math.abs(b.y - x.label.y) < 0.5) return; x.label.x = b.x; x.label.y = b.y; this.S.bump(x.label); }
  labelArrow(x) {
    if (!x.label) return;
    const M = this.M, t = x.label, z = measure(t.text, t.fontSize); t.width = z.w; t.height = z.h;
    const boxes = [...this.solids().map((u) => M.box(u)), ...M.units.filter((u) => u.kind === 'text').map((u) => M.full(u)), ...M.edges.filter((e) => e.label && e.a !== x.a).map((e) => this.labelBox(e))], lines = M.edges.filter((e) => e.a !== x.a).flatMap((e) => segs(this.path(e.a)));
    this.setPath(x.a, pinLabel(corners(this.path(x.a)), z, (b) => boxes.filter((q) => intersects(grow(b, 2), q)).length * 2 + lines.filter((s) => hits(s, b)).length));
    this.syncLabel(x); this.S.bump(t);
  }
  bind(a, which, u) {
    const S = this.S, key = which + 'Binding', old = a[key] && S.byId(a[key].elementId), other = a[which === 'start' ? 'endBinding' : 'startBinding'];
    a[key] = { elementId: u.main.id, focus: 0, gap: 5 };
    if (old && old !== u.main && !(other && other.elementId === old.id)) { old.boundElements = (old.boundElements || []).filter((b) => b.id !== a.id); S.bump(old); }
    if (!(u.main.boundElements || []).some((b) => b.id === a.id)) { u.main.boundElements = [...(u.main.boundElements || []), { type: 'arrow', id: a.id }]; S.bump(u.main); }
  }
  retarget(x, from, to) {
    const keep = this.path(x.a), near = { from: from === x.from ? keep[0] : null, to: to === x.to ? keep[keep.length - 1] : null };
    this.bind(x.a, 'start', from); this.bind(x.a, 'end', to); x.from = from; x.to = to;
    this.layArrow(x, near);
  }
  newArrow(from, to, { label, like, dashed, color } = {}) {
    const S = this.S, M = this.M, src = like || (M.edges.find((e) => e.from === from || e.to === to) || M.edges.find((e) => e.from && e.to) || {}), m = src.a;
    const a = S.push(S.base({
      id: rid(21), type: 'arrow', x: 0, y: 0, width: 0, height: 0, points: [[0, 0], [1, 1]], lastCommittedPoint: null, startBinding: null, endBinding: null, startArrowhead: null, endArrowhead: 'arrow', elbowed: false, roundness: { type: 2 },
      strokeColor: '#1e1e1e', frameId: from.main.frameId && from.main.frameId === to.main.frameId ? from.main.frameId : null,
      ...(m ? { strokeColor: m.strokeColor, strokeWidth: m.strokeWidth, strokeStyle: like ? m.strokeStyle : 'solid', roughness: m.roughness, opacity: m.opacity, endArrowhead: like ? m.endArrowhead : m.endArrowhead || 'arrow', startArrowhead: like ? m.startArrowhead : null, roundness: m.roundness } : {}),
      ...(dashed != null ? { strokeStyle: dashed ? 'dashed' : 'solid' } : {}), ...(color ? { strokeColor: color } : {}),
    }));
    const x = { a, from, to, label: null };
    this.bind(a, 'start', from); this.bind(a, 'end', to); M.edges.push(x);
    if (label) this.newLabel(x, label);
    this.layArrow(x);
    return x;
  }
  newLabel(x, text) {
    const S = this.S, m = (this.M.edges.find((e) => e.label && e !== x) || {}).label;
    const t = S.text(text, 0, 0, { fontSize: m ? m.fontSize : 14, color: m ? m.strokeColor : x.a.strokeColor, align: 'center', containerId: x.a.id, frameId: x.a.frameId });
    if (m) t.fontFamily = m.fontFamily;
    x.a.boundElements = [...(x.a.boundElements || []), { type: 'text', id: t.id }]; x.label = t;
  }
  dropArrow(x) { if (x.label) this.S.remove(x.label); this.S.remove(x.a); this.M.edges = this.M.edges.filter((e) => e !== x); }

  // ---------------------------------------------------------------- shapes
  styleOf(o) {
    if (o && o.style && !STYLES[o.style]) throw new Error(`unknown style "${o.style}". Known: ${Object.keys(STYLES).filter((k) => !k.startsWith('_')).join(' ')}`);
    return { ...(o && o.style ? STYLES[o.style] : {}), ...Object.fromEntries(['stroke', 'bg', 'dashed', 'textColor', 'strokeWidth', 'shape', 'fontSize', 'opacity'].filter((k) => o && o[k] !== undefined).map((k) => [k, o[k]])) };
  }
  newShape(op, beside) {
    const S = this.S, plain = (u) => u && u.kind === 'box' && !u.area && u.parts.length <= 2 && u.texts.length === 1 && u.texts[0].containerId, st = this.styleOf(op);
    const want = st.shape || null, pool = this.solids().filter(plain);
    let like = op.like ? this.unit(op.like) : null;
    if (!like && want) like = pool.find((u) => u.main.type === want);
    const d = (u) => Math.hypot(u.main.x - beside.main.x, u.main.y - beside.main.y);
    if (!like && !want) like = plain(beside) && beside.main.type !== 'diamond' ? beside : pool.filter((u) => u.main.type !== 'diamond').sort((a, b) => d(a) - d(b))[0];
    const base = like || pool.sort((a, b) => d(a) - d(b))[0] || beside, m = base.main, tx = base.texts[0], fontSize = tx ? tx.fontSize : 20, type = want || (like ? m.type : 'rectangle');
    const text = L.wrap(op.text, type === 'diamond' ? 8 : 14), z = Scene.autoSize(text, fontSize, type), w = type === m.type && measure(text, fontSize).h <= m.height - 8 ? Math.max(z.w, Math.min(m.width, z.w + 60)) : z.w, h = type === m.type ? Math.max(z.h, Math.min(m.height, z.h + 20)) : z.h;
    const r = S.box(text, 0, 0, w, h, { fontSize, shape: type, stroke: st.stroke || (like ? m.strokeColor : STYLES.process.stroke), bg: st.bg || (like ? m.backgroundColor : STYLES.process.bg), dashed: st.dashed, textColor: st.textColor || (tx ? tx.strokeColor : '#1e1e1e'), strokeWidth: st.strokeWidth || m.strokeWidth, frameId: beside.main.frameId });
    if (want && !like && !op.style && !op.stroke) { const s = want === 'diamond' ? STYLES.decision : STYLES.process; r.strokeColor = s.stroke; r.backgroundColor = s.bg; }
    Object.assign(r, { roughness: m.roughness, fillStyle: m.fillStyle, opacity: m.opacity }); if (type === m.type) r.roundness = m.roundness;
    const t = S.byId(r.boundElements[0].id); if (tx) t.fontFamily = tx.fontFamily;
    const u = { key: r.id, id: r.id, main: r, parts: [r, t], texts: [t], label: op.text, kind: 'box', holds: [], area: false };
    if (op.id) this.ids[op.id] = r.id;
    this.M.units.push(u); this.M.unitOf.set(r.id, u); this.M.unitOf.set(t.id, u);
    return u;
  }
  put(u, x, y) { const b = this.M.full(u); this.shiftUnit(u, x - b.x, y - b.y); }
  free4(b, skip = [], perArrow = 120) { // how bad would a thing at b be?
    const M = this.M;
    let c = 0;
    for (const u of M.units) { if (skip.includes(u) || u.area) continue; const q = M.full(u); if (u.kind !== 'line' && intersects(grow(b, 18), q)) c += 1000; }
    for (const u of M.units) if (u.area) { const q = M.box(u); if (intersects(grow(b, 8), q) && !contains(q, grow(b, 8))) c += 600; }
    for (const e of M.edges) { if (segs(this.path(e.a)).some((s) => hits(s, b, 8))) c += perArrow; if (e.label && !(e.from && e.from === e.to) && intersects(grow(b, 4), this.labelBox(e))) c += perArrow < 100 ? 60 : 200; }
    return c;
  }

  // put a shape on an arrow: A → U → B
  onArrow(u, x, label) {
    this.free(x.a); const M = this.M, { from: A, to: B } = x;
    if (!A || !B) throw new Error('this arrow is not attached to a shape at both ends');
    const a = M.box(A), b = M.box(B), gx = Math.max(b.x - a.x - a.w, a.x - b.x - b.w), gy = Math.max(b.y - a.y - a.h, a.y - b.y - b.h), P = this.path(x.a);
    const axis = gx >= gy ? 'x' : 'y', k = START[axis], s = SIZE[axis], o = axis === 'x' ? 'y' : 'x', os = SIZE[o];
    const [lo, hi, first] = a[k] <= b[k] ? [a, b, true] : [b, a, false], size = M.full(u), lab = x.label ? measure(x.label.text, x.label.fontSize) : null;
    const g1 = Math.max(GAP[axis], lab ? lab[s] + 44 : 0), lab2 = label ? measure(label, lab ? x.label.fontSize : 14) : null, g2 = Math.max(GAP[axis], lab2 ? lab2[s] + 44 : 0), [ga, gb] = first ? [g1, g2] : [g2, g1];
    const gap = hi[k] - lo[k] - lo[s], need = ga + size[s] + gb;
    const skip = [u], hiUnit = first ? B : A, loUnit = first ? A : B;
    if (gap < need) {
      let cut = hi[k];
      for (let again = true; again;) { again = false; for (const v of this.solids()) { const q = M.full(v); if (v !== u && v !== loUnit && q[k] > lo[k] + lo[s] && q[k] < cut && q[k] + q[s] > cut) { cut = q[k]; again = true; } } }
      // the new shape must not take part in the move
      this.shiftUnit(u, -1e6, -1e6); this.makeRoom(hiUnit, axis, cut - 1, need - gap); this.refresh();
      u = this.unit(u.id); x = this.M.edges.find((e) => e.a === x.a); skip[0] = u;
    }
    const a2 = this.M.box(x.from), b2 = this.M.box(x.to), [l2, h2] = first ? [a2, b2] : [b2, a2], room = h2[k] - l2[k] - l2[s], start = l2[k] + l2[s] + ga + (room - need) / 2;
    const mid = (q) => q[o] + q[os] / 2, spots = [mid(b2), mid(a2), (mid(a2) + mid(b2)) / 2];
    for (const d of [60, 110, 170, 240]) spots.push(mid(b2) + d, mid(b2) - d);
    const held = this.M.edges; this.M.edges = held.filter((e) => e !== x); // its own arrow is no obstacle
    const best = spots.map((c, i) => ({ c, w: this.free4({ [k]: start, [o]: c - size[os] / 2, w: size.w, h: size.h }, skip, 12) + (i < 3 ? i * 10 : 40 + Math.abs(c - mid(b2)) / 4) })).sort((p, q) => p.w - q.w)[0];
    this.M.edges = held;
    this.put(u, axis === 'x' ? start : best.c - size.w / 2, axis === 'x' ? best.c - size.h / 2 : start);
    const to = x.to, like = { ...x };
    const heads = [x.a.startArrowhead, x.a.endArrowhead];
    this.retarget(x, x.from, u);
    const y = this.newArrow(u, to, { like, label });
    y.a.startArrowhead = heads[0] && heads[0] === heads[1] ? heads[0] : null; y.a.endArrowhead = heads[1];
    this.layArrow(x, { from: P[0], to: null });
    this.makeWay(u, [x, y]); this.adopt(u);
    return y;
  }
  // arrows that ran where the new shape is now go around it
  makeWay(u, mine = []) {
    const b = this.M.full(u), inWay = this.M.edges.filter((e) => !mine.includes(e) && e.from && e.to && e.from !== u && e.to !== u && !this.M.fixedAt(bbox(e.a)) && (segs(this.path(e.a)).some((q) => hits(q, b, 4)) || (e.label && intersects(b, this.labelBox(e)))));
    for (const e of inWay) { const Q = this.path(e.a); this.layArrow(e, { from: Q[0], to: Q[Q.length - 1] }); }
    this.settle([...mine, ...inWay]);
  }
  adopt(u) { // frame grows around new content
    const f = u.main.frameId && this.S.byId(u.main.frameId); if (f) this.S.fitFrame(f, 30);
  }
  // put a shape next to another one, where there is room
  beside(u, A, want) {
    const M = this.M, z = M.full(u), out = M.edges.filter((e) => e.from === A && e.to), inn = M.edges.filter((e) => e.to === A && e.from), c = (v) => { const b = M.box(v); return [b.x + b.w / 2, b.y + b.h / 2]; };
    const flow = [...out.map((e) => [c(A), c(e.to)]), ...inn.map((e) => [c(e.from), c(A)])].reduce((s, [p, q]) => s + (Math.abs(q[0] - p[0]) >= Math.abs(q[1] - p[1]) ? 1 : -1), 0) >= 0 ? 'x' : 'y';
    const order = want ? [want] : flow === 'x' ? (out.length ? ['below', 'above', 'right', 'left'] : ['right', 'below', 'above', 'left']) : out.length ? ['right', 'left', 'below', 'above'] : ['below', 'right', 'left', 'above'];
    const a = M.full(A), tries = [], areas = M.units.filter((v) => v.area && contains(M.box(v), a));
    const cl = this.cluster(A), top = Math.min(...[...cl.set].filter((v) => v.parts && v !== u).map((v) => M.full(v).y)), foreign = M.edges.filter((e) => e.from !== A && e.to !== A).flatMap((e) => segs(this.path(e.a))), own = M.edges.filter((e) => e.from === A || e.to === A).flatMap((e) => segs(this.path(e.a))), ca = c(A);
    const crossed = (b) => { const s = [ca, [b.x + b.w / 2, b.y + b.h / 2]]; return [...foreign, ...own].filter((q) => crosses(s, q)).length; };
    for (const [i, sd] of order.entries()) for (const d of [0, 40, 90, 150]) for (const off of [0, 60, -60, 130, -130]) {
      const g = (sd === 'left' || sd === 'right' ? GAP.x + 20 : GAP.y) + d, cx = a.x + a.w / 2 - z.w / 2 + off, cy = a.y + a.h / 2 - z.h / 2 + off;
      const p = { below: [cx, a.y + a.h + g], above: [cx, a.y - g - z.h], right: [a.x + a.w + g, cy], left: [a.x - g - z.w, cy] }[sd], b = { x: p[0], y: p[1], w: z.w, h: z.h };
      tries.push({ b, w: this.free4(b, [u]) + crossed(b) * 90 + (b.y < top - 5 ? 620 : 0) + i * 45 + d * 0.8 + Math.abs(off) * 0.7 + (areas.every((v) => contains(M.box(v), b)) ? 0 : 150) });
    }
    const t = tries.sort((p, q) => p.w - q.w)[0];
    if (t.w >= 600) { // full everywhere: open a gap
      const down = flow === 'x' || want === 'below', axis = down && want !== 'right' ? 'y' : 'x', k = START[axis], s = SIZE[axis], by = z[s] + GAP[axis] * 2, aid = A.id;
      this.shiftUnit(u, -1e6, -1e6); this.makeRoom(A, axis, a[k] + a[s] + 4, by);
      u = this.unit(u.id); A = this.unit(aid); const n = this.M.full(A);
      this.put(u, axis === 'x' ? n.x + n.w + GAP.x : n.x + n.w / 2 - z.w / 2, axis === 'y' ? n.y + n.h + GAP.y : n.y + n.h / 2 - z.h / 2);
    } else this.put(u, t.b.x, t.b.y);
    this.adopt(u);
    return [u, A];
  }
  // take a shape out of the flow and join what was before it to what came after
  detach(u, { bridge = true, to } = {}) {
    const M = this.M, inn = M.edges.filter((e) => e.to === u && e.from && e.from !== u), out = M.edges.filter((e) => e.from === u && e.to && e.to !== u), rest = M.edges.filter((e) => (e.from === u || e.to === u) && !inn.includes(e) && !out.includes(e));
    const goal = to ? this.unit(to) : null, outs = goal ? [out.find((e) => e.to === goal) || { to: goal }] : out;
    if (bridge && inn.length && outs.length > 1 && inn.length > 1) throw new Error(`"${one(u.label)}" has ${inn.length} arrows in and ${out.length} out; say where the incoming ones should go with "to", or "bridge": false`);
    const has = (a, b) => M.edges.some((e) => e.from === a && e.to === b && !inn.includes(e) && !out.includes(e)), joined = [], plan = [];
    if (bridge && outs.length) for (const i of inn) for (const o of outs) if (i.from !== o.to && !has(i.from, o.to)) plan.push([i, o]);
    const used = new Set();
    for (const [i, o] of plan) {
      const label = [i.label, o.label].filter(Boolean).map((t) => t.text);
      const x = !used.has(i) ? i : !used.has(o) && o.a ? o : null, from = i.from, dest = o.to;
      if (x) { used.add(x); joined.push([x, from, dest, label]); } else joined.push([null, from, dest, label, i]);
    }
    for (const e of [...inn, ...out, ...rest]) if (!used.has(e)) this.dropArrow(e);
    return () => { for (const [x, from, dest, label, like] of joined) {
      if (!x) { this.newArrow(from, dest, { like, label: label[0] }); continue; }
      if (!x.label && label.length) this.newLabel(x, label[0]);
      this.retarget(x, from, dest);
      this.notes.push(`joined "${one(from.label)}" → "${one(dest.label)}"`);
    } this.settle(joined.map((j) => j[0]).filter(Boolean)); };
  }
  erase(u) { for (const e of u.parts) this.S.remove(e); if (u.title) this.S.remove(u.title.main); this.M.units = this.M.units.filter((v) => v !== u); }
  fit(u, t) { // make the shape big enough for its text, pushing others only if it has to
    const M = this.M, c = u.main, z = Scene.autoSize(t.text, t.fontSize, c.type), inside = t.containerId === c.id;
    if (!inside && (t.y + t.height / 2 > c.y + c.height || t.y + t.height / 2 < c.y)) { const m = measure(t.text, t.fontSize), mid = t.x + t.width / 2; Object.assign(t, { x: mid - m.w / 2, width: m.w, height: m.h }); return; } // a name under a stick figure
    const dw = Math.max(0, z.w - 16 - c.width), dh = Math.max(0, (inside ? z.h - 14 : measure(u.texts.map((q) => q.text).join('\n'), t.fontSize).h + 12) - c.height);
    const center = () => { for (const q of u.texts) { const m = measure(q.text, q.fontSize); if (q !== t && q.containerId !== c.id) { if (Math.abs(q.x + q.width / 2 - (c.x + c.width / 2 - dw / 2)) < 14) { q.x += dw / 2; this.S.bump(q); } continue; } if (q.containerId === c.id) { this.S.place(q); this.S.bump(q); } else { const mid = q.textAlign === 'center' || q === t; q.width = m.w; q.height = m.h; if (mid) q.x = c.x + (c.width - m.w) / 2; this.S.bump(q); } } };
    if (dw < 1 && dh < 1) { center(); return; }
    const b = { ...M.full(u) }, wide = this.solids().filter((v) => v !== u && !contains(M.box(v), b) && intersects({ x: b.x, y: b.y, w: b.w + dw + 24, h: b.h }, M.full(v)) && !intersects(b, M.full(v)));
    const tall = this.solids().filter((v) => v !== u && intersects({ x: b.x, y: b.y, w: b.w, h: b.h + dh + 24 }, M.full(v)) && !intersects(b, M.full(v)));
    const id = u.id;
    if (wide.length && dw) this.makeRoom(u, 'x', b.x + b.w + 1, dw); if (tall.length && dh) this.makeRoom(this.unit(id), 'y', b.y + b.h + 1, dh);
    u = this.unit(id);
    const fx = (c.width + dw) / c.width, fy = (c.height + dh) / c.height, ox = c.x, oy = c.y;
    for (const e of u.parts) { // the other lines of a symbol grow along
      if (e.type === 'text') continue;
      if (e !== c) { e.x = ox + (e.x - ox) * fx; if (e.y - oy > c.height / 2) e.y += dh; if (e.points) e.points = e.points.map((p) => [p[0] * fx, p[1]]); }
      e.width *= fx; if (e === c || e.height > c.height * 0.8) e.height *= fy; this.S.bump(e);
    }
    center(); this.refresh();
    u = this.unit(id);
    for (const x of this.M.edges.filter((e) => e.from === u || e.to === u)) if (x.from && x.to) { const P = this.path(x.a), Q = P.map((p) => [...p]); const b2 = this.M.box(u); for (const [j, v] of [[0, x.from], [P.length - 1, x.to]]) if (v === u) { if (P[j][0] > ox + b.w / 2 && P[j][0] < b2.x + b2.w) Q[j][0] = b2.x + b2.w; if (P[j][1] > oy + b.h - 2 && P[j][1] < b2.y + b2.h) Q[j][1] = b2.y + b2.h; } if (JSON.stringify(P) !== JSON.stringify(Q)) { const kept = this.follow(P, Q); if (kept) this.repath(x, kept); else this.layArrow(x, { from: P[0], to: P[P.length - 1] }); } }
    for (const a of this.M.units) if (a.area && a.holds.includes(u)) { const A = a.main, f = this.M.full(u); if (f.x + f.w + 16 > A.x + A.width) { A.width = f.x + f.w + 16 - A.x; this.S.bump(A); } }
    this.adopt(u);
  }

  // ---------------------------------------------------------------- operations
  run(op) {
    const f = this['op_' + op.op];
    if (!f) throw new Error(`unknown op "${op.op}". Known: ${Object.getOwnPropertyNames(Reviser.prototype).filter((k) => k.startsWith('op_')).map((k) => k.slice(3)).join(', ')}`);
    f.call(this, op); this.refresh();
  }
  op_text({ at, text }) {
    if (typeof text !== 'string' || !text.trim()) throw new Error('"text" is empty; use "remove" to delete');
    const r = this.find(at), S = this.S;
    if (r.frame) { r.frame.name = text; S.bump(r.frame); this.log.push(`frame renamed to "${text}"`); return; }
    if (r.edge) {
      const x = r.edge, old = x.label ? x.label.text : '';
      if (!x.label) this.newLabel(x, text); else { const t = x.label; t.text = t.rawText = t.originalText = text; S.bump(t); }
      if (this.M.fixedAt(bbox(x.a))) { const z = measure(text, x.label.fontSize); Object.assign(x.label, { width: z.w, height: z.h }); this.syncLabel(x); } else this.labelArrow(x);
      this.log.push(`arrow label "${one(old)}" → "${one(text)}"`); return;
    }
    const u = r.unit, t = r.text || (u.title ? u.title.main : u.texts.length === 1 ? u.texts[0] : null);
    if (!t && u.texts.length > 1) throw new Error(`"${one(u.label)}" has several texts, use one of their ids: ${u.texts.map((x) => `${x.id} "${one(x.text)}"`).join(', ')}`);
    if (!t) { const n = S.text(text, 0, 0, { fontSize: 20, align: 'center', containerId: u.main.id, frameId: u.main.frameId }); u.main.boundElements = [...(u.main.boundElements || []), { type: 'text', id: n.id }]; u.parts.push(n); u.texts.push(n); this.fit(u, n); this.log.push(`wrote "${one(text)}"`); return; }
    const old = t.text; t.text = t.rawText = t.originalText = text; S.bump(t);
    if (u.kind === 'text' || (u.title && t === u.title.main)) { const z = measure(text, t.fontSize), w = t.width; if (t.autoResize !== false) { t.width = z.w; if (t.textAlign === 'center') t.x += (w - z.w) / 2; } t.height = z.h; } else this.fit(u, t);
    this.log.push(`"${one(old)}" → "${one(text)}"`);
  }
  op_remove({ at, bridge, to }) {
    const todo = [at].flat().map((r) => this.find(r));
    for (const r of todo) if (r.unit) this.free(r.unit); else if (r.edge) this.free(r.edge.a); else throw new Error('a frame cannot be removed here');
    // neighbours that go as well are not joined to each other one by one: take them out in turn
    for (const r of todo) {
      if (r.edge) { if (!r.edge.a.isDeleted) { this.log.push(`removed the arrow "${one(r.edge.from && r.edge.from.label)}" → "${one(r.edge.to && r.edge.to.label)}"`); this.dropArrow(r.edge); } } else {
        const u = this.unit(r.unit.id), after = u.kind === 'box' && !u.area ? this.detach(u, { bridge, to }) : () => {};
        this.erase(u); after(); this.log.push(`removed "${one(u.label) || u.kind}"`);
      }
      this.refresh();
    }
  }
  pick({ on, after, before }, what) {
    if (on) return { x: this.edge(on) };
    const u = this.unit(after || before), side = after ? 'from' : 'to', far = after ? 'to' : 'from', c = this.M.edges.filter((e) => e[side] === u && e[far] && e[far] !== u);
    if (c.length > 1) throw new Error(`"${one(u.label)}" has ${c.length} arrows ${after ? 'out' : 'in'}; say which one with "on": ${c.map((e) => `${e.a.id} (${after ? 'to' : 'from'} "${one(e[far].label)}"${e.label ? `, "${one(e.label.text)}"` : ''})`).join(', ')}${what ? '' : ''}`);
    return { x: c[0] || null, u };
  }
  op_insert(op) {
    const { x, u } = this.pick(op), near = u || x.from; this.free(near);
    if (!op.text) throw new Error('"insert" needs "text"');
    const n = this.newShape(op, near && near.kind === 'box' ? near : x.to);
    if (x) this.onArrow(n, x, op.label);
    else { const [m, v] = this.beside(n, u); this.makeWay(m, [op.after ? this.newArrow(v, m, { label: op.label }) : this.newArrow(m, v, { label: op.label })]); }
    this.log.push(`added "${one(op.text)}"${x ? ` between "${one(x.from.label)}" and the next step` : ` next to "${one(u.label)}"`}`);
  }
  op_add(op) {
    const A = this.unit(op.from || op.near); this.free(A);
    const to = op.to ? this.unit(op.to).id : null, n = this.newShape({ ...op, dashed: undefined }, A), [u, v] = this.beside(n, A, op.side);
    this.makeWay(u, op.from ? [this.newArrow(v, u, { label: op.label, dashed: op.dashed })] : []);
    if (to) { this.refresh(); this.newArrow(this.unit(u.id), this.unit(to), { label: op.toLabel, dashed: op.dashed }); }
    this.log.push(`added "${one(op.text)}" next to "${one(A.label)}"${to ? `, leading to "${one(this.unit(to).label)}"` : ''}`);
  }
  op_connect({ from, to, label, dashed, stroke }) {
    const a = this.unit(from), b = this.unit(to); this.free(a); this.free(b);
    if (a === b) throw new Error('an arrow from a shape to itself is not supported');
    this.newArrow(a, b, { label, dashed, color: stroke }); this.log.push(`arrow "${one(a.label)}" → "${one(b.label)}"`);
  }
  op_redirect({ at, from, to }) {
    const x = this.edge(at); this.free(x.a); const a = from ? this.unit(from) : x.from, b = to ? this.unit(to) : x.to;
    if (!a || !b || a === b) throw new Error('"redirect" needs a different shape at each end');
    this.retarget(x, a, b); this.log.push(`arrow now goes "${one(a.label)}" → "${one(b.label)}"`);
  }
  op_move(op) {
    const u = this.unit(op.at); this.free(u);
    if (op.by) {
      const all = [u, ...(u.area ? u.holds : [])], paths = new Map(this.M.edges.map((e) => [e, this.path(e.a)]));
      for (const v of all) this.shiftUnit(v, ...op.by);
      if (u.title && !all.includes(u.title)) this.shiftUnit(u.title, ...op.by);
      for (const e of this.M.edges) { const f = all.includes(e.from), t = all.includes(e.to); if (f && t) this.repath(e, paths.get(e).map((p) => [p[0] + op.by[0], p[1] + op.by[1]])); else if ((f || t) && e.from && e.to) this.layArrow(e); }
      this.adopt(u); this.log.push(`moved "${one(u.label)}"`); return;
    }
    const spot = this.pick(op), anchor = spot.u, xid = spot.x && spot.x.a.id;
    if (anchor === u || (spot.x && (spot.x.from === u || spot.x.to === u))) throw new Error(`"${one(u.label)}" is already there`);
    const where = spot.x ? `between "${one(spot.x.from.label)}" and "${one(spot.x.to.label)}"` : `next to "${one(anchor.label)}"`;
    const after = this.detach(u, { bridge: op.bridge, to: op.to }); after(); this.refresh();
    const v = this.unit(u.id), x = xid && this.M.edges.find((e) => e.a.id === xid);
    // out of the way, so that it does not count as an obstacle for itself
    if (x) this.onArrow(v, x, op.label);
    else { const [m, w] = this.beside(v, this.unit(anchor.id)); this.makeWay(m, [op.after ? this.newArrow(w, m, { label: op.label }) : this.newArrow(m, w, { label: op.label })]); }
    this.log.push(`moved "${one(u.label)}" ${where}`);
  }
  op_style(op) {
    const st = this.styleOf(op), S = this.S;
    if (op.like) { const m = this.unit(op.like), t = m.texts[0]; for (const [k, v] of Object.entries({ stroke: m.main.strokeColor, bg: m.main.backgroundColor, dashed: m.main.strokeStyle === 'dashed', strokeWidth: m.main.strokeWidth, textColor: t && t.strokeColor })) if (st[k] === undefined && v !== undefined) st[k] = v; }
    if (!Object.keys(st).length) throw new Error('"style" needs "style", "stroke", "bg", "dashed", "textColor", "strokeWidth", "fontSize", "opacity" or "like"');
    for (const ref of [op.at].flat()) {
      const r = this.find(ref);
      if (r.edge) { const a = r.edge.a; if (st.stroke) a.strokeColor = st.stroke; if (st.dashed != null) a.strokeStyle = st.dashed ? 'dashed' : 'solid'; if (st.strokeWidth) a.strokeWidth = st.strokeWidth; if (st.opacity != null) a.opacity = st.opacity; S.bump(a); if (r.edge.label && st.fontSize) { const t = r.edge.label, z = measure(t.text, st.fontSize); Object.assign(t, { fontSize: st.fontSize, width: z.w, height: z.h }); this.syncLabel(r.edge); S.bump(t); } if (r.edge.label && (st.textColor || st.stroke)) { r.edge.label.strokeColor = st.textColor || st.stroke; S.bump(r.edge.label); } this.log.push('restyled an arrow'); continue; }
      const u = r.unit; if (!u) throw new Error('a frame has no style');
      const ghost = (e) => e.opacity === 0 || (e.strokeColor === 'transparent' && e.backgroundColor === 'transparent'); // hit area of a symbol
      const was = { s: u.main.strokeColor };
      if (u.kind === 'text') { const c = st.textColor || st.stroke; if (c) { u.main.strokeColor = c; S.bump(u.main); } } else for (const e of u.parts) {
        if (ghost(e)) continue;
        if (e.type === 'text') { if (st.textColor) e.strokeColor = st.textColor; else continue; } else {
          if (st.stroke && (e === u.main || e.strokeColor === was.s || e.type === 'line' || ghost(u.main))) e.strokeColor = st.stroke;
          if (st.bg && e.backgroundColor !== 'transparent' || st.bg && e === u.main && u.parts.length <= 2) e.backgroundColor = st.bg;
          if (st.dashed != null) e.strokeStyle = st.dashed ? 'dashed' : 'solid';
          if (st.strokeWidth) e.strokeWidth = st.strokeWidth;
        }
        S.bump(e);
      }
      if (st.opacity != null) for (const e of u.parts) if (!ghost(e)) { e.opacity = st.opacity; S.bump(e); }
      if (st.fontSize) for (const t of u.texts) { const z = measure(t.text, st.fontSize), id = u.id; Object.assign(t, { fontSize: st.fontSize, width: z.w, height: z.h }); S.bump(t); if (u.kind === 'box' && !u.area) this.fit(this.unit(id), t); }
      this.log.push(`restyled "${one(u.label) || u.kind}"`);
    }
  }
  // the edge or middle line a shape shares with others of its diagram; it stays there when the shape shrinks
  line(u, k, s) {
    const b = this.M.box(u), near = [...this.cluster(u).set].filter((v) => v.parts && v !== u && v.kind === 'box' && !v.area).map((v) => this.M.box(v));
    const best = [[0.5, 0], [0, 0], [1, 0]].map(([t]) => [t, near.filter((q) => Math.abs(q[k] + q[s] * t - b[k] - b[s] * t) < 3).length]).sort((p, q) => q[1] - p[1])[0];
    return b[k] + b[s] * (best[1] ? best[0] : 0.5);
  }
  // bigger: grows to the right and down, pushing neighbours away; smaller: shrinks around its middle. Text keeps its proportion.
  op_resize({ at, scale, sx = scale, sy = scale }) {
    sx = Number(sx ?? 1); sy = Number(sy ?? 1);
    if (!(sx >= 0.2 && sx <= 6 && sy >= 0.2 && sy <= 6) || (sx === 1 && sy === 1)) throw new Error('"resize" needs "scale" (or "sx", "sy") between 0.2 and 6');
    for (const ref of [at].flat()) {
      let u = this.unit(ref); this.free(u);
      if (u.area) throw new Error(`"${one(u.label)}" is a boundary around other things and cannot be resized`);
      const id = u.id, b = { ...this.M.full(u) }, dw = Math.max(0, b.w * (sx - 1)), dh = Math.max(0, b.h * (sy - 1));
      const inWay = (z) => this.solids().some((v) => v !== u && !intersects(b, this.M.full(v)) && intersects(z, this.M.full(v)));
      const right = dw && inWay({ x: b.x + b.w, y: b.y, w: dw + 24, h: b.h }), below = dh && inWay({ x: b.x, y: b.y + b.h, w: b.w + dw, h: dh + 24 });
      if (right) this.makeRoom(u, 'x', b.x + b.w + 1, dw);
      if (below) this.makeRoom(this.unit(id), 'y', b.y + b.h + 1, dh);
      u = this.unit(id);
      const f = { ...this.M.full(u) }, was = { ...this.M.box(u) }, ox = sx < 1 ? this.line(u, 'x', 'w') : f.x, oy = sy < 1 ? this.line(u, 'y', 'h') : f.y, k = sx === sy ? sx : 1;
      const paths = this.M.edges.filter((e) => (e.from === u || e.to === u) && e.from && e.to).map((x) => [x.a.id, this.path(x.a)]);
      for (const e of u.parts) {
        if (e.type === 'text') { const mx = e.x + e.width / 2, my = e.y + e.height / 2; e.fontSize *= k; e.width *= k; e.height *= k; e.x = ox + (mx - ox) * sx - e.width / 2; e.y = oy + (my - oy) * sy - e.height / 2; } else {
          e.x = ox + (e.x - ox) * sx; e.y = oy + (e.y - oy) * sy; e.width *= sx; e.height *= sy; if (e.points) e.points = e.points.map((p) => [p[0] * sx, p[1] * sy]);
        }
        this.S.bump(e);
      }
      for (const t of u.texts) if (t.containerId === u.main.id) this.S.place(t);
      this.refresh(); u = this.unit(id);
      const now = this.M.box(u), put = (v, p, w, q, z) => (v <= p ? q + v - p : v >= p + w ? q + z + v - p - w : q + (v - p) / w * z); // an end keeps its gap and its share of the side
      for (const [aid, P] of paths) {
        this.aimed.add(aid);
        const x = this.M.edges.find((e) => e.a.id === aid), Q = P.map((p) => [...p]);
        for (const [j, v] of [[0, x.from], [P.length - 1, x.to]]) if (v === u) Q[j] = [put(P[j][0], was.x, was.w, now.x, now.w), put(P[j][1], was.y, was.h, now.y, now.h)];
        if (this.square.has(aid)) { this.setPath(x.a, Q); if (this.squareUp(x)) continue; this.setPath(x.a, P); }
        const kept = this.follow(P, Q); if (kept && legs(kept)) this.repath(x, kept); else this.layArrow(x);
      }
      this.adopt(u); this.log.push(`resized "${one(u.label) || u.kind}"`); this.refresh();
    }
  }
  op_merge({ at, text }) {
    const [a, ...rest] = at.map((r) => this.unit(r)); if (!rest.length) throw new Error('"merge" needs two or more shapes');
    [a, ...rest].forEach((u) => this.free(u)); const names = [a, ...rest].map((u) => one(u.label));
    for (const u of rest) {
      const A = this.unit(a.id), v = this.unit(u.id), mine = this.M.edges.filter((e) => e.from === v || e.to === v), keep = [];
      for (const x of mine) {
        const f = x.from === v ? A : x.from, t = x.to === v ? A : x.to, lab = x.label ? flat(x.label.text) : '';
        if (!f || !t || f === t) { this.dropArrow(x); continue; }
        if (this.M.edges.some((e) => !mine.includes(e) && e.from === f && e.to === t && (e.label ? flat(e.label.text) : '') === lab)) { this.dropArrow(x); continue; }
        keep.push([x, f, t]);
      }
      // unhook first, so that the old shape is gone before the arrows look for a way
      for (const [x, f, t] of keep) { this.bind(x.a, 'start', f); this.bind(x.a, 'end', t); }
      this.erase(v);
      for (const [x, f, t] of keep) { x.from = f; x.to = t; this.layArrow(x); }
      this.settle(keep.map((k) => k[0]));
      this.refresh();
    }
    if (text) { this.op_text({ at: (this.unit(a.id).texts[0] || a).id, text }); this.log.pop(); }
    this.log.push(`merged ${names.map((n) => `"${n}"`).join(' and ')}${text ? ` into "${one(text)}"` : ''}`);
  }
  // marks that stay travel with what they point at
  carryMarks() {
    for (const m of this.marks.filter((x) => !x.done)) {
      const now = m.targets.map((t) => [t, this.S.byId(t.id)]).filter(([, e]) => e && !e.isDeleted && this.was.has(e.id));
      const gone = now.map(([, e]) => [e.x - this.was.get(e.id)[0], e.y - this.was.get(e.id)[1]]).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0];
      if (!gone || Math.hypot(...gone) < 1) continue;
      for (const e of m.parts) { this.S.move(e, ...gone); if (markOf(e).targets) e.customData = { ...e.customData, exMark: { ...markOf(e), targets: m.targets.map((t) => { const o = now.find(([q]) => q === t); return o ? { ...t, x: t.x + gone[0], y: t.y + gone[1] } : t; }) } }; }
    }
  }
  op_done({ marks: ns }) {
    const list = ns === 'all' ? this.marks : this.marks.filter((m) => [ns].flat().includes(m.n));
    if (!list.length) throw new Error(`no mark ${JSON.stringify(ns)}`);
    for (const m of list) { for (const e of m.parts) if (!e.isDeleted) this.S.remove(e); m.done = true; }
    this.log.push(`cleared mark ${list.map((m) => m.n).join(', ')}`);
  }
}
// 'h' / 'v' for every piece of a path, or null when one is slanted
const legs = (P) => { const d = P.slice(1).map((p, i) => (Math.abs(p[1] - P[i][1]) < 1.5 ? 'h' : Math.abs(p[0] - P[i][0]) < 1.5 ? 'v' : null)); return d.length && d.every(Boolean) ? d : null; };
// without points in the middle of a straight stretch
const corners = (P) => P.filter((p, i) => !i || i === P.length - 1 || Math.abs((p[0] - P[i - 1][0]) * (P[i + 1][1] - p[1]) - (p[1] - P[i - 1][1]) * (P[i + 1][0] - p[0])) > 0.01 * (Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) + 1));
const rid = (n) => [...require('crypto').randomBytes(n)].map((b) => '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'[b % 62]).join('');

function revise(file, ops, out, hash) {
  const doc = L.load(file);
  if (hash && !doc.hash.startsWith(hash)) throw new Error('the drawing changed since marks.js read it: run marks.js again');
  const R = new Reviser(doc), list = Array.isArray(ops) ? ops : ops.ops;
  list.forEach((op, i) => { try { R.run(op); } catch (e) { e.message = `op ${i + 1} (${op.op}): ${e.message}`; throw e; } });
  R.refresh(); R.tidy(); R.carryMarks(); R.aimAll();
  const S = R.S, now = R.problems(), fresh = [...now].filter(([k]) => !R.before.has(k)).map(([, t]) => t);
  // an arrow whose other end vanished is easy to overlook
  for (const u of R.solids()) if ((S.added.has(u.main.id) || R.linked.has(u.id)) && !R.M.edges.some((e) => e.from === u || e.to === u)) fresh.push(`"${one(u.label)}" has no arrow ${S.added.has(u.main.id) ? '' : 'any more'}`.trim());
  L.ensureTextSection(doc);
  fs.writeFileSync(out, L.serialize(doc)); L.load(out);
  const changes = { source: path.resolve(file), sourceHash: doc.hash, isNew: false, candidate: path.resolve(out), added: [...S.added].filter((i) => !S.deleted.has(i)), modified: [...S.modified].filter((i) => !S.deleted.has(i)), deleted: [...S.deleted], warnings: fresh };
  fs.writeFileSync(out + '.changes.json', JSON.stringify(changes, null, 2));
  // show the whole of every diagram that changed, so that nothing looks lost
  const ids = new Set([...changes.added, ...changes.modified]), bs = R.M.units.filter((u) => u.parts.some((e) => ids.has(e.id))).concat(R.M.edges.filter((e) => ids.has(e.a.id) || (e.label && ids.has(e.label.id)))).map((x) => { const u = x.parts ? x : x.from || x.to; return u ? R.cluster(u).set : new Set([x]); });
  const seen = [...new Set(bs.flatMap((q) => [...q]))].map((x) => (x.parts ? R.M.full(x) : bbox(x.a))), z = grow(seen.length ? union(seen) : R.S.bounds(), 20), region = [z.x, z.y, z.w, z.h].map(Math.round).join(',');
  return { region, log: R.log, notes: [...new Set(R.notes)], fresh, left: R.marks.filter((m) => !m.done).map((m) => m.n), changes };
}
module.exports = { revise, Reviser };

if (require.main === module) {
  try {
    const a = process.argv.slice(2), flag = (n) => { const i = a.indexOf('--' + n); return i >= 0 ? a[i + 1] : undefined; }, out = flag('out');
    if (!a[0] || a[0].startsWith('--') || !out) { console.error('usage: node revise.js "<file.excalidraw.md>" --out <candidate.excalidraw.md> [--preview p.png] [--hash h] [--write] < ops.json'); process.exit(2); }
    const r = revise(a[0], JSON.parse(fs.readFileSync(0, 'utf8')), out, flag('hash'));
    r.log.forEach((l) => console.log('- ' + l)); r.notes.forEach((l) => console.log('  (' + l + ')'));
    console.log(r.fresh.length ? `CHECK (${r.fresh.length} new):\n${r.fresh.map((l) => '  ! ' + l).join('\n')}` : 'checks clean: no new overlap, crossing or loose arrow');
    if (r.left.length) console.log(`marks still on the drawing: ${r.left.join(', ')}`);
    if (flag('preview')) { const shot = () => require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'preview.js'), out, '--out', flag('preview'), '--region', r.region], { encoding: 'utf8' }); let p = shot(); if (p.status) p = shot(); /* Chrome sometimes fails to start under load */ console.log((p.stdout + p.stderr).trim()); }
    const { commit, report } = require('./commit');
    if (a.includes('--write') && !r.fresh.length) console.log(report(commit(out)));
    else console.log(`not written yet → node "${path.join(__dirname, 'commit.js')}" "${out}"`);
  } catch (e) { console.error('ERROR: ' + e.message); process.exit(1); }
}
