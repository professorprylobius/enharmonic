// Weak-spot tracking. Each question, question type, root and category keeps a miss score `e`
// from 0 (solid) to 1 (always missed); recent answers count most. No DOM or storage in here.
const PRIOR = 0.4, ALPHA = 0.4;
export const fresh = () => ({ app: 'enharmonic', v: 1, recs: {}, days: {} });
export const keysOf = q => [['q:' + q.id, q.label || q.prompt], ['t:' + q.type, q.typeLabel], ['c:' + q.cat, q.cat]]
  .concat(q.rootKey ? [['r:' + q.rootKey, q.rootKey]] : []);

export function dayOf(ms) {                      // local calendar date
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function record(data, q, correct, now) {
  for (const [k, label] of keysOf(q)) {
    const r = data.recs[k] || { n: 0, ok: 0, e: PRIOR };
    data.recs[k] = { n: r.n + 1, ok: r.ok + (correct ? 1 : 0), e: +(r.e + ALPHA * ((correct ? 0 : 1) - r.e)).toFixed(4), last: now, label };
  }
  const day = dayOf(now);
  const t = data.days[day] || { n: 0, ok: 0 };
  data.days[day] = { n: t.n + 1, ok: t.ok + (correct ? 1 : 0), last: now };
}
const e = (data, k) => data.recs[k]?.e ?? PRIOR;
// A question never asked borrows its score from its type and root, so missing one A♭ chord raises the others.
export function weight(data, q) {
  const own = data.recs['q:' + q.id], shared = (e(data, 't:' + q.type) + (q.rootKey ? e(data, 'r:' + q.rootKey) : PRIOR)) / 2;
  const x = own ? 0.75 * own.e + 0.25 * shared : shared;
  return 0.1 + 4 * x * x;
}
export const catWeight = (data, cat) => 1 + 3 * e(data, 'c:' + cat);

function draw(items, weigh, rnd) {
  const w = items.map(weigh), total = w.reduce((a, b) => a + b, 0);
  let x = rnd() * total;
  for (let i = 0; i < items.length; i++) if ((x -= w[i]) < 0) return items[i];
  return items[items.length - 1];
}
// Category first, so a category with hundreds of questions cannot drown a small one.
export function choose(data, pools, recent, rnd = Math.random) {
  const cat = draw(Object.keys(pools), c => catWeight(data, c), rnd);
  const all = pools[cat], block = new Set(recent.slice(-Math.min(5, Math.floor(all.length / 2))));
  const items = all.filter(q => !block.has(q.id));
  return draw(items.length ? items : all, q => weight(data, q), rnd);
}
export function weakest(data, prefix, min, limit, keep = () => true) {
  return Object.entries(data.recs).filter(([k, r]) => k.startsWith(prefix) && r.n >= min && r.e > 0.3 && r.ok < r.n)
    .sort((a, b) => b[1].e - a[1].e || b[1].last - a[1].last).map(([k, r]) => ({ key: k, ...r })).filter(keep).slice(0, limit);
}

// ---------- backup ----------
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const okNum = (x, lo, hi) => typeof x === 'number' && x >= lo && x <= hi;
export function clean(raw) {                   // validates an untrusted file; throws with a readable reason
  if (!isObj(raw) || raw.app !== 'enharmonic') throw new Error('That file is not an Enharmonic backup.');
  if (raw.v !== 1) throw new Error('That backup comes from a newer version of the app. Update this device first.');
  if (!isObj(raw.recs) || !isObj(raw.days)) throw new Error('That backup is damaged.');
  const out = fresh();
  const count = r => isObj(r) && Number.isInteger(r.n) && Number.isInteger(r.ok) && r.ok >= 0 && r.n >= r.ok && okNum(r.last, 0, 1e14);
  for (const [k, r] of Object.entries(raw.recs))
    if (/^[qtcr]:/.test(k) && k.length < 80 && count(r) && okNum(r.e, 0, 1)) out.recs[k] = { n: r.n, ok: r.ok, e: r.e, last: r.last, label: String(r.label ?? '').slice(0, 80) };
  for (const [k, r] of Object.entries(raw.days)) if (/^\d{4}-\d\d-\d\d$/.test(k) && count(r)) out.days[k] = { n: r.n, ok: r.ok, last: r.last };
  if (Array.isArray(raw.on)) out.on = raw.on.filter(x => typeof x === 'string').slice(0, 100);
  return out;
}
// Merge keeps the newer record of each pair, so importing the same file twice changes nothing.
export function merge(a, b) {
  const out = fresh();
  for (const part of ['recs', 'days']) for (const k of new Set([...Object.keys(a[part]), ...Object.keys(b[part])])) {
    const x = a[part][k], y = b[part][k];
    out[part][k] = !x ? y : !y ? x : y.last > x.last ? y : x;
  }
  return out;
}
