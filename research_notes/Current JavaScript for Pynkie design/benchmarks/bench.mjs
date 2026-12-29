// Micro-benchmarks behind the "Current JavaScript for Pynkie design" report.
// Run: node bench.mjs | bun bench.mjs | deno run bench.mjs
// Each case reports the median of 9 timed runs after 5 warm-up runs, in ns per operation.

const runtime = globalThis.Bun
  ? `bun ${Bun.version} ${process.arch}`
  : globalThis.Deno
    ? `deno ${Deno.version.deno} (v8 ${Deno.version.v8}) ${Deno.build.arch}`
    : `node ${process.version} (v8 ${process.versions.v8}) ${process.arch}`;

let sink = 0;
function bench(group, name, ops, fn) {
  for (let i = 0; i < 5; i++) sink += fn();
  const t = [];
  for (let i = 0; i < 9; i++) {
    const s = performance.now();
    sink += fn();
    t.push(performance.now() - s);
  }
  t.sort((a, b) => a - b);
  const ns = (t[4] * 1e6) / ops;
  console.log(`${group.padEnd(11)} ${name.padEnd(44)} ${ns.toFixed(1).padStart(9)} ns/op`);
}

// ---------- 1. Effect sequencing: bind closures vs generators vs state machine ----------

const pure = (value) => ({ tag: 0, value });
const bind = (eff, k) => ({ tag: 1, eff, k });
const gen = (f) => ({ tag: 2, f });
const machine = (m) => ({ tag: 3, m });

// One interpreter for all encodings: iterative loop, heap continuation stack.
function run(eff) {
  const stack = [];
  let cur = eff;
  for (;;) {
    let v;
    switch (cur.tag) {
      case 0:
        v = cur.value;
        break;
      case 1:
        stack.push(cur.k);
        cur = cur.eff;
        continue;
      case 2: {
        const it = cur.f();
        const r = it.next();
        if (r.done) { v = r.value; break; }
        stack.push(it);
        cur = r.value;
        continue;
      }
      case 3: {
        const r = cur.m.next(undefined);
        if (r.done) { v = r.value; break; }
        stack.push(cur.m);
        cur = r.value;
        continue;
      }
    }
    for (;;) {
      if (stack.length === 0) return v;
      const top = stack[stack.length - 1];
      if (typeof top === "function") { stack.pop(); cur = top(v); break; }
      const r = top.next(v);
      if (r.done) { stack.pop(); v = r.value; continue; }
      cur = r.value;
      break;
    }
  }
}

const closure3 = (i) =>
  bind(pure(i), (a) => bind(pure(a + 1), (b) => bind(pure(b * 2), (c) => pure(a + b + c))));

const gen3 = (i) =>
  gen(function* () {
    const a = yield pure(i);
    const b = yield pure(a + 1);
    const c = yield pure(b * 2);
    return a + b + c;
  });

// What a compiler could emit instead of a generator: an explicit state machine.
class Machine3 {
  constructor(i) { this.s = 0; this.i = i; this.a = 0; this.b = 0; }
  next(v) {
    switch (this.s++) {
      case 0: return { done: false, value: pure(this.i) };
      case 1: this.a = v; return { done: false, value: pure(v + 1) };
      case 2: this.b = v; return { done: false, value: pure(v * 2) };
      default: return { done: true, value: this.a + this.b + v };
    }
  }
}
const machine3 = (i) => machine(new Machine3(i));

const closure10 = (i) =>
  bind(pure(i), (a) => bind(pure(a + 1), (b) => bind(pure(b + 1), (c) => bind(pure(c + 1), (d) =>
  bind(pure(d + 1), (e) => bind(pure(e + 1), (f) => bind(pure(f + 1), (g) => bind(pure(g + 1), (h) =>
  bind(pure(h + 1), (j) => bind(pure(j + 1), (k) => pure(a + b + c + d + e + f + g + h + j + k)))))))))));

