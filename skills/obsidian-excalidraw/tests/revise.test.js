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
test('hook: 「照標注改」 goes to the main model with instructions, drawing requests do not', () => {
  const say = (prompt) => spawnSync(process.execPath, [path.join(__dirname, '../scripts/hook.js')], { input: JSON.stringify({ prompt, session_id: 'x', cwd: TMP }), encoding: 'utf8' }).stdout;
  for (const q of ['照標注改', '照我標的改', '圖上標的地方幫我修', '按照標註修改 /v/a b.excalidraw.md', '幫我處理標注', '我在圖上圈起來的地方改一下']) assert.match(say(q), /marks\.js/, q);
  for (const q of ['幫我改標題', '這個函式的註解要改', '依照文件標準修改程式', '目標改成一百萬']) assert.doesNotMatch(say(q), /marks\.js/, q);
});
test('installer: puts the script where the plugin looks', () => {
  const v = path.join(TMP, 'vault'), pl = path.join(v, '.obsidian/plugins/obsidian-excalidraw-plugin'); fs.mkdirSync(pl, { recursive: true }); fs.writeFileSync(path.join(pl, 'data.json'), '{"scriptFolderPath":"My/Scripts"}');
  const run = () => execFileSync(process.execPath, [path.join(__dirname, '../scripts/install-marker.js'), v], { encoding: 'utf8' });
  assert.match(run(), /^installed/); assert.match(run(), /^already there/); assert.ok(fs.existsSync(path.join(v, 'My/Scripts/標注修改.md')));
});
