// Issue 86, the type-checker question: does the step function the loop rewrite produces type-check, and does the
// rewritten definition get the type of the one as written? Run through the earlier checker, unchanged.
// Run: node step-types.mjs     (exit 1 if a check fails)
//
// The checker's language has no `loop`, no Step type, no conditional, no tuple access, no recursion and no way to add
// names to its library. Each is stood in for by a parameter of the program, given its type by an annotation. So this
// checks the rewrite's output against assumed signatures; it does not check those signatures.
import { check, v, int, lam, app, letIn, block, annot, tvar, tcon, tapp, tfun, Int } from '../sequencing-class/checker-per-type.mjs';

const call = (name, ...args) => app(v(name), ...args);
const pure = e => call('pure', e);
const Bool = tcon('Bool'), step2 = (a, b) => tcon('Step', a, b), pair = (a, b) => tcon('Tuple', a, b), either = (a, b) => tcon('Either', a, b);
const seq = () => tvar(['Seq']);
const standIns = {
  // class Seq m: loop : (a -> m<Step<a, b>>) -> a -> m<b>
  loop: ['(a -> m<Step<a, b>>) -> a -> m<b>', () => { const m = seq(), a = tvar(), b = tvar(); return tfun(tfun(a, tapp(m, step2(a, b))), a, tapp(m, b)); }],
  Loop: ['a -> Step<a, b>', () => { const a = tvar(); return tfun(a, step2(a, tvar())); }],
  Done: ['b -> Step<a, b>', () => { const b = tvar(); return tfun(b, step2(tvar(), b)); }],
  tuple: ['Int -> Int -> (Int, Int)', () => tfun(Int, Int, pair(Int, Int))],
  fst: ['(Int, Int) -> Int', () => tfun(pair(Int, Int), Int)],
  snd: ['(Int, Int) -> Int', () => tfun(pair(Int, Int), Int)],
  // the state of a group of two definitions is a sum: which definition, and its arguments
  Left: ['Int -> Either<Int, Int>', () => tfun(Int, either(Int, Int))],
  Right: ['Int -> Either<Int, Int>', () => tfun(Int, either(Int, Int))],
  match: ['Either<Int, Int> -> (Int -> c) -> (Int -> c) -> c', () => { const c = tvar(); return tfun(either(Int, Int), tfun(Int, c), tfun(Int, c), c); }],
  eq: ['Int -> Int -> Bool', () => tfun(Int, Int, Bool)],
  sub: ['Int -> Int -> Int', () => tfun(Int, Int, Int)],
  cond: ['Bool -> c -> c -> c', () => { const c = tvar(); return tfun(Bool, c, c, c); }],
  step: ['Int -> m<Int>', () => tfun(Int, tapp(seq(), Int))],
  fix: ['(t -> t) -> t', () => { const t = tvar(); return tfun(tfun(t, t), t); }], // recursion, for the definitions as written
  fix2: ['(t -> u -> t) -> (t -> u -> u) -> t', () => { const t = tvar(), u = tvar(); return tfun(tfun(t, u, t), tfun(t, u, u), t); }], // mutual recursion
};
// every program takes every stand-in, so two programs have the same printed type exactly when their bodies do
const program = body => lam(Object.keys(standIns), Object.entries(standIns).reduceRight((rest, [name, [shown, type]]) => letIn('_', annot(v(name), shown, type), rest), body));

const x = v('x'), st = v('st'), zero = int(0), dec = e => call('sub', e, int(1));
// count(n, acc) = { x <- step(n); if eq(x, 0) then pure(acc) else count(sub(x, 1), add(acc, x)) }
const countWritten = call('fix', lam(['count', 'n', 'acc'], block([['x', call('step', v('n'))]],
  call('cond', call('eq', x, zero), pure(v('acc')), call('count', dec(x), call('add', v('acc'), x))))));
// what rewrite.mjs emits for it (node ../sequencing-gaps/loop-run.mjs --source), with the state as a pair:
//   $step(st) = { x <- step(st.n); if eq(x, 0) then pure(Done(st.acc)) else pure(Loop((sub(x, 1), add(st.acc, x)))) }
//   count(n, acc) = loop($step, (n, acc))
const countStep = (done, next) => lam(['st'], block([['x', call('step', call('fst', st))]],
  call('cond', call('eq', x, zero), pure(done), pure(call('Loop', next)))));
const countLoop = stepFn => lam(['n', 'acc'], call('loop', stepFn, call('tuple', v('n'), v('acc'))));
const goodStep = countStep(call('Done', call('snd', st)), call('tuple', dec(x), call('add', call('snd', st), x)));

// even(n) = { x <- step(n); if eq(x, 0) then pure(1) else odd(sub(x, 1)) }, odd the same with pure(0) and even
const half = (base, other) => lam(['n'], block([['x', call('step', v('n'))]], call('cond', call('eq', x, zero), pure(int(base)), call(other, dec(x)))));
const evenWritten = call('fix2', lam(['even', 'odd'], half(1, 'odd')), lam(['even', 'odd'], half(0, 'even')));
const arm = (base, next) => lam(['n'], block([['x', call('step', v('n'))]], call('cond', call('eq', x, zero), pure(call('Done', int(base))), pure(call('Loop', call(next, dec(x)))))));
const evenLoop = lam(['n'], call('loop', lam(['st'], call('match', st, arm(1, 'Right'), arm(0, 'Left'))), call('Left', v('n'))));

let failed = 0;
// The printed type starts with the stand-ins' types. What follows the last of them is the definition's own type;
// its sequencing type variable is renamed to m, after checking that the variable carries the Seq constraint.
const own = r => {
  if (!r.ok) return `refused: ${r.error}`;
  const tail = r.type.slice(r.type.lastIndexOf(') -> ') + 5), [, name] = /^(\w+)</.exec(tail.split(' -> ').pop()) || [];
  return name && new RegExp(`Seq ${name}\\b`).test(r.type) ? `Seq m => ${tail.replaceAll(`${name}<`, 'm<')}` : tail;
};
const report = (what, body, expect) => {
  const r = check(program(body)), type = own(r), pass = expect(type, r);
  if (!pass) failed++;
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${what}\n       ${type}`);
  return type;
};
const written = report('count as written', countWritten, t => t === 'Seq m => Int -> Int -> m<Int>');
report('count rewritten onto the loop: the type it has as written', countLoop(goodStep), t => t === written);
report('its step on its own', goodStep, t => t === 'Seq m => Tuple<Int, Int> -> m<Step<Tuple<Int, Int>, Int>>');
report('a step that forgets Done is refused', countLoop(countStep(call('snd', st), call('tuple', dec(x), call('snd', st)))), (t, r) => !r.ok);
report('a step that loops on the wrong state is refused', countLoop(countStep(call('Done', call('snd', st)), dec(x))), (t, r) => !r.ok);
const evenW = report('even/odd as written', evenWritten, t => t === 'Seq m => Int -> m<Int>');
report('even/odd rewritten onto one loop: the type it has as written', evenLoop, t => t === evenW);
console.log(failed ? `\n${failed} checks failed` : '\nall checks pass');
process.exitCode = failed ? 1 : 0;
