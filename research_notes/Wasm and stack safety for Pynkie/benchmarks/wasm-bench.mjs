// Wasm versus JavaScript: recursion depth, tail calls, call-boundary cost, integer arithmetic.
// Run: node wasm-bench.mjs | bun wasm-bench.mjs | deno run wasm-bench.mjs
// The Wasm module is assembled by hand below, so no toolchain is needed.

const runtime = globalThis.Bun
  ? `bun ${Bun.version} ${process.arch}`
  : globalThis.Deno
    ? `deno ${Deno.version.deno} (v8 ${Deno.version.v8}) ${Deno.build.arch}`
    : `node ${process.version} (v8 ${process.versions.v8}) ${process.arch}`;

// ---------- tiny assembler ----------
const uleb = (n) => { const o = []; do { let b = n & 0x7f; n >>>= 7; if (n) b |= 0x80; o.push(b); } while (n); return o; };
const sleb = (v) => {
  v = BigInt(v); const o = [];
  for (;;) {
    const b = Number(v & 0x7fn); v >>= 7n;
    if ((v === 0n && !(b & 0x40)) || (v === -1n && b & 0x40)) { o.push(b); return o; }
    o.push(b | 0x80);
  }
};
const vec = (items) => [...uleb(items.length), ...items.flat()];
const section = (id, body) => [id, ...uleb(body.length), ...body];
const str = (s) => [...uleb(s.length), ...[...s].map((c) => c.charCodeAt(0))];
const func = (locals, code) => { const b = [...vec(locals), ...code, 0x0b]; return [...uleb(b.length), ...b]; };

const I32 = 0x7f, I64 = 0x7e;
const get = (i) => [0x20, i], set = (i) => [0x21, i];
const i32c = (v) => [0x41, ...sleb(v)], i64c = (v) => [0x42, ...sleb(v)];
const A = 6364136223846793005n, C = 1442695040888963407n; // 64-bit LCG constants

const types = [
  [0x60, 1, I32, 1, I32],      // 0: (i32) -> i32
  [0x60, 2, I32, I32, 1, I32], // 1: (i32, i32) -> i32
  [0x60, 1, I32, 1, I64],      // 2: (i32) -> i64
];
const countedLoop = (step) => [
  0x02, 0x40, 0x03, 0x40,              // block, loop
  ...get(0), 0x45, 0x0d, 1,            // if n == 0, leave
  ...step,
  ...get(0), ...i32c(1), 0x6b, ...set(0), // n = n - 1
  0x0c, 0,                             // continue
  0x0b, 0x0b,
  ...get(1),
];
const bodies = [
  // 0 depth(n): non-tail recursion, 1 + depth(n - 1)
  func([], [...get(0), 0x45, 0x04, I32, ...i32c(0), 0x05, ...i32c(1), ...get(0), ...i32c(1), 0x6b, 0x10, 0, 0x6a, 0x0b]),
  // 1 countTail(n, acc): return_call countTail(n - 1, acc + 1)
  func([], [...get(0), 0x45, 0x04, I32, ...get(1), 0x05, ...get(0), ...i32c(1), 0x6b, ...get(1), ...i32c(1), 0x6a, 0x12, 1, 0x0b]),
  // 2 add(a, b)
  func([], [...get(0), ...get(1), 0x6a]),
  // 3 lcg64(n): x = x * A + C, n times, in i64
  func([[1, I64]], countedLoop([...get(1), ...i64c(A), 0x7e, ...i64c(C), 0x7c, ...set(1)])),
  // 4 lcg32(n): x = x * 1664525 + 1013904223, n times, in i32
  func([[1, I32]], countedLoop([...get(1), ...i32c(1664525), 0x6c, ...i32c(1013904223), 0x6a, ...set(1)])),
];
const names = ["depth", "countTail", "add", "lcg64", "lcg32"];
const bytes = new Uint8Array([
  0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
  ...section(1, vec(types)),
  ...section(3, vec([[0], [1], [1], [2], [0]])),
  ...section(7, vec(names.map((n, i) => [...str(n), 0x00, i]))),
  ...section(10, vec(bodies)),
]);
const wasm = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;

