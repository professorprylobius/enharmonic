// Ear-training questions. Everything here is data: lists of {m: midi, t: start, d: length, v: level}.
import { N, SCALES, CHORDS, practicalRoots, up, degree, noteName, chordName, pitchClass, intervalName, spell, omitted } from './theory.js';

export const EAR_CATS = [
  { id: 'earInterval', group: 'Ear', short: 'Intervals', label: 'Intervals' },
  { id: 'earChord', group: 'Ear', short: 'Chord qualities', label: 'Chord qualities' },
  { id: 'earScale', group: 'Ear', short: 'Scales/modes', label: 'Scales, modes' },
  { id: 'earInv', group: 'Ear', short: 'Inversions', label: 'Inversions' },
  { id: 'earProg', group: 'Ear', short: 'Progressions', label: 'Progressions' },
];
const cap = s => s[0].toUpperCase() + s.slice(1);
const IVS = ['b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7', '8'];
const ivLabel = t => t === '#4' ? 'Tritone' : t === '8' ? 'Octave' : cap(intervalName(t));
const QUALS = ['maj', 'min', 'dim', 'aug', 'sus2', 'sus4', 'maj7', 'dom7', 'min7', 'min7b5', 'dim7', 'minMaj7'];
const QUAL_LABEL = { maj: 'Major', min: 'Minor', dim: '°', aug: '+' };
const MODES = ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'natural', 'locrian', 'harmonic', 'majPent', 'minPent', 'minBlues'];
const MODE_LABEL = { major: 'Major / Ionian', natural: 'Minor / Aeolian', harmonic: 'Harmonic Minor', majPent: 'Major Pent', minPent: 'Minor Pent', minBlues: 'Minor Blues' };
const INV = ['Root position', '1st inversion', '2nd inversion', '3rd inversion'];
const INV_QUALS = ['maj', 'min', 'dom7', 'maj7', 'min7'];
const P = s => s.split(' ').map(x => { const [deg, type] = x.split(':'); return { deg, type }; });
export const PROGS = [
  { id: 'I-IV-V-I', label: 'I – IV – V – I', ch: P('1:maj 4:maj 5:maj 1:maj') },
  { id: 'I-V-vi-IV', label: 'I – V – vi – IV', ch: P('1:maj 5:maj 6:min 4:maj') },
  { id: 'vi-IV-I-V', label: 'vi – IV – I – V', ch: P('6:min 4:maj 1:maj 5:maj') },
  { id: 'I-vi-IV-V', label: 'I – vi – IV – V', ch: P('1:maj 6:min 4:maj 5:maj') },
  { id: 'I-bVII-IV-I', label: 'I – ♭VII – IV – I', ch: P('1:maj b7:maj 4:maj 1:maj') },
  { id: 'ii-V-I', label: 'ii7 – V7 – IMaj7', ch: P('2:min7 5:dom7 1:maj7') },
  { id: 'I-vi-ii-V', label: 'IMaj7 – vi7 – ii7 – V7', ch: P('1:maj7 6:min7 2:min7 5:dom7') },
  { id: 'iii-vi-ii-V', label: 'iii7 – vi7 – ii7 – V7', ch: P('3:min7 6:min7 2:min7 5:dom7') },
  { id: 'i-bVII-bVI-V', label: 'i – ♭VII – ♭VI – V', minor: true, ch: P('1:min b7:maj b6:maj 5:maj') },
  { id: 'i-iv-V-i', label: 'i – iv – V7 – i', minor: true, ch: P('1:min 4:min 5:dom7 1:min') },
  { id: 'i-bVI-bIII-bVII', label: 'i – ♭VI – ♭III – ♭VII', minor: true, ch: P('1:min b6:maj b3:maj b7:maj') },
  { id: 'ii-V-i', label: 'ii-7♭5 – V7 – i-7', minor: true, ch: P('2:min7b5 5:dom7 1:min7') },
];

