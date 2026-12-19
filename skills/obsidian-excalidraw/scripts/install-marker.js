#!/usr/bin/env node
// Put the 「標注修改」 script into a vault, where the Excalidraw plugin finds it.
//   node install-marker.js ["<vault folder, or any file in it>"]      (default: the only vault Obsidian knows)
'use strict';
const fs = require('fs');
const path = require('path');
const { vaults, vaultOf } = require('./vault');

const arg = process.argv[2], known = vaults();
const root = arg ? vaultOf(arg) : known.length === 1 ? known[0] : null;
if (!root) { console.error(arg ? `ERROR: ${arg} is not inside an Obsidian vault` : `ERROR: say which vault:\n${known.join('\n') || '(none found)'}`); process.exit(1); }
const plugin = path.join(root, '.obsidian/plugins/obsidian-excalidraw-plugin');
if (!fs.existsSync(plugin)) { console.error(`ERROR: the Excalidraw plugin is not installed in ${root}`); process.exit(1); }
let folder = 'Excalidraw/Scripts';
try { folder = JSON.parse(fs.readFileSync(path.join(plugin, 'data.json'), 'utf8')).scriptFolderPath || folder; } catch { /* default settings */ }
const dir = path.join(root, folder);
fs.mkdirSync(dir, { recursive: true });
for (const f of ['標注修改.md', '標注修改.svg']) {
  const src = path.join(__dirname, '../obsidian', f), to = path.join(dir, f), same = fs.existsSync(to) && fs.readFileSync(to, 'utf8') === fs.readFileSync(src, 'utf8');
  if (!same) fs.copyFileSync(src, to);
  console.log(`${same ? 'already there' : 'installed'}: ${to}`);
}
