#!/usr/bin/env node
// List what the user marked with the 「標注修改」 script: the note, the things selected, and what they connect to.
//   node marks.js ["<file.excalidraw.md>"]     no file → the newest drawing with marks in the user's vaults
'use strict';
const path = require('path');
const { load, Scene } = require('./lib');
const { marks } = require('./shapes');
const { vaults, drawings } = require('./vault');

const one = (s) => String(s || '').replace(/\s*\n\s*/g, ' / ');
function find() {
  const all = vaults().flatMap((v) => drawings(v).slice(0, 30));
  return all.filter((p) => { try { return load(p).data.elements.some((e) => !e.isDeleted && e.customData && e.customData.exMark); } catch { return false; } });
}

function report(file) {
  const doc = load(file), { M, list } = marks(new Scene(doc)), out = [`file: ${file}`, `hash: ${doc.hash.slice(0, 12)}`];
  if (!list.length) return [...out, 'NO MARKS. Tell the user: select the elements in Obsidian, run the Excalidraw script 「標注修改」, type the change. Not installed yet? node ' + JSON.stringify(path.join(__dirname, 'install-marker.js')) + ' "<vault>"'].join('\n');
  const name = (u) => (u ? `"${one(u.label) || u.kind}"` : '(nothing)');
  const arrow = (e) => `${e.a.id}: ${name(e.from)} → ${name(e.to)}${e.label ? ` label "${one(e.label.text)}"` : ''}${e.guess ? ' (not attached, guessed from position)' : ''}`;
  for (const k of list) {
    out.push('', `[${k.n}] ${k.text ? JSON.stringify(k.text) : '(the note is empty)'}`);
    for (const { e, u, edge, moved } of k.hits) {
      const b = e.type === 'frame' ? e : u ? M.box(u) : e, fixed = e.type !== 'frame' && M.fixedAt(u ? M.box(u) : { x: e.x, y: e.y, w: 1, h: 1 });
      const tail = `${fixed ? ` [${fixed}: only text and style can change]` : ''}${moved ? ' [moved since it was marked]' : ''}`;
      if (edge) { out.push(`  arrow ${arrow(edge)}${tail}`); continue; }
      out.push(`  ${e.type === 'frame' ? `frame ${e.id} "${e.name || ''}"` : `${u.area ? 'area' : u.main.type} ${u.id} ${name(u)}`} at ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.w ?? b.width)}×${Math.round(b.h ?? b.height)}${tail}`);
      if (!u) continue;
      if (u.texts.length > 1) for (const t of u.texts) out.push(`    text ${t.id} "${one(t.text)}"`);
      if (u.area) out.push(`    holds: ${u.holds.filter((v) => v !== u.title && v.label).map((v) => one(v.label)).join('、')}`);
      for (const x of M.edges.filter((x) => x.from === u)) out.push(`    out ${arrow(x)}`);
      for (const x of M.edges.filter((x) => x.to === u && x.from !== u)) out.push(`    in  ${arrow(x)}`);
    }
    for (const t of k.missing) out.push(`  DELETED since it was marked: ${t.type} "${one(t.label)}"`);
  }
  // the rest of the picture, so a note can name things that were not selected
  out.push('', 'everything else: ' + M.units.filter((u) => u.label && !list.some((k) => k.hits.some((h) => h.u === u))).slice(0, 80).map((u) => `${one(u.label).slice(0, 40)}${u.area ? ' (area)' : ''}`).join(' | '));
  return out.join('\n');
}

module.exports = { report, find };
if (require.main === module) {
  try {
    let file = process.argv[2];
    if (!file) {
      const hits = find();
      if (!hits.length) { console.log('NO MARKS in the newest drawings of any vault. Ask the user which drawing, or whether the marks were made with the 「標注修改」 script.'); process.exit(0); }
      file = hits[0];
      if (hits.length > 1) console.log(`also marked: ${hits.slice(1).join(' , ')}\n`);
    }
    console.log(report(path.resolve(file)));
  } catch (e) { console.error('ERROR: ' + e.message.split('\n')[0]); process.exit(1); }
}
