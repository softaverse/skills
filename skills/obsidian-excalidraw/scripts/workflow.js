// GitHub Actions workflow → CI/CD diagram: triggers, jobs with their steps, needs order, conditions, environments.
'use strict';
const { wrap } = require('./lib');
const arr = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const one = (s) => String(s).replace(/\$\{\{\s*(.*?)\s*\}\}/g, '$1').replace(/\s+/g, ' ').trim();
const cut = (s, n = 46) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const tidy = (s) => wrap(cut(one(s), 90), 20);

const EVENT = { push: '推送', pull_request: 'PR', pull_request_target: 'PR（有寫入權限）', schedule: '排程', workflow_dispatch: '手動執行', workflow_call: '被其他 workflow 呼叫', release: '發布 release', merge_group: 'merge queue', workflow_run: '另一個 workflow 跑完', repository_dispatch: '外部 API 觸發' };
function triggers(on) {
  const ev = typeof on === 'string' ? { [on]: null } : Array.isArray(on) ? Object.fromEntries(on.map((e) => [e, null])) : on || {};
  return Object.entries(ev).map(([k, v]) => {
    const d = [];
    if (k === 'schedule') d.push(...arr(v).map((c) => `cron ${c.cron}`));
    else if (v && typeof v === 'object') for (const [f, t] of [['branches', '分支'], ['branches-ignore', '排除分支'], ['tags', 'tag'], ['paths', '路徑'], ['paths-ignore', '排除路徑'], ['types', ''], ['workflows', '']]) if (v[f]) d.push(`${t} ${cut(arr(v[f]).join(', '), 40)}`.trim());
    return (EVENT[k] || k) + (d.length ? '：' + d.join('；') : '');
  });
}
const stepName = (s) => cut(one(s.name || (s.uses ? s.uses.replace(/^actions\//, '').replace(/@.*/, '') : String(s.run || '').trim().split('\n')[0])), 34);

function fromWorkflow(doc, file) {
  const g = { kind: 'workflow', cards: true, dir: 'LR', title: one(doc.name || file), nodes: [], groups: [], edges: [], notes: [], alerts: [], unit: ['個 job', '條連線'] };
  const jobs = Object.entries(doc.jobs || {}).filter(([, j]) => j);
  if (!jobs.length) throw new Error('這個 workflow 沒有任何 job');
  const id = Object.fromEntries(jobs.map(([k], i) => [k, 'n' + i])), needs = Object.fromEntries(jobs.map(([k, j]) => [k, arr(j.needs)]));
  const on = triggers(doc.on ?? doc[true]);
  g.nodes.push({ id: 'on', text: '觸發', style: 'entity', group: null, stereo: '', attrs: on.map((t) => wrap(t, 20)), ops: [] });
  const reach = (k, seen = new Set()) => { for (const n of needs[k] || []) if (!seen.has(n)) { seen.add(n); reach(n, seen); } return seen; };
  let dropped = false;
  for (const [k, j] of jobs) {
    // a name built from expressions says less than the job's key
    const name = j.name && !/\$\{\{/.test(j.name) ? one(j.name) : k;
    const a = j.name && name === k && k !== one(j.name) ? [`名稱：${tidy(j.name)}`] : [], steps = arr(j.steps), env = typeof j.environment === 'object' && j.environment ? j.environment.name : j.environment, mx = j.strategy && j.strategy.matrix;
    if (mx) {
      if (typeof mx === 'string') a.push(`matrix：${tidy(mx)}`);
      else { const ax = Object.entries(mx).filter(([x]) => !/^(in|ex)clude$/.test(x)); ax.forEach(([x, v]) => a.push(`matrix：${x} = ${tidy(Array.isArray(v) ? v.map((y) => (typeof y === 'object' ? Object.values(y).join(' ') : y)).join(', ') : v)}`)); if (mx.include) a.push(`matrix：另外加 ${arr(mx.include).length} 組`); }
    }
    if (j.if != null) a.push(`條件：${tidy(j.if)}`);
    if (env) a.push(`環境：${one(env)}`);
    if (j.uses) a.push(`呼叫 ${tidy(j.uses)}`);
    const list = steps.map(stepName), ops = (list.length > 9 ? [...list.slice(0, 8), `…還有 ${list.length - 8} 步`] : list).map((s, i) => (s.startsWith('…') ? s : `${i + 1}. ${s}`));
    g.nodes.push({ id: id[k], text: cut(name, 40), style: 'entity', group: null, stereo: j.uses ? '可重用 workflow' : env ? `${one(arr(j['runs-on']).join(', '))}・部署` : one(typeof j['runs-on'] === 'object' && !Array.isArray(j['runs-on']) ? (j['runs-on'].group || 'runner') : arr(j['runs-on']).join(', ')), attrs: a, ops });
    const known = needs[k].filter((n) => id[n]);
    for (const n of needs[k]) if (!id[n]) g.alerts.push(`${k} 的 needs 寫了不存在的 job：${n}`);
    if (!known.length) g.edges.push({ from: 'on', to: id[k], startHead: null, endHead: 'arrow' });
    for (const n of known) {
      if (known.some((o) => o !== n && reach(o).has(n))) { dropped = true; continue; } // already implied by a longer path
      g.edges.push({ from: id[n], to: id[k], startHead: null, endHead: 'arrow' });
    }
    if (env && !known.length && jobs.length > 1 && !jobs.some(([o]) => needs[o].includes(k))) g.alerts.push(`${k} 會用到環境 ${one(env)}，但沒有等其他 job（needs）`);
    if (j.secrets === 'inherit') g.alerts.push(`${k} 把所有 secrets 交給被呼叫的 workflow`);
    for (const u of [j.uses, ...steps.map((s) => s.uses)]) if (/@(main|master)$/.test(u || '')) g.alerts.push(`${k} 用了沒有固定版本的 ${u}`);
  }
  if (/pull_request_target/.test(JSON.stringify(doc.on ?? ''))) g.alerts.push('pull_request_target 會帶著寫入權限執行，不要 checkout PR 的程式碼來跑');
  // a long chain reads better downwards
  const depth = (k, up = []) => 1 + Math.max(0, ...needs[k].filter((n) => id[n] && n !== k && !up.includes(n)).map((n) => depth(n, [...up, k])));
  if (Math.max(...jobs.map(([k]) => depth(k))) > 4) g.dir = 'TB';
  g.alerts = [...new Set(g.alerts)].slice(0, 8);
  g.notes.push('箭頭：前一個 job 成功才會跑下一個（needs）', ...(dropped ? ['已經能從其他箭頭推得的 needs 沒有重複畫'] : []), ...(g.nodes.some((n) => /・部署$/.test(n.stereo)) ? ['紅底標題：指定了 GitHub environment 的 job'] : []));
  return g;
}
module.exports = { fromWorkflow };