export const midiOf = (n, low) => low + ((pitchClass(n) - low) % 12 + 12) % 12;  // first such pitch at or above `low`
const semis = t => degree(t).semis;
const seq = (ms, step, d, t0 = 0, v = 0.8) => ms.map((m, i) => ({ m, t: t0 + i * step, d, v }));
const block = (ms, d, t0 = 0) => ms.map((m, i) => ({ m, t: t0 + i * 0.012, d, v: 1.3 / Math.sqrt(ms.length + 1) }));
// melodic: one at a time, then nothing; harmonic: together
const chordEvents = (ms, mode, d = 2.4) => mode === 'harmonic' ? block(ms, d) : seq(ms, 0.42, 1.1);
export const scaleEvents = (low, toks) => seq([...toks.map(t => low + semis(t)), low + 12], 0.34, 0.7);
export const spellEvents = (root, toks, isScale) => {   // "Hear it" on the spelling side
  const low = midiOf(root, 48);
  return isScale ? scaleEvents(low, toks) : [...seq(toks.map(t => low + semis(t)), 0.26, 0.7), ...block(toks.map(t => low + semis(t)), 2.2, toks.length * 0.26 + 0.25)];
};
export function invert(ms, inv) { const x = [...ms]; for (let i = 0; i < inv; i++) x.push(x.shift() + 12); return x; }

// Bass on the root; upper voices move as little as possible from chord to chord.
export function voice(key, chords) {
  let prev = null;
  return chords.map(({ deg, type }) => {
    const root = up(key, deg), toks = CHORDS[type].toks;
    const tones = (toks.length > 3 ? toks.slice(1) : toks).map(t => up(root, t));
    let best = null;
    for (let i = 0; i < tones.length; i++) for (const low of [52, 55, 58, 61, 64]) {
      const order = [...tones.slice(i), ...tones.slice(0, i)], v = [midiOf(order[0], low)];
      for (const n of order.slice(1)) v.push(midiOf(n, v[v.length - 1] + 1));
      const cost = prev ? v.reduce((s, m) => s + Math.min(...prev.map(p => Math.abs(p - m))), 0) + 0.3 * Math.abs(v[0] - 58) : Math.abs(v[0] - 58);
      if (v[v.length - 1] <= 77 && (!best || cost < best.cost)) best = { v, cost };
    }
    prev = best.v;
    return { root, type, midis: [midiOf(root, 40), ...best.v] };
  });
}
function progEvents(key, prog, mode) {
  const v = voice(key, prog.ch), out = block(voice(key, [{ deg: '1', type: prog.minor ? 'min' : 'maj' }])[0].midis, 1.2);
  let t = 1.9;                                  // tonic first, a gap, then the progression
  for (const c of v) {
    if (mode === 'harmonic') { out.push(...block(c.midis, 1.05, t)); t += 1.1; }
    else { out.push(...seq(c.midis, 0.2, 0.9, t, 0.6)); t += c.midis.length * 0.2 + 0.35; }
  }
  return out;
}

export function earPool(cat) {
  if (cat === 'earInterval') return IVS.map(x => ({ id: 'ear:iv:' + x, cat, type: 'ear:iv:' + x, typeLabel: `${ivLabel(x)} (ear)`, x }));
  if (cat === 'earChord') return QUALS.map(x => ({ id: 'ear:ch:' + x, cat, type: 'ear:ch:' + x, typeLabel: `${QUAL_LABEL[x] || CHORDS[x].sym} (ear)`, x }));
  if (cat === 'earScale') return MODES.map(x => ({ id: 'ear:sc:' + x, cat, type: 'ear:sc:' + x, typeLabel: `${MODE_LABEL[x] || SCALES[x].short} (ear)`, x }));
  if (cat === 'earInv') return INV_QUALS.flatMap(x => CHORDS[x].toks.map((_, inv) => ({ id: `ear:inv:${x}:${inv}`, cat, type: 'ear:inv:' + inv, typeLabel: `${INV[inv]} (ear)`, x, inv })));
  return PROGS.map(p => ({ id: 'ear:pr:' + p.id, cat, type: 'ear:pr:' + p.id, typeLabel: `${p.label} (ear)`, x: p.id }));
}

