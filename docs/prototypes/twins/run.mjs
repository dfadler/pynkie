// Issue 86: runs the recursion the loop rewrite leaves alone, as written and with twins, shallow and a million deep.
// Run: node run.mjs            checks everything and prints the tables (exit 1 if a check fails)
//      node run.mjs --time     also prints rough timings
//      node run.mjs --source   also prints the JavaScript that twin mode compiles to
import { num, v, call, iff, bind, pure, def } from '../sequencing-gaps/rewrite.mjs';
import { compile, fn, leaf, Call, setLimit, reset, stats } from './twins.mjs';

// ---- instances ------------------------------------------------------------------
// Each is written once and built twice. `plain` is the instance as ../sequencing-gaps/loop-run.mjs has it: JavaScript
// functions and nothing else. `twinned` is the instance as compiled Pynkie code would be: `deep(direct, twin)` is a
// function that can be deep, with its twin written by hand beside it; `flat(f)` is a function proved shallow.
// The twins here are hand-written, not compiled: the small language has no data types to write an instance in.
const some = value => ({ some: value }), none = { none: true };
const ok = value => ({ ok: value }), err = error => ({ err: error });
let ticks = 0;
const instances = (deep, flat) => ({
  Option: {
    $m: { pure: flat(some), bind: deep((m, f) => (m === none ? m : f(m.some)), (m, f) => (m === none ? m : new Call(f, [m.some]))) },
    step: flat(some), stop: flat(() => none), run: m => m,
  },
  Result: {
    $m: { pure: flat(ok), bind: deep((m, f) => ('err' in m ? m : f(m.ok)), (m, f) => ('err' in m ? m : new Call(f, [m.ok]))) },
    step: flat(ok), stop: flat(err), run: m => m,
  },
  List: {
    $m: {
      pure: flat(a => [a]),
      bind: deep(
        (m, f) => { const out = []; for (const a of m) for (const b of f(a)) out.push(b); return out; },
        (m, f) => { // the same loop, with the call of f as a request and the rest of the loop as its frame
          const out = [], from = i => (i === m.length ? out : new Call(f, [m[i]], bs => { for (const b of bs) out.push(b); return from(i + 1); }));
          return from(0);
        },
      ),
    },
    step: flat(n => [n]), stop: flat(() => []), run: m => m,
  },
  // an effect type written as closures: () -> ok or err. bind is shallow; the function it returns is the deep one
  Thunk: {
    $m: {
      pure: flat(value => flat(() => ok(value))),
      bind: flat((m, f) => deep(
        () => { const r = m(); return 'err' in r ? r : f(r.ok)(); },
        () => new Call(m, [], r => ('err' in r ? r : new Call(f, [r.ok], next => new Call(next, [])))),
      )),
    },
    step: flat(n => flat(() => { ticks++; return ok(n); })), stop: flat(error => flat(() => err(error))),
    run: m => { ticks = 0; return { ...m(), ticks }; },
  },
  // State<a> = s -> [a, s]
  State: {
    $m: {
      pure: flat(a => flat(s => [a, s])),
      bind: flat((m, f) => deep(
        s => { const [a, s2] = m(s); return f(a)(s2); },
        s => new Call(m, [s], ([a, s2]) => new Call(f, [a], next => new Call(next, [s2]))),
      )),
    },
    step: flat(n => flat(s => [n, s + 1])), stop: flat(() => flat(s => [-1, s])), run: m => m(0),
  },
  // breaks left identity (it counts its binds). The loop rewrite changes its results; twins must not
  Counted: {
    $m: {
      pure: flat(value => ({ value, binds: 0 })),
      bind: deep(
        (m, f) => { const r = f(m.value); return { value: r.value, binds: m.binds + r.binds + 1 }; },
        (m, f) => new Call(f, [m.value], r => ({ value: r.value, binds: m.binds + r.binds + 1 })),
      ),
    },
    step: flat(value => ({ value, binds: 0 })), stop: flat(() => ({ value: -1, binds: 0 })), run: m => m,
  },
  // lawful, and its result shows the order the steps ran in
  Trace: {
    $m: {
      pure: flat(value => ({ value, log: [] })),
      bind: deep(
        (m, f) => { const r = f(m.value); return { value: r.value, log: [...m.log, ...r.log] }; },
        (m, f) => new Call(f, [m.value], r => ({ value: r.value, log: [...m.log, ...r.log] })),
      ),
    },
    step: flat(value => ({ value, log: [value] })), stop: flat(() => ({ value: -1, log: ['stop'] })), run: m => m,
  },
});
const plain = instances(direct => direct, f => f), twinned = instances(fn, leaf);
const lawful = ['Option', 'Result', 'List', 'Thunk', 'State'];
const prims = { eq: (a, b) => a === b, lt: (a, b) => a < b, add: (a, b) => a + b, sub: (a, b) => a - b };

