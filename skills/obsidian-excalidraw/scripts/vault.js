// Where the user's Obsidian vaults are, and which drawing in them carries marks.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

function vaults() {
  if (process.env.OBSIDIAN_VAULT) return [process.env.OBSIDIAN_VAULT];
  const home = os.homedir(), conf = [path.join(home, 'Library/Application Support/obsidian'), path.join(process.env.XDG_CONFIG_HOME || path.join(home, '.config'), 'obsidian'), path.join(process.env.APPDATA || home, 'obsidian')];
  for (const d of conf) {
    try { return Object.values(JSON.parse(fs.readFileSync(path.join(d, 'obsidian.json'), 'utf8')).vaults).map((v) => v.path).filter((p) => fs.existsSync(p)); } catch { /* next place */ }
  }
  return [];
}
function vaultOf(p) {
  for (let d = path.resolve(p); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, '.obsidian'))) return d;
    if (d === path.dirname(d)) return null;
  }
}
// Newest drawings first.
function drawings(root) {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.name === 'node_modules') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (e.name.endsWith('.excalidraw.md')) out.push({ p, t: fs.statSync(p).mtimeMs });
    }
  })(root);
  return out.sort((a, b) => b.t - a.t).map((x) => x.p);
}
module.exports = { vaults, vaultOf, drawings };
