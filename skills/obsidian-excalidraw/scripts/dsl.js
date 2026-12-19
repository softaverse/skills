// Short diagram syntax → graph { kind, dir, title, nodes, groups, edges, tables }.
// Accepts the native syntax (see SKILL.md) and common Mermaid flowchart / erDiagram text.
'use strict';
const ST = require('./styles.json');

const ALIAS = { db: 'datastore', ext: 'external', ok: 'success', warn: 'warning', database: 'datastore', storage: 'datastore', cache: 'datastore', bucket: 'datastore', user: 'actor', person: 'actor', client: 'ui', frontend: 'ui', app: 'ui', api: 'service', server: 'service', broker: 'queue', topic: 'queue', error: 'warning' };
const DIR = { LR: 'LR', RL: 'LR', TB: 'TB', TD: 'TB', BT: 'TB' };
const ARROW = /\s*(?:-->|->|→|＞|>)(?!\s*=)\s*/; // not >=
const HEAD = /^(LR|TB|AUTO|graph|flowchart|er|erDiagram|sequenceDiagram|classDiagram(?:-v2)?|objectDiagram|profileDiagram|stateDiagram(?:-v2)?|(?:usecase|activity|component|deployment|package|composite|communication|overview|c4|dfd|threat|trust|swimlane|bpmn|timing)Diagram|accessMatrix|decisionTable|coverageMap|journeyMap|mindMap|testPyramid|wireFrame|storyBoard|mindmap$)(?=\s|$)/;

// Look inferred from the words when no :style is given
const STORE = /資料庫|PostgreSQL|MySQL|MariaDB|MongoDB|DynamoDB/i, CACHE = /Redis|快取|Memcached/i;
const VERB = /^(不?寫|查|更新|讀|存|刪|連|備份|清|同步|先|再|等|快取.)|後.{0,4}(查|寫|讀|更新|刪)|(查詢|寫入|更新|讀取)$|過期/;
const USER = /^(使用者|用戶|客戶|顧客|客人|訪客)$/;
function lookOf(text, { isFirst, isLast, steps }) {
  if (/[？?]$/.test(text)) return 'decision';
  if (USER.test(text)) return 'actor';
  if (/失敗|錯誤|異常|告警|警告|警報|回滾|逾時|拒絕|鎖定|退回|失效|清[除掉]登入|登出|死信/.test(text)) return 'warning';
  if (isLast && /完成|成功|結案|上線|首頁|回傳/.test(text)) return 'success';
  if (steps && isFirst) return 'start';
  // in a process, a store named mid-sentence is something done to it: 短暫快取空值
  const op = VERB.test(text) || (steps && !/(資料庫|快取|[A-Za-z])$/.test(text));
  if (CACHE.test(text)) return op ? 'cacheop' : 'datastore';
  if (STORE.test(text)) return op ? 'dbop' : 'datastore';
  if (steps && isLast) return 'finish';
  return 'process';
}

