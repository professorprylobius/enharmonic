import { CELLS, layouts, scramble } from '../js/keys.js';
import { LETTERS } from '../js/theory.js';
import { eq, ok, done } from './harness.js';
const all = layouts(), at = l => LETTERS.indexOf(l), gap = (a, b) => { const d = Math.abs(at(a) - at(b)); return Math.min(d, 7 - d); };
print(`${all.length} layouts, e.g. ` + all.slice(0, 4).map(k => k.slice(0, 4).join('') + '/' + k.slice(4).join('')).join('  '));
eq(all.length, 120, 'plenty of layouts'); eq(new Set(all.map(String)).size, 120, 'all different');
for (const k of all) {
  eq([...k].sort().join(''), 'ABCDEFG', 'every letter once');
  CELLS.forEach(([r, c], i) => CELLS.forEach(([s, d], j) => { if (i < j && Math.abs(r - s) + Math.abs(c - d) === 1) ok(gap(k[i], k[j]) > 1, 'no scale neighbours touching ' + k); }));
  for (let i = 0; i < 5; i++) ok((at(k[i + 1]) - at(k[i]) + 7) % 7 !== (at(k[i + 2]) - at(k[i + 1]) + 7) % 7, 'no run of thirds or fifths ' + k);
}
// letters must not have a home position
const seen = {}; let last = null;
for (let i = 0; i < 7000; i++) { const k = scramble(last); ok(k && (!last || k.every((l, j) => l !== last[j])), 'every key moves'); k.forEach((l, j) => { seen[l + j] = (seen[l + j] || 0) + 1; }); last = k; }
const share = Object.values(seen).map(n => n / 7000);
print(`any letter is in any one spot ${(Math.min(...share) * 100).toFixed(0)}-${(Math.max(...share) * 100).toFixed(0)}% of the time`);
eq(Object.keys(seen).length, 49, 'each letter visits every spot'); ok(Math.max(...share) < 0.3, 'no favourite spots');
for (const k of all) ok(scramble(k), 'always a next layout');
done('keys');
