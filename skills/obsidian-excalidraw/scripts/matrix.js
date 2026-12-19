// Tables whose cells mean something: authorization matrix, decision table, test coverage map, user journey.
// One row per line, cells separated by |. Colours, totals and gaps are worked out here, not by the model.
'use strict';
const { lines } = require('./dsl');
const { measure, wrap } = require('./lib');
const ST = require('./styles.json');

const FS = 16;
const YES = /^(✓|✔|✅|v|y|yes|o|○|有|可|允許|是|true)$/i, NO = /^(✗|✘|×|x|❌|n|no|無|沒有|不可|拒絕|否|false|-|—)?$/i;
const GREEN = { stroke: '#2f9e44', bg: '#d3f9d8' }, REDC = { stroke: '#e03131', bg: '#ffe3e3' }, AMBER = { stroke: '#e67700', bg: '#fff3bf' };
const cellsOf = (l) => l.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim().replace(/<br\s*\/?>|\\n/g, '\n'));

function parseMatrix(src, head) {
  const g = { kind: head, title: '', nodes: [], edges: [], groups: [], notes: [], alerts: [], unit: ['列', '欄'] }, rows = [];
  let part = '';
  for (const l of lines(src)) {
    let m;
    if ((m = l.match(new RegExp(`^${head}\\s*(.*)$`))) || (m = l.match(/^title\s+(.+)$/))) { g.title = m[1] || g.title; continue; }
    if ((m = l.match(/^#(!)?\s*(.+)$/))) { (m[1] ? g.alerts : g.notes).push(m[2]); continue; }
    if (/^\|?[\s:|-]+\|[\s:|-]*$/.test(l) && /-{2,}/.test(l)) continue; // markdown rule
    if (head === 'decisionTable' && /^(條件|動作)[:：]?$/.test(l)) { part = l.slice(0, 2); continue; }
    if (!l.includes('|')) throw new Error(`看不懂這一行：${l}`);
    rows.push(Object.assign(cellsOf(l), { part }));
  }
  if (rows.length < 2) throw new Error('表格至少要有兩列');
  const n = Math.max(...rows.map((r) => r.length));
  for (const r of rows) while (r.length < n) r.push('');
  ({ accessMatrix: access, coverageMap: coverage, decisionTable: decision, journeyMap: journey })[head](g, rows, n);
  g.size = [g.rows.length, n];
  return g;
}
const H = (t) => ({ t, ...ST.header }), side = (t) => ({ t, stroke: '#adb5bd', bg: '#f8f9fa', align: 'left' });
const list = (a) => (a.length > 5 ? `${a.slice(0, 5).join('、')}…等 ${a.length} 項` : a.join('、'));

function access(g, [head, ...body], n) {
  g.rows = [head.map(H), ...body.map((r) => r.map((c, i) => (!i ? side(c) : YES.test(c) ? { t: '✓', ...GREEN } : NO.test(c) ? { t: '✗', ...REDC } : { t: c, ...AMBER })))];
  g.notes.push('綠 ✓：允許', '紅 ✗：拒絕', ...(g.rows.some((r) => r.some((c) => c.bg === AMBER.bg)) ? ['黃：符合格子裡的條件才允許'] : []));
  const none = body.filter((r) => r.slice(1).every((c) => NO.test(c))).map((r) => r[0]);
  if (none.length) g.alerts.push(`沒有任何角色可以做：${list(none)}`);
  for (let i = 1; i < n; i++) if (body.some((r) => r[i] === '')) g.alerts.push(`${head[i]} 有沒寫明的格子，先當成拒絕：${list(body.filter((r) => r[i] === '').map((r) => r[0]))}`);
}

function coverage(g, [head, ...body]) {
  const level = (c) => (YES.test(c) ? 2 : NO.test(c) ? 0 : 1);
  g.rows = [head.map(H), ...body.map((r) => r.map((c, i) => (!i ? side(c) : [{ t: '✗ 沒有', ...REDC }, { t: /^(部分|△|~)$/.test(c) ? '△ 部分' : `△ ${c}`, ...AMBER }, { t: '✓ 有', ...GREEN }][level(c)])))];
  g.notes.push('綠：有測試', '黃：只測了一部分', '紅：沒有測試');
  body.forEach((r) => { const miss = head.slice(1).filter((_, i) => !level(r[i + 1])); if (miss.length) g.alerts.push(miss.length === head.length - 1 ? `「${r[0]}」完全沒有測試` : `「${r[0]}」缺少：${miss.join('、')}`); });
}

const PAIR = { 是: '否', 否: '是', Y: 'N', N: 'Y', '✓': '✗', '✗': '✓', 有: '無', 無: '有' };
function decision(g, rows, n) {
  if (rows[0].part && /^(條件|動作|規則|)$/.test(rows[0][0]) && rows[0].slice(1).every((c) => /規則|^R?\d+$/.test(c))) rows.shift(); // own rule header
  const cond = rows.filter((r) => r.part !== '動作'), act = rows.filter((r) => r.part === '動作'), rules = Array.from({ length: n - 1 }, (_, i) => i + 1);
  if (!cond.length || !act.length) throw new Error('決策表要有「條件」和「動作」兩區');
  const any = (c) => c === '' || /^[-—*]$/.test(c) || c === '都可以' || c === '不限';
  const yn = (c) => (any(c) ? { t: '—', stroke: '#adb5bd', bg: '#ffffff' } : /^(是|Y|✓|有)$/i.test(c) ? { t: c, ...GREEN } : /^(否|N|✗|無)$/i.test(c) ? { t: c, ...REDC } : { t: c, stroke: '#1971c2', bg: '#e7f5ff' });
  const bar = (t) => [{ t, ...ST.total, align: 'left' }, ...rules.map(() => ({ t: '', ...ST.total }))];
  g.rows = [[H(''), ...rules.map((i) => H(`規則 ${i}`))], bar('條件'), ...cond.map((r) => r.map((c, i) => (i ? yn(c) : side(c)))), bar('動作'),
    ...act.map((r) => r.map((c, i) => (!i ? side(c) : any(c) || NO.test(c) ? { t: '', stroke: '#adb5bd', bg: '#ffffff' } : YES.test(c) ? { t: '✓', ...GREEN } : { t: c, ...AMBER })))];
  g.notes.push('由上往下看一欄：條件都符合時，執行打勾的動作', '—：這個條件不影響結果');
  // every combination of the values that appear must hit exactly one rule
  const vals = cond.map((r) => { const v = new Set(r.slice(1).filter((c) => !any(c))); for (const x of [...v]) if (PAIR[x]) v.add(PAIR[x]); return [...v]; });
  if (vals.some((v) => !v.length) || vals.reduce((a, v) => a * v.length, 1) > 512) return;
  const combos = vals.reduce((a, v) => a.flatMap((p) => v.map((x) => [...p, x])), [[]]), miss = [], clash = new Set();
  for (const c of combos) {
    const hit = rules.filter((i) => cond.every((r, k) => any(r[i]) || r[i] === c[k]));
    if (!hit.length) miss.push(c.map((x, k) => `${cond[k][0]}＝${x}`).join('，'));
    for (const j of hit.slice(1)) if (act.some((r) => r[j] !== r[hit[0]])) clash.add(`規則 ${hit[0]} 和規則 ${j} 會同時成立，但動作不同`);
  }
  if (miss.length) g.alerts.push(`有 ${miss.length} 種組合沒有規則處理：${miss.slice(0, 4).map((m) => '\n　' + m).join('')}${miss.length > 4 ? '\n　…' : ''}`);
  g.alerts.push(...clash);
}

const MOOD = [[/非常開心|很開心|滿意|驚喜|興奮/, 5], [/開心|期待|順利|安心|放心/, 4], [/不耐|焦慮|擔心|困惑|疑惑|煩|緊張|猶豫/, 2], [/生氣|憤怒|挫折|崩潰|失望|想放棄/, 1]];
const FACE = ['', '😡', '😟', '😐', '🙂', '😄'], LINE = [, '#e03131', '#e8590c', '#868e96', '#2f9e44', '#2f9e44'];
function journey(g, [head, ...body]) {
  const tint = { 行動: '#e7f5ff', 接觸點: '#e3fafc', 想法: '#f3f0ff', 痛點: '#ffe3e3', 機會: '#d3f9d8' };
  g.rows = [head.map((t) => ({ t, ...ST.header })), ...body.map((r) => {
    const name = r[0], mood = /情緒|心情|感受/.test(name);
    const cells = r.map((c, i) => (i ? { t: c, stroke: '#adb5bd', bg: (Object.entries(tint).find(([k]) => name.includes(k)) || [0, '#ffffff'])[1], align: 'left' } : { ...side(c), align: 'center' }));
    if (mood) cells.mood = r.slice(1).map((c) => { const m = c.match(/[1-5]/), word = MOOD.find(([re]) => re.test(c)); return { v: m ? +m[0] : word ? word[1] : 3, t: c.replace(/^[1-5]\s*(分|\/\s*5)?[\s:：，,]*/, '') }; });
    return cells;
  })];
  const mood = g.rows.find((r) => r.mood);
  if (mood) {
    const low = Math.min(...mood.mood.map((m) => m.v));
    if (low < 3) g.alerts.push(`情緒最低的階段：${list(head.slice(1).filter((_, i) => mood.mood[i] && mood.mood[i].v === low))}`);
  }
  g.em = [6, 10];
}

// ---------------------------------------------------------------- drawing (also used for the threat list)

function layoutTable(rows, em = []) {
  const limit = (i) => em[Math.min(i, em.length - 1)] || (i ? 9 : 14);
  for (const r of rows) r.forEach((c, i) => { if (typeof c === 'string') r[i] = c = { t: c, ...(rows[0] === r ? ST.header : { ...ST.cell, align: 'left' }) }; else if (c.style) r[i] = c = { ...ST[c.style], t: c.t, align: 'left', dashed: false }; c.t = wrap(c.t, limit(i)); c.z = c.t ? measure(c.t, FS) : { w: 0, h: 0 }; });
  const w = rows[0].map((_, i) => Math.max(i ? 90 : 70, ...rows.map((r) => r[i].z.w + 30)));
  if (rows.some((r) => r.mood)) w.forEach((x, i) => { if (i) w[i] = Math.max(x, 130); });
  const h = rows.map((r) => (r.mood ? 150 : Math.max(...r.map((c) => c.z.h)) + 20));
  return { w, h, W: w.reduce((a, x) => a + x, 0), H: h.reduce((a, x) => a + x, 0) };
}
function drawTable(S, rows, em, ox, oy, frameId) {
  const { w, h, W, H: HH } = layoutTable(rows, em);
  let y = oy;
  rows.forEach((r, j) => {
    let x = ox;
    r.forEach((c, i) => {
      const blank = r.mood && i;
      S.box(blank ? null : c.t || null, x, y, w[i], h[j], { stroke: '#adb5bd', ...c, bg: blank ? '#ffffff' : c.bg, dashed: false, square: true, strokeWidth: 1, fontSize: FS, frameId });
      x += w[i];
    });
    if (r.mood) {
      x = ox + w[0];
      const P = r.mood.slice(0, w.length - 1).map((m, i) => { const p = [x + w[i + 1] / 2, y + 24 + (5 - m.v) * 18]; x += w[i + 1]; return p; });
      S.line([[ox + w[0], y + 24 + 36], [ox + W, y + 24 + 36]], { color: '#dee2e6', dashed: true, frameId });
      if (P.length > 1) S.line(P, { color: '#1971c2', frameId });
      P.forEach(([px, py], i) => {
        const m = r.mood[i], f = S.text(FACE[m.v], px, py, { fontSize: 24, align: 'center', frameId }); f.x -= f.width / 2; f.y -= f.height / 2;
        if (m.t) { const t = S.text(wrap(m.t, 8), px, y + 116, { fontSize: 14, align: 'center', color: LINE[m.v], frameId }); t.x -= t.width / 2; if (t.height > 20) t.y -= 6; }
      });
    }
    y += h[j];
  });
  return { W, H: HH };
}

module.exports = { parseMatrix, drawTable };
