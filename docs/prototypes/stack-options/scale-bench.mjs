// Two measurements the stack-safety report left open (issue 37). Extends
// research_notes/Wasm and stack safety for Pynkie/benchmarks/nontail-bench.mjs: same
// harness shape (warm-up, 7 timed runs, median), same heap-twin encodings, generated
// code instead of hand-written so the program size can vary.
//
// Run: node scale-bench.mjs | bun scale-bench.mjs      (about 30 s; every loop is bounded)
//      node scale-bench.mjs cross-driver              (one group only)
// Output: tab-separated  group <TAB> variant <TAB> ns per call (or fails:<Error>)
//
// Part 1, "dispatch": fib(30) spread over N generated functions, of which H are ever
// called (f_i calls f_(i+1) and f_(i+2), indices mod H). 2,692,537 calls, depth 30.
//   plain            - direct recursion, the baseline
//   switch-one       - the report's flat-stack twin: ONE driver whose switch holds all N
//   switch-64        - flat stack, one driver per 64 functions, an outer loop between them
//   fn-table         - flat stack, each entry point and return point is its own small
//                      function, driver is `pc = pc()` (the Gambit / GHC-JS shape)
//   frames           - one frame record per call, one class per function (the report's
//                      per-module encoding)
// Part 2, "unknown": foldr f z xs where f is not known to foldr. K distinct functions are
// passed to the same foldr, one per call, so its call site sees K targets.
//   plain            - direct recursion
//   param            - direct recursion with a depth parameter, f called with it
//   flat-leafcall    - flat twin that calls f as a native JS call (the report's version;
//                      unsound unless f is known shallow)
//   flat-routed      - flat twin that enters f through the driver: op = f.op
//   frames-routed    - frame-record twin that enters f.twin through the driver
//   param>flat-routed- direct until depth 2000, then the routed flat twin
// "callback" rows use a function that itself recurses: f t acc = acc + sum t over a
// 15-node tree, so routing is required for soundness, not just measured.

const runtime = globalThis.Bun
  ? `bun ${Bun.version} ${process.arch}`
  : `node ${process.version} (v8 ${process.versions.v8}) ${process.arch}`;
const LIMIT = 2000, WARM = 5, RUNS = 7;
let sink = 0;
const out = (group, variant, value) => console.log(`${group}\t${variant}\t${value}`);

function bench(group, variant, ops, fn, expected) {
  let got;
  try { got = fn(); } catch (e) { out(group, variant, `fails:${e.constructor.name}`); return; }
  if (got !== expected) throw new Error(`${group} ${variant}: got ${got}, expected ${expected}`);
  for (let i = 0; i < WARM; i++) sink += fn() ? 1 : 0;
  const t = [];
  for (let i = 0; i < RUNS; i++) { const s = performance.now(); sink += fn() ? 1 : 0; t.push(performance.now() - s); }
  t.sort((a, b) => a - b);
  out(group, variant, ((t[RUNS >> 1] * 1e6) / ops).toFixed(2));
}

// V8 only, and only under --allow-natives-syntax: which compiler tier a function reached.
let optStatus = null;
try { optStatus = new Function("f", "return %GetOptimizationStatus(f)"); } catch { /* flag absent */ }

