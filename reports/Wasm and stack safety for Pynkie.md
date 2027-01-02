# Layered designs solve Pynkie's stack, number and size problems

Each of the four problems has a solution that keeps every target in play, and in each case the best design is a stack of cheap layers, not one mechanism. Proper tail calls on V8 and SpiderMonkey come from three compiler patterns (loops for self calls, merged loops for known groups, a depth-counted trampoline for everything else) that cost between nothing and twice a direct call where measured, and from `return_call` on WebAssembly, which ran 100 million tail calls deep at 0.28 ns each on Node. Deep non-tail recursion is **not** fixed by compiling to Wasm: Wasm frames share the JavaScript stack, overflow as the same `RangeError`, and the limit moved between 15,530 and 124,307 frames for one function on one machine depending on JIT tier; the fix on both targets is tail recursion modulo context (faster than naive code), then a depth counter that switches to a heap-stack twin of the function, with a large Node Worker stack as an optional third layer. On numbers, the maintainer's instinct is confirmed by measurement: a 64-bit integer loop ran **17 times faster in Wasm than with `BigInt` on Node and 48 times faster on Bun**, while 32-bit integers ran at parity, so Wasm islands are justified for 64-bit and SIMD kernels and for nothing else numeric. Wasm output size is decided by what the compiler ships, not by the format: host-provided strings, whole-program dead-code elimination and Binaryen separate the 182-byte and tens-of-kilobyte outputs from the megabyte ones, and one vendor reports parity with its JavaScript backend within 5% compressed. This changes the earlier report in one structural way: WebAssembly stops being only a later backend and becomes a small, optional part of the JavaScript target itself. The two largest unknowns are both on the JavaScript side and both cheap to settle: the cost of a bounce check at every non-tail call site, and the cost of the direct-style-to-heap-stack switch on general recursion.

