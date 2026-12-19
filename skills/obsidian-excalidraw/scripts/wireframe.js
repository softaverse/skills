// Wireframe: screens made of simple parts (bars, fields, buttons, images, lists…), stacked from top to bottom, side by
// side inside 並排 { 欄 { … } }, with arrows for "press this → go there". Text nobody gave becomes a grey line.
'use strict';
const { measure, wrap, intersects } = require('./lib');

const INK = '#495057', LINE = '#adb5bd', SOFT = '#f1f3f5', BLUE = '#1971c2', GO = '#e8590c';
const KINDS = { phone: { w: 320, h: 560 }, tablet: { w: 560, h: 560 }, web: { w: 780, h: 480 } };
const KIND_ALIAS = { mobile: 'phone', app: 'phone', desktop: 'web', page: 'web', browser: 'web', 手機: 'phone', 平板: 'tablet', 網頁: 'web', 電腦: 'web' };
// first word of a line → part
const PARTS = { 標題列: 'bar', 頂部列: 'bar', 導覽: 'nav', 導覽列: 'nav', 選單: 'nav', 側邊選單: 'side', 側欄: 'side', 底部導覽: 'bottom', 標題: 'title', 副標題: 'sub', 文字: 'text', 說明: 'text', 輸入: 'input', 輸入框: 'input', 多行輸入: 'area', 搜尋: 'search', 下拉: 'select', 按鈕: 'button', 連結: 'link', 圖片: 'image', 影片: 'video', 頭像: 'avatar', 清單: 'list', 列表: 'list', 卡片: 'cards', 分頁: 'tabs', 表格: 'table', 勾選: 'check', 單選: 'radio', 開關: 'toggle', 圖表: 'chart', 分隔: 'rule', 提示: 'alert', 頁尾: 'foot' };
const SP = 14;
const INLINE = new RegExp(`\\s+(?=(?:${Object.keys(PARTS).sort((a, b) => b.length - a.length).join('|')})\\*?(?:\\s|$))`); // `{ 文字 a 按鈕 b }` on one line