// Turn a pool item into a playable question on a random root.
export function build(item, rnd = Math.random) {
  const pick = a => a[Math.floor(rnd() * a.length)];
  const base = { ...item, ear: true, kind: 'choice', label: item.typeLabel };
  const names = ns => ns.map(noteName).join(' ');
  if (item.cat === 'earInterval') {
    const r = pick('C D E F G A B Bb Eb Ab Db F#'.split(' ').map(N).filter(x => Math.abs(up(x, item.x).a) < 2)), low = midiOf(r, 50), down = rnd() < 0.4;
    const play = (mode, x = item.x) => { const ms = [low, low + semis(x)]; return mode === 'harmonic' ? block(ms, 2.2) : seq(down ? ms.reverse() : ms, 0.75, 1.3); };
    return { ...base, task: 'Name the interval', choices: IVS.map(x => ({ id: x, label: ivLabel(x) })), answer: item.x, play,
      reveal: `${noteName(r)} to ${noteName(up(r, item.x))}` };
  }
  if (item.cat === 'earChord') {
    const r = pick(practicalRoots(CHORDS[item.x])), low = midiOf(r, 48);
    return { ...base, task: 'Name the chord quality', choices: QUALS.map(x => ({ id: x, label: QUAL_LABEL[x] || CHORDS[x].sym })), answer: item.x,
      play: (mode, x = item.x) => chordEvents(CHORDS[x].toks.map(t => low + semis(t)), mode), reveal: `${chordName(r, item.x)}: ${names(spell(r, CHORDS[item.x].toks))}` };
  }
  if (item.cat === 'earScale') {
    const r = pick(practicalRoots(SCALES[item.x])), low = midiOf(r, 50);
    return { ...base, task: 'Name the scale or mode', choices: MODES.map(x => ({ id: x, label: MODE_LABEL[x] || SCALES[x].short })), answer: item.x, melodicOnly: true,
      play: (_, x = item.x) => scaleEvents(low, SCALES[x].toks), reveal: `${noteName(r)} ${SCALES[item.x].short}: ${names(spell(r, SCALES[item.x].toks))}` };
  }
  if (item.cat === 'earInv') {
    const c = CHORDS[item.x], r = pick(practicalRoots(c)), low = midiOf(r, 46), ms = c.toks.map(t => low + semis(t)), ns = spell(r, c.toks);
    return { ...base, task: `${cap(c.name)}: name the inversion`, choices: c.toks.map((_, i) => ({ id: i, label: INV[i] })), answer: item.inv,
      play: (mode, x = item.inv) => chordEvents(invert(ms, x), mode),
      reveal: `${chordName(r, item.x)}${item.inv ? ' over ' + noteName(ns[item.inv]) : ''}: ${names([...ns.slice(item.inv), ...ns.slice(0, item.inv)])}` };
  }
  const prog = PROGS.find(p => p.id === item.x), keys = (prog.minor ? 'A D G C F E B' : 'C G D A F Bb Eb Ab').split(' ').map(N);
  const key = pick(keys.filter(k => !prog.ch.some(c => omitted(up(k, c.deg)))));
  return { ...base, task: 'Tonic chord first, then name the progression', choices: PROGS.map(p => ({ id: p.id, label: p.label })), answer: item.x,
    play: (mode, x = item.x) => progEvents(key, PROGS.find(p => p.id === x), mode),
    reveal: `In ${noteName(key)} ${prog.minor ? 'minor' : 'major'}: ${prog.ch.map(c => chordName(up(key, c.deg), c.type)).join('  ')}` };
}
