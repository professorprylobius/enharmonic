// Theory engine. A note is a letter plus an accidental count: {l:'E', a:-1} is E flat.
// Spelling = letter steps + position on the line of fifths. Pitch numbers are used only
// for sound and for recognising "right pitch, wrong spelling", never to choose a spelling.

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_FIFTHS = { F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5 };
const LETTER_PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const DEGREE_FIFTHS = [0, 2, 4, -1, 1, 3, 5];     // 1 2 3 4 5 6 7 of a major scale
const DEGREE_SEMIS = [0, 2, 4, 5, 7, 9, 11];

const mod = (n, m) => ((n % m) + m) % m;

// ---------- notes ----------
export const note = (l, a = 0) => ({ l, a });
export function parseNote(text) {
  const m = /^\s*([A-Ga-g])(##|#|x|bb|b|♯♯|♯|♭♭|♭|𝄪|𝄫)?\s*$/u.exec(text);
  if (!m) return null;
  const acc = { '##': 2, x: 2, '𝄪': 2, '♯♯': 2, '#': 1, '♯': 1, b: -1, '♭': -1, bb: -2, '♭♭': -2, '𝄫': -2 };
  return note(m[1].toUpperCase(), m[2] ? acc[m[2]] : 0);
}
export const N = t => { const n = parseNote(t); if (!n) throw new Error('Bad note ' + t); return n; };
export const noteId = n => n.l + (n.a < 0 ? 'b'.repeat(-n.a) : '#'.repeat(n.a));
export const accText = a => a < 0 ? '♭'.repeat(-a) : a === 2 ? '𝄪' : '♯'.repeat(a);
export const noteName = n => n.l + accText(n.a);
export const same = (x, y) => !!x && !!y && x.l === y.l && x.a === y.a;
export const fifths = n => LETTER_FIFTHS[n.l] + 7 * n.a;
export const pitchClass = n => mod(LETTER_PITCH[n.l] + n.a, 12);
export const enharmonic = (x, y) => !same(x, y) && pitchClass(x) === pitchClass(y);

// ---------- degrees / intervals: '1' 'b3' '#11' 'bb7' ----------
export function degree(tok) {
  const m = /^(bb|b|##|#)?(\d+)$/.exec(tok);
  if (!m) throw new Error('Bad degree ' + tok);
  const acc = { undefined: 0, bb: -2, b: -1, '#': 1, '##': 2 }[m[1]];
  const num = +m[2], i = (num - 1) % 7;
  return { num, acc, steps: num - 1, fifths: DEGREE_FIFTHS[i] + 7 * acc,
           semis: DEGREE_SEMIS[i] + 12 * Math.floor((num - 1) / 7) + acc };
}
function move(n, tok, dir) {
  const d = degree(tok);
  const l = LETTERS[mod(LETTERS.indexOf(n.l) + dir * d.steps, 7)];
  const a = (fifths(n) + dir * d.fifths - LETTER_FIFTHS[l]) / 7;
  if (!Number.isInteger(a)) throw new Error(`Spelling fault: ${noteId(n)} ${tok}`);
  return note(l, a);
}
export const up = (n, tok) => move(n, tok, 1);
export const down = (n, tok) => move(n, tok, -1);
export const spell = (root, toks) => toks.map(t => up(root, t));
export function between(lo, hi) {              // ascending interval as a degree token
  const steps = mod(LETTERS.indexOf(hi.l) - LETTERS.indexOf(lo.l), 7);
  const acc = (fifths(hi) - fifths(lo) - DEGREE_FIFTHS[steps]) / 7;
  return (acc < 0 ? 'b'.repeat(-acc) : '#'.repeat(acc)) + (steps + 1);
}
export const degText = tok => tok.replace(/b/g, '♭').replace(/##/g, '𝄪').replace(/#/g, '♯');
export const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
export function intervalName(tok) {
  const { num, acc } = degree(tok), i = (num - 1) % 7;
  if (num === 1 && acc === 0) return 'root';
  const perfect = i === 0 || i === 3 || i === 4;
  const q = perfect ? { '-2': 'doubly diminished', '-1': 'diminished', 0: 'perfect', 1: 'augmented', 2: 'doubly augmented' }
                    : { '-2': 'diminished', '-1': 'minor', 0: 'major', 1: 'augmented', 2: 'doubly augmented' };
  return `${q[acc]} ${num === 8 ? 'octave' : ordinal(num)}`;
}

// ---------- scales and chords ----------
// key: where the root sits relative to its parent major key on the line of fifths
// (a minor root belongs to the key 3 flats away, a dominant root to the key 1 flat away...).
const f = s => s.split(' ');
export const SCALES = {
  major:     { name: 'Major Scale', short: 'Major', toks: f('1 2 3 4 5 6 7'), key: 0 },
  natural:   { name: 'Natural Minor Scale', short: 'Minor', toks: f('1 2 b3 4 5 b6 b7'), key: -3 },
  harmonic:  { name: 'Harmonic Minor Scale', short: 'Harmonic Minor', toks: f('1 2 b3 4 5 b6 7'), key: -3 },
  ionian:    { name: 'Ionian', short: 'Ionian', toks: f('1 2 3 4 5 6 7'), key: 0 },
  dorian:    { name: 'Dorian', short: 'Dorian', toks: f('1 2 b3 4 5 6 b7'), key: -2 },
  phrygian:  { name: 'Phrygian', short: 'Phrygian', toks: f('1 b2 b3 4 5 b6 b7'), key: -4 },
  lydian:    { name: 'Lydian', short: 'Lydian', toks: f('1 2 3 #4 5 6 7'), key: 1 },
  mixolydian:{ name: 'Mixolydian', short: 'Mixolydian', toks: f('1 2 3 4 5 6 b7'), key: -1 },
  aeolian:   { name: 'Aeolian', short: 'Aeolian', toks: f('1 2 b3 4 5 b6 b7'), key: -3 },
  locrian:   { name: 'Locrian', short: 'Locrian', toks: f('1 b2 b3 4 b5 b6 b7'), key: -5 },
  majPent:   { name: 'Major Pentatonic', short: 'Major Pentatonic', toks: f('1 2 3 5 6'), key: 0 },
  minPent:   { name: 'Minor Pentatonic', short: 'Minor Pentatonic', toks: f('1 b3 4 5 b7'), key: -3 },
  minBlues:  { name: 'Minor Blues Scale', short: 'Minor Blues', toks: f('1 b3 4 b5 5 b7'), key: -3, hint: 'blue note as ♭5' },
  majBlues:  { name: 'Major Blues Scale', short: 'Major Blues', toks: f('1 2 b3 3 5 6'), key: 0, hint: 'blue note as ♭3' },
};
export const CHORDS = {
  maj:     { sym: '', name: 'major triad', toks: f('1 3 5'), key: 0, alias: ['maj', 'major', 'M', 'ma'] },
  dom7:    { sym: '7', name: 'dominant 7th', toks: f('1 3 5 b7'), key: -1, alias: ['7', 'dom7'] },
  maj7:    { sym: 'Maj7', name: 'major 7th', toks: f('1 3 5 7'), key: 0, alias: ['maj7', 'M7', 'ma7', '△', '△7', 'major7'] },
  min:     { sym: '-', name: 'minor triad', toks: f('1 b3 5'), key: -3, alias: ['-', 'm', 'min', 'mi', 'minor'] },
  sus2:    { sym: 'sus2', name: 'sus2', toks: f('1 2 5'), key: 0, alias: ['sus2'] },
  sus4:    { sym: 'sus4', name: 'sus4', toks: f('1 4 5'), key: 0, alias: ['sus4', 'sus'] },
  maj6:    { sym: 'Maj6', name: 'major 6th', toks: f('1 3 5 6'), key: 0, alias: ['6', 'maj6', 'M6', 'ma6'] },
  min6:    { sym: 'Min6', name: 'minor 6th', toks: f('1 b3 5 6'), key: -3, alias: ['-6', 'm6', 'min6', 'mi6'] },
  dim:     { sym: '°', name: 'diminished triad', toks: f('1 b3 b5'), key: -5, alias: ['°', 'o', 'dim'] },
  dim7:    { sym: '°7', name: 'diminished 7th', toks: f('1 b3 b5 bb7'), key: -5, alias: ['°7', 'o7', 'dim7'] },
  aug:     { sym: '+', name: 'augmented triad', toks: f('1 3 #5'), key: 0, alias: ['+', 'aug'] },
  dom7b5:  { sym: '7♭5', name: 'dominant 7♭5', toks: f('1 3 b5 b7'), key: -1, alias: ['7b5'] },
  dom9:    { sym: '9', name: 'dominant 9th', toks: f('1 3 5 b7 9'), key: -1, alias: ['9'] },
  min9:    { sym: '-9', name: 'minor 9th', toks: f('1 b3 5 b7 9'), key: -3, alias: ['-9', 'm9', 'min9', 'mi9'] },
  maj9:    { sym: 'Maj9', name: 'major 9th', toks: f('1 3 5 7 9'), key: 0, alias: ['maj9', 'M9', 'ma9', '△9'] },
  min7:    { sym: '-7', name: 'minor 7th', toks: f('1 b3 5 b7'), key: -3, alias: ['-7', 'm7', 'min7', 'mi7'] },
  min7b5:  { sym: '-7♭5', name: 'half-diminished', toks: f('1 b3 b5 b7'), key: -5, alias: ['-7b5', 'm7b5', 'min7b5', 'mi7b5', 'ø', 'ø7'] },
  minMaj7: { sym: '-Maj7', name: 'minor major 7th', toks: f('1 b3 5 7'), key: -3, alias: ['-maj7', 'mmaj7', 'minmaj7', 'mM7', '-M7', '-△7', '-△'] },
  dom7sus4:{ sym: '7sus4', name: 'dominant 7sus4', toks: f('1 4 5 b7'), key: -1, alias: ['7sus4', '7sus'] },
  add9:    { sym: 'add9', name: 'add9', toks: f('1 3 5 9'), key: 0, alias: ['add9', 'add2'] },
  six9:    { sym: '6/9', name: '6/9', toks: f('1 3 5 6 9'), key: 0, alias: ['6/9', '69'] },
  dom11:   { sym: '11', name: 'dominant 11th', toks: f('1 3 5 b7 9 11'), key: -1, optional: ['3'], alias: ['11'] },
  min11:   { sym: '-11', name: 'minor 11th', toks: f('1 b3 5 b7 9 11'), key: -3, alias: ['-11', 'm11', 'min11', 'mi11'] },
  maj7s11: { sym: 'Maj7♯11', name: 'major 7♯11', toks: f('1 3 5 7 #11'), key: 1, alias: ['maj7#11', 'M7#11', 'ma7#11', '△7#11'] },
  dom13:   { sym: '13', name: 'dominant 13th', toks: f('1 3 5 b7 9 11 13'), key: -1, optional: ['11'], alias: ['13'] },
  min13:   { sym: '-13', name: 'minor 13th', toks: f('1 b3 5 b7 9 11 13'), key: -2, optional: ['11'], alias: ['-13', 'm13', 'min13', 'mi13'] },
  maj13:   { sym: 'Maj13', name: 'major 13th', toks: f('1 3 5 7 9 11 13'), key: 0, optional: ['11'], alias: ['maj13', 'M13', 'ma13', '△13'] },
  dom7b9:  { sym: '7♭9', name: 'dominant 7♭9', toks: f('1 3 5 b7 b9'), key: -1, alias: ['7b9'] },
  dom7s9:  { sym: '7♯9', name: 'dominant 7♯9', toks: f('1 3 5 b7 #9'), key: -1, alias: ['7#9'] },
  dom7s5:  { sym: '7♯5', name: 'dominant 7♯5', toks: f('1 3 #5 b7'), key: -1, alias: ['7#5', '+7', 'aug7', '7+'] },
};
export const chordName = (root, type) => noteName(root) + CHORDS[type].sym;

// "Eb-7b5" / "c#maj7" -> {root, type}; type is null while the quality is unfinished or unknown.
const aliasMap = new Map();
for (const [id, c] of Object.entries(CHORDS)) for (const a of c.alias) aliasMap.set(a, id);
const aliasLower = new Map();
for (const [a, id] of aliasMap) if (!/M/.test(a)) aliasLower.set(a.toLowerCase(), id);
export function parseChord(text) {
  const t = text.replace(/\s+/g, '').replace(/♭/g, 'b').replace(/♯/g, '#').replace(/[−–]/g, '-');
  const m = /^([A-Ga-g])(##|#|x|bb|b)?(.*)$/.exec(t);
  if (!m) return null;
  const root = parseNote(m[1] + (m[2] || ''));
  const q = m[3];
  const type = q === '' ? 'maj' : aliasMap.get(q) || aliasLower.get(q.toLowerCase()) || null;
  return { root, type, quality: q };
}
const simple = tok => tok.replace(/\d+/, d => (d - 1) % 7 + 1);
export function chordTypeOf(notes) {           // root-position notes -> chord type id
  const toks = notes.map(n => between(notes[0], n)).join(' ');
  return Object.keys(CHORDS).find(id => CHORDS[id].toks.map(simple).join(' ') === toks) || null;
}

// ---------- practical roots ----------
// E#, B# and Fb are never roots. C# and Cb are left out of the quiz by choice. Natural roots always stay. A sharp or flat root stays when it
// needs no double accidentals inside a real key (up to 7 sharps/flats), or when its one double
// accidental is genuine because its key is simpler than the enharmonic twin's (G# harmonic minor, F#7#9).
const OMITTED = ['C#', 'Cb'];
export const omitted = root => OMITTED.includes(noteId(root));
const ROOTS = 'C D E F G A B D# F# G# A# Db Eb Gb Ab Bb'.split(' ').map(N);
const TWIN = { 'D#': 'Eb', 'F#': 'Gb', 'G#': 'Ab', 'A#': 'Bb',
               Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' };
export function practicalRoots(def) {
  const doubles = r => spell(r, def.toks).filter(n => Math.abs(n.a) > 1).length;
  const sig = r => Math.abs(fifths(r) + def.key);
  return ROOTS.filter(r => {
    if (r.a === 0) return true;
    if (sig(r) > 7) return false;
    const d = doubles(r);
    return d === 0 || (d === 1 && sig(r) < sig(N(TWIN[noteId(r)])));
  }).sort((x, y) => fifths(x) - fifths(y));
}
export const MAJOR_KEYS = practicalRoots(SCALES.major);

export function diatonic(root, scaleId, size) { // size 3 or 4; unnamed or impractical chords are null
  const s = spell(root, SCALES[scaleId].toks);
  return s.map((r, i) => {
    const notes = Array.from({ length: size }, (_, k) => s[(i + 2 * k) % 7]);
    const type = chordTypeOf(notes);
    return type && Math.abs(r.a) < 2 ? { root: r, type, notes } : null;
  });
}
