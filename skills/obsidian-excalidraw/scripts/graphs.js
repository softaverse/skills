// Typed node graphs (use case, activity, component, deployment, package, composite structure, communication,
// interaction overview, C4, data flow, threat model, trust boundary): the short arrow syntax of dsl.js plus the
// looks, symbols and rules of each type. Symbols themselves are drawn by symbols.js.
'use strict';
const { parseNative, lines } = require('./dsl');
const { wrap } = require('./lib');

const RED = '#e03131';
const stereo = (l) => (l && !/^«/.test(l) ? `«${l}»` : l);
const each = (g, fn) => g.nodes.forEach((n) => { if (!n.style) n.style = fn(n); });
const ins = (g, n) => g.edges.filter((e) => e.to === n.id), outs = (g, n) => g.edges.filter((e) => e.from === n.id);
const nameOf = (g, id) => (g.nodes.find((n) => n.id === id) || {}).text || (g.groups.find((x) => x.id === id) || {}).label || '';
const pathOf = (g, id) => { const r = [], x = g.nodes.find((n) => n.id === id) || g.groups.find((y) => y.id === id); for (let p = g.groups.some((y) => y.id === id) ? id : x.group; p; p = g.groups.find((y) => y.id === p).parent) r.push(p); return r; };
const crossing = (g, e) => { const a = pathOf(g, e.from), b = pathOf(g, e.to); return a.some((x) => !b.includes(x)) || b.some((x) => !a.includes(x)); };
const plain = { startHead: null, endHead: null };
const looks = (g, look) => g.groups.forEach((x) => { x.look = look; });

function inherit(g) {
  // the parent goes first, so it ends up on the side of the actors
  for (const e of g.edges) if (e.rel === 'inherit') Object.assign(e, { from: e.to, to: e.from, startHead: 'triangle_outline', endHead: null });
}

