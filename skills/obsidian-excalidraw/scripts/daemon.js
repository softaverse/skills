#!/usr/bin/env node
// Keeps the layout engines loaded between drawings. Started by hook.js on the first drawing request, local socket only,
// exits after 30 idle minutes.
'use strict';
const fs = require('fs');
const net = require('net');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { DIR, SOCK } = require('./socket');
const { load } = require('./lib');
const { draw, edit, flat, backEdges } = require('./draw');
const { parse, isDsl } = require('./dsl');
const { importFile, canImport } = require('./importers');

const IDLE_MS = 30 * 60e3, AI_MS = 25e3;
fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
const STATE = path.join(DIR, 'fast-state.json');
let state = { last: {}, cache: {} }; // last: session id → drawing
try { state = { ...state, ...JSON.parse(fs.readFileSync(STATE, 'utf8')) }; } catch { /* first run */ }
const save = () => fs.writeFileSync(STATE, JSON.stringify(state), { mode: 0o600 });

// ---------------------------------------------------------------- plain language → short syntax (one small model call)

// Examples instead of rules, plus low effort: rule lists make the model think for 1,000+ tokens first.
const SYSTEM = `把畫圖的要求改寫成短語法，直接輸出，不要解釋。保留原文的用詞、條件和每個步驟（包含起點和觸發條件），沒說的不要加。

訊息：幫我畫退貨，客人收到商品後送出退貨申請，客服檢查是否在七天內，七天內就退款，超過就請主管特批，特批通過後重新送出申請，不通過就關閉申請並寄信說明；倉庫收到退貨時先驗貨，再更新庫存資料庫
AUTO 退貨處理
客人退貨 {
收到商品 > 送出退貨申請 > 客服檢查：在七天內？ >|七天內| 退款
客服檢查：在七天內？ >|超過| 主管特批通過？ >|通過，重新送出| 送出退貨申請
主管特批通過？ >|不通過| 關閉申請 > 寄信說明
}
倉庫收貨 {
收到退貨 > 1. 驗貨 > 2. 更新庫存資料庫
}
ASK 特批後重新送出，會不會又因為超過七天被擋下？

訊息：手機和平板連到閘道，閘道後面有庫存服務和它的資料庫，庫存不足時非同步觸發採購服務，畫給我看
AUTO 庫存系統
前端 { 手機:ui, 平板:ui }
後端 { 閘道:service, 庫存服務:service, 採購服務:service, 庫存資料庫:db }
手機, 平板 > 閘道 > 庫存服務 > 庫存資料庫
庫存服務 ~>|庫存不足時觸發| 採購服務

訊息：那張圖的退款改成退回點數（圖上文字：送出申請／退款／結案）
EDIT 退款 = 退回點數

訊息：剛才那張圖，結案那格換個說法，叫關閉案件（圖上文字：送出申請／退款／結案）
EDIT 結案 = 關閉案件

只有一個流程就不用分區。ASK 只寫會改變圖、而且描述真的沒說的事，最多 3 行，沒有就不寫。
不是要現在畫、要看前面對話、或指定循序圖等其他圖種，只輸出 PASS，例如：
剛才畫圖為什麼那麼慢／把我們討論的架構畫出來／我想做畫圖工具，先規劃／畫一張循序圖`;
const MODEL = process.env.OBSIDIAN_EXCALIDRAW_MODEL || 'sonnet';

