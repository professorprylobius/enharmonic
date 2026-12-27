let pass = 0, fail = 0;
const show = v => typeof v === 'string' ? v : JSON.stringify(v);
export function eq(got, want, label) {
  if (show(got) === show(want)) pass++;
  else { fail++; print(`FAIL ${label}\n   want ${show(want)}\n   got  ${show(got)}`); }
}
export const ok = (v, label) => eq(!!v, true, label);
export function done(name) {
  print(`${name}: ${pass} passed, ${fail} failed`);
  if (fail) throw new Error('tests failed');
}