function activity(g) {
  const start = (n, s, size) => Object.assign(n, { style: s, text: '', size });
  g.nodes.forEach((n) => {
    if (n.style === 'start') start(n, 'initial', 24);
    else if (n.style === 'end') start(n, 'final', 30);
    else if (/^(fork|join)$/.test(n.style)) start(n, 'bar', 'bar');
    else if (n.style === 'merge') start(n, 'choice', 44);
    else if (!n.style) n.style = /[？?]$/.test(n.text) ? 'decision' : 'process';
  });
  // every activity begins and ends somewhere, said or not
  const add = (style, size, group) => { const n = { id: 'x' + g.nodes.length, text: '', style, size, group }; g.nodes.push(n); return n; };
  const body = [...g.nodes];
  if (!body.some((n) => n.style === 'initial')) { let first = body.filter((n) => !ins(g, n).length && n.style !== 'note'); if (!first.length && g.edges.length) first = body.filter((n) => n.id === g.edges[0].from); if (first.length) { const s = add('initial', 24, first[0].group); first.forEach((n) => g.edges.push({ from: s.id, to: n.id })); } }
  const last = body.filter((n) => !outs(g, n).length && !/^(final|note)$/.test(n.style));
  if (last.length) { const f = body.find((n) => n.style === 'final') || add('final', 30, last[0].group); last.forEach((n) => g.edges.push({ from: n.id, to: f.id })); }
  for (const e of g.edges) if (e.label && /^(decision|choice)$/.test((g.nodes.find((n) => n.id === e.from) || {}).style) && !/^\[/.test(e.label)) e.label = `[${e.label}]`;
  for (const n of g.nodes) if (n.style === 'bar' && ins(g, n).length < 2 && outs(g, n).length < 2) g.alerts.push('有一條同步橫條沒有分叉也沒有會合');
}

const C4 = { person: '人', c4system: '系統', container: '容器', c4comp: '元件', external: '外部系統', datastore: '容器' };
function c4(g) {
  each(g, () => 'container');
  if (g.groups.length) g.notes.push('虛線框：系統或容器的邊界');
  for (const n of g.nodes) {
    let [tech, ...desc] = n.detail || [];
    if (n.detail && n.detail.length === 1 && /^(person|c4system|external)$/.test(n.style)) { desc = [tech]; tech = ''; }
    n.rich = [{ t: `[${C4[n.style] || '容器'}${tech ? '：' + tech : ''}]`, fs: 14, color: '#495057' }];
    if (desc.filter(Boolean).length) n.rich.push({ t: wrap(desc.join('，'), 14), fs: 14 });
  }
  const bare = g.edges.filter((e) => !e.label).length;
  if (bare) g.alerts.push(`${bare} 條關係沒寫用途`);
  g.notes.unshift('每格第二行是 [種類：技術]，箭頭上是用途和協定');
}

function dfd(g) {
  each(g, () => 'dfproc');
  let p = 0, d = 0;
  for (const n of g.nodes) {
    if (n.style === 'dfproc') { p++; n.text = `${p}\n${n.text.replace(/^\d+(\.\d+)*[.、\s]+/, '')}`; n.no = true; }
    if (n.style === 'store') n.text = `D${++d} ${n.text}`;
  }
  const bare = g.edges.filter((e) => !e.label).length;
  if (bare) g.alerts.push(`${bare} 條資料流沒寫是什麼資料`);
  const kind = (id) => (g.nodes.find((n) => n.id === id) || {}).style;
  if (g.edges.some((e) => /^(store|party)$/.test(kind(e.from)) && /^(store|party)$/.test(kind(e.to)))) g.alerts.push('有資料流沒有經過任何處理（外部實體和資料儲存不能直接相連）');
  for (const n of g.nodes) if (n.style === 'dfproc' && (!ins(g, n).length || !outs(g, n).length)) g.alerts.push(`「${n.text.split('\n')[1]}」${ins(g, n).length ? '沒有輸出' : '沒有輸入'}`);
  g.notes.push('橢圓：處理（有編號）', '方框：外部實體', '左側雙線的開口框：資料儲存');
}

const STRIDE = { S: '偽冒身分', T: '竄改', R: '否認', I: '資訊洩漏', D: '阻斷服務', E: '權限提升' };
function threat(g) {
  const find = (t) => g.nodes.find((n) => n.key === t) || g.groups.find((x) => x.label === t);
  g.nodes.forEach((n) => { n.key = n.text; });
  dfd(g); looks(g, 'trust');
  const rows = [['編號', '位置', 'STRIDE', '威脅', '對策']];
  (g.threats || []).forEach(([where, type, what, fix], i) => {
    const id = 'T' + (i + 1), [a, b] = where.split(/\s*(?:->|→|＞|>)\s*/).map(find);
    const es = b ? g.edges.filter((e) => e.from === a?.id && e.to === b.id) : [];
    const letters = [...new Set((String(type).toUpperCase().match(/\b[STRIDE]\b/g) || []))];
    if (es.length) es.forEach((e) => { e.ids = [...(e.ids || []), id]; e.color = RED; });
    else if (a && !where.includes('>') && a.text) a.ids = [...(a.ids || []), id];
    else g.alerts.push(`${id} 標的位置「${where}」不在圖上`);
    rows.push([id, where, letters.map((l) => `${l} ${STRIDE[l]}`).join('\n') || type, what || '', { t: fix || '還沒有對策', style: fix ? 'success' : 'warning' }]);
    if (!fix) g.alerts.push(`${id}「${what}」還沒有對策`);
  });
  for (const x of [...g.edges]) if (x.ids) x.label = [x.label, x.ids.join(' ')].filter(Boolean).join('\n');
  for (const n of g.nodes) if (n.ids) n.text += `\n${n.ids.join(' ')}`;
  if (rows.length > 1) g.table = { rows, em: [4, 12, 7, 14, 16] };
  g.notes.push('紅色虛線框：信任邊界', '紅色箭頭：有威脅的資料流，T 編號對照下表');
  for (const e of g.edges) if (crossing(g, e) && !e.ids) g.alerts.push(`「${e.label || `${bare(g, e.from)} → ${bare(g, e.to)}`}」跨過信任邊界，但沒有列威脅`);
}
const bare = (g, id) => nameOf(g, id).replace(/\s*\n\s*/g, ' ');

// Objects joined by one line each; every message keeps its number and direction
function communication(g) {
  each(g, () => 'process');
  const links = new Map();
  let i = 0;
  for (const e of g.edges) {
    i++;
    const k = [e.from, e.to].sort().join(), m = { text: /^\d/.test(e.label || '') ? e.label.replace(/^(\d+(?:\.\d+)*[a-z]?)[.:：、\s]+/, '$1: ') : `${i}: ${e.label || ''}`, from: e.from };
    if (!links.has(k)) links.set(k, { from: e.from, to: e.to, ...plain, msgs: [] });
    links.get(k).msgs.push(m);
  }
  g.edges = [...links.values()];
  for (const e of g.edges) e.label = e.msgs.map((m) => m.text + ' →').join('\n');
  g.notes.push('編號是先後順序，1.1 是處理 1 的時候發出的訊息', '訊息後面的箭頭是傳送方向');
}
// the arrow glyph can only be chosen once the line has a place
function pointMessages(g) {
  for (const e of g.edges) {
    if (!e.msgs) continue;
    const a = e.pts[0], b = e.pts[e.pts.length - 1], flat = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]), f = flat ? b[0] > a[0] : b[1] > a[1];
    const self = e.from === e.to;
    e.label = e.msgs.map((m) => `${m.text} ${self ? '↻' : (m.from === e.from) === f ? (flat ? '→' : '↓') : flat ? '←' : '↑'}`).join('\n');
  }
}