function graph() {
  const nodes = new Map();
  const g = { kind: 'flow', dir: 'LR', title: '', groups: [], edges: [], notes: [], alerts: [], tables: false };
  const node = (key, o = {}) => {
    key = key.trim();
    if (!key) throw new Error('有空白的節點，請檢查箭頭前後');
    let n = nodes.get(key);
    if (!n) { n = { id: 'n' + nodes.size, text: key.replace(/\\n/g, '\n'), style: null, group: null }; nodes.set(key, n); }
    if (o.text) n.text = o.text.replace(/\\n|<br\s*\/?>/g, '\n');
    if (o.style) {
      const s = ST[o.style] ? o.style : ALIAS[o.style] || o.style;
      if (ST[s] && !s.startsWith('_')) n.style = s; // an unknown style is dropped; the look is then read from the name
    }
    if (o.group && !n.group) n.group = o.group;
    return n;
  };
  const done = () => {
    g.nodes = [...nodes.values()];
    if (!g.nodes.length) throw new Error('沒有任何節點');
    // the same line repeated (models do this when they restate a path) is one arrow
    if (!g.tables) { const seen = new Set(); g.edges = g.edges.filter((e) => { const k = `${e.from}>${e.to}|${e.label || ''}|${!!e.dashed}|${e.startHead || ''}${e.endHead || ''}`; return !seen.has(k) && seen.add(k); }); }
    const outs = new Set(g.edges.map((e) => e.from)), ins = new Set(g.edges.map((e) => e.to));
    // 驗證帳密 >|對了| … >|錯了| …: a decision even without the ？
    const COND = /^(是|否|有|沒|無|對|錯|成功|失敗|通過|不|未|正常|異常|超過|過期|有效|無效|符合|足夠)/;
    for (const n of g.nodes) if (!n.style && !/[？?]$/.test(n.text)) { const o = g.edges.filter((e) => e.from === n.id); if (o.length > 1 && o.every((e) => e.label && !e.dashed) && o.filter((e) => COND.test(e.label)).length > 1) n.style = 'decision'; }
    const steps = g.nodes.some((n) => n.style === 'decision' || (!n.style && /[？?]$/.test(n.text))); // a process, not a system map
    if (g.finish) { g.finish(g); delete g.finish; return g; } // typed diagrams choose their own looks
    for (const n of g.nodes) if (n.style === 'ui' && USER.test(n.text)) n.style = 'actor'; // a person, not a screen
    for (const n of g.nodes) if (!n.style) n.style = lookOf(n.text, { isFirst: !ins.has(n.id), isLast: !outs.has(n.id), steps });
    // a branch that only leads to a failure step is a failure too: 測試失敗 → 通知開發者
    const FAIL = /失敗|異常|失效|錯誤|逾時|不相容|不通過|未通過/;
    for (const n of g.nodes) {
      const into = g.edges.filter((e) => e.to === n.id);
      if (into.length && !outs.has(n.id) && /^(process|finish)$/.test(n.style) && into.every((e) => FAIL.test(e.label || '') && g.nodes.find((x) => x.id === e.from).style === 'decision')) n.style = 'warning';
    }
    if (g.dir === 'AUTO') g.dir = steps ? 'TB' : 'LR';
    return g;
  };
  done.nodes = () => [...nodes.values()];
  return { g, node, done, nodes };
}

const lines = (s) => s.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('%%') && !l.startsWith('```'));

// Split on arrows / commas, ignoring anything inside |label|
function split(s, re) {
  const labels = [];
  const masked = s.replace(/\|([^|]*)\|/g, (_, l) => `\u0001${labels.push(l) - 1}\u0002`);
  return masked.split(re).map((p) => p.replace(/\u0001(\d+)\u0002/g, (_, i) => `|${labels[i]}|`));
}

