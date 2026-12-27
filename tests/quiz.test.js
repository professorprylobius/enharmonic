import { N, noteId, noteName, SCALES, CHORDS, up, spell } from '../js/theory.js';
import { grade, explain } from '../js/grade.js';
import { SPELL_CATS, DEFAULT_CATS, pool } from '../js/questions.js';
import * as S from '../js/stats.js';
import { eq, ok, done } from './harness.js';

const all = SPELL_CATS.map(c => c.id), pools = Object.fromEntries(all.map(c => [c, pool(c, all)]));
const find = id => Object.values(pools).flat().find(q => q.id === id) || (() => { throw new Error('no question ' + id); })();
const ns = s => s.split(' ').filter(Boolean).map(N);
const g = (id, s) => grade(find(id), ns(s));
const has = (r, text, label) => ok(r.reasons.join(' ').includes(text), `${label}: ${r.reasons.join(' | ')}`);

// ---- defaults ----
eq(pools.sharps.map(q => q.prompt + '=' + noteId(q.root)), ['1 Sharp=G', '2 Sharps=D', '3 Sharps=A', '4 Sharps=E', '5 Sharps=B', '6 Sharps=F#', '7 Sharps=C#'], 'sharp keys');
eq(pools.flats.map(q => q.prompt + '=' + noteId(q.root)).sort(), ['1 Flat=F', '2 Flats=Bb', '3 Flats=Eb', '4 Flats=Ab', '5 Flats=Db', '6 Flats=Gb', '7 Flats=Cb'], 'flat keys');
eq(pools.majScale.length, 15, '15 major scales'); eq(pools.majChord.length, 45, '15 roots x 3 chord types');
const defaults = DEFAULT_CATS.map(c => pool(c, DEFAULT_CATS));
ok(defaults.every(p => p.length), 'defaults work alone');

