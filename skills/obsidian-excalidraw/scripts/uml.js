// Class / object / profile and state diagrams: Mermaid text → graph for draw.js.
'use strict';
const { graph, lines } = require('./dsl');
const { wrap } = require('./lib');

const unquote = (s) => s.trim().replace(/^["`](.*)["`]$/s, '$1');
const generic = (s) => s.replace(/~([^~]+)~/g, '<$1>');
// lines every diagram type understands; returns true when consumed
function common(g, l) {
  let m;
  if ((m = l.match(/^title:?\s+(.+)$/))) g.title = m[1];
  else if ((m = l.match(/^direction\s+(LR|RL|TB|TD|BT)$/))) g.dir = /^[LR]/.test(m[1]) ? 'LR' : 'TB';
  else if ((m = l.match(/^#(!)?\s*(.+)$/))) (m[1] ? g.alerts : g.notes).push(m[2]);
  else return /^(classDef|cssClass|style|click|link|callback|hide|accTitle|accDescr)\b/.test(l);
  return true;
}

// ---------------------------------------------------------------- class, object, profile

const REL_TEXT = { inherit: '空心三角＋實線：繼承', realize: '空心三角＋虛線：實作介面', extend: '實心三角：擴充（stereotype 套用到 metaclass）', compose: '實心菱形：組合（整體消失，部分也消失）', aggregate: '空心菱形：聚合（部分可以獨立存在）', associate: '實線箭頭：關聯', depend: '虛線箭頭：依賴（只是用到）' };

// Shared builder, also used by the TypeScript importer. Edges run whole → part and parent → child, so parents end up on top.
function classGraph(kind = 'class') {
  const { g, node, done } = graph();
  Object.assign(g, { kind, cards: true, dir: 'TB', unit: [kind === 'object' ? '個物件' : '個類別', '條關係'], rels: new Set() });
  const cls = (name, group) => {
    const n = node(name, { style: 'entity', group });
    if (!n.attrs) Object.assign(n, { attrs: [], ops: [], stereo: '' });
    return n;
  };
  const member = (n, raw) => {
    const st = raw.match(/^<<(.+)>>$/);
    if (st) { n.stereo = st[1]; return; }
    const t = generic(raw.trim().replace(/;$/, '')).replace(/\)\s*([*$])(.*)$/, (_, c, ret) => `)${ret}${c === '$' ? ' {static}' : ' {abstract}'}`).replace(/([^\s*$])([$*])$/, (_, a, c) => a + (c === '$' ? ' {static}' : ' {abstract}'));
    if (t) (/\(/.test(t) && !/^[^(]*=/.test(t) ? n.ops : n.attrs).push(t);
  };
  // left / right: symbol next to a / b
  const rel = (a, left, dashed, right, b, { label, cardA, cardB } = {}) => {
    if (/[|*o]/.test(right) || (right !== '>' && left === '<')) { [a, b, left, right, cardA, cardB] = [b, a, right, left, cardB, cardA]; }
    const tri = /\|/.test(left), name = tri ? (g.kind === 'profile' && !dashed ? 'extend' : dashed ? 'realize' : 'inherit') : left === '*' ? 'compose' : left === 'o' ? 'aggregate' : right || left ? (dashed ? 'depend' : 'associate') : null;
    if (name) g.rels.add(name);
    g.edges.push({
      from: a.id, to: b.id, label: label || undefined, dashed, cardFrom: cardA, cardTo: cardB,
      startHead: tri ? (name === 'extend' ? 'triangle' : 'triangle_outline') : left === '*' ? 'diamond' : left === 'o' ? 'diamond_outline' : left ? 'arrow' : null,
      endHead: right ? 'arrow' : null,
    });
  };
  return { g, cls, member, rel, done: () => { g.notes.push(...Object.keys(REL_TEXT).filter((k) => g.rels.has(k)).map((k) => REL_TEXT[k])); return done(); } };
}

const REL = /^(.+?)\s*("[^"]*")?\s*(<\||\*|(?<=[\s"])o|<)?(--|\.\.)(\|>|\*|o(?=[\s"])|>)?\s*("[^"]*")?\s*(.+?)\s*(?::\s*(.+))?$/;
function parseClass(src) {
  const ls = lines(src), kind = ls[0].match(/^(class|object|profile)/)[1];
  const { g, cls, member, rel, done } = classGraph(kind);
  const stack = [], top = () => stack[stack.length - 1];
  const find = (raw) => cls(unquote(raw.replace(/:::\w+$/, '').replace(/~[^~]+~/, '')), top());
  for (let i = 1; i < ls.length; i++) {
    const l = ls[i];
    let m;
    if (common(g, l)) continue;
    if (l === '}') { if (!stack.length) throw new Error('多了一個 }'); stack.pop(); continue; }
    if ((m = l.match(/^(?:namespace|package)\s+(.+?)\s*\{$/))) { const id = 'g' + g.groups.length; g.groups.push({ id, label: unquote(m[1]), parent: top() || null }); stack.push(id); continue; }
    if ((m = l.match(/^note\s+(?:for\s+(\S+)\s+)?"(.+)"$/))) {
      const n = cls('note' + i, top()); delete n.attrs; n.style = 'note'; n.text = m[2].replace(/\\n/g, '\n');
      if (m[1]) g.edges.push({ from: find(m[1]).id, to: n.id, dashed: true, startHead: null, endHead: null });
      continue;
    }
    if ((m = l.match(/^(?:class|object)\s+([^{]+?)\s*(?:\{(.*?)(\})?)?$/))) {
      let head = m[1], stereo = '';
      head = head.replace(/\s*<<(.+?)>>\s*/, (_, s) => { stereo = s; return ''; });
      const obj = kind === 'object' && head.match(/^(\S+)\s*:\s*(.+)$/), lab = head.match(/^(\S+?)\s*\[(.+)\]$/);
      const n = find(obj ? obj[1] : lab ? lab[1] : head);
      n.text = obj ? `${obj[1]} : ${obj[2]}` : lab ? unquote(lab[2]) : generic(unquote(head.replace(/:::\w+$/, '')));
      if (stereo) n.stereo = stereo;
      if (m[2]) m[2].split(';').forEach((x) => member(n, x));
      if (l.includes('{') && !m[3]) { for (i++; i < ls.length && ls[i] !== '}'; i++) member(n, ls[i]); if (i >= ls.length) throw new Error(`「${n.text}」少了 }`); }
      continue;
    }
    if ((m = l.match(/^<<(.+)>>\s+(.+)$/))) { find(m[2]).stereo = m[1]; continue; }
    if ((m = l.match(REL))) { rel(find(m[1]), m[3] || '', m[4] === '..', m[5] || '', find(m[7]), { label: m[8], cardA: m[2] && unquote(m[2]), cardB: m[6] && unquote(m[6]) }); continue; }
    if ((m = l.match(/^(\S+)\s*:\s*(.+)$/))) { member(find(m[1]), m[2]); continue; }
    throw new Error(`看不懂這一行：${l}`);
  }
  if (stack.length) throw new Error('少了一個 }');
  return done();
}

// ---------------------------------------------------------------- state machine

const BAD = /取消|失敗|拒絕|駁回|逾[期時]|錯誤|異常|停權|鎖定|作廢/, GOOD = /完成|成功|送達|結案|通過|啟用/;
function parseState(src) {
  const { g, node, done } = graph(), ls = lines(src);
  Object.assign(g, { kind: 'state', dir: 'TB', unit: ['個狀態', '個轉換'] });
  const composite = new Map(), alias = new Map(), stack = [], top = () => stack[stack.length - 1];
  for (const l of ls) { const m = l.match(/^state\s+(?:"(.+?)"\s+as\s+)?(.+?)\s*\{$/); if (m) composite.set(unquote(m[2]), null); }
  const open = (label, o) => { const x = { id: 'g' + g.groups.length, label, parent: top() || null, ...o }; g.groups.push(x); return x; };
  const ref = (raw, isFrom, other = '') => {
    const k = unquote(raw.replace(/:::\w+$/, ''));
    if (k === '[*]') {
      const n = node(`${top() || ''}[*]${isFrom ? 's' : 'e' + other}`, { style: isFrom ? 'initial' : 'final', group: top() });
      n.text = ''; n.size = isFrom ? 24 : 30; return n.id;
    }
    if (composite.has(k)) return '@' + k;
    const n = node(k, { group: top() });
    if (alias.has(k)) n.text = alias.get(k);
    return n.id;
  };
  for (let i = 1; i < ls.length; i++) {
    const l = ls[i];
    let m;
    if (common(g, l)) continue;
    if (l === '}') {
      if (!stack.length) throw new Error('多了一個 }');
      if (g.groups.find((x) => x.id === top()).region) stack.pop();
      stack.pop(); continue;
    }
    if (l === '--') { // concurrent regions: what came before moves into its own box
      const cur = g.groups.find((x) => x.id === top());
      if (!cur) throw new Error('-- 只能用在複合狀態裡');
      if (cur.region) stack.pop();
      else { const r = open('', { region: true }); for (const n of done.nodes()) if (n.group === cur.id) n.group = r.id; for (const x of g.groups) if (x !== r && x.parent === cur.id) x.parent = r.id; }
      stack.push(open('', { region: true }).id); continue;
    }
    if ((m = l.match(/^state\s+(?:"(.+?)"\s+as\s+)?(.+?)\s*\{$/))) { const k = unquote(m[2]), x = open(m[1] || alias.get(k) || k, { solid: true }); composite.set(k, x.id); stack.push(x.id); continue; }
    if ((m = l.match(/^state\s+(\S+)\s+<<(choice|fork|join)>>$/))) {
      const n = node(m[1], { group: top(), style: m[2] === 'choice' ? 'choice' : 'bar' });
      n.text = ''; n.size = m[2] === 'choice' ? 44 : 'bar'; continue;
    }
    if ((m = l.match(/^state\s+"(.+?)"\s+as\s+(\S+)$/))) { alias.set(m[2], m[1]); ref(m[2]); continue; }
    if ((m = l.match(/^state\s+(.+)$/))) { ref(m[1]); continue; }
    if ((m = l.match(/^note\s+(?:left|right)\s+of\s+(.+?)(?:\s*:\s*(.+))?$/))) {
      const text = m[2] ? [m[2]] : [];
      if (!m[2]) for (i++; i < ls.length && ls[i] !== 'end note'; i++) text.push(ls[i]);
      const n = node('note' + i, { group: top(), style: 'note' }); n.text = text.join('\n');
      g.edges.push({ from: ref(m[1]), to: n.id, dashed: true, startHead: null, endHead: null }); continue;
    }
    if ((m = l.match(/^(.+?)\s*-->\s*([^:]+?)\s*(?::\s*(.+))?$/))) { g.edges.push({ from: ref(m[1], true), to: ref(m[2], false, m[1]), label: m[3] && wrap(m[3].replace(/\\n/g, '\n'), 13) }); continue; }
    if ((m = l.match(/^(\S+)\s*:\s*(.+)$/))) {
      // first plain description names the state; entry / do / exit lines become its inner compartment
      const id = ref(m[1]), n = done.nodes().find((x) => x.id === id);
      if (!n) continue;
      if (/^(entry|do|exit|進入|執行中?|離開)\b|\/|／/.test(m[2])) (n.ops = n.ops || []).push(m[2]); else n.text = m[2];
      continue;
    }
    if (/^\S+$/.test(l)) { ref(l); continue; }
    throw new Error(`看不懂這一行：${l}`);
  }
  if (stack.length) throw new Error('少了一個 }');
  for (const e of g.edges) for (const k of ['from', 'to']) if (e[k][0] === '@') e[k] = composite.get(e[k].slice(1));
  for (const n of done.nodes()) {
    if (n.style) continue;
    const ends = g.edges.filter((e) => e.from === n.id).every((e) => { const t = done.nodes().find((x) => x.id === e.to); return t && t.style === 'final'; });
    n.style = BAD.test(n.text) ? 'warning' : ends && GOOD.test(n.text) ? 'success' : 'state';
  }
  for (const n of done.nodes()) if (n.ops) Object.assign(n, { attrs: [], stereo: '', round: true });
  return done();
}

module.exports = { parseClass, parseState, classGraph, common };
