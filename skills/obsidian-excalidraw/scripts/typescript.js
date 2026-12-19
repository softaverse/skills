// TypeScript classes / interfaces / enums → class diagram. A small scanner, not a compiler: it reads declarations, not bodies.
'use strict';
const fs = require('fs');
const path = require('path');
const { classGraph } = require('./uml');

const MAX = 25;
// blank out comments and string contents, keeping length
function clean(s) {
  return s.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g, (m) => (m[0] === '/' ? m.replace(/[^\n]/g, ' ') : m[0] + m.slice(1, -1).replace(/[^\n]/g, '_') + m[0]));
}
const CLOSE = { '{': '}', '(': ')', '[': ']', '<': '>' };
// index just after the bracket that closes s[i]
function skip(s, i) {
  const o = s[i], c = CLOSE[o];
  for (let d = 0; i < s.length; i++) { if (s[i] === o) d++; else if (s[i] === c && !(c === '>' && s[i - 1] === '=') && --d === 0) return i + 1; }
  return s.length;
}
// split at top level on any character of seps
function pieces(s, seps) {
  const out = []; let d = 0, at = 0;
  for (let i = 0; i < s.length; i++) {
    if ('{([<'.includes(s[i])) d++; else if ('})]'.includes(s[i]) || (s[i] === '>' && s[i - 1] !== '=')) d--;
    else if (d === 0 && seps.includes(s[i])) { out.push(s.slice(at, i)); at = i + 1; }
  }
  out.push(s.slice(at));
  return out.map((x) => x.trim()).filter(Boolean);
}
const noDecorators = (s) => { let m; while ((m = s.match(/(^|[\s,(])@[\w.]+\s*(\()?/))) { const a = m.index + m[1].length, b = m.index + m[0].length; s = s.slice(0, a) + s.slice(m[2] ? skip(s, b - 1) : b); } return s; };
const one = (s) => s.replace(/\s+/g, ' ').trim();
const VIS = { private: '-', protected: '#' };

function members(body) {
  const out = []; let i = 0;
  while (i < body.length) {
    // one member ends at ; or at the } of a method body, or at a newline outside brackets
    let j = i, sawParen = false, ended = false;
    for (; j < body.length; j++) {
      const c = body[j];
      if (c === '(' || c === '[' || c === '<') { if (c === '(') sawParen = true; j = skip(body, j) - 1; continue; }
      if (c === '{') { const after = skip(body, j), head = body.slice(i, j); if (sawParen && !/[:=|&]\s*$/.test(head)) { out.push(head); j = after; ended = true; break; } j = after - 1; continue; }
      if (c === ';') break;
      if (c === '\n' && /\S/.test(body.slice(i, j)) && !/[:=|&,(]\s*$/.test(body.slice(i, j)) && !/^\s*[|&=:.?]/.test(body.slice(j + 1)) && !/^\s*@[\w.]+\s*(\([\s\S]*\))?\s*$/.test(body.slice(i, j)) && !/^\s*(public|private|protected|readonly|static|abstract|async)\s*$/.test(body.slice(i, j))) break;
    }
    if (!ended) out.push(body.slice(i, j));
    i = ended ? j : j + 1;
  }
  return out.map((x) => one(noDecorators(x))).filter(Boolean);
}

function scan(src) {
  const s = clean(src), found = [], re = /\b(?:(abstract)\s+)?(class|interface|enum)\s+([A-Za-z_$][\w$]*)/g;
  let m;
  while ((m = re.exec(s))) {
    const open = (() => { for (let i = re.lastIndex; i < s.length; i++) { if (s[i] === '<') { i = skip(s, i) - 1; continue; } if (s[i] === '{') return i; if (s[i] === ';') return -1; } return -1; })();
    if (open < 0) continue;
    const end = skip(s, open), head = s.slice(re.lastIndex, open), raw = s.slice(open + 1, end - 1);
    const gen = head.match(/^\s*</) ? one(head.slice(0, skip(head, head.indexOf('<')))) : '', rest = head.slice(gen ? skip(head, head.indexOf('<')) : 0);
    const names = (k) => { const x = rest.match(new RegExp(`\\b${k}\\s+([\\s\\S]+?)(?=\\bimplements\\b|$)`)); return x ? pieces(x[1], ',').map((t) => t.replace(/[<(][\s\S]*$/, '').trim()) : []; };
    found.push({ kind: m[2], abstract: !!m[1], name: m[3], gen, ext: names('extends'), impl: names('implements'), raw });
    re.lastIndex = end;
  }
  return found;
}

function fromTypescript(files, title) {
  const decls = files.flatMap((f) => scan(fs.readFileSync(f, 'utf8'))), known = new Map(decls.map((d) => [d.name, d]));
  if (!decls.length) throw new Error('找不到 class、interface 或 enum');
  if (known.size > MAX) throw new Error(`有 ${known.size} 個類別，一張圖最多 ${MAX} 個，請指定更小的資料夾或檔案`);
  const t = classGraph(), links = new Map(), RANK = { compose: 3, associate: 2, depend: 1 };
  t.g.title = title;
  const uses = (type) => [...new Set((type || '').match(/[A-Za-z_$][\w$]*/g) || [])].filter((x) => known.has(x));
  const link = (a, b, rank, o = {}) => { const k = a + '>' + b, old = links.get(k); if (a !== b && (!old || RANK[old.rank] < RANK[rank])) links.set(k, { a, b, rank, ...o }); };
  for (const d of known.values()) {
    const n = t.cls(d.name);
    n.text = d.name + d.gen; n.stereo = d.kind === 'class' ? (d.abstract ? 'abstract' : '') : d.kind === 'enum' ? 'enumeration' : 'interface';
    if (d.kind === 'enum') { n.attrs = pieces(d.raw, ',').map((x) => one(x).split(/\s*=/)[0]); continue; }
    for (const raw of members(d.raw)) {
      const mod = raw.match(/^((?:(?:public|private|protected|readonly|static|abstract|async|override|declare|get|set)\s+)*)([\s\S]*)$/), mods = mod[1].trim().split(/\s+/), vis = VIS[mods.find((x) => VIS[x])] || (/^#/.test(mod[2]) ? '-' : '+');
      // send = async (to: string): Promise<void> => {…} is a method in all but name
      const rest = mod[2].replace(/^#/, '').replace(/^([\w$]+)\s*=\s*(?:async\s*)?(?=\()/, (x, name) => (/=>/.test(mod[2]) ? name : x)).replace(/\)(\s*:[^=]*)?\s*=>[\s\S]*$/, (x, ret) => (/^#?[\w$]+\s*=\s*(async\s*)?\(/.test(mod[2]) ? ')' + (ret || '') : x)), tag = mods.includes('static') ? ' {static}' : mods.includes('abstract') ? ' {abstract}' : '';
      const f = rest.match(/^([\w$]+)\s*(\?)?\s*(?:<[^(]*>)?\s*\(/);
      if (f && !mods.includes('get') && !mods.includes('set')) {
        const a = rest.indexOf('('), b = skip(rest, a), params = pieces(rest.slice(a + 1, b - 1), ','), ret = (rest.slice(b).match(/^\s*:\s*([\s\S]+)$/) || [])[1];
        const ps = params.map((p) => { const x = p.match(/^((?:(?:public|private|protected|readonly)\s+)*)(\.\.\.)?([\w$]+|[{[][\s\S]*?[}\]])(\?)?\s*(?::\s*([\s\S]*?))?(?:\s*=(?!>)[\s\S]*)?$/) || []; return { mods: (x[1] || '').trim(), name: /^[{[]/.test(x[3] || '') ? '{…}' : x[3] || p, opt: x[4] || '', type: one(x[5] || '') }; });
        if (f[1] === 'constructor') {
          for (const p of ps) {
            if (p.mods) { const v = VIS[(p.mods.match(/private|protected/) || [])[0]] || '+'; n.attrs.push(`${v}${p.name}${p.opt}: ${p.type}`); }
            for (const u of uses(p.type)) link(d.name, u, p.mods ? 'associate' : 'depend');
          }
          continue;
        }
        const r = ret && one(ret);
        n.ops.push(`${vis}${f[1]}(${ps.map((p) => p.name + p.opt + (p.type ? ': ' + p.type : '')).join(', ')})${r ? ': ' + r : ''}${tag}`);
        for (const u of [...ps.flatMap((p) => uses(p.type)), ...uses(r)]) link(d.name, u, 'depend');
        continue;
      }
      const p = rest.match(/^(\[[^\]]*\]|[\w$'"-]+)\s*([?!])?\s*(?:\(\s*\))?\s*(?::\s*([\s\S]+?))?(?:\s*=(?!>)\s*([\s\S]*))?$/);
      if (!p) continue;
      const type = one(p[3] || ''), made = !type && p[4] && ((p[4].match(/^new\s+([\w$]+(?:<[^(]*>)?)/) || [])[1] || (/^-?\d/.test(p[4]) ? 'number' : /^['"`]/.test(p[4]) ? 'string' : /^(true|false)\b/.test(p[4]) ? 'boolean' : '')), show = type || made || '';
      const line = `${vis}${p[1]}${p[2] === '?' ? '?' : ''}${show ? ': ' + show : ''}${tag}`;
      if (mods.includes('set') && n.attrs.some((x) => x.startsWith(vis + p[1]))) continue;
      n.attrs.push(line);
      const many = /\[\]|\b(Array|ReadonlyArray|Set|Map|Record|Collection)</.test(show);
      for (const u of uses(show)) link(d.name, u, 'associate', known.get(u).kind === 'enum' ? {} : { cardB: many ? '0..*' : p[2] === '?' || /\b(null|undefined)\b/.test(type) ? '0..1' : '1' });
    }
    // long signatures would make very wide boxes
    for (const k of ['attrs', 'ops']) n[k] = n[k].map((x) => { const [, body, tag] = x.match(/^(.*?)( \{(?:static|abstract)\})?$/s); return (body.length > 64 ? body.slice(0, 62) + '…' : body) + (tag || ''); });
  }
  for (const d of known.values()) {
    const up = (name, dashed) => { const p = t.cls(name); if (!known.has(name)) p.stereo = 'external'; t.rel(p, '<|', dashed, '', t.cls(d.name)); links.delete(d.name + '>' + name); };
    d.ext.forEach((x) => up(x, false)); d.impl.forEach((x) => up(x, true));
  }
  for (const l of links.values()) t.rel(t.cls(l.a), '', l.rank === 'depend', '>', t.cls(l.b), { cardB: l.cardB });
  return t.done();
}

const SKIP = /\.(spec|test|d|stories|e2e-spec)\.tsx?$/;
function tsFiles(p) {
  if (!fs.statSync(p).isDirectory()) return /\.tsx?$/.test(p) ? [p] : [];
  const out = [];
  (function walk(d, depth) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.') || /^(node_modules|dist|build|coverage)$/.test(e.name)) continue;
      const f = path.join(d, e.name);
      if (e.isDirectory()) { if (depth < 6) walk(f, depth + 1); } else if (/\.tsx?$/.test(e.name) && !SKIP.test(e.name)) out.push(f);
      if (out.length > 300) throw new Error('檔案太多，請指定更小的資料夾');
    }
  })(p, 0);
  return out;
}
module.exports = { fromTypescript, tsFiles };
