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

// 「照標注改」: a small model reads the marks (quick.js); the main model only gets what that could not do.
const aboutMarks = (s) => s.length < 500 && !s.startsWith('/') && !/畫一|畫成|畫出|畫張/.test(s)
  && (/(照|按|依|根據|看|把|處理|套用).{0,14}(標[注註記示的]|圈[的起選]|批注|註解).{0,12}(改|修|調|處理|更新|弄|做)/.test(s) || /圖[上裡面中]*.{0,6}(標[注註記示的了]|圈[的起選了]|批注|註解).{0,14}(改|修|調|處理|更新)/.test(s) || /^(請|幫我)?(處理|套用|執行)(一下)?.{0,8}(標注|標註|標記|批注)/.test(s));
// Nothing but the request (「照標注改」「標注修改」, maybe with the path). Anything more is shown to the small model as well.
const bareMarks = (s) => /^(?:請|麻煩|幫我|幫忙)*(?:(?:按照|依照|根據|照|按|依)(?:著)?(?:我|圖上|上面)*的?標[注註記示]的?(?:來|去)?(?:修改|改|處理|更新)|(?:修改|改|處理|套用|執行)(?:一下)?(?:圖上)?的?標[注註記示]|標[注註記示](?:修改|處理))(?:一下)?(?:圖|這張圖)?(?:吧|喔)?[。!！]*$/.test(s.replace(PATH, '').replace(/\s+/g, ''));
const PATH = /"?((?:~|\/)[^\n"]*?\.excalidraw\.md)"?/;
function doMarks() {
  const bare = bareMarks(prompt), m = prompt.match(PATH), run = (f) => `node "${path.join(__dirname, f)}"`;
  const fallback = () => `[obsidian-excalidraw] 如果使用者是要照圖上的標注修改 Excalidraw 圖：先執行 ${run('marks.js')}${m ? ` "${m[1]}"` : '（不給檔名會自動找最近有標注的圖）'}，再照 ${path.join(__dirname, '../references/revise.md')} 修改。`;
  try {
    const { quick, tell, handover } = require('./quick'), all = m ? [path.resolve(input.cwd || '.', m[1].replace(/^~(?=\/)/, require('os').homedir()))] : require('./marks').find();
    const r = all.length ? quick(all[0], bare ? '' : prompt.replace(PATH, '').trim()) : null;
    if (!r || !r.total) return bare && (!m || r) ? block(`${m ? path.basename(m[1]) + ' 上' : '最近的圖上'}沒有標注。請在 Obsidian 選取要改的元素，執行「標注修改」腳本並寫下要怎麼改，再說一次「照標注改」。${m ? '' : '也可以附上圖檔路徑。'}`) : pass(fallback());
    if (r.pass) return pass(fallback());
    if (r.left.length) return pass(handover(r));
    if (r.done.length) {
      const note = path.join(DIR, 'notes', session);
      fs.mkdirSync(path.dirname(note), { recursive: true });
      fs.appendFileSync(note, `[obsidian-excalidraw] 已照標注改好 ${r.file}：${r.log.join(' / ')}\n`);
    }
    block(tell(r) + (all.length > 1 ? `\n還有 ${all.length - 1} 張圖有標注，再說一次就會處理下一張：${all.slice(1).map((f) => path.basename(f)).join('、')}` : ''));
  } catch { pass(fallback()); }
}

if (bareMarks(prompt) || aboutMarks(prompt)) doMarks();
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
