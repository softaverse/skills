#!/usr/bin/env node
// Write a candidate produced by apply.js back over the real file — safely.
//
//   node commit.js <candidate.excalidraw.md>
//
// Reads <candidate>.changes.json for the target path and the hash the candidate was built from.
// Refuses if the target changed since then (the user edited it in Obsidian meanwhile).
// Backs up the current target, writes, re-loads to verify, and stores a snapshot so the next
// inspect.js can show what the user changed afterwards.
'use strict';
const fs = require('fs');
const path = require('path');
const { load, hashFile, BACKUP_DIR, SNAPSHOT_DIR, snapshotPathFor } = require('./lib');

function commit(cand) {
  const meta = JSON.parse(fs.readFileSync(cand + '.changes.json', 'utf8')), target = meta.source;
  const live = (doc) => doc.data.elements.filter((e) => !e.isDeleted).length;
  if (meta.isNew) {
    if (fs.existsSync(target)) throw new Error(`REFUSED: ${target} was created by someone else meanwhile. Inspect it and edit instead.`);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    load(cand);
    fs.copyFileSync(cand, target);
    fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    fs.copyFileSync(target, snapshotPathFor(target));
    return { target, isNew: true, live: live(load(target)) };
  }
  const current = hashFile(target);
  if (current !== meta.sourceHash) throw new Error(`REFUSED: ${target} changed after the candidate was built (someone edited it).\n  built from ${meta.sourceHash}\n  now       ${current}\nRead the drawing again (marks.js or inspect.js) and rebuild the candidate on the current content.`);
  const newDoc = load(cand); // must parse
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backup = path.join(BACKUP_DIR, `${path.basename(target)}.${stamp}.bak`);
  fs.copyFileSync(target, backup);
  fs.copyFileSync(cand, target);
  let verify = null;
  try { verify = load(target); } catch { /* restored below */ }
  if (!verify || verify.hash !== newDoc.hash) { fs.copyFileSync(backup, target); throw new Error('REVERTED: written file did not verify; original restored from backup'); }
  fs.copyFileSync(target, snapshotPathFor(target));
  return { target, isNew: false, live: live(verify), backup };
}
const report = (r) => [`${r.isNew ? 'created: ' : 'written: '} ${r.target}`, `elements: ${r.live} live`, ...(r.isNew ? [] : [`backup:   ${r.backup}`, `restore:  cp "${r.backup}" "${r.target}"`])].join('\n');
module.exports = { commit, report };

if (require.main === module) {
  const cand = process.argv[2];
  if (!cand) { console.error('usage: node commit.js <candidate.excalidraw.md>'); process.exit(2); }
  try { console.log(report(commit(cand))); } catch (e) { console.error(e.message); process.exit(1); }
}
