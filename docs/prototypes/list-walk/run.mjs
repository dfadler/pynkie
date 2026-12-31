// Issue 85: the shapes, the checks and the measurements for rewrite.mjs.
//   node run.mjs            checks: every shape gives the same result in all three modes and matches a JavaScript reference
//   node run.mjs --source   the same, and prints the compiled JavaScript of each mode
//   node run.mjs --time     the same, then time per element and stack behaviour (several minutes)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { num, v, call, iff, lam, list, spread, match, def, compile, showDef } from './rewrite.mjs';

const env = { add: (a, b) => a + b, sub: (a, b) => a - b, mul: (a, b) => a * b, eq: (a, b) => a === b, lt: (a, b) => a < b, pair: (a, b) => [a, b], crash: m => { throw new Error(m); } };
const X = v('x'), R = v('rest'), T = v('t'), F = v('f'), P = v('p'), ACC = v('acc');

// ---- the shapes, as Pynkie-like source ----------------------------------------------
const programs = [
  def('length', ['xs'], ['xs'], match('xs', { nil: num(0), cons: ['x', 'rest', call('add', num(1), call('length', R))] })),
  def('sum', ['xs'], ['xs'], match('xs', { nil: num(0), cons: ['x', 'rest', call('add', X, call('sum', R))] })),
  def('fold', ['xs', 'f', 'acc'], ['xs'], match('xs', { nil: ACC, cons: ['x', 'rest', call('fold', R, F, call('f', ACC, X))] })),
  def('total', ['xs'], ['xs'], call('fold', v('xs'), v('add'), num(0))),
  def('map', ['xs', 'f'], ['xs'], match('xs', { nil: list(), cons: ['x', 'rest', list(call('f', X), spread(call('map', R, F)))] })),
  def('filter', ['xs', 'p'], ['xs'], match('xs', { nil: list(), cons: ['x', 'rest', iff(call('p', X), list(X, spread(call('filter', R, P))), call('filter', R, P))] })),
  def('contains', ['xs', 't'], ['xs'], match('xs', { nil: num(0), cons: ['x', 'rest', iff(call('eq', X, T), num(1), call('contains', R, T))] })),
  def('zip', ['xs', 'ys'], ['xs', 'ys'], match('xs', { nil: list(), cons: ['x', 'xr', match('ys', { nil: list(), cons: ['y', 'yr', list(call('pair', X, v('y')), spread(call('zip', v('xr'), v('yr'))))] })] })),
  def('dot', ['xs', 'ys', 'acc'], ['xs', 'ys'], match('xs', { nil: ACC, cons: ['x', 'xr', match('ys', { nil: ACC, cons: ['y', 'yr', call('dot', v('xr'), v('yr'), call('add', ACC, call('mul', X, v('y'))))] })] })),
  def('last', ['xs', 'd'], ['xs'], match('xs', { nil: v('d'), snoc: ['init', 'l', v('l')] })),
  def('sumRight', ['xs', 'acc'], ['xs'], match('xs', { nil: ACC, snoc: ['init', 'l', call('sumRight', v('init'), call('add', v('l'), ACC))] })),
  def('palindrome', ['xs'], ['xs'], match('xs', { nil: num(1), cons: ['x', 'rest', match('rest', { nil: num(1), snoc: ['mid', 'l', iff(call('eq', X, v('l')), call('palindrome', v('mid')), num(0))] })] })),
  def('sumPairs', ['xs', 'acc'], ['xs'], match('xs', { nil: ACC, cons: ['a', 'r1', match('r1', { nil: call('add', ACC, v('a')), cons: ['b', 'r2', call('sumPairs', v('r2'), call('add', ACC, call('mul', v('a'), v('b'))))] })] })),
  // a view used once as a value: one copy where it leaves
  def('after', ['xs', 't'], ['xs'], match('xs', { nil: list(), cons: ['x', 'rest', iff(call('eq', X, T), R, call('after', R, T))] })),
  def('dropWhile', ['xs', 'p'], ['xs'], match('xs', { nil: list(), cons: ['x', 'rest', iff(call('p', X), call('dropWhile', R, P), v('xs'))] })),
  def('tails', ['xs'], ['xs'], match('xs', { nil: list(list()), cons: ['x', 'rest', list(v('xs'), spread(call('tails', R)))] })),
  // what the walk does not remove
  def('reverse', ['xs', 'acc'], ['xs', 'acc'], match('xs', { nil: ACC, cons: ['x', 'rest', call('reverse', R, list(X, spread(ACC)))] })),
  def('later', ['xs'], ['xs'], match('xs', { nil: list(), cons: ['x', 'rest', list(lam([], call('length', R)), spread(call('later', R)))] })),
  def('twice', ['xs', 't'], ['xs'], match('xs', { nil: list(), cons: ['x', 'rest', iff(call('eq', X, T), call('pair', R, R), call('twice', R, T))] })),
];

