// Cost of making deep NON-tail recursion stack-safe on JavaScript.
// Run: node nontail-bench.mjs | bun nontail-bench.mjs
//
// Design under test ("double translation"): every function is compiled twice.
//   direct  - ordinary recursion plus a depth check
//   twin    - a version run by a driver loop on a heap stack (unbounded depth)
// A direct function that finds itself deeper than LIMIT runs its callee's twin to
// completion and returns the value, so native depth never exceeds LIMIT plus one driver.
//
// Direct variants:
//   plain      - what compilers emit today; overflows when deep
//   param      - depth passed as an extra argument to every call
//   global     - one global counter, incremented and decremented around non-tail calls
//   restart    - plain recursion; on RangeError rerun in a twin (sound only for pure code)
//   reference  - a hand-written loop a compiler could not derive in general
// Twin variants:
//   closures   - continuation closures pushed on an array (two allocations per call here)
//   frames     - one frame record per call with a state field and a resume method
//   flat       - no per-call allocation: locals and a return tag pushed on one flat array,
//                one switch-driven loop for the whole program

const runtime = globalThis.Bun
  ? `bun ${Bun.version} ${process.arch}`
  : `node ${process.version} (v8 ${process.versions.v8}) ${process.arch}`;
const LIMIT = 2000;

// ---------- closure twin driver: register-passing CPS ----------
const CALL = { call: true };
let F = null, A = null, B = null, C = null;
const K = [];
function runHeap(f, a, b, c) {
  const base = K.length;
  let r = f(a, b, c);
  for (;;) {
    while (r === CALL) { const g = F; r = g(A, B, C); }
    if (K.length === base) return r;
    r = K.pop()(r);
  }
}

// ---------- frame-record twin driver ----------
const S = [];
function runFrames(f, a, b, c) {
  const base = S.length;
  let r = f(a, b, c);
  for (;;) {
    while (r === CALL) { const g = F; r = g(A, B, C); }
    if (S.length === base) return r;
    r = S[S.length - 1].resume(r);
  }
}

const restartable = (direct, run, twin) => (a, b, c) => {
  try { return direct(a, b, c); }
  catch (e) { if (e instanceof RangeError) { K.length = 0; S.length = 0; sp = 0; return run(twin, a, b, c); } throw e; }
};
let depth = 0;

// ---------- tree sum: sum(l) + v + sum(r) ----------
function sumPlain(t) { return t === null ? 0 : sumPlain(t.l) + t.v + sumPlain(t.r); }
const mkSumParam = (spill) => function go(t, d) {
  if (t === null) return 0;
  if (d > LIMIT) return spill(t);
  return go(t.l, d + 1) + t.v + go(t.r, d + 1);
};
function sumGlobal(t) {
  if (t === null) return 0;
  if (depth > LIMIT) return runHeap(sumHeap, t);
  depth++;
  const r = sumGlobal(t.l) + t.v + sumGlobal(t.r);
  depth--;
  return r;
}
function sumHeap(t) {
  if (t === null) return 0;
  K.push((l) => { K.push((r) => l + t.v + r); F = sumHeap; A = t.r; return CALL; });
  F = sumHeap; A = t.l; return CALL;
}
class SumFrame {
  constructor(t) { this.t = t; this.s = 0; this.l = 0; }
  resume(v) {
    if (this.s === 0) { this.s = 1; this.l = v; F = sumFrames; A = this.t.r; return CALL; }
    S.pop(); return this.l + this.t.v + v;
  }
}
function sumFrames(t) { if (t === null) return 0; S.push(new SumFrame(t)); F = sumFrames; A = t.l; return CALL; }
function sumLoop(t) {
  const st = []; let acc = 0, cur = t;
  for (;;) {
    while (cur !== null) { st.push(cur); cur = cur.l; }
    if (st.length === 0) return acc;
    cur = st.pop(); acc += cur.v; cur = cur.r;
  }
}

