#!/usr/bin/env node
// 「照標注改」 without the main conversation: the marked part of the drawing becomes a few short lines, a small model turns
// the notes into operations, revise.js does layout and checks, commit.js writes. ~1.5k tokens per request.
//   node quick.js ["<file.excalidraw.md>"] [--message "what the user said"]     no file → the newest drawing with marks
// A bigger model gets only the notes the first one got wrong. What both cannot do is left for the agent, with a brief.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { load, Scene, STATE_DIR } = require('./lib');
const { marks, flat } = require('./shapes');

const MODELS = (process.env.OBSIDIAN_EXCALIDRAW_MARK_MODELS || 'haiku,sonnet').split(',').map((s) => s.trim()).filter(Boolean);
const AI_MS = 25e3;
const one = (s) => String(s || '').replace(/\s*\n\s*/g, ' / ').trim();

const OPS = `{"op":"style","at","stroke","bg","textColor","dashed","strokeWidth","fontSize","opacity","like"} look. Hex colours: strong stroke, light bg. Arrows have only stroke, dashed, strokeWidth, fontSize. "like" = copy the look of that shape
{"op":"resize","at","scale"} or "sx","sy"
{"op":"text","at","text"} new text of a shape, or label of an arrow
{"op":"remove","at","to"} neighbours are joined; "to" = the only next step to keep
{"op":"insert","on"|"after"|"before","text","shape","label","id"} new step in the flow. "on" = an arrow; after/before = a shape with one arrow there, otherwise use "on". "label" goes on its outgoing arrow. shape "diamond" = decision
{"op":"add","from","text","label","to","toLabel","side","dashed","id"} new shape beside "from", e.g. a branch; "to" leads it on or back. side: right left above below
{"op":"connect","from","to","label","dashed"} new arrow
{"op":"redirect","at","from","to"} other end(s) for an arrow
{"op":"move","at","on"|"after"|"before"} elsewhere in the flow, or "by":[dx,dy] pixels
{"op":"merge","at","text"} one shape from several
{"op":"tidy","at"} lay arrows again that run badly; for a shape: all its arrows`;
const SYSTEM = `You turn notes a user left on a diagram into edit operations.
Shapes are numbers, arrows a1, a2…, frames f1. "Note n on X": X is what the user selected for that note, 「這個」/「這裡」/「中間」/"this" mean X, also when X is an arrow.
Operations ("at" = id or list; a new shape gets an "id" you choose, like "n1"):
${OPS}
Do every part of a note and nothing more, on the selected things; 「一白一橘」 = give each its own colour, even when one looks close already. Keep the user's language and wording for new text.
"retry N times" on a step = insert a diamond after it (label 是) + add a retry step from the diamond (label 否) "to" the step.
A note that does not say what to change; a step after a shape with several outgoing arrows, when the note does not say which one; two readings with clearly different pictures; notes that contradict: {"ask":"short question in the user's language"}. Choose colour, size and wording yourself, never ask about them. Not possible with these operations: {"cannot":"why"}.
Output only one JSON object, no prose: {"<note number>":[operations] or {"ask":…} or {"cannot":…}, …}`;
const WITH_MESSAGE = `\nThe user's message may add conditions (skip a note, extra detail): follow them, with [] for a skipped note. If it asks for anything besides changing this drawing: {"pass":true}`;

// ---------------------------------------------------------------- drawing → a few lines

