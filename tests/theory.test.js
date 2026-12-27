import * as T from '../js/theory.js';
import { eq, ok, done } from './harness.js';
const { N, SCALES, CHORDS } = T;
const sp = (root, def) => T.spell(N(root), def.toks).map(T.noteId).join(' ');
const roots = def => T.practicalRoots(def).map(T.noteId).join(' ');

// All tables below were written out by hand, not generated.
const MAJOR = `C D E F G A B|G A B C D E F#|D E F# G A B C#|A B C# D E F# G#|E F# G# A B C# D#|B C# D# E F# G# A#
F# G# A# B C# D# E#|C# D# E# F# G# A# B#|F G A Bb C D E|Bb C D Eb F G A|Eb F G Ab Bb C D|Ab Bb C Db Eb F G
Db Eb F Gb Ab Bb C|Gb Ab Bb Cb Db Eb F|Cb Db Eb Fb Gb Ab Bb`.split(/[|\n]/);
eq(MAJOR.length, 15, '15 keys in table');
for (const row of MAJOR) eq(sp(row.split(' ')[0], SCALES.major), row, 'major ' + row);
eq(roots(SCALES.major), 'Cb Gb Db Ab Eb Bb F C G D A E B F# C#', 'exactly the 15 major keys');

const scales = {
  natural: ['A B C D E F G', 'D E F G A Bb C', 'G# A# B C# D# E F#', 'Eb F Gb Ab Bb Cb Db', 'A# B# C# D# E# F# G#', 'Ab Bb Cb Db Eb Fb Gb', 'F G Ab Bb C Db Eb'],
  harmonic: ['A B C D E F G#', 'C D Eb F G Ab B', 'G# A# B C# D# E F##', 'Eb F Gb Ab Bb Cb D', 'F# G# A B C# D E#', 'Bb C Db Eb F Gb A'],
  melodic: ['A B C D E F# G#', 'C D Eb F G A B', 'C# D# E F# G# A# B#', 'F G Ab Bb C D E'],
  dorian: ['D E F G A B C', 'Eb F Gb Ab Bb C Db', 'F# G# A B C# D# E'],
  phrygian: ['E F G A B C D', 'Bb Cb Db Eb F Gb Ab', 'G# A B C# D# E F#'],
  lydian: ['F G A B C D E', 'Gb Ab Bb C Db Eb F', 'B C# D# E# F# G# A#'],
  mixolydian: ['G A B C D E F', 'Db Eb F Gb Ab Bb Cb', 'C# D# E# F# G# A# B'],
  locrian: ['B C D E F G A', 'F Gb Ab Bb Cb Db Eb', 'A# B C# D# E F# G#'],
  majPent: ['Eb F G Bb C', 'F# G# A# C# D#'], minPent: ['E G A B D', 'Bb Db Eb F Ab'],
  minBlues: ['A C D Eb E G', 'F Ab Bb Cb C Eb', 'E G A Bb B D'], majBlues: ['C D Eb E G A', 'A B C C# E F#'],
};
for (const [id, rows] of Object.entries(scales)) for (const r of rows) eq(sp(r.split(' ')[0], SCALES[id]), r, id + ' ' + r);

