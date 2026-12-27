import { noteName, noteId, note, parseChord, CHORDS, degText, accText } from './theory.js';
import { SPELL_CATS, DEFAULT_CATS, pool } from './questions.js';
import { EAR_CATS, earPool, build, spellEvents } from './ear.js';
import { grade } from './grade.js';
import { CELLS, scramble } from './keys.js';
import * as S from './stats.js';
import * as audio from './audio.js';

const VERSION = '1.0';
const $ = id => document.getElementById(id);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};
const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== 'list') el[k] = v;
    else if (v !== null && v !== undefined && v !== false) el.setAttribute(k, v);
  }
  el.append(...kids.flat(3).filter(x => x !== null && x !== undefined && x !== false));
  return el;
};

// Serif accidentals come from a wider font; wrapping them lets CSS close the gap.
const mus = t => t.split(/([♭♯𝄪]+)/u).filter(Boolean).map(x => /[♭♯𝄪]/u.test(x) ? h('span', { className: x[0] === '♭' ? 'acc flat' : 'acc' }, x) : x);

// ---------- state ----------
const ALL = [...SPELL_CATS, ...EAR_CATS], known = new Set(ALL.map(c => c.id));
const saved = store.get('enharmonic.settings') || {};
const settings = { on: (Array.isArray(saved.on) ? saved.on : [...DEFAULT_CATS, 'earInterval', 'earChord']).filter(x => known.has(x)),
  playback: saved.playback === 'harmonic' ? 'harmonic' : 'melodic', mode: ['spell', 'ear'].includes(saved.mode) ? saved.mode : 'spell' };
let data; try { data = S.clean(store.get('enharmonic.data')); } catch { data = S.fresh(); }
for (const [cats, first] of [[SPELL_CATS, DEFAULT_CATS], [EAR_CATS, ['earInterval']]]) if (!cats.some(c => settings.on.includes(c.id))) settings.on.push(...first);

let mode = settings.mode, quizMode = mode;     // quizMode: which quiz the Progress tab came from
const sides = { spell: null, ear: null };      // each side keeps its own question while you switch tabs
let keys = null;                              // where the note letters sit, reshuffled for every question
const pools = {}, recent = [], cue = {};       // cue: a category just ticked, asked next
const st = () => sides[quizMode];
const saveSettings = () => store.set('enharmonic.settings', settings);
let warned = false;
function saveData() { if (!store.set('enharmonic.data', data) && !warned) { warned = true; toast('Progress cannot be saved on this device. Export a backup.'); } }

let toastTimer;
function toast(text) { $('toast').textContent = text; $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3200); }

// ---------- questions ----------
function getPools(side) {
  const cats = (side === 'ear' ? EAR_CATS : SPELL_CATS).map(c => c.id).filter(id => settings.on.includes(id));
  const key = cats.join();
  if (pools[side]?.key !== key) pools[side] = { key, map: Object.fromEntries(cats.map(id => [id, side === 'ear' ? earPool(id) : pool(id, cats)])) };
  return pools[side].map;
}
function next(side = quizMode) {
  let map = getPools(side);
  if (map[cue[side]]) map = { [cue[side]]: map[cue[side]] };
  cue[side] = null;
  const item = S.choose(data, map, side === 'ear' ? recent.slice(-1) : recent);
  if (side === 'spell') keys = scramble(keys);
  recent.push(item.id); if (recent.length > 20) recent.shift();
  sides[side] = { q: side === 'ear' ? build(item) : item, notes: [], open: false, chord: { root: null, qual: '' }, picked: null, result: null, played: false };
}
function submit(give = false) {
  const s = st(), q = s.q;
  if (s.result) return advance();
  let answer = null;
  if (!give) {
    if (q.kind === 'notes') answer = s.notes.length ? s.notes : null;
    else if (q.kind === 'note') answer = s.notes[0] || null;
    else if (q.kind === 'chord') {
      const c = currentChord();
      if (c && !c.type) return toast(`“${s.chord.qual}” is not a chord quality I know.`);
      answer = c;
    } else answer = s.picked;
    if (answer === null) return toast(q.ear ? 'Pick an answer first.' : 'Enter an answer first.');
  }
  s.gave = give; s.result = grade(q, answer);
  S.record(data, q, s.result.correct, Date.now()); saveData(); render();
}
function advance() { audio.stop(); next(); render(); if (quizMode === 'ear') playQuestion(); }
const currentChord = () => { const c = st().chord; return c.root ? parseChord(noteId(c.root) + c.qual) : null; };