// ---------------------------------------------------------------- part 1
function genDispatch(N, H, stride = 1) {
  const c1 = (i) => (i < H ? (i + stride) % H : i), c2 = (i) => (i < H ? (i + 2 * stride) % H : i);
  const ids = (p) => Array.from({ length: N }, (_, i) => p + i).join(",");

  let s = "";
  for (let i = 0; i < N; i++) s += `function f${i}(n){return n<2?n:f${c1(i)}(n-1)+f${c2(i)}(n-2);}\n`;
  const plain = new Function(`${s}return f0;`)();

  // switch-one: entry codes 0..N-1, return tags N+2i and N+2i+1 (as in nontail-bench.mjs)
  let en = "", re = "";
  for (let i = 0; i < N; i++) {
    const k1 = N + 2 * i, k2 = k1 + 1;
    en += `case ${i}: if(a<2){r=a;break enter;} ST[sp++]=a; ST[sp++]=${k1}; a=a-1; op=${c1(i)}; continue;\n`;
    re += `case ${k1}: {const n=ST[sp-1]; ST[sp-1]=r; ST[sp++]=${k2}; a=n-2; op=${c2(i)}; break ret;}\n`;
    re += `case ${k2}: {const x=ST[--sp]; r=x+r; continue;}\n`;
  }
  const one = new Function(`const ST=[]; let sp=0;
    return function run(op,a){ const base=sp; let r;
      for(;;){ enter: for(;;){ switch(op){\n${en}} }
               ret: for(;;){ if(sp===base) return r; switch(ST[--sp]){\n${re}} } } };`)();

  // switch-64: codes 4i (entry), 4i+1, 4i+2 (return points); driver index = code >> 8
  const nsh = Math.ceil(N / 64);
  s = "";
  for (let k = 0; k < nsh; k++) {
    let body = "";
    for (let i = k * 64; i < Math.min(N, k * 64 + 64); i++) {
      body += `case ${4 * i}: if(a<2){r=a;pc=ST[--p];break;} ST[p++]=a; ST[p++]=${4 * i + 1}; a=a-1; pc=${4 * c1(i)}; break;\n`;
      body += `case ${4 * i + 1}: {const n=ST[p-1]; ST[p-1]=r; ST[p++]=${4 * i + 2}; a=n-2; pc=${4 * c2(i)}; break;}\n`;
      body += `case ${4 * i + 2}: r=ST[--p]+r; pc=ST[--p]; break;\n`;
    }
    s += `function sh${k}(){ let pc=PC,a=A,r=R,p=sp; for(;;){ switch(pc){\n${body}default: PC=pc;A=a;R=r;sp=p;return; } } }\n`;
  }
  const shards = new Function(`const ST=[]; let sp=0,PC=0,A=0,R=0;\n${s}
    const SH=[${Array.from({ length: nsh }, (_, k) => "sh" + k).join(",")}];
    return function run(op,a){ ST[sp++]=-1; PC=4*op; A=a; while(PC!==-1) SH[PC>>8](); return R; };`)();

  // fn-table: return points are function references pushed on the flat stack
  s = "";
  for (let i = 0; i < N; i++) {
    s += `function e${i}(){ if(A<2){R=A; return ST[--sp];} ST[sp++]=A; ST[sp++]=k${i}; A=A-1; return e${c1(i)}; }\n`;
    s += `function k${i}(){ const n=ST[sp-1]; ST[sp-1]=R; ST[sp++]=j${i}; A=n-2; return e${c2(i)}; }\n`;
    s += `function j${i}(){ R=ST[--sp]+R; return ST[--sp]; }\n`;
  }
  const table = new Function(`const ST=[]; let sp=0,A=0,R=0; function HALT(){return HALT;}\n${s}
    const E=[${ids("e")}];
    return function run(op,a){ ST[sp++]=HALT; A=a; let pc=E[op]; while(pc!==HALT) pc=pc(); return R; };`)();

  // frames: as SumFrame / FibFrame in nontail-bench.mjs, one class per function
  s = "";
  for (let i = 0; i < N; i++) {
    s += `class Fr${i}{ constructor(n){this.n=n;this.s=0;this.a=0;}
      resume(v){ if(this.s===0){this.s=1;this.a=v;F=t${c2(i)};A=this.n-2;return CALL;} S.pop(); return this.a+v; } }
      function t${i}(n){ if(n<2) return n; S.push(new Fr${i}(n)); F=t${c1(i)}; A=n-1; return CALL; }\n`;
  }
  const frames = new Function(`const CALL={}; let F=null,A=0; const S=[];\n${s}
    const T=[${ids("t")}];
    return function run(op,a){ const base=S.length; let r=T[op](a);
      for(;;){ while(r===CALL) r=F(A); if(S.length===base) return r; r=S[S.length-1].resume(r); } };`)();

  return { plain, one, shards, table, frames };
}

const FIBN = 2_692_537, FV = 832040;
// stride 67 makes every call and every return cross from one 64-function driver to another
const only = process.argv[2]; // optional: run only the groups whose name contains this text
for (const [N, H, stride] of [[4, 4, 1], [100, 4, 1], [1000, 4, 1], [5000, 4, 1], [100, 100, 1], [1000, 1000, 1], [5000, 5000, 1], [5000, 5000, 67]]) {
  const group = `dispatch N=${N} hot=${H}${stride > 1 ? " cross-driver" : ""}`;
  if (only && !group.includes(only)) continue;
  const g = genDispatch(N, H, stride);
  bench(group, "plain", FIBN, () => g.plain(30), FV);
  bench(group, "switch-one", FIBN, () => g.one(0, 30), FV);
  bench(group, "switch-64", FIBN, () => g.shards(0, 30), FV);
  bench(group, "fn-table", FIBN, () => g.table(0, 30), FV);
  bench(group, "frames", FIBN, () => g.frames(0, 30), FV);
  if (optStatus) out(group, "v8-status plain/switch-one", `${optStatus(g.plain)}/${optStatus(g.one)}`);
}