// ---- programs: the first three definitions are loop-run.mjs's -----------------
const n = v('n'), x = v('x'), one = num(1), zero = num(0), dec = e => call('sub', e, one);
const groups = [
  // work remains after the recursive call
  [def('sum', ['n'], iff(call('eq', n, zero), pure(zero), bind(call('sum', dec(n)), 'r', bind(call('step', n), 'x', pure(call('add', v('r'), x))))))],
  // a recursive call as an argument of an ordinary function
  [def('both', ['a', 'b'], bind(v('a'), 'p', bind(v('b'), 'q', pure(call('add', v('p'), v('q'))))))],
  [def('pairs', ['n'], iff(call('eq', n, zero), pure(zero), call('both', call('step', n), call('pairs', dec(n)))))],
  // the function of the left-nested chain: bind(bind(bind(pure(0), inc), inc), inc) ...
  [def('inc', ['a'], pure(call('add', v('a'), one)))],
  // the chain built in the language, by a tail call with no bind around it (ADR 0005's to remove, not the rewrite's)
  [def('chain', ['n', 'acc'], iff(call('eq', n, zero), v('acc'), call('chain', dec(n), bind(v('acc'), 'a', pure(call('add', v('a'), one))))))],
  // for comparison: tail recursion through bind, which the rewrite does take
  [def('count', ['n', 'acc'], bind(call('step', n), 'x', iff(call('eq', x, zero), pure(v('acc')), call('count', dec(x), call('add', v('acc'), x)))))],
];
const written = compile(groups, 'direct'), twin = compile(groups, 'twin');
if (process.argv.includes('--source')) console.log(`// ---- twin ----\n${twin.source}\n`);

let failed = 0;
const check = (pass, what) => { if (!pass) { failed++; console.log(`FAIL ${what}`); } };
const attempt = f => { reset(); try { return JSON.stringify(f()); } catch (e) { if (e instanceof RangeError) return 'stack overflow'; throw e; } };
// one runner per mode and instance: name(...args), or 'nested' for the chain built by an ordinary JavaScript loop
const runner = (compiled, instance) => {
  const fns = compiled.instantiate({ ...prims, ...instance });
  const nested = length => { let acc = instance.$m.pure(0); for (let i = 0; i < length; i++) acc = instance.$m.bind(acc, fns.inc); return acc; };
  return (name, ...args) => attempt(() => instance.run(name === 'nested' ? nested(...args) : name === 'chain' ? fns.chain(args[0], instance.$m.pure(0)) : fns[name](...args)));
};
const asWritten = Object.fromEntries(Object.entries(plain).map(([label, i]) => [label, runner(written, i)]));
const withTwins = Object.fromEntries(Object.entries(twinned).map(([label, i]) => [label, runner(twin, i)]));
const cell = got => (got === 'stack overflow' ? '**stack overflow**' : 'finishes');

// ---- 1. shallow input: the same results at every limit -------------------------
const shallow = [];
for (let i = 0; i <= 12; i++) shallow.push(['sum', i], ['pairs', i], ['nested', i], ['chain', i], ['count', i, 0]);
const limits = [1000, 3, 1, 0];
console.log('## Shallow input (n from 0 to 12): twin mode against as written\n');
console.log(`| Instance | calls compared | ${limits.map(l => `depth limit ${l}`).join(' | ')} |\n|---|---|${limits.map(() => '---|').join('')}`);
for (const label of Object.keys(plain)) {
  const cells = limits.map(limit => {
    setLimit(limit);
    let spilled = 0;
    const differ = shallow.filter(c => { const same = asWritten[label](...c) === withTwins[label](...c); spilled += stats().spills; return !same; });
    check(!differ.length, `${label}, limit ${limit}: ${differ.length} shallow results differ, first ${differ[0]}`);
    check((spilled > 0) === (limit < 1000), `${label}, limit ${limit}: the driver ran ${spilled} times`);
    return `${differ.length ? `${differ.length} differ` : 'all the same'}, driver entered ${spilled} times`;
  });
  console.log(`| ${label}${label === 'Counted' ? ' (breaks a law)' : ''} | ${shallow.length} | ${cells.join(' | ')} |`);
}
setLimit(1000);