const TYPED = {
  usecaseDiagram: { dir: 'LR', alias: {}, unit: ['個角色與案例', '條關係'], finish(g) {
    each(g, (n) => (n.group || ins(g, n).length ? 'usecase' : 'actor')); looks(g, 'solid');
    const actor = new Set(g.nodes.filter((n) => n.style === 'actor').map((n) => n.id));
    inherit(g);
    for (const e of g.edges) { if (e.dashed) e.label = stereo(e.label); else if (!('startHead' in e) && (actor.has(e.from) || actor.has(e.to))) Object.assign(e, plain); }
    const has = (re) => g.edges.some((e) => re.test(e.label || ''));
    if (has(/include/)) g.notes.push('«include»：一定會一起做');
    if (has(/extend/)) g.notes.push('«extend»：符合條件才會做，箭頭指向被擴充的案例');
    if (g.edges.some((e) => e.startHead === 'triangle_outline')) g.notes.push('空心三角：繼承，能做對方能做的所有事');
    for (const n of g.nodes) if (n.style === 'usecase' && !ins(g, n).length && !outs(g, n).length) g.alerts.push(`「${n.text}」沒有任何角色使用`);
  } },
  activityDiagram: { dir: 'TB', alias: {}, unit: ['個動作', '條連線'], finish: activity },
  overviewDiagram: { dir: 'TB', alias: {}, unit: ['個互動', '條連線'], finish(g) { each(g, (n) => (/[？?]$/.test(n.text) ? 'decision' : 'ref')); activity(g); g.notes.push('ref 框：細節畫在另一張同名的互動圖'); } },
  componentDiagram: { dir: 'LR', alias: { provide: 'interface' }, unit: ['個元件與介面', '條連線'], finish(g) {
    each(g, () => 'component'); looks(g, 'solid');
    for (const e of g.edges) if (e.rel === 'provide') Object.assign(e, plain);
    const ball = new Set(g.nodes.filter((n) => n.style === 'interface').map((n) => n.id));
    // provider → interface ← user: the user goes on the far side, so the two lines do not share an end
    for (const e of g.edges) if (e.dashed && ball.has(e.to)) Object.assign(e, { from: e.to, to: e.from, startHead: 'arrow', endHead: null, uses: true });
    if (ball.size) g.notes.push('圓圈：介面。實線接圓圈是提供，虛線箭頭指向圓圈是需要');
    if (g.edges.some((e) => e.dashed && !e.uses)) g.notes.push('虛線箭頭：依賴');
    for (const n of g.nodes) if (ball.has(n.id) && !g.edges.some((e) => e.rel === 'provide' && e.to === n.id)) g.alerts.push(`介面「${n.text}」沒有元件提供`);
  } },
  deploymentDiagram: { dir: 'LR', alias: { node: 'device', server: 'device' }, unit: ['個節點與程式', '條連線'], finish(g) {
    each(g, (n) => (n.group ? 'artifact' : 'device')); looks(g, 'cube');
    g.notes.push('立體方塊：機器或執行環境', '有文件圖示的方塊：部署上去的程式');
    const no = g.edges.filter((e) => !e.label).length;
    if (no) g.alerts.push(`${no} 條連線沒寫協定`);
  } },
  packageDiagram: { dir: 'TB', alias: {}, unit: ['個套件', '條依賴'], finish(g) {
    each(g, () => 'package'); looks(g, 'folder');
    for (const e of g.edges) { e.dashed = true; e.label = stereo(e.label || 'import'); }
    g.notes.push('虛線箭頭指向被依賴的套件');
    const next = (id) => g.edges.filter((e) => e.from === id).map((e) => e.to), seen = new Set();
    for (const n of [...g.nodes, ...g.groups]) { // a → … → a
      const stack = next(n.id).map((x) => [x, [n.id, x]]), been = new Set();
      while (stack.length) { const [x, p] = stack.pop(); if (x === n.id) { const k = [...new Set(p)].sort().join(); if (!seen.has(k)) { seen.add(k); g.alerts.push('循環依賴：' + p.map((i) => bare(g, i)).join(' → ')); } break; } if (been.has(x)) continue; been.add(x); next(x).forEach((y) => stack.push([y, [...p, y]])); }
    }
  } },
  compositeDiagram: { dir: 'LR', alias: {}, unit: ['個零件與埠', '條連接'], finish(g) {
    each(g, (n) => (n.group ? 'part' : 'process')); looks(g, 'class');
    for (const n of g.nodes) if (n.style === 'port' && !n.group) n.style = 'process'; // a port sits on a frame
    const port = new Set(g.nodes.filter((n) => n.style === 'port').map((n) => n.id));
    for (const e of g.edges) if (!e.dashed && !(port.has(e.from) !== port.has(e.to) && !crossing(g, e))) Object.assign(e, plain);
    if (port.size) g.notes.push('邊框上的小方塊：埠，外面只能從這裡連進來', '從埠連到零件的箭頭：委派給內部零件處理');
  } },
  communicationDiagram: { dir: 'LR', alias: {}, unit: ['個物件', '條連線'], finish: communication },
  c4Diagram: { dir: 'TB', alias: { system: 'c4system', component: 'c4comp', db: 'datastore', ext: 'external', actor: 'person', service: 'container', ui: 'container' }, unit: ['個方塊', '條關係'], finish: c4 },
  dfdDiagram: { dir: 'LR', alias: { process: 'dfproc', db: 'store', datastore: 'store', actor: 'party', external: 'party' }, unit: ['個節點', '條資料流'], finish: dfd },
  threatDiagram: { dir: 'LR', alias: { process: 'dfproc', db: 'store', datastore: 'store', actor: 'party', external: 'party' }, unit: ['個節點', '條資料流'], finish: threat },
  trustDiagram: { dir: 'LR', alias: {}, unit: ['個節點', '條連線'], finish(g) {
    each(g, (n) => (/^(使用者|用戶|客戶|顧客|客人|訪客)$/.test(n.text) ? 'actor' : /資料庫|DB$|SQL/i.test(n.text) ? 'datastore' : 'service')); looks(g, 'trust');
    for (const e of g.edges) if (crossing(g, e)) { e.color = RED; if (!e.label) g.alerts.push(`${bare(g, e.from)} → ${bare(g, e.to)} 跨過信任邊界，但沒寫怎麼驗證`); }
    g.notes.push('紅色虛線框：信任邊界', '紅色箭頭：跨過邊界，要驗證身分和檢查輸入');
  } },
};
Object.assign(TYPED, require('./lanes').LANE_TYPED);

function parseTyped(src, head) {
  const t = TYPED[head], threats = [], body = [];
  let title = '';
  for (const l of lines(src)) {
    let m;
    if ((m = l.match(new RegExp(`^${head}\\s*(.*)$`))) || (m = l.match(/^title\s+(.+)$/))) title = m[1] || title;
    else if (head === 'threatDiagram' && (m = l.match(/^威脅\s+(.+)$/)) && m[1].includes('|')) threats.push(m[1].split('|').map((x) => x.trim()));
    else body.push(l);
  }
  const g = parseNative(body.join('\n'), { ...t, kind: head.replace('Diagram', ''), finish(x) {
    x.threats = threats; x.title = title;
    // an arrow may point at a container by its name
    for (const n of [...x.nodes]) {
      const c = !n.style && !n.detail && x.groups.find((y) => y.label === n.text && y.id !== n.group); // not `nginx { nginx }`
      if (!c) continue;
      for (const e of x.edges) { if (e.from === n.id) e.from = c.id; if (e.to === n.id) e.to = c.id; }
      x.nodes = x.nodes.filter((y) => y !== n);
    }
    t.finish(x);
  } });
  return Object.assign(g, { unit: t.unit });
}

module.exports = { TYPED, parseTyped, pointMessages };
