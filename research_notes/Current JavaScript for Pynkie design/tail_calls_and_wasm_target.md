# Tail calls and recursion strategies: JavaScript versus WebAssembly as a target for a strict functional language (state as of December 2026)

Research date: 2026-12-29. Sources dated before 2025 are marked "(possibly stale)". Where a claim came only from a search-result summary and the page itself was not opened, it is marked "(search summary, page not opened)". Two findings are local measurements run during this research, not web sources; they are marked "(measured locally)".

## 1. Which JS engines implement ES2015 proper tail calls (PTC), and what is the status of the TC39 syntactic tail call proposal?

### Takeaway
Only JavaScriptCore (Safari, Bun) implements PTC; V8 (Chrome, Node, Deno) and SpiderMonkey (Firefox) do not, and nothing found shows either moving. The TC39 "explicit syntactic opt-in" proposal is listed as abandoned/inactive, so a compiler emitting JS cannot rely on engine tail calls in 2026.

### Cited Findings
- js_of_ocaml 6.4.1 docs (current, 2026): "JavaScriptCore (Safari, Bun) implements TCO, but V8 (Chrome, Node.js) and SpiderMonkey (Firefox) do not." — [js_of_ocaml tail call docs](https://ocaml.org/p/js_of_ocaml/6.4.1/doc/tailcall.html)
- (measured locally, 2026-12-29) A strict-mode script doing 1,000,000 self tail calls and 1,000,000 mutually recursive tail calls (`even`/`odd`): Node v24.21.0 throws `RangeError` on both; Deno 2.9.7 throws `RangeError` on both; Bun 1.3.9 completes both. This confirms the engine split on current runtimes. Script: `"use strict"; function loop(n,acc){ if(n===0) return acc; return loop(n-1,acc+1); }` plus the `even`/`odd` pair, run with `node`, `bun`, `deno run`.
- WebKit shipped PTC first: post dated 2016-05-23 says "PTC is only available in strict mode and only for calls made from tail position"; excluded for generators; first in Safari Technology Preview 4. Debugging aid "ShadowChicken" keeps a shadow stack limited to 128 tail-deleted frames. One example ran 2.5x faster with PTC. (possibly stale, but behaviour confirmed by the local Bun run above) — [WebKit blog](https://webkit.org/blog/6240/ecmascript-6-proper-tail-calls-in-webkit/)
- V8: post dated 2016-04-29 says "Proper tail calls have been implemented but not yet shipped" because "a change to the feature is currently under discussion at TC39"; it was turned off over developer-experience (debugging, error stack) concerns. The flags `--harmony-tailcalls` and `--harmony-explicit-tailcalls` "have been removed." (possibly stale; no newer V8 statement found) — [v8.dev](https://v8.dev/blog/modern-javascript)
- SpiderMonkey: bug 723959 "ES6: Tail-call optimization in IonMonkey" is still NEW, unassigned, P3; last updated about a year before this research; no comment says it will be implemented. Its dependency bug 565374 "Front end analysis for Proper Tail Calls" is RESOLVED WONTFIX. — [Bugzilla 723959](https://bugzilla.mozilla.org/show_bug.cgi?id=723959)
- TC39 proposal "Updates to Tail Calls to include an explicit syntactic opt-in" (champions Brian Terlson, Eric Faust) is in the inactive list with rationale "Abandoned: the proposal became inactive and is no longer being pursued". No other tail-call entry is listed. — [tc39/proposals inactive-proposals.md](https://github.com/tc39/proposals/blob/main/inactive-proposals.md)
- The proposal repo records why implicit PTC stalled: Mozilla said PTC across realm boundaries would be impossible with its membrane security model; Chakra said it might not implement it without regressing existing code; V8 saw it as roughly performance-neutral; JSC reported wins. Elided frames change `Error.stack` and affect telemetry. Leading syntax was `return continue f(x)`. — [tc39/proposal-ptc-syntax](https://github.com/tc39/proposal-ptc-syntax)

### Inferences
- PTC is in the ECMAScript spec but is in practice a JavaScriptCore-only feature. A JS-targeting compiler must do its own tail call elimination for Node, Deno, Chrome and Firefox.
- Code that is stack-safe only because of PTC would pass tests on Bun/Safari and overflow on Node/Chrome, a portability trap if Pynkie's test runner and production runtime differ.
- With the syntactic proposal abandoned and implicit PTC blocked by two engines for ten years, there is no visible path to engine tail calls in JS. WebAssembly is the only web target with guaranteed tail calls (section 4).

### Gaps
- No 2025-2026 TC39 meeting notes on tail calls were found; I did not search the notes archive exhaustively. "No movement" rests on the inactive listing and the untouched engine bugs, not on a positive statement.
- No current V8 statement (only the 2016 post); the present behaviour is established by the local Node/Deno run.

## 2. How do existing functional-to-JS compilers handle self-recursion, mutual recursion and deep non-tail recursion?

### Takeaway
The near-universal baseline is "self tail calls become a loop; everything else uses the JS stack and can overflow". Mutual recursion is handled only by a few (js_of_ocaml trampoline, purs-backend-optimizer, library trampolines), and general tail calls only by whole-program CPS, which the projects themselves describe as having a performance and size cost.

### Cited Findings
- js_of_ocaml (most explicit documented scheme): self-recursive tail calls are "compiled into loops"; mutually recursive tail calls "use a trampoline", which does not bounce on every call (`tc_depth` parameter, default 50; "Higher values improve performance but increase stack usage"); "Other tail calls" are "Not optimized (may overflow)", including tail calls through a local function or to a function argument. Full TCO needs `--effects=cps` or `--effects=double-translation`, which "has a performance cost". — [js_of_ocaml tail call docs](https://ocaml.org/p/js_of_ocaml/6.4.1/doc/tailcall.html)
- js_of_ocaml: with effects (CPS) enabled, "The code is about 20% larger" (search summary, page not opened). — [js_of_ocaml performance docs](https://ocaml.org/p/js_of_ocaml/6.4.1/doc/performances.html)
- wasm_of_ocaml README on the CPS option for effects: slower, larger and less readable, but runs on any supported engine (search summary, page not opened). — [wasm_of_ocaml README](https://ocaml.org/p/js_of_ocaml/6.4.1/doc/README_wasm_of_ocaml.html)
- Elm: the compiler does tail-call elimination only when a branch is a direct self-recursive call (search summary). — [Functional Programming in Elm](https://functional-programming-in-elm.netlify.com/recursion/tail-call-elimination)
- Elm user pain: "RangeError: Maximum call stack size exceeded when decoding a long list", traced to a helper that conses after its recursive call, so it is not tail-recursive (possibly stale, 2019). — [Elm Discourse](https://discourse.elm-lang.org/t/rangeerror-maximum-call-stack-size-exceeded-when-decoding-a-long-list/4605)
- Elm: a later thread on the same class of error. (possibly stale, 2022) — [Elm Discourse: Avoiding RangeError](https://discourse.elm-lang.org/t/avoiding-rangeerror-maximum-call-stack-size-exceeded/8023)
- Elm core: `List.foldr` falls back to `List.foldl` when the input list is too big, per a University of Chicago course note (search summary; possibly stale). — [UChicago course notes](https://klasses.cs.uchicago.edu/archive/2021/winter/22300-1/lectures/TailRecursion/index.html)
- PureScript: the compiler performs tail-call elimination for self-recursive functions (to a while loop); monadic recursion does not benefit, hence the `MonadRec` class with `tailRecM :: (a -> m (Step a b)) -> a -> m b` (search summary). — [purescript-tailrec on Pursuit](https://pursuit.purescript.org/packages/purescript-tailrec/6.1.0)
- PureScript: "tailRecM isn't always heap-safe" and only some monads support it (search summary). — [Jordan's PureScript Reference, Explicit TCO](https://jordanmartinez.github.io/purescript-jordans-reference-site/content/31-Design-Patterns/23-Stack-Safety/01-Explicit-TCO.html)
- purs-backend-optimizer (purs-backend-es): "TCO fires in more cases." and "TCO supports mutually recursive binding groups." Reported versus `purs`: "25-35% improvement in runtime", "20-25% improvement in minified bundle size", "15-20% improvement in minified+gzip bundle size". — [purescript-backend-optimizer README](https://github.com/aristanetworks/purescript-backend-optimizer)
- Gleam: the language tour says Gleam "supports tail call optimisation" and warns that non-tail recursion creates a frame per call and can "crash the program if some limit is hit"; the page does not distinguish targets. — [Gleam tour: tail calls](https://tour.gleam.run/flow-control/tail-calls/)
- Gleam on JS: an issue (#3167, opened May 2024) reports that a plain self-recursive function gets the `loop$` rewrite on the JavaScript target, but a recursive call made through a pipe with a function capture does not (search summary of a mirror; possibly stale, current status unconfirmed). — [Gleam issue 3167 mirror](https://www.goodfirstissue.org/gleam-lang/gleam/issues/3167)
- ClojureScript/Clojure: "recur is the only non-stack-consuming looping construct in Clojure"; "recur in other than a tail position is an error"; there is no tail-call optimization and self-calls for loops of unknown bounds are discouraged. — [Clojure special forms](https://clojure.org/reference/special_forms)
- Kotlin (all backends, JS included by the language definition): with `tailrec` "the compiler optimizes out the recursion, leaving behind a fast and efficient loop based version"; allowed "only when it calls itself as its final operation", not inside `try`/`catch`/`finally`, not on `open` functions. Self-recursion only; opt-in. — [Kotlin functions docs](https://kotlinlang.org/docs/functions.html)
- Scala (applies to Scala.js): the compiler only optimises direct self-recursion; mutual recursion needs the standard library trampoline `scala.util.control.TailCalls` (`tailcall(...)`/`done(x)`) (search summary). — [Scala TailCalls API](https://scala-lang.org/api/3.2.2/scala/util/control/TailCalls$.html)
- GHC JavaScript backend: uses trampolining with its own explicit stack because JavaScript lacks tail-call optimization and would run out of stack quickly (search summary). — [IOG engineering: stacks in the JS backend](https://engineering.iog.io/2023-04-21-stacks-in-the-js-backend) (possibly stale, 2023)
- OCaml (native, as a design reference for `map`): stack use of `map f li` is proportional to list length; the "tail modulo constructor" transformation fixes it, and an accumulator-plus-reverse version is measurably slower than the naive one (search summary). — [OCaml manual: tail_mod_cons](https://ocaml.org/manual/tail_mod_cons.html)
- Koka: "improved TRMC optimizations" (2021-09-29) and "Updated the javascript backend using ES6 modules and BigInt" (2021-09-20) appear in the release history; effect handlers follow "Generalized Evidence Passing for Effect Handlers" (ICFP'21). (possibly stale) — [Koka book](https://koka-lang.github.io/koka/doc/book.html)

### Inferences
- Three tiers exist in practice: (1) self-tail-call to loop only (Elm, PureScript `purs`, Gleam, Kotlin `tailrec`, Scala `@tailrec`, Clojure `recur`); (2) plus mutual recursion via a compiler trampoline or binding-group TCO (js_of_ocaml, purs-backend-optimizer); (3) full TCO via CPS or an explicit stack with trampolining (js_of_ocaml `--effects=cps`, GHC JS backend). Cost rises with each tier; js_of_ocaml quotes about 20% code size for CPS.
- No surveyed compiler makes deep non-tail recursion (`map` over a long list) stack-safe automatically on JS. They rely on hand-written stack-safe library functions (Elm's `foldr` fallback), library trampolines (`tailRecM`, `TailCalls`) or tail-recursion-modulo-cons (OCaml, Koka).
- Because Pynkie has no loops at all, tier 1 is the minimum, and its standard library must be written stack-safe by construction. Tail recursion modulo cons is the documented technique that keeps naive `map` both stack-safe and fast.
- Pynkie's `Effect` runtime is itself a trampoline: effectful recursion can be made stack-safe in the interpreter loop (the `tailRecM` problem solved once in the runtime) at the cost of heap allocation per step, which PureScript's experience suggests is "not always heap-safe".
- js_of_ocaml's bounded-depth trampoline (`tc_depth` 50) is a concrete way to cut trampoline overhead: bounce only every N calls.

### Gaps
- ReScript: no source found on how it compiles self or mutual recursion.
- Fable (F#): no source found on its tail-call handling in JS output.
- Koka: no statement found on how the JS backend specifically handles tail calls or handler stacks; the book page was only partly read (first 100,000 of about 834,000 characters).
- Scala.js: no Scala.js-specific page was opened; the finding is the general Scala rule.
- Elm `List.map` implementation and its current stack behaviour on long lists was not confirmed from the core source.
- Gleam: whether mutual recursion is optimised on the JS target was not confirmed from an official page.
- No quantitative trampoline overhead figure (per-call slowdown) was found for any of these compilers.

## 3. Default and configurable stack depth limits in V8/Node, JavaScriptCore and SpiderMonkey

### Takeaway
Limits are byte-based, not frame-based, so depth depends on frame size, JIT tier and platform: roughly 10,000 trivial frames on Node 24 with the default 984 KB V8 stack, and about five times that on JavaScriptCore (Bun). Realistic frames halve those numbers; only V8 exposes a user-facing knob.

### Cited Findings
- (measured locally, 2026-12-29, macOS, arm64 host) Maximum recursion depth before `RangeError`: Node v24.21.0: 10,387 trivial frames, 5,665 frames for a 5-argument non-tail function with two locals; Deno 2.9.7 (x86_64 build): 12,889 and 5,858; Bun 1.3.9 (JavaScriptCore): 53,223 and 31,933. Script: count calls of `function f(){n++; f()}` and of a 5-argument variant until the throw.
- (measured locally) `node --v8-options` on Node v24.21.0 reports `--stack-size (default size of stack region v8 is allowed to use (in kBytes))`, `default: --stack-size=984`.
- `--stack-size` sets what V8 believes the stack size is, not the real OS thread stack; raising it beyond the real stack can crash the process instead of throwing. A V8 developer noted there is no guarantee the same stack size gives the same recursion depth across platforms. ARM used 864 KB until a 2023 change. (search summary) — [v8-dev: stack size on ARM systems](https://groups.google.com/g/v8-dev/c/7ZI3vxtabcU/m/c9qvHkOBBAAJ); [nodejs/node issue 6360](https://github.com/nodejs/node/issues/6360)
- SpiderMonkey: "recursion limits are now based on stack usage and not call counts" (since bug 586886). (search summary; possibly stale) — [Bugzilla 794427](https://bugzilla.mozilla.org/show_bug.cgi?id=794427)
- JavaScriptCore on iOS: a report of maximum call depth dropping from 11,000+ to 900+ after an iOS 12.3.1 to 13.2 update with unchanged stack size; Wasm stack depth in Safari also appeared to vary with JIT tier. (search summary; possibly stale, 2019) — [WebKit bug 201028](https://bugs.webkit.org/show_bug.cgi?id=201028)

### Inferences
- A safe planning number for non-tail recursion on V8 is a few thousand frames, not ten thousand. A `map` over a 10,000-element list written naively will overflow on Node with realistic frame sizes.
- The limit differs by 5x between V8 and JavaScriptCore and has changed by 10x across iOS releases, so recursion depth cannot be treated as a portable constant; stack safety has to come from the compilation scheme.
- Worker threads and browser main threads may have different stack sizes; not measured.

### Gaps
- No current primary figure for SpiderMonkey/Firefox or for Safari proper; Firefox was not installed for local measurement and only old bug reports were found.
- No documented user-facing stack size setting was found for Firefox or Safari.
- Local numbers are one machine, one OS, default flags; they are indicative only.

## 4. WebAssembly feature status: tail calls, GC, typed function references, exception handling, JSPI, stack switching

### Takeaway
Tail calls, GC, typed references and exnref exception handling are all in the ratified Wasm 3.0 (released 2025-09-17) and ship in every major browser and in Node/Deno. JSPI is finished (phase 5) and listed as shipped in Chrome 137, Firefox 153 and Safari 27, but is not part of Wasm 3.0; stack switching is still phase 3 and flag-only.

### Cited Findings
- Wasm 3.0 was released 2025-09-17 and includes: 64-bit address space, multiple memories, garbage collection, typed references (with `call_ref`), tail calls, exception handling, relaxed vector instructions, a deterministic profile, custom annotation syntax, and JS string builtins as a JS API extension. JSPI, stack switching and threads are not mentioned. — [webassembly.org Wasm 3.0 announcement](https://webassembly.org/news/2025-09-17-wasm-3.0/)
- Same post: "we have seen various new languages popping up to target Wasm, such as Java, OCaml, Scala, Kotlin, Scheme, or Dart, all of which use the new GC feature" and "Wasm 3.0 is already shipping in most major web browsers, and support in stand-alone engines like Wasmtime is on track to completion as well." — [webassembly.org Wasm 3.0 announcement](https://webassembly.org/news/2025-09-17-wasm-3.0/)
- Feature table (official data file, read 2026-12-29):

| Feature | Chrome | Firefox | Safari | Node.js | Deno | Wasmtime | Wasmer | WasmEdge |
|---|---|---|---|---|---|---|---|---|
| Tail calls | 112 | 121 | 18.2 | 20.0 | 1.32 | 22 | 7.1 | 0.10.0 |
| Garbage collection | 119 | 120 | 18.2 | 22.0 | 1.38 | 47 | not listed | 0.14.0 |
| Typed function references | 119 | 120 | 18 | 22.0 | 1.38 | 47 | not listed | 0.14.0 |
| Exception handling, legacy | 95 | 100 | 15.2 | 17.0 | 1.16 | not listed | not listed | not listed |
| Exception handling, exnref (final) | 137 | 131 | 18.4 | 24.15 | 2.3.2 | 47 | 6.0 | 0.14.0 |
| JS Promise Integration | 137 | 153 | 27 | 26.0 | 2.3.2 | n/a | n/a | n/a |
| Stack switching | flag | not listed | not listed | not listed | not listed | not listed | 7.0 | not listed |
| JS string builtins | 130 | 134 | 26.2 | flag (`--experimental-wasm-imported-strings`) | 2.1 | n/a | n/a | n/a |
| Memory64 | 133 | 134 | 27.3 | 24.0 | 2.2 | 30 | not listed | no |

  — [WebAssembly/website features.json](https://raw.githubusercontent.com/WebAssembly/website/main/features.json)
- Proposal phases in the same file: phase 5 includes tail call, GC, typed function references, exceptions (final), JSPI, JS string builtins, memory64; phase 4 includes threads; phase 3 includes stack switching, custom descriptors, ESM integration; stringref is phase 1; legacy exceptions are inactive. — [WebAssembly/website features.json](https://raw.githubusercontent.com/WebAssembly/website/main/features.json)
- Dates: WebKit shipped Wasm GC and tail calls by default as of 2024-12-09 (Safari 18.2), the last major browser to do so (search summary). — [Hoot repository](https://codeberg.org/spritely/hoot)
- JSPI in Chrome: V8 says it is available in Chrome 137; Edge 137 released 2025-05-29 (search summary). — [v8.dev JSPI](https://v8.dev/blog/jspi); [web-features explorer: wasm-jspi](https://web-platform-dx.github.io/web-features-explorer/features/wasm-jspi)
- JSPI in Firefox: bug "Release WebAssembly JS-Promise-Integration" is RESOLVED FIXED, target milestone 153, closed about six months before this research; the commit is titled "Ship WebAssembly JS-Promise-Integration". The page still shows a "behind-pref" flag, and two linked regressions are unconfirmed. — [Bugzilla 2044809](https://bugzilla.mozilla.org/show_bug.cgi?id=2044809); conflicting older claim that it shipped in Firefox 139 in [v8.dev JSPI](https://v8.dev/blog/jspi), and Scala.js docs list "Firefox 143 (Nightly at the time of writing)" in [Scala.js Wasm docs](https://www.scala-js.org/doc/project/webassembly.html)
- JSPI in Safari: added in Safari Technology Preview 238; WebKit's WWDC26 post lists JSPI among Safari 27 beta features (search summary); the features table lists Safari 27. — [WebKit: News from WWDC26](https://webkit.org/blog/17967/news-from-wwdc26-webkit-in-saf); [features.json](https://raw.githubusercontent.com/WebAssembly/website/main/features.json)
- JSPI is not in Wasm 3.0 (per Scala.js docs, which call it "Stage 4"; the features file now lists phase 5). — [Scala.js Wasm docs](https://www.scala-js.org/doc/project/webassembly.html)
- Stack switching in Chrome requires `chrome://flags/#enable-experimental-webassembly-stack-switching`. — [features.json](https://raw.githubusercontent.com/WebAssembly/website/main/features.json)
- Stack switching in Firefox: meta bug is NEW, unassigned, P3, no milestone, on the backlog; an Ion-only subset landed behind a pref; nine dependencies remain open (including `switch`, a baseline tier, `resume_throw`). — [Bugzilla 2032477](https://bugzilla.mozilla.org/show_bug.cgi?id=2032477)
- Stack switching: wasm_of_ocaml's native effects (PR 2189) target it but it "is behind a flag in Chrome/V8, so CPS stays the default" (as of 2026-04-16). — [OCaml.org: wasm_of_ocaml since 6.1](https://ocaml.org/backstage/2026-04-16-wasm-of-ocaml-what-changed-since-6-1)
- Wasm tail calls "work for both statically and dynamically chosen callees" (search summary of the 3.0 post), i.e. `return_call`, `return_call_indirect`, `return_call_ref`. — [webassembly.org Wasm 3.0 announcement](https://webassembly.org/news/2025-09-17-wasm-3.0/)

### Inferences
- On Wasm, general tail calls (self, mutual, through closures) are a guaranteed, standardized instruction on every engine that matters. This is the single clearest technical advantage of Wasm over JS for a loop-free language.
- A realistic minimum browser baseline for a Wasm GC language is Chrome 119 / Firefox 121 / Safari 18.2 (GC plus tail calls plus legacy exceptions), or Chrome 137 / Firefox 131 / Safari 18.4 if using final exnref exceptions. wasm_of_ocaml uses the former; Dart/Flutter uses the latter plus JS string builtins.
- Deep non-tail recursion is not solved by Wasm: the Wasm stack is still finite. Only tail calls are free.
- JSPI gives an async-capable `Effect` runtime a way to suspend Wasm on a JS promise without CPS, and is now (late 2026) listed in all three browsers and Node 26, but it is recent enough in Firefox and Safari that depending on it narrows the supported browser range to 2026 releases. Stack switching (the general mechanism for effect handlers) is not shippable.

### Gaps
- Release dates for Firefox 153, Safari 27, Node 26 were not confirmed from release notes; Apple's Safari 27 release notes were not opened, and the Firefox bug still shows a "behind-pref" flag, so "JSPI on by default in stable Firefox and Safari" rests on the features table and bug titles.
- WAMR and wazero values were not captured (WAMR absent from the file as read).
- JS string builtins in Chrome: the features file says 130, MoonBit's post says Chrome 131; not resolved.
- The features table was read through a summarising fetch, so individual cells should be re-checked against the live table before being quoted in a decision record.

## 5. Which functional or GC'd languages target Wasm GC in production, and what do they report?

### Takeaway
OCaml, Scala.js, Kotlin, Dart/Flutter, Scheme (Hoot) and MoonBit all ship Wasm GC backends, and the Wasm 3.0 announcement names this group as the reason GC was added. They report faster compute-bound code (about 30% for Scala.js, 2x-8x for Jane Street's OCaml, roughly 2x for Flutter build phases) but slower or more restricted JS interop, with code size results mixed.

### Cited Findings
- Scala.js: Wasm support "is stable since Scala.js 1.22.0"; Wasm 3.0 is the baseline. Compute-dominated code: 30% lower geomean run time than the JS backend. In `fullLink` mode Wasm output is about twice the size of the JS output; the authors hope `wasm-opt` will reduce this. — [Scala.js Wasm docs](https://www.scala-js.org/doc/project/webassembly.html)
- Scala.js limitations on Wasm: `@JSExport`/`@JSExportAll` are silently ignored; JavaScript cannot call exported Scala methods; Scala instances cannot be stringified from JS; only one module (`FewestModules`); `js.dynamicImport` unsupported; `js.async/js.await` requires JSPI. The Custom Descriptors proposal (phase 3) would lift the export limits. Requires Node 25, Chrome 137, Firefox 134, Safari 26 for ES module mode. — [Scala.js Wasm docs](https://www.scala-js.org/doc/project/webassembly.html)
- Scala.js early benchmarks (VirtusLab, older version): little-interop tasks much faster on Wasm (SHA512 up to 5.8x); interop-heavy benchmarks (deltaBlue, sudoku, kmeans, permute) slower (search summary; possibly stale). — [VirtusLab: Scala to WebAssembly](https://virtuslab.com/blog/scala/scala-to-web-assembly/)
- OCaml wasm_of_ocaml: first public release 6.0.1 in February 2025, sharing a repository and release cycle with js_of_ocaml; requires Wasm GC, tail calls and exception handling; Chrome 119+, Firefox 120+, Safari 18.2+, Node 22+; needs Binaryen 119 or later. Jane Street reported 2x to 8x speedups over js_of_ocaml on their workloads. — [OCaml.org: wasm_of_ocaml since 6.1](https://ocaml.org/backstage/2026-04-16-wasm-of-ocaml-what-changed-since-6-1)
- wasm_of_ocaml effects: default implementation uses JSPI (cheap when effects are unused, comparatively slow when effects are core control flow); the CPS option adds closure allocations and indirect calls; native stack switching is an open PR. Output is a `.js` loader plus a `.assets/` directory with `.wasm`. `window.onload` does not work because Wasm loads asynchronously (hence `Dom_html.onload`). Debugging aid mentioned is WAT text output only. — [OCaml.org: wasm_of_ocaml since 6.1](https://ocaml.org/backstage/2026-04-16-wasm-of-ocaml-what-changed-since-6-1)
- wasm_of_ocaml is "highly compatible with Js_of_ocaml and gives overall better performance" (search summary). — [OCaml Discuss: js_of_ocaml/wasm_of_ocaml 6.3 announcement](https://discuss.ocaml.org/t/ann-js-of-ocaml-wasm-of-ocaml-6-3/17834/1)
- Kotlin/Wasm: Kotlin 2.5.0 release notes dated 2026-12-02 say Kotlin/Wasm is Stable (search summary, page not opened; the August 2026 roadmap listed promotion to Stable as planned). — [Kotlin 2.5 what's new](https://kotlinlang.org/docs/_llms/whatsnew25.txt); [Kotlin roadmap](https://kotlinlang.org/docs/roadmap.html)
- Kotlin/Wasm relies on Wasm GC and exception handling and may be incompatible with older browsers; Compose Multiplatform can fall back to Kotlin/JS. Compose benchmarks show Kotlin/Wasm outperforming Kotlin/JS and approaching JVM performance in measured workloads; JetBrains says results depend on workload and runtime (search summary). — [Kotlin/Wasm FAQ](https://kotlinlang.org/docs/wasm-faq.html); [Kotlin/Wasm overview](https://kotlinlang.org/docs/wasm-overview.html)
- Kotlin: JetBrains positions Kotlin/JS as offering "straightforward interop with JS and minimal overhead" (search summary). — [JetBrains: Present and future of Kotlin for web](https://blog.jetbrains.com/kotlin/2025/05/present-and-future-kotlin-for-web/)
- Dart/Flutter: dart2wasm supports only the new interop stack (`dart:js_interop`, `package:web`); legacy `dart:js`/`package:js` must be migrated. Flutter 3.50+ Wasm builds require Wasm GC, JS string builtins (`wasm:js-string`) and phase-4 exception handling (`try_table`, `exnref`); Firefox below 147 falls back to dart2js plus CanvasKit. Flutter docs warn of differences in JS interop types (`is`/`as` casts) (search summary). — [Flutter docs: Wasm support](https://docs.flutter.dev/platform-integration/web/wasm); [dart.dev Wasm](https://dart.dev/web/wasm)
- Dart/Flutter third-party measurement (Flutter 3.47.4): Wasm build 1.65 MB versus 1.98 MB brotli for a bench app; 32.7 versus 24.0 fps on a heavy scene; Dart build phase roughly 2x faster under Wasm GC (search summary; secondary source). — [startdebugging.net, September 2026](https://startdebugging.net/2026/09/canvaskit-vs-skwasm-for-flutter-web-in-2026/)
- Dart: the SDK switched dart2wasm's Binaryen level from -O3 to -Os to make size comparable with dart2js (search summary). — [Dart SDK commit](https://dart.googlesource.com/sdk/+/af1b5b804405226f0d5beaa1e71678b1ae5ead6c)
- Scheme Hoot: Hoot 0.9.0 announced May 2026; output conforms to Wasm 3.0 using tail calls and GC references; tail calls matter because Scheme loops are recursive calls; Hoot ships its own self-contained Wasm toolchain (search summary). — [Hoot repository](https://codeberg.org/spritely/hoot); [Hoot 0.9.0 release](https://spritely.institute/news/hoot-0-9-0-released.html)
- MoonBit (wasm-gc backend, post dated 2024-11-08, possibly stale): without JS string builtins a MoonBit `String` is a Wasm array; with `use-js-builtin-string` it compiles to a JS string. A `print_and_concat` example is 182 bytes (117 after `wasm-opt -Oz`) versus 20,727 bytes for a default Rust `wasm-pack` build. Custom strings need conversion that "typically requires multiple memory copies"; plain `externref` strings make each operation an imported JS call that is "less optimized by the Wasm engine". The approach is "not suitable for non-JS environments". — [MoonBit: JS string builtins](https://moonbitlang.com/blog/js-string-builtins)
- GHC: the Wasm backend has a JSFFI that "differs significantly from the GHC JavaScript backend's implementation"; a Haskell Discourse thread says Wasm backend size and performance "aren't as good as they could be"; bundle size is a known production concern for the JS backend (search summary; mostly 2024, possibly stale). Note GHC's Wasm backend uses linear memory with its own runtime, not Wasm GC. — [GHC users guide: Wasm backend](https://ghc.gitlab.haskell.org/ghc/doc/users_guide/wasm.html); [Haskell blog: JS code minification report](https://blog.haskell.org/report-of-js-code-minification/)
- Gleam: no official Wasm target or roadmap item was found; Gleam 0.20 made the compiler itself buildable to Wasm, which is a different thing; community packages (`gl_wasm`, GWR) exist (search summary). — [Gleam v0.20 release](https://gleam.run/news/gleam-v0.20-released); [gl_wasm](https://gl-wasm.hexdocs.pm/index.html)

### Inferences
- Every mature Wasm GC language except Hoot and MoonBit keeps a JS backend alongside the Wasm one (js_of_ocaml, Scala.js JS, Kotlin/JS, dart2js). None replaced JS with Wasm; Wasm arrived as a second backend years after the JS one, and Flutter still falls back to JS on older browsers.
- Reported speedups are for compute-heavy or rendering-heavy workloads in apps that mostly stay inside their own language's code. That is the opposite profile from a language whose main value is calling npm libraries.
- Code size is not a reliable Wasm win: Scala.js reports 2x larger, Dart reports slightly smaller, MoonBit tiny (with a minimal runtime and no stdlib baggage). Size tracks runtime and standard library design more than target.
- All of these need Binaryen (`wasm-opt`) or an equivalent whole-program optimizer, which is a significant toolchain dependency a JS-emitting compiler does not need.
- Debugging on Wasm is the least reported area; the only concrete mention found is WAT output for OCaml.

### Gaps
- No first-party code size figures for wasm_of_ocaml versus js_of_ocaml, Kotlin/Wasm versus Kotlin/JS, or Hoot.
- Debugging experience (source maps, DWARF, DevTools stepping) for Wasm GC languages: no reliable source found.
- Kotlin 2.5.0 "Stable" status and Flutter version numbers come from search summaries; not opened directly.
- Hoot FFI and string-handling status in 2026 was not found (only 2023-2024 talks noting the lack of stringref).
- No official Dart-team 2026 benchmark covering both size and interop overhead was found.
- Wasocaml, Java (J2Wasm/TeaVM) and GHC Wasm performance versus their JS backends: not researched.

## 6. For a language whose main value is using npm libraries, what do these projects say about the JS interop cost of Wasm versus emitting JS?

### Takeaway
The projects with both backends say plainly that interop-heavy code is where Wasm loses: Scala.js warns it may be "(significantly) slower", JetBrains recommends Kotlin/JS for JS interop, and Dart requires a stricter interop API. JS string builtins remove the string-copy cost, but closures, objects and exports still cross a typed boundary that a JS-emitting compiler does not have.

### Cited Findings
- Scala.js: applications relying heavily on JS interop may be "(significantly) slower" as Wasm than as JS output, while Wasm-side optimization "is young" compared with the JS backend. — [Scala.js Wasm docs](https://www.scala-js.org/doc/project/webassembly.html)
- Scala.js: on Wasm, JS cannot call exported Scala methods (`@JSExport` silently ignored) and cannot stringify Scala objects, pending the phase-3 Custom Descriptors proposal. — [Scala.js Wasm docs](https://www.scala-js.org/doc/project/webassembly.html)
- Kotlin: Kotlin/JS offers "straightforward interop with JS and minimal overhead"; Kotlin/Wasm interop is stricter (uses `JsAny` rather than `dynamic`, ES modules only) (search summary; the second half is from a third-party commentator). — [JetBrains: Present and future of Kotlin for web](https://blog.jetbrains.com/kotlin/2025/05/present-and-future-kotlin-for-web/); [Kotlin web overview](https://kotlinlang.org/docs/web-overview.html)
- Dart: Wasm builds accept only `dart:js_interop`/`package:web`; Flutter web "still defaults to the dart2js JavaScript compiler because many pub.dev packages rely on legacy JS interop code" (search summary; second half secondary source). — [dart.dev Wasm](https://dart.dev/web/wasm); [startdebugging.net](https://startdebugging.net/2026/09/canvaskit-vs-skwasm-for-flutter-web-in-2026/)
- Strings: without JS string builtins a Wasm GC language either copies strings across the boundary ("multiple memory copies") or calls an imported JS function per string operation; with builtins the language's string can be a JS string. Requires passing `builtins: ["js-string"]` at instantiation. (2024 post, possibly stale; mechanism now standardized in Wasm 3.0) — [MoonBit: JS string builtins](https://moonbitlang.com/blog/js-string-builtins); [MDN: WebAssembly JavaScript builtins](https://developer.mozilla.org/en-US/docs/WebAssembly/JavaScript_builtins)
- JS string builtins are part of Wasm 3.0 as a JS API extension and are listed for Chrome 130, Firefox 134, Safari 26.2, Deno 2.1, and behind a flag in Node. — [webassembly.org Wasm 3.0 announcement](https://webassembly.org/news/2025-09-17-wasm-3.0/); [features.json](https://raw.githubusercontent.com/WebAssembly/website/main/features.json)
- OCaml: wasm_of_ocaml still emits a `.js` loader next to the `.wasm`, loads asynchronously (breaking `window.onload` assumptions), and uses JSPI for effects that must wait on JS. — [OCaml.org: wasm_of_ocaml since 6.1](https://ocaml.org/backstage/2026-04-16-wasm-of-ocaml-what-changed-since-6-1)
- Async interop: Scala.js needs JSPI for `js.async/js.await` on Wasm; JSPI is not in Wasm 3.0. — [Scala.js Wasm docs](https://www.scala-js.org/doc/project/webassembly.html)
- MoonBit's own JS target: a community analysis found bindings and vtable expansion made up 71.2% of the bytes in one sample, i.e. interop glue dominates even when emitting JS if the object model differs from JS's (search summary; secondary). — [mizchi gist](https://gist.github.com/mizchi/4f9293a9742deed7ce6c26a05bbd0727)

### Inferences
- For an npm-first language the evidence points to emitting JavaScript (or TypeScript) as the primary target. Every dual-backend project steers interop-heavy users to its JS backend, and none reports Wasm interop at parity.
- The trade is direct: JS gives free interop but no engine tail calls (compiler must do loop conversion, trampolines or CPS, sections 1-2); Wasm gives guaranteed tail calls but taxes every call into an npm library and needs a JS shim, async instantiation, Binaryen and, for async effects, JSPI.
- Pynkie's data representation matters more on JS than the target choice: if Pynkie values are plain JS values (strings as JS strings, records as objects, functions as functions), interop is close to free; MoonBit's JS-target result shows glue can dominate when the object model diverges.
- A later Wasm backend remains possible, as OCaml, Scala.js, Kotlin and Dart all added one after years on JS. Keeping the compiler's IR target-neutral (no JS-specific assumptions before code generation) preserves that option without committing now.
- If Pynkie's `Effect` runtime is the only place async and deep recursion meet JS, an async trampoline in JS covers both without JSPI or stack switching.

### Gaps
- No per-call cost figure (nanoseconds per Wasm-to-JS call, or closure/object marshalling cost) was found from any of these projects for 2025-2026; the only numbers located were Mozilla's 2018 engine benchmarks, too old to cite as current.
- No project was found that documents consuming arbitrary npm packages (with TypeScript typings) from a Wasm GC language as a first-class workflow; absence of evidence, not a confirmed negative.
- Whether Custom Descriptors has advanced beyond phase 3 or shipped anywhere was not checked beyond the features file.