// ---------- answer entry ----------
const limit = () => st().q.kind === 'note' ? 1 : 10;
function addNote(l) {
  const s = st(); if (s.result) return;
  if (s.q.kind === 'chord') s.chord.root = note(l);
  else { if (s.q.kind === 'note') s.notes = []; if (s.notes.length < limit()) s.notes.push(note(l)); s.open = true; }
  render();
}
function bend(by) {
  const s = st(); if (s.result) return;
  const n = s.q.kind === 'chord' ? s.chord.root : s.notes[s.notes.length - 1];
  if (n) n.a = Math.max(-2, Math.min(2, n.a + by));
  render();
}
function erase(whole) {
  const s = st(), c = s.chord; if (s.result) return;
  if (s.q.kind !== 'chord') { s.notes.pop(); s.open = s.notes.length > 0; }
  else if (c.qual) c.qual = whole ? '' : c.qual.slice(0, -1);
  else if (c.root?.a && !whole) c.root.a = 0; else c.root = null;
  render();
}
function pick(id) { const s = st(); if (s.result) return; s.picked = id; submit(); }

// ---------- sound ----------
async function sound(events) {
  if (!await audio.unlock()) { toast('Sound is blocked. Tap Play again.'); return false; }
  audio.play(events); return true;
}
async function playQuestion(choice) {
  const s = sides.ear;
  if (await sound(s.q.play(settings.playback, choice)) && !s.played) { s.played = true; render(); }
}
const hear = () => { const q = st().q; if (q.ear) return playQuestion(); const ev = spellSound(q); if (ev) sound(ev); };
function spellSound(q) {
  if (q.kind === 'notes') return spellEvents(q.root, q.toks, q.ordered);
  if (q.kind === 'chord') return spellEvents(q.root, CHORDS[q.type_].toks, false);
  if (q.lo) return spellEvents(q.lo, ['1', q.answer], false);
  return q.dir < 0 ? spellEvents(st().result.want[0], ['1', q.tok], false) : spellEvents(q.from, ['1', q.tok], false);
}

// ---------- rendering ----------
const key = (label, onclick, cls = '', extra = {}) => h('button', { className: 'k ' + cls, onclick, type: 'button', ...extra }, label);
const CHOICE_KEYS = '1234567890-=[]';