// t (typed diagrams, see graphs.js): { kind, dir, alias, finish } — also allows `name:type { … }`, `name:type | tech | text`,
// `^>` (inherits) and `o>` (provides)
function parseNative(src, t0) {
  const { g, node, done, nodes } = graph();
  if (t0) Object.assign(g, { kind: t0.kind, dir: t0.dir, finish: t0.finish });
  const stack = [];
  const ref = (raw) => {
    const m = raw.trim().match(/^(.+):([a-z]+)$/);
    const as = m && t0 && t0.alias[m[2]]; // { style, mark } for types with many small symbols
    const n = node(m ? m[1] : raw, { style: m && ((as && as.style) || as || m[2]), group: stack[stack.length - 1] });
    if (as && as.mark) n.mark = as.mark;
    if (m && !n.saidIn) n.saidIn = stack[stack.length - 1]; // for lanes: where it was described
    return n;
  };
  // `A > { B, C } > D`: braces without a name next to an arrow are just a list
  src = src.replace(/~>\s*\|([^|\n]*)\|/g, '>|\u0003$1|').replace(/~>/g, '>|\u0003|'); // dashed arrow
  if (t0) src = src.replace(/(\^|\so)>\s*(?:\|([^|\n]*)\|)?/g, (_, k, l) => `>|${k === '^' ? '\u0004' : '\u0005'}${l || ''}|`);
  const flat = src.replace(/((?:-->|->|→|＞|>)\s*(?:\|[^|\n]*\|)?[ \t]*)\{([^{}\n]*)\}/g, '$1$2').replace(/^([ \t]*)\{([^{}\n]*)\}(?=\s*(?:-->|->|→|＞|>))/gm, '$1$2');
  const toks = lines(flat.replace(/([{}])/g, '\n$1\n')).map((l) => l.replace(/^,\s*|\s*,$/g, '')).filter(Boolean); // `g { a }, b`
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t === '}') { if (!stack.length) throw new Error('多了一個 }'); stack.pop(); continue; }
    if (toks[i + 1] === '{' && /^(LR|TB|AUTO)\s/.test(t)) { [, g.dir, g.title] = t.match(/^(\w+)\s+(.*)$/); stack.push(stack[stack.length - 1]); i++; continue; } // title with braces
    if (t === '{') throw new Error('{ 前面要有群組名稱');
    if (toks[i + 1] === '{') {
      const id = 'g' + g.groups.length;
      const ty = t0 && t.match(/^(.+?):([a-z]+)$/);
      g.groups.push({ id, label: ty ? ty[1] : t, parent: stack[stack.length - 1] || null, ...(ty ? { type: ty[2] } : {}) });
      stack.push(id); i++; continue;
    }
    const note = t.match(/^#(!)?\s*(.+)$/);
    if (note) { (note[1] ? g.alerts : g.notes).push(note[2]); continue; }
    const h = t.match(/^(LR|TB|AUTO)(?:\s+(.*))?$/);
    if (h) { g.dir = h[1]; g.title = h[2] || g.title; continue; }
    const parts = split(t, ARROW);
    if (t0 && parts.length === 1 && t.includes('|')) { const [name, ...more] = t.split('|').map((x) => x.trim()); ref(name).detail = more; continue; }
    // Mermaid habit `A > B: label`, when B is a name already on the drawing
    const tail = parts.length > 1 && !parts[parts.length - 1].startsWith('|') && parts[parts.length - 1].match(/^(.*\S):\s+(.+)$/);
    if (tail && nodes.has(tail[1])) parts[parts.length - 1] = `|${tail[2]}|${tail[1]}`;
    let prev = null;
    const here = stack[stack.length - 1];
    for (const p of parts) {
      const m = p.match(/^\|([^|]*)\|\s*([\s\S]*)$/);
      const ns = (m ? m[2] : p).split(/,(?![^「（(]*[」）)])/).map(ref); // a full-width ， or a comma in brackets is part of the name
      if (prev) for (const a of prev) for (const b of ns) g.edges.push({ from: a.id, to: b.id, label: (m && m[1].replace(/[\u0003-\u0005]/g, '').trim()) || undefined, dashed: !!m && m[1].startsWith('\u0003'), ...(m && /^[\u0004\u0005]/.test(m[1]) ? { rel: m[1][0] === '\u0004' ? 'inherit' : 'provide' } : {}) });
      if (prev) for (const a of prev) a.goesIn = a.goesIn || here;
      if (parts.length === 1) for (const a of ns) a.saidIn = a.saidIn || here;
      prev = ns;
    }
  }
  if (stack.length) throw new Error('少了一個 }');
  return done();
}

