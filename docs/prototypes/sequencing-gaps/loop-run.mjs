// Issue 49: runs the test programs as written and rewritten onto the loop, on every instance, shallow and deep.
// Run: node loop-run.mjs            checks everything and prints the tables (exit 1 if a check fails)
//      node loop-run.mjs --source   also prints the JavaScript each mode compiles to
//      node loop-run.mjs --time     also prints rough timings
import { compile, showDef, num, v, call, iff, letIn, bind, pure, handle, def, Loop, Done } from './rewrite.mjs';

// ---- instances: { pure, bind, loop } plus what the test programs need -------------
// step(n): an action producing n (and counting a tick where the type can); stop(n): the type's way to give up;
// fork(n): two answers where the type can; run(m): the outcome as plain data.
const some = value => ({ some: value }), none = { none: true };
const Option = {
  $m: {
    pure: some,
    bind: (m, f) => (m === none ? m : f(m.some)),
    loop: (f, a) => { for (;;) { const r = f(a); if (r === none) return r; if (r.some.done) return some(r.some.value); a = r.some.value; } },
  },
  step: some, stop: () => none, fork: some, run: m => m,
};
const ok = value => ({ ok: value }), err = error => ({ err: error });
const Result = {
  $m: {
    pure: ok,
    bind: (m, f) => ('err' in m ? m : f(m.ok)),
    loop: (f, a) => { for (;;) { const r = f(a); if ('err' in r) return r; if (r.ok.done) return ok(r.ok.value); a = r.ok.value; } },
  },
  step: ok, stop: err, fork: ok, run: m => m,
};
const List = {
  $m: {
    pure: a => [a],
    bind: (m, f) => { const out = []; for (const a of m) for (const b of f(a)) out.push(b); return out; },
    loop: (f, a) => { // a work list, kept in the order bind would visit
      const out = [], todo = [Loop(a)];
      while (todo.length) {
        const s = todo.pop();
        if (s.done) out.push(s.value); else { const r = f(s.value); for (let i = r.length - 1; i >= 0; i--) todo.push(r[i]); }
      }
      return out;
    },
  },
  step: n => [n], stop: () => [], fork: n => [n, n + 100], run: m => m,
};
// Effect as the runtime would have it: a description, run by one loop that keeps its own stack on the heap.
let ticks = 0;
const Effect = {
  $m: {
    pure: value => ({ tag: 'pure', value }),
    bind: (m, f) => ({ tag: 'bind', m, f }),
    // bind is already stack-safe here, so the loop is its own defining equation (as in cats' StackSafeMonad and Aff)
    loop: (f, a) => Effect.$m.bind(f(a), s => (s.done ? Effect.$m.pure(s.value) : Effect.$m.loop(f, s.value))),
  },
  step: n => ({ tag: 'sync', fn: () => { ticks++; return n; } }),
  stop: error => ({ tag: 'fail', error }),
  fork: n => Effect.step(n),
  handle: (m, h) => ({ tag: 'handle', m, h }),
  run: m => {
    ticks = 0;
    const frames = [];
    for (let cur = m; ;) {
      switch (cur.tag) {
        case 'bind': frames.push({ f: cur.f }); cur = cur.m; break;
        case 'handle': frames.push({ h: cur.h }); cur = cur.m; break;
        case 'sync': cur = { tag: 'pure', value: cur.fn() }; break;
        case 'pure': { let fr; do fr = frames.pop(); while (fr && !fr.f); if (!fr) return { ok: cur.value, ticks }; cur = fr.f(cur.value); break; }
        case 'fail': { let fr; do fr = frames.pop(); while (fr && !fr.h); if (!fr) return { err: cur.error, ticks }; cur = fr.h(cur.error); break; }
      }
    }
  },
};
// An effect type written as plain closures, as a library author might write one: () -> ok or err.
const Thunk = {
  $m: {
    pure: value => () => ok(value),
    bind: (m, f) => () => { const r = m(); return 'err' in r ? r : f(r.ok)(); },
    loop: (f, a) => () => { for (;;) { const r = f(a)(); if ('err' in r) return r; if (r.ok.done) return ok(r.ok.value); a = r.ok.value; } },
  },
  step: n => () => { ticks++; return ok(n); },
  stop: error => () => err(error),
  fork: n => Thunk.step(n),
  handle: (m, h) => () => { const r = m(); return 'err' in r ? h(r.err)() : r; },
  run: m => { ticks = 0; return { ...m(), ticks }; },
};
// A user-defined sequencing type: State<a> = s -> [a, s]. It has no way to give up, so stop(n) is pure(-1).
const State = {
  $m: {
    pure: a => s => [a, s],
    bind: (m, f) => s => { const [a, s2] = m(s); return f(a)(s2); },
    loop: (f, a) => s => { for (;;) { const [step, s2] = f(a)(s); s = s2; if (step.done) return [step.value, s]; a = step.value; } },
  },
  step: n => s => [n, s + 1], stop: () => s => [-1, s], fork: n => State.step(n), run: m => m(0),
};
// Two instances that break a law, to see what the rewrite does to them.
// Counted counts its binds, so bind(pure(a), f) is not f(a): left identity fails.
const Counted = {
  $m: {
    pure: value => ({ value, binds: 0 }),
    bind: (m, f) => { const r = f(m.value); return { value: r.value, binds: m.binds + r.binds + 1 }; },
    loop: (f, a) => { let binds = 0; for (;;) { const r = f(a); binds += r.binds + 1; if (r.value.done) return { value: r.value.value, binds }; a = r.value.value; } },
  },
  step: value => ({ value, binds: 0 }), stop: () => ({ value: -1, binds: 0 }), fork: value => ({ value, binds: 0 }), run: m => m,
};
// FirstOnly is List with a loop that follows only the first answer: the loop does not agree with bind.
const FirstOnly = { ...List, $m: { ...List.$m, loop: (f, a) => { for (;;) { const r = f(a); if (!r.length) return r; if (r[0].done) return [r[0].value]; a = r[0].value; } } } };