// ---- inputs, references and what each mode is expected to leave in the output --------------
// The arguments are made from one list, so the same table drives the checks and the timings. Sizes used for
// timing are even and leave remainder 1 when divided by 3, which picks the full-walk case in `contains` and `palindrome`.
const mid = xs => xs[xs.length >> 1];
const mirror = xs => { const h = xs.slice(0, xs.length >> 1); return [...h, ...h.slice().reverse()]; };
const inc = x => x + 1, even = x => (x & 1) === 0;
// expect: the copies left in the compiled function, in [walk, build] mode. '' is none.
//   slice = a copy at each match; spread = a copy at each step while building; mat = one copy where a view is used as a value
const shapes = [
  { fn: 'length', args: xs => [xs], ref: xs => xs.length, expect: ['', ''] },
  { fn: 'sum', args: xs => [xs], ref: xs => xs.reduce(env.add, 0), expect: ['', ''] },
  { fn: 'fold', args: xs => [xs, env.add, 0], ref: (xs, f, a) => xs.reduce(f, a), expect: ['', ''] },
  { fn: 'total', args: xs => [xs], ref: xs => xs.reduce(env.add, 0), expect: ['', ''] },
  { fn: 'map', args: xs => [xs, inc], ref: (xs, f) => xs.map(x => f(x)), expect: ['spread', ''] },
  { fn: 'filter', args: xs => [xs, even], ref: (xs, p) => xs.filter(x => p(x)), expect: ['spread', ''] },
  { fn: 'contains', args: xs => [xs, xs.length % 2 ? mid(xs) : -1], ref: (xs, t) => xs.includes(t) ? 1 : 0, expect: ['', ''] },
  { fn: 'zip', args: xs => [xs, xs.slice(xs.length % 4 === 3 ? 2 : 0).map(inc)], ref: (xs, ys) => ys.map((y, i) => [xs[i], y]), expect: ['spread', ''] },
  { fn: 'dot', args: xs => [xs, xs.slice(xs.length % 4 === 3 ? 2 : 0).map(inc), 0], ref: (xs, ys, a) => ys.reduce((s, y, i) => s + xs[i] * y, a), expect: ['', ''] },
  { fn: 'last', args: xs => [xs, -1], ref: (xs, d) => xs.length ? xs.at(-1) : d, expect: ['', ''] },
  { fn: 'sumRight', args: xs => [xs, 0], ref: xs => xs.reduceRight(env.add, 0), expect: ['', ''] },
  { fn: 'palindrome', args: xs => [xs.length % 3 ? mirror(xs) : xs], ref: xs => xs.every((x, i) => x === xs.at(-1 - i)) ? 1 : 0, expect: ['', ''] },
  { fn: 'sumPairs', args: xs => [xs, 0], ref: xs => xs.reduce((s, x, i) => i % 2 ? s : s + (i + 1 < xs.length ? x * xs[i + 1] : x), 0), expect: ['', ''] },
  { fn: 'after', args: xs => [xs, mid(xs)], ref: (xs, t) => xs.includes(t) ? xs.slice(xs.indexOf(t) + 1) : [], expect: ['mat', 'mat'] },
  { fn: 'dropWhile', args: xs => [xs, x => x !== mid(xs)], ref: (xs, p) => xs.slice(xs.findIndex(x => !p(x)) < 0 ? xs.length : xs.findIndex(x => !p(x))), expect: ['mat', 'mat'] },
  { fn: 'tails', args: xs => [xs], ref: xs => [...xs.map((_, i) => xs.slice(i)), []], expect: ['spread mat', 'mat'], max: 1e4 },
  { fn: 'reverse', args: xs => [xs, []], ref: xs => xs.slice().reverse(), expect: ['spread mat', 'spread mat'] },
  { fn: 'later', args: xs => [xs], norm: r => r.map(f => f()), ref: xs => xs.map((_, i) => () => xs.length - i - 1), expect: ['slice spread', 'slice spread'], max: 1e4 },
  { fn: 'twice', args: xs => [xs, mid(xs)], ref: (xs, t) => xs.includes(t) ? [xs.slice(xs.indexOf(t) + 1), xs.slice(xs.indexOf(t) + 1)] : [], expect: ['slice', 'slice'] },
];
const modes = ['copy', 'walk', 'build'];
const range = n => Array.from({ length: n }, (_, i) => i);
const left = js => ['slice', 'spread', 'mat'].filter(k => js.includes({ slice: '.slice(', spread: '...', mat: '$mat(' }[k])).join(' ');