// ---- Mermaid flowchart (common subset)
const SHAPES = [[/^\(\((.*)\)\)$/, 'start'], [/^\[\((.*)\)\]$/, 'datastore'], [/^\(\[(.*)\]\)$/, 'start'], [/^\{(.*)\}$/, 'decision'], [/^\[(.*)\]$/, null], [/^\((.*)\)$/, null]];
function parseMermaidFlow(src) {
  const { g, node, done } = graph();
  const stack = [];
  const ref = (raw) => {
    const m = raw.trim().match(/^([^\s[({]+)\s*([[({].*)?$/s);
    if (!m) throw new Error(`看不懂的節點「${raw.trim()}」`);
    const o = { group: stack[stack.length - 1] };
    if (m[2]) {
      const s = SHAPES.find(([re]) => re.test(m[2]));
      if (!s) throw new Error(`看不懂的節點形狀「${m[2]}」`);
      o.text = m[2].match(s[0])[1].replace(/^"(.*)"$/, '$1'); o.style = s[1];
    }
    return node(m[1], o);
  };
  for (const raw of lines(src)) {
    const l = raw.replace(/;$/, '');
    const h = l.match(/^(?:graph|flowchart)(?:\s+(\w+))?/);
    if (h) { g.dir = DIR[h[1]] || 'TB'; continue; }
    if (/^(classDef|class|style|linkStyle|click|direction)\s/.test(l)) continue;
    const sg = l.match(/^subgraph\s+(?:[^\s[]+\s*\[(.+)\]|(.+))$/);
    if (sg) {
      const id = 'g' + g.groups.length;
      g.groups.push({ id, label: (sg[1] || sg[2]).replace(/^"(.*)"$/, '$1'), parent: stack[stack.length - 1] || null });
      stack.push(id); continue;
    }
    if (l === 'end') { stack.pop(); continue; }
    // normalise "A -- text --> B" and dotted / thick links
    const n = l.replace(/--\s+([^-|>][^|>]*?)\s+-->/g, '-->|$1|').replace(/-\.->|==>|---(?!-)/g, '-->');
    let prev = null;
    for (const p of split(n, /\s*-->\s*/)) {
      const m = p.match(/^\|([^|]*)\|\s*([\s\S]*)$/);
      const ns = (m ? m[2] : p).split(/\s+&\s+/).map(ref);
      if (prev) for (const a of prev) for (const b of ns) g.edges.push({ from: a.id, to: b.id, label: (m && m[1].replace(/^"(.*)"$/, '$1').trim()) || undefined });
      prev = ns;
    }
  }
  return done();
}

// ---- ER: native `users(id PK, org_id FK>orgs.id)` and Mermaid erDiagram
const CARD = { '||': 'one', '|o': 'zero_one', 'o|': 'zero_one', '}|': 'many', '|{': 'many', '}o': 'zero_many', 'o{': 'zero_many' };
function parseEr(src) {
  const t = erGraph();
  const ls = lines(src);
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i];
    const h = l.match(/^(?:er|erDiagram)(?:\s+(LR|TB))?(?:\s+(.*))?$/);
    if (h && i === 0) { t.g.dir = h[1] || 'LR'; t.g.title = h[2] || ''; continue; }
    const rel = l.match(/^(\S+)\s*(\|\||\|o|\}\||\}o)(?:--|\.\.)(\|\||o\||\|\{|o\{)\s*([^\s:]+)\s*(?::\s*"?(.*?)"?)?$/);
    if (rel) { t.rel(rel[1], rel[4], CARD[rel[2]], CARD[rel[3]], rel[5]); continue; }
    const open = l.match(/^(\S+)\s*\{$/);
    if (open) {
      const tb = t.table(open[1]);
      for (i++; i < ls.length && ls[i] !== '}'; i++) {
        const [type, name, ...rest] = ls[i].replace(/"[^"]*"/g, '').split(/[\s,]+/).filter(Boolean);
        tb.fields.push({ name: name || type, type: name ? type : '', pk: rest.includes('PK'), fk: rest.includes('FK'), uq: rest.includes('UK') });
      }
      if (i >= ls.length) throw new Error(`資料表 ${open[1]} 少了 }`);
      continue;
    }
    const m = l.match(/^([^\s(]+)\s*\((.*)\)$/);
    if (!m) throw new Error(`看不懂這一行：${l}`);
    const tb = t.table(m[1]);
    for (const f of m[2].split(/[,，]/).map((x) => x.trim()).filter(Boolean)) {
      const fk = f.match(/FK\s*>\s*([^\s.]+)(?:\.(\S+))?/);
      const name = f.split(/\s+/)[0];
      tb.fields.push({ name, type: f.replace(/\b(PK|FK|UQ)\b(\s*>\s*\S+)?/g, '').trim().split(/\s+/).slice(1).join(' '), pk: /\bPK\b/.test(f), fk: /\bFK\b/.test(f), uq: /\bUQ\b/.test(f), ref: fk && (fk[2] ? `${fk[1]}.${fk[2]}` : fk[1]) });
      if (fk) t.rel(fk[1], m[1], 'one', /\bUQ\b/.test(f) ? 'zero_one' : 'zero_many', name);
    }
  }
  return t.done();
}

// Shared builder for table graphs (also used by the SQL / Prisma importers)
function erGraph() {
  const { g, node, done } = graph();
  g.kind = 'er'; g.tables = true;
  const table = (name) => { const n = node(name, { style: 'entity' }); n.fields = n.fields || []; return n; };
  const rel = (from, to, fromCard, toCard, label) => g.edges.push({ from: table(from).id, to: table(to).id, fromCard, toCard, label: label || undefined });
  return { g, table, rel, done };
}

function parse(src) {
  // Mermaid front matter: --- / title: X / ---
  const front = src.match(/^\s*---\n([\s\S]*?)\n---\n/), title = front && (front[1].match(/^title:\s*(.+)$/m) || [])[1];
  if (front) src = src.slice(front[0].length);
  const g = parseBody(src);
  if (title) g.title = title.trim();
  return g;
}
// types that lay out and draw themselves: { parse } → graph with its own { layout, build }
const PAGES = { mindMap: './mindmap', mindmap: './mindmap', timingDiagram: './timing', testPyramid: './pyramid', wireFrame: './wireframe', storyBoard: './storyboard' };
function parseBody(src) {
  const first = (lines(src)[0] || '').match(HEAD);
  if (first && /^(graph|flowchart)$/.test(first[1])) return parseMermaidFlow(src);
  if (first && /^er/.test(first[1])) return parseEr(src);
  if (first && /^seq/.test(first[1])) return require('./sequence').parseSequence(src);
  if (first && /^state/.test(first[1])) return require('./uml').parseState(src);
  if (first && require('./graphs').TYPED[first[1]]) return require('./graphs').parseTyped(src, first[1]);
  if (first && /^(accessMatrix|decisionTable|coverageMap|journeyMap)$/.test(first[1])) return require('./matrix').parseMatrix(src, first[1]);
  if (first && PAGES[first[1]]) return require(PAGES[first[1]]).parse(src, first[1]);
  if (first && /Diagram/.test(first[1])) return require('./uml').parseClass(src);
  return parseNative(src);
}

// Conservative on purpose: anything that could be prose goes to the model instead.
function isDsl(src) {
  const ls = lines(src);
  if (!ls.length) return false;
  if (HEAD.test(ls[0])) return true;
  const bare = src.replace(/\|[^|]*\|/g, '');
  if (/[。；;]|如果|否則|然後|接著|之後|就/.test(bare) || /[>＞]\s*=?\s*\d/.test(bare)) return false;
  return ls.some((l) => split(l, ARROW).length > 1) && ls.every((l) => split(l, ARROW).length > 1 || /[{}]/.test(l) || !/[，,]/.test(l) || src.includes('{'));
}

Object.assign(module.exports, { parse, isDsl, erGraph, graph, lines, parseNative });