// Only the diagrams that hold a mark. `rich` adds places and colours of everything, for the second try.
function brief(S, M, list, rich) {
  const { cluster } = require('./revise').Reviser.prototype, units = new Set(), edges = new Set(), ids = new Map(), names = new Map(), who = new Map();
  const tag = (o, n) => who.set(o, [...(who.get(o) || []), n]);
  for (const k of list) for (const h of k.hits) {
    const o = h.edge || h.u || h.e; tag(o, k.n);
    const seed = h.edge ? h.edge.from || h.edge.to : h.u, set = seed && !units.has(seed) ? cluster.call({ M, S }, seed).set : [];
    for (const x of set) (x.parts ? units : edges).add(x);
    if (h.edge) edges.add(h.edge); else if (h.u) units.add(h.u);
  }
  const hex = (e) => `${e.strokeColor}${e.backgroundColor && e.backgroundColor !== 'transparent' ? '/' + e.backgroundColor : ''}`;
  const lines = [], give = (id, real, o) => { ids.set(id, real); if (o) names.set(o, id); return id; };
  let n = 0;
  for (const u of M.units) {
    if (!units.has(u) || (!u.label && !who.has(u))) continue;
    const id = give(String(++n), u.id, u), b = M.full(u), more = rich || who.has(u) ? ` @${[b.x, b.y].map(Math.round)} ${Math.round(b.w)}x${Math.round(b.h)} ${hex(u.main)}` : '', fixed = who.has(u) && M.fixedAt(M.box(u));
    const kind = u.area ? ' (boundary)' : u.main.type === 'diamond' ? ' (decision)' : u.kind === 'text' ? ' (text)' : '';
    lines.push(`${id} ${one(u.label) || '(no text)'}${kind}${more}${fixed ? ` [${fixed}: only style and text possible]` : ''}`);
    if (who.has(u) && u.texts.length > 1) u.texts.forEach((t, i) => lines.push(`  ${give(`${id}.${i + 1}`, t.id)} text "${one(t.text)}"`));
  }
  let a = 0;
  for (const e of M.edges) {
    if (!edges.has(e) || (!who.has(e) && !(e.from && e.to))) continue;
    lines.push(`${give(`a${++a}`, e.a.id, e)} ${names.get(e.from) || '?'}>${names.get(e.to) || '?'}${e.label ? ` "${one(e.label.text)}"` : ''}${rich || who.has(e) ? ` ${hex(e.a)}${e.a.strokeStyle === 'dashed' ? ' dashed' : ''}` : ''}`);
  }
  let f = 0;
  for (const [o] of who) if (o.type === 'frame') lines.push(`${give(`f${++f}`, o.id, o)} frame "${o.name || ''}"`);
  const on = (k) => k.hits.map((h) => names.get(h.edge || h.u || h.e)).filter(Boolean).join(', ') || 'nothing';
  const notes = list.map((k) => `Note ${k.n} on ${on(k)}: ${one(k.text) || '(empty)'}${k.missing.length ? ` (selected but deleted since: ${k.missing.map((t) => one(t.label) || t.type).join(', ')})` : ''}`);
  return { text: `${lines.join('\n')}\n\n${notes.join('\n')}`, ids };
}

// ---------------------------------------------------------------- the model

function ask(model, text, system) {
  const p = spawnSync('claude', ['-p', text, '--model', model, '--effort', 'low', '--system-prompt', system, '--tools', '', '--setting-sources', '', '--strict-mcp-config', '--no-session-persistence', '--output-format', 'json'], { cwd: STATE_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: AI_MS });
  if (p.error || !p.stdout) throw new Error('no answer');
  let j = JSON.parse(p.stdout);
  if (Array.isArray(j)) j = j.filter((x) => x.type === 'result').pop();
  if (j.is_error) throw new Error('no answer');
  const u = j.usage || {}, tokens = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.output_tokens || 0);
  let answer = null;
  try { answer = JSON.parse(j.result.slice(j.result.indexOf('{'), j.result.lastIndexOf('}') + 1)); } catch { /* counts as a wrong answer */ }
  return { answer, tokens, usd: j.total_cost_usd || 0 };
}

// Short ids → real ones. Throws when the answer does not belong to this note.
const REFS = ['at', 'from', 'to', 'after', 'before', 'on', 'like'];
function translate(ops, k, ids, M) {
  if (!Array.isArray(ops)) throw new Error('not a list of operations');
  const fresh = new Set(ops.filter((o) => o && o.id != null).map((o) => String(o.id))), used = [];
  const real = (r) => {
    if (Array.isArray(r)) return r.map(real);
    const s = String(r);
    if (fresh.has(s)) return `m${k.n}_${s}`;
    if (!ids.has(s)) throw new Error(`there is no "${s}"`);
    used.push(ids.get(s)); return ids.get(s);
  };
  const out = ops.map((o) => {
    if (!o || !/^(style|resize|text|remove|insert|add|connect|redirect|move|merge|tidy)$/.test(o.op)) throw new Error(`unknown operation ${JSON.stringify(o && o.op)}`);
    const q = { ...o };
    for (const f of REFS) if (o[f] != null) q[f] = real(o[f]);
    if (o.id != null) q.id = `m${k.n}_${o.id}`;
    return q;
  });
  // the surest sign of a misread drawing: the change is somewhere else than the selection
  const mine = new Set(k.hits.flatMap((h) => [h.e.id, ...(h.u ? [h.u.id, ...h.u.texts.map((t) => t.id)] : [])]));
  const near = (id) => mine.has(id) || M.edges.some((e) => e.a.id === id && [e.from, e.to].some((u) => u && mine.has(u.id)));
  const said = (id) => { const u = M.units.find((x) => x.id === id); return u && u.label && flat(k.text).includes(flat(u.label)); };
  if (out.length && k.hits.length && !used.some(near)) throw new Error('the operations do not touch what was selected');
  for (const o of out) if (o.op === 'remove') for (const id of [o.at].flat()) if (!near(id) && !said(id)) throw new Error('removes something that was not selected');
  return out;
}