// ---------- tree map: builds a new tree ----------
function mapPlain(t) { return t === null ? null : { l: mapPlain(t.l), v: t.v + 1, r: mapPlain(t.r) }; }
function mapParam(t, d) {
  if (t === null) return null;
  if (d > LIMIT) return runHeap(mapHeap, t);
  return { l: mapParam(t.l, d + 1), v: t.v + 1, r: mapParam(t.r, d + 1) };
}
function mapGlobal(t) {
  if (t === null) return null;
  if (depth > LIMIT) return runHeap(mapHeap, t);
  depth++;
  const r = { l: mapGlobal(t.l), v: t.v + 1, r: mapGlobal(t.r) };
  depth--;
  return r;
}
function mapHeap(t) {
  if (t === null) return null;
  K.push((l) => { K.push((r) => ({ l, v: t.v + 1, r })); F = mapHeap; A = t.r; return CALL; });
  F = mapHeap; A = t.l; return CALL;
}
class MapFrame {
  constructor(t) { this.t = t; this.s = 0; this.l = null; }
  resume(v) {
    if (this.s === 0) { this.s = 1; this.l = v; F = mapFrames; A = this.t.r; return CALL; }
    S.pop(); return { l: this.l, v: this.t.v + 1, r: v };
  }
}
function mapFrames(t) { if (t === null) return null; S.push(new MapFrame(t)); F = mapFrames; A = t.l; return CALL; }

// ---------- fib: many small calls, shallow ----------
function fibPlain(n) { return n < 2 ? n : fibPlain(n - 1) + fibPlain(n - 2); }
function fibParam(n, d) {
  if (n < 2) return n;
  if (d > LIMIT) return runHeap(fibHeap, n);
  return fibParam(n - 1, d + 1) + fibParam(n - 2, d + 1);
}
function fibGlobal(n) {
  if (n < 2) return n;
  if (depth > LIMIT) return runHeap(fibHeap, n);
  depth++;
  const r = fibGlobal(n - 1) + fibGlobal(n - 2);
  depth--;
  return r;
}
function fibHeap(n) {
  if (n < 2) return n;
  K.push((a) => { K.push((b) => a + b); F = fibHeap; A = n - 2; return CALL; });
  F = fibHeap; A = n - 1; return CALL;
}
class FibFrame {
  constructor(n) { this.n = n; this.s = 0; this.a = 0; }
  resume(v) {
    if (this.s === 0) { this.s = 1; this.a = v; F = fibFrames; A = this.n - 2; return CALL; }
    S.pop(); return this.a + v;
  }
}
function fibFrames(n) { if (n < 2) return n; S.push(new FibFrame(n)); F = fibFrames; A = n - 1; return CALL; }

// ---------- foldr with an unknown function: f(head, foldr(f, z, tail)) ----------
function foldrPlain(f, z, xs) { return xs === null ? z : f(xs.head, foldrPlain(f, z, xs.tail)); }
const mkFoldrParam = (spill) => function go(f, z, xs, d) {
  if (xs === null) return z;
  if (d > LIMIT) return spill(f, z, xs);
  return f(xs.head, go(f, z, xs.tail, d + 1), d + 1);
};
function foldrGlobal(f, z, xs) {
  if (xs === null) return z;
  if (depth > LIMIT) return runHeap(foldrHeap, f, z, xs);
  depth++;
  const r = f(xs.head, foldrGlobal(f, z, xs.tail));
  depth--;
  return r;
}
function foldrHeap(f, z, xs) {
  if (xs === null) return z;
  K.push((r) => { F = f; A = xs.head; B = r; return CALL; }); // tail call to the unknown f
  F = foldrHeap; A = f; B = z; C = xs.tail; return CALL;
}
class FoldrFrame {
  constructor(f, x) { this.f = f; this.x = x; }
  resume(v) { S.pop(); F = this.f; A = this.x; B = v; return CALL; }
}
function foldrFrames(f, z, xs) {
  if (xs === null) return z;
  S.push(new FoldrFrame(f, xs.head));
  F = foldrFrames; A = f; B = z; C = xs.tail; return CALL;
}
function foldrReverse(f, z, xs) {
  let rev = null;
  for (let c = xs; c !== null; c = c.tail) rev = { head: c.head, tail: rev };
  let acc = z;
  for (let c = rev; c !== null; c = c.tail) acc = f(c.head, acc);
  return acc;
}
const add = (a, b) => a + b;

