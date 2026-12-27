// Plucked-string synth on the Web Audio API. Nothing is downloaded, so it works offline.
export const freqOf = midi => 440 * 2 ** ((midi - 69) / 12);

// One plucked note: exact harmonics of the pitch, each decaying faster the higher it is.
export function renderPluck(freq, rate, secs) {
  const out = new Float32Array(Math.floor(rate * secs));
  const count = Math.min(14, Math.floor(rate * 0.42 / freq));
  for (let k = 1; k <= count; k++) {
    const amp = Math.sin(k * Math.PI * 0.21) / k ** 1.15, w = 2 * Math.PI * freq * k / rate;
    const decay = Math.exp(-(1.1 + 0.55 * k + freq / 500) / rate), c = 2 * Math.cos(w);
    let s1 = -Math.sin(w), s2 = -Math.sin(2 * w), env = amp;   // sine recurrence
    for (let i = 0; i < out.length; i++) { const s = c * s1 - s2; s2 = s1; s1 = s; out[i] += s * env; env *= decay; }
  }
  let peak = 0; for (const x of out) peak = Math.max(peak, Math.abs(x));
  const attack = Math.floor(rate * 0.003), release = Math.floor(rate * 0.05);
  for (let i = 0; i < out.length; i++) out[i] *= Math.min(1, i / attack, (out.length - i) / release) / peak;
  return out;
}

let ctx = null, master = null, live = [], silent = null;
const cache = new Map();

// The iPhone silent switch mutes Web Audio unless the page declares itself a playback app.
// Safari 17+ has a setting for that; older versions need a silent media element kept playing.
function beatSilentSwitch() {
  if (navigator.audioSession) { try { navigator.audioSession.type = 'playback'; return; } catch { /* fall through */ } }
  if (!/iPhone|iPad|iPod/.test(navigator.userAgent) || silent) return;
  const bytes = new Uint8Array(44 + 8000), v = new DataView(bytes.buffer);
  const tag = (at, s) => [...s].forEach((ch, i) => { bytes[at + i] = ch.charCodeAt(0); });
  tag(0, 'RIFF'); v.setUint32(4, 8036, true); tag(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); tag(36, 'data'); v.setUint32(40, 8000, true);
  bytes.fill(128, 44);
  silent = new Audio(URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' })));
  silent.loop = true; silent.play().catch(() => { silent = null; });
}

// Call from inside a tap or key press. Safe to call every time.
export async function unlock() {
  if (!ctx) {
    beatSilentSwitch();
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor();
    master = ctx.createGain(); master.gain.value = 0.55;
    master.connect(comp); comp.connect(ctx.destination);
    const b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); b.connect(ctx.destination); b.start();
  }
  if (ctx.state !== 'running') {                // 'suspended', or 'interrupted' after a phone call
    try { await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 600))]); } catch { /* reported below */ }
  }
  return ctx.state === 'running';
}
export const unlocked = () => ctx?.state === 'running';
export const analyser = () => { const a = ctx.createAnalyser(); master.connect(a); return a; };

export function stop() {
  if (!ctx) return;
  for (const { src, g } of live) { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ctx.currentTime, 0.015); try { src.stop(ctx.currentTime + 0.1); } catch { /* already ended */ } }
  live = [];
}
export function play(events) {                  // returns the length in seconds
  stop();
  for (const { m } of events) if (!cache.has(m)) {   // render first, so slow devices still start in time
    const data = renderPluck(freqOf(m), ctx.sampleRate, 3), b = ctx.createBuffer(1, data.length, ctx.sampleRate);
    b.getChannelData(0).set(data); cache.set(m, b);
  }
  const t0 = ctx.currentTime + 0.06; let end = 0;
  for (const { m, t, d, v } of events) {
    const src = ctx.createBufferSource(), g = ctx.createGain(), at = t0 + t;
    src.buffer = cache.get(m); g.gain.setValueAtTime(v, at); g.gain.setTargetAtTime(0, at + d, 0.08);
    src.connect(g); g.connect(master); src.start(at); src.stop(at + d + 0.5);
    live.push({ src, g }); end = Math.max(end, t + d);
  }
  return end;
}