const lawful = { Option, Result, List, Effect, Thunk, State }, unlawful = { Counted, FirstOnly };
const prims = { eq: (a, b) => a === b, lt: (a, b) => a < b, add: (a, b) => a + b, sub: (a, b) => a - b, handle: () => { throw new Error('handle is for Effect'); } };

// ---- programs ---------------------------------------------------------------
const n = v('n'), x = v('x'), one = num(1), zero = num(0), dec = e => call('sub', e, one);
const groups = [
  // tail recursion through bind
  [def('count', ['n', 'acc'], bind(call('step', n), 'x', iff(call('eq', x, zero), pure(v('acc')), call('count', dec(x), call('add', v('acc'), x)))))],
  // the same, giving up part way
  [def('find', ['n', 'bad'], bind(call('step', n), 'x', iff(call('eq', x, v('bad')), call('stop', x), iff(call('eq', x, zero), pure(zero), call('find', dec(x), v('bad'))))))],
  // two binds and a let before the recursive call
  [def('two', ['n'], bind(call('step', n), 'x', letIn('y', dec(x), bind(call('step', v('y')), 'z', iff(call('lt', v('z'), one), pure(v('z')), call('two', dec(v('z'))))))))],
  // mutual recursion
  [def('even', ['n'], bind(call('step', n), 'x', iff(call('eq', x, zero), pure(one), call('odd', dec(x))))),
    def('odd', ['n'], bind(call('step', n), 'x', iff(call('eq', x, zero), pure(zero), call('even', dec(x)))))],
  // a step with two answers
  [def('bits', ['n'], bind(call('fork', n), 'x', iff(call('eq', n, zero), pure(x), call('bits', dec(n)))))],
  // not in tail position: work remains after the recursive call
  [def('sum', ['n'], iff(call('eq', n, zero), pure(zero), bind(call('sum', dec(n)), 'r', bind(call('step', n), 'x', pure(call('add', v('r'), x))))))],
  // two recursive calls, neither in tail position
  [def('tree', ['n'], iff(call('lt', n, num(2)), bind(call('fork', n), 'x', pure(x)), bind(call('tree', dec(n)), 'a', bind(call('tree', call('sub', n, num(2))), 'b', pure(call('add', v('a'), v('b')))))))],
  // recursion under handle (Effect and Thunk only)
  [def('retry', ['n'], handle(bind(call('step', n), 'x', iff(call('eq', x, zero), call('stop', zero), call('retry', dec(x)))), 'e', pure(call('add', v('e'), one))))],
  // a recursive call as an argument of an ordinary function
  [def('both', ['a', 'b'], bind(v('a'), 'p', bind(v('b'), 'q', pure(call('add', v('p'), v('q'))))))],
  [def('pairs', ['n'], iff(call('eq', n, zero), pure(zero), call('both', call('step', n), call('pairs', dec(n)))))],
];
const modes = ['direct', 'loop', 'stack'];
const compiled = Object.fromEntries(modes.map(m => [m, compile(groups, m)])); // compiled once per mode, for every instance
const fitted = mode => name => !compiled[mode].notes.some(note => note.names.includes(name));