// ---------- flat-stack twin: one driver for every function, no per-call allocation ----------
// Entry codes and return tags are what a whole-program compiler would number.
// The unknown function in foldr is called directly here, which is only safe for a leaf.
const SUM = 0, MAP = 1, FIB = 2, FOLDR = 3;
const K_SUM1 = 10, K_SUM2 = 11, K_MAP1 = 12, K_MAP2 = 13, K_FIB1 = 14, K_FIB2 = 15, K_FOLDR = 16;
const ST = [];
let sp = 0;
function runFlat(op, a, b, c) {
  const base = sp;
  let r;
  for (;;) {
    enter: for (;;) {
      switch (op) {
        case SUM: if (a === null) { r = 0; break enter; } ST[sp++] = a; ST[sp++] = K_SUM1; a = a.l; continue;
        case MAP: if (a === null) { r = null; break enter; } ST[sp++] = a; ST[sp++] = K_MAP1; a = a.l; continue;
        case FIB: if (a < 2) { r = a; break enter; } ST[sp++] = a; ST[sp++] = K_FIB1; a = a - 1; continue;
        case FOLDR: if (c === null) { r = b; break enter; } ST[sp++] = a; ST[sp++] = c.head; ST[sp++] = K_FOLDR; c = c.tail; continue;
      }
    }
    ret: for (;;) {
      if (sp === base) return r;
      switch (ST[--sp]) {
        case K_SUM1: { const t = ST[sp - 1]; ST[sp - 1] = r; ST[sp++] = t; ST[sp++] = K_SUM2; a = t.r; op = SUM; break ret; }
        case K_SUM2: { const t = ST[--sp]; const l = ST[--sp]; r = l + t.v + r; continue; }
        case K_MAP1: { const t = ST[sp - 1]; ST[sp - 1] = r; ST[sp++] = t; ST[sp++] = K_MAP2; a = t.r; op = MAP; break ret; }
        case K_MAP2: { const t = ST[--sp]; const l = ST[--sp]; r = { l, v: t.v + 1, r }; continue; }
        case K_FIB1: { const n = ST[sp - 1]; ST[sp - 1] = r; ST[sp++] = K_FIB2; a = n - 2; op = FIB; break ret; }
        case K_FIB2: { const x = ST[--sp]; r = x + r; continue; }
        case K_FOLDR: { const x = ST[--sp]; const f = ST[--sp]; r = f(x, r); continue; }
      }
    }
  }
}

// ---------- data ----------
function balanced(d) { return d === 0 ? null : { l: balanced(d - 1), v: d, r: balanced(d - 1) }; }
function rightChain(n) { let t = null; for (let i = 0; i < n; i++) t = { l: null, v: 1, r: t }; return t; }
function list(n) { let xs = null; for (let i = n; i > 0; i--) xs = { head: i & 7, tail: xs }; return xs; }
function size(t) { let n = 0; const st = [t]; while (st.length) { const c = st.pop(); if (c !== null) { n++; st.push(c.l, c.r); } } return n; }

const tree = balanced(20);           // 1,048,575 nodes, depth 20
const chain = rightChain(1_000_000); // depth 1,000,000
const short = list(1_000);
const long = list(1_000_000);

// ---------- harness ----------
let sink = 0;
function bench(name, ops, fn, expected) {
  let got;
  try { got = fn(); } catch (e) { console.log(`  ${name.padEnd(46)} ${`fails: ${e.constructor.name}`.padStart(22)}`); depth = 0; K.length = 0; S.length = 0; sp = 0; return; }
  if (expected !== undefined && got !== expected) throw new Error(`${name}: got ${got}, expected ${expected}`);
  for (let i = 0; i < 3; i++) sink += fn() ? 1 : 0;
  const t = [];
  for (let i = 0; i < 7; i++) { const s = performance.now(); sink += fn() ? 1 : 0; t.push(performance.now() - s); }
  t.sort((a, b) => a - b);
  console.log(`  ${name.padEnd(46)} ${((t[3] * 1e6) / ops).toFixed(1).padStart(8)} ns/op ${t[3].toFixed(1).padStart(8)} ms`);
}
const times = (n, f) => () => { let a = 0; for (let i = 0; i < n; i++) a += f(); return a; };

console.log(`# ${runtime}, depth limit ${LIMIT}`);

console.log("\nTree sum, balanced, 1,048,575 nodes, depth 20 (never spills)");
const NODES = 1_048_575, SV = sumLoop(tree);
const sumParam = mkSumParam((t) => runHeap(sumHeap, t));
bench("plain recursion", NODES, () => sumPlain(tree), SV);
bench("depth as parameter", NODES, () => sumParam(tree, 0), SV);
bench("global depth counter", NODES, () => sumGlobal(tree), SV);
bench("twin only: closures", NODES, () => runHeap(sumHeap, tree), SV);
bench("twin only: frame records", NODES, () => runFrames(sumFrames, tree), SV);
bench("twin only: flat stack", NODES, () => runFlat(SUM, tree), SV);
bench("reference: hand-written loop", NODES, () => sumLoop(tree), SV);