// ---------------------------------------------------------------- part 2
function genUnknown(K) {
  let leaves = "", cases = "";
  for (let k = 0; k < K; k++) {
    leaves += `function l${k}(a,b){return a+b+${k};} l${k}.op=${4 + k}; l${k}.twin=l${k};\n`;
    cases += `case ${4 + k}: r=a+b+${k}; break enter;\n`;
  }
  return new Function("LIMIT", `
    const ST=[]; let sp=0;
    function run(op,a,b,c){ const base=sp; let r;
      for(;;){ enter: for(;;){ switch(op){
          case 0: if(c===null){r=b;break enter;} ST[sp++]=a; ST[sp++]=c.head; ST[sp++]=0; c=c.tail; continue;
          case 1: if(c===null){r=b;break enter;} ST[sp++]=a; ST[sp++]=c.head; ST[sp++]=1; c=c.tail; continue;
          case 2: if(a===null){r=0;break enter;} ST[sp++]=a; ST[sp++]=2; a=a.l; continue;
          case 3: ST[sp++]=b; ST[sp++]=4; op=2; continue;
          ${cases} } }
        ret: for(;;){ if(sp===base) return r; switch(ST[--sp]){
          case 0: {const x=ST[--sp]; const f=ST[--sp]; r=f(x,r); continue;}
          case 1: {const x=ST[--sp]; const f=ST[--sp]; op=f.op; a=x; b=r; break ret;}
          case 2: {const t=ST[sp-1]; ST[sp-1]=r; ST[sp++]=t; ST[sp++]=3; a=t.r; op=2; break ret;}
          case 3: {const t=ST[--sp]; const l=ST[--sp]; r=l+t.v+r; continue;}
          case 4: {r=ST[--sp]+r; continue;} } } } }
    ${leaves}
    function foldrPlain(f,z,xs){ return xs===null ? z : f(xs.head, foldrPlain(f,z,xs.tail)); }
    function foldrParam(f,z,xs,d){ if(xs===null) return z; if(d>LIMIT) return run(1,f,z,xs);
      return f(xs.head, foldrParam(f,z,xs.tail,d+1), d+1); }
    function sumPlain(t){ return t===null ? 0 : sumPlain(t.l)+t.v+sumPlain(t.r); }
    function sumParam(t,d){ if(t===null) return 0; if(d>LIMIT) return run(2,t);
      return sumParam(t.l,d+1)+t.v+sumParam(t.r,d+1); }
    function cbPlain(t,acc){ return acc+sumPlain(t); }
    function cbParam(t,acc,d){ return acc+sumParam(t,d+1); } cbParam.op=3;
    function cbTwin(t,acc){ return 0; } cbTwin.op=3;
    // frame-record twin
    const CALL={}; let F=null,A=null,B=null,C=null; const S=[];
    function runFrames(f,a,b,c){ const base=S.length; let r=f(a,b,c);
      for(;;){ while(r===CALL){ const g=F; r=g(A,B,C); } if(S.length===base) return r; r=S[S.length-1].resume(r); } }
    class FoldrFrame{ constructor(f,x){this.f=f;this.x=x;} resume(v){ S.pop(); F=this.f.twin; A=this.x; B=v; return CALL; } }
    function foldrFrames(f,z,xs){ if(xs===null) return z; S.push(new FoldrFrame(f,xs.head)); F=foldrFrames; A=f; B=z; C=xs.tail; return CALL; }
    class SumFrame{ constructor(t){this.t=t;this.s=0;this.l=0;}
      resume(v){ if(this.s===0){this.s=1;this.l=v;F=sumFrames;A=this.t.r;return CALL;} S.pop(); return this.l+this.t.v+v; } }
    function sumFrames(t){ if(t===null) return 0; S.push(new SumFrame(t)); F=sumFrames; A=t.l; return CALL; }
    class AddFrame{ constructor(a){this.a=a;} resume(v){ S.pop(); return this.a+v; } }
    function cbFrames(t,acc){ S.push(new AddFrame(acc)); F=sumFrames; A=t; return CALL; }
    cbTwin.twin=cbFrames;
    return { L:[${Array.from({ length: K }, (_, k) => "l" + k).join(",")}], run, runFrames, foldrPlain, foldrParam, foldrFrames, cbPlain, cbParam, cbTwin };`)(LIMIT);
}

