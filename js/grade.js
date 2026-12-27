// Strict grading with a reason for every miss.
import { same, enharmonic, up, down, degree, degText, intervalName, noteName, LETTERS, CHORDS, chordName, spell } from './theory.js';

const an = s => (/^(a|e|i|o|u|8|11)/.test(s) ? 'an ' : 'a ') + s;
function path(from, steps, dir) {
  const i = LETTERS.indexOf(from.l), n = steps % 7;
  return Array.from({ length: n + 1 }, (_, k) => LETTERS[(i + dir * k + 14) % 7]).join('–');
}

// Why `got` is not the note `tok` above (dir 1) or below (dir -1) `root`.
export function explain(root, tok, got, dir = 1) {
  const want = dir > 0 ? up(root, tok) : down(root, tok);
  const d = degree(tok), iv = intervalName(tok), R = noteName(root), W = noteName(want), G = noteName(got);
  const where = d.num === 1 ? `the root is ${W}` : `${an(iv)} ${dir > 0 ? 'above' : 'below'} ${R} is ${W}`;
  if (enharmonic(want, got)) {
    if (d.num === 1) return `${G} is the right pitch but the wrong spelling: the root here is ${W}.`;
    return `${G} is the right pitch but the wrong spelling. ${an(iv)[0].toUpperCase() + an(iv).slice(1)} ${dir > 0 ? 'above' : 'below'} ${R} must use the letter ${want.l} (${path(root, d.steps, dir)}), so it is ${W}.`;
  }
  if (want.l === got.l) return `${G} has the right letter but the wrong accidental: ${where}.`;
  return `${G} is wrong: ${where}.`;
}

// Pair each expected note with the closest thing that was entered.
function align(want, got, ordered) {
  const pair = want.map(() => -1), used = new Set();
  for (const test of [same, enharmonic, (w, g) => w.l === g.l, () => ordered])
    want.forEach((w, i) => {
      if (pair[i] >= 0) return;
      const j = got.findIndex((g, k) => !used.has(k) && test(w, g));
      if (j >= 0) { pair[i] = j; used.add(j); }
    });
  return { pair, extra: got.map((_, k) => k).filter(k => !used.has(k)) };
}

// q: {root, toks, optional, ordered, named}. entries: notes in the order typed.
// named = key-signature question: the first entry names the key, then the scale follows.
export function gradeNotes(q, entries) {
  const want = spell(q.root, q.toks);
  let got = entries, offset = 0;
  const marks = entries.map(() => 'ok'), reasons = [];
  if (!entries.length) return { correct: false, marks, reasons: [], want };

  if (q.named) {
    const first = entries[0];
    if (!same(first, q.root)) {
      marks[0] = enharmonic(first, q.root) ? 'enh' : 'bad';
      reasons.push(enharmonic(first, q.root)
        ? `${noteName(first)} major is the right pitch but a different key signature: ${q.sig} is ${noteName(q.root)} major.`
        : `${q.sig} is ${noteName(q.root)} major, not ${noteName(first)} major.`);
    }
    // Typing the scale straight away also names the key, because it starts on the root.
    const namedSeparately = entries.length > 1 && same(entries[0], entries[1]) || entries.length === 8 && !same(entries[7], entries[0]);
    if (namedSeparately || entries.length === 1) { got = entries.slice(1); offset = 1; }
    if (!got.length) reasons.push('Spell the scale after naming the key.');
  }
  // an octave on top of a scale is fine
  if (q.ordered && got.length === want.length + 1 && same(got[got.length - 1], got[0])) got = got.slice(0, -1);

  // Optional chord tones only count when they were entered.
  const opt = new Set(q.optional || []);
  const keep = q.toks.map((t, i) => !opt.has(t) || got.some(g => same(g, want[i]) || enharmonic(g, want[i])) || got.length >= want.length);
  const toks = q.toks.filter((_, i) => keep[i]), w = want.filter((_, i) => keep[i]);

  const inPlace = q.ordered && got.length === w.length;
  const a = align(w, got, q.ordered);
  // Right notes in the wrong order need their own message; otherwise judge a full scale by position.
  const exactSet = a.pair.every((j, i) => j >= 0 && same(w[i], got[j])) && !a.extra.length;
  const pair = inPlace && !exactSet ? w.map((_, i) => i) : a.pair;
  const extra = inPlace && !exactSet ? [] : a.extra;
  const missing = [];
  w.forEach((n, i) => {
    const j = pair[i];
    if (j < 0) return missing.push(`${noteName(n)} (${degText(toks[i])})`);
    if (same(n, got[j])) return;
    marks[j + offset] = enharmonic(n, got[j]) ? 'enh' : 'bad';
    // For a mis-named key, judge the scale against the key that was asked for.
    const why = explain(q.root, toks[i], got[j]);
    if (!(q.named && i === 0 && reasons.length)) reasons.push(why);
  });
  if (missing.length && got.length) reasons.push(`Missing ${missing.join(', ')}.`);
  for (const k of extra) { marks[k + offset] = 'bad'; reasons.push(`${noteName(got[k])} does not belong here.`); }
  let correct = !reasons.length;
  if (correct && q.ordered && pair.some((j, i) => j !== i)) {
    correct = false; reasons.push(`Right notes, wrong order: go up from ${noteName(q.root)}.`);
    pair.forEach((j, i) => { if (j !== i) marks[j + offset] = 'bad'; });
  }
  return { correct, marks, reasons, want };
}

// q: {from, tok, dir}
export function gradeNote(q, got) {
  const want = q.dir < 0 ? down(q.from, q.tok) : up(q.from, q.tok);
  if (!got) return { correct: false, marks: [], reasons: [], want: [want] };
  const correct = same(want, got);
  return { correct, marks: [correct ? 'ok' : enharmonic(want, got) ? 'enh' : 'bad'],
           reasons: correct ? [] : [explain(q.from, q.tok, got, q.dir)], want: [want] };
}

// q: {root, type}; got: {root, type}
export function gradeChord(q, got) {
  const want = spell(q.root, CHORDS[q.type].toks), name = chordName(q.root, q.type);
  if (!got || !got.type) return { correct: false, marks: [], reasons: [], want };
  const reasons = [];
  if (!same(q.root, got.root)) reasons.push(enharmonic(q.root, got.root)
    ? `${noteName(got.root)} is the right pitch but the wrong spelling for the root: this chord is written from ${noteName(q.root)}.`
    : `The root is ${noteName(q.root)}, not ${noteName(got.root)}.`);
  if (q.type !== got.type) reasons.push(
    `${chordName(q.root, got.type)} would be ${spell(q.root, CHORDS[got.type].toks).map(noteName).join(' ')}. ${name} is ${want.map(noteName).join(' ')}.`);
  return { correct: !reasons.length, marks: [reasons.length ? 'bad' : 'ok'], reasons, want };
}

// One entry point for every spelling question. answer: notes[] | note | {root,type} | choice id
export function grade(q, answer) {
  if (q.kind === 'notes') return gradeNotes(q, answer || []);
  if (q.kind === 'note') return gradeNote(q, answer);
  if (q.kind === 'chord') return gradeChord({ root: q.root, type: q.type_ }, answer);
  const correct = answer === q.answer;
  return { correct, marks: [], reasons: correct || !answer || !q.why ? [] : [q.why(answer)], want: [] };
}