const chords = {
  maj: ['Eb G Bb', 'Cb Eb Gb', 'C# E# G#', 'F# A# C#'], dom7: ['Eb G Bb Db', 'Gb Bb Db Fb', 'G# B# D# F#', 'B D# F# A'],
  maj7: ['Eb G Bb D', 'Cb Eb Gb Bb', 'C# E# G# B#', 'Gb Bb Db F'], min: ['Eb Gb Bb', 'Ab Cb Eb', 'A# C# E#'],
  sus2: ['E F# B', 'Bb C F'], sus4: ['E A B', 'Gb Cb Db'], maj6: ['Ab C Eb F', 'B D# F# G#'], min6: ['F Ab C D', 'G# B D# E#'],
  dim: ['B D F', 'C Eb Gb', 'Bb Db Fb'], dim7: ['C Eb Gb Bbb', 'F Ab Cb Ebb', 'G# B D F', 'D# F# A C', 'B D F Ab', 'E G Bb Db'],
  aug: ['C E G#', 'B D# F##', 'E G# B#', 'Db F A'], dom7b5: ['C E Gb Bb', 'F# A# C E', 'B D# F A'],
  dom9: ['C E G Bb D', 'B D# F# A C#', 'Gb Bb Db Fb Ab'], min9: ['E G B D F#', 'Bb Db F Ab C'], maj9: ['Db F Ab C Eb', 'E G# B D# F#'],
  min7: ['E G B D', 'Eb Gb Bb Db', 'D# F# A# C#'], min7b5: ['F# A C E', 'F Ab Cb Eb', 'Bb Db Fb Ab'],
  minMaj7: ['C Eb G B', 'G# B D# F##', 'F# A C# E#'], dom7sus4: ['A D E G', 'Bb Eb F Ab'], add9: ['Ab C Eb Bb'],
  six9: ['D F# A B E'], dom11: ['G B D F A C'], min11: ['D F A C E G'], maj7s11: ['F A C E B', 'Bb D F A E'],
  dom13: ['F A C Eb G Bb D'], min13: ['G Bb D F A C E'], maj13: ['Eb G Bb D F Ab C'],
  dom7b9: ['Eb G Bb Db Fb', 'A C# E G Bb', 'E G# B D F'], dom7s9: ['E G# B D F##', 'C E G Bb D#', 'F# A# C# E G##'], dom7s5: ['G B D# F', 'A C# E# G'],
};
eq(Object.keys(CHORDS).filter(k => !chords[k]), [], 'every chord type has a hand-written check');
for (const [id, rows] of Object.entries(chords)) for (const r of rows) {
  eq(sp(r.split(' ')[0], CHORDS[id]), r, id + ' ' + r);
  eq(T.chordTypeOf(r.split(' ').map(N)), id, 'reverse ' + id + ' ' + r);
}

// Strictness
ok(!T.same(N('Fb'), N('E')), 'Fb is not E');
ok(T.enharmonic(N('Fb'), N('E')) && T.enharmonic(N('B#'), N('C')) && T.enharmonic(N('Cb'), N('B')) && T.enharmonic(N('F##'), N('G')), 'enharmonic pairs');
ok(!T.enharmonic(N('E'), N('E')) && !T.enharmonic(N('E'), N('F')), 'not enharmonic');