// ---------- helpers ----------
let sink = 0;
function bench(name, ops, fn) {
  for (let i = 0; i < 5; i++) sink += Number(fn()) & 1;
  const t = [];
  for (let i = 0; i < 9; i++) { const s = performance.now(); sink += Number(fn()) & 1; t.push(performance.now() - s); }
  t.sort((a, b) => a - b);
  console.log(`${name.padEnd(52)} ${((t[4] * 1e6) / ops).toFixed(2).padStart(8)} ns/op`);
}
// Largest n for which f(n) returns without a stack overflow.
function maxDepth(f) {
  const ok = (n) => { try { f(n); return true; } catch { return false; } };
  let lo = 1000, hi = 2000;
  while (ok(hi)) { lo = hi; hi *= 2; if (hi > 2 ** 28) return Infinity; }
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (ok(mid)) lo = mid; else hi = mid; }
  return lo;
}
const eq = (a, b, what) => { if (a !== b) throw new Error(`mismatch in ${what}: ${a} vs ${b}`); };

// ---------- JavaScript equivalents ----------
function depthJs(n) { return n === 0 ? 0 : 1 + depthJs(n - 1); }
function addJs(a, b) { return (a + b) | 0; }
function lcg32Js(n) { let x = 0; while (n !== 0) { x = (Math.imul(x, 1664525) + 1013904223) | 0; n = n - 1; } return x; }
function lcg64BigInt(n) { let x = 0n; while (n !== 0) { x = BigInt.asIntN(64, x * A + C); n = n - 1; } return x; }
// Doubles lose the low bits: shown only to make the cost of exactness visible.
function lcgDouble(n) { let x = 0; while (n !== 0) { x = (x * 1664525 + 1013904223) % 4294967296; n = n - 1; } return x; }

console.log(`# ${runtime}`);
eq(wasm.depth(500), depthJs(500), "depth");
eq(wasm.countTail(500, 0), 500, "countTail");
eq(wasm.lcg32(1000), lcg32Js(1000), "lcg32");
eq(wasm.lcg64(1000), lcg64BigInt(1000), "lcg64");

console.log("\n## Recursion depth before overflow (non-tail recursion, one i32 argument)");
console.log(`JavaScript, cold                : ${maxDepth(depthJs)}`);
console.log(`Wasm, cold                      : ${maxDepth(wasm.depth)}`);
for (let i = 0; i < 2000; i++) { depthJs(500); wasm.depth(500); } // let both tier up
console.log(`JavaScript, after warm-up       : ${maxDepth(depthJs)}`);
console.log(`Wasm, after warm-up             : ${maxDepth(wasm.depth)}`);
let tail;
try { tail = wasm.countTail(100_000_000, 0); } catch (e) { tail = `failed: ${e.message}`; }
console.log(`Wasm tail call, 100,000,000 deep: ${tail}`);

console.log("\n## Timings");
const CALLS = 10_000_000;
bench("non-tail recursion, depth 5000, JavaScript", 5000 * 2000, () => { let a = 0; for (let i = 0; i < 2000; i++) a += depthJs(5000); return a; });
bench("non-tail recursion, depth 5000, Wasm", 5000 * 2000, () => { let a = 0; for (let i = 0; i < 2000; i++) a += wasm.depth(5000); return a; });
bench("tail recursion via return_call, Wasm", CALLS, () => wasm.countTail(CALLS, 0));
bench("call add(a, b) from JavaScript: JavaScript function", CALLS, () => { let a = 0; for (let i = 0; i < CALLS; i++) a = addJs(a, i); return a; });
bench("call add(a, b) from JavaScript: Wasm function", CALLS, () => { let a = 0; for (let i = 0; i < CALLS; i++) a = wasm.add(a, i); return a; });
bench("32-bit integer loop, JavaScript (Math.imul, | 0)", CALLS, () => lcg32Js(CALLS));
bench("32-bit integer loop, Wasm i32", CALLS, () => wasm.lcg32(CALLS));
bench("64-bit integer loop, JavaScript BigInt.asIntN", 1_000_000, () => lcg64BigInt(1_000_000));
bench("64-bit integer loop, Wasm i64", CALLS, () => wasm.lcg64(CALLS));
bench("double loop with modulo (inexact), JavaScript", CALLS, () => lcgDouble(CALLS));

if (!Number.isFinite(sink)) throw new Error("sink");
