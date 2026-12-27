import { EAR_CATS, earPool, build, voice, PROGS, invert, midiOf } from '../js/ear.js';
import { renderPluck, freqOf } from '../js/audio.js';
import { N, CHORDS, up, pitchClass } from '../js/theory.js';
import { eq, ok, done } from './harness.js';
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
eq(Math.round(freqOf(69)), 440, 'A4'); eq(midiOf(N('C'), 48), 48, 'C3'); eq(midiOf(N('B#'), 48), 48, 'B# sounds as C'); eq(midiOf(N('Cb'), 48), 59, 'Cb sounds as B');
eq(invert([48, 52, 55], 1), [52, 55, 60], '1st inversion'); eq(invert([48, 52, 55, 58], 3), [58, 60, 64, 67], '3rd inversion');
for (const c of EAR_CATS) for (const item of earPool(c.id)) for (let i = 0; i < 25; i++) {
  const q = build(item, rnd); ok(q.choices.filter(x => x.id === q.answer).length === 1, 'answer is a choice ' + q.id); ok(q.reveal && q.task && !/undefined|null/.test(q.reveal), 'reveal ' + q.reveal);
  for (const mode of ['melodic', 'harmonic']) {
    const sounds = q.choices.map(x => { const ev = q.play(mode, x.id); ok(ev.every(e => e.m >= 38 && e.m <= 84 && e.t >= 0 && e.d > 0 && e.v > 0 && e.v <= 1), 'sane events ' + q.id); return ev.map(e => e.m + '@' + e.t.toFixed(2)).join(); });
    eq(new Set(sounds).size, sounds.length, `every choice sounds different ${q.id} ${mode}`); eq(q.play(mode).length, q.play(mode, q.answer).length, 'plays the answer');
  }
}
const mel = build(earPool('earChord')[0], rnd); ok(new Set(mel.play('melodic').map(e => e.t)).size === 3 && mel.play('melodic')[1].t > 0.3 && mel.play('harmonic')[2].t < 0.05, 'melodic vs harmonic');
for (const p of PROGS) for (const k of ['C', 'Eb', 'A']) { let prev; for (const [i, c] of voice(N(k), p.ch).entries()) {
  const want = new Set(CHORDS[p.ch[i].type].toks.map(t => pitchClass(up(up(N(k), p.ch[i].deg), t)))); eq([...new Set(c.midis.map(m => m % 12))].sort().join(), [...want].sort().join(), `${p.id} chord ${i} tones`);
  eq(c.midis[0] % 12, pitchClass(c.root), 'root in bass'); if (prev) ok(Math.abs(c.midis[1] - prev) <= 7, 'smooth top voices'); prev = c.midis[1]; } }
// Synth tuning: energy must peak at the exact frequency, within 3 cents
const rate = 44100, power = (x, f) => { let a = 0, b = 0; for (let i = 0; i < x.length; i++) { const w = 2 * Math.PI * f * i / rate; a += x[i] * Math.cos(w); b += x[i] * Math.sin(w); } return a * a + b * b; };
for (const m of [40, 48, 57, 64, 69, 76, 84]) { const f = freqOf(m), x = renderPluck(f, rate, 2.5), p = power(x, f); ok(p > power(x, f * 2 ** (3 / 1200)) && p > power(x, f * 2 ** (-3 / 1200)), 'in tune ' + m); let pk = 0; for (const s of x) pk = Math.max(pk, Math.abs(s)); ok(pk <= 1 && pk > 0.5 && Math.abs(x[x.length - 1]) < 0.01, 'level ' + m); }
done('ear');