function model(text) {
  return new Promise((resolve, reject) => {
    const p = spawn('claude', ['-p', '訊息：' + text, '--model', MODEL, '--effort', 'low', '--system-prompt', SYSTEM, '--tools', '', '--setting-sources', '', '--strict-mcp-config', '--no-session-persistence', '--output-format', 'json'], { cwd: DIR, stdio: ['ignore', 'pipe', 'ignore'], timeout: AI_MS });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.on('error', reject);
    p.on('close', () => {
      try {
        let j = JSON.parse(out);
        if (Array.isArray(j)) j = j.filter((x) => x.type === 'result').pop();
        if (j.is_error) throw new Error(j.result);
        const u = j.usage;
        resolve({ answer: j.result.replace(/```\w*\n?/g, '').trim(), tokens: u.input_tokens + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0) + u.output_tokens });
      } catch (e) { reject(e); }
    });
  });
}

// Structural sanity of model output: garbage and dropped branches show up as orphans or one-way decisions.
const edits = (a) => a.split('\n').map((l) => l.match(/^EDIT (.+?) = (.+)$/)).filter(Boolean).map((m) => [m[1].trim(), m[2].trim()]);
function verify(answer, text) {
  if (/^PASS\b/.test(answer)) return;
  if (/^EDIT /.test(answer)) { if (!edits(answer).length) throw new Error('empty edit'); return; }
  if (!/^(LR|TB|AUTO)\s/.test(answer)) throw new Error('not a drawing');
  const g = parse(answer), linked = new Set(g.edges.flatMap((e) => [e.from, e.to]));
  if (!g.edges.length || g.nodes.some((n) => !linked.has(n.id))) throw new Error('orphan');
  for (const n of g.nodes.filter((x) => x.style === 'decision')) {
    const out = g.edges.filter((e) => e.from === n.id);
    // only a "yes" branch is fine (the description did not say what happens otherwise); only a "no" means one was lost
    if (!out.length || out.some((e) => !e.label) || (out.length === 1 && /^(否|不|沒|未|失敗|錯)/.test(out[0].label))) throw new Error('lost branch');
  }
  // every English term of the request has to show up: the cheapest reliable sign of a dropped detail
  const lost = terms(text).filter((w) => !answer.toLowerCase().includes(w));
  if (lost.length) throw new Error('lost ' + lost.join(', '));
}
const terms = (t) => [...new Set((t.replace(/（圖上文字：[\s\S]*$/, '').match(/[A-Za-z][\w-]+/g) || []).map((w) => w.toLowerCase()))];

// Things the drawing needs but nobody said. Rules first, the model's own ASK lines after.
function doubtsOf(answer, text) {
  const asks = answer.split('\n').filter((l) => /^ASK /.test(l)).map((l) => l.slice(4).trim());
  const g = parse(drawingOf(answer)), out = [];
  for (const n of g.nodes) {
    const next = g.edges.filter((e) => e.from === n.id);
    if (n.style === 'decision' && next.length === 1) out.push(`「${n.text}」只說了「${next[0].label}」，其他情況呢？`);
    if (!next.length && /^(重新|重試|重打|重送|再)/.test(n.text)) out.push(`「${n.text}」之後接到哪裡？`);
  }
  const loops = backEdges(g).size > 0;
  if (loops && !/[一二兩三四五六七八九十\d]+\s*次|上限|直到/.test(text)) out.push('流程裡有重來的迴圈，但沒說最多幾次');
  return [...out, ...asks];
}
const drawingOf = (answer) => answer.split('\n').filter((l) => !/^ASK /.test(l)).join('\n');

const SYNTAX = '語法：A > B 箭頭；A > B, C 分岔；>|字| 箭頭上的字；~> 虛線（非同步）；？結尾是判斷；名稱 { 換行 } 是分區；「#! 字」是風險提醒。第一行是 AUTO 標題。';
const command = (file) => `node "${path.join(__dirname, 'draw.js')}" "${file}" <<'D'\n（完整的短語法）\nD`;
// The main model interviews the user, then draws. It gets everything it needs here, so it need not load the skill.
const interview = (file, text, draft, doubts) => `[obsidian-excalidraw] 使用者要把下面的描述畫到 ${file}。還沒畫，要先由你確認疑慮。
描述：${text}
草稿：
${draft}
${doubts.length ? `已發現的疑點：\n${doubts.map((d) => '- ' + d).join('\n')}\n` : ''}
請這樣做：
1. 用這個領域內行人的角度檢查，找出會改變這張圖的缺口：失敗或逾時怎麼辦、重試上限、同時發生時的衝突、誰負責、流程在哪裡結束。疑點只是線索，不重要的就略過。真的沒有缺口就跳到第 3 步，不要硬問。
2. 用 AskUserQuestion 一次問完，最多 4 題，最重要的先問。每題講清楚會出什麼事，給 2–4 個具體選項，建議的放第一個，並說明選了圖會多什麼或變什麼。描述已經回答的、不影響圖的不要問。沒有這個工具就用文字問，然後停下來等回答。
3. 回答帶出新的疑慮就再問一輪。都清楚後把答案補進草稿，保留草稿裡原有的步驟，使用者選擇不處理的風險寫成「#! 」提醒，然後執行一次：
${command(file)}
4. 畫錯要重畫時，先執行輸出裡 restore: 後面的指令再畫，不然會留下兩張圖。
5. 用一兩句話回報畫了什麼。不用先讀檔、不用載入 skill、不用預覽。
${SYNTAX}`;
const finish = (file, text, draft) => `[obsidian-excalidraw] 使用者要把「${text}」直接畫到 ${file}，不用提問。草稿還不完整：\n${draft}\n請補完後執行一次，再用一句話回報。不用先讀檔、載入 skill 或預覽：\n${command(file)}\n${SYNTAX}`;

async function understand(text) {
  let fallback = null, draft = '';
  const key = crypto.createHash('sha256').update(MODEL + SYSTEM + text).digest('hex');
  if (state.cache[key]) return { answer: state.cache[key], tokens: 0 };
  let tokens = 0;
  for (let i = 0; i < 2; i++) {
    const r = await model(text);
    draft = r.answer;
    tokens += r.tokens;
    try { verify(r.answer, text); } catch (e) { if (/^lost (?!branch)/.test(e.message)) fallback = fallback || r.answer; if (i === 0 || !fallback) continue; r.answer = fallback; }
    state.cache[key] = r.answer;
    const keys = Object.keys(state.cache);
    if (keys.length > 500) delete state.cache[keys[0]];
    return { answer: r.answer, tokens };
  }
  return { answer: 'PASS', draft, tokens }; // twice incomplete → the main model finishes the draft
}

// ---------------------------------------------------------------- requests

const resolve = (p, cwd) => path.resolve(cwd, p.replace(/^~(?=\/)/, require('os').homedir()));

// The drawing is any *.excalidraw.md path in the message, else the one last drawn in this session.
function findTarget(msg, cwd, session) {
  const m = msg.match(/"([^"\n]+\.excalidraw\.md)"/) || msg.match(/((?:~|\.{1,2})?\/[^\n"]*?\.excalidraw\.md)/) || msg.match(/([\w.-]+\.excalidraw\.md)/);
  if (!m) return { file: state.last[session], text: msg };
  return { file: resolve(m[1], cwd), text: msg.replace(m[0], ' ').replace(/\s+/g, ' ').trim() };
}
function findSource(text, cwd) {
  for (const m of text.matchAll(/"([^"\n]+\.(?:sql|prisma|ya?ml))"|([\w./~-]+\.(?:sql|prisma|ya?ml))/gi)) {
    const name = m[1] || m[2];
    const file = [resolve(name, cwd), path.resolve(cwd, 'prisma', name)].find((p) => canImport(p) && fs.existsSync(p));
    if (file) return { file, rest: text.replace(m[0], ' ') };
  }
  return null;
}
const ASKING = /嗎|呢|怎麼|如何|為什麼|分析|討論|規劃|不要|先別|解釋|[？?]/;
// 「剛才那張圖，驗證改成檢查密碼」: the words before 改成 are a label of the drawing, so no AI is needed.
// Colours, shapes, positions and counts are not names; those go to the model.
const NOT_A_NAME = /色$|形$|虛線|實線|步驟|[一二兩三四五\d]\s*[個步次]|大一點|小一點|左邊|右邊|上面|下面|直的|橫的/;
function plainEdit(text, labels) {
  const m = text.trim().match(/^([^\n]+?)(?:改成|換成|改為|改叫|變成)\s*([^\n，,。！!？?；;]{1,30})[。！!]?$/);
  if (!m || /(改成|換成|改為|改叫|變成)/.test(m[2]) || NOT_A_NAME.test(m[2])) return null;
  const before = flat(m[1]).replace(/[「」"']/g, ''), hits = labels.filter((l) => before.endsWith(flat(l))).sort((a, b) => b.length - a.length);
  return hits.length && labels.filter((l) => flat(l) === flat(hits[0])).length === 1 ? [hits[0], m[2].replace(/[「」"']/g, '').trim()] : null;
}
const labelsOf = (file) => [...new Set(load(file).data.elements.filter((e) => e.type === 'text' && !e.isDeleted).map((e) => e.text.replace(/([\x21-\x7e])\n(?=[\x21-\x7e])/g, '$1 ').replace(/\n/g, '')))].filter((t) => t.length < 40).slice(0, 60);

async function handle({ prompt, cwd, session }) {
  const { file, text } = findTarget(prompt, cwd, session);
  if (!file || !text) return { pass: true };
  const bare = text.replace(/^[畫改]\s+/, '');
  const src = findSource(text, cwd);
  let r, how = '', shown = '';
  if (src && /畫|圖/.test(src.rest) && !ASKING.test(src.rest)) {
    r = await draw(file, importFile(src.file)); how = `匯入 ${path.basename(src.file)}`;
  } else if (isDsl(bare)) { r = await draw(file, bare); how = '短語法'; shown = bare; }
  else {
    const labels = /改|換|變成/.test(text) && fs.existsSync(file) ? labelsOf(file) : [];
    const plain = plainEdit(text, labels);
    const { answer, draft, tokens } = plain ? { answer: `EDIT ${plain[0]} = ${plain[1]}`, tokens: 0 } : await understand(labels.length ? `${text}（圖上文字：${labels.join('／')}）` : text);
    const direct = /直接畫|不用問|別問|不要問|先畫/.test(text);
    if (/^PASS\b/.test(answer)) {
      if (!draft || /^(PASS|EDIT)\b/.test(draft)) return { pass: true };
      state.last[session] = file; save();
      return { pass: true, context: direct ? finish(file, text, draft) : interview(file, text, drawingOf(draft), []) };
    }
    how = plain ? '程式直接改' : tokens ? `AI，${tokens} tokens` : '快取';
    if (!/^EDIT /.test(answer) && !direct) {
      const doubts = doubtsOf(answer, text);
      // small models rarely notice what is missing, so every process with a decision gets the main model's look
      if (doubts.length || parse(drawingOf(answer)).nodes.some((n) => n.style === 'decision')) {
        state.last[session] = file; save();
        return { pass: true, context: interview(file, text, drawingOf(answer), doubts) };
      }
    }
    shown = drawingOf(answer);
    if (/^EDIT /.test(answer)) {
      const list = edits(answer);
      if (list.some(([, b]) => NOT_A_NAME.test(b))) return { pass: true }; // 改成紅色 is a restyle, not a rename
      if (!list.every(([a]) => labels.filter((l) => flat(l) === flat(a)).length === 1)) return { pass: true };
      for (const [a, b] of list) { const x = edit(file, a, b); r = r ? { ...x, backup: r.backup } : x; }
    } else r = await draw(file, shown);
  }
  state.last[session] = file;
  const ss = Object.keys(state.last);
  if (ss.length > 50) delete state.last[ss[0]];
  save();
  const note = path.join(DIR, 'notes', session);
  fs.mkdirSync(path.dirname(note), { recursive: true });
  fs.appendFileSync(note, `[obsidian-excalidraw] 使用者剛才說「${text.slice(0, 200)}」，本機程式已${r.edited ? '修改' : '畫好'}：${file}${shown ? `\n內容：\n${shown}` : ''}\n`);
  const what = r.edited ? `已修改文字（${how}）` : `已畫好 ${r.nodes} 個節點、${r.edges} 條連線（${how}）`;
  return { message: `${what} → ${path.basename(file)}${r.warnings.length ? `\n注意：${r.warnings.join('、')}` : ''}${shown && shown !== bare ? `\n\n我理解成這樣，有漏掉請直接跟我說：\n${shown}` : ''}${r.backup ? `\n還原：cp "${r.backup}" "${file}"` : ''}` };
}

// ---------------------------------------------------------------- server

let idle;
const touch = () => { clearTimeout(idle); idle = setTimeout(() => { try { fs.unlinkSync(SOCK); } catch { /* gone */ } process.exit(0); }, IDLE_MS); };
const server = net.createServer({ allowHalfOpen: true }, (s) => {
  let body = '';
  s.setEncoding('utf8');
  s.on('error', () => {});
  s.on('data', (d) => (body += d));
  s.on('end', async () => {
    touch();
    let r;
    try { r = await handle(JSON.parse(body)); } catch (e) { r = { message: '沒有畫成：' + e.message.split('\n')[0] }; }
    s.end(JSON.stringify(r));
  });
});
const listen = () => server.listen(SOCK, () => { fs.chmodSync(SOCK, 0o600); touch(); });
server.on('error', () => {
  // socket exists: another daemon won the race, or a stale file from a crash
  const c = net.connect(SOCK);
  c.on('connect', () => process.exit(0));
  c.on('error', () => { try { fs.unlinkSync(SOCK); } catch { /* gone */ } listen(); });
});
listen();
