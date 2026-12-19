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
const { kindOf, named, ownTitle, NAMES, TYPES } = require('./prompts');

const IDLE_MS = 30 * 60e3, AI_MS = 25e3;
fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
const STATE = path.join(DIR, 'fast-state.json');
let state = { last: {}, cache: {} }; // last: session id → drawing
try { state = { ...state, ...JSON.parse(fs.readFileSync(STATE, 'utf8')) }; } catch { /* first run */ }
const save = () => fs.writeFileSync(STATE, JSON.stringify(state), { mode: 0o600 });

// ---------------------------------------------------------------- plain language → short syntax (one small model call)

const MODEL = process.env.OBSIDIAN_EXCALIDRAW_MODEL || 'sonnet';

// "ASK" with a bullet list under it → one "ASK …" per line
const oneLineAsks = (a) => a.replace(/^ASK[:：]?[ \t]*((?:\n+[ \t]*[-•*\d][^\n]*)+)/gm, (_, l) => l.trim().split(/\n+/).map((x) => 'ASK ' + x.replace(/^\s*(?:[-•*]|\d+[.、)])\s*/, '')).join('\n')).replace(/^ASK[:：]?\s*$/gm, '').trim();
// Remarks after the drawing are not part of it: questions become ASK lines, the rest goes.
function noProse(a) {
  const parts = oneLineAsks(a).split(/\n\s*\n/);
  // it sometimes corrects itself and writes the drawing again: the last one counts
  const again = a.match(/^(?:\w+(?:Diagram|Matrix|Table|Map|Pyramid|Frame|Board)(?:-v2)?|AUTO)\b/), at = again ? a.lastIndexOf('\n' + again[0]) : -1;
  if (at > 0) return noProse(a.slice(at + 1));
  if (/^mindMap/.test(a)) return parts.filter((p, i) => !i || /\n/.test(p.trim()) || /^(ASK|#)/.test(p) || !/[。，？?；]/.test(p)).join('\n'); // an outline may have blank lines and commas
  return [parts[0], ...parts.slice(1).flatMap((p) => (/[>{}|=]|^(ASK|EDIT|#)/m.test(p) || !/[。，？?；]/.test(p) ? [p] : /[？?]\s*$/.test(p) ? ['ASK ' + p.trim().replace(/\n/g, ' ')] : []))].join('\n');
}

function model(text, system) {
  return new Promise((resolve, reject) => {
    const p = spawn('claude', ['-p', '訊息：' + text, '--model', MODEL, '--effort', 'low', '--system-prompt', system, '--tools', '', '--setting-sources', '', '--strict-mcp-config', '--no-session-persistence', '--output-format', 'json'], { cwd: DIR, stdio: ['ignore', 'pipe', 'ignore'], timeout: AI_MS });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.on('error', reject);
    p.on('close', () => {
      try {
        let j = JSON.parse(out);
        if (Array.isArray(j)) j = j.filter((x) => x.type === 'result').pop();
        if (j.is_error) throw new Error(j.result);
        const u = j.usage;
        resolve({ answer: noProse(j.result.replace(/```\w*\n?/g, '').trim()), tokens: u.input_tokens + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0) + u.output_tokens });
      } catch (e) { reject(e); }
    });
  });
}

// Structural sanity of model output: garbage and dropped branches show up as orphans or one-way decisions.
const edits = (a) => a.split('\n').map((l) => l.match(/^EDIT (.+?) = (.+)$/)).filter(Boolean).map((m) => [m[1].trim(), m[2].trim()]);
const asks = (n) => n.style === 'decision' || !!n.ask; // a question: diamond, or a BPMN gateway that is one
function verify(answer, text, type) {
  if (/^PASS\b/.test(answer)) return;
  if (/^EDIT /.test(answer)) { if (!edits(answer).length) throw new Error('empty edit'); return; }
  if (!type.start.test(answer)) throw new Error('not a drawing');
  const g = parse(drawingOf(answer)), linked = new Set(g.edges.flatMap((e) => [e.from, e.to]));
  if (/^(flow|state|activity|overview|communication|dfd|threat|swimlane|bpmn)$/.test(g.kind)) { if (!g.edges.length || g.nodes.some((n) => !linked.has(n.id) && !g.groups.some((x) => linked.has(x.id) && x.id === n.group))) throw new Error('orphan'); }
  if (g.rows ? g.rows.length < 2 : !g.nodes.length) throw new Error('empty');
  for (const n of g.nodes.filter(asks)) {
    const out = g.edges.filter((e) => e.from === n.id);
    // only a "yes" branch is fine (the description did not say what happens otherwise); only a "no" means one was lost
    if (!out.length || out.some((e) => !e.label) || (out.length === 1 && /^\[?(否|不|沒|未|失敗|錯)/.test(out[0].label))) throw new Error('lost branch');
  }
  // pieces that do not touch, without groups that say they are separate: usually one thing under two names
  if (g.kind === 'flow' && !g.groups.length) {
    const seen = new Set([g.nodes[0].id]);
    for (let grew = true; grew;) { grew = false; for (const e of g.edges) if (seen.has(e.from) !== seen.has(e.to)) { seen.add(e.from); seen.add(e.to); grew = true; } }
    if (seen.size < g.nodes.length) throw new Error('lost link');
  }
  // every English term of the request has to show up: the cheapest reliable sign of a dropped detail
  const lost = terms(text).filter((w) => !drawingOf(answer).toLowerCase().includes(w));
  if (lost.length) throw new Error('lost ' + lost.join(', '));
}
const terms = (t) => [...new Set((t.replace(/（圖上文字：[\s\S]*$/, '').match(/[A-Za-z][\w-]+/g) || []).map((w) => w.toLowerCase()))];

// Things the drawing needs but nobody said. Rules first, the model's own ASK lines after.
function doubtsOf(answer, text) {
  const said = answer.split('\n').filter((l) => /^ASK /.test(l)).map((l) => l.slice(4).trim());
  const g = parse(drawingOf(answer)), out = [];
  if (g.kind === 'sequence') return [...g.edges.filter((e, i) => !e.reply && !e.async && e.from !== e.to && !g.edges.slice(i + 1).some((r) => r.reply && r.from === e.to)).map((e) => `「${e.to.text.replace(/\n/g, '')}」收到「${e.text.replace(/\n/g, ' ')}」之後沒有回應`), ...said];
  if (g.kind === 'state') return [...g.nodes.filter((n) => n.text && n.style !== 'note' && !g.edges.some((e) => e.from === n.id)).map((n) => `「${n.text}」之後沒有下一步，它是終點嗎？`), ...said];
  if (!/^(flow|activity|overview|swimlane|bpmn)$/.test(g.kind)) return said;
  for (const n of g.nodes) {
    const next = g.edges.filter((e) => e.from === n.id && !(g.nodes.find((x) => x.id === e.to) || {}).size);
    if (asks(n) && next.length === 1) out.push(`「${n.text}」只說了「${next[0].label}」，其他情況呢？`);
    if (!next.length && /^(重新|重試|重打|重送|再)/.test(n.text)) out.push(`「${n.text}」之後接到哪裡？`);
  }
  const loops = backEdges(g).size > 0;
  if (loops && !/[一二兩三四五六七八九十\d]+\s*次|上限|直到/.test(text)) out.push('流程裡有重來的迴圈，但沒說最多幾次');
  return [...out, ...said];
}
const drawingOf = (answer) => answer.split('\n').filter((l) => !/^ASK /.test(l)).join('\n');

const command = (file) => `node "${path.join(__dirname, 'draw.js')}" "${file}" <<'D'\n（完整的短語法）\nD`;
// The main model interviews the user, then draws. It gets everything it needs here, so it need not load the skill.
const interview = (type, file, text, draft, doubts) => `[obsidian-excalidraw] 使用者要把下面的描述畫到 ${file}。還沒畫，要先由你確認疑慮。
描述：${text}
草稿：
${draft}
${doubts.length ? `已發現的疑點：\n${doubts.map((d) => '- ' + d).join('\n')}\n` : ''}
請這樣做：
1. 用這個領域內行人的角度檢查，找出會改變這張圖的缺口：${type.look || '失敗或逾時怎麼辦、重試上限、同時發生時的衝突、誰負責、流程在哪裡結束'}。疑點只是線索，不重要的就略過。真的沒有缺口就跳到第 3 步，不要硬問。
2. 用 AskUserQuestion 一次問完，最多 4 題，最重要的先問。每題講清楚會出什麼事，給 2–4 個具體選項，建議的放第一個，並說明選了圖會多什麼或變什麼。描述已經回答的、不影響圖的不要問。沒有這個工具就用文字問，然後停下來等回答。
3. 回答帶出新的疑慮就再問一輪。都清楚後把答案補進草稿，保留草稿裡原有的步驟，使用者選擇不處理的風險寫成「#! 」提醒，然後執行一次：
${command(file)}
4. 畫錯要重畫時，先執行輸出裡 restore: 後面的指令再畫，不然會留下兩張圖。
5. 用一兩句話回報畫了什麼。不用先讀檔、不用載入 skill、不用預覽。
${type.syntax}`;
const finish = (type, file, text, draft) => `[obsidian-excalidraw] 使用者要把「${text}」直接畫到 ${file}，不用提問。草稿還不完整：\n${draft}\n請補完後執行一次，再用一句話回報。不用先讀檔、載入 skill 或預覽：\n${command(file)}\n${type.syntax}`;

// The user never said what kind of picture: let them choose. Shown as the main model's question, with fitting types only.
const MENU = { flow: '步驟、判斷、系統架構', swimlane: '誰做哪一步、怎麼交接', sequence: '系統之間呼叫的先後', state: '一個東西的狀態變化', class: '程式的類別', er: '資料表和關聯', usecase: '誰能用什麼功能', activity: '流程裡有同時進行的工作', bpmn: '跨公司或正式的商業流程', dfd: '資料從哪裡來、到哪裡去', c4: '系統、容器、外部系統', deployment: '程式跑在哪些機器', component: '元件和介面', threat: '攻擊和對策', access: '角色能做什麼', decision: '條件組合和結果', journey: '使用者各階段的感受', mindmap: '一個主題往外展開', timing: '狀態隨時間變化（有秒數）', pyramid: '各層測試的數量', coverage: '哪些功能有測試', wireframe: '畫面版面', storyboard: '一格一格的情節' };
const choose = (file, text, draft) => `[obsidian-excalidraw] 使用者要把下面的描述畫到 ${file}，但沒說要哪一種圖。還沒畫，先問。
描述：${text}
可以畫：${Object.entries(MENU).map(([k, d]) => `${k} ${NAMES[k]}（${d}）`).join('、')}

請這樣做：
1. 用 AskUserQuestion 問要畫哪一種，挑最適合這段描述的 2–4 種，建議的放第一個，每個選項說明畫出來會看到什麼。描述裡若有會改變圖的缺口（失敗、逾時、重試、誰負責），同一次一起問，總共最多 4 題。沒有這個工具就用文字問，然後停下來等回答。
2. 選好後執行 node "${path.join(__dirname, 'prompts.js')}" <英文代號> 看那一種的寫法${draft ? '；選流程圖（flow）就不用看，直接改下面的草稿' : ''}。
3. 保留使用者的用詞和每個步驟，執行一次：
${command(file)}
4. 畫錯要重畫時，先執行輸出裡 restore: 後面的指令再畫。用一兩句話回報。不用先讀檔、不用載入 skill、不用預覽。
${draft ? `\n流程圖草稿：\n${draft}\n${TYPES.flow.syntax}` : ''}`;

async function understand(text, type) {
  let fallback = null, draft = '';
  const key = crypto.createHash('sha256').update(MODEL + type.system + text).digest('hex');
  if (state.cache[key]) return { answer: state.cache[key], tokens: 0 };
  let tokens = 0, hint = '';
  for (let i = 0; i < 2; i++) {
    const r = await model(text + hint, type.system);
    r.answer = ownTitle(r.answer, text, Object.keys(TYPES).find((k) => TYPES[k] === type));
    draft = r.answer;
    tokens += r.tokens;
    try { verify(r.answer, text, type); } catch (e) { if (e.message === 'lost link') hint = '（上次畫成互不相連的幾段：同一個東西只能有一個名稱，要連在一起）'; else if (e.message.startsWith('lost ') && e.message !== 'lost branch') hint = `（圖上一定要出現這些字：${e.message.slice(5)}）`; if (/^lost (?!branch)/.test(e.message)) fallback = fallback || r.answer; if (i === 0 || !fallback) continue; r.answer = fallback; }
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
  // Paths may contain spaces, so a path could start at any slash (「把 src/order 畫在 /vault/a.excalidraw.md」):
  // take the first start whose folder exists.
  const starts = [...msg.matchAll(/(?<![\w.~/-])(?:~|\.{1,2})?\/|(?<![\w./~-])[\w.-]+\//g)].map((x) => msg.slice(x.index).match(/^([^\n"]*?\.excalidraw\.md)/)).filter(Boolean);
  const m = msg.match(/"([^"\n]+\.excalidraw\.md)"/) || starts.find((x) => fs.existsSync(path.dirname(resolve(x[1], cwd)))) || starts.pop() || msg.match(/([\w.-]+\.excalidraw\.md)/);
  if (!m) return { file: state.last[session], text: msg };
  return { file: resolve(m[1], cwd), text: msg.replace(m[0], ' ').replace(/\s+/g, ' ').trim() };
}
function findSource(text, cwd) {
  for (const m of text.matchAll(/"([^"\n]+\.(?:sql|prisma|ya?ml|tsx?))"|([\w./~@-]+\.(?:sql|prisma|ya?ml|tsx?)\b|(?:~|\.{1,2})?\/?(?:[\w.@-]+\/)+[\w.@-]*)/gi)) {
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
  // code → class diagram is mechanical; its flow or architecture has to be read and understood first
  if (src && /\.tsx?$|^[^.]*$/.test(path.basename(src.file)) && (!/^(class|flow)$/.test(kindOf(src.rest)) || /流程|邏輯|架構|步驟|怎麼跑/.test(src.rest))) return { pass: true };
  if (src && /畫|圖/.test(src.rest) && !ASKING.test(src.rest)) {
    r = await draw(file, importFile(src.file)); how = `匯入 ${path.basename(src.file)}`;
  } else if (isDsl(bare)) { r = await draw(file, bare); how = '短語法'; shown = bare; }
  else {
    const labels = /改|換|變成/.test(text) && fs.existsSync(file) ? labelsOf(file) : [];
    const plain = plainEdit(text, labels), kind = kindOf(text), type = TYPES[kind];
    if (!plain && kind === 'later') return { pass: true };
    const { answer, draft, tokens } = plain ? { answer: `EDIT ${plain[0]} = ${plain[1]}`, tokens: 0 } : await understand(labels.length ? `${text}（圖上文字：${labels.join('／')}）` : text, type);
    const direct = /直接畫|不用問|別問|不要問|先畫/.test(text);
    const open = !direct && !plain && !named(text); // no type named
    if (/^PASS\b/.test(answer)) {
      if (!draft || /^(PASS|EDIT)\b/.test(draft)) return { pass: true };
      state.last[session] = file; save();
      return { pass: true, context: direct ? finish(type, file, text, draft) : open ? choose(file, text, drawingOf(draft)) : interview(type, file, text, drawingOf(draft), []) };
    }
    how = plain ? '程式直接改' : tokens ? `AI，${tokens} tokens` : '快取';
    if (!/^EDIT /.test(answer) && open) { state.last[session] = file; save(); return { pass: true, context: choose(file, text, drawingOf(answer)) }; }
    if (!/^EDIT /.test(answer) && !direct) {
      const doubts = doubtsOf(answer, text);
      // small models rarely notice what is missing, so every process with a decision gets the main model's look
      if (type.ask || doubts.length || parse(drawingOf(answer)).nodes.some(asks)) {
        state.last[session] = file; save();
        return { pass: true, context: interview(type, file, text, drawingOf(answer), doubts) };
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
  const what = r.edited ? `已修改文字（${how}）` : `已畫好 ${r.nodes} ${(r.unit || ['個節點', '條連線'])[0]}、${r.edges} ${(r.unit || ['', '條連線'])[1]}（${how}）`;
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
module.exports = { noProse };
const listen = () => server.listen(SOCK, () => { fs.chmodSync(SOCK, 0o600); touch(); });
server.on('error', () => {
  // socket exists: another daemon won the race, or a stale file from a crash
  const c = net.connect(SOCK);
  c.on('connect', () => process.exit(0));
  c.on('error', () => { try { fs.unlinkSync(SOCK); } catch { /* gone */ } listen(); });
});
if (require.main === module) listen();
