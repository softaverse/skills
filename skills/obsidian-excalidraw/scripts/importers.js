// Source files → graph, no model involved: SQL DDL, Prisma schema, docker-compose.
'use strict';
const fs = require('fs');
const path = require('path');
const { erGraph } = require('./dsl');

const unq = (s) => s.replace(/["`[\]]/g, '').split('.').pop();

// split on top-level commas (ignores commas inside parentheses and quotes)
function splitTop(s) {
  const out = []; let depth = 0, cur = '', q = null;
  for (const c of s) {
    if (q) { if (c === q) q = null; } else if (c === "'" || c === '"' || c === '`') q = c;
    else if (c === '(') depth++; else if (c === ')') depth--;
    if (c === ',' && !depth && !q) { out.push(cur); cur = ''; } else cur += c;
  }
  if (cur.trim()) out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

function sqlDefault(rest) {
  if (/AUTO_INCREMENT|GENERATED\s+\w+(\s+BY\s+DEFAULT)?\s+AS\s+IDENTITY|^\s*(BIG|SMALL)?SERIAL/i.test(rest)) return '自動遞增';
  const m = rest.match(/\bDEFAULT\s+('(?:[^']|'')*'|[\w.]+(?:\([^)]*\))?|\([^)]*\))/i);
  return m ? m[1] : undefined;
}

function fromSql(src, title) {
  const t = erGraph(); t.g.title = title;
  const sql = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--[^\n]*/g, '');
  const cols = (s) => s.split(',').map((c) => unq(c.trim()));
  const fks = [];
  const refCols = (s) => (s ? cols(s) : []);
  const head = /CREATE\s+(?:TEMP(?:ORARY)?\s+|UNLOGGED\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([^\s(]+)\s*\(/gi;
  let m;
  while ((m = head.exec(sql))) {
    let i = head.lastIndex, d = 1, q = null;
    for (; i < sql.length && d; i++) { const c = sql[i]; if (q) { if (c === q) q = null; } else if (c === "'") q = c; else if (c === '(') d++; else if (c === ')') d--; }
    if (d) throw new Error(`資料表 ${m[1]} 的括號沒有結束`);
    const name = unq(m[1]), tb = t.table(name), uq = new Set();
    for (const part of splitTop(sql.slice(head.lastIndex, i - 1))) {
      const p = part.replace(/^CONSTRAINT\s+\S+\s+/i, '');
      let k;
      if ((k = p.match(/^PRIMARY\s+KEY[^(]*\(([^)]*)\)/i))) { for (const c of cols(k[1])) { const f = tb.fields.find((x) => x.name === c); if (f) f.pk = true; } if (cols(k[1]).length === 1) uq.add(cols(k[1])[0]); continue; }
      if ((k = p.match(/^FOREIGN\s+KEY[^(]*\(([^)]*)\)\s*REFERENCES\s+([^\s(]+)\s*(?:\(([^)]*)\))?/i))) { fks.push([name, cols(k[1]), unq(k[2]), refCols(k[3])]); continue; }
      if ((k = p.match(/^UNIQUE[^(]*\(([^)]*)\)/i))) { if (cols(k[1]).length === 1) uq.add(cols(k[1])[0]); continue; }
      if (/^(KEY|INDEX|CHECK|EXCLUDE|FULLTEXT|SPATIAL|LIKE)\b/i.test(p)) continue;
      const c = part.match(/^("[^"]+"|`[^`]+`|\[[^\]]+\]|\S+)\s*([\s\S]*)$/);
      const type = (c[2].match(/^[A-Za-z_]+(?:\s+(?:varying|precision))?(?:\s*\([^)]*\))?(?:\[\])?/i) || [''])[0].toLowerCase();
      const f = { name: unq(c[1]), type, pk: /PRIMARY\s+KEY/i.test(c[2]), fk: false, def: sqlDefault(c[2]), opt: !/NOT\s+NULL|PRIMARY\s+KEY/i.test(c[2]) };
      tb.fields.push(f);
      if (f.pk || /\bUNIQUE\b/i.test(c[2])) uq.add(f.name);
      const r = c[2].match(/REFERENCES\s+([^\s(]+)\s*(?:\(([^)]*)\))?/i);
      if (r) fks.push([name, [f.name], unq(r[1]), refCols(r[2])]);
    }
    tb.uq = uq;
    for (const f of tb.fields) f.uq = uq.has(f.name);
    head.lastIndex = i;
  }
  const alter = /ALTER\s+TABLE\s+(?:ONLY\s+)?(?:IF\s+EXISTS\s+)?([^\s]+)\s+ADD\s+(?:CONSTRAINT\s+\S+\s+)?FOREIGN\s+KEY\s*\(([^)]*)\)\s*REFERENCES\s+([^\s(]+)\s*(?:\(([^)]*)\))?/gi;
  while ((m = alter.exec(sql))) fks.push([unq(m[1]), cols(m[2]), unq(m[3]), refCols(m[4])]);
  for (const [from, cs, to, refs] of fks) {
    const tb = t.table(from);
    tb.fields.forEach((f) => { const k = cs.indexOf(f.name); if (k >= 0) { f.fk = true; f.ref = refs[k] ? `${to}.${refs[k]}` : to; } });
    t.rel(to, from, 'one', cs.length === 1 && tb.uq && tb.uq.has(cs[0]) ? 'zero_one' : 'zero_many', cs.join(', '));
  }
  return t.done();
}

function prismaDefault(rest) {
  const m = rest.match(/@default\(((?:[^()]|\([^()]*\))*)\)/);
  return m ? (m[1] === 'autoincrement()' ? '自動遞增' : m[1]) : /@updatedAt/.test(rest) ? '更新時間' : undefined;
}

function fromPrisma(src, title) {
  const t = erGraph(); t.g.title = title;
  const text = src.replace(/\/\/[^\n]*/g, '');
  const models = [...text.matchAll(/^\s*model\s+(\w+)\s*\{([\s\S]*?)^\s*\}/gm)];
  const names = new Set(models.map((m) => m[1]));
  for (const [, name] of models) t.table(name);
  for (const [, name, body] of models) {
    const tb = t.table(name), fks = [], uq = new Set();
    const idLine = body.match(/@@id\(\s*(?:fields:\s*)?\[([^\]]*)\]/);
    const ids = idLine ? idLine[1].split(',').map((s) => s.trim()) : [];
    for (const raw of body.split('\n')) {
      const m = raw.trim().match(/^(\w+)\s+(\w+)(\[\])?(\?)?(.*)$/);
      if (!m) continue;
      const [, f, type, list, opt, rest] = m;
      if (names.has(type)) {
        const r = rest.match(/@relation\([^)]*fields:\s*\[([^\]]*)\]/);
        const refs = rest.match(/references:\s*\[([^\]]*)\]/);
        if (r) fks.push([r[1].split(',').map((s) => s.trim()), type, refs ? refs[1].split(',').map((s) => s.trim()) : []]);
        continue;
      }
      if (/@id\b|@unique\b/.test(rest)) uq.add(f);
      tb.fields.push({ name: f, type: type + (list || '') + (opt || ''), pk: /@id\b/.test(rest) || ids.includes(f), fk: false, uq: /@unique\b/.test(rest), def: prismaDefault(rest) });
    }
    for (const [cs, to, refs] of fks) {
      tb.fields.forEach((f) => { const k = cs.indexOf(f.name); if (k >= 0) { f.fk = true; f.ref = refs[k] ? `${to}.${refs[k]}` : to; } });
      const optional = tb.fields.some((f) => cs.includes(f.name) && f.type.endsWith('?'));
      t.rel(to, name, optional ? 'zero_one' : 'one', cs.length === 1 && uq.has(cs[0]) ? 'zero_one' : 'zero_many', cs.join(', '));
    }
  }
  return t.done();
}

const KIND = [[/postgres|mysql|mariadb|mongo|redis|valkey|elastic|opensearch|clickhouse|qdrant|minio|memcached|cassandra|mssql|influx/i, 'datastore'], [/kafka|rabbit|nats|redpanda|zookeeper|activemq/i, 'queue'], [/nginx|traefik|caddy|haproxy|envoy|kong/i, 'system']];
function fromCompose(src, title) {
  const doc = require('yaml').parse(src, { merge: true });
  if (doc && doc.jobs && (doc.on !== undefined || doc[true] !== undefined)) return require('./workflow').fromWorkflow(doc, title);
  if (!doc || !doc.services) throw new Error('看不懂這個 YAML，目前支援 docker-compose 和 GitHub Actions workflow');
  const names = Object.keys(doc.services);
  if (!names.length) throw new Error('沒有任何 service');
  const g = { kind: 'flow', dir: 'LR', title: doc.name || title, groups: [], edges: [], nodes: [], notes: [], alerts: [] };
  const id = Object.fromEntries(names.map((n, i) => [n, 'n' + i]));
  const netsOf = (n) => { const s = doc.services[n] || {}; return !s.networks ? [] : Array.isArray(s.networks) ? s.networks : Object.keys(s.networks); };
  const groups = {}, deps = {}, conns = {};
  for (const n of names) {
    const s = doc.services[n] || {}, nets = [...netsOf(n)].sort(), key = nets.join(' + ');
    if (key && !groups[key]) { groups[key] = 'g' + g.groups.length; g.groups.push({ id: groups[key], label: '網路 ' + key, parent: null }); }
    const image = String(s.image || ''), build = typeof s.build === 'object' ? s.build && s.build.context : s.build;
    const kind = KIND.find(([re]) => re.test(image || n));
    g.nodes.push({ id: id[n], text: [n, image && image.split('/').pop(), build && 'build ' + build].filter(Boolean).join('\n'), style: kind ? kind[1] : 'service', group: groups[key] || null });
    const ports = (s.ports || []).map((p) => (typeof p === 'object' ? p.published && `${p.published}:${p.target}` : String(p).split('/')[0].split(':').slice(-2).join(':'))).filter((p) => p && p.includes(':'));
    if (ports.length) {
      if (!g.nodes.some((x) => x.id === 'host')) g.nodes.unshift({ id: 'host', text: '主機', style: 'external', group: null });
      g.edges.push({ from: 'host', to: id[n], label: '埠 ' + ports.join(', ') });
    }
    const dep = s.depends_on || [];
    deps[n] = {};
    for (const d of Array.isArray(dep) ? dep : Object.keys(dep)) if (id[d]) deps[n][d] = (dep[d] && dep[d].condition === 'service_healthy' && '等健康檢查') || '';
    // connection strings: http://api:3000, postgres://u:p@db:5432, DB_HOST=db — only the variable name is shown
    const env = s.environment || {};
    conns[n] = {};
    for (const [k, v] of Array.isArray(env) ? env.map((e) => String(e).split(/=(.*)/s)) : Object.entries(env))
      for (const o of names) if (o !== n && (String(v) === o || new RegExp(`(?:^|//|@|,)${o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:\\d`).test(String(v ?? '')))) (conns[n][o] = conns[n][o] || []).push(k);
  }
  for (const n of names) {
    for (const [d, label] of Object.entries(deps[n])) g.edges.push({ from: id[n], to: id[d], label: label || undefined });
    for (const [o, ks] of Object.entries(conns[n])) g.edges.push({ from: id[n], to: id[o], label: ks.join(', '), dashed: true });
  }
  if (Object.values(conns).some((c) => Object.keys(c).length)) g.notes.push('實線：depends_on（啟動順序），箭頭指向被依賴的服務', '虛線：環境變數裡的連線位址');
  // things a reviewer would point out, derived from the file
  const uses = (a) => new Set([...Object.keys(deps[a]), ...Object.keys(conns[a])]);
  for (const n of names) {
    for (const o of Object.keys(conns[n])) if (!(o in deps[n]) && !(n in deps[o])) g.alerts.push(`${n} 會連 ${o}，但 depends_on 沒有列出，不保證 ${o} 先啟動`);
    for (const o of uses(n)) {
      if (names.indexOf(o) > names.indexOf(n) && uses(o).has(n)) g.alerts.push(`${n} 和 ${o} 互相依賴，先啟動的一方可能連不到另一方`);
      const a = netsOf(n), b = netsOf(o);
      if ((a.length || b.length) && !a.some((x) => b.includes(x))) g.alerts.push(`${n} 和 ${o} 沒有共同的網路，連不到`);
    }
  }
  return g;
}

const EXT = { '.sql': fromSql, '.prisma': fromPrisma, '.yml': fromCompose, '.yaml': fromCompose };
const isTs = (p) => /\.tsx?$/.test(p) || (fs.existsSync(p) && fs.statSync(p).isDirectory());
const canImport = (p) => !!EXT[path.extname(p).toLowerCase()] || isTs(p);
function importFile(p) {
  const base = path.basename(p);
  if (/\.github(\/workflows)?\/?$/.test(p)) { // a folder of workflows: one drawing each, so the user picks
    const dir = /workflows\/?$/.test(p) ? p : path.join(p, 'workflows'), all = fs.readdirSync(dir).filter((f) => /\.ya?ml$/.test(f));
    if (all.length !== 1) throw new Error(`一次畫一個 workflow，請指定檔名：${all.slice(0, 12).join('、')}`);
    return importFile(path.join(dir, all[0]));
  }
  if (isTs(p)) { const t = require('./typescript'); return t.fromTypescript(t.tsFiles(p), base); }
  return EXT[path.extname(p).toLowerCase()](fs.readFileSync(p, 'utf8'), base);
}
module.exports = { importFile, canImport, fromSql, fromPrisma, fromCompose };