if (process.argv.includes('--source')) for (const m of modes) console.log(`\n// ---- ${m} ----\n${compiled[m].source}`);

let failed = 0;
const check = (pass, what) => { if (!pass) { failed++; console.log(`FAIL ${what}`); } };
const attempt = f => { try { return JSON.stringify(f()); } catch (e) { if (e instanceof RangeError) return 'stack overflow'; throw e; } };
const runs = (instance, mode) => { const fns = compiled[mode].instantiate({ ...prims, ...instance }); return (name, ...args) => attempt(() => instance.run(fns[name](...args))); };

// ---- 1. what the rewrite did to each definition --------------------------------
console.log('## What each mode did\n');
for (const group of groups) {
  const names = group.map(d => d.name);
  for (const d of group) console.log(`    ${showDef(d)}`);
  for (const mode of ['loop', 'stack']) {
    const note = compiled[mode].notes.find(nt => nt.names.includes(names[0]));
    const recursive = group.some(d => JSON.stringify(d.body).includes(`"fn":"${names[0]}"`)) || names.length > 1;
    console.log(`  ${mode.padEnd(5)}: ${note ? `left as written: ${note.reason}` : recursive ? 'rewritten onto the loop' : 'not recursive'}`);
  }
}
const expectFit = { loop: ['count', 'find', 'two', 'even', 'odd', 'bits'], stack: ['count', 'find', 'two', 'even', 'odd', 'bits', 'sum', 'tree'] };
for (const mode of ['loop', 'stack']) for (const name of ['count', 'find', 'two', 'even', 'odd', 'bits', 'sum', 'tree', 'retry', 'pairs']) {
  check(fitted(mode)(name) === expectFit[mode].includes(name), `${mode}: ${name} should ${expectFit[mode].includes(name) ? '' : 'not '}be rewritten`);
}

// ---- 2. shallow input: the same results ----------------------------------------
const shallow = [];
for (let i = 0; i <= 12; i++) { shallow.push(['count', i, 0], ['two', i], ['even', i], ['sum', i], ['pairs', i]); for (const bad of [0, 3, 7, 99]) shallow.push(['find', i, bad]); }
for (let i = 0; i <= 6; i++) shallow.push(['bits', i], ['tree', i]);
const handled = [...Array(9).keys()].map(i => ['retry', i]);
console.log('\n## Shallow input: rewritten against as written\n');
console.log('| Instance | calls compared | loop mode | stack mode |\n|---|---|---|---|');
const compare = (label, instance, calls, expectSame) => {
  const d = runs(instance, 'direct'), cells = [];
  for (const mode of ['loop', 'stack']) {
    const r = runs(instance, mode), differ = calls.filter(c => d(...c) !== r(...c));
    cells.push(differ.length ? `${differ.length} differ, first ${differ[0][0]}(${differ[0].slice(1)}): ${d(...differ[0])} against ${r(...differ[0])}` : 'all the same');
    check(!differ.length === expectSame, `${label} ${mode}: shallow results ${expectSame ? 'differ' : 'should differ and do not'}`);
  }
  console.log(`| ${label} | ${calls.length} | ${cells.join(' | ')} |`);
};
for (const [label, instance] of Object.entries(lawful)) compare(label, instance, instance.handle ? [...shallow, ...handled] : shallow, true);
for (const [label, instance] of Object.entries(unlawful)) compare(`${label} (breaks a law)`, instance, shallow, false);
check(JSON.parse(runs(List, 'loop')('bits', 3)).length === 16, 'List bits(3) has 16 answers');