function parse(src) {
  const g = { kind: 'wireframe', title: '', nodes: [], edges: [], groups: [], notes: [], alerts: [], unit: ['個畫面', '個跳轉'] };
  const toks = src.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('```') && !l.startsWith('%%')).flatMap((l) => (/^wireFrame|^title|^#/.test(l) ? [l] : l.replace(/([{}])/g, '\n$1\n').split(/\n|；/).flatMap((x) => (/[{}]/.test(l) && l.trim() !== x.trim() ? x.trim().split(INLINE) : [x.trim()])).filter(Boolean)));
  const stack = [], goes = [];
  let screen = null;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]; let m;
    if (t === '}') {
      const top = stack.pop(); if (!top) throw new Error('多了一個 }');
      if (top.bar) Object.assign(top, { k: top.bar, text: ' ', list: top.items.flatMap((x) => (x.k === 'text' ? x.text.split(/[,，、\s]+/) : x.list || [])).filter(Boolean), items: undefined }); // 導覽 { 文字 課程 … }
      if (!stack.length) screen = null; continue; }
    if (toks[i + 1] === '{') {
      if (!stack.length) {
        m = t.match(/^(.+?)\s*[:：]\s*(\S+)$/);
        const kind = m && (KINDS[m[2]] ? m[2] : KIND_ALIAS[m[2]]);
        screen = { id: 'n' + g.nodes.length, text: m && kind ? m[1] : t, kind: kind || 'web', items: [] };
        g.nodes.push(screen); stack.push(screen);
      } else { const box = { k: /^並排/.test(t) ? 'row' : 'col', span: +(t.match(/[:：]\s*([\d.]+)/) || [0, 1])[1] || 1, bar: /^(nav|bar|bottom|tabs|side)$/.test(PARTS[t] || '') ? PARTS[t] : null, label: PARTS[t] || /^(並排|欄|區塊|左|右|中)/.test(t) ? '' : t.replace(/[:：]\s*[\d.]+$/, ''), items: [] }; stack[stack.length - 1].items.push(box); stack.push(box); }
      i++; continue;
    }
    if ((m = t.match(/^(?:wireFrame|title)\s*(.*)$/))) { g.title = m[1] || g.title; continue; }
    if ((m = t.match(/^#(!)?\s*(.+)$/))) { (m[1] ? g.alerts : g.notes).push(m[2]); continue; }
    if (!screen) throw new Error(`「${t}」要寫在某個畫面的 { } 裡`);
    const go = t.match(/^(.*?)\s*(?:->|→|＞|>)\s*([^>]+)$/), body = go ? go[1] : t;
    m = body.match(/^(\S+?)(\*)?(?:\s+(.*))?$/) || [0, body];
    const k = PARTS[m[1]], it = k ? { k, main: !!m[2], text: (m[3] || '').trim() } : { k: 'text', text: body };
    const x = it.text.match(/^(.*?)\s*[x×*]\s*(\d+)$/); if (x && /^(list|cards|image)$/.test(it.k)) { it.text = x[1]; it.n = Math.min(+x[2], 12); }
    it.list = it.text ? it.text.split(/[,，、]/.test(it.text) || !/^(nav|side|bottom|tabs|table)$/.test(it.k) ? /\s*[,，、]\s*/ : /\s+/).filter(Boolean) : [];
    stack[stack.length - 1].items.push(it);
    if (go) goes.push({ from: screen, it, to: go[2].trim() });
  }
  if (stack.length) throw new Error('少了一個 }');
  if (!g.nodes.length) throw new Error('線框圖要有至少一個畫面');
  for (const e of goes) {
    const to = g.nodes.find((s) => s.text === e.to);
    if (!to) { if (!g.alerts.some((a) => a.includes(`「${e.to}」`))) g.alerts.push(`會跳到「${e.to}」，但沒有畫這個畫面`); continue; }
    if (to !== e.from) g.edges.push({ a: e.from, b: to, from: e.from.id, to: to.id, it: e.it, label: e.it.text ? `按${e.it.text.length > 12 ? '這裡' : `「${e.it.text}」`}` : '點擊' });
  }
  for (const s of g.nodes) if (!s.items.length) g.alerts.push(`「${s.text}」沒說有什麼內容`);
  g.size = [g.nodes.length, g.edges.length];
  g.layout = () => layout(g);
  g.check = () => { const p = g.prims.filter((x) => x.leaf); return { overlap: p.filter((a, i) => p.some((b, j) => j > i && intersects(a, b))).length, label: g.edges.filter((e, i) => g.edges.some((o, j) => j > i && e.lab && o.lab && intersects(e.lab, o.lab))).length }; };
  g.build = (S, ox, oy, fid) => build(S, g, ox, oy, fid);
  return g;
}

// ---------------------------------------------------------------- parts → rectangles, lines and texts at fixed places

function painter() {
  const out = [];
  const P = {
    out,
    box: (x, y, w, h, o = {}) => { const e = { t: 'box', x, y, w, h, ...o }; out.push(e); return e; },
    text: (text, x, y, fs, o = {}) => { const z = measure(text, fs); const e = { t: 'text', text, x: o.mid ? x - z.w / 2 : o.right ? x - z.w : x, y, ...z, fs, ...o }; out.push(e); return e; },
    line: (pts, o = {}) => out.push({ t: 'line', pts, ...o }),
    grey: (x, y, w) => out.push({ t: 'line', pts: [[x, y], [x + w, y]], color: '#ced4da', sw: 4 }),
  };
  return P;
}
const fit = (t, w, fs) => wrap(t, Math.max(3, w / fs));

// draws one part at (x, y) with width w and returns its height
function part(P, it, x, y, w) {
  const words = (t, fs, o) => { const s = fit(t, w, fs); return P.text(s, x, y, fs, { leaf: true, ...o }).h; };
  const tag = (b) => { it.hit = it.hit || b; return b; };
  switch (it.k) {
    case 'title': if (!it.text) { P.grey(x, y + 14, w * 0.6); return 28; } { const h = words(it.text, 24); tag({ x, y, w, h }); return h; }
    case 'sub': if (!it.text) { P.grey(x, y + 10, w * 0.5); return 20; } return words(it.text, 18, { color: INK });
    case 'text': if (!it.text) { [1, 0.9, 0.6].forEach((f, i) => P.grey(x, y + 8 + i * 16, w * f)); return 48; } return words(it.text, 16, { color: INK });
    case 'input': case 'area': case 'select': case 'search': {
      let top = y; const search = it.k === 'search';
      if (it.text && !search) top += P.text(fit(it.text, w, 14), x, y, 14, { color: INK }).h + 4;
      const h = it.k === 'area' ? 84 : 38;
      tag(P.box(x, top, w, h, { stroke: LINE, bg: '#ffffff', leaf: true }));
      if (it.k === 'select') P.line([[x + w - 26, top + 15], [x + w - 19, top + 23], [x + w - 12, top + 15]], { color: INK });
      if (search) { P.box(x + 12, top + 11, 12, 12, { shape: 'ellipse', stroke: INK }); P.line([[x + 23, top + 22], [x + 28, top + 27]], { color: INK }); P.text(fit(it.text || '搜尋', w - 50, 14).split('\n')[0], x + 38, top + 10, 14, { color: '#868e96' }); }
      return top + h - y;
    }
    case 'button': {
      const t = fit(it.text || '按鈕', w - 24, 16), z = measure(t, 16), h = z.h + 22;
      tag(P.box(x, y, w < 360 ? w : Math.max(z.w + 48, 140), h, { label: t, fs: 16, stroke: it.main ? BLUE : INK, bg: it.main ? '#a5d8ff' : '#ffffff', sw: it.main ? 3 : 2, leaf: true, key: it }));
      return h;
    }
    case 'link': { const e = P.text(fit(it.text || '連結', w, 16), x, y, 16, { color: BLUE, leaf: true }); P.line([[x, y + e.h + 1], [x + e.w, y + e.h + 1]], { color: BLUE, sw: 1 }); tag({ x, y, w: e.w, h: e.h }); return e.h + 4; }
    case 'image': case 'video': {
      const n = it.n || 1, gap = 12, cw = (w - gap * (n - 1)) / n, h = Math.max(70, Math.min(n > 1 ? cw * 0.75 : w * 0.45, 190));
      for (let i = 0; i < n; i++) {
        const X = x + i * (cw + gap); tag(P.box(X, y, cw, h, { stroke: LINE, bg: SOFT, leaf: true }));
        if (it.k === 'video') P.line([[X + cw / 2 - 12, y + h / 2 - 15], [X + cw / 2 + 15, y + h / 2], [X + cw / 2 - 12, y + h / 2 + 15], [X + cw / 2 - 12, y + h / 2 - 15]], { color: INK, bg: '#ffffff' });
        else P.line([[X + 4, y + 4], [X + cw - 4, y + h - 4]], { color: '#dee2e6' }), P.line([[X + cw - 4, y + 4], [X + 4, y + h - 4]], { color: '#dee2e6' });
      }
      if (it.text && n === 1) { const t = fit(it.text, w - 50, 14), z = measure(t, 14), cy = it.k === 'video' ? y + h - z.h - 14 : y + h / 2 - z.h / 2 - 5; P.box(x + w / 2 - z.w / 2 - 12, cy, z.w + 24, z.h + 10, { stroke: 'transparent', bg: SOFT, label: t, fs: 14 }); }
      return h;
    }
    case 'avatar': P.box(x, y, 48, 48, { shape: 'ellipse', stroke: LINE, bg: SOFT }); P.box(x + 16, y + 9, 16, 16, { shape: 'ellipse', stroke: LINE }); P.line([[x + 11, y + 40], [x + 16, y + 30], [x + 32, y + 30], [x + 37, y + 40]], { color: LINE }); if (it.text) { const t = fit(it.text, w - 64, 16); P.text(t, x + 62, y + 24 - measure(t, 16).h / 2, 16, { leaf: true }); } return 48;
    case 'list': {
      const many = it.list.length > 1, n = it.n || (many ? it.list.length : 3); let Y = y;
      for (let i = 0; i < n; i++) {
        const t = many ? it.list[i] || '' : it.text, s = t && fit(t, w - 66, 16), h = Math.max(48, s ? measure(s, 16).h + 22 : 48);
        tag(P.box(x, Y, w, h, { stroke: '#ced4da', bg: '#ffffff', leaf: true, sw: 1 }));
        P.box(x + 10, Y + h / 2 - 13, 26, 26, { stroke: LINE, bg: SOFT, sw: 1 });
        if (s) P.text(s, x + 48, Y + (h - measure(s, 16).h) / 2, 16); else { P.grey(x + 48, Y + h / 2 - 6, w * 0.45); P.grey(x + 48, Y + h / 2 + 8, w * 0.3); }
        Y += h;
      }
      return Y - y;
    }
    case 'cards': {
      const many = it.list.length > 1, n = it.n || (many ? it.list.length : 1), per = Math.max(1, Math.min(n, Math.floor((w + 14) / 150))), cw = (w - 14 * (per - 1)) / per;
      let Y = y;
      for (let r = 0; r * per < n; r++) {
        const row = [...Array(Math.min(per, n - r * per))].map((_, c) => { const t = many ? it.list[r * per + c] || '' : it.text; return t && fit(t, cw - 20, 16); });
        const pic = Math.min(90, cw * 0.5), h = pic + 20 + Math.max(...row.map((t) => (t ? measure(t, 16).h : 26)));
        row.forEach((t, c) => {
          const X = x + c * (cw + 14);
          tag(P.box(X, Y, cw, h, { stroke: LINE, bg: '#ffffff', leaf: true })); P.box(X + 8, Y + 8, cw - 16, pic - 8, { stroke: '#dee2e6', bg: SOFT, sw: 1 });
          if (t) P.text(t, X + 10, Y + pic + 10, 16); else { P.grey(X + 10, Y + pic + 14, (cw - 20) * 0.8); P.grey(X + 10, Y + pic + 28, (cw - 20) * 0.5); }
        });
        Y += h + 14;
      }
      return Y - 14 - y;
    }
    case 'tabs': case 'bar': case 'nav': case 'bottom': {
      const L = it.list.length ? it.list : it.k === 'bar' ? [''] : ['', '', ''], h = it.k === 'bottom' ? 54 : 42;
      tag(P.box(x, y, w, h, { stroke: LINE, bg: it.k === 'tabs' ? '#ffffff' : SOFT, leaf: true }));
      if (it.k === 'bar') { if (it.text) { const t = fit(it.text, w - 24, 18); P.text(t.split('\n').length > 1 ? fit(it.text, w - 16, 14).split('\n')[0] : t, x + w / 2, y + 10, 18, { mid: true }); } else P.grey(x + w * 0.3, y + 21, w * 0.4); return h; }
      const cw = w / L.length, fs = Math.max(10, Math.min(16, ...L.map((t) => Math.floor((cw - 8) / Math.max(1, measure(t, 100).w / 100)))));
      L.forEach((t, i) => {
        const cx = x + cw * (i + 0.5), bot = it.k === 'bottom';
        if (bot) P.box(cx - 8, y + 7, 16, 16, { stroke: INK, sw: 1 });
        if (t) P.text(t, cx, y + (bot ? 28 : h / 2 - fs * 0.62), fs, { mid: true, color: i ? INK : BLUE }); else P.grey(cx - cw * 0.3, y + (bot ? 38 : h / 2), cw * 0.6);
        if (it.k === 'tabs' && !i) P.line([[x + 6, y + h - 3], [x + cw - 6, y + h - 3]], { color: BLUE, sw: 4 });
      });
      return h;
    }
    case 'side': { const L = it.list.length ? it.list : ['', '', '', '']; let Y = y; for (const [i, t] of L.entries()) { const s = t && fit(t, w - 20, 16), h = s ? measure(s, 16).h + 16 : 36; tag(P.box(x, Y, w, h, { stroke: i ? 'transparent' : LINE, bg: i ? 'transparent' : '#e7f5ff', leaf: true })); if (s) P.text(s, x + 10, Y + 8, 16, { color: i ? INK : BLUE }); else P.grey(x + 10, Y + 18, w * 0.6); Y += h + 4; } return Y - y; }
    case 'table': {
      const L = it.list.length ? it.list : ['', '', ''], cw = w / L.length, hs = L.map((t) => (t ? fit(t, cw - 14, 14) : '')), h = Math.max(34, ...hs.map((t) => measure(t, 14).h + 14));
      tag(P.box(x, y, w, h + 4 * 32, { stroke: LINE, bg: '#ffffff', leaf: true })); P.box(x, y, w, h, { stroke: LINE, bg: '#e9ecef' });
      hs.forEach((t, i) => { if (i) P.line([[x + cw * i, y], [x + cw * i, y + h + 128]], { color: '#ced4da', sw: 1 }); if (t) P.text(t, x + cw * (i + 0.5), y + h / 2 - measure(t, 14).h / 2, 14, { mid: true }); for (let r = 0; r < 4; r++) P.grey(x + cw * i + 10, y + h + 16 + r * 32, cw * 0.6); });
      for (let r = 1; r < 4; r++) P.line([[x, y + h + r * 32], [x + w, y + h + r * 32]], { color: '#ced4da', sw: 1 });
      return h + 128;
    }
    case 'check': case 'radio': case 'toggle': {
      const L = it.list.length ? it.list : ['']; let Y = y;
      for (const t of L) { const tw = it.k === 'toggle' ? 40 : 20, s = t && fit(t, w - tw - 12, 16), h = Math.max(22, s ? measure(s, 16).h : 0); if (it.k === 'toggle') { P.box(x, Y + 1, 40, 20, { stroke: BLUE, bg: '#d0ebff' }); P.box(x + 21, Y + 3, 16, 16, { shape: 'ellipse', stroke: BLUE, bg: '#ffffff' }); } else P.box(x, Y + 1, 20, 20, { shape: it.k === 'radio' ? 'ellipse' : 'rectangle', stroke: INK, bg: '#ffffff' }); if (it.k === 'check' && t === L[0]) P.line([[x + 4, Y + 11], [x + 9, Y + 16], [x + 16, Y + 6]], { color: BLUE }); if (s) P.text(s, x + tw + 10, Y + 1, 16, { leaf: true }); else P.grey(x + tw + 10, Y + 11, w * 0.4); Y += h + 8; }
      tag({ x, y, w, h: Y - y - 8 }); return Y - y - 8;
    }
    case 'chart': { const h = 130, top = it.text ? P.text(fit(it.text, w, 14), x, y, 14, { color: INK }).h + 4 : 0; tag(P.box(x, y + top, w, h, { stroke: LINE, bg: '#ffffff', leaf: true })); [0.4, 0.65, 0.5, 0.85, 0.7].forEach((f, i) => P.box(x + 16 + (i * (w - 32)) / 5, y + top + h - 10 - f * 100, ((w - 32) / 5) * 0.65, f * 100, { stroke: LINE, bg: '#d0ebff', sw: 1 })); return h + top; }
    case 'rule': P.line([[x, y + 4], [x + w, y + 4]], { color: '#ced4da' }); return 8;
    case 'alert': { const t = fit(it.text || '提示', w - 28, 16), h = measure(t, 16).h + 18; tag(P.box(x, y, w, h, { label: t, fs: 16, stroke: '#e67700', bg: '#fff9db', leaf: true })); return h; }
    case 'foot': { const t = fit(it.text || '頁尾', w - 20, 14), h = measure(t, 14).h + 18; tag(P.box(x, y, w, h, { label: t, fs: 14, stroke: LINE, bg: SOFT, leaf: true })); return h; }
    case 'col': { let Y = y; if (it.label) Y += P.text(fit(it.label, w, 18), x, Y, 18).h + 8; return stackUp(P, it.items, x, Y, w) - y; }
    case 'row': {
      const kids = it.items, menu = (c) => c.k === 'side' || (c.items && c.items.length && c.items.every((x) => x.k === 'side'));
      if (kids.some(menu) && kids.every((c) => (c.span || 1) === 1)) for (const c of kids) if (!menu(c)) c.span = 3; // a menu column is narrow
      const tot = kids.reduce((s, c) => s + (c.span || 1), 0); let X = x, h = 0;
      for (const c of kids) { const cw = ((w - 18 * (kids.length - 1)) * (c.span || 1)) / tot; h = Math.max(h, part(P, c, X, y, cw)); X += cw + 18; }
      return h;
    }
    default: return 0;
  }
}
function stackUp(P, items, x, y, w) { items.forEach((it, i) => { if (i) y += SP; y += part(P, it, x, y, w); }); return y; }

function layout(g) {
  const pin = (s) => s.items.filter((i) => i.k === 'bottom' || i.k === 'foot');
  for (const s of g.nodes) {
    const K = KINDS[s.kind], pad = s.kind === 'phone' ? 16 : 22, top = s.kind === 'web' ? 34 : 26;
    const draw = (P) => { const y = stackUp(P, s.items.filter((i) => !pin(s).includes(i)), pad, top + 14, K.w - pad * 2); const q = painter(), h = pin(s).length ? stackUp(q, pin(s), 0, 0, K.w - pad * 2) + SP : 0; return [y, h]; };
    const [y, h] = draw(painter());
    s.need = Math.max(K.h, y + h + 18); Object.assign(s, { w: K.w, pad, top, foot: h });
    for (const clear of (function all(a) { return a.flatMap((i) => [i, ...(i.items ? all(i.items) : [])]); })(s.items)) delete clear.hit;
  }
  const H = Math.max(...g.nodes.map((s) => s.need)), idx = (s) => g.nodes.indexOf(s);
  g.prims = [];
  const head = 34, jump = g.edges.filter((e) => idx(e.b) !== idx(e.a) + 1);
  let x = 0;
  g.nodes.forEach((s, i) => {
    const near = g.edges.filter((e) => idx(e.a) === i && idx(e.b) === i + 1);
    for (const e of near) { e.label = wrap(e.label, 7); e.z = measure(e.label, 14); }
    Object.assign(s, { x, y: head, h: H });
    const P = painter();
    stackUp(P, s.items.filter((k) => !pin(s).includes(k)), x + s.pad, head + s.top + 14, s.w - s.pad * 2);
    if (s.foot) stackUp(P, pin(s), x + s.pad, head + H - s.foot - 4, s.w - s.pad * 2);
    s.prims = P.out; g.prims.push(...P.out);
    x += s.w + Math.max(90 + jump.length * 12, ...near.map((e) => e.z.w + 60));
  });
  // ---- next screen: straight across; any other: around underneath
  let low = head + H + 34;
  const ys = {}, share = {};
  for (const e of g.edges) {
    const b = e.it.hit, by = b.y + b.h / 2, right = e.b.x > e.a.x;
    if (!jump.includes(e)) {
      const k = idx(e.a), gapX = e.a.x + e.a.w; let y = by; while ((ys[k] || []).some((v) => Math.abs(v - y) < e.z.h + 8)) y += 12; (ys[k] = ys[k] || []).push(y);
      e.pts = y === by ? [[b.x + b.w, by], [e.b.x, y]] : [[b.x + b.w, by], [gapX + 12, by], [gapX + 12, y], [e.b.x, y]];
      const mid = (gapX + e.b.x) / 2; e.lab = { x: mid - e.z.w / 2, y: y - e.z.h - 5, ...e.z };
    } else {
      const n = (share[e.a.id] = (share[e.a.id] || 0) + 1), m = (share['t' + e.b.id] = (share['t' + e.b.id] || 0) + 1);
      const vx = right ? e.a.x + e.a.w + 4 + n * 12 : e.a.x - 4 - n * 12, tx = e.b.x + (e.b.w * m) / (1 + jump.filter((o) => o.b === e.b).length);
      e.pts = [[right ? b.x + b.w : b.x, by], [vx, by], [vx, low], [tx, low], [tx, head + H]];
      e.z = measure(e.label, 14); e.lab = { x: (vx + tx) / 2 - e.z.w / 2, y: low - e.z.h - 5, ...e.z }; low += 34;
    }
  }
  const minX = Math.min(0, ...g.edges.flatMap((e) => e.pts.map((p) => p[0])));
  g.left = minX; g.bottom = jump.length ? low : head + H;
}

function build(S, g, ox, oy, fid) {
  const f = { frameId: fid }, outline = {};
  ox -= g.left;
  for (const s of g.nodes) {
    const at = S.els.length, X = ox + s.x, Y = oy + s.y;
    const body = S.box(null, X, Y, s.w, s.h, { stroke: '#1e1e1e', bg: '#ffffff', ...f }); body.roughness = 0; if (s.kind === 'web') body.roundness = null; outline[s.id] = body;
    if (s.kind === 'web') { S.line([[X, Y + 30], [X + s.w, Y + 30]], { color: INK, ...f }); for (let i = 0; i < 3; i++) S.box(null, X + 12 + i * 18, Y + 9, 12, 12, { shape: 'ellipse', stroke: INK, strokeWidth: 1, ...f }); S.box(null, X + 80, Y + 7, s.w - 110, 16, { stroke: LINE, strokeWidth: 1, ...f }); } else S.box(null, X + s.w / 2 - 30, Y + 11, 60, 8, { stroke: INK, bg: '#dee2e6', strokeWidth: 1, ...f });
    for (const p of s.prims) {
      if (p.t === 'box') { const b = S.box(p.label || null, ox + p.x, oy + p.y, p.w, p.h, { stroke: p.stroke, bg: p.bg, shape: p.shape, strokeWidth: p.sw || 2, fontSize: p.fs || 16, ...f }); b.roughness = 0; if (!p.shape && (p.h > 50 || p.sw === 1)) b.roundness = null; p.el = b; if (p.key) p.key.el = b; } else if (p.t === 'text') S.text(p.text, ox + p.x, oy + p.y, { fontSize: p.fs, color: p.color || '#1e1e1e', align: p.mid ? 'center' : 'left', ...f });
      else { const l = S.line(p.pts.map(([a, b]) => [ox + a, oy + b]), { color: p.color, strokeWidth: p.sw || 2, ...f }); l.roughness = 0; if (p.bg) l.backgroundColor = p.bg; }
    }
    for (const e of S.els.slice(at)) e.groupIds = ['scr-' + body.id]; // a screen moves as one
    S.text(s.text, X, oy, { fontSize: 20, ...f });
  }
  for (const e of g.edges) {
    const p = e.pts.map(([a, b]) => [ox + a, oy + b]);
    S.arrow(e.it.el || null, outline[e.b.id], { fromPoint: p[0], toPoint: p[p.length - 1], via: p.slice(1, -1), route: 'orthogonal', color: GO, ...f }).roundness = null;
    S.text(e.label, ox + e.lab.x, oy + e.lab.y, { fontSize: 14, color: GO, align: 'center', ...f });
  }
  return { bottom: g.bottom };
}
module.exports = { parse };
