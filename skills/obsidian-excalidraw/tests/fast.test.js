// node --test tests/fast.test.js    — writes only to a temp folder (OBSIDIAN_EXCALIDRAW_DIR keeps backups there too)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const test = require('node:test');
const assert = require('node:assert/strict');
const TMP = process.env.KEEP_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'excali-'));
process.env.OBSIDIAN_EXCALIDRAW_DIR = TMP;
const { parse, isDsl } = require('../scripts/dsl');
const { draw, edit } = require('../scripts/draw');
const { importFile } = require('../scripts/importers');
const L = require('../scripts/lib');
const fx = (f) => path.join(__dirname, 'fixtures', f);
const file = (n) => { const p = path.join(TMP, n + '.excalidraw.md'); fs.rmSync(p, { force: true }); return p; };
const live = (p) => L.load(p).data.elements.filter((e) => !e.isDeleted);
const pairs = (g) => g.edges.map((e) => [e.from, e.to].map((i) => g.nodes.find((n) => n.id === i).text.split('\n')[0]).join('>')).sort();

const NESTED = `LR 線上下單、到店取貨
雲端系統 {
前台 { 購物網頁:ui }
後台 { 訂單服務, 付款成功？, 通知服務 }
訂單資料庫:db
}
門市 { 取貨櫃台 }
使用者:actor > 購物網頁 > 訂單服務 > 付款成功？
付款成功？ >|是| 通知服務 >|取貨通知| 取貨櫃台
付款成功？ >|否，重新付款| 購物網頁
訂單服務 > 訂單資料庫`;
const LOOP = `LR 登入流程
輸入帳密 > 帳密正確？ >|是| 進入首頁
帳密正確？ >|否| 錯誤達三次？ >|是| 鎖定帳號
錯誤達三次？ >|否| 輸入帳密`;
const MERMAID = `flowchart TD
  A[開始] --> B{已登入?}
  B -- 是 --> C[(資料庫)]
  B -->|否| D["登入頁"]
  subgraph S1 [後端]
    C --> E(服務)
  end
  D & E --> F((完成))`;

const CASES = { nested: NESTED, loop: LOOP, mermaid: MERMAID, er: 'er LR 訂單\nusers(id PK, email)\norders(id PK, user_id FK>users.id, total int)\nprofiles(user_id PK FK>users.id UQ, bio)',
  sql: () => importFile(fx('shop.sql')), prisma: () => importFile(fx('blog.prisma')), compose: () => importFile(fx('docker-compose.yml')) };
for (const [name, src] of Object.entries(CASES)) {
  test(`draws ${name} without layout problems`, async () => {
    const p = file(name), r = await draw(p, typeof src === 'function' ? src() : src);
    assert.deepEqual(r.warnings, []);
    const els = live(p), ids = new Set(els.map((e) => e.id));
    for (const a of els.filter((e) => e.type === 'arrow')) assert.ok(ids.has(a.startBinding.elementId) && ids.has(a.endBinding.elementId));
    const md = fs.readFileSync(p, 'utf8');
    for (const t of els.filter((e) => e.type === 'text')) assert.ok(md.includes('^' + t.id), 'text index has every text');
  });
}