console.log("\nTree map, balanced, 1,048,575 nodes, depth 20 (allocates a new tree)");
bench("plain recursion", NODES, () => size(mapPlain(tree)), NODES);
bench("depth as parameter", NODES, () => size(mapParam(tree, 0)), NODES);
bench("global depth counter", NODES, () => size(mapGlobal(tree)), NODES);
bench("twin only: closures", NODES, () => size(runHeap(mapHeap, tree)), NODES);
bench("twin only: frame records", NODES, () => size(runFrames(mapFrames, tree)), NODES);
bench("twin only: flat stack", NODES, () => size(runFlat(MAP, tree)), NODES);

console.log("\nfib(30), 2,692,537 calls, depth 30 (never spills)");
const FIBN = 2_692_537, FV = 832040;
bench("plain recursion", FIBN, () => fibPlain(30), FV);
bench("depth as parameter", FIBN, () => fibParam(30, 0), FV);
bench("global depth counter", FIBN, () => fibGlobal(30), FV);
bench("twin only: closures", FIBN, () => runHeap(fibHeap, 30), FV);
bench("twin only: frame records", FIBN, () => runFrames(fibFrames, 30), FV);
bench("twin only: flat stack", FIBN, () => runFlat(FIB, 30), FV);

console.log("\nfoldr over a 1,000-element list, 1,000 times (never spills)");
const FS = foldrReverse(add, 0, short) * 1000;
const foldrParam = mkFoldrParam((f, z, xs) => runHeap(foldrHeap, f, z, xs));
bench("plain recursion", 1e6, times(1000, () => foldrPlain(add, 0, short)), FS);
bench("depth as parameter", 1e6, times(1000, () => foldrParam(add, 0, short, 0)), FS);
bench("global depth counter", 1e6, times(1000, () => foldrGlobal(add, 0, short)), FS);
bench("twin only: closures", 1e6, times(1000, () => runHeap(foldrHeap, add, 0, short)), FS);
bench("twin only: frame records", 1e6, times(1000, () => runFrames(foldrFrames, add, 0, short)), FS);
bench("twin only: flat stack", 1e6, times(1000, () => runFlat(FOLDR, add, 0, short)), FS);
bench("restart on overflow", 1e6, times(1000, () => restartable(foldrPlain, runFlat, FOLDR)(add, 0, short)), FS);
bench("reference: reverse then fold left", 1e6, times(1000, () => foldrReverse(add, 0, short)), FS);

console.log("\nfoldr over a 1,000,000-element list (spills past the limit)");
const FL = foldrReverse(add, 0, long);
const foldrParamFrames = mkFoldrParam((f, z, xs) => runFrames(foldrFrames, f, z, xs));
const foldrParamFlat = mkFoldrParam((f, z, xs) => runFlat(FOLDR, f, z, xs));
bench("plain recursion", 1e6, () => foldrPlain(add, 0, long), FL);
bench("depth parameter, then closure twin", 1e6, () => foldrParam(add, 0, long, 0), FL);
bench("depth parameter, then frame-record twin", 1e6, () => foldrParamFrames(add, 0, long, 0), FL);
bench("depth parameter, then flat-stack twin", 1e6, () => foldrParamFlat(add, 0, long, 0), FL);
bench("restart on overflow, flat-stack twin", 1e6, () => restartable(foldrPlain, runFlat, FOLDR)(add, 0, long), FL);
bench("reference: reverse then fold left", 1e6, () => foldrReverse(add, 0, long), FL);

console.log("\nTree sum, right-leaning chain, depth 1,000,000 (spills past the limit)");
const sumParamFrames = mkSumParam((t) => runFrames(sumFrames, t));
const sumParamFlat = mkSumParam((t) => runFlat(SUM, t));
bench("plain recursion", 1e6, () => sumPlain(chain), 1e6);
bench("depth parameter, then closure twin", 1e6, () => sumParam(chain, 0), 1e6);
bench("depth parameter, then frame-record twin", 1e6, () => sumParamFrames(chain, 0), 1e6);
bench("depth parameter, then flat-stack twin", 1e6, () => sumParamFlat(chain, 0), 1e6);
bench("restart on overflow, flat-stack twin", 1e6, () => restartable(sumPlain, runFlat, SUM)(chain), 1e6);
bench("reference: hand-written loop", 1e6, () => sumLoop(chain), 1e6);

if (depth !== 0 || K.length !== 0 || S.length !== 0 || sp !== 0) throw new Error(`leaked state: depth ${depth}, K ${K.length}, S ${S.length}, sp ${sp}`);
if (!Number.isFinite(sink)) throw new Error("sink");
