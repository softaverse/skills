// Socket path shared by hook.js and daemon.js. It changes whenever the scripts change, so an updated
// skill never talks to an old daemon (the old one exits by itself when idle).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const DIR = process.env.OBSIDIAN_EXCALIDRAW_DIR || path.join(os.homedir(), '.cache', 'obsidian-excalidraw');
const stamp = fs.readdirSync(__dirname).map((f) => f + fs.statSync(path.join(__dirname, f)).mtimeMs).join('|') + __dirname;
const key = require('crypto').createHash('sha256').update(stamp).digest('hex').slice(0, 10);
module.exports = { DIR, SOCK: path.join(DIR, `d-${key}.sock`) };
