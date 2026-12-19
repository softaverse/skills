#!/usr/bin/env node
// Claude Code UserPromptSubmit hook: drawing requests in plain language are handled locally (plus one small
// model call) and never reach the main model. Everything else passes through. Setup: see README.md.
'use strict';
const fs = require('fs');
const path = require('path');
let input;
try { input = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { process.exit(0); }
const prompt = String(input.prompt || '').trim();
const { DIR, SOCK } = require('./socket');
const session = String(input.session_id || '').replace(/[^\w-]/g, '') || 'none';

const print = (o) => process.stdout.write(JSON.stringify(o));
const block = (reason) => print({ decision: 'block', reason });
// Blocked prompts are invisible to the main model, so the next ordinary message tells it what was drawn.
function pass(extra = '') {
  const note = path.join(DIR, 'notes', session);
  let text = extra;
  if (fs.existsSync(note)) { text = fs.readFileSync(note, 'utf8') + extra; fs.rmSync(note, { force: true }); }
  if (!text) return;
  print({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: text } });
}

// Cheap filter: does this mention drawing at all? The small model decides whether it is really a request.
function mentionsDrawing(s) {
  if (s.startsWith('/') && !/\.excalidraw\.md/.test(s)) return false; // slash command
  if (s.length > 2000) return false; // long pastes need the main model
  const t = s.replace(/[計動漫企繪壁油]畫|畫[面質素廊家]/g, '');
  return /畫|\.excalidraw|(流程|架構|關係|相依|ER|循序|序列|類別|物件|狀態|設定檔|回應|使用案例|用例|活動|概觀|元件|部署|套件|複合結構|通訊|資料流|信任邊界|旅程|覆蓋)\s*圖|\bC4\b|權限矩陣|泳道|BPMN|心智圖|時序圖|定時圖|金字塔|線框|wireframe|故事板|分鏡|決策表|威脅模型|[張個上]圖|圖[上裡中]/i.test(t);
}

// 「照標注改」: the user marked the drawing in Obsidian; the main model reads the marks and makes the changes.
const aboutMarks = (s) => s.length < 500 && !s.startsWith('/') && !/畫一|畫成|畫出|畫張/.test(s)
  && (/(照|按|依|根據|看|把|處理|套用).{0,14}(標[注註記示的]|圈[的起選]|批注|註解).{0,12}(改|修|調|處理|更新|弄|做)/.test(s) || /圖[上裡面中]*.{0,6}(標[注註記示的了]|圈[的起選了]|批注|註解).{0,14}(改|修|調|處理|更新)/.test(s) || /^(請|幫我)?(處理|套用|執行)(一下)?.{0,8}(標注|標註|標記|批注)/.test(s));
function marksNote() {
  const run = (f) => `node "${path.join(__dirname, f)}"`, m = prompt.match(/((?:~|\/)[^\n"]*?\.excalidraw\.md)/);
  let file = m && m[1];
  if (!file) try { file = JSON.parse(fs.readFileSync(path.join(DIR, 'fast-state.json'), 'utf8')).last[session]; } catch { /* nothing drawn yet */ }
  return `[obsidian-excalidraw] 如果使用者是要照圖上的標注修改 Excalidraw 圖：先執行 ${run('marks.js')}${m ? ` "${file}"` : ''}${!m && file ? `（找不到時試這個對話上次的圖：${file}）` : '（不給檔名會自動找最近有標注的圖）'}，再照 ${path.join(__dirname, '../references/revise.md')} 修改。`;
}

if (aboutMarks(prompt)) pass(marksNote());
else if (!mentionsDrawing(prompt)) pass();
else {
  const net = require('net');
  let tries = 0;
  (function send() {
    const s = net.connect(SOCK);
    let out = '';
    s.setEncoding('utf8');
    s.on('connect', () => s.end(JSON.stringify({ prompt, session, cwd: input.cwd || process.cwd() })));
    s.on('data', (d) => (out += d));
    s.on('end', () => {
      let r;
      try { r = JSON.parse(out); } catch { r = { pass: true }; }
      if (r.pass) pass(r.context); else block(r.message);
    });
    s.on('error', () => {
      if (tries++ === 0) require('child_process').spawn(process.execPath, [require.resolve('./daemon.js')], { detached: true, stdio: 'ignore' }).unref();
      if (tries > 300) return pass(); // daemon cannot start → the agent handles it as usual
      setTimeout(send, 10);
    });
  })();
}