// ---- 3. deep input: a million steps --------------------------------------------
const deep = 1_000_000, total = deep * (deep + 1) / 2;
const want = { // the value each instance must give for the deep call, where it finishes
  count: { Option: some(total), Result: ok(total), List: [total], Effect: { ok: total, ticks: deep + 1 }, Thunk: { ok: total, ticks: deep + 1 }, State: [total, deep + 1] },
  find: { Option: none, Result: err(5), List: [], Effect: { err: 5, ticks: deep - 4 }, Thunk: { err: 5, ticks: deep - 4 }, State: [-1, deep - 4] },
  even: { Option: some(1), Result: ok(1), List: [1], Effect: { ok: 1, ticks: deep + 1 }, Thunk: { ok: 1, ticks: deep + 1 }, State: [1, deep + 1] },
  sum: { Option: some(total), Result: ok(total), List: [total], Effect: { ok: total, ticks: deep }, Thunk: { ok: total, ticks: deep }, State: [total, deep] },
  pairs: { Option: some(total), Result: ok(total), List: [total], Effect: { ok: total, ticks: deep }, Thunk: { ok: total, ticks: deep }, State: [total, deep] },
  retry: { Effect: { ok: 1, ticks: deep + 1 }, Thunk: { ok: 1, ticks: deep + 1 } },
};
const deepCalls = [['count', deep, 0], ['find', deep, 5], ['even', deep], ['sum', deep], ['pairs', deep], ['retry', deep]];
console.log(`\n## Deep input: ${deep.toLocaleString('en')} steps\n`);
console.log('| Program | Instance | as written | loop mode | stack mode |\n|---|---|---|---|---|');
for (const c of deepCalls) for (const [label, instance] of Object.entries(lawful)) {
  const expected = want[c[0]][label];
  if (!expected) continue;
  const cells = modes.map(mode => {
    const got = runs(instance, mode)(...c), rewritten = mode !== 'direct' && fitted(mode)(c[0]);
    if (got !== 'stack overflow') check(got === JSON.stringify(expected), `${c[0]} on ${label}, ${mode}: got ${got}`);
    if (rewritten) check(got !== 'stack overflow', `${c[0]} on ${label}, ${mode}: rewritten and still overflows`);
    return `${got === 'stack overflow' ? '**stack overflow**' : 'finishes'}${mode === 'direct' ? '' : rewritten ? '' : ' (left as written)'}`;
  });
  // as written, only the interpreted Effect survives, and only where the recursion is inside bind's second argument
  check((cells[0] === 'finishes') === (label === 'Effect' && c[0] !== 'sum' && c[0] !== 'pairs'), `${c[0]} on ${label} as written: ${cells[0]}`);
  console.log(`| ${c[0]} | ${label} | ${cells.join(' | ')} |`);
}

// ---- 4. outside the rewrite: a deep chain with no recursion through bind --------
console.log('\n## A chain nested a million deep on the left, built by an ordinary loop\n');
console.log('| Instance | running it |\n|---|---|');
for (const [label, instance] of Object.entries(lawful)) {
  const got = attempt(() => { let acc = instance.$m.pure(0); for (let i = 0; i < deep; i++) acc = instance.$m.bind(acc, a => instance.$m.pure(a + 1)); return instance.run(acc); });
  check((got === 'stack overflow') === (label === 'Thunk' || label === 'State'), `left-nested chain on ${label}: ${got}`);
  console.log(`| ${label} | ${got === 'stack overflow' ? '**stack overflow**' : 'finishes'} |`);
}

// ---- 5. rough cost ---------------------------------------------------------------
if (process.argv.includes('--time')) {
  console.log('\n## Rough cost: count(1000, 0), nanoseconds per step, best of 7 rounds of 2,000 calls\n');
  console.log('| Instance | as written | loop mode | stack mode |\n|---|---|---|---|');
  for (const [label, instance] of Object.entries(lawful)) {
    const cells = modes.map(mode => {
      const { count } = compiled[mode].instantiate({ ...prims, ...instance });
      let best = Infinity;
      for (let round = 0; round < 7; round++) {
        const t = process.hrtime.bigint();
        for (let i = 0; i < 2000; i++) instance.run(count(1000, 0));
        best = Math.min(best, Number(process.hrtime.bigint() - t) / 2000 / 1001);
      }
      return best.toFixed(1);
    });
    console.log(`| ${label} | ${cells.join(' | ')} |`);
  }
}

console.log(failed ? `\n${failed} checks failed` : '\nall checks pass');
process.exitCode = failed ? 1 : 0;
