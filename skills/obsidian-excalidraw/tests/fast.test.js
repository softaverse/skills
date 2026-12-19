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
    const g = parse(body); assert.ok(t.start.test(body) && (g.rows || g.nodes).length > 1, k);
  }
});
test('the title of an example never ends up on the drawing', () => {
  const { ownTitle, NAMES, TYPES } = require('../scripts/prompts');
  assert.deepEqual(Object.keys(NAMES).sort(), Object.keys(TYPES).sort());
  assert.equal(ownTitle('deploymentDiagram 記帳服務\nA > B', '手機連主機', 'deployment'), 'deploymentDiagram 部署圖\nA > B');
  assert.equal(ownTitle('deploymentDiagram 記帳服務\nA > B', '畫記帳系統的部署圖', 'deployment'), 'deploymentDiagram 記帳服務\nA > B');
  assert.equal(ownTitle('sequenceDiagram\ntitle 退貨\nA->>B: x', '登入', 'sequence'), 'sequenceDiagram\ntitle 循序圖\nA->>B: x');
  assert.equal(ownTitle('AUTO 登入\nA > B', '登入', 'flow'), 'AUTO 登入\nA > B');
});
test('every phase 2 type is recognised in plain speech', () => {
  const { kindOf } = require('../scripts/prompts');
  const want = { usecase: '畫訂票系統的使用案例圖', activity: '畫活動圖', overview: '畫互動概觀圖', component: '畫元件圖', deployment: '畫部署圖', package: '畫套件圖', composite: '畫複合結構圖', communication: '畫通訊圖', c4: '畫 C4 容器圖', threat: '畫威脅模型，標出信任邊界', trust: '畫信任邊界圖', dfd: '畫資料流圖', access: '畫權限矩陣', decision: '畫決策表', coverage: '畫測試覆蓋圖', journey: '畫使用者旅程圖', flow: '畫部署流程，失敗就回滾', later: '畫心智圖' };
  for (const [k, q] of Object.entries(want)) assert.equal(kindOf(q), k, q);
});
const T = (head, body) => parse(`${head} x\n${body}`);
const nodeOf = (g, t) => g.nodes.find((n) => n.text.includes(t));
test('use case: actors have no arrowhead, include and inheritance do', () => {
  const g = T('usecaseDiagram', '會員:actor\n教練:actor\n系統 { 預約, 檢查 }\n教練 ^> 會員\n會員 > 預約\n預約 ~>|include| 檢查');
  assert.deepEqual(g.edges.map((e) => [e.label, !!e.dashed, e.startHead, e.endHead]), [[undefined, false, 'triangle_outline', null], [undefined, false, null, null], ['«include»', true, undefined, undefined]]);
  assert.equal(nodeOf(g, '預約').style, 'usecase');
  assert.equal(g.groups[0].look, 'solid');
});
test('activity: start and end are added when nobody said them, guards get brackets', () => {
  const g = T('activityDiagram', '送出 > 通過？\n通過？ >|是| 付款\n通過？ >|否| 退回');
  assert.deepEqual([g.nodes.filter((n) => n.style === 'initial').length, g.nodes.filter((n) => n.style === 'final').length], [1, 1]);
  assert.ok(g.edges.some((e) => e.label === '[是]'));
});
test('arrows can point at a container; package cycles and missing protocols are reported', () => {
  const g = T('deploymentDiagram', '主機:device { nginx:device { a.js }, b.jar }\n手機:device { App }\nApp >|HTTPS| nginx\nnginx > b.jar');
  assert.equal(g.edges[0].to, g.groups.find((x) => x.label === 'nginx').id);
  assert.ok(g.alerts.some((a) => a.includes('1 條連線沒寫協定')));
  assert.ok(T('packageDiagram', 'a > b > c > a').alerts[0].startsWith('循環依賴'));
  assert.equal(T('packageDiagram', 'a > b > c').alerts.length, 0);
  assert.equal(T('deploymentDiagram', '瀏覽器:device { 瀏覽器 }\nA:device { b }\n瀏覽器 > b').nodes.length, 2); // same name inside and out
  assert.equal(parse('AUTO x\n驗證 >|對了| 首頁\n驗證 >|錯了| 重試').nodes[0].style, 'decision');
  assert.equal(parse('AUTO x\nAPI >|讀寫| MySQL\nAPI >|圖片| S3').nodes[0].style, 'process');
  const { noProse } = require('../scripts/daemon');
  assert.equal(noProse('AUTO x\nA > B\n\n失敗的條件沒說，這裡先用「失敗」。\n\nASK\n- 要不要重試？\n\n結束，要畫一個還是兩個？'), 'AUTO x\nA > B\nASK 要不要重試？\nASK 結束，要畫一個還是兩個？');
  assert.equal(noProse('AUTO x\nA > B\n\nC > D'), 'AUTO x\nA > B\nC > D');
  assert.deepEqual(((x) => [x.nodes.length, x.edges[0].label])(parse('LR x\nA:service, B:service\nA > B: metrics')), [2, 'metrics']);
  assert.equal(parse('LR x\nA:storage > B:nonsense').nodes[0].style, 'datastore');
  assert.equal(nodeOf(T('c4Diagram', '學生:person | 看課'), '學生').style, 'person');
});
test('communication: one line per pair, numbered messages both ways', async () => {
  const { layoutGraph } = require('../scripts/draw');
  const g = await layoutGraph(T('communicationDiagram', 'A >|1 問| B\nB >|1.1 查| C\nB >|2 答| A'));
  assert.equal(g.edges.length, 2);
  assert.equal(g.edges[0].label, '1: 問 →\n2: 答 ←');
});
test('data flow and threat model: numbers, STRIDE table, gaps', () => {
  const d = T('dfdDiagram', '客人:external >|訂單| 收單 > 紀錄:store');
  assert.ok(nodeOf(d, '收單').text.startsWith('1\n') && nodeOf(d, 'D1 紀錄'));
  assert.ok(d.alerts.some((a) => a.includes('1 條資料流')));
  const t = T('threatDiagram', '客人:external\n內網 { API, 庫:store }\n客人 >|密碼| API\nAPI >|查詢| 庫\nAPI >|結果| 客人\n威脅 客人 > API | S | 撞庫 | MFA\n威脅 庫 | I | 外洩 |');
  assert.equal(t.edges[0].label, '密碼\nT1'); assert.equal(t.edges[0].color, '#e03131');
  assert.equal(t.table.rows.length, 3);
  assert.deepEqual(t.alerts, ['T2「外洩」還沒有對策', '「結果」跨過信任邊界，但沒有列威脅']);
});
test('tables: gaps are worked out by the program', () => {
  const d = T('decisionTable', '條件\n會員 | 是 | 是 | -\n滿千 | 是 | 否 | 是\n動作\n免運 | ✓ | ✗ | ✗');
  assert.equal(d.alerts.length, 2);
  assert.ok(d.alerts[0].includes('會員＝否，滿千＝否') && d.alerts[1].includes('規則 1 和規則 3'));
  assert.equal(T('decisionTable', '條件\n會員 | 是 | 否\n動作\n免運 | ✓ | ✗').alerts.length, 0);
  assert.deepEqual(T('coverageMap', '功能 | 單元 | E2E\n登入 | ✓ | ✗\n匯出 | ✗ | ✗').alerts, ['「登入」缺少：E2E', '「匯出」完全沒有測試']);
  const a = T('accessMatrix', '| 功能 | 管理員 | 訪客 |\n|---|---|---|\n| 刪除 | ✓ | |\n| 看 | ✓ | 只限公開 |');
  assert.deepEqual(a.rows.map((r) => r.map((c) => c.t)), [['功能', '管理員', '訪客'], ['刪除', '✓', '✗'], ['看', '✓', '只限公開']]);
  assert.ok(a.alerts[0].startsWith('訪客 有沒寫明'));
  assert.deepEqual(T('journeyMap', '階段 | 找 | 買\n情緒 | 4 開心 | 很煩').rows[1].mood, [{ v: 4, t: '開心' }, { v: 2, t: '很煩' }]);
});
test('GitHub Actions workflow → jobs, needs, matrix, environment', async () => {
  const g = importFile(fx('ci.yml')), n = (t) => g.nodes.find((x) => x.text === t);
  assert.deepEqual(n('觸發').attrs, ['推送：分支 main', 'PR', '排程：cron 0 3 * * *'].map((x) => n('觸發').attrs.find((y) => y.replace(/\n/g, '') === x.replace(/\n/g, '')) || x));
  assert.deepEqual(pairs(g), ['lint>deploy', 'test>deploy', '觸發>lint', '觸發>test'].sort());
  assert.ok(n('test').attrs.some((a) => a.includes('node = 20, 22')) && n('deploy').attrs.some((a) => a.includes('環境：production')));
  assert.ok(g.alerts.some((a) => a.includes('some/action@main')));
  const r = await draw(file('ci'), g);
  assert.deepEqual([r.nodes, r.warnings], [4, []]);
});
test('a longer name stretches the whole symbol', async () => {
  const p = file('sym');
  await draw(p, 'LR x\nAPI > 庫:db');
  const w = () => Math.max(...live(p).filter((e) => e.type === 'line').map((e) => e.width)), before = w();
  edit(p, '庫', '非常非常非常非常非常長的資料庫名稱');
  assert.ok(w() > before * 1.5);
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
