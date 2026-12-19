// Test pyramid: one layer per line, top first. Percentages, an upside-down shape and missing layers are worked out here.
'use strict';
const { lines } = require('./dsl');
const { measure, wrap } = require('./lib');

const KNOWN = [[/單元|unit/i, 0, '單元測試'], [/元件|組件|component/i, 1], [/整合|integration|API|契約|contract|服務/i, 2, '整合測試'], [/E2E|端對端|端到端|end.to.end|\bUI\b|介面/i, 4, 'E2E 測試'], [/手動|人工|探索|manual/i, 5]];
const COLORS = [['#2f9e44', '#d3f9d8'], ['#1971c2', '#d0ebff'], ['#e67700', '#fff3bf'], ['#c92a2a', '#ffe3e3'], ['#5f3dc4', '#e5dbff'], ['#0c8599', '#c5f6fa']];
const LH = 92, FS = 16;

function parse(src) {
  const g = { kind: 'pyramid', title: '', nodes: [], edges: [], groups: [], notes: [], alerts: [], unit: ['層', '層有數量'] };
  let rows = [];
  for (const l of lines(src)) {
    let m;
    if ((m = l.match(/^(?:testPyramid|title)\s*(.*)$/))) { g.title = m[1] || g.title; continue; }
    if ((m = l.match(/^#(!)?\s*(.+)$/))) { (m[1] ? g.alerts : g.notes).push(m[2]); continue; }
    const [text, count = '', tool = '', what = ''] = l.replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
    if (/^(層|層級|測試|名稱)$/.test(text) || /^[-: ]+$/.test(text)) continue;
    rows.push({ text, count, tool, what, n: /^\D*[\d,]+(\.\d+)?\D*$/.test(count) ? parseFloat(count.replace(/[^\d.]/g, '')) : null, pct: /%|％/.test(count), k: KNOWN.find(([re]) => re.test(text)) });
  }
  if (rows.length < 2) throw new Error('測試金字塔至少要有兩層');
  // written bottom first? turn it over
  if (rows.every((r) => r.k) && rows[0].k[1] < rows[rows.length - 1].k[1]) rows = rows.reverse();
  const num = rows.every((r) => r.n != null && !r.pct), total = num ? rows.reduce((s, r) => s + r.n, 0) : 0;
  for (let i = 0; i + 1 < rows.length; i++) { const a = rows[i], b = rows[i + 1]; if (a.n != null && b.n != null && a.pct === b.pct && a.n > b.n) g.alerts.push(`「${a.text}」（${a.count}）比下面的「${b.text}」（${b.count}）多，是倒過來的金字塔`); }
  for (const [, , label] of KNOWN.filter((k) => k[2])) if (!rows.some((r) => r.k && r.k[2] === label)) g.alerts.push(`沒有提到${label}`);
  if (rows.every((r) => !r.count)) g.notes.push('沒有說數量，寬度只表示「下面應該比較多」');
  else if (total) g.notes.push(`共 ${total.toLocaleString('en-US')} 個測試`);
  g.notes.push('理想的比例：下面多而快，上面少而慢');
  g.nodes = rows; g.size = [rows.length, rows.filter((r) => r.count).length];
  rows.forEach((r, i) => {
    r.id = 'n' + i; r.name = wrap(r.text, 9);
    const c = r.count && !/[^\d,.]/.test(r.count) ? `${r.count} 個` : r.count;
    r.side = [c && `${c}${total ? `（${Math.round((r.n / total) * 100)}%）` : ''}`, r.tool && `工具：${r.tool}`, r.what && wrap(`測什麼：${r.what}`, 24)].filter(Boolean).join('\n');
  });
  g.layout = () => layout(g);
  g.check = () => ({});
  g.build = (S, ox, oy, fid) => build(S, g, ox, oy, fid);
  return g;
}

function layout(g) {
  const R = g.nodes;
  R.forEach((r) => { r.z = measure(r.name, 20); r.sz = r.side ? measure(r.side, FS) : { w: 0, h: 0 }; r.h = Math.max(LH, r.sz.h + 20, r.z.h + 30); });
  // straight sides; every layer is wide enough for its name at its narrow end
  const H = R.reduce((s, r) => s + r.h, 0);
  let y = 0, top = 130, slope = 520 / H;
  for (const r of R) { r.y = y; top = Math.max(top, r.z.w + 30 - slope * y); y += r.h; }
  const width = (at) => top + slope * at;
  g.W = width(H); g.H = H;
  for (const r of R) { r.w0 = width(r.y); r.w1 = width(r.y + r.h); }
}

function build(S, g, ox, oy, fid) {
  const cx = ox + g.W / 2, n = g.nodes.length;
  g.nodes.forEach((r, i) => {
    const at = S.els.length, y = oy + r.y + 3, h = r.h - 6, [color, bg] = COLORS[(n - 1 - i) % COLORS.length];
    const p = [[cx - r.w0 / 2, y], [cx + r.w0 / 2, y], [cx + r.w1 / 2, y + h], [cx - r.w1 / 2, y + h]];
    const e = S.line([...p, p[0]], { color, frameId: fid }); e.backgroundColor = bg;
    S.box(r.name, cx - r.w0 / 2, y, r.w0, h, { stroke: 'transparent', square: true, fontSize: 20, frameId: fid });
    for (const x of S.els.slice(at)) x.groupIds = ['sym-' + e.id];
    if (!r.side) return;
    const my = y + h / 2, sx = cx + g.W / 2 + 50;
    S.line([[cx + (r.w0 + r.w1) / 4 + 6, my], [sx - 10, my]], { color: '#adb5bd', dashed: true, frameId: fid });
    S.text(r.side, sx, my - r.sz.h / 2, { fontSize: FS, frameId: fid });
  });
  return { bottom: g.H };
}
module.exports = { parse };
