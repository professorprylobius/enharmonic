// Scrambled note keys, so the pad cannot be used as a ruler for counting scale steps or stacking thirds.
// Letters sit in two rows, split by the accidental keys in column 2. Cells are listed in reading order.
import { LETTERS } from './theory.js';

export const CELLS = [[0, 0], [0, 1], [0, 3], [0, 4], [1, 0], [1, 1], [1, 3]];   // [row, column]
const gap = (x, y) => { const d = Math.abs(x - y); return Math.min(d, 7 - d); };  // 1 = step, 2 = third, 3 = fourth (or their inversions)
const near = (i, j) => { const [r, c] = CELLS[i], [s, d] = CELLS[j]; return Math.hypot(r - s, c - d); };

function* orders(left, done = []) {
  if (!left.length) yield done;
  for (const x of left) yield* orders(left.filter(y => y !== x), [...done, x]);
}
function score(p) {                             // lower = more scattered; null = shows a pattern
  let cost = 0;
  for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) {
    const g = gap(p[i], p[j]), d = near(i, j);
    if (g === 1 && d <= 1) return null;         // scale neighbours never touch side by side or stacked
    cost += (g === 1 ? 3 : g === 2 ? 2 : 0) / (d * d);
  }
  const move = i => (p[i + 1] - p[i] + 7) % 7;  // equal moves in a row would spell thirds, or the circle of fifths
  for (let i = 0; i < 5; i++) if (move(i) === move(i + 1)) return null;
  return cost;
}
let best = null;
export function layouts() {                     // 196 of 5040 arrangements pass the rules; keep the 120 most scattered
  return best ??= [...orders([0, 1, 2, 3, 4, 5, 6])].map(p => ({ p, cost: score(p) })).filter(x => x.cost !== null)
    .sort((a, b) => a.cost - b.cost).slice(0, 120).map(x => x.p.map(i => LETTERS[i]));
}
// A new layout in which every letter has moved since the last one.
export function scramble(last, rnd = Math.random) {
  const fit = layouts().filter(k => !last || k.every((l, i) => l !== last[i]));
  return fit[Math.floor(rnd() * fit.length)];
}