const gen10 = (i) =>
  gen(function* () {
    const a = yield pure(i);
    const b = yield pure(a + 1);
    const c = yield pure(b + 1);
    const d = yield pure(c + 1);
    const e = yield pure(d + 1);
    const f = yield pure(e + 1);
    const g = yield pure(f + 1);
    const h = yield pure(g + 1);
    const j = yield pure(h + 1);
    const k = yield pure(j + 1);
    return a + b + c + d + e + f + g + h + j + k;
  });

const M = 300_000;
const blocks = (mk) => () => {
  let acc = 0;
  for (let i = 0; i < M; i++) acc += run(mk(i & 1023));
  return acc;
};

// Recursive effect loop: the shape a pure language produces instead of `for`.
const loopClosure = (i, n, acc) =>
  i === n ? pure(acc) : bind(pure(i), (x) => loopClosure(i + 1, n, acc + x));
const loopGen = (i, n, acc) =>
  i === n
    ? pure(acc)
    : gen(function* () {
        const x = yield pure(i);
        return yield loopGen(i + 1, n, acc + x); // not a tail call: the iterator stays on the stack
      });
const LOOP = 100_000;

// ---------- 2. Records: frozen vs unfrozen, literal vs class ----------

class P { constructor(x, y, z) { this.x = x; this.y = y; this.z = z; } }
class PF { constructor(x, y, z) { this.x = x; this.y = y; this.z = z; Object.freeze(this); } }
const mkLit = (x, y, z) => ({ x, y, z });
const mkLitF = (x, y, z) => Object.freeze({ x, y, z });
const mkCls = (x, y, z) => new P(x, y, z);
const mkClsF = (x, y, z) => new PF(x, y, z);

const N = 1_000_000;
const create = (mk) => () => {
  const ring = new Array(1024); // keeps allocations from being optimised away
  let acc = 0;
  for (let i = 0; i < N; i++) {
    const r = mk(i, i + 1, i + 2);
    ring[i & 1023] = r;
    acc += r.y;
  }
  return acc + ring[7].x;
};
const read = (mk) => {
  const rs = Array.from({ length: 1000 }, (_, i) => mk(i, i + 1, i + 2));
  return () => {
    let acc = 0;
    for (let k = 0; k < 1000; k++) for (let i = 0; i < 1000; i++) { const r = rs[i]; acc += r.x + r.y + r.z; }
    return acc;
  };
};
const updateSpread = (freeze) => () => {
  let r = freeze ? Object.freeze({ x: 0, y: 1, z: 2 }) : { x: 0, y: 1, z: 2 };
  for (let i = 0; i < N; i++) r = freeze ? Object.freeze({ ...r, x: r.x + 1 }) : { ...r, x: r.x + 1 };
  return r.x;
};
const updateCtor = (mk) => () => {
  let r = mk(0, 1, 2);
  for (let i = 0; i < N; i++) r = mk(r.x + 1, r.y, r.z);
  return r.x;
};

// ---------- 3. Mutual recursion: direct calls vs trampolines vs merged loop ----------

const D = 5000; // deep enough to matter, shallow enough for every engine's stack
const R = 2000;

function isEven(n) { return n === 0 ? true : isOdd(n - 1); }
function isOdd(n) { return n === 0 ? false : isEven(n - 1); }

// Trampoline with a closure per bounce.
function isEvenT(n) { return n === 0 ? true : () => isOddT(n - 1); }
function isOddT(n) { return n === 0 ? false : () => isEvenT(n - 1); }
function trampolineThunk(r) { while (typeof r === "function") r = r(); return r; }

// Trampoline with a bounce record (no closure).
class Bounce { constructor(f, a) { this.f = f; this.a = a; } }
function isEvenB(n) { return n === 0 ? true : new Bounce(isOddB, n - 1); }
function isOddB(n) { return n === 0 ? false : new Bounce(isEvenB, n - 1); }
function trampolineBounce(r) { while (r instanceof Bounce) r = r.f(r.a); return r; }