function renderChecklist() {
  const groups = [...new Set(ALL.map(c => c.group))];
  $('checklist').replaceChildren(...groups.map(g => h('div', { className: `group ${g === 'Ear' ? 'ear two' : 'spell'}${g === 'Chords' ? ' two' : ''}`, role: 'group', 'aria-label': g }, h('h2', {}, g === 'Ear' ? 'Ear training' : g),
    ALL.filter(c => c.group === g).map(c => h('label', { className: 'item', title: c.label },
      h('input', { type: 'checkbox', checked: settings.on.includes(c.id), 'aria-label': c.label, onchange: e => toggle(c, e.target) }),
      h('span', { className: 'short' }, c.short), h('span', { className: 'long' }, c.label))))));
}
function toggle(cat, box) {
  const side = cat.group === 'Ear' ? 'ear' : 'spell', mates = (side === 'ear' ? EAR_CATS : SPELL_CATS).map(c => c.id);
  if (!box.checked && settings.on.filter(x => mates.includes(x)).length === 1) { box.checked = true; return toast('Keep at least one category on.'); }
  settings.on = box.checked ? [...settings.on, cat.id] : settings.on.filter(x => x !== cat.id);
  saveSettings();
  if (box.checked) cue[side] = cat.id; else if (cue[side] === cat.id) cue[side] = null;
  const s = sides[side];                        // drop an unanswered question the ticked categories no longer ask
  if (s && !s.result && !getPools(side)[s.q.cat]?.some(q => q.id === s.q.id)) { audio.stop(); next(side); render(); }
}
function renderHeader() {
  document.body.dataset.mode = mode;
  for (const b of $('tabs').children) b.dataset.mode === mode ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  const t = data.days[S.dayOf(Date.now())];
  $('score').textContent = t ? `${t.ok} of ${t.n} today` : '';
}
function render() {
  renderHeader();
  if (mode === 'progress') return renderProgress();
  const s = st(), q = s.q; $('quiz').replaceChildren(...(q.ear ? earQuestion(s) : spellQuestion(s)));
  $('pad').replaceChildren(...(s.result ? resultPad(s) : q.kind === 'choice' ? choicePad(s) : notePad(s)));
  const list = $('quiz'); if (s.result) list.scrollTop = 0;
}
function spellQuestion(s) {
  const q = s.q, marks = s.result?.marks || [], out = [h('h1', { className: 'prompt' + (q.prompt.length > 9 ? ' long' : '') + (q.notes ? ' notes' : '') }, mus(q.prompt)), h('p', { className: 'task' }, q.task)];
  if (q.kind === 'choice') { if (s.result && s.picked) out.push(h('div', { className: 'entry' }, chip(q.choices.find(c => c.id === s.picked).label, s.result.correct ? 'ok' : 'bad'))); return out; }
  const e = h('div', { className: 'entry', 'aria-live': 'polite', 'aria-label': 'Your answer' });
  if (q.kind === 'chord') {
    const c = s.chord; if (c.root || c.qual) e.append(chip((c.root ? noteName(c.root) : '?') + prettyQual(c.qual), marks[0]));
  } else s.notes.forEach((n, i) => e.append(chip(noteName(n), marks[i], q.named && i === 0 && (s.notes.length === 1 || s.notes[1] && s.notes[1].l === n.l))));
  if (!s.result) e.append(h('span', { className: 'caret' }));
  out.push(e);
  if (!s.result) out.push(h('p', { className: 'kbd' }, q.kind === 'chord' ? 'Type it: Eb-7b5, F#maj7, Dm9, G°7 (or Go7). Enter to check.'
    : q.kind === 'note' ? 'Type it: Eb, F#, Bbb. Enter to check.' : 'Type it: Eb G Bb D. Put a space before a B note, or press Shift-B. Enter to check.'));
  return out;
}
const chip = (text, cls = '', isKey) => h('span', { className: `n ${cls || ''} ${isKey ? 'key' : ''}` }, mus(text));
const prettyQual = s => s.replace(/b(?=\d)/g, '♭').replace(/#/g, '♯').replace(/^o/, '°').replace(/^maj/, 'Maj').replace(/^-maj/, '-Maj').replace(/^Maj$/, '');
function earQuestion(s) {
  const q = s.q, seg = (id, label) => h('button', { type: 'button', 'aria-pressed': String(settings.playback === id), onclick: () => setPlayback(id) }, label);
  return [h('h1', { className: 'prompt long' }, s.result ? mus(q.choices.find(c => c.id === q.answer).label) : s.played ? 'What do you hear?' : 'Ready to listen'),
    h('p', { className: 'task' }, q.task),
    h('div', { className: 'playrow' }, key(s.played ? 'Replay' : 'Play', () => playQuestion(), 'go', { style: 'min-width:112px' }),
      q.melodicOnly ? null : h('div', { className: 'seg', role: 'group', 'aria-label': 'Playback' }, seg('melodic', 'Melodic'), seg('harmonic', 'Harmonic'))),
    s.result ? null : h('p', { className: 'kbd' }, 'Space replays, H switches melodic and harmonic, number keys answer.')].filter(Boolean);
}
function setPlayback(id) { settings.playback = id; saveSettings(); render(); playQuestion(); }

const giveUp = () => key('Show answer', () => submit(true), 'slim');
function notePad(s) {
  const q = s.q, isChord = q.kind === 'chord', ready = isChord ? s.chord.root : s.notes.length;
  const cur = isChord ? currentChord() : null, many = isChord && q.qualities.length > 10;   // many qualities: save a row
  const put = (el, row, col) => { el.style.gridArea = `${row + 1} / ${col + 1}`; return el; };
  const check = key('Check', () => submit(), 'go' + (many ? ' slim' : ''), { disabled: !ready });
  return [
    h('div', { className: 'keys' + (many ? ' six' : '') },
      keys.map((l, i) => put(key(l, () => addNote(l), 'note', { 'data-note': l }), ...CELLS[i])),
      put(key('♭', () => bend(-1), 'note acc-key', { 'aria-label': 'Flat' }), 0, 2), put(key('♯', () => bend(1), 'note acc-key', { 'aria-label': 'Sharp' }), 1, 2),
      put(key('Delete', () => erase(true), 'slim'), 1, 4), many ? [put(giveUp(), 0, 5), put(check, 1, 5)] : null),
    isChord ? h('div', { className: 'grid' + (many ? ' small' : ''), style: `--cols:${many ? 5 : Math.min(q.qualities.length, q.qualities.length > 4 ? 3 : 4)}` }, q.qualities.map(t => key({ maj: 'Major', min: 'Minor' }[t] || CHORDS[t].sym, () => { s.chord.qual = CHORDS[t].alias[0]; render(); }, '', { 'aria-pressed': String((cur ? cur.type : s.chord.qual && CHORDS[t].alias.includes(s.chord.qual) && t) === t) }))) : null,
    many ? null : h('div', { className: 'row' }, giveUp(), check),
  ].filter(Boolean);
}
function choicePad(s) {
  const n = s.q.choices.length, long = s.q.cat === 'earProg';
  return [h('div', { className: 'grid', style: `--cols:${long || n <= 4 ? 2 : 3}` }, s.q.choices.map((c, i) => key([c.label, h('span', { className: 'hk' }, CHOICE_KEYS[i])], () => pick(c.id), '', { disabled: !!s.q.ear && !s.played }))),
    h('div', { className: 'row' }, giveUp())];
}
function resultPad(s) {
  const q = s.q, r = s.result, picked = q.choices?.find(c => c.id === s.picked), right = q.choices?.find(c => c.id === q.answer);
  const enh = !r.correct && r.reasons.length && r.reasons.every(x => /right pitch but|Same sound/.test(x));
  const verdict = r.correct ? 'Correct' : s.gave ? 'Answer' : enh ? 'Right sound, wrong spelling' : 'Not quite';
  const toks = q.kind === 'notes' ? q.toks : q.kind === 'chord' ? CHORDS[q.type_].toks : null;
  const answer = h('div', { className: 'answer' });
  if (q.kind === 'chord') answer.append(h('span', {}, mus(noteName(q.root) + CHORDS[q.type_].sym), h('small', {}, CHORDS[q.type_].name)));
  if (q.ear) answer.hidden = true;
  else if (q.kind === 'choice') answer.append(h('span', {}, mus(right.label)));
  else r.want.forEach((n, i) => answer.append(h('span', {}, mus(noteName(n)), toks && h('small', {}, degText(toks[i]) + (q.optional?.includes(toks[i]) ? ' opt.' : '')))));
  const reasons = q.ear && picked && !r.correct ? [`You picked ${picked.label}.`] : r.reasons;
  return [h('div', { className: 'result', role: 'status' }, h('div', { className: 'verdict ' + (r.correct ? 'good' : s.gave ? '' : 'miss') }, verdict), answer,
      q.reveal && h('p', {}, q.reveal), reasons.length ? h('ul', {}, reasons.map(x => h('li', {}, x))) : null),
    h('div', { className: 'row' }, key('Hear it', hear), q.ear && picked && !r.correct ? key('Hear my pick', () => playQuestion(s.picked)) : null, key('Next', advance, 'go'))];
}

// ---------- progress and backup ----------
// Old answers to questions the quiz no longer asks stay in the history but are not listed as weak spots.
let live = null;
function askable(r) {
  if (!live) {
    const cats = SPELL_CATS.map(c => c.id), items = [...cats.flatMap(id => pool(id, cats)), ...EAR_CATS.flatMap(c => earPool(c.id))];
    live = new Set(items.flatMap(q => S.keysOf(q).map(([k]) => k)));
  }
  return live.has(r.key);
}
function renderProgress() {
  const days = Object.values(data.days), sum = k => days.reduce((a, d) => a + d[k], 0), n = sum('n');
  const list = (title, rows) => rows.length ? h('section', {}, h('h3', {}, title), h('div', { className: 'weak' }, rows.flatMap(r => [h('span', {}, r.label.replace(/^([A-G])([b#]+)$/, (_, l, a) => l + accText(a[0] === 'b' ? -a.length : a.length))), h('span', {}, `${r.ok} of ${r.n} right`)]))) : null;
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: e => importFile(e.target.files[0]) });
  const weak = [list('Questions to work on', S.weakest(data, 'q:', 1, 8, askable)), list('Types to work on', S.weakest(data, 't:', 3, 5, askable)), list('Roots to work on', S.weakest(data, 'r:', 4, 5, askable))].filter(Boolean);
  $('quiz').replaceChildren(h('div', { className: 'progress' },
    h('section', {}, h('h3', {}, n ? `${sum('ok')} of ${n} right over ${days.length} ${days.length === 1 ? 'day' : 'days'}` : 'No answers yet'),
      h('p', {}, n ? 'Weak spots are asked more often until you get them right.' : 'Answer some questions and your weak spots will show up here.')), ...weak,
    h('section', {}, h('h3', {}, 'Backup'), h('p', {}, 'Progress lives only on this device. Export a file to back it up or move it. Importing merges: the newer result wins.'),
      h('div', { className: 'actions' }, key('Export', exportFile), key('Import', () => file.click()), resetButton(), file)),
    h('p', { id: 'offline' }, `Version ${VERSION}`)));
  offlineState();
}
function resetButton() {
  let armed = false;
  return key('Reset progress', e => {
    if (!armed) { armed = true; e.target.textContent = 'Tap again to erase everything'; setTimeout(() => { if (e.target.isConnected) { armed = false; e.target.textContent = 'Reset progress'; } }, 4000); return; }
    data = S.fresh(); saveData(); render(); toast('Progress erased.');
  });
}
async function exportFile() {
  const name = `enharmonic-${S.dayOf(Date.now())}.json`;
  const file = new File([JSON.stringify({ ...data, on: settings.on })], name, { type: 'application/json' });
  if (navigator.maxTouchPoints > 1 && navigator.canShare?.({ files: [file] })) {   // iPhone: Save to Files, AirDrop...
    try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file); h('a', { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
async function importFile(file) {
  if (!file) return;
  try {
    let raw; try { raw = JSON.parse(await file.text()); } catch { throw new Error('That file is not an Enharmonic backup.'); }
    const incoming = S.clean(raw); data = S.merge(data, incoming); saveData();
    const on = (incoming.on || []).filter(x => known.has(x));
    if ([SPELL_CATS, EAR_CATS].every(g => g.some(c => on.includes(c.id)))) { settings.on = on; saveSettings(); renderChecklist(); sides.spell = sides.ear = null; next('spell'); next('ear'); }
    render(); toast('Backup imported.');
  } catch (err) { toast(err.message); }
}
async function offlineState() {
  const ready = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration().then(r => !!r?.active).catch(() => false);
  if ($('offline')) $('offline').textContent = `Version ${VERSION}. ${ready ? 'Ready to use offline.' : 'Not stored for offline use yet.'}`;
}

// ---------- input ----------
function setMode(m) {
  audio.stop(); mode = m;
  if (m !== 'progress') { quizMode = m; settings.mode = m; saveSettings(); }
  render(); if (m === 'ear' && !sides.ear.result) playQuestion();
}
$('tabs').addEventListener('click', e => { const m = e.target.dataset.mode; if (m && m !== mode) setMode(m); });
// iOS only allows sound to start inside a tap, so on the ear side every tap tries until it is running.
// The spelling side leaves audio alone, so it does not interrupt music you are playing.
for (const type of ['touchend', 'click', 'keydown']) document.addEventListener(type, () => { if (mode === 'ear' && !audio.unlocked()) audio.unlock(); }, { capture: true, passive: true });
// Mouse and touch never leave focus on a control, so Enter and Space stay with the quiz.
document.addEventListener('click', () => setTimeout(() => { if (!tabbing) document.activeElement?.blur?.(); }));
let tabbing = false;
document.addEventListener('pointerdown', () => { tabbing = false; }, true);

document.addEventListener('keydown', e => {
  if (e.key === 'Tab') { tabbing = true; return; }
  if (e.metaKey || e.ctrlKey || e.altKey && !/[#♯♭°øo]/.test(e.key) || mode === 'progress') return;
  const onControl = tabbing && document.activeElement !== document.body;
  if (onControl && (e.key === ' ' || e.key === 'Enter')) return;
  const s = st(), q = s.q, k = e.key, eat = () => e.preventDefault();
  if (k === 'Enter') { eat(); if (!e.repeat) submit(); return; }
  if (k === 'Escape') { eat(); if (!s.result) submit(true); return; }
  if (s.result) { if (k === ' ' || k === 'r' || k === 'R') { eat(); hear(); } return; }
  if (q.kind === 'choice') {
    if (q.ear && (k === ' ' || k === 'r')) { eat(); playQuestion(); return; }
    if (q.ear && k === 'h' && !q.melodicOnly) { eat(); setPlayback(settings.playback === 'melodic' ? 'harmonic' : 'melodic'); return; }
    const c = q.choices[CHOICE_KEYS.indexOf(k)]; if (c && k.length === 1 && (!q.ear || s.played)) { eat(); pick(c.id); } return;
  }
  if (k === 'Backspace') { eat(); erase(false); return; }
  if (q.kind === 'chord') {
    const c = s.chord; if (k.length !== 1) return; eat();
    if (!c.root) { if (/[a-gA-G]/.test(k)) addNote(k.toUpperCase()); return; }
    if (!c.qual && (k === 'b' || k === '♭') && c.root.a <= 0 && c.root.a > -2) return bend(-1);
    if (!c.qual && (k === '#' || k === '♯') && c.root.a >= 0 && c.root.a < 2) return bend(1);
    if (k !== ' ' && c.qual.length < 10) { c.qual += k; render(); } return;
  }
  const last = s.notes[s.notes.length - 1];
  if (k === 'b' && s.open && last && last.a <= 0 && last.a > -2) { eat(); bend(-1); }
  else if (/^[a-gA-G]$/.test(k)) { eat(); addNote(k.toUpperCase()); }
  else if (['#', '♯', '=', '+', 'ArrowUp'].includes(k)) { eat(); bend(1); }
  else if (['-', '♭', 'ArrowDown'].includes(k)) { eat(); bend(-1); }
  else if (k === 'x' && last) { eat(); last.a = 2; render(); }
  else if (k === ' ' || k === ',') { eat(); s.open = false; }
});

// ---------- start ----------
Object.defineProperty(window, '__enharmonic', { value: { state: () => ({ mode, quizMode, ...st(), on: settings.on, data }), audio, ask(id) { const side = id.startsWith('ear:') ? 'ear' : 'spell', cats = (side === 'ear' ? EAR_CATS : SPELL_CATS).map(c => c.id);
  const item = cats.flatMap(c => side === 'ear' ? earPool(c) : pool(c, cats)).find(q => q.id === id); next(side); sides[side].q = side === 'ear' ? build(item) : item; render(); return sides[side].q.prompt || id; } } });   // used by tools/webkit-check
renderChecklist(); next('spell'); next('ear'); render();
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { if (mode === 'progress') offlineState(); }).catch(() => {});