test('sql: keys, cardinality, ALTER TABLE, quoted names', () => {
  const g = importFile(fx('shop.sql'));
  assert.deepEqual(pairs(g), ['orders>order_items', 'products>order_items', 'users>orders', 'users>profiles']);
  const n = (t) => g.nodes.find((x) => x.text === t);
  assert.equal(n('users').fields.length, 3);
  assert.deepEqual(n('order_items').fields.map((f) => [f.name, f.pk, f.fk]), [['order_id', true, true], ['product_id', true, true], ['qty', false, false]]);
  const card = (a, b) => g.edges.find((e) => e.from === n(a).id && e.to === n(b).id).toCard;
  assert.equal(card('users', 'profiles'), 'zero_one');
  assert.equal(card('users', 'orders'), 'zero_many');
  assert.equal(card('orders', 'order_items'), 'zero_many');
});
test('prisma: relations and optional side', () => {
  const g = importFile(fx('blog.prisma'));
  assert.deepEqual(pairs(g), ['Post>TagOnPost', 'Tag>TagOnPost', 'User>Post', 'User>Profile']);
  assert.ok(!g.nodes.find((n) => n.text === 'User').fields.some((f) => f.name === 'posts'));
  assert.equal(g.edges.find((e) => e.label === 'authorId').fromCard, 'zero_one');
});
test('compose: depends_on + connection strings, networks', () => {
  const g = importFile(fx('docker-compose.yml'));
  assert.deepEqual(pairs(g), ['api>cache', 'api>db', 'api>db', 'api>queue', 'proxy>api', 'proxy>web', 'web>api', 'worker>db', 'worker>queue', '主機>proxy']);
  assert.deepEqual(g.groups.map((x) => x.label), ['網路 front', '網路 back + front', '網路 back']);
  assert.deepEqual(g.edges.filter((e) => e.dashed).map((e) => e.label), ['API_URL', 'DATABASE_URL', 'KAFKA']);
  assert.ok(g.alerts.some((a) => a.startsWith('web 會連 api')) && g.alerts.some((a) => a.startsWith('api 會連 queue')));
  assert.ok(!JSON.stringify(g).includes('u:p'), 'credentials never reach the drawing');
});
test('prose is never mistaken for syntax', () => {
  for (const s of ['使用者去商店買東西，然後結帳付款', '分數 > 60 就及格', '如果 A > B 就出貨', '幫我畫一張架構圖']) assert.equal(isDsl(s), false, s);
  for (const s of ['A > B > C', 'LR 標題\nA > B', NESTED, MERMAID, 'A --> B', '系統 { A, B }\nA > B']) assert.equal(isDsl(s), true, s);
});
test('>= inside a name is not an arrow', () => {
  assert.deepEqual(pairs(parse('LR x\n次數 >= 3？ >|是| 鎖定')), ['次數 >= 3？>鎖定']);
});
test('unnamed braces are lists, repeated arrows collapse', () => {
  const g = parse('LR x\nA > { B, C } > D\n{ B, C } >|是| E\nA > B\n群 { D }');
  assert.deepEqual(pairs(g), ['A>B', 'A>C', 'B>D', 'B>E', 'C>D', 'C>E']);
  assert.equal(g.groups.length, 1);
});
test('look is inferred from the words, explicit style wins', () => {
  const g = parse('LR x\n使用者 > 部署 > 健康正常？ >|否| 自動回滾 > 發出告警\n健康正常？ >|是| 部署完成\n查資料庫 > 訂單資料庫 > 完成:ui');
  assert.deepEqual(Object.fromEntries(g.nodes.map((n) => [n.text, n.style])), { 使用者: 'actor', 部署: 'process', '健康正常？': 'decision', 自動回滾: 'warning', 發出告警: 'warning', 部署完成: 'success', 查資料庫: 'start', 訂單資料庫: 'datastore', 完成: 'ui' });
});
test('unique columns and shared networks are visible', async () => {
  const p = file('uq');
  await draw(p, importFile(fx('shop.sql')));
  await draw(p, importFile(fx('docker-compose.yml')));
  const texts = live(p).filter((e) => e.type === 'text').map((e) => e.text);
  assert.ok(texts.some((t) => t.includes('UQ email')));
  assert.ok(texts.includes('網路 back + front'));
  assert.ok(texts.some((t) => t.includes('FK user_id : bigint → users.id')) && texts.some((t) => t.includes("= 'a, b (c)'")));
  assert.ok(texts.includes('user_id\n1 : 0..1'));
});
test('a step reached only through failure branches is a failure', () => {
  const look = (src) => Object.fromEntries(parse(src).nodes.map((n) => [n.text, n.style]));
  const a = look('AUTO x\n測試成功？ >|失敗| 通知開發者\n測試成功？ >|成功| 相容？ >|不相容| 通知開發者\n相容？ >|相容| 快取空值 > 等快取過期 > 限流後查資料庫 > B');
  assert.deepEqual([a['通知開發者'], a['快取空值'], a['等快取過期'], a['限流後查資料庫']], ['warning', 'cacheop', 'cacheop', 'dbop']);
});
const names = (g) => g.nodes.map((n) => n.text).filter(Boolean);
const heads = (g) => g.edges.map((e) => { const t = (i) => g.nodes.find((n) => n.id === i).text; return `${t(e.from)} ${e.startHead || '-'} ${e.dashed ? '..' : '--'} ${e.endHead || '-'} ${t(e.to)}`; });