// ---- grading scales ----
ok(g('sc:major:Eb', 'Eb F G Ab Bb C D').correct, 'Eb major'); ok(g('sc:major:Eb', 'Eb F G Ab Bb C D Eb').correct, 'octave allowed');
let r = g('sc:major:Eb', 'Eb F G G# Bb C D'); ok(!r.correct, 'G# for Ab is wrong'); eq(r.marks[3], 'enh', 'marked enharmonic'); has(r, 'right pitch but the wrong spelling', 'enh reason'); has(r, 'letter A (E–F–G–A)', 'letter path'); eq(r.reasons.length, 1, 'one reason only');
r = g('sc:major:Cb', 'Cb Db Eb E Gb Ab Bb'); ok(!r.correct, 'E is not Fb'); has(r, 'so it is F♭', 'Fb reason');
r = g('sc:major:Eb', 'Eb F G A Bb C D'); has(r, 'right letter but the wrong accidental', 'accidental reason');
r = g('sc:major:Eb', 'Eb F G Ab Bb C'); has(r, 'Missing D (7)', 'missing'); r = g('sc:major:C', 'E D C F G A B'); has(r, 'wrong order', 'order');
r = g('sc:major:C', 'C D E F G A B D'); ok(!r.correct, 'extra'); has(r, 'does not belong', 'extra reason'); ok(!g('sc:major:C', '').correct, 'empty');
ok(!g('sc:major:B', 'Cb Db Eb E Gb Ab Bb').correct, 'whole scale respelled is wrong');
// ---- key signatures ----
ok(g('sig:B', 'B B C# D# E F# G# A#').correct, 'key then scale'); ok(g('sig:B', 'B C# D# E F# G# A#').correct, 'scale alone names the key');
ok(g('sig:B', 'B C# D# E F# G# A# B').correct, 'scale with octave'); ok(g('sig:B', 'B B C# D# E F# G# A# B').correct, 'key, scale, octave');
r = g('sig:B', 'Cb B C# D# E F# G# A#'); ok(!r.correct, 'Cb is not B'); has(r, '5 Sharps is B major', 'key reason'); eq(r.marks, ['enh', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok'], 'only the key is marked');
r = g('sig:B', 'E E F# G# A B C# D#'); ok(!r.correct, 'wrong key'); has(r, 'not E major', 'wrong key reason'); ok(!g('sig:B', 'B').correct, 'must also spell');
// ---- chords ----
ok(g('ch:maj7:Eb', 'Eb G Bb D').correct, 'EbMaj7'); ok(g('ch:maj7:Eb', 'D Bb G Eb').correct, 'any order');
r = g('ch:dim7:C', 'C Eb Gb A'); ok(!r.correct, 'A is not Bbb'); has(r, 'diminished 7th above C must use the letter B', 'dim7'); eq(r.marks, ['ok', 'ok', 'ok', 'enh'], 'dim7 marks');
r = g('ch:dom7:Gb', 'Gb Bb Db E'); has(r, 'so it is F♭', 'Gb7'); ok(g('ch:dom13:C', 'C E G Bb D A').correct && g('ch:dom13:C', 'C E G Bb D F A').correct, '11 optional in 13');
ok(!g('ch:dom13:C', 'C E G Bb D F# A').correct, 'F# not in C13'); ok(g('ch:dom11:C', 'C G Bb D F').correct, '3 optional in 11'); ok(!g('ch:dom13:C', 'C E G Bb F A').correct, '9 required in 13');
r = g('ch:dom7:C', 'C E G'); has(r, 'Missing B♭ (♭7)', 'missing 7'); r = g('ch:maj:C', 'C E G B'); has(r, 'B does not belong', 'extra note');
r = g('ch:maj:C', 'C F# G'); eq(r.reasons, ['Missing E (3).', 'F♯ does not belong here.'], 'unrelated chord note'); eq(r.marks, ['ok', 'bad', 'ok'], 'unrelated marks');
// ---- single notes ----
const one = (id, s) => grade(find(id), N(s));
eq(find('deg:natural:D:6').prompt, '6 of D Minor', 'prompt'); ok(one('deg:natural:D:6', 'Bb').correct, '6 of D minor'); has(one('deg:natural:D:6', 'A#'), 'letter B', 'A# reason');
eq(find('cn:min7:E:5').prompt, '5th of E-7', 'prompt'); ok(one('cn:min7:E:5', 'B').correct, '5th of E-7'); has(one('cn:dom7b9:A:b9', 'A#'), 'minor 9th above A must use the letter B', 'b9');
ok(one('iv:down:3:C', 'Ab').correct, 'M3 below C'); has(one('iv:down:3:C', 'G#'), 'below C must use the letter A (C–B–A)', 'descending path');
ok(one('rel:min:Eb', 'C').correct && one('rel:maj:G#', 'B').correct, 'relatives'); ok(grade(find('iv:name:#5:C'), '#5').correct && !grade(find('iv:name:#5:C'), 'b6').correct, 'A5 is not m6');
has(grade(find('iv:name:#5:C'), 'b6'), 'Same sound, different interval', 'interval reason');
// ---- naming chords ----
const ch = (id, root, type) => grade(find(id), { root: N(root), type });
ok(ch('rev:dom7:Eb', 'Eb', 'dom7').correct, 'reverse'); has(ch('rev:dom7:Eb', 'D#', 'dom7'), 'wrong spelling for the root', 'reverse root'); has(ch('rev:dom7:Eb', 'Eb', 'maj7'), 'E♭Maj7 would be E♭ G B♭ D', 'reverse quality');
ok(ch('dia:major:4:Eb:2', 'F', 'min7').correct, 'ii of Eb'); eq(grade(find('rev:dom7:Eb'), null).correct, false, 'no answer');

// ---- every question in every pool ----
let count = 0; const ids = new Set();
for (const [cat, p] of Object.entries(pools)) for (const q of p) {
  count++; ok(!ids.has(q.id), 'unique id ' + q.id); ids.add(q.id);
  ok(q.prompt && q.task && q.typeLabel && q.type && q.cat === cat, 'complete ' + q.id); ok(!/undefined|NaN|null/.test(q.prompt + q.task + q.typeLabel), 'clean text ' + q.id);
  const right = q.kind === 'notes' ? (q.named ? [q.root, ...spell(q.root, q.toks)] : spell(q.root, q.toks)) : q.kind === 'note' ? grade(q, null).want[0] : q.kind === 'chord' ? { root: q.root, type: q.type_ } : q.answer;
  const res = grade(q, right); ok(res.correct && !res.reasons.length, 'own answer accepted ' + q.id); ok(!grade(q, null).correct, 'blank rejected ' + q.id);
  if (q.kind === 'notes') { const bad = [...right], n = bad.pop(); bad.push(up(n, 'bb2')); const w = grade(q, bad); ok(!w.correct && w.marks[bad.length - 1] === 'enh', 'respelled last note rejected ' + q.id); }
  if (q.kind === 'note') { const w = grade(q, up(right, 'bb2')); ok(!w.correct && w.reasons[0].includes('wrong spelling'), 'respelled note rejected ' + q.id); }
}
// ---- weak-spot weighting ----
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let d = S.fresh(); const P = { majChord: pools.majChord, majScale: pools.majScale }, weak = find('ch:dom7:Ab');
for (const q of [...pools.majChord, ...pools.majScale]) for (let i = 0; i < 3; i++) S.record(d, q, q !== weak, 1e12 + i);
let hits = 0, other = 0, recent = [];
for (let i = 0; i < 6000; i++) { const q = S.choose(d, P, recent, rnd); ok(!recent.slice(-5).includes(q.id), 'no quick repeats'); recent.push(q.id); if (q === weak) hits++; if (q.id === 'ch:maj:C') other++; }
print(`missed question asked ${hits}x, solid question ${other}x in 6000`); ok(hits > 5 * other && other > 0, 'weak asked at least 5x as often, solid still asked');
ok(S.weight(d, find('ch:dom7:Ab')) > S.weight(d, find('ch:dom7:C')), 'weights'); eq(S.weakest(d, 'q:', 1, 5).map(x => x.label), ['A♭7'], 'weak list');
let share = {}; const big = { majChord: pools.majChord, chordNote: pools.chordNote }; for (let i = 0; i < 2000; i++) { const q = S.choose(S.fresh(), big, [], rnd); share[q.cat] = (share[q.cat] || 0) + 1; } ok(share.majChord > 800, 'big pools do not drown small ones');
// ---- backup ----
const copy = S.clean(JSON.parse(JSON.stringify(d))); eq(copy, d, 'export/import round trip'); eq(S.merge(copy, d), d, 'importing twice changes nothing'); eq(S.merge(S.fresh(), d), d, 'import on a new device');
const throws = x => { try { S.clean(x); return false; } catch { return true; } };
ok(throws(null) && throws({}) && throws([]) && throws({ app: 'enharmonic', v: 2, recs: {}, days: {} }) && throws({ app: 'enharmonic', v: 1 }), 'bad files refused');
eq(S.clean({ app: 'enharmonic', v: 1, recs: { 'q:x': { n: 1, ok: 5, e: 9 }, __proto__x: 1 }, days: {} }).recs, {}, 'bad records dropped');
print(`${count} questions checked`); done('quiz');
