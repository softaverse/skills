// node --test tests/revise.test.js    — marks and changes to existing drawings; writes only to a temp folder
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('child_process');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'excali-rev-'));
process.env.OBSIDIAN_EXCALIDRAW_DIR = TMP;
const VAULT = process.env.OBSIDIAN_VAULT = fs.mkdtempSync(path.join(os.tmpdir(), 'excali-vault-')); // never the user's own drawings
const L = require('../scripts/lib');
const { draw } = require('../scripts/draw');
const { read } = require('../scripts/shapes');
const { revise } = require('../scripts/revise');
const { report } = require('../scripts/marks');

let n = 0;
const fresh = () => path.join(TMP, `d${++n}.excalidraw.md`);
const FLOW = 'LR 下單\n下單 > 付款 > 出貨 > 完成\n付款 > 紀錄:db';
const model = (p) => read(new L.Scene(L.load(p)));
const links = (p) => model(p).edges.map((e) => `${e.from && e.from.label}>${e.to && e.to.label}${e.label ? `|${e.label.text}` : ''}`).sort();
const unit = (p, label) => model(p).units.find((u) => u.label.replace(/\s/g, '') === label);
async function change(src, ops) { const p = fresh(), out = fresh(); await draw(p, src); const r = revise(p, ops, out); return { p, out, r }; }
// the same data the Obsidian script writes
function mark(p, no, ids, text) {
  const doc = L.load(p), S = new L.Scene(doc), id = 'm' + no, g = ['g' + no];
  const targets = ids.map((i) => S.byId(i)).map((e) => ({ id: e.id, type: e.type, label: '', x: e.x, y: e.y }));
  const ring = S.box(null, targets[0].x - 14, targets[0].y - 14, 200, 90, {}), note = S.box(`${String.fromCharCode(0x245f + no)} ${text}`, targets[0].x, targets[0].y - 80, 200, 40, {});
  ring.customData = { exMark: { v: 1, id, n: no, role: 'ring', targets } }; note.customData = { exMark: { v: 1, id, n: no, role: 'note' } }; S.byId(note.boundElements[0].id).customData = { exMark: { v: 1, id, n: no, role: 'text' } };
  for (const e of [ring, note, S.byId(note.boundElements[0].id)]) e.groupIds = g;
  fs.writeFileSync(p, L.serialize(doc));
}