// Properties over every practical root of every scale and chord; pitch arithmetic is an independent cross-check
let spelled = 0;
for (const [id, d] of [...Object.entries(SCALES), ...Object.entries(CHORDS)]) {
  const rs = T.practicalRoots(d);
  ok(rs.length >= 12, id + ' has 12+ roots, got ' + rs.length);
  eq(new Set(rs.map(T.pitchClass)).size, 12, id + ' covers all 12 pitches');
  ok(!rs.some(r => ['E#', 'B#', 'Fb'].includes(T.noteId(r))), id + ' has no silly roots');
  for (const r of rs) {
    const ns = T.spell(r, d.toks); spelled++;
    ns.forEach((n, i) => {
      const g = T.degree(d.toks[i]);
      eq(T.pitchClass(n), (T.pitchClass(r) + g.semis + 24) % 12, `${id} ${T.noteId(r)} pitch ${d.toks[i]}`);
      eq(n.l, T.LETTERS[(T.LETTERS.indexOf(r.l) + g.num - 1) % 7], `${id} ${T.noteId(r)} letter ${d.toks[i]}`);
      ok(Math.abs(n.a) <= 2, 'no triple accidentals');
    });
    if (d.toks.length === 7 && !d.sym) eq(new Set(ns.map(n => n.l)).size, 7, `${id} ${T.noteId(r)} uses 7 letters`);
    ok(ns.filter(n => Math.abs(n.a) > 1).length <= 1, `${id} ${T.noteId(r)} at most one double`);
  }
}
for (const id of ['major', 'natural', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian', 'majPent', 'minPent'])
  ok(!T.practicalRoots(SCALES[id]).some(r => T.spell(r, SCALES[id].toks).some(n => Math.abs(n.a) > 1)), id + ' never needs doubles');
for (const id of ['maj', 'dom7', 'maj7', 'min', 'min7', 'dom9', 'maj9', 'min9'])
  ok(!T.practicalRoots(CHORDS[id]).some(r => T.spell(r, CHORDS[id].toks).some(n => Math.abs(n.a) > 1)), id + ' never needs doubles');
eq(roots(SCALES.natural), 'Ab Eb Bb F C G D A E B F# C# G# D# A#', '15 minor keys');
eq(roots(CHORDS.dom7), 'Gb Db Ab Eb Bb F C G D A E B F# C# G#', 'dominant 7 roots');
eq(roots(CHORDS.dim7), 'F C G D A E B F# C# G# D# A#', 'dim7 roots');
ok(roots(SCALES.harmonic).includes('G#') && !roots(SCALES.harmonic).includes('D#'), 'harmonic minor roots');

// Intervals
eq(T.noteId(T.up(N('F#'), 'b6')), 'D', 'm6 above F#');
eq(T.noteId(T.down(N('C'), '3')), 'Ab', 'M3 below C');
eq(T.noteId(T.down(N('F'), '#4')), 'Cb', 'A4 below F');
eq(T.noteId(T.up(N('B'), 'b5')), 'F', 'd5 above B');
eq(T.between(N('C'), N('Ab')), 'b6', 'C-Ab'); eq(T.between(N('C'), N('G#')), '#5', 'C-G#'); eq(T.between(N('B'), N('Ab')), 'bb7', 'B-Ab');
eq(T.intervalName('bb7'), 'diminished 7th', 'names'); eq(T.intervalName('#11'), 'augmented 11th', 'names'); eq(T.intervalName('b9'), 'minor 9th', 'names'); eq(T.intervalName('5'), 'perfect 5th', 'names');
for (const r of T.MAJOR_KEYS) for (const t of ['b2', '2', 'b3', '3', '4', '#4', 'b5', '5', 'b6', '6', 'b7', '7']) {
  ok(T.same(T.down(T.up(r, t), t), r), 'up then down'); eq(T.between(r, T.up(r, t)), t, 'between inverts up');
}

// Diatonic chords
const dia = (r, s, n) => T.diatonic(N(r), s, n).map(c => c ? T.noteId(c.root) + ':' + c.type : '-').join(' ');
eq(dia('Eb', 'major', 4), 'Eb:maj7 F:min7 G:min7 Ab:maj7 Bb:dom7 C:min7 D:min7b5', 'diatonic Eb');
eq(dia('D', 'natural', 3), 'D:min E:dim F:maj G:min A:min Bb:maj C:maj', 'diatonic D minor');
eq(dia('A', 'harmonic', 4), 'A:minMaj7 B:min7b5 - D:min7 E:dom7 F:maj7 G#:dim7', 'diatonic A harmonic minor');

// Typing chord names
const pc = s => { const c = T.parseChord(s); return c && T.noteId(c.root) + ':' + c.type; };
for (const [s, w] of Object.entries({ 'eb-7b5': 'Eb:min7b5', 'Bb7': 'Bb:dom7', 'bb7': 'Bb:dom7', 'b7b5': 'B:dom7b5', 'c#maj7': 'C#:maj7', 'CM7': 'C:maj7', 'Cm7': 'C:min7',
  'CmMaj7': 'C:minMaj7', 'F#dim7': 'F#:dim7', 'Ab+': 'Ab:aug', 'D6/9': 'D:six9', 'G': 'G:maj', 'Gm': 'G:min', 'GM': 'G:maj', 'A7#9': 'A:dom7s9', 'Ezz': 'E:null', 'EbMaj7': 'Eb:maj7', 'E♭Maj7♯11': 'Eb:maj7s11' })) eq(pc(s), w, 'parse ' + s);
// aliases must not collide
const seen = {}; for (const [id, c] of Object.entries(CHORDS)) for (const a of c.alias) { ok(!seen[a], 'alias clash ' + a); seen[a] = id; }
for (const [id, c] of Object.entries(CHORDS)) eq(pc('E' + c.sym), 'E:' + id, 'symbol parses ' + id);
print(`spelled ${spelled} scale/chord + root combinations`);
done('theory');