test('class diagram: every UML relation, either way round', () => {
  const g = parse('classDiagram\ntitle T\nclass A {\n<<interface>>\n+x: int\n+f(a: int)$ int\n}\nA <|-- B\nC --|> A\nA <|.. D\nE ..|> A\nA "1" *-- "1..*" F : has\nG o-- A\nH --o A\nA --> I\nJ <-- A\nA ..> K\nclass L~T~');
  assert.deepEqual(heads(g), ['A triangle_outline -- - B', 'A triangle_outline -- - C', 'A triangle_outline .. - D', 'A triangle_outline .. - E', 'A diamond -- - F', 'G diamond_outline -- - A', 'A diamond_outline -- - H', 'A - -- arrow I', 'A - -- arrow J', 'A - .. arrow K']);
  const a = g.nodes[0];
  assert.deepEqual([g.title, a.stereo, a.attrs, a.ops, g.edges[4].cardFrom, g.edges[4].cardTo, g.edges[4].label], ['T', 'interface', ['+x: int'], ['+f(a: int) int {static}'], '1', '1..*', 'has']);
  assert.ok(names(g).includes('L<T>') && g.notes.length === 6);
});
test('states: rejection is red, refund is ordinary progress', () => {
  const g = parse('stateDiagram-v2\n[*] --> 退款中\n退款中 --> 已退款\n退款中 --> 已駁回');
  assert.deepEqual(g.nodes.filter((n) => n.text).map((n) => n.style), ['state', 'state', 'warning']);
});
test('object and profile diagrams', () => {
  const o = parse('objectDiagram\nobject a : User {\nid = 1\n}\na --> b');
  assert.deepEqual([o.nodes[0].text, o.nodes[0].attrs], ['a : User', ['id = 1']]);
  assert.deepEqual(heads(parse('profileDiagram\nclass M {\n<<metaclass>>\n}\nM <|-- S')), ['M triangle -- - S']);
});
test('state machine: start, end, composite, choice, self loop, entry action, concurrency', async () => {
  const src = 'stateDiagram-v2\n[*] --> A : go\nA --> A : retry [n < 3]\nA : entry / hold\nstate B {\n[*] --> X\nX --> [*]\n--\n[*] --> Y\n}\nA --> B\nstate c <<choice>>\nB --> c\nc --> 已取消 : [no]\n已取消 --> [*]\nnote right of A : hi';
  const g = parse(src), p = file('state');
  assert.deepEqual([g.nodes.filter((n) => n.style === 'initial').length, g.nodes.filter((n) => n.style === 'final').length, g.groups.length], [3, 2, 3]);
  assert.equal(g.nodes.find((n) => n.text === '已取消').style, 'warning');
  assert.deepEqual(g.nodes.find((n) => n.text === 'A').ops, ['entry / hold']);
  const r = await draw(p, src);
  assert.deepEqual([r.checks.overlap, r.checks.through, r.checks.detached], [0, 0, 0]);
  assert.ok(live(p).some((e) => e.text === 'retry [n < 3]' && !e.containerId), 'loop label sits beside the loop');
});
test('sequence: activation, fragments, async, errors; lifelines never run through text', async () => {
  const src = 'sequenceDiagram\ntitle S\nactor U as 使用者\nparticipant A\nU->>A: hi\nA->>B: q\nB-->>A: r\nA->>A: check\nalt ok\nA-)C: mail\nA-->>U: 200\nelse bad\nA-->>U: 401 nope\nend\nNote over A,B: n\nA-xC: lost';
  const { layoutGraph, check } = require('../scripts/draw'), g = await layoutGraph(parse(src)), p = file('seq');
  assert.deepEqual(check(g), { overlap: 0, label: 0 });
  const a = g.nodes[1];
  assert.equal(a.bars.length, 1);
  assert.equal(a.bars[0][1], g.edges.find((e) => e.text.startsWith('401')).y, 'bar lasts until the reply of the last branch');
  for (const n of g.nodes) for (const [y0, y1] of n.life) for (const t of g.out.texts) assert.ok(!(t.x < n.cx && t.x + t.w > n.cx && t.y < y1 && t.y + t.h > y0));
  assert.deepEqual(g.edges.map((e) => [e.reply, e.async, e.bad]).filter((x) => x[1] || x[2]), [[false, true, false], [true, false, true], [false, false, true]]);
  const r = await draw(p, src);
  assert.deepEqual([r.nodes, r.edges, r.warnings], [4, 8, []]);
});
test('TypeScript folder → class diagram', () => {
  const g = importFile(fx('shop')), n = (t) => g.nodes.find((x) => x.text.startsWith(t)), h = heads(g);
  assert.deepEqual(names(g).sort(), ['BaseEntity', 'BaseService<T>', 'Coupon', 'CreateOrderDto', 'MailService', 'OnModuleInit', 'Order', 'OrderItem', 'OrderRepository', 'OrderService', 'OrderStatus']);
  assert.deepEqual(n('OrderService').attrs, ['-cache: Map<string, Order>', '-repo: OrderRepository', '-mailer: MailService']);
  assert.deepEqual(n('MailService').ops, ['+send(to: string): Promise<void>']);
  assert.deepEqual(g.nodes.find((x) => x.text === 'OrderItem').attrs, ['+price: number', '+qty: number']);
  assert.ok(g.nodes.find((x) => x.text === 'Order').ops[0].endsWith('{static}'));
  for (const x of ['BaseService<T> triangle_outline -- - OrderService', 'OnModuleInit triangle_outline .. - OrderService', 'OrderService - -- arrow OrderRepository', 'OrderRepository - .. arrow Order']) assert.ok(h.includes(x), x);
});
test('diagram type is read from the request', () => {
  const { kindOf, TYPES } = require('../scripts/prompts');
  assert.deepEqual(['畫循序圖', '畫一張類別圖', '畫物件圖', '訂單的狀態機', '幫我畫登入流程', '畫 ER 圖', '畫泳道圖', '請求與回應圖'].map(kindOf), ['sequence', 'class', 'object', 'state', 'flow', 'er', 'later', 'sequence']);
  // each type's own example must parse with the parser it teaches
  for (const [k, t] of Object.entries(TYPES)) {
    const body = t.system.split('\n\n')[1].split('\n').slice(1).filter((l) => !l.startsWith('ASK ')).join('\n');
    assert.ok(t.start.test(body) && parse(body).nodes.length > 1, k);
  }
});
test('commas inside a name do not split it', () => {
  const names = (src) => parse(src).nodes.map((n) => n.text);
  assert.deepEqual(names('LR x\nA > 顯示「連線失敗，請重試」，不登出'), ['A', '顯示「連線失敗，請重試」，不登出']);
  assert.deepEqual(names('LR x\nA > 重試（3 次, 5 秒）, B'), ['A', '重試（3 次, 5 秒）', 'B']);
});
test('AUTO direction, dashed links, notes, wrapped labels stay editable', async () => {
  assert.equal(parse('AUTO x\nA？ >|是| B\nA？ >|否| C').dir, 'TB');
  assert.equal(parse('AUTO x\nA > B').dir, 'LR');
  assert.deepEqual(((x) => [x.title, x.groups.length, x.nodes.length])(parse('AUTO 部署 {\nA > B\n}')), ['部署', 0, 2]);
  const g = parse('LR x\nweb ~>|API_URL| api\nweb > api\n# 說明\n#! 風險');
  assert.deepEqual(g.edges.map((e) => [e.label, e.dashed]), [['API_URL', true], [undefined, false]]);
  assert.deepEqual([g.notes, g.alerts], [['說明'], ['風險']]);
  const p = file('wrap'), long = '用 refresh token 換新的 access token';
  await draw(p, `AUTO x\n${long} > B`);
  assert.ok(live(p).some((e) => e.type === 'text' && e.text.includes('\n')));
  edit(p, long, '換發');
  assert.ok(live(p).some((e) => e.text === '換發'));
});
test('syntax errors are reported, nothing is written', async () => {
  const p = file('bad');
  await assert.rejects(draw(p, 'LR x\nA { B > C'));
  await assert.rejects(draw(p, 'LR x\nA > > B'));
  assert.equal(fs.existsSync(p), false);
});
test('keeps existing content, edits text, backs up', async () => {
  const p = file('keep');
  await draw(p, 'A > B');
  const before = live(p).map((e) => e.id);
  const r = await draw(p, 'LR 第二張\nC > D');
  assert.ok(fs.existsSync(r.backup));
  const after = live(p);
  assert.ok(before.every((id) => after.some((e) => e.id === id)));
  const [f1, f2] = after.filter((e) => e.type === 'frame');
  assert.ok(f2.y > f1.y + f1.height);
  edit(p, 'A', '比較長的新名稱');
  assert.ok(live(p).some((e) => e.text === '比較長的新名稱'));
});
test('old spec workflow: curved arrows touch diamonds', () => {
  const p = path.join(TMP, 'old.excalidraw.md'), spec = path.join(TMP, 'spec.json');
  fs.writeFileSync(spec, JSON.stringify({ create: true, add: [{ diagram: 'flow', direction: 'LR', nodes: [{ id: 'q', text: '通過？', style: 'decision' }, { id: 'a', text: 'A' }, { id: 'b', text: 'B' }], edges: [{ from: 'q', to: 'a' }, { from: 'q', to: 'b' }] }] }));
  require('child_process').execFileSync(process.execPath, [path.join(__dirname, '../scripts/apply.js'), path.join(TMP, 'none.excalidraw.md'), spec, '--out', p]);
  const els = live(p), d = els.find((e) => e.type === 'diamond');
  for (const a of els.filter((e) => e.type === 'arrow')) {
    const k = Math.abs((a.x - d.x - d.width / 2) / (d.width / 2)) + Math.abs((a.y - d.y - d.height / 2) / (d.height / 2));
    assert.ok(Math.abs(k - 1) < 0.02, `starts on the outline (${k})`);
  }
});