// ---- one measurement, in a worker with its own stack and heap limits ------------------------
if (!isMainThread) {
  const { kind, fn, mode, n } = workerData, shape = shapes.find(s => s.fn === fn), f = compile(programs, mode).instantiate(env)[fn];
  const attempt = size => { const a = shape.args(range(size)); try { f(...a); return true; } catch (e) { if (e instanceof RangeError) return false; throw e; } };
  if (kind === 'time') {
    const warm = shape.args(range(1000));
    for (let i = 0; i < 30; i++) f(...warm);
    const a = shape.args(range(n));
    let best = Infinity, total = 0, runs = 0;
    try {
      do { const t = performance.now(); f(...a); const dt = performance.now() - t; best = Math.min(best, dt); total += dt; } while ((total < 100 || runs < 1) && ++runs < 50);
      parentPort.postMessage(`${(best * 1e6 / n).toPrecision(3)}`);
    } catch (e) { if (!(e instanceof RangeError)) throw e; parentPort.postMessage('stack overflow'); }
  } else if (kind === 'deep') parentPort.postMessage(attempt(n) ? 'ok' : 'stack overflow');
  else { let size = 1000; while (size < 2e6 && attempt(Math.round(size * 1.1))) size = Math.round(size * 1.1); parentPort.postMessage(String(size)); } // the deepest that worked, within 10%
} else {
  // ---- checks ------------------------------------------------------------------------
  let failed = 0;
  const check = (ok, what) => { if (!ok) { failed++; console.log(`FAIL ${what}`); } };
  const compiled = Object.fromEntries(modes.map(m => [m, compile(programs, m)]));
  const fns = Object.fromEntries(modes.map(m => [m, compiled[m].instantiate(env)]));
  if (process.argv.includes('--source')) for (const m of modes) console.log(`---- ${m} ----\n${compiled[m].source}\n`);

  let seed = 85; // mulberry32
  const rand = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const inputs = [[], [3], [3, 3], [1, 2], ...Array.from({ length: 300 }, () => Array.from({ length: Math.floor(rand() * 25) }, () => Math.floor(rand() * 10)))];
  let calls = 0;
  for (const s of shapes) for (const xs of inputs) {
    const a = s.args(xs), norm = s.norm ?? (r => r), want = JSON.stringify(norm(s.ref(...a)));
    for (const m of modes) { calls++; const got = JSON.stringify(norm(fns[m][s.fn](...a))); check(got === want, `${s.fn} in ${m} mode on [${xs}]: ${got}, expected ${want}`); }
  }
  // what each mode leaves in the compiled function
  for (const s of shapes) {
    check(left(compiled.walk.perDef.get(s.fn)) === s.expect[0], `${s.fn}: walk mode leaves "${left(compiled.walk.perDef.get(s.fn))}", expected "${s.expect[0]}"`);
    check(left(compiled.build.perDef.get(s.fn)) === s.expect[1], `${s.fn}: build mode leaves "${left(compiled.build.perDef.get(s.fn))}", expected "${s.expect[1]}"`);
  }
  // a whole-array view is returned as it is, with no copy
  const whole = [1, 2, 3];
  check(fns.walk.dropWhile(whole, () => false) === whole, 'dropWhile that drops nothing returns the same array');
  // an early stop reads only what it needs: a list whose later elements throw when read
  const trap = new Proxy([7, 8, 9], { get: (t, k) => k === '2' ? env.crash('read past the stop') : t[k] });
  check(fns.walk.contains(trap, 8) === 1, 'contains stops at the match');

  // The case where the rewrite changes a result: a JavaScript function that changes the list while Pynkie walks it.
  // ADR 0021 shares a list on the way out, so JavaScript can hold the array a later walk reads.
  const poke = mode => { const shared = [1, 2, 3, 4]; return JSON.stringify(fns[mode].map(shared, x => { shared.length = 2; return x * 10; })); };
  check(poke('copy') === '[10,20,30,40]', `copy mode keeps its own rest: ${poke('copy')}`);
  check(poke('walk') === '[10,20,null,null]' && poke('build') === poke('walk'), `walk mode reads past the new end: ${poke('walk')}`);

  console.log(`${shapes.length} shapes, ${inputs.length} inputs each, ${calls} calls compared with a JavaScript reference`);
  console.log(`a JavaScript callback that shrinks the list mid-walk: copy ${poke('copy')}, walk ${poke('walk')} (NaN prints as null)`);
  console.log(`compiled size in characters: ${modes.map(m => `${m} ${compiled[m].source.length}`).join(', ')}`);
  console.log(`\nwhat the compiler would report (walk mode):\n${compiled.walk.notes.map(n => `  ${n}`).join('\n')}`);
  console.log(`\nremoved by build mode:\n${compiled.walk.notes.filter(n => !compiled.build.notes.includes(n)).map(n => `  ${n}`).join('\n')}`);
  console.log(failed ? `\n${failed} checks FAILED` : '\nall checks pass');
  if (failed) process.exit(1);

  // ---- timings -----------------------------------------------------------------------
  if (process.argv.includes('--time')) {
    // ponytail: one worker per measurement, run one after another, so a copy-mode run that exhausts the heap ends only itself
    const run = (data, stackSizeMb) => new Promise(resolve => {
      const w = new Worker(new URL(import.meta.url), { workerData: data, resourceLimits: { stackSizeMb, maxOldGenerationSizeMb: 4096 } });
      w.once('message', resolve); w.once('error', e => resolve(e.code === 'ERR_WORKER_OUT_OF_MEMORY' ? 'out of memory' : `error: ${e.message}`));
    });
    console.log(`\nNode ${process.version}, ${process.arch}. ns per element, best of 2 to 50 runs (100 ms); 256 MB stack, 4 GB heap.`);
    console.log('1e6: one run on a 1 MB stack (Node\'s main thread has 984 kB).\n');
    console.log('| shape | mode | copies left | 1e3 | 1e4 | 1e5 | 1e6 on a 1 MB stack |\n|---|---|---|---|---|---|---|');
    for (const s of shapes) for (const mode of modes) {
      const js = compiled[mode].perDef.get(s.fn);
      if (mode === 'build' && js === compiled.walk.perDef.get(s.fn)) continue; // same code as walk mode
      const cells = [];
      for (const n of [1e3, 1e4, 1e5]) cells.push(n > (s.max ?? 1e5) ? 'not run' : await run({ kind: 'time', fn: s.fn, mode, n }, 256));
      const quadraticLoop = js.includes('for (;;)') && /slice|spread/.test(mode === 'copy' ? 'slice' : left(js));
      const deep = s.max ? 'not run' : quadraticLoop ? 'not run (quadratic)' : mode === 'copy' && s.fn !== 'sum' ? 'not run' : await run({ kind: 'deep', fn: s.fn, mode, n: 1e6 }, 1);
      console.log(`| \`${s.fn}\` | ${mode} | ${mode === 'copy' ? 'slice at each match' : left(js) || 'none'} | ${cells.join(' | ')} | ${deep} |`);
    }
    console.log(`\ndeepest \`sum\` (not a tail call) on a 1 MB stack, within 10%: ${(await Promise.all(modes.slice(0, 2).map(async m => `${m} ${await run({ kind: 'depth', fn: 'sum', mode: m }, 1)}`))).join(', ')}`);
  }
}
export { programs, showDef };