// ---- 2. a million deep ----------------------------------------------------------
const deep = 1_000_000, total = deep * (deep + 1) / 2;
const want = { // closed forms
  sum: { Option: some(total), Result: ok(total), List: [total], Thunk: { ok: total, ticks: deep }, State: [total, deep] },
  nested: { Option: some(deep), Result: ok(deep), List: [deep], Thunk: { ok: deep, ticks: 0 }, State: [deep, 0] },
  count: { Option: some(total), Result: ok(total), List: [total], Thunk: { ok: total, ticks: deep + 1 }, State: [total, deep + 1] },
};
want.pairs = want.sum; want.chain = want.nested;
const overflowsAsWritten = (name, label) => name === 'sum' || name === 'pairs' || name === 'count' || ((name === 'nested') && (label === 'Thunk' || label === 'State'));
const deepRows = [['sum', 'sum(n)'], ['pairs', 'pairs(n)'], ['nested', 'left-nested chain, built by a JavaScript loop']];
const extraRows = [['chain', 'left-nested chain, built in the language by a tail call'], ['count', 'count(n, 0), which the rewrite takes']];
const deepTable = (title, rows, both) => {
  console.log(`\n## ${title}\n`);
  console.log(`| Program | Instance | ${both ? 'as written | ' : ''}twin mode, limit 1000 | value | deepest heap stack |\n|---|---|${both ? '---|' : ''}---|---|---|`);
  for (const [name, shown] of rows) for (const label of lawful) {
    const args = name === 'count' ? [deep, 0] : [deep];
    const before = both ? asWritten[label](name, ...args) : null;
    if (both) check((before === 'stack overflow') === overflowsAsWritten(name, label), `${name} on ${label} as written: ${before}`);
    const got = withTwins[label](name, ...args), { deepest } = stats(), right = got === JSON.stringify(want[name][label]);
    check(got !== 'stack overflow', `${name} on ${label} with twins overflows`);
    check(right, `${name} on ${label} with twins: got ${got.slice(0, 60)}`);
    console.log(`| ${shown} | ${label} | ${both ? `${cell(before)} | ` : ''}${cell(got)} | ${right ? 'matches the closed form' : '**wrong**'} | ${deepest.toLocaleString('en')} frames |`);
  }
};
deepTable(`Deep input: ${deep.toLocaleString('en')}. The three cases the rewrite leaves alone`, deepRows, true);
deepTable('Deep input: two more programs, twin mode only', extraRows, false);

// ---- 3. where twins stop ----------------------------------------------------------
console.log('\n## Where twins stop\n');
console.log('| Case | Instance | Result |\n|---|---|---|');
// a) the instance is foreign: plain JavaScript with no twins, under a twin-compiled program
for (const label of lawful) {
  const got = runner(twin, plain[label])('sum', deep);
  check((got === 'stack overflow') === (label === 'Thunk' || label === 'State'), `sum with a foreign ${label}: ${cell(got)}`);
  if (got !== 'stack overflow') check(got === JSON.stringify(want.sum[label]), `sum with a foreign ${label}: wrong value`);
  console.log(`| sum(${deep.toLocaleString('en')}), the instance written in JavaScript with no twins | ${label} | ${cell(got)} |`);
}
// b) the limit is in counted calls, and a counted call is more than one JavaScript frame
const tried = [1000, 2000, 3000, 5000, 10000];
for (const label of lawful) {
  const survives = tried.filter(limit => { setLimit(limit); const got = withTwins[label]('sum', deep); if (got !== 'stack overflow') check(got === JSON.stringify(want.sum[label]), `sum on ${label} at limit ${limit}: wrong value`); return got !== 'stack overflow'; });
  check(survives.includes(1000), `sum on ${label} overflows at limit 1000`);
  console.log(`| sum(${deep.toLocaleString('en')}) with the depth limit raised to ${tried.join(', ')} | ${label} | finishes up to ${Math.max(...survives)}${survives.length < tried.length ? `, **stack overflow** from ${tried[survives.length]}` : ''} |`);
}
setLimit(1000);

// ---- 4. rough cost -------------------------------------------------------------
if (process.argv.includes('--time')) {
  const small = 200, rounds = 7, calls = 2000;
  const best = f => { let b = Infinity; for (let r = 0; r < rounds; r++) { const t = process.hrtime.bigint(); for (let i = 0; i < calls; i++) f(); b = Math.min(b, Number(process.hrtime.bigint() - t) / calls / small); } return b.toFixed(0); };
  console.log(`\n## Rough cost, nanoseconds per level of recursion\n\nShallow: n = ${small}, best of ${rounds} rounds of ${calls.toLocaleString('en')} calls. Deep: n = ${deep.toLocaleString('en')}, best of 4 calls.\n`);
  console.log('| Program | Instance | as written | twin mode, under the limit | twin mode, limit 0 (all in the driver) | twin mode, a million deep |\n|---|---|---|---|---|---|');
  for (const name of ['sum', 'pairs']) for (const label of lawful) {
    const direct = written.instantiate({ ...prims, ...plain[label] })[name], twinFn = twin.instantiate({ ...prims, ...twinned[label] })[name];
    const cells = [best(() => plain[label].run(direct(small)))];
    setLimit(1000); reset(); cells.push(best(() => twinned[label].run(twinFn(small))));
    check(stats().spills === 0, `${name} on ${label}: n = ${small} reached the limit`);
    setLimit(0); cells.push(best(() => twinned[label].run(twinFn(small))));
    setLimit(1000); reset();
    let deepBest = Infinity;
    for (let r = 0; r < 4; r++) { const t = process.hrtime.bigint(); twinned[label].run(twinFn(deep)); deepBest = Math.min(deepBest, Number(process.hrtime.bigint() - t) / deep); }
    cells.push(deepBest.toFixed(0));
    console.log(`| ${name} | ${label} | ${cells.join(' | ')} |`);
  }
}

console.log(failed ? `\n${failed} checks failed` : '\nall checks pass');
process.exitCode = failed ? 1 : 0;
