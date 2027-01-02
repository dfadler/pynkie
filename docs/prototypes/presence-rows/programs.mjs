// Programs that try to break ADR 0050. Each states what the language should do.
//   node programs.mjs              all three rules: old checker, ADR as read (literal), proposed correction (free)
//   node programs.mjs --print      the same, with each program and what each rule answered
// Exit code 0 when every result is the recorded one: free passes all, literal and old fail exactly those listed.
const mine = await import('./checker.mjs');
const old = await import('../sequencing-class/checker-per-type.mjs');
process.env.DESIGN = 'written';

const run = ({ check, print, v, int, text, lam, app, letIn, block, fail, handle, provide, annot, main, tvar, teff, row, empty, tresult, Int, Text }) => {
  const call = (name, ...args) => app(v(name), ...args);
  const pure = e => call('pure', e);
  const zero = pure(int(0));
  const C = fail('C', int(1)), D = fail('D', int(2));
  const read = block([['t', call('File.read', text('a'))]], zero); // ends in NotFound, needs fs
  const fetch = block([['t', call('Net.fetch', text('a'))]], zero); // ends in Timeout, needs net
  const h = (e, label, arm = zero) => handle(e, label, '_', arm);
  const fs = e => provide(e, { fs: v('realFs') });
  const seq = (...es) => block(es.map(e => ['_', e]), zero);
  const both = (a, b) => call('pair', a, b);
  const noNF = lam(['e'], h(v('e'), 'NotFound'));
  const orElse = lam(['e', 'd'], handle(v('e'), 'C', '_', v('d')));
  const only = (labels, e) => annot(e, `only [${labels}]`, () => teff(Int, row(Object.fromEntries(labels.map(l => [l, l === 'NotFound' ? Text : Int])), empty), tvar()));
  const atLeast = (labels, e) => annot(e, `[${labels}, ..]`, () => teff(Int, row(Object.fromEntries(labels.map(l => [l, l === 'NotFound' ? Text : Int])), tvar()), tvar()));

  const no = s => ({ refuse: s });
  const ok = (failures = '', services = '') => ({ failures, services }); // the names a single Effect type must list
  const any = { accept: true };
  const NEVER = 'is never used', REFUSED_MAIN = 'main is refused';

  const programs = [
    // handle removes a case
    ['handle removes the case', h(C, 'C'), ok()],
    ['handle then main', main(fs(h(read, 'NotFound'))), ok()],
    ['a case with no arm passes through', h(seq(C, D), 'C'), ok('D')],
    ['an arm re-raises the same case', h(C, 'C', C), ok('C')],
    ['...and main refuses it', main(h(C, 'C', C)), no(REFUSED_MAIN)],
    ['an arm re-raises with another payload type (wrap)', h(C, 'C', fail('C', text('w'))), ok('C')],
    ['an arm raises a different case', h(C, 'C', D), ok('D')],
    ['...which can then be handled', main(h(h(C, 'C', D), 'D')), ok()],
    ['an arm raises a case handled inside the input', h(seq(h(D, 'D'), C), 'C', D), ok('D')],
    // never used (ADR 0014)
    ['a case handled twice', h(h(C, 'C'), 'C'), no(NEVER)],
    ['handled twice around a library effect', h(h(read, 'NotFound'), 'NotFound'), no(NEVER)],
    ['handled, re-raised by the arm, handled again', main(h(h(C, 'C', C), 'C')), ok()],
    ['an open set that does not list the case is not reported', h(zero, 'C'), ok()],
    ['a closed set that does not list the case', h(only(['D'], D), 'C'), no(NEVER)],
    // generic functions that handle
    ['generic handler at an effect with the case', main(fs(app(noNF, read))), ok()],
    ['one generic handler at effects with and without the case', letIn('f', noNF, both(call('f', read), call('f', zero))), any],
    ['generic handler at an already handled effect', letIn('f', noNF, call('f', h(read, 'NotFound'))), ok('', 'fs')],
    ['its result sequenced with a step that raises the case', letIn('f', noNF, seq(call('f', read), read)), ok('NotFound', 'fs')],
    ['generic handler given another failure: main refuses', main(app(noNF, D)), no(REFUSED_MAIN)],
    ['generic handler whose arm is a parameter that raises the case', letIn('f', orElse, call('f', C, C)), ok('C')],
    ['...main refuses it', letIn('f', orElse, main(call('f', C, C))), no(REFUSED_MAIN)],
    ['...and with an arm that raises nothing', letIn('f', orElse, main(call('f', C, zero))), ok()],
    ['let-bound effect, handled in one place and plain in another', letIn('r', read, both(h(v('r'), 'NotFound'), v('r'))), any],
    // sequencing after a handle
    ['a later step raises the handled case again', seq(h(C, 'C'), C), ok('C')],
    ['...main refuses it', main(seq(h(C, 'C'), C)), no(REFUSED_MAIN)],
    ['an earlier step raises the case handled later', seq(read, h(read, 'NotFound')), ok('NotFound', 'fs')],
    ['handle, then the same let-bound effect unhandled', letIn('e', read, seq(h(v('e'), 'NotFound'), v('e'))), ok('NotFound', 'fs')],
    ['the same with a parameter', lam(['e'], seq(h(v('e'), 'NotFound'), v('e'))), any],
    ['...applied to read, main refuses', main(fs(app(lam(['e'], seq(h(v('e'), 'NotFound'), v('e'))), read))), no(REFUSED_MAIN)],
    ['...applied to read, type lists the case', app(lam(['e'], seq(h(v('e'), 'NotFound'), v('e'))), read), ok('NotFound', 'fs')],
    // payload types
    ['two steps, one case, two payload types', seq(C, fail('C', text('x'))), no('expected')],
    // annotations
    ['"at least" annotation, then another failure', seq(atLeast(['C'], C), D), ok('C,D')],
    ['"at least C" on an effect whose C was handled', atLeast(['C'], h(C, 'C')), any],
    ['closed annotation, handled, main', main(h(only(['C'], C), 'C')), ok()],
    ['closed annotation that lists too little', only(['C'], seq(C, D)), no('not allowed here')],
    ['closed annotation, then a step failing another way', seq(only(['C'], C), D), no('not allowed here')],
    ['a handled effect annotated closed and empty', only([], h(C, 'C')), ok()],
    ['closed empty annotation on an unhandled case', only([], C), no('not allowed here')],
    // services
    ['provide removes the service', main(fs(h(read, 'NotFound'))), ok()],
    ['provide one step, a later step needs it again', seq(fs(read), read), ok('NotFound', 'fs')],
    ['...main refuses it', main(h(seq(fs(read), read), 'NotFound')), no('unprovided services fs')],
    ['provide twice (only a warning in ADR 0014)', main(fs(fs(h(read, 'NotFound')))), ok()],
    ['one generic provider at effects with and without the service', letIn('p', lam(['e'], fs(v('e'))), both(call('p', read), call('p', zero))), any],
    // soundness: must be refused
    ['UNSOUND if accepted: arm reads, main', main(h(C, 'C', read)), no(REFUSED_MAIN)],
    ['UNSOUND if accepted: generic handler of another case', main(fs(app(lam(['e'], h(v('e'), 'C')), read))), no(REFUSED_MAIN)],
    ['UNSOUND if accepted: parameter handled and plain', main(app(lam(['e'], seq(h(v('e'), 'C'), v('e'))), C)), no(REFUSED_MAIN)],
    ['UNSOUND if accepted: two cases, one handled', main(h(seq(C, D), 'D')), no(REFUSED_MAIN)],
    // never used, where a parameter can still bring the case
    ['a handled step and a parameter step, handled again', lam(['e'], h(seq(h(C, 'C'), v('e')), 'C')), any],
    ['...applied to an effect with the case, main', main(app(lam(['e'], h(seq(h(C, 'C'), v('e')), 'C')), C)), ok()],
    ['a parameter arm may raise the case, handled again', lam(['d'], h(handle(C, 'C', '_', v('d')), 'C')), any],
  ];
  // a Result step after a handle (ADR 0022), checked with the implicit lift
  const lifted = [
    ['a Result step raises a case an earlier step handled', block([['a', h(fail('BadRow', text('x')), 'BadRow')], ['n', call('parseRow', text('1'))]], zero), ok('BadRow')],
  ];
  return [...programs.map(p => [...p, 'none']), ...lifted.map(p => [...p, 'implicit'])].map(([name, expr, want, lift]) => ({
    name, want, shown: print(expr), answer: mark => check(expr, [], { lift, mark }),
  }));
};