// ---------------------------------------------------------------- all together

// Can be what the user asked for, so it is written and said in the result. A thing left without arrows gets a second opinion first.
const MINOR = /crosses|lies on/, ORPHAN = /has no arrow/;

// → { file, total, done, asks: [{ n, q }], left: [{ n, why }], log, remarks, backup, tokens, usd, pass }
function quick(file, message = '') {
  const doc = load(file), S = new Scene(doc), { M, list } = marks(S);
  const res = { file, total: list.length, done: [], skipped: [], asks: [], left: list.map((k) => ({ n: k.n, why: '' })), log: [], remarks: [], backup: null, tokens: 0, usd: 0, models: [], pass: false };
  if (!list.length || new Set(list.map((k) => k.n)).size < list.length) return res; // copied marks share a number
  const { revise } = require('./revise'), { commit } = require('./commit');
  fs.mkdirSync(STATE_DIR, { recursive: true, mode: 0o700 });
  const tmp = fs.mkdtempSync(path.join(STATE_DIR, 'quick-')), cand = path.join(tmp, 'cand.excalidraw.md');
  const good = [], why = new Map(); let todo = list;
  const attempt = (plans) => revise(file, [...plans.flatMap((p) => p.ops), { op: 'done', marks: plans.map((p) => p.k.n) }], cand, doc.hash);
  try {
    for (const [i, model] of MODELS.entries()) {
      const last = i === MODELS.length - 1, { text, ids } = brief(S, M, todo, i > 0);
      const hint = todo.filter((k) => why.get(k.n)).map((k) => `\nA first try at note ${k.n} failed: ${why.get(k.n)}`).join('');
      let r; try { r = ask(model, text + (message ? `\nMessage: ${message}` : '') + hint, SYSTEM + (message ? WITH_MESSAGE : '')); } catch { todo.forEach((k) => why.set(k.n, why.get(k.n) || 'the small model did not answer')); continue; }
      res.tokens += r.tokens; res.usd += r.usd; res.models.push(model);
      if (r.answer && r.answer.pass) { res.pass = true; return res; }
      const next = [];
      for (const k of todo) {
        const a = r.answer && r.answer[k.n];
        if (a && typeof a.ask === 'string') {
          if (last) res.asks.push({ n: k.n, q: a.ask }); else { why.set(k.n, `it asked 「${one(a.ask)}」. If the note and what it is on already answer that, do it; if not, ask. Never guess`); next.push(k); }
          continue;
        }
        if (message && Array.isArray(a) && !a.length) { res.skipped.push(k.n); continue; }
        try {
          if (!a) throw new Error('no usable answer');
          if (a.cannot) throw new Error(`not possible with the operations: ${a.cannot}`);
          if (!a.length) throw new Error('no operations');
          const plan = { k, ops: translate(a, k, ids, M) }, bad = attempt([...good, plan]).fresh.filter((t) => !MINOR.test(t) && !(last && ORPHAN.test(t)) && !good.some((g) => g.fresh.includes(t)));
          if (bad.length) throw new Error(`this leads to: ${bad.slice(0, 4).join('; ')}`);
          plan.fresh = attempt([...good, plan]).fresh; good.push(plan);
        } catch (e) { why.set(k.n, e.message.split('\n')[0]); next.push(k); }
      }
      todo = next;
      if (!todo.length) break;
    }
    if (good.length) {
      const r = attempt(good), w = commit(cand);
      Object.assign(res, { done: good.map((p) => p.k.n), remarks: r.fresh, backup: w.backup, log: good.map((p) => `[${p.k.n}] ${one(p.k.text)}：${p.ops.map(say(M)).join('；')}`) });
    }
    res.left = todo.map((k) => ({ n: k.n, why: why.get(k.n) || '' }));
    return res;
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
// what was done, in words the user can check
const say = (M) => {
  const name = (id) => { const e = M.edges.find((x) => x.a.id === id), u = M.units.find((x) => x.id === id || x.texts.some((t) => t.id === id)); return e ? `「${e.from ? one(e.from.label) : '?'}→${e.to ? one(e.to.label) : '?'}」的箭頭` : u ? `「${one(u.label) || '沒有文字的元素'}」` : '新的步驟'; };
  const names = (x) => [x].flat().map(name).join('、');
  return (o) => ({
    style: () => `${names(o.at)} 改樣式`, resize: () => `${names(o.at)} 縮放 ${o.scale || `${o.sx || 1}×${o.sy || 1}`} 倍`, text: () => `${names(o.at)} 改成「${one(o.text)}」`, remove: () => `刪除${names(o.at)}`,
    insert: () => `在${names(o.on || o.after || o.before)}${o.on ? '中間' : o.after ? '後面' : '前面'}加入「${one(o.text)}」`, add: () => `在${names(o.from)}旁加上「${one(o.text)}」${o.to ? `，接到${names(o.to)}` : ''}`,
    connect: () => `連接${names(o.from)}和${names(o.to)}`, redirect: () => `${names(o.at)} 改接${o.from ? `，從${names(o.from)}` : ''}${o.to ? `，到${names(o.to)}` : ''}`, move: () => `移動${names(o.at)}`, tidy: () => `${names(o.at)} 重新整理箭頭`, merge: () => `合併${names(o.at)}${o.text ? `為「${one(o.text)}」` : ''}`,
  }[o.op]());
};
const zh = (t) => t.replace(/"/g, '').replace(/^arrow (.+) crosses arrow (.+)$/, '「$1」和「$2」的箭頭交叉').replace(/^label (.+) lies on arrow (.+)$/, '標籤「$1」壓到「$2」的箭頭').replace(/^(.+) has no arrow any more$/, '「$1」沒有箭頭連著了');
// The result for the user.
function tell(r) {
  return [
    r.done.length ? `${path.basename(r.file)}：改好 ${r.done.length} 個標注（${r.models.join(' → ')}，${r.tokens.toLocaleString('en-US')} tokens）` : `${path.basename(r.file)}：還沒有修改`,
    ...r.log, ...(r.remarks.length ? [`請看一下：${r.remarks.map(zh).join('；')}`] : []), ...(r.skipped.length ? [`照你說的先不處理：${r.skipped.join('、')}`] : []),
    ...r.asks.map((a) => `[${a.n}] 需要你確認：${a.q}`), ...(r.asks.length ? ['請在圖上改寫那張便利貼，再說一次「照標注改」。'] : []),
    ...(r.backup ? [`還原：cp "${r.backup}" "${r.file}"`] : []),
  ].join('\n');
}
// What the main model needs for the rest, so that it does not have to load the skill or read files.
function handover(r) {
  return `[obsidian-excalidraw] 使用者要照圖上的標注修改。${r.done.length || r.asks.length ? `小模型已經處理一部分，不用再做，回報時一併告訴使用者：\n${tell(r)}\n` : ''}
剩下標注 ${r.left.map((l) => `${l.n}${l.why ? `（小模型沒做成：${l.why}）` : ''}`).join('、')}：
${require('./marks').report(r.file)}

請決定操作後執行一次，不用載入 skill、不用先讀檔：
node "${path.join(__dirname, 'revise.js')}" "${r.file}" --out <scratchpad>/cand.excalidraw.md --hash <上面的 hash> --write <<'J'
[ 操作…, {"op":"done","marks":[處理完的編號]} ]
J
${OPS}
引用用上面的元素 id。檢查沒問題就會直接寫入，不用看預覽；列出 CHECK 時沒有寫入，修正後再執行。標注有歧義就問使用者。操作做不到時看 ${path.join(__dirname, '../references/revise.md')}。`;
}

module.exports = { quick, brief, translate, tell, handover, SYSTEM };
if (require.main === module) {
  try {
    const a = process.argv.slice(2), i = a.indexOf('--message'), message = i >= 0 ? a.splice(i, 2)[1] : '', file = a[0] || require('./marks').find()[0];
    const r = file ? quick(path.resolve(file), message) : null;
    if (!r || !r.total) console.log('NO MARKS');
    else console.log(r.left.length ? handover(r) : tell(r));
  } catch (e) { console.error('ERROR: ' + e.message.split('\n')[0]); process.exit(1); }
}