function list(n, head) { let xs = null; for (let i = n; i > 0; i--) xs = { head: head === undefined ? i & 7 : head, tail: xs }; return xs; }
function balanced(d) { return d === 0 ? null : { l: balanced(d - 1), v: d, r: balanced(d - 1) }; }
function foldrRef(f, z, xs) {
  let rev = null; for (let c = xs; c !== null; c = c.tail) rev = { head: c.head, tail: rev };
  let acc = z; for (let c = rev; c !== null; c = c.tail) acc = f(c.head, acc); return acc;
}
const short = list(1_000), long = list(1_000_000);
const tree15 = balanced(4), TS = 4 * 1 + 3 * 2 + 2 * 4 + 1 * 8; // 26
const shortTrees = list(1_000, tree15), longTrees = list(100_000, tree15);

for (const K of only ? [] : [1, 4, 100]) {
  const u = genUnknown(K), pick = (i) => u.L[i % K];
  const times = (f) => () => { let a = 0; for (let i = 0; i < 1000; i++) a += f(pick(i)); return a; };
  let group = `unknown leaf, 1,000 elements x 1,000, K=${K}`;
  const FS = times((f) => foldrRef(f, 0, short))();
  bench(group, "plain", 1e6, times((f) => u.foldrPlain(f, 0, short)), FS);
  bench(group, "param", 1e6, times((f) => u.foldrParam(f, 0, short, 0)), FS);
  bench(group, "flat-leafcall", 1e6, times((f) => u.run(0, f, 0, short)), FS);
  bench(group, "flat-routed", 1e6, times((f) => u.run(1, f, 0, short)), FS);
  bench(group, "frames-routed", 1e6, times((f) => u.runFrames(u.foldrFrames, f, 0, short)), FS);

  group = `unknown leaf, 1,000,000 deep, K=${K}`;
  const f0 = u.L[0], FL = foldrRef(f0, 0, long);
  bench(group, "plain", 1e6, () => u.foldrPlain(f0, 0, long), FL);
  bench(group, "param>flat-routed", 1e6, () => u.foldrParam(f0, 0, long, 0), FL);
  bench(group, "flat-leafcall", 1e6, () => u.run(0, f0, 0, long), FL);
  bench(group, "flat-routed", 1e6, () => u.run(1, f0, 0, long), FL);
  bench(group, "frames-routed", 1e6, () => u.runFrames(u.foldrFrames, f0, 0, long), FL);

  group = `unknown callback (15-node tree sum), 1,000 elements x 100, K=${K}`;
  const rep = (f) => () => { let a = 0; for (let i = 0; i < 100; i++) a += f(); return a; };
  bench(group, "plain", 1e5, rep(() => u.foldrPlain(u.cbPlain, 0, shortTrees)), TS * 1e5);
  bench(group, "param", 1e5, rep(() => u.foldrParam(u.cbParam, 0, shortTrees, 0)), TS * 1e5);
  bench(group, "flat-routed", 1e5, rep(() => u.run(1, u.cbTwin, 0, shortTrees)), TS * 1e5);
  bench(group, "frames-routed", 1e5, rep(() => u.runFrames(u.foldrFrames, u.cbTwin, 0, shortTrees)), TS * 1e5);

  group = `unknown callback (15-node tree sum), 100,000 deep, K=${K}`;
  bench(group, "plain", 1e5, () => u.foldrPlain(u.cbPlain, 0, longTrees), TS * 1e5);
  bench(group, "param>flat-routed", 1e5, () => u.foldrParam(u.cbParam, 0, longTrees, 0), TS * 1e5);
  bench(group, "flat-routed", 1e5, () => u.run(1, u.cbTwin, 0, longTrees), TS * 1e5);
  bench(group, "frames-routed", 1e5, () => u.runFrames(u.foldrFrames, u.cbTwin, 0, longTrees), TS * 1e5);
}

if (!Number.isFinite(sink)) throw new Error("sink");
console.log(`# ${runtime}, depth limit ${LIMIT}, median of ${RUNS} after ${WARM} warm-ups`);
