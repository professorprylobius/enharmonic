// Quiz categories and question pools for the spelling side.
import { SCALES, CHORDS, practicalRoots, MAJOR_KEYS, noteName, noteId, fifths, up, down, N, chordName, degree, degText,
         intervalName, ordinal, diatonic, between, omitted } from './theory.js';

// short = phone chip, label = Mac sidebar
export const SPELL_CATS = [
  { id: 'sharps',   group: 'Core', short: 'Sharps',  label: 'Sharp key signatures' },
  { id: 'flats',    group: 'Core', short: 'Flats',   label: 'Flat key signatures' },
  { id: 'majScale', group: 'Core', short: 'Maj scale', label: 'Major scales' },
  { id: 'majChord', group: 'Core', short: 'Maj 7 Maj7', label: 'Major, 7, Maj7 chords', chords: ['maj', 'dom7', 'maj7'] },
  { id: 'minor',    group: 'Scales and keys', short: 'Minor', label: 'Minor chords and scales', chords: ['min'], scales: ['natural', 'harmonic'] },
  { id: 'modes',    group: 'Scales and keys', short: 'Modes', label: 'Modes', scales: ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'] },
  { id: 'pent',     group: 'Scales and keys', short: 'Pent/blues', label: 'Pentatonic and blues', scales: ['majPent', 'minPent', 'minBlues', 'majBlues'] },
  { id: 'relative', group: 'Scales and keys', short: 'Rel minor', label: 'Relative minors' },
  { id: 'degrees',  group: 'Single notes', short: 'Degrees', label: 'Scale degrees' },
  { id: 'chordNote',group: 'Single notes', short: 'Chord note', label: 'Specific chord notes' },
  { id: 'intervals',group: 'Single notes', short: 'Intervals', label: 'Intervals' },
  { id: 'min7',     group: 'Chords', short: '-7', label: '-7', chords: ['min7'] },
  { id: 'min7b5',   group: 'Chords', short: '-7♭5', label: '-7♭5', chords: ['min7b5'] },
  { id: 'minMaj7',  group: 'Chords', short: '-Maj7', label: '-Maj7', chords: ['minMaj7'] },
  { id: 'sus',      group: 'Chords', short: 'sus2/4', label: 'sus2, sus4', chords: ['sus2', 'sus4'] },
  { id: 'dom7sus4', group: 'Chords', short: '7sus4', label: '7sus4', chords: ['dom7sus4'] },
  { id: 'sixth',    group: 'Chords', short: 'Maj/Min6', label: 'Maj6, Min6', chords: ['maj6', 'min6'] },
  { id: 'six9',     group: 'Chords', short: '6/9', label: '6/9', chords: ['six9'] },
  { id: 'add9',     group: 'Chords', short: 'add9', label: 'add9', chords: ['add9'] },
  { id: 'dim',      group: 'Chords', short: '° °7 +', label: '°, °7, +', chords: ['dim', 'dim7', 'aug'] },
  { id: 'dom7b5',   group: 'Chords', short: '7♭5', label: '7♭5', chords: ['dom7b5'] },
  { id: 'ninth',    group: 'Chords', short: '9ths', label: '9, -9, Maj9', chords: ['dom9', 'min9', 'maj9'] },
  { id: 'eleventh', group: 'Chords', short: '11ths', label: '11, -11, Maj7♯11', chords: ['dom11', 'min11', 'maj7s11'] },
  { id: 'thirteenth', group: 'Chords', short: '13ths', label: '13, -13, Maj13', chords: ['dom13', 'min13', 'maj13'] },
  { id: 'altered',  group: 'Chords', short: 'Altered', label: '7♭9, 7♯9, 7♯5', chords: ['dom7b9', 'dom7s9', 'dom7s5'] },
  { id: 'diatonic', group: 'Name the chord', short: 'Diatonic', label: 'Diatonic chords' },
  { id: 'reverse',  group: 'Name the chord', short: 'Reverse', label: 'Reverse: notes to chord' },
];
export const DEFAULT_CATS = ['sharps', 'flats', 'majScale', 'majChord'];
const CORE_CHORDS = ['maj', 'dom7', 'maj7'];
const byId = Object.fromEntries(SPELL_CATS.map(c => [c.id, c]));

export function activeChords(on) {            // chord types "chord note" and "reverse" may draw from
  const s = new Set(CORE_CHORDS);
  for (const id of on) for (const t of byId[id]?.chords || []) s.add(t);
  return [...s];
}
const spellHint = (def, extra) => [extra, def.hint].filter(Boolean).join(', ');

const scaleQ = (cat, id, r) => {
  const s = SCALES[id];
  return { id: `sc:${id}:${noteId(r)}`, cat, type: 'sc:' + id, typeLabel: s.name, rootKey: noteId(r), kind: 'notes',
    prompt: `${noteName(r)} ${s.name}`, task: 'Spell the scale' + (s.hint ? `, ${s.hint}` : ''),
    root: r, toks: s.toks, ordered: true };
};
const chordQ = (cat, id, r) => {
  const c = CHORDS[id];
  const opt = c.optional ? `, ${ordinal(+c.optional[0])} optional` : '';
  return { id: `ch:${id}:${noteId(r)}`, cat, type: 'ch:' + id, typeLabel: c.sym || 'Major triads', rootKey: noteId(r), kind: 'notes',
    prompt: chordName(r, id), task: `Spell the chord (${c.name}${opt})`, root: r, toks: c.toks, optional: c.optional, ordered: false };
};

export const INTERVALS = ['b2', '2', 'b3', '3', '4', '#4', 'b5', '5', '#5', 'b6', '6', 'bb7', 'b7', '7'];
const cap = s => s[0].toUpperCase() + s.slice(1);
const ivLabel = t => cap(intervalName(t));
const IV_ROOTS = 'C G D A E B F# G# F Bb Eb Ab Db Gb'.split(' ').map(N);
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

export function pool(cat, on) {
  const out = [], c = byId[cat];
  const minorOn = on.includes('minor');         // degrees and diatonic chords use minor keys only when Minor is ticked
  const eachRoot = (def, fn) => practicalRoots(def).forEach(fn);
  if (cat === 'sharps' || cat === 'flats') {
    for (const r of MAJOR_KEYS) {
      const n = fifths(r), count = Math.abs(n);
      if (cat === 'sharps' ? n <= 0 : n >= 0) continue;
      const sig = `${count} ${cat === 'sharps' ? 'Sharp' : 'Flat'}${count > 1 ? 's' : ''}`;
      out.push({ id: `sig:${noteId(r)}`, cat, type: 'sig:' + cat, typeLabel: c.label, rootKey: noteId(r), kind: 'notes', prompt: sig, sig,
        task: 'Name the major key, then spell its scale', root: r, toks: SCALES.major.toks, ordered: true, named: true });
    }
  } else if (cat === 'majScale') eachRoot(SCALES.major, r => out.push(scaleQ(cat, 'major', r)));
  else if (cat === 'relative') {
    for (const r of MAJOR_KEYS) {
      const m = up(r, '6');
      if (omitted(m)) continue;                 // E major: its relative minor is C# minor
      out.push({ id: `rel:min:${noteId(r)}`, cat, type: 'rel:min', typeLabel: 'Relative minors', rootKey: noteId(r), kind: 'note',
        prompt: `${noteName(r)} Major`, task: 'Name its relative minor', from: r, tok: '6', dir: 1 });
      out.push({ id: `rel:maj:${noteId(m)}`, cat, type: 'rel:maj', typeLabel: 'Relative majors', rootKey: noteId(m), kind: 'note',
        prompt: `${noteName(m)} Minor`, task: 'Name its relative major', from: m, tok: 'b3', dir: 1 });
    }
  } else if (cat === 'degrees') {
    const want = { major: [2, 3, 4, 5, 6, 7], ...(minorOn && { natural: [2, 3, 4, 5, 6, 7], harmonic: [6, 7] }) };
    for (const [id, ds] of Object.entries(want)) eachRoot(SCALES[id], r => ds.forEach(d => out.push({
      id: `deg:${id}:${noteId(r)}:${d}`, cat, type: 'deg:' + id, typeLabel: `Degrees of ${SCALES[id].short.toLowerCase()} scales`, rootKey: noteId(r), kind: 'note',
      prompt: `${d} of ${noteName(r)} ${SCALES[id].short}`, task: 'Name the note', from: r, tok: SCALES[id].toks[d - 1], dir: 1 })));
  } else if (cat === 'chordNote') {
    for (const id of activeChords(on)) eachRoot(CHORDS[id], r => CHORDS[id].toks.slice(1).forEach(t => out.push({
      id: `cn:${id}:${noteId(r)}:${t}`, cat, type: 'cn:' + id, typeLabel: `Notes of ${CHORDS[id].sym || 'major'} chords`, rootKey: noteId(r), kind: 'note',
      prompt: `${ordinal(degree(t).num)} of ${chordName(r, id)}`, task: 'Name the note' + (CHORDS[id].sym ? '' : ' (major triad)'), from: r, tok: t, dir: 1 })));
  } else if (cat === 'intervals') {
    for (const r of IV_ROOTS) for (const t of INTERVALS) {
      const base = { cat, type: 'iv:' + t, typeLabel: ivLabel(t) + 's', rootKey: noteId(r) };
      const hi = up(r, t), lo = down(r, t);
      if (Math.abs(hi.a) < 2) {
        out.push({ ...base, id: `iv:up:${t}:${noteId(r)}`, kind: 'note', prompt: `${ivLabel(t)} above ${noteName(r)}`, task: 'Name the note', from: r, tok: t, dir: 1 });
        out.push({ ...base, id: `iv:name:${t}:${noteId(r)}`, kind: 'choice', prompt: `${noteName(r)} up to ${noteName(hi)}`, task: 'Name the interval',
          choices: INTERVALS.map(x => ({ id: x, label: ivLabel(x) })), answer: t, lo: r, hi, why: picked => explainInterval({ answer: t, lo: r, hi }, picked) });
      }
      if (Math.abs(lo.a) < 2) out.push({ ...base, id: `iv:down:${t}:${noteId(r)}`, kind: 'note', prompt: `${ivLabel(t)} below ${noteName(r)}`, task: 'Name the note', from: r, tok: t, dir: -1 });
    }
  } else if (cat === 'diatonic') {
    for (const id of minorOn ? ['major', 'natural', 'harmonic'] : ['major']) eachRoot(SCALES[id], r => [3, 4].forEach(size => diatonic(r, id, size).forEach((ch, i) => {
      if (ch && !omitted(ch.root)) out.push({ id: `dia:${id}:${size}:${noteId(r)}:${i + 1}`, cat, type: `dia:${id}:${size}`, rootKey: noteId(r), kind: 'chord',
        typeLabel: `Diatonic ${size === 3 ? 'triads' : '7ths'} in ${SCALES[id].short.toLowerCase()}`,
        prompt: `${ROMAN[i]} of ${noteName(r)} ${SCALES[id].short}`, task: `Name the diatonic ${size === 3 ? 'triad' : '7th chord'}`,
        root: ch.root, type_: ch.type, qualities: size === 3 ? ['maj', 'min', 'dim', 'aug'] : ['maj7', 'dom7', 'min7', 'min7b5', 'dim7', 'minMaj7'] });
    })));
  } else if (cat === 'reverse') {
    const types = activeChords(on);
    for (const id of types) eachRoot(CHORDS[id], r => out.push({ id: `rev:${id}:${noteId(r)}`, cat, type: 'rev:' + id, typeLabel: `Naming ${CHORDS[id].sym || 'major'} chords`,
      rootKey: noteId(r), kind: 'chord', notes: CHORDS[id].toks.map(t => up(r, t)), task: 'Name the chord (root position)', root: r, type_: id, qualities: types,
      prompt: CHORDS[id].toks.map(t => noteName(up(r, t))).join(' ') }));
  } else {
    for (const id of c.chords || []) eachRoot(CHORDS[id], r => out.push(chordQ(cat, id, r)));
    for (const id of c.scales || []) eachRoot(SCALES[id], r => out.push(scaleQ(cat, id, r)));
  }
  return out;
}

export function explainInterval(q, picked) {
  const g = degree(q.answer), p = degree(picked);
  if (g.semis === p.semis) return `Same sound, different interval: ${noteName(q.lo)} to ${noteName(q.hi)} spans ${g.num} letters, so it is a ${intervalName(q.answer)}. A ${intervalName(picked)} above ${noteName(q.lo)} is ${noteName(up(q.lo, picked))}.`;
  return `${cap(intervalName(picked))} above ${noteName(q.lo)} is ${noteName(up(q.lo, picked))}.`;
}