// Depth-counted trampoline (the js_of_ocaml approach): call directly, bounce every 50 frames.
class BounceD { constructor(f, a) { this.f = f; this.a = a; } }
function isEvenD(n, d) { return n === 0 ? true : d < 50 ? isOddD(n - 1, d + 1) : new BounceD(isOddD, n - 1); }
function isOddD(n, d) { return n === 0 ? false : d < 50 ? isEvenD(n - 1, d + 1) : new BounceD(isEvenD, n - 1); }
function trampolineDepth(r) { while (r instanceof BounceD) r = r.f(r.a, 0); return r; }

// What a compiler can emit when it sees the whole binding group: one loop with a state.
function isEvenLoop(n) {
  let state = 0;
  for (;;) {
    if (n === 0) return state === 0;
    n = n - 1;
    state = 1 - state;
  }
}

const repeat = (f) => () => {
  let acc = 0;
  for (let i = 0; i < R; i++) acc += f(D + (i & 1)) ? 1 : 0;
  return acc;
};

// ---------- run ----------

console.log(`# ${runtime}`);

// Sanity: every encoding of a case must agree before it is timed.
const eq = (a, b, what) => { if (a !== b) throw new Error(`mismatch in ${what}: ${a} vs ${b}`); };
eq(run(closure3(5)), run(gen3(5)), "block3 gen");
eq(run(closure3(5)), run(machine3(5)), "block3 machine");
eq(run(closure10(5)), run(gen10(5)), "block10");
eq(run(loopClosure(0, 1000, 0)), run(loopGen(0, 1000, 0)), "loop");
for (const f of [isEvenLoop, (n) => trampolineThunk(isEvenT(n)), (n) => trampolineBounce(isEvenB(n)), (n) => trampolineDepth(isEvenD(n, 0))]) {
  eq(f(D), isEven(D), "isEven");
  eq(f(D + 1), isEven(D + 1), "isEven odd");
}

bench("effects", "3-bind block, nested closures", M * 3, blocks(closure3));
bench("effects", "3-bind block, generator", M * 3, blocks(gen3));
bench("effects", "3-bind block, hand-written state machine", M * 3, blocks(machine3));
bench("effects", "10-bind block, nested closures", M * 10, blocks(closure10));
bench("effects", "10-bind block, generator", M * 10, blocks(gen10));
bench("effects", "recursive loop 100k, closures", LOOP, () => run(loopClosure(0, LOOP, 0)));
bench("effects", "recursive loop 100k, generators", LOOP, () => run(loopGen(0, LOOP, 0)));

bench("records", "create, object literal", N, create(mkLit));
bench("records", "create, object literal + freeze", N, create(mkLitF));
bench("records", "create, class", N, create(mkCls));
bench("records", "create, class + freeze in constructor", N, create(mkClsF));
bench("records", "read 3 fields, object literal", 1e6, read(mkLit));
bench("records", "read 3 fields, object literal + freeze", 1e6, read(mkLitF));
bench("records", "read 3 fields, class", 1e6, read(mkCls));
bench("records", "read 3 fields, class + freeze", 1e6, read(mkClsF));
bench("records", "update via spread", N, updateSpread(false));
bench("records", "update via spread + freeze", N, updateSpread(true));
bench("records", "update via constructor, class", N, updateCtor(mkCls));
bench("records", "update via constructor, class + freeze", N, updateCtor(mkClsF));

bench("recursion", "mutual recursion, direct calls", D * R, repeat(isEven));
bench("recursion", "mutual recursion, merged loop", D * R, repeat(isEvenLoop));
bench("recursion", "mutual recursion, closure trampoline", D * R, repeat((n) => trampolineThunk(isEvenT(n))));
bench("recursion", "mutual recursion, bounce-record trampoline", D * R, repeat((n) => trampolineBounce(isEvenB(n))));
bench("recursion", "mutual recursion, bounce every 50 frames", D * R, repeat((n) => trampolineDepth(isEvenD(n, 0))));

if (!Number.isFinite(sink)) throw new Error("sink");