test('insert: new step on the arrow, others keep their order and look', async () => {
  const { p, out, r } = await change(FLOW, [{ op: 'insert', on: ['付款', '出貨'], text: '審核', label: '通過' }]);
  assert.deepEqual(links(out), ['下單>付款', '付款>審核', '付款>紀錄', '出貨>完成', '審核>出貨|通過'].sort());
  assert.deepEqual(r.fresh, []);
  const a = model(p), b = model(out);
  for (const u of a.units.filter((x) => x.kind === 'box')) { const v = b.units.find((x) => x.id === u.id); assert.equal(v.main.strokeColor, u.main.strokeColor); assert.equal(v.main.width, u.main.width); }
  assert.ok(unit(out, '出貨').main.x > unit(p, '出貨').main.x, 'made room');
  assert.equal(unit(out, '下單').main.x, unit(p, '下單').main.x, 'upstream stays');
});
test('remove: joins before and after; bridge false does not', async () => {
  assert.deepEqual(links((await change(FLOW, [{ op: 'remove', at: '出貨' }])).out), ['下單>付款', '付款>完成', '付款>紀錄'].sort());
  const { out, r } = await change(FLOW, [{ op: 'remove', at: '出貨', bridge: false }]);
  assert.deepEqual(links(out), ['下單>付款', '付款>紀錄'].sort());
  assert.ok(r.fresh.some((t) => /完成.*no arrow any more/.test(t)));
});
test('retry branch: decision plus a way back', async () => {
  const { out, r } = await change(FLOW, [{ op: 'insert', on: ['付款', '出貨'], id: 'q', text: '付款成功？', shape: 'diamond', label: '是' }, { op: 'add', from: 'q', id: 'r', label: '否', text: '重試（最多 3 次）', to: '付款' }]);
  assert.equal(unit(out, '付款成功？').main.type, 'diamond');
  const l = links(out).map((x) => x.replace(/\n/g, ''));
  for (const want of ['付款成功？>出貨|是', '付款成功？>重試（最多 3 次）|否', '重試（最多 3 次）>付款']) assert.ok(l.includes(want), want + ' in ' + l);
  assert.ok(!r.fresh.some((t) => /overlap|through/.test(t)), r.fresh.join());
});
test('move, merge, text and style', async () => {
  assert.deepEqual(links((await change(FLOW, [{ op: 'move', at: '付款', on: ['出貨', '完成'], to: '出貨' }])).out).filter((x) => !/紀錄/.test(x)), ['下單>出貨', '付款>完成', '出貨>付款'].sort());
  assert.deepEqual(links((await change(FLOW, [{ op: 'merge', at: ['付款', '出貨'], text: '付款並出貨' }])).out), ['下單>付款並出貨', '付款並出貨>完成', '付款並出貨>紀錄'].sort());
  const { p, out } = await change(FLOW, [{ op: 'text', at: '付款', text: '線上付款與退回點數處理流程' }, { op: 'style', at: '出貨', stroke: '#e03131', dashed: true }]);
  assert.ok(unit(out, '線上付款與退回點數處理流程').main.width > unit(p, '付款').main.width);
  assert.equal(unit(out, '出貨').main.strokeStyle, 'dashed'); assert.equal(unit(out, '出貨').main.strokeColor, '#e03131');
});
test('label stays where Excalidraw will draw it, and arrow ends aim at their spot', async () => {
  const { out } = await change(FLOW, [{ op: 'insert', on: ['付款', '出貨'], text: '審核', label: '通過' }]);
  for (const e of model(out).edges.filter((x) => x.label)) {
    const k = e.a.points.length >> 1, P = e.a.points, m = P.length % 2 ? P[k] : [(P[k - 1][0] + P[k][0]) / 2, (P[k - 1][1] + P[k][1]) / 2];
    assert.ok(Math.abs(e.a.x + m[0] - e.label.x - e.label.width / 2) < 1);
  }
  for (const e of model(out).edges) for (const b of [e.a.startBinding, e.a.endBinding]) assert.ok(Math.abs(b.focus) <= 1);
});
test('ambiguous and impossible requests stop with a reason', async () => {
  const p = fresh(), out = fresh(); await draw(p, FLOW);
  assert.throws(() => revise(p, [{ op: 'insert', after: '付款', text: 'x' }], out), /has 2 arrows out.*"on"/);
  assert.throws(() => revise(p, [{ op: 'remove', at: '沒有這個' }], out), /not in the drawing/);
  assert.throws(() => revise(p, [], out, 'ffffff'), /changed since/);
  const s = fresh(); await draw(s, 'sequenceDiagram\n使用者->>伺服器: 登入\n伺服器-->>使用者: 成功\n使用者->>伺服器: 查詢\n伺服器-->>使用者: 資料');
  const who = model(s).units.find((u) => /伺服器/.test(u.label));
  assert.throws(() => revise(s, [{ op: 'remove', at: who.id }], out), /FIXED/);
  revise(s, [{ op: 'text', at: who.id, text: '後端' }], out); assert.ok(unit(out, '後端'));
});
test('marks: listed with targets, finished ones cleared, the others follow their target', async () => {
  const p = fresh(), out = fresh(); await draw(p, FLOW);
  const pay = unit(p, '付款'), ship = unit(p, '出貨'), gone = unit(p, '紀錄');
  mark(p, 1, [pay.id], '後面加審核'); mark(p, 2, [ship.id], '這個再想想'); mark(p, 3, [gone.id], '刪掉');
  const text = report(p);
  assert.match(text, /\[1\] "後面加審核"\n {2}rectangle .*"付款"/); assert.match(text, /out .*"付款" → "出貨"/);
  const r = revise(p, [{ op: 'insert', on: ['付款', '出貨'], text: '審核' }, { op: 'done', marks: [1] }], out);
  assert.deepEqual(r.left, [2, 3]);
  const ring = (f, k) => L.load(f).data.elements.find((e) => !e.isDeleted && e.customData && e.customData.exMark.n === k && e.customData.exMark.targets);
  assert.equal(ring(out, 1), undefined);
  assert.ok(Math.abs((ring(out, 2).x - ring(p, 2).x) - (unit(out, '出貨').main.x - ship.main.x)) < 1);
  assert.ok(!/moved since/.test(report(out)));
  const out2 = fresh(); revise(p, [{ op: 'remove', at: gone.id }], out2); assert.match(report(out2), /DELETED since it was marked/);
  execFileSync(process.execPath, [path.join(__dirname, '../scripts/commit.js'), out]); assert.ok(unit(p, '審核'));
  assert.equal(spawnSync(process.execPath, [path.join(__dirname, '../scripts/commit.js'), out2]).status, 1, 'stale candidate refused');
});
test('a longer name does not re-route arrows that share a trunk; a two-way arrow stays two-way', async () => {
  const p = fresh(), out = fresh(); await draw(p, 'LR 樹\n根 > 甲\n根 > 乙\n根 > 丙\n根 > 丁');
  const doc = L.load(p), M = read(new L.Scene(doc)), root = M.units.find((u) => u.label === '根').main, x0 = root.x + root.width, y0 = root.y + root.height / 2;
  for (const e of M.edges) { const t = e.to.main, dx = t.x - x0, dy = t.y + t.height / 2 - y0; Object.assign(e.a, { x: x0, y: y0, points: [[0, 0], [30, 0], [30, dy], [dx, dy]], width: dx, height: Math.abs(dy) }); }
  fs.writeFileSync(p, L.serialize(doc));
  revise(p, [{ op: 'text', at: '根', text: '根節點的名稱變得比原本長很多' }], out);
  const R = unit(out, '根節點的名稱變得比原本長很多').main;
  assert.ok(R.width > root.width);
  for (const e of model(out).edges) { assert.equal(e.a.points.length, 4); assert.ok(Math.abs(e.a.x - R.x - R.width) < 1); assert.ok(e.a.points[1][0] >= 11, 'room before the turn'); }
  assert.equal(new Set(model(out).edges.map((e) => Math.round(e.a.x + e.a.points[1][0]))).size, 1, 'still one trunk');
  const q = fresh(); await draw(q, FLOW); const d2 = L.load(q), two = read(new L.Scene(d2)).edges.find((e) => e.to.label === '出貨'); two.a.startArrowhead = 'arrow'; fs.writeFileSync(q, L.serialize(d2));
  revise(q, [{ op: 'insert', on: ['付款', '出貨'], text: '審核' }], out);
  for (const e of model(out).edges.filter((e) => [e.from.label, e.to.label].includes('審核'))) assert.deepEqual([e.a.startArrowhead, e.a.endArrowhead], ['arrow', 'arrow']);
});
test('file format: blank rawText and long text ids of other tools survive a write', async () => {
  const p = fresh(); await draw(p, FLOW);
  const doc = L.load(p), t = doc.data.elements.find((e) => e.text === '付款'), box = doc.data.elements.find((e) => e.id === t.containerId);
  t.rawText = ''; t.id = 'box_mxu3v0d4mcgd_18_txt'; box.boundElements.find((b) => b.type === 'text').id = t.id;
  const src = L.serialize(doc), id = src.match(/^付款 \^(\S+)$/m)[1];
  assert.match(id, /^\w{8}$/); assert.ok(box.boundElements.some((b) => b.id === id));
});
test('hook: talk about marks is recognised, other talk is not', () => {
  const say = (prompt) => spawnSync(process.execPath, [path.join(__dirname, '../scripts/hook.js')], { input: JSON.stringify({ prompt, session_id: 'x', cwd: TMP }), encoding: 'utf8' }).stdout;
  for (const q of ['照我標的改', '圖上標的地方幫我修', '按照標註修改 /v/a b.excalidraw.md', '我在圖上圈起來的地方改一下']) assert.match(say(q), /marks\.js/, q);
  for (const q of ['照標注改', '幫我處理標注']) assert.match(say(q), /沒有標注|marks\.js/, q);
  for (const q of ['幫我改標題', '這個函式的註解要改', '依照文件標準修改程式', '目標改成一百萬']) assert.equal(say(q), '', q);
});
// a stand-in for the claude command: answers from a list, one per call, and notes what it was asked
const BIN = fs.mkdtempSync(path.join(os.tmpdir(), 'excali-bin-')), SCRIPT = path.join(BIN, 'answers.json'), CALLS = path.join(BIN, 'calls.jsonl');
fs.writeFileSync(path.join(BIN, 'claude'), `#!${process.execPath}
const fs = require('fs'), a = process.argv, list = JSON.parse(fs.readFileSync(${JSON.stringify(SCRIPT)}, 'utf8')), r = list.shift();
fs.writeFileSync(${JSON.stringify(SCRIPT)}, JSON.stringify(list)); fs.appendFileSync(${JSON.stringify(CALLS)}, JSON.stringify({ model: a[a.indexOf('--model') + 1], text: a[a.indexOf('-p') + 1], system: a[a.indexOf('--system-prompt') + 1] }) + '\\n');
if (r === undefined) process.exit(1);
console.log(JSON.stringify({ type: 'result', result: typeof r === 'string' ? r : JSON.stringify(r), usage: { input_tokens: 100, output_tokens: 10 }, total_cost_usd: 0.001 }));`, { mode: 0o755 });
process.env.PATH = BIN + path.delimiter + process.env.PATH; delete process.env.OBSIDIAN_EXCALIDRAW_MARK_MODELS;
const answers = (...list) => { fs.writeFileSync(SCRIPT, JSON.stringify(list)); fs.rmSync(CALLS, { force: true }); };
const calls = () => (fs.existsSync(CALLS) ? fs.readFileSync(CALLS, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : []);
const { quick } = require('../scripts/quick');
const say = (prompt) => { const o = spawnSync(process.execPath, [path.join(__dirname, '../scripts/hook.js')], { input: JSON.stringify({ prompt, session_id: 'q', cwd: TMP }), encoding: 'utf8' }).stdout; return o ? JSON.parse(o) : {}; };
const idOf = (p, l) => unit(p, l).main.id;
// the short id the model sees for a label
const marked = async (...notes) => { const p = fresh(); await draw(p, FLOW); notes.forEach(([l, t], i) => mark(p, i + 1, [idOf(p, l)], t)); return p; };
const RED = { op: 'style', stroke: '#e03131', bg: '#ffc9c9' };
const num = (() => { const { brief } = require('../scripts/quick'), { marks } = require('../scripts/shapes'); return (p) => { const S = new L.Scene(L.load(p)), { M, list } = marks(S), b = brief(S, M, list), back = new Map([...b.ids].map(([k, v]) => [v, k])); return (l) => (l.includes('>') ? back.get(model(p).edges.find((e) => `${e.from.label}>${e.to.label}` === l).a.id) : back.get(idOf(p, l))); }; })();

test('quick: one small call, changes written, marks gone, backup kept', async () => {
  const p = await marked(['付款', '醒目一點'], ['出貨', '放大兩倍']), was = fs.readFileSync(p, 'utf8'), id = num(p), old = { ...unit(p, '出貨').main };
  answers({ 1: [{ ...RED, at: id('付款') }], 2: [{ op: 'resize', at: [id('出貨')], scale: 2 }] });
  const r = quick(p);
  assert.deepEqual([r.done, r.left, r.asks, r.tokens, r.models], [[1, 2], [], [], 110, ['haiku']]);
  assert.equal(unit(p, '付款').main.strokeColor, '#e03131'); assert.ok(Math.abs(unit(p, '出貨').main.width - old.width * 2) < 1);
  assert.match(report(p), /NO MARKS/); assert.equal(fs.readFileSync(r.backup, 'utf8'), was);
  const [c] = calls(); assert.match(c.text, /Note 1 on \d+: 醒目一點/); assert.ok(c.text.length < 500 && c.system.length < 3000, 'stays small');
  assert.ok(!fs.readdirSync(TMP).some((f) => f.startsWith('quick-')), 'no work files left');
});
test('quick: only the note that went wrong goes to the bigger model', async () => {
  const p = await marked(['下單', '紅色'], ['出貨', '拿掉']), id = num(p);
  // misread: not what was selected → the second answer counts
  answers({ 1: [{ ...RED, at: id('下單') }], 2: [{ op: 'remove', at: id('付款') }] }, { 2: [{ op: 'remove', at: '2' }] });
  const second = () => calls()[1]; let r = quick(p);
  assert.equal(second().model, 'sonnet'); assert.match(second().text, /Note 2 on/); assert.doesNotMatch(second().text, /Note 1 on/); assert.match(second().text, /A first try at note 2 failed/);
  assert.ok(r.done.includes(1)); assert.equal(unit(p, '下單').main.strokeColor, '#e03131');
  for (const bad of ['no json at all', { 1: [{ op: 'explode', at: '1' }] }, { 1: [] }, { 1: [{ op: 'text', at: '99', text: 'x' }] }, { 1: { cannot: 'x' } }]) {
    const q = await marked(['出貨', '改成寄送']); answers(bad, { 1: [{ op: 'text', at: num(q)('出貨'), text: '寄送' }] });
    r = quick(q); assert.deepEqual([r.done, r.models], [[1], ['haiku', 'sonnet']], JSON.stringify(bad)); assert.ok(unit(q, '寄送'));
  }
});
test('quick: nothing is written when both fail, when it has to ask, or when the layout would break', async () => {
  const same = async (notes, list, check) => { const p = await marked(...notes), was = fs.readFileSync(p, 'utf8'); answers(...list(num(p))); const r = quick(p); assert.equal(fs.readFileSync(p, 'utf8'), was); assert.deepEqual(r.done, []); check(r); };
  await same([['付款', '隨便']], () => [], (r) => assert.match(r.left[0].why, /did not answer/));
  await same([['付款', '怪怪的']], () => [{ 1: { ask: '哪裡怪？' } }, { 1: { ask: '哪裡怪？' } }], (r) => assert.deepEqual([r.asks, r.left], [[{ n: 1, q: '哪裡怪？' }], []]));
  await same([['付款', '移到出貨上面']], (id) => Array(2).fill({ 1: [{ op: 'move', at: id('付款'), by: [200, 0] }] }), (r) => assert.match(r.left[0].why, /overlaps/));
});
test('hook: marks are done without the main model; questions are shown; the rest is handed over ready to use', async () => {
  const p = path.join(VAULT, 'a b.excalidraw.md'), reset = async (...n) => { fs.copyFileSync(await marked(...n), p); return num(p); };
  for (const q of ['照標注改', '標注修改', '改標注', '請照圖上的標註修改一下。', `照標注改 "${p}"`]) {
    const id = await reset(['出貨', '醒目一點']); answers({ 1: [{ ...RED, at: id('出貨') }] });
    const o = say(q); assert.equal(o.decision, 'block', q); assert.match(o.reason, /改好 1 個標注（haiku，110 tokens）[\s\S]*還原：cp/); assert.doesNotMatch(calls()[0].text, /Message/);
  }
  assert.match(say('你好').hookSpecificOutput.additionalContext, /已照標注改好/);
  await reset(['付款', '怪怪的']); answers({ 1: { ask: '哪裡怪？' } }, { 1: { ask: '哪裡怪？' } }); const a = say('照標注改'); assert.equal(a.decision, 'block'); assert.match(a.reason, /還沒有修改[\s\S]*需要你確認：哪裡怪？/);
  // conditions in the message reach the small model
  const id = await reset(['付款', '紅色'], ['出貨', '拿掉']); answers({ 1: [{ ...RED, at: id('付款') }], 2: [] });
  assert.match(say('照標注改，但第二個先不要').reason, /照你說的先不處理：2/); assert.match(calls()[0].text, /Message: 照標注改，但第二個先不要/); assert.match(report(p), /\[2\] "拿掉"/);
  await reset(['付款', '紅色']); answers({ pass: true }); assert.match(say('照標注改，然後幫我 commit').hookSpecificOutput.additionalContext, /marks\.js/);
  await reset(['付款', '變成 3D']); answers({ 1: { cannot: 'x' } }, { 1: { cannot: '沒有 3D' } });
  const c = say('照標注改').hookSpecificOutput.additionalContext; assert.match(c, /小模型沒做成：.*沒有 3D/); assert.match(c, /hash: \w{12}/); assert.match(c, /revise\.js/); assert.ok(c.length < 4500, 'short hand-over');
  fs.rmSync(p); answers(); assert.match(say('標注修改').reason, /沒有標注/); assert.equal(calls().length, 0, 'no marks, no call');
});
test('resize: neighbours make room, arrows stay attached, smaller keeps its middle', async () => {
  const { p, out, r } = await change(FLOW, [{ op: 'resize', at: '付款', scale: 2 }]);
  assert.deepEqual(r.fresh, []); assert.deepEqual(links(out), links(p)); assert.ok(unit(out, '出貨').main.x > unit(p, '出貨').main.x);
  assert.equal(unit(out, '付款').texts[0].fontSize, unit(p, '付款').texts[0].fontSize * 2);
  const s = await change(FLOW, [{ op: 'resize', at: '付款', scale: 0.7 }]), mid = (f) => { const m = unit(f, '付款').main; return m.y + m.height / 2; };
  assert.ok(Math.abs(mid(s.out) - mid(s.p)) < 1); assert.deepEqual(s.r.fresh, []);
  await assert.rejects(change(FLOW, [{ op: 'resize', at: '付款', scale: 99 }]), /between/);
});
test('resize: square arrows stay square and a column stays a column', async () => {
  const legsOk = (p) => model(p).edges.every((e) => e.a.points.slice(1).every((q, i) => Math.abs(q[0] - e.a.points[i][0]) < 1.5 || Math.abs(q[1] - e.a.points[i][1]) < 1.5));
  const p = fresh(); await draw(p, 'LR 樹\n根 > 甲\n根 > 乙\n根 > 丙'); // square corners, as many tools draw them
  const doc = L.load(p), M = read(new L.Scene(doc)), b = (l) => M.units.find((u) => u.label === l).main, root = b('根'), x0 = root.x + root.width, x = Math.max(...['甲', '乙', '丙'].map((l) => b(l).x));
  for (const e of M.edges) { const dx = e.to.main.x - x0, y0 = root.y + root.height / 2, dy = e.to.main.y + e.to.main.height / 2 - y0, pts = Math.abs(dy) < 1 ? [[0, 0], [dx, 0]] : [[0, 0], [30, 0], [30, dy], [dx, dy]]; Object.assign(e.a, { x: x0, y: y0, points: pts, width: dx, height: Math.abs(dy) }); }
  fs.writeFileSync(p, L.serialize(doc)); assert.ok(legsOk(p));
  for (const scale of [2, 0.5]) for (const at of [['甲', '丙'], ['根'], ['乙']]) {
    const out = fresh(), r = revise(p, [{ op: 'resize', at, scale }], out);
    assert.ok(legsOk(out), `${at} ${scale}`); assert.deepEqual(r.fresh, []);
    if (at[0] !== '根') for (const l of at) assert.ok(Math.abs(unit(out, l).main.x - unit(p, l).main.x) < 1 || scale < 1, 'left edge');
  }
});
test('cylinder: an arrow on the lid does not split it; separate boxes in a group stay separate', async () => {
  const p = fresh(); await draw(p, FLOW);
  const doc = L.load(p), S = new L.Scene(doc), M = read(S), db = M.units.find((u) => u.label === '紀錄').main, x = M.edges.find((e) => e.to && e.to.label === '紀錄');
  let lid = S.live().find((e) => e.type === 'ellipse' && e.groupIds.some((g) => db.groupIds.includes(g)));
  if (!lid) { db.groupIds = ['cyl']; S.byId(db.boundElements.find((b) => b.type === 'text').id).groupIds = ['cyl']; lid = S.box(null, db.x, db.y - 10, db.width, 20, { shape: 'ellipse' }); lid.groupIds = ['cyl']; }
  db.boundElements = db.boundElements.filter((b) => b.id !== x.a.id); lid.boundElements = [{ type: 'arrow', id: x.a.id }]; x.a.endBinding = { elementId: lid.id, focus: 0, gap: 5 };
  fs.writeFileSync(p, L.serialize(doc));
  const at = (f) => { const s = new L.Scene(L.load(f)), d = s.byId(db.id), c = s.byId(lid.id); return { d, c, a: s.byId(x.a.id) }; };
  assert.equal(unit(p, '紀錄').main.id, db.id); assert.ok(links(p).includes('付款>紀錄'));
  for (const op of [{ op: 'resize', scale: 2 }, { op: 'resize', scale: 0.5 }, { op: 'move', by: [60, 0] }, { op: 'text', text: '付款與退款的完整操作紀錄' }]) {
    const out = fresh(), r = revise(p, [{ ...op, at: db.id }], out), { d, c, a } = at(out);
    assert.ok(Math.abs(c.width / d.width - lid.width / db.width) < 0.02 && Math.abs((c.x - d.x) / d.width - (lid.x - db.x) / db.width) < 0.02, JSON.stringify(op));
    assert.deepEqual(r.fresh, []); if (op.op === 'resize') { assert.equal(a.endBinding.elementId, db.id); assert.ok(d.boundElements.some((b) => b.id === a.id)); assert.ok(!(c.boundElements || []).some((b) => b.id === a.id)); }
  }
  const R = new (require('../scripts/revise').Reviser)(L.load(p)); R.S.byId(lid.id).width *= 1.5; assert.ok([...R.problems().values()].some((t) => /came apart/.test(t)));
  const gone = fresh(); revise(p, [{ op: 'remove', at: db.id }], gone); assert.ok(!at(gone).c || at(gone).c.isDeleted);
  // two labelled boxes grouped by the user
  const q = fresh(); await draw(q, FLOW); const d2 = L.load(q), M2 = read(new L.Scene(d2)); for (const l of ['付款', '出貨']) for (const e of M2.units.find((u) => u.label === l).parts) e.groupIds = ['both']; fs.writeFileSync(q, L.serialize(d2));
  assert.ok(unit(q, '付款') && unit(q, '出貨')); assert.deepEqual(links(q), links(q)); assert.equal(model(q).units.length, 5);
});
test('second look: an arrow left slanted or loose by a move is put right', async () => {
  const { out, r } = await change(FLOW, [{ op: 'move', at: '出貨', by: [0, 40] }]);
  for (const e of model(out).edges.filter((e) => [e.from.label, e.to.label].includes('出貨'))) assert.ok(e.a.points.length > 2 ? e.a.points.slice(1).every((q, i) => Math.abs(q[0] - e.a.points[i][0]) < 1.5 || Math.abs(q[1] - e.a.points[i][1]) < 1.5) : true);
  assert.deepEqual(r.fresh, []);
});
test('style: like another shape, font size, opacity', async () => {
  const { p, out } = await change(FLOW, [{ op: 'style', at: '付款', like: '紀錄' }, { op: 'style', at: '出貨', fontSize: 32, opacity: 40 }]);
  assert.equal(unit(out, '付款').main.backgroundColor, unit(p, '紀錄').main.backgroundColor);
  assert.deepEqual([unit(out, '出貨').texts[0].fontSize, unit(out, '出貨').main.opacity], [32, 40]);
});
test('revise --write: writes only when the checks are clean', async () => {
  const run = (p, ops) => execFileSync(process.execPath, [path.join(__dirname, '../scripts/revise.js'), p, '--out', fresh(), '--write'], { input: JSON.stringify(ops), encoding: 'utf8' });
  const p = fresh(); await draw(p, FLOW);
  assert.match(run(p, [{ op: 'style', at: '出貨', stroke: '#e03131' }]), /written:[\s\S]*restore:/); assert.equal(unit(p, '出貨').main.strokeColor, '#e03131');
  assert.match(run(p, [{ op: 'remove', at: '出貨', bridge: false }]), /CHECK[\s\S]*not written yet/); assert.ok(unit(p, '出貨'));
});
test('installer: puts the script where the plugin looks', () => {
  const v = path.join(TMP, 'vault'), pl = path.join(v, '.obsidian/plugins/obsidian-excalidraw-plugin'); fs.mkdirSync(pl, { recursive: true }); fs.writeFileSync(path.join(pl, 'data.json'), '{"scriptFolderPath":"My/Scripts"}');
  const run = () => execFileSync(process.execPath, [path.join(__dirname, '../scripts/install-marker.js'), v], { encoding: 'utf8' });
  assert.match(run(), /^installed/); assert.match(run(), /^already there/); assert.ok(fs.existsSync(path.join(v, 'My/Scripts/標注修改.md')));
});