One correction to the brief: [Compile target and JavaScript interop](https://github.com/dfadler/pynkie/issues/8) is closed and recorded as ADR 0005 (JavaScript first, pluggable output targets, typed foreign declarations). The findings below therefore bear on that decision's consequences and on a possible amendment, not on an open choice.

## Update: the depth-counter-plus-heap-twin design, measured (2026-12-29)

The experiment this report names for deep non-tail recursion has been run: [nontail-bench.mjs](../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/benchmarks/nontail-bench.mjs), with output in `nontail-node.txt` and `nontail-bun.txt` beside it. Where this section and the text below disagree, this section is right. In the ledger below, "a bounce check at every non-tail call site is affordable" is now measured for the depth check, and "stays under 2x" is refuted for a closure-based twin but roughly holds for a flat-stack twin (see "Faster twins" at the end of this section).

Each function exists twice: a direct version with a depth check, and a continuation-passing twin run by a driver loop on a heap stack. Past a depth of 2,000 the direct version runs its callee's twin to completion. Median of 7 runs, nanoseconds per node, call or element, on one Apple M3 Pro.

| Workload | Variant | Node 24.21 | Bun 1.3.9 |
|---|---|---|---|
| Tree sum, balanced, 1M nodes, depth 20 | plain recursion | 6.3 | 3.3 |
| | depth as parameter | 5.9 | 3.7 |
| | global depth counter | 6.7 | 5.3 |
| | heap twin only | 39.3 | 14.6 |
| Tree map, balanced, 1M nodes (allocates) | plain recursion | 13.7 | 19.4 |
| | depth as parameter | 21.0 | 18.1 |
| | global depth counter | 13.5 | 18.2 |
| | heap twin only | 55.7 | 75.7 |
| `fib(30)`, 2.7M calls | plain recursion | 2.1 | 1.3 |
| | depth as parameter | 2.4 | 1.4 |
| | global depth counter | 2.4 | 2.7 |
| | heap twin only | 19.8 | 11.2 |
| `foldr`, 1,000 elements | plain recursion | 8.7 | 5.7 |
| | depth as parameter | 9.0 | 6.6 |
| | global depth counter | 9.4 | 16.1 |
| | heap twin only | 20.8 | 12.3 |
| | restart on overflow | 9.0 | 5.3 |
| | reference: reverse then fold left | 5.4 | 5.6 |
| `foldr`, 1,000,000 elements | plain recursion | overflows | overflows |
| | depth as parameter, then twin | 49.9 | 13.6 |
| | restart on overflow | 61.2 | 19.6 |
| | reference: reverse then fold left | 12.5 | 7.7 |
| Tree sum, right-leaning chain, depth 1M | plain recursion | overflows | overflows |
| | depth as parameter, then twin | 109.7 | 24.2 |
| | restart on overflow | 102.2 | 24.8 |
| | reference: hand-written loop | 3.2 | 2.1 |

What this settles:

- **The depth check is cheap when recursion stays shallow.** Passed as a parameter it costs between nothing and 16% across both engines, with one outlier: tree map on Node at 53%, an allocation-heavy case that the global-counter variant did not reproduce, so it is probably noise and needs a repeat. A global counter is as cheap on V8 but up to 2.8 times slower on JavaScriptCore, so the parameter is the better encoding.
- **The design works.** Recursion a million deep completes on both engines where plain recursion overflows.
- **Deep recursion is not under 2x with this twin.** A twin built from continuation closures runs 2 to 9 times slower than direct recursion. Spilled workloads therefore cost 2.4 to 7 times (Bun) and 6 to 17 times (Node) the shallow per-element cost.
- **So the rewriting layer matters most.** Reverse-then-fold was 4 times faster than the spilled `foldr` on Node and about 2 times on Bun. Rewriting list-shaped recursion into loops should catch the common deep cases, leaving the twin as a safety net for the rest.
- **Restart on overflow is a real option for pure code.** Run plain recursion and, on `RangeError`, rerun the computation in heap mode. It costs nothing when shallow and 2% to 44% more than the twin when deep. It is sound only because pure code can be re-run, and it relies on the overflow being catchable; the notes record one JavaScriptCore case where the process aborted instead.

### Faster twins (second run, same day)

The table above used a twin built from continuation closures. Two cheaper encodings were then added to the same script and everything was rerun. A **frame-record** twin allocates one record per call with a state field and a `resume` method. A **flat-stack** twin allocates nothing per call: it pushes locals and a return tag onto one array and runs every function from one switch-driven loop. Nanoseconds per node, call or element; plain recursion repeated from this run for comparison.

| Workload | Variant | Node 24.21 | Bun 1.3.9 |
|---|---|---|---|
| Tree sum, balanced, 1M nodes | plain recursion | 5.6 | 3.4 |
| | closure twin | 39.9 | 13.9 |
| | frame-record twin | 23.4 | 9.5 |
| | flat-stack twin | 15.8 | 9.4 |
| Tree map, balanced, 1M nodes | plain recursion | 20.8 | 13.4 |
| | depth as parameter | 13.8 | 13.9 |
| | closure twin | 67.6 | 56.2 |
| | frame-record twin | 38.2 | 20.4 |
| | flat-stack twin | 24.9 | 16.7 |
| `fib(30)` | plain recursion | 2.1 | 1.3 |
| | closure twin | 19.9 | 9.2 |
| | frame-record twin | 12.7 | 6.4 |
| | flat-stack twin | 8.5 | 3.6 |
| `foldr`, 1,000 elements | plain recursion | 9.2 | 6.2 |
| | closure twin | 20.9 | 11.1 |
| | frame-record twin | 15.8 | 8.8 |
| | flat-stack twin | 7.6 | 5.6 |
| `foldr`, 1,000,000 elements | depth parameter, then closure twin | 47.4 | 16.9 |
| | depth parameter, then frame-record twin | 23.3 | 9.0 |
| | depth parameter, then flat-stack twin | 9.2 | 7.4 |
| | restart on overflow, flat-stack twin | 9.8 | 8.7 |
| | reference: reverse then fold left | 12.4 | 5.3 |
| Tree sum, chain 1M deep | depth parameter, then closure twin | 99.1 | 56.6 |
| | depth parameter, then frame-record twin | 22.9 | 16.3 |
| | depth parameter, then flat-stack twin | 10.8 | 7.6 |
| | restart on overflow, flat-stack twin | 11.5 | 9.1 |

What this changes:

- **The flat-stack twin runs at 0.8 to 4 times the cost of direct recursion**, against 2 to 9 times for closures. It beat plain recursion on `foldr` on both engines and, on Node, beat the reverse-then-fold rewrite on the million-element list.
- **Deep recursion now costs about 1 to 2.2 times the shallow per-element cost** (9.2 against 9.2 on Node for `foldr`; 10.8 against 5.6 for the tree chain). "Stays under 2x" holds for the list case and is borderline for the tree case.
- **Frame records sit in between**, at 1.4 to 6 times direct recursion. They need no whole-program numbering, so they suit per-module development builds; the flat stack suits whole-program release builds. ADR 0005 already has both build modes.
- **The tree-map outlier in the first run was noise.** This run has plain recursion at 20.8 and the depth-parameter version at 13.8 on Node, the reverse of before. Allocation-heavy cases on Node vary by about 50% between runs here, so read those rows loosely.

Limits of the flat-stack result: the unknown function in `foldr` is called directly, which is only safe when it is a leaf; a real compiler has to dispatch unknown calls through the driver. The driver here has four functions in its switch, where a real program has thousands, and that dispatch cost is unmeasured. Stale references above the stack pointer are not cleared.

Not measured: a flat-stack driver at realistic program size; unknown-function dispatch inside it; Firefox and Safari; realistic function bodies.

## The claims this design rests on

Status means: *verified* is a primary source read in full by the researchers, or a local run whose output file this report re-read (two were re-run while writing); *unverified* is memory, inference, a search-result snippet or an unreproduced third-party number; *contradicted* is a claim the evidence disagrees with.

| Claim | Source | Status |
|---|---|---|
| Wasm `return_call` gives constant-stack tail calls on V8 and JavaScriptCore | Local run, [wasm-node.txt](../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/benchmarks/wasm-node.txt), [wasm-bun.txt](../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/benchmarks/wasm-bun.txt); re-run for this report | verified, one machine; Firefox and Safari not measured |
| Bouncing every 50 frames costs at most 2x a direct call for mutual recursion | Local run from the earlier research, [node.txt](../research_notes/Current%20JavaScript%20for%20Pynkie%20design/benchmarks/node.txt) | verified for mutual recursion only |
| A bounce check at every non-tail call site is affordable | Researchers' inference | unverified; first experiment below |
| Wasm frames share the JS stack and the depth limit depends on JIT tier | Local runs, [stack-experiments](../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/benchmarks/stack-experiments/); [V8 stack-switching doc](https://chromium.googlesource.com/v8/v8.git/+/roll/docs/wasm/stack-switching.md) | verified on Node, Bun, Deno |
| Tail recursion modulo context is faster than naive recursion | [Leijen and Lorenzen, POPL 2023](https://www.microsoft.com/en-us/research/uploads/prod/2023/07/trmc-popl23.pdf), native code; local JS run | verified natively; one local JS micro-benchmark |
| A depth guard costs about 2% | Researchers' reading of [map.mjs](../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/benchmarks/stack-experiments/map.mjs) | contradicted as a reading: that variant ran 99.5% of its elements in the fallback path; a re-check put the guard alone within noise of direct recursion |
| Direct style until a depth limit, then a heap-stack twin, stays under 2x | Researchers' inference | unverified; second experiment below |
| Node Workers accept a stack of at least 1,024 MB | [Node worker_threads docs](https://nodejs.org/api/worker_threads.html); local run | verified on Node only |
| Wasm i64 is 17x (Node) and 48x (Bun) faster than `BigInt.asIntN(64, …)` in a loop | Local run, re-run for this report | verified, one loop shape |
| i32 arithmetic is equally fast in JS and Wasm | Same local run | verified |
| A checked or promoting 53-bit `Int` on JS is cheap | [Koka runtime source](https://github.com/koka-lang/koka/blob/HEAD/lib/std/core/inline/types.js) shows the design; no benchmark | unverified |
| The list of JS-versus-Wasm arithmetic edge cases is complete | Researcher's memory of the two specs | unverified |
| Wasm GC output can reach size parity with JS output | [Flutter blog](https://flutter.dev/blog/try-flutter-web-with-webassembly-week), vendor claim, whole apps | unverified |
| Binaryen is worth a 2x to 3x raw reduction | One undated Kotlin Slack snippet | unverified |

## Three compiler patterns reproduce JavaScriptCore's tail calls for zero to two times a direct call

Only JavaScriptCore reuses the frame on a tail call, and JavaScript source cannot ask an engine to do that, so a literal ponyfill does not exist; what the compiler can do is make the frame never grow by construction. The earlier measurements already price the first two patterns on an Apple M3 Pro: mutual recursion merged into one loop ran at 0.4 ns per call against 0.6 ns for direct calls on Node 24.21, and a trampoline that bounces only every 50 frames ran at 1.1 ns on Node and 0.5 ns on Bun 1.3.9, which is at most twice a direct call on V8 and nothing measurable on JavaScriptCore ([node.txt](../research_notes/Current%20JavaScript%20for%20Pynkie%20design/benchmarks/node.txt), [bun.txt](../research_notes/Current%20JavaScript%20for%20Pynkie%20design/benchmarks/bun.txt)). js_of_ocaml ships exactly this bounded trampoline with a default depth of 50, but only inside known mutually recursive groups; a tail call "to a function passed as an argument" is left unoptimised and can overflow ([js_of_ocaml tail call manual](https://ocsigen.org/js_of_ocaml/latest/js_of_ocaml/tailcall.html)).

That gap matters more for Pynkie than for OCaml, and this is the report's inference from ADR 0003: type-class methods reach generic code as dictionary fields, so a tail call through a dictionary is precisely the unknown-callee case. **The best available design on JavaScript is therefore three layers: self tail calls become loops; tail calls within a known binding group are merged into one loop; every remaining tail call goes through a depth-counted bounce**, where the callee returns a bounce record once a counter passes a limit and the nearest non-tail caller runs `while (r is a bounce) r = r.f(...)`. The researchers infer that whole-program compilation lets Pynkie make that check universal where js_of_ocaml could not. Two costs follow. The first is unmeasured: every non-tail call to a function that might bounce needs the check, and the existing benchmark covers only mutual recursion. The second is at the boundary: a Pynkie function handed to JavaScript must be wrapped in an entry that runs the bounce loop and resets the counter, and each re-entry from JavaScript consumes native stack that no trampoline can reclaim (researchers' inference; js_of_ocaml's `wrap_callback` plays this role). ADR 0005 already requires exports to be ordinary functions, so the wrapper is where that promise is kept. Stack traces lose the elided frames, as they do with native tail calls in Safari and Bun.

Three heavier designs also give every tail call constant stack, and each buys something extra. Selective continuation-passing style with a direct-style twin per function is js_of_ocaml's own answer (`--effects=cps` or `double-translation`), described as full tail-call optimisation "at a performance cost" ([js_of_ocaml effects manual](https://ocsigen.org/js_of_ocaml/latest/js_of_ocaml/effects.html)); its figures of a slowdown usually below 30% and about 20% more code were seen only as search snippets ([js_of_ocaml performance manual](https://ocsigen.org/js_of_ocaml/dev/manual/performances)). A virtual-machine design with a heap stack and a driver loop, as in Gambit-JS and GHC's JavaScript backend, makes every call a bounce and solves deep non-tail recursion at the same time ([Thivierge and Feeley 2012](https://www.schemeworkshop.org/2012/papers/thivierge-feeley-paper-sfp12.pdf); [GHC.StgToJS.Stack](https://hackage.haskell.org/package/ghc-9.8.2/docs/GHC-StgToJS-Stack.html)), at the price of output that no longer looks like JavaScript functions. Stopify instruments every function to capture continuations and reports an **eightfold average increase in code size** ([Baxter et al., PLDI 2018](https://ar5iv.labs.arxiv.org/html/1802.02974)). The Gambit and Stopify numbers are from 2012 and 2018 engines. One of their findings still guides the design: Spock halved its running time by checking the stack intermittently instead of on every entry, which is why a counter beats a bounce on every call.

On WebAssembly the problem disappears. `return_call`, `return_call_indirect` and `return_call_ref` are in Wasm 3.0 and shipped in Chrome 112, Firefox 121, Safari 18.2 and Node 20 ([webassembly.org feature table](https://webassembly.org/features/)), and they work for unknown callees. Locally, a tail-recursive counter ran 100,000,000 calls deep on Node, Bun and Deno; it cost **0.28 ns per call on Node and 3.34 ns on Bun**, so JavaScriptCore's Wasm tail call is about twelve times slower than V8's and slower than its own non-tail Wasm call at 1.26 ns ([wasm-node.txt](../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/benchmarks/wasm-node.txt), [wasm-bun.txt](../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/benchmarks/wasm-bun.txt)). wasm_of_ocaml confirms the design consequence: it stopped converting mutually recursive functions to continuation-passing style "since Wasm has proper tail calls" ([js_of_ocaml CHANGES.md](https://github.com/ocsigen/js_of_ocaml/blob/master/CHANGES.md)).

## Wasm moves the recursion cliff; modulo-context rewriting and a heap-stack twin remove it

The measured picture rules out "compile to Wasm" as the answer to deep non-tail recursion. For `f(n) = n == 0 ? 0 : 1 + f(n - 1)` the limits were as follows; Deno's depth counts are usable even though its timings are not.

| Runtime | JavaScript frames | Wasm frames, cold | Wasm frames, after warm-up |
|---|---|---|---|
| Node 24.21 (V8 13.6) | 15,539 | 15,530 | 124,307 |
| Bun 1.3.9 (JavaScriptCore) | 47,999 to 63,859 | 63,999 to 638,477 | 638,477 |
| Deno 2.9.7 (V8 15.0, emulated) | 16,104 | 16,096 | 154,601 |

Three facts sit in that table ([wasm-node.txt](../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/benchmarks/wasm-node.txt), [wasm-bun.txt](../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/benchmarks/wasm-bun.txt), [wasm-deno.txt](../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/benchmarks/wasm-deno.txt)). Optimised Wasm frames are about eight to ten times smaller than JavaScript frames, so Wasm buys depth. Baseline-tier Wasm overflows as early as JavaScript, so the same program overflows or not depending on whether a function has tiered up. And the cold numbers are not even stable between runs: the saved Bun file shows the cold and warm limits equal, while a re-run for this report gave 47,999 and 63,999 cold, matching the researchers' separate script (49,151 and 65,535). The separate scripts also showed the stack is shared: entering Wasm from a quarter of the way down the JavaScript stack cut Wasm depth from 124,343 to 69,941 on Node. The overflow surfaces as a catchable `RangeError` in all three runtimes, but catching it is not a safe recovery mechanism, because a WebKit bug report describes JIT-compiled Wasm aborting the process instead of throwing ([WebKit bug 307229](https://bugs.webkit.org/show_bug.cgi?id=307229), seen as a search summary). Guile Hoot reached the same conclusion and keeps three explicit stacks on Wasm despite having tail calls, citing "artificially limited total recursion depth in most WebAssembly implementations" ([wingolog, "cps in hoot"](https://wingolog.org/archives/2024/05/27/cps-in-hoot)). A naive `map` over a million elements overflows on every default stack in the table.

**Layer one is tail recursion modulo context, on by default.** It rewrites a recursive call guarded by a constructor into a loop that fills a hole, and because Pynkie is pure and strict the compiler can apply it without an attribute (researchers' inference). It is the one stack-safety measure with negative cost. In Koka, native code on an AMD 5950X, naive `map` ran 1.01 to 2.07 times slower than the transformed version and ran out of stack at a million elements, while accumulate-and-reverse cost 1.09 to 1.22 times and explicit continuation-passing 1.78 to 2.40 times ([Leijen and Lorenzen, POPL 2023, Fig. 3](https://www.microsoft.com/en-us/research/uploads/prod/2023/07/trmc-popl23.pdf)); OCaml's standard library now uses the same transformation for `List.map` ([ocaml/ocaml stdlib/list.ml](https://github.com/ocaml/ocaml/blob/trunk/stdlib/list.ml)). The only JavaScript number is local: over a 1,000,000-element list on Node, the hole-filling loop took 10.6 ms against 31.4 ms for direct recursion on a 512 MB Worker stack ([map.mjs](../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/benchmarks/stack-experiments/map.mjs)). Treat the ratio with care: a re-run for this report measured direct recursion between 10.7 and 19.8 ms at the median, so the benchmark is dominated by allocation and garbage collection. Koka's generalisation to monoid and defunctionalised contexts extends the rewrite to `foldr`-like shapes with an associative pending operation ([JFP extended version](https://www.cambridge.org/core/product/CCFFA4B8583A4924F002B0C377394303/core-reader)). The same paper shows the limit: on `knapsack`, which has non-linear control, the transformed version was the slower one.

**Layer two is a depth counter that switches to a heap-stack twin.** What layer one cannot cover (two recursive calls in a tree walk, `foldr` with an opaque function, mutual non-tail recursion, recursion through callbacks) needs frames to live on the heap past some depth. The researchers' proposal, which is inference and not a published design, is to compile such functions twice: a direct-style version that counts depth, and a version that keeps its continuation on an explicit heap stack. When the counter trips, the next call runs the heap version and returns its result to the direct-style caller, so native frames stay bounded and only the excess depth pays. This generalises what libraries already do by hand: Elm's `foldr` recurses natively to about 2,000 elements and then reverses and folds left ([elm/core List.elm](https://github.com/elm/core/blob/master/src/List.elm)), and Containers and Base switch after 4,000 or 5,000 elements. js_of_ocaml's double translation is the production precedent for two versions per function. The costs are a second copy of each affected function and, past the limit, heap-stack speed: 16.0 ms against 10.6 ms for the loop in the local `map` test, and 1.8 to 3.9 times in Koka for code that is entirely continuation-passing. The cost before the limit is the counter. Stopify calls it negligible. The notes read 32.0 ms against 31.4 ms as "about 2%", but that variant spent 995,000 of its million elements in the fallback, so the figure does not isolate the guard; a re-check that never trips the limit measured 11.1 ms against 10.7 ms, inside the benchmark's noise, and the tripping variant was bimodal between 6 and 49 ms. **No measurement, published or local, covers this layer on general recursion.** The researchers also found no published design, in the sources they reached, that demonstrates unbounded arbitrary recursion on JavaScript under twice the cost across workloads; the pieces are established, the combination is not. On Wasm the same twin scheme applies, and it is what wasm_of_ocaml does for effects where stack switching is unavailable.

**Layer three is a bigger native stack where the host offers one.** Node's Worker accepts `resourceLimits.stackSizeMb` ([Node worker_threads docs](https://nodejs.org/api/worker_threads.html)), and depth scaled linearly: 61,847 frames at the 4 MB default, 1,044,887 at 64 MB and **16,773,527 at 1,024 MB**, with no crash and no code transformation ([worker.mjs](../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/benchmarks/stack-experiments/worker.mjs)). `node --stack-size` on the main thread is not a substitute: it raised depth to 124,599 frames at 7,800 kB and then died with a segmentation fault at 16,000. A Pynkie command-line runner on Node can therefore run programs in a large-stack Worker so that layer two almost never trips. This is a deployment option, not a guarantee, and ADR 0005's rule that the runtime core uses no platform-specific API keeps it out of the core: no equivalent knob was found for browsers, Bun or Deno, and a Bun Worker had the same depth as its main thread. Whether an unused 1 GB stack commits memory was not measured.

**A fourth layer is coming on Wasm but cannot be planned on.** Stack switching would let a compiler continue a deep recursion on a fresh stack. It is at Phase 3, behind a flag from Chrome 148, landing in pieces in Firefox, and absent from Safari as far as the researchers could find ([WebAssembly proposals](https://github.com/WebAssembly/proposals); [wasm_of_ocaml overview](https://github.com/ocsigen/js_of_ocaml/blob/master/manual/wasm_overview.mld)). Chaining continuations for depth is the researchers' inference; nobody has published it or measured it. V8's existing `--wasm-growable-stacks` does not raise total depth, since it grows secondary stacks only up to `--stack-size` ([V8 stack-switching doc](https://chromium.googlesource.com/v8/v8.git/+/roll/docs/wasm/stack-switching.md)). JavaScript Promise Integration is shipped more widely but resumes through a promise, so it supports only an asynchronous version of the scheme, and wasm_of_ocaml reports it is slow as core control flow ([OCaml backstage, April 2026](https://ocaml.org/backstage/2026-04-16-wasm-of-ocaml-what-changed-since-6-1)).

Every design that moves frames off the native stack has an interop cost of the same kind: JavaScript frames in the middle of the stack cannot be captured or bounced through. js_of_ocaml documents it for effects, which cannot be performed across a JavaScript frame ([js_of_ocaml effects manual](https://ocsigen.org/js_of_ocaml/latest/js_of_ocaml/effects.html)). Layers one and three have no such cost. For layer two the consequence is that a recursion passing through a foreign higher-order function, such as `Array.prototype.map` given a Pynkie callback, restarts its depth budget on the far side and is bounded by native stack there (the report's inference). How debuggers display trampolined or twin-compiled code, and how source-map scopes interact with it, was not researched.

## Wasm's i64 beats BigInt by 17 to 48 times, which makes numeric islands worth building

Wasm's number system is stronger than JavaScript's in three places only: unboxed 64-bit integers with the full operation set, 128-bit SIMD vectors, and unboxed typed fields in garbage-collected structs. For 32-bit integers and both float widths JavaScript already expresses the same semantics (researchers' inference from the Wasm 3.0 feature set, [WebAssembly finished proposals](https://github.com/WebAssembly/proposals/blob/main/finished-proposals.md)). The local benchmark agrees on both halves ([wasm-bench.mjs](../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/benchmarks/wasm-bench.mjs)).

| Operation, ns per iteration | Node 24.21 | Bun 1.3.9 |
|---|---|---|
| 32-bit generator loop, JS with `Math.imul` and `\| 0` | 0.81 | 0.83 |
| 32-bit generator loop, Wasm i32 | 0.82 | 0.84 |
| 64-bit generator loop, JS `BigInt.asIntN(64, …)` | 14.31 | 40.09 |
| 64-bit generator loop, Wasm i64 | 0.82 | 0.83 |
| Call `add(a, b)` from JS, JS callee | 0.34 | 0.28 |
| Call `add(a, b)` from JS, Wasm callee | 2.15 | 0.98 |
| Non-tail recursion per frame, JS | 7.87 | 4.17 |
| Non-tail recursion per frame, Wasm | 1.16 | 1.26 |

The 64-bit gap is the finding. It conflicts with a third-party report that a Go-to-JavaScript compiler reached 2.2 to 6.0 ns per 64-bit operation in Chrome once every helper had the exact shape `BigInt.asIntN(64, a op b)`, with Bun gaining far less ([s4wave/goscript PR #480](https://github.com/s4wave/goscript/pull/480), unreviewed). The local loop wraps a multiply and an add in one `asIntN`, which may be why V8's lowering did not fire (this report's inference), and Deno's newer V8 ran it in 6.20 ns even under emulation. Both readings point the same way: `BigInt` is fast only on V8, only in one expression shape, and only in optimised code. Scala.js measured it 60 times slower than a two-word emulation in 2018 and has since improved its own two-word `Long` in three consecutive releases without adopting `BigInt` ([tc39/proposal-bigint#117](https://github.com/tc39/proposal-bigint/issues/117); [Scala.js 1.22.0](https://www.scala-js.org/news/2026/06/20/announcing-scalajs-1.22.0/)); Kotlin went the other way and maps `Long` to `BigInt` experimentally ([Kotlin JS interop docs](https://kotlinlang.org/docs/js-to-kotlin-interop.html)).

The speed case beyond integers is real but smaller. Wasm recursion ran 3.3 to 6.8 times faster per frame than JavaScript in the table above. Scala.js reports a geometric mean of 30% lower run time on compute-bound code and warns that interop-heavy code can be "(significantly) slower" ([Scala.js WebAssembly backend](https://www.scala-js.org/doc/project/webassembly.html)); the js_of_ocaml manual says wasm_of_ocaml is "more than twice as fast" on average ([performances.mld](https://github.com/ocsigen/js_of_ocaml/blob/master/manual/performances.mld)), while Jane Street's reported range is 2 to 8 times. The boundary sets the limit: a call into Wasm cost 1 to 2 ns locally, and V8 listed inlining across the language boundary as future work in June 2025 ([v8.dev, speculative optimisations for WebAssembly](https://v8.dev/blog/wasm-speculative-optimizations)). Crossing once per element erases a 32-bit gain and keeps most of a 64-bit one; crossing once per batch keeps all of it.

### A number system that reads the same on both sides

Languages whose backends disagree about numbers (Dart on the web, Gleam, OCaml) are the ones that made `Int` free on JavaScript; languages whose backends agree (Scala.js, Kotlin, Idris 2's sized types, Roc) define width and overflow in the language and make the JavaScript backend pay ([Dart number representation](https://dart.dev/resources/language/number-representation); [Scala.js semantics](https://www.scala-js.org/doc/semantics.html)). Scala.js is the existence proof that one set of numeric types can mean the same thing on both backends, and ADR 0005's rule that nothing in the language may assume JavaScript demands the same of Pynkie. The table below is the researchers' synthesis, not a sourced design.

| Type | On JavaScript | On Wasm | Cost and risk |
|---|---|---|---|
| Int32, UInt32 | number with `\| 0`, `>>> 0`, `Math.imul` | i32 | Measured parity; cheapest everywhere |
| Float64, Float32 | number; `Math.fround` | f64, f32 | NaN bit patterns visible only through bit casts |
| Default `Int`, checked 53-bit | number plus a range check; overflow is a crash | i64 or f64 plus the same check | Always a plain JS number; check cost unmeasured |
| Default `Int`, promoting | number up to 2^53 − 1, then a `BigInt` wrapper (Koka's scheme) | no native bignum; call JavaScript or ship one | Never wrong; value is number-or-object, so engines cannot keep it in an integer register |
| Int64, UInt64 | two-word pair (predictable) or `BigInt` (V8 only) | i64 | The 17x to 48x gap above |
| SIMD vectors | scalar fallback | v128 | Fallback is slow, not wrong |
| Unbounded Integer, Decimal | `BigInt`; library on `BigInt` | library | JavaScript is the better host; TC39 Decimal is Stage 1 |

Koka ships the promoting design, with a fast path of one add and two comparisons ([Koka runtime source](https://github.com/koka-lang/koka/blob/HEAD/lib/std/core/inline/types.js)); no benchmark of it was found. Overflow-checked 64-bit arithmetic gets its best Wasm form from the wide-arithmetic proposal, which is at Phase 4 but still behind flags in Chrome, Firefox, Safari and Node ([wide-arithmetic overview](https://github.com/WebAssembly/wide-arithmetic/blob/main/proposals/wide-arithmetic/Overview.md)). Division by zero, shift counts at or above the width, conversion of NaN and out-of-range floats, and the most negative integer divided by −1 behave differently in JavaScript operators and Wasm instructions by default; the language must define each. That list comes from the researcher's memory of the two specifications and was not re-read.

### What an island looks like and what it costs

Proven precedent is an ES module whose body is Wasm behind the same interface (Scala.js, Kotlin/Wasm, dart2wasm); the researchers found no compiler that partitions one program between JavaScript and Wasm by profitability, and say a handful of searches is weak evidence of absence. Purity makes Pynkie an unusually good candidate for it, because an island's only contact with the outside is its arguments and result, so the compiler can decide eligibility from types (researchers' inference). **The best design is an island whose boundary carries only scalars**: 64-bit and SIMD kernels, hashing, random-number generation, bit manipulation and byte parsing, with records and variants staying in JavaScript because Wasm GC objects are opaque to JavaScript until the Custom Descriptors proposal ships. A 64-bit value crosses as a `BigInt`, which allocates, or as two i32 halves, which do not.

Such an island needs no garbage collection and no string support, so it runs on essentially every Wasm engine, and it is tiny: the five-function module in the local benchmark is **236 bytes, 316 characters as base64** (measured for this report). That allows synchronous instantiation from inlined bytes, which keeps the module graph synchronous and therefore loadable through `require`, a property the earlier report established as valuable; Wasm loaded through ES-module integration or top-level `await` makes the importing module asynchronous ([Vite features](https://vite.dev/guide/features); [Node ESM docs](https://nodejs.org/api/esm.html)). Synchronous compilation is blocked where a content-security policy omits `wasm-unsafe-eval` ([MDN, script-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src)), on Cloudflare Workers for bytes compiled at run time (community evidence only), and under iOS Lockdown Mode (status on current iOS unverified). The answer is not to drop islands but to compile every island twice, with a JavaScript twin chosen at load time, which is sound exactly because the numeric semantics are identical. The costs are a second code path to test, the two-word 64-bit implementation that the twin needs anyway, and a rule that only code with concrete sized types is eligible, which ties island placement to the specialisation work in [Runtime cost of type classes in compiled JavaScript](https://github.com/dfadler/pynkie/issues/16).

## Wasm size follows what the compiler ships, and three techniques carry most of the saving

Published like-for-like sizes are scarce and mostly vendor or community figures, and almost no source gives raw, gzip and brotli for one artefact. The pattern that holds is that small-program size is set by runtime and standard library. Languages that ship their own collector or runtime in linear memory start at megabytes (Go at about 2 MB, from a 2020 article seen as a snippet), while Wasm GC languages that lean on the host start in bytes or kilobytes: MoonBit's string-concatenation example is **182 bytes, 117 after `wasm-opt -Oz`**, against 12,534 bytes for size-tuned Rust (vendor figures, [MoonBit JS string builtins post](https://www.moonbitlang.com/blog/js-string-builtins)), and V8's team measured 2.3 KB for a Wasm GC benchmark against 6.1 to 9.6 KB for C and Rust because no allocator is shipped ([v8.dev, WasmGC porting](https://v8.dev/blog/wasm-gc-porting), 2023). MoonBit's examples are chosen so the module contains almost nothing; the technique generalises, the ratio does not (researchers' inference).

Against its own JavaScript backend, Scala.js is about twice as large before running Binaryen at all ([Scala.js WebAssembly backend](https://www.scala-js.org/doc/project/webassembly.html)); wasm_of_ocaml is about 20% larger than js_of_ocaml, 35% after bzip2 ([performances.mld](https://github.com/ocsigen/js_of_ocaml/blob/master/manual/performances.mld)); Kotlin community figures range from near parity to 3.5 times (Slack snippets the researchers could not open); and Flutter claims its Wasm bundle is "no more than 5% larger compressed over the wire" ([Flutter blog, August 2026](https://flutter.dev/blog/try-flutter-web-with-webassembly-week)), a vendor claim for whole apps that share a rendering engine. No vendor claims to beat its JavaScript backend. The bar on the JavaScript side is Elm's TodoMVC at 9,148 bytes gzipped ([Elm guide](https://guide.elm-lang.org/optimization/asset_size)).

The techniques rank by evidence as follows, and the top three are where the order-of-magnitude differences come from.

| Technique | Evidence of saving | What it costs |
|---|---|---|
| Import strings, regular expressions and maths from the host | MoonBit's 182 bytes; Google Sheets gained about 100x regex speed by using the browser's ([web.dev case study](https://web.dev/case-studies/google-sheets-wasmgc)) | Ties that output to a JavaScript host; a standalone target needs its own library |
| Whole-program dead-code elimination, with a library built to be eliminated | MoonBit's stated reason; no isolated number | Whole-program linking, which ADR 0005 already requires for release builds |
| Binaryen `wasm-opt` in closed-world mode, several rounds | Kotlin hello world 1.5 MB to 460 KB (old Slack snippet); used by Kotlin, Dart, OCaml and J2Wasm ([GC Optimization Guidebook](https://github.com/WebAssembly/binaryen/wiki/GC-Optimization-Guidebook)) | A build dependency and build time; boundary types must be opaque |
| Strip or minify names | About a third of a Flutter binary; 20% of dart2wasm hello world (both snippets) | Stack traces need a separate symbol map |
| Size-biased inlining | 10% on dart2wasm's flute benchmark ([Dart SDK commit](https://dart.googlesource.com/sdk/+/af1b5b804405226f0d5beaa1e71678b1ae5ead6c)) | Mixed speed results |
| Type-section and cast passes | No numbers published | One pass is safe only if traps never happen |
| Splitting and lazy loading with `wasm-split` | No numbers; Scala.js cannot split yet | Loader complexity |

Binaryen is the one dependency that matters. It is Apache-2.0, released on 2026-12-03, usable as a command-line tool, a C library or the `binaryen` npm package, and deterministic ([Binaryen on GitHub](https://github.com/WebAssembly/binaryen)); wasm_of_ocaml already requires version 119 or later from its users. Because closed-world optimisation needs opaque types at the module boundary, the interop design sets how far Binaryen can shrink the output (researchers' inference). Stack safety has a size cost on both targets: a heap-stack or continuation-passing twin is expected to add on the order of 20%, from js_of_ocaml's snippet-only figure, and far more if every function is made resumable, as Stopify's eightfold figure shows.

Compression is the maintainer's suggested lever and the evidence supports using it, with one gap. Brotli already serves 78.1% of Wasm responses, gzip 17.9% and zstd 3.9% ([Web Almanac 2025](https://almanac.httparchive.org/en/2025/webassembly)); zstd content encoding is in Chrome 123, Firefox 126 and Safari 26.3 ([caniuse](https://caniuse.com/zstd)). **No controlled comparison of gzip, brotli and zstd on a Wasm module against the same program's minified JavaScript was found**, so whether Wasm compresses better or worse is unsettled; from unrelated programs the researchers infer both land near 25% to 38% of raw under gzip, which would carry a twofold raw gap onto the wire. The larger prize is repeat visits. Compression Dictionary Transport sends only the difference from a previous build: Cloudflare's lab test took a 272 KB JavaScript bundle from 92.2 KB gzipped to 2.6 KB ([Cloudflare blog](https://blog.cloudflare.com/shared-dictionaries)). It is in Chrome and Edge 130 and later and not in Firefox or Safari, and no measurement on Wasm exists. Its implication for the compiler is that stable, deterministic ordering of functions and types matters more than absolute size (researchers' inference). No toolchain was found using a custom compact encoding, outlining or a shared cacheable runtime in production, and a shared runtime pulls against dead-code elimination. On startup, V8 compiles Wasm lazily per function and caches optimised code only for modules loaded through the streaming API ([V8 Wasm compilation pipeline](https://v8.dev/docs/wasm-compilation-pipeline)), so a full-program loader should use `instantiateStreaming`; Google Sheets reported starting twice as slow before ending twice as fast.

## What this changes in the earlier report and in ADR 0005

Five conclusions of the earlier JavaScript research move. It treated WebAssembly as a later backend only; the measured 64-bit gap justifies scalar Wasm islands inside the JavaScript target now, each with a JavaScript twin, while a whole-program Wasm GC backend remains the later target. It said no surveyed compiler makes deep non-tail recursion safe automatically; Gambit-JS, GHC's JavaScript backend, Hoot and Stopify do, each by owning the stack, and that is the menu layer two draws from. It implied Wasm's guaranteed tail calls make Wasm the stack-safe target; tail calls are confirmed, but deep non-tail recursion needs the same compiler work on Wasm as on JavaScript. It left `Int` as a choice between 32-bit wrapping and an unchecked double and found no benchmark for `BigInt`; there is now a local benchmark against it for 64-bit work, and two more candidates for the default, checked 53-bit and promoting. Its stack-depth figures (about 10,400 frames on Node) and this report's (15,539) come from different functions and are both indicative only.

For ADR 0005, three consequences are not yet written down. Its promise that the compiler removes tail calls "including mutual recursion" stops short of unknown callees, which ADR 0003's dictionaries make common; the depth-counted bounce closes that if the first experiment below is acceptable. It makes no promise about non-tail depth; layers one and two would let it. And because it requires development and release builds to behave identically, the bounce and twin protocols must be a calling convention that works per module, with whole-program compilation only removing checks, never adding safety (the report's inference).

## What is measured, what is inferred, and the four experiments that settle the rest

Everything local was measured on one Apple M3 Pro with Node 24.21 and Bun 1.3.9; Deno 2.9.7 is an x86_64 build under emulation, so only its depth counts are used. Firefox and Safari were not measured anywhere, and Bun stands in for JavaScriptCore. All timings are micro-benchmarks with tiny bodies.

| Topic | Conflict or gap carried from the notes |
|---|---|
| Scala.js Wasm backend status | One note reads the docs as "still experimental", the other as stable since 1.22.0 (June 2026) |
| JSPI standardisation phase | Phase 5 in the proposals README; "Phase 4, finished but not merged" in Mozilla's June 2026 intent |
| JSPI in Node | Node 25 per wasm_of_ocaml and Scala.js docs; Node 26 per the Wasm feature table; the earlier verification found 25.0.0 with a backport to 24.20.0 |
| Wasm ES-module integration | Feature table lists only Deno 2.1; Node's own docs say unflagged since 22.19 and 24.5 |
| wasm_of_ocaml speed and size | "More than twice as fast" in the manual against Jane Street's 2x to 8x; one note found no size figure, the other found 20% larger |
| `BigInt` as int64 on V8 | 14.3 ns locally on V8 13.6 against 2.2 to 6.0 ns in a third-party Chrome report; no V8 write-up with numbers exists |
| Local depth figures | Two scripts give slightly different limits (15,539 and 15,543 on Node); Bun's cold limit varies between runs |
| Roc's default integer | I64, I128 or Dec depending on the source; unresolved |
| Pre-2024 sources | Gambit-JS (2012), Stopify (2018), Scala.js `BigInt` test (2018), Firefox boundary-call timings (2018), V8 WasmGC porting (2023), TRMC paper (2023), Chrome synchronous-compile limit (2023) |
| Snippet-only figures | js_of_ocaml CPS cost, all Kotlin sizes, Hoot sizes, Flutter name-stripping, dart2wasm minify, WebKit stack bugs, iOS Lockdown Mode, Cloudflare runtime-compile ban |
| Not researched | Browser Worker stack sizes; ClojureScript, Fable, Scala.js, Lean, MoonBit, Dart, Roc and GHC-Wasm recursion handling (memory only); JavaScriptCore's `BigInt` optimisation and boundary-call cost; devtools display of trampolined code; any per-section breakdown of a Wasm GC module; Bun's Wasm import behaviour |

Four experiments, one per problem, would convert the remaining inference into evidence. For tail calls: compile by hand a higher-order program (a fold driven by a closure, and a type-class method called through a dictionary) with the bounce check at every non-tail call site, and time it against the unchecked version on Node and Bun, then in Firefox and Safari. For deep recursion: hand-write the direct and heap-stack twins of a binary-tree fold and of `foldr` with a closure, add the counter, and time them below and above the limit, with garbage collection controlled so the result is not bimodal. For numbers: time checked 53-bit and promoting `Int` against `| 0` arithmetic and raw doubles, and a two-word Int64 against `BigInt` and against a Wasm island called once per element and once per batch. For size: emit one TodoMVC-sized program as JavaScript and as Wasm GC with host strings, run Binaryen's closed-world pipeline, and record raw, gzip, brotli and zstd for both, plus `wasm-opt --metrics` for where the bytes go.

## Conclusion

The four problems turn out to share one shape. In each, the tempting single mechanism (compile to Wasm for the stack, `BigInt` for wide integers, one representation everywhere, a smaller feature set for size) is either wrong or expensive, and the cheap answer is a fast path that covers almost all executions plus a slower twin that takes over at a boundary the compiler can see: a depth counter, a type, a load-time capability check. Twins appear four times in this report, for stack depth, for bounced tail calls, for Wasm islands and for the JavaScript fallback, and they are all sound for the same reason: Pynkie is pure and its semantics are defined by the language, so two compiled versions of a function cannot be told apart. That makes "same result on every path" the property worth testing hardest, and it turns ADR 0005's rule that development and release builds must agree from a build-system rule into the foundation of the whole design.

It also reorders the work. The middle stage of the compiler needs three things earlier than a JavaScript-only plan would suggest: a calling convention that can carry a bounce, a numeric primitive layer with defined edge cases, and deterministic output ordering. None of them requires deciding how much Wasm to emit, and all of them keep every option in this report open.

## Outcomes

Routed from the backlog by one agent per report group; see `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| Loops, merged groups, depth-counted bounce for unknown callees | decided | ADR 0013 |
| Depth counter switching to a flat-stack heap twin | decided | ADR 0013 |
| Tail recursion modulo context for constructor-guarded recursive calls | fog | #2 |
| Run programs in a large-stack Node Worker so twins rarely trip | fog | #2 |
| Scalar Wasm islands for 64-bit and SIMD kernels, each with a JavaScript twin | fog | #2 |
| Define Int, sized types, overflow, division, shifts, conversions identically across targets | decided | ADR 0012 |
| Represent Int64 as two words rather than BigInt internally on JavaScript | fog | #2 |
| Host strings, dead-code elimination, Binaryen, stripped names, code splitting for Wasm output | fog | #2 |
| Stable function order for dictionary compression; instantiateStreaming loader | fog | #2 |
| Middle stage needs bounce-capable convention, numeric primitives, deterministic output early | decided | ADR 0013 |
| Test that every compiled path gives the same result | decided | ADR 0005 |
| Benchmark twins at realistic program size, unknown dispatch, Firefox and Safari | fog | #2 |