const names = s => s.split(',').map(x => x.trim()).filter(x => x && x !== '..').sort().join(',');
const passes = (want, r) => {
  if (want.refuse) return !r.ok && r.error.includes(want.refuse);
  if (!r.ok) return false;
  if (want.accept) return true;
  const m = r.type.match(/Effect<[^[]*\[([^\]]*)\], \{([^}]*)\}>$/);
  return !!m && names(m[1]) === names(want.failures) && names(m[2]) === names(want.services);
};

const rules = [['old', run(old)], ['literal', run(mine), 'literal'], ['free', run(mine), 'free']];
const failing = { old: [], literal: [], free: [] };
const count = rules[0][1].length;
for (let i = 0; i < count; i++) {
  const line = [];
  for (const [rule, list, mark] of rules) {
    const r = list[i].answer(mark), pass = passes(list[i].want, r);
    if (!pass) failing[rule].push(i + 1);
    line.push([rule, pass, r.ok ? r.type : `REFUSED: ${r.error}`]);
  }
  console.log(`${String(i + 1).padStart(2)} ${line.map(([rule, pass]) => `${rule} ${pass ? 'ok  ' : 'FAIL'}`).join('  ')}  ${rules[2][1][i].name}`);
  if (process.argv.includes('--print')) {
    console.log(`     ${rules[2][1][i].shown}`);
    for (const [rule, , got] of line) console.log(`     ${rule.padEnd(7)} => ${got}`);
  }
}
for (const [rule, list] of Object.entries(failing)) console.log(`${rule}: ${count - list.length} of ${count}; fails ${list.join(' ') || 'none'}`);

const recorded = {
  old: '10 11 14 28 29 30 46',
  literal: '9 18 20 21 24 25 26 27 28 29 30 33 40 41 46 48 49 50 51',
  free: '',
};
const changed = Object.keys(recorded).filter(k => recorded[k] !== failing[k].join(' '));
if (changed.length) console.log(`NOT AS RECORDED: ${changed.join(', ')}`);
process.exitCode = changed.length ? 1 : 0;