test('hook: import a file, then rename a label in plain speech, no AI involved', async () => {
  const { spawn, spawnSync } = require('child_process');
  const script = (f) => path.join(__dirname, '../scripts', f);
  const { SOCK } = require('../scripts/socket');
  const daemon = spawn('node', [script('daemon.js')], { env: { ...process.env, PATH: path.dirname(process.execPath) }, stdio: 'ignore' }); // no claude on PATH
  try {
    for (let i = 0; i < 100 && !fs.existsSync(SOCK); i++) await new Promise((r) => setTimeout(r, 50));
    const say = (prompt) => JSON.parse(spawnSync('node', [script('hook.js')], { input: JSON.stringify({ prompt, cwd: path.join(__dirname, 'fixtures'), session_id: 't' }), encoding: 'utf8' }).stdout || '{}');
    const p = file('hook');
    assert.match(say(`把 shop.sql 畫成圖，畫在 ${p}`).reason, /已畫好/);
    assert.match(say('剛才那張圖，users 改成會員').reason, /已修改文字（程式直接改）/);
    assert.ok(live(p).some((e) => e.text === '會員'));
    const spaced = path.join(TMP, 'my vault (a@b.c)'); fs.mkdirSync(spaced, { recursive: true });
    for (const q of [`把 shop/entities 畫成類別圖，畫在 ${spaced}/圖 1.excalidraw.md`, `${spaced}/圖 1.excalidraw.md 把 shop/entities 畫成類別圖`, `把 shop/entities 畫成類別圖，畫在 "${spaced}/圖 1.excalidraw.md"`]) assert.match(say(q).reason || '', /已畫好 5 個類別.*圖 1\.excalidraw\.md/, q);
  } finally { daemon.kill(); }
});
