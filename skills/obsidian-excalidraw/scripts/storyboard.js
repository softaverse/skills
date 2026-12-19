// Storyboard: numbered panels with stick figures, phones, computers, things and speech, caption and shot data below.
'use strict';
const { measure, wrap } = require('./lib');

const W = 340, FIG = 128, GX = 34, GY = 44;
const INK = '#1e1e1e', SOFT = '#f1f3f5';
const MOOD = [[/生氣|憤怒|不爽|抓狂/, 'angry'], [/累|難過|失望|煩|擔心|緊張|焦慮|沮喪|不滿|不耐|哭|苦惱|痛/, 'sad'], [/開心|高興|滿意|笑|興奮|滿足|放心|快樂/, 'happy'], [/驚|嚇|意外/, 'wow']];

function parse(src) {
  const g = { kind: 'storyboard', title: '', nodes: [], edges: [], groups: [], notes: [], alerts: [], unit: ['格', '句台詞'] };
  const toks = src.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('```') && !l.startsWith('%%')).flatMap((l) => (/^storyBoard|^title|^#/.test(l) ? [l] : l.replace(/([{}])/g, '\n$1\n').split('\n').map((x) => x.trim()).filter(Boolean)));
  let p = null;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]; let m;
    if ((m = t.match(/^(?:storyBoard|title)\s*(.*)$/))) { g.title = m[1] || g.title; continue; }
    if ((m = t.match(/^#(!)?\s*(.+)$/))) { (m[1] ? g.alerts : g.notes).push(m[2]); continue; }
    if (t === '}') { p = null; continue; }
    if (toks[i + 1] === '{') { p = { id: 'n' + g.nodes.length, text: t.replace(/^格\s*\d*[\s:：.、]*/, '').trim(), things: [], says: [], scene: '', meta: [] }; g.nodes.push(p); i++; continue; }
    if (!p) throw new Error(`「${t}」要寫在某一格的 { } 裡`);
    m = t.match(/^(\S+?)(?:\s+(.*))?$/); const k = m[1], rest = (m[2] || '').trim();
    if (k === '場景') p.scene = rest;
    else if (k === '人') { const [name, ...mood] = rest.split(/\s+/); p.things.push({ k: 'person', text: name || '', mood: (MOOD.find(([re]) => re.test(mood.join(' '))) || [0, 'calm'])[1] }); }
    else if (k === '手機' || k === '電腦') p.things.push({ k: k === '手機' ? 'phone' : 'pc', text: rest });
    else if (k === '物') p.things.push({ k: /手機|平板/.test(rest) ? 'phone' : /電腦|螢幕|筆電|電視/.test(rest) ? 'pc' : 'thing', text: rest });
    else if (k === '台詞' || k === '旁白') { const q = k === '台詞' && rest.match(/^([^：:]{1,10})[：:]\s*(.+)$/); if (rest) p.says.push({ who: q ? q[1].trim() : '', text: (q ? q[2] : rest).replace(/^[「"]|[」"]$/g, '') }); }
    else if (k === '秒數') { if (rest) { p.sec = parseFloat(rest.replace(/[^\d.]/g, '')) || 0; p.meta.push(`⏱ ${/^\d+(\.\d+)?$/.test(rest) ? rest + ' 秒' : rest}`); } } else if (k === '鏡頭') { if (rest) p.meta.push(`🎥 ${rest}`); } else p.things.push({ k: 'thing', text: t });
  }
  if (!g.nodes.length) throw new Error('故事板要有至少一格');
  for (const q of g.nodes) if (!q.things.length && !q.says.length) g.alerts.push(`「${q.text}」沒說畫面上有什麼`);
  const secs = g.nodes.filter((q) => q.sec);
  if (secs.length === g.nodes.length) g.notes.push(`全長 ${Math.round(secs.reduce((s, q) => s + q.sec, 0) * 10) / 10} 秒`);
  else if (secs.length) g.alerts.push(`第 ${g.nodes.map((q, i) => (q.sec ? 0 : i + 1)).filter(Boolean).join('、')} 格沒說幾秒`);
  g.size = [g.nodes.length, g.nodes.reduce((s, q) => s + q.says.length, 0)];
  g.layout = () => layout(g);
  g.check = () => ({});
  g.build = (S, ox, oy, fid) => build(S, g, ox, oy, fid);
  return g;
}

function layout(g) {
  const N = g.nodes.length, PER = N === 5 || N === 6 || N === 9 ? 3 : 4; // no lonely last panel
  g.nodes.forEach((p, i) => {
    const n = Math.max(1, p.things.length), slot = (W - 20) / n;
    p.things.forEach((t, j) => { t.cx = 10 + slot * (j + 0.5); t.slot = slot; t.name = t.text ? wrap(t.text, Math.max(3, (slot - 8) / 16)) : ''; t.nz = t.name ? measure(t.name, 16) : { w: 0, h: 0 }; });
    // words first, from the top; each bubble sits over its speaker
    let y = 10;
    if (p.scene) { p.sceneT = wrap(p.scene, 18); y += measure(p.sceneT, 14).h + 8; }
    for (const s of p.says) {
      const who = s.who && p.things.find((t) => t.k === 'person' && (t.text === s.who || t.text.includes(s.who) || s.who.includes(t.text)));
      s.box = who || (!s.who && p.things.filter((t) => t.k === 'person').length === 0 ? null : s.who ? p.things.find((t) => s.who.includes(t.text) && t.text) : null);
      const t = wrap(s.box ? s.text : `${s.who || '旁白'}：${s.text}`, 12), z = measure(t, 16), w = z.w + 32, h = z.h + 18;
      const cx = s.box ? s.box.cx : W / 2; s.t = t; s.b = { x: Math.max(8, Math.min(W - 8 - w, cx - w / 2)), y, w, h }; y += h + 8;
    }
    p.words = y + (p.says.some((s) => s.box) ? 10 : 0);
    p.namesH = Math.max(0, ...p.things.map((t) => t.nz.h));
    p.need = p.words + FIG + p.namesH + 14;
    p.cap = wrap(`${i + 1}. ${p.text}`, 18); p.ch = measure(p.cap, 18).h + (p.meta.length ? 26 : 0);
  });
  const H = Math.max(210, ...g.nodes.map((p) => p.need));
  let y = 0;
  for (let r = 0; r * PER < g.nodes.length; r++) {
    const row = g.nodes.slice(r * PER, r * PER + PER);
    row.forEach((p, c) => Object.assign(p, { x: c * (W + GX), y, w: W, h: H }));
    y += H + 12 + Math.max(...row.map((p) => p.ch)) + GY;
  }
  g.bottom = y - GY;
}

function build(S, g, ox, oy, fid) {
  const f = { frameId: fid };
  for (const p of g.nodes) {
    const at = S.els.length, X = ox + p.x, Y = oy + p.y, L = (pts, o) => S.line(pts.map(([a, b]) => [X + a, Y + b]), { color: INK, ...f, ...o });
    const frame = S.box(null, X, Y, p.w, p.h, { stroke: INK, bg: '#ffffff', square: true, strokeWidth: 3, ...f });
    const base = p.h - 10 - p.namesH; // where feet and tables stand
    if (p.sceneT) S.text(p.sceneT, X + 12, Y + 9, { fontSize: 14, color: '#868e96', ...f });
    for (const t of p.things) {
      const { cx } = t, B = (x, y, w, h, o) => S.box(null, X + x, Y + y, w, h, { stroke: INK, bg: '#ffffff', ...f, ...o });
      if (t.k === 'person') {
        const hy = base - 122; t.top = hy;
        B(cx - 19, hy, 38, 38, { shape: 'ellipse', bg: '#fff9db' });
        for (const s of [-7, 7]) B(cx + s - 2, hy + 13, 4, 4, { shape: 'ellipse', bg: INK });
        if (t.mood === 'angry') { L([[cx - 12, hy + 8], [cx - 4, hy + 12]]); L([[cx + 12, hy + 8], [cx + 4, hy + 12]]); }
        if (t.mood === 'wow') B(cx - 4, hy + 23, 8, 9, { shape: 'ellipse' });
        else { const d = { happy: 5, sad: -5, angry: -4, calm: 0 }[t.mood], my = hy + 27 - d / 2; const e = L([[cx - 8, my], [cx, my + d], [cx + 8, my]]); e.roundness = { type: 2 }; }
        L([[cx, hy + 38], [cx, hy + 82]]); L([[cx - 24, hy + 66], [cx, hy + 50], [cx + 24, hy + 66]]); L([[cx - 18, base - 4], [cx, hy + 82], [cx + 18, base - 4]]);
      } else if (t.k === 'phone') { const w = Math.min(t.slot - 10, 62); B(cx - w / 2, base - 108, w, 104); B(cx - w / 2 + 6, base - 96, w - 12, 76, { square: true, bg: '#e7f5ff', strokeWidth: 1 }); B(cx - 4, base - 15, 8, 8, { shape: 'ellipse', strokeWidth: 1 }); } else if (t.k === 'pc') { const w = Math.min(t.slot - 10, 112); B(cx - w / 2, base - 92, w, 66, { square: true, bg: '#e7f5ff' }); L([[cx - 12, base - 26], [cx - 16, base - 6], [cx + 16, base - 6], [cx + 12, base - 26]]); } else { const w = Math.min(t.slot - 10, Math.max(64, 0)); B(cx - w / 2, base - 60, w, 56, { bg: SOFT }); L([[cx - w / 2 + 2, base - 44], [cx + w / 2 - 2, base - 44]], { color: '#adb5bd' }); }
      if (t.name) S.text(t.name, X + cx - t.nz.w / 2, Y + base + 2, { fontSize: 16, align: 'center', ...f });
    }
    for (const s of p.says) {
      // the tail goes first, so the bubble covers its upper end
      if (s.box) { const x = Math.max(s.b.x + 16, Math.min(s.b.x + s.b.w - 16, s.box.cx)); L([[x, s.b.y + s.b.h - 3], [s.box.cx + (x === s.box.cx ? 0 : 0), (s.box.top || base - 100) - 5]], { color: '#868e96' }); }
    }
    for (const s of p.says) S.box(s.t, X + s.b.x, Y + s.b.y, s.b.w, s.b.h, { stroke: s.box ? INK : '#adb5bd', bg: s.box ? '#ffffff' : SOFT, dashed: !s.box, square: !s.box, fontSize: 16, ...f });
    for (const e of S.els.slice(at)) e.groupIds = ['pan-' + frame.id];
    const cap = S.text(p.cap, X, Y + p.h + 12, { fontSize: 18, ...f });
    if (p.meta.length) S.text(p.meta.join('　'), X, cap.y + cap.height + 5, { fontSize: 14, color: '#868e96', ...f });
  }
  return { bottom: g.bottom };
}
module.exports = { parse };
