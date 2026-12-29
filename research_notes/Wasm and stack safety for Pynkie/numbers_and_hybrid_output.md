# Numbers and hybrid JS-plus-Wasm output for a compile-to-JS functional language (state: December 2026)

Reading notes: "primary" = engine/vendor/spec/language docs or source read this session. "Secondary" = third-party posts or PRs. Anything dated before 2024 is marked STALE-RISK. Where I relied on a search-result summary rather than the page itself, it is marked (search summary, not read in full).

## A1. What can plain JavaScript implement efficiently today (i32/u32, i64, bignum, f32, f16, decimal), and how fast is BigInt-as-int64?

### Takeaway
32-bit integers and f32 are cheap and exact in plain JS; 64-bit integers are the hard case. V8 does lower `BigInt.asIntN(64, a op b)` to machine words in optimised code (work tracked since 2019, no official blog write-up or numbers), SpiderMonkey inlined `asIntN/asUintN` in Firefox 86, but the only compiler-author measurement (Scala.js, 2018) found BigInt 60x slower than a two-word emulation, and Scala.js has kept investing in its own `RuntimeLong` through 1.20-1.22 without ever switching. Kotlin/JS went the other way and now maps `Long` to `BigInt` (experimental).

### Cited Findings

**64-bit integers: emulation vs BigInt**
- Scala.js author's 2018 measurement: Longs implemented as `BigInt.asIntN(64, a + b)` ran a SHA-512 benchmark at 5,630,597 us/op versus 89,810 us/op for the user-space two-int32 implementation: "a whopping 60 times slower". Run on a d8 build from Feb 2018. STALE-RISK (2018, baseline BigInt implementation). — [tc39/proposal-bigint#117](https://github.com/tc39/proposal-bigint/issues/117)
- Same issue: the int32-only clone of the benchmark ("SHA-512 Int") is 3x faster than the emulated-Long version on V8, which the author uses as the ceiling a truly optimised int64 could reach. STALE-RISK. — [tc39/proposal-bigint#117](https://github.com/tc39/proposal-bigint/issues/117)
- V8 engineer's reply in the same issue: every BigInt was then heap-allocated and every op called into C++; "`BigInt.asIntN(64, ...)` does not enable any optimizations" (at that time); he advised keeping the `asIntN` wrappers because "any future optimization will probably use that hint"; and guessed a fully optimised version would be "just about competitive with the int32 based version, but not faster" on 64-bit machines. STALE-RISK. — [tc39/proposal-bigint#117](https://github.com/tc39/proposal-bigint/issues/117)
- V8 tracking issue 9407 "Generate efficient machine code for 64 bit BigInts" (opened June 2019, Nico Hartmann): first commit "[TurboFan] Lower BigInt.asUintN to machine operations" (July 2019); status shown as "Assigned". STALE-RISK for the thread itself. — [v8-reviews thread for issue 9407](https://groups.google.com/g/v8-reviews/c/SF2tmxAUpB8)
- Later V8 commits under the same issue (search summary, not read in full): truncation pushed over addition and heap constants (2019), `BigInt.asIntN` lowering with word64 representation (2021), multiply with truncation info, modulus, and BigInt64Array load/store without heap allocation (2022). — [v8-reviews thread for issue 9407](https://groups.google.com/g/v8-reviews/c/SF2tmxAUpB8)
- Secondary, Oct 2026, a Go-to-JS compiler's PR: "V8 compiles BigInt.asIntN(64, a op b) to a 64-bit machine operation once the helper is inlined, but not through those conversions and checks." After routing all int64 helpers through bare `asIntN/asUintN` and doing number<->int64 conversion via the 32-bit words of a `BigInt64Array` (because `BigInt()` and `Number()` "V8 runs as calls"), measured ns/op in Chrome before -> after: int64 add/sub 24 -> 3.9, mul 38 -> 2.2, div/mod 123 -> 6.0, FNV-1a 22.5 -> 4.5, SplitMix64 153 -> 25, sum over []int64 20.6 -> 2.7, float64(int64) round trip 43 -> 13; "In bun the same kernels run 1.1x to 2.6x faster" (i.e. JavaScriptCore benefits far less). Unreviewed third-party numbers. — [s4wave/goscript PR #480](https://github.com/s4wave/goscript/pull/480)
- SpiderMonkey: Firefox 86 added inlining of `BigInt.asIntN/asUintN`, reported to "more than double" performance on the tc39 #117 test case, and described as a prerequisite for int64 values without BigInt allocation (search summary, not read in full). STALE-RISK (2021). — [Bugzilla 1685708](https://bugzilla.mozilla.org/show_bug.cgi?id=1685708)
- Scala.js 1.20.1 (Sept 2025), JS backend: "`Long` performance was significantly enhanced, notably additive operations, conversions to strings and conversions to floating-point numbers." The notes do not mention BigInt at all. — [Scala.js 1.20.1](https://www.scala-js.org/news/2025/09/06/announcing-scalajs-1.20.1/)
- Scala.js 1.20.2 (Jan 2026): "Division and remainder operations received a 3x speedup thanks to a new, state-of-the-art algorithm." — [Scala.js 1.20.2](https://www.scala-js.org/news/2026/01/05/announcing-scalajs-1.20.2/)
- Scala.js 1.22.0 (June 2026), JS backend: "Even faster `Long`s: addition, subtraction, division (with constant and variable divisors), `toString` and absolute value". — [Scala.js 1.22.0](https://www.scala-js.org/news/2026/06/20/announcing-scalajs-1.22.0/)
- Kotlin/JS now maps `kotlin.Long` to `BigInt` and `LongArray` to `BigInt64Array` when `target = "es2020"` or `-Xes-long-as-bigint` is set; "This feature is Experimental." Kotlin/JS previously exposed Long as a custom class. — [Kotlin: use Kotlin code from JS](https://kotlinlang.org/docs/js-to-kotlin-interop.html)
- js_of_ocaml represents `Int64.t` as an `MlInt64` object holding three numbers (two 24-bit, one 16-bit), not BigInt. — [js_of_ocaml runtime-representation](https://github.com/ocsigen/js_of_ocaml/blob/HEAD/manual/runtime-representation.mld)
- Idris 2 JS backend: `Int64`, `Bits64`, `Integer` are `BigInt`; `Int` and all <=32-bit fixed types are `Number`. Idris previously made `Int` a 64-bit BigInt and moved away from it: "This should facilitate interop". — [Idris 2 JavaScript backend docs](https://idris2.readthedocs.io/en/latest/backends/javascript.html)

**32-bit float**
- Scala.js docs: before `Math.fround` existed, strict Float semantics could cost "up to 4x for `Float`-intensive applications"; with `fround` available, non-strict floats were deprecated (1.8.0) and removed (1.19.0), i.e. exact f32 semantics on JS are now considered affordable by default. — [Scala.js semantics](https://www.scala-js.org/doc/semantics.html)

**16-bit float**
- `Float16Array`, `DataView` float16 accessors and `Math.f16round` are a finished TC39 proposal, in ES2025. — [tc39 finished proposals](https://github.com/tc39/proposals/blob/main/finished-proposals.md)
- `Math.sumPrecise` is finished, in ES2026. — [tc39 finished proposals](https://github.com/tc39/proposals/blob/main/finished-proposals.md)

**Decimal**
- TC39 Decimal is still Stage 1 (last update July 2026). — [tc39 stage-1 proposals](https://github.com/tc39/proposals/blob/main/stage-1-proposals.md)
- TC39 Amount is Stage 2 (reached via the 2026-03/05 meetings; 2.7 reviewers assigned). — [tc39 active proposals](https://github.com/tc39/proposals/blob/main/README.md)
- "BigInt Math" and "Modulus and Additional Integer Math" remain Stage 1 with no notes since 2021 and 2023 respectively. — [tc39 stage-1 proposals](https://github.com/tc39/proposals/blob/main/stage-1-proposals.md)

### Inferences
- Engine status for BigInt-as-int64 is asymmetric: V8 has real lowering when the expression shape is exactly `BigInt.asIntN(64, a op b)` in inlined, optimised code; the Bun figure above (1.1x-2.6x vs roughly 5-17x in Chrome) suggests JavaScriptCore does much less. A compiler that emits BigInt for Int64 gets good speed on V8 only, and only in hot optimised code; cold code and boundaries (`BigInt(n)`, `Number(b)`) stay slow.
- The Scala.js "1.20-era write-up" requested in the brief does not contain a rationale for rejecting BigInt. The rationale on record is the 2018 issue; what 1.20-1.22 show is revealed preference: three consecutive releases of work on the two-word implementation, none on BigInt.
- A two-word emulation has predictable performance on every engine and tier and never allocates if the compiler scalar-replaces the pair; BigInt gives simpler codegen and natural JS interop (`BigInt64Array`, Wasm i64). Kotlin chose interop, Scala.js chose predictability.
- Decimal should be planned as a library type (BigInt coefficient plus scale); nothing native will exist in the planning horizon.

### Gaps
- No V8 blog post or design doc with numbers for BigInt64 lowering was found; "which V8 version it became default in" is unverified. Smallest check: read `src/compiler/simplified-lowering.cc` history or run the local timing experiment.
- No primary source found for JavaScriptCore's BigInt optimisation level (a "BigInt32" inline representation was proposed in WebKit bug 206182; status not read).
- `| 0`, `>>> 0`, `Math.imul`, `Math.clz32`, `Math.fround` being recognised and compiled to machine i32/f32 ops by all three engines is long-standing knowledge (asm.js heritage) but was not re-verified against a 2024+ primary source this session.
- Kotlin Slack thread on BigInt-vs-custom-Long performance could not be fetched (HTTP 429). A search summary said one informal benchmark found BigInt winning for addition but "the same perf as the current long implementation, or slightly worse" once bitwise ops are added; unverified.
- Long.js not researched.

## A2. What does WebAssembly offer natively, and what is still missing?

### Takeaway
Wasm 3.0 gives i32/i64/f32/f64/v128, saturating conversions, sign-extension, relaxed SIMD, GC structs with unboxed scalar fields and i31ref, and tail calls, all shipped in every major browser. Wide arithmetic (128-bit add/sub, 64x64->128 multiply) is at Phase 4 but still behind flags in Chrome, Firefox, Safari and Node as of December 2026. There is still no trapping/flag-returning add, no bignum, and no decimal.

### Cited Findings
- Finished and in the spec: non-trapping float-to-int (2.0), sign-extension ops (2.0), BigInt<->i64 JS integration (2.0), fixed-width SIMD (2.0), tail call, GC, relaxed SIMD, typed function references, multi-memory (3.0, WG 2024-07), exception handling, JS string builtins, memory64 (3.0, WG 2025-07). — [WebAssembly finished proposals](https://github.com/WebAssembly/proposals/blob/main/finished-proposals.md)
- Phase 5 (standardised, not yet merged): JS Promise Integration, Web CSP. Phase 4: Threads, Compact Import Section, Wide Arithmetic. Phase 3: ESM Integration, Stack Switching, Custom Descriptors and JS Interop, Custom Page Sizes. Phase 2: JS Primitive Builtins, FP16, Rounding Variants, Compilation Hints. Phase 1: stringref, Frozen Values, Shared-Everything Threads. — [WebAssembly proposals README](https://github.com/WebAssembly/proposals/blob/main/README.md)
- Wide arithmetic adds four instructions: `i64.add128`, `i64.sub128`, `i64.mul_wide_s`, `i64.mul_wide_u`. Motivation includes bignum libraries and "Checking for overflow ... such as seeing if a 64-bit addition overflowed"; 128-bit ops in Wasm are today "2-7x slower than native" because Wasm "doesn't provide access to overflow flags". — [wide-arithmetic Overview](https://github.com/WebAssembly/wide-arithmetic/blob/main/proposals/wide-arithmetic/Overview.md)
- Wide arithmetic engine support: Chrome flag `--js-flags=--wasm-wide-arithmetic`; Firefox enabled in Nightly, flag in Beta/Release; Safari Technology Preview 254; Node flag; Wasmtime 49 and Wasmer 7.1 ship it. — [webassembly.org/features](https://webassembly.org/features/) (data: `features.json` in WebAssembly/website)
- Browser versions for the features a GC-language backend needs: GC Chrome 119 / Firefox 120 / Safari 18.2 / Node 22; tail call Chrome 112 / Firefox 121 / Safari 18.2 / Node 20; final exception handling Chrome 137 / Firefox 131 / Safari 18.4 / Node 24.15; JS string builtins Chrome 130 / Firefox 134 / Safari 26.2 / Deno 2.1; relaxed SIMD Chrome 114 / Firefox 145 / Safari 27.3; JSPI Chrome 137 / Firefox 153 / Safari 27 / Node 26; saturating float-to-int everywhere since 2019-2021. — [webassembly.org/features](https://webassembly.org/features/)
- Stack switching: Chrome behind a flag only; Firefox and Safari no entry. — [webassembly.org/features](https://webassembly.org/features/)
- JS Primitive Builtins (Phase 2, championed by the Scala.js author) would add `wasm:js-number` (`test`, `testI32`, `fromI32`, `toF64`, ...), `wasm:js-boolean`, `wasm:js-undefined`, `wasm:js-symbol`, `wasm:js-bigint` (`test` only) and `fromI32/fromI64/fromF64` string conversions, because "a number of operations ... show up high on profiles for no good reason, other than they require glue code to JavaScript". — [js-primitive-builtins Overview](https://github.com/WebAssembly/js-primitive-builtins/blob/main/proposals/js-primitive-builtins/Overview.md)
- The same proposal states the constraint for JS-interoperable languages: "primitive numbers stored in a universal representation must appear as JS `number`s when seen by JavaScript code", i.e. boxing i32 into `anyref` must commute with `ToJSValue`. — [js-primitive-builtins Overview](https://github.com/WebAssembly/js-primitive-builtins/blob/main/proposals/js-primitive-builtins/Overview.md)

### Inferences
- "Wasm has a more robust number system" is true for exactly three things JS lacks natively: unboxed i64 (all ops, including `clz/ctz/popcnt/rotl`, unsigned div/rem/compare), v128 SIMD, and unboxed typed fields in GC structs/arrays. For i32, f32 and f64 Wasm offers the same semantics JS can already express.
- Overflow-checked 64-bit add in Wasm today needs the classic sign trick (`((a^r)&(b^r))<0`) or, once unflagged, `add128`. Checked multiply needs `mul_wide` or a division check. So "checked Int64" is cheaper on Wasm than on JS but not free, and its best form is not shippable until wide arithmetic unflags in browsers.
- Arbitrary precision on the Wasm side means shipping your own bignum (in linear memory or GC arrays of i32/i64) or calling out to JS BigInt across the boundary. JS already has a tuned BigInt built in. For bignum, JS is the better host.
- FP16 at Phase 2 means f16 is, unusually, ahead on the JS side.

### Gaps
- i31ref range and behaviour, and "unboxed scalars in GC structs", are from the GC spec; not re-read this session.
- No source found for a native trapping-add proposal; absence from the proposals list is the evidence that none is active.

## A3. How do functional languages define integer semantics, and which designs give the same results on every backend?

### Takeaway
Languages split into three camps: (1) "Int is whatever the host gives you" (Gleam, Dart on web, OCaml) which leaks backend differences into programs; (2) fixed-width types with defined wrap or defined crash, identical everywhere (Scala.js, Kotlin, Idris 2 fixed-width types, Roc); (3) arbitrary precision with a small-int fast path (Koka, Lean `Nat`, Idris `Integer`). Only camps 2 and 3 give backend-independent results.

### Cited Findings
- Gleam: "When running on the Erlang virtual machine ints have no maximum and minimum size." / "When running on JavaScript runtimes ints are represented using JavaScript's 64 bit floating point numbers." — [Gleam tour: Ints](https://tour.gleam.run/basics/ints/)
- Dart: native `int` is signed 64-bit; compiled to JS "there is a single numeric representation: a 64-bit double-precision floating-point value"; "On the web, integers lose precision past 53 bits"; bitwise "operands are truncated to 32-bit integers that are treated as unsigned" (`-1 >> 0` is -1 natively, 4294967295 on web); `1.0 is int` is true on web, false natively; `double.infinity` "is interpreted as an `int`" on web. Workarounds offered: `BigInt`, or `package:fixnum` for strict 64-bit, both "significantly slower and larger". — [Dart: Numbers in Dart](https://dart.dev/resources/language/number-representation)
- V8's WasmGC porting article notes dart2js uses JS numbers so its numeric behaviour differs from the Dart VM, while dart2wasm "behaves as Dart specifies" (Nov 2023, STALE-RISK). — [v8.dev: WasmGC porting](https://v8.dev/blog/wasm-gc-porting)
- OCaml on JS: "OCaml integers are represented as JavaScript numbers. Unlike native OCaml where integers are 31 or 63 bits ... js_of_ocaml" uses 32-bit; "`max_int` and `min_int` have different values than native OCaml"; `nativeint` is 32-bit; `Int64` is an `MlInt64` object. — [js_of_ocaml runtime-representation](https://github.com/ocsigen/js_of_ocaml/blob/HEAD/manual/runtime-representation.mld)
- Scala.js: "All nine primitive data types of Scala ... work exactly as on the JVM", with three listed exceptions that are all about `toString` of floats and runtime type tests (`isInstanceOf[Int]` is value-based: `1` matches Byte, Short, Int, Float, Double), not arithmetic. — [Scala.js semantics](https://www.scala-js.org/doc/semantics.html)
- Scala.js Wasm backend: "nothing but an alternative backend for the Scala.js language. Its semantics are the same as Scala.js-on-JS, including JavaScript interoperability features, with one big limitation" (`@JSExport`). — [Scala.js WebAssembly backend](https://www.scala-js.org/doc/project/webassembly.html)
- Kotlin/JS: "Kotlin preserves overflow semantics for `kotlin.Int`, `kotlin.Byte`, `kotlin.Short`, `kotlin.Char` and `kotlin.Long`" but "cannot distinguish between numeric types at runtime (except for `kotlin.Long`)". — [Kotlin: use Kotlin code from JS](https://kotlinlang.org/docs/js-to-kotlin-interop.html)
- Idris 2: fixed-precision types "are supposed to behave the same across all backends"; `Int` was changed from 64-bit BigInt to 32-bit Number on JS. — [Idris 2 JavaScript backend docs](https://idris2.readthedocs.io/en/latest/backends/javascript.html)
- ReScript: `int` is "32-bits, truncated when necessary"; docs warn "data might get lost when dealing with large numbers" and recommend binding JS numbers (dates, epoch time) as `float`; `bigint` is a separate primitive with `n` literals (since 11.1) and unified arithmetic operators. — [ReScript primitive types](https://rescript-lang.org/docs/manual/primitive-types)
- Roc: sized types I8-I128, U8-U128, F32, F64, Dec; per type, `plus`, `plus_wrap`, `plus_try`, `plus_saturated`, `plus_overflows`. — [Roc builtins: Num](https://www.roc-lang.org/builtins/Num)
- Roc default: integer overflow crashes ("Integer addition overflowed"), on the stated reasoning that continuing with a wrong number can be worse than stopping; `Dec` is a 128-bit fixed-point base-10 number and the default for unconstrained fractional literals (search summary of the Roc langref and builtins docs, not read in full). — [Roc langref: numbers](https://roc-lang.org/docs/main/langref/numbers/)
- Lean 4 `Nat`: "sufficiently-small natural numbers are represented without pointer indirections" (63 bits on 64-bit targets); larger values become heap objects holding an arbitrary-precision integer. — [Lean reference: Natural Numbers](https://lean-lang.org/doc/reference/latest/Basic-Types/Natural-Numbers/)
- Koka `int` on JS: see A4 (number up to 2^53-1, else BigInt wrapper). — [koka types.js](https://github.com/koka-lang/koka/blob/HEAD/lib/std/core/inline/types.js)

### Inferences
- What users hit in practice, per the docs' own warnings: silent precision loss past 2^53 (Gleam, Dart web), different `max_int` (OCaml), bitwise ops changing sign (Dart web), epoch-millisecond timestamps not fitting int32 (ReScript), numeric type tests that depend on the value (Scala.js, Kotlin/JS, Dart web).
- The designs that are identical on every backend share one property: the language defines width and overflow behaviour, and the JS backend pays for it (`| 0`, `Math.imul`, a Long implementation, or a range check). The designs that differ all tried to make Int free on JS.
- A recurring secondary leak even in strict designs is runtime type identity (is this `1` an Int or a Float?), which exists because the values are plain JS numbers. A statically typed language without runtime type tests on numbers avoids it entirely.

### Gaps
- Haskell (`Int` wraps, `Integer` bignum; GHC JS backend representation), Elm and PureScript specifics were either already established in the brief or not fetched this session; no new source.
- wasm_of_ocaml integer width (31-bit via i31ref is my recollection) was not confirmed: the manual pages exist (`manual/wasm_overview.mld`, `wasm_runtime.mld`) but were not read.
- Roc's current default integer type is conflicting across sources (I64 in older docs, I128 in a compiler-development thread, Dec for untyped literals in the current langref); not resolved.

## A4. Is there a default arbitrary-precision or overflow-checked Int on JS with acceptable speed?

### Takeaway
Yes, the design exists in production in Koka: integers are plain JS numbers while within +/-(2^53-1), every add/sub/mul is done in doubles then range-checked, and out-of-range results fall back to a BigInt wrapper. I found no published benchmark of this scheme, so its cost is an open measurement.

### Cited Findings
- Koka JS runtime, verbatim design comment: "We represent integers as a regular number as long as it is within _min_precise and _max_precise. Outside that we use Integer objects. An Integer is just a wrapper around a BigInt ... for multiplication, we just multiply directly as `x * y`, and then check afterwards if it succeeded; if one of `x` or `y` was an `Integer` it will have been cast to `NaN` ... and we can fall back to big integer arithmetic. This is expensive if big integers dominate but we expect the vast majority of operations to work on 'small' integers. (Note that we cannot use BigInt directly as `x * y` in such case could lead to type error exceptions.)" — [koka types.js](https://github.com/koka-lang/koka/blob/HEAD/lib/std/core/inline/types.js)
- The fast path is literally: `const z = x + y; return (_is_small(z) ? z : _integer_add(x,y));` with `_is_small(x) = (x >= _min_precise && x <= _max_precise)`; same shape for sub and mul. — [koka types.js](https://github.com/koka-lang/koka/blob/HEAD/lib/std/core/inline/types.js)
- Lean 4 uses the same idea natively (unboxed small values, heap bignum otherwise). — [Lean reference: Natural Numbers](https://lean-lang.org/doc/reference/latest/Basic-Types/Natural-Numbers/)
- Dart's answer to the same problem on the web was not to do this: ints are doubles and the docs direct users to `BigInt` or `package:fixnum` when they need exactness, warning both are "significantly slower and larger". — [Dart: Numbers in Dart](https://dart.dev/resources/language/number-representation)

### Inferences
- Koka's trick is correct because IEEE doubles are exact for integer results within +/-2^53: if the true result is in range, the double result is exact; if it is out of range, the (possibly rounded) double is also out of range, so the check cannot be fooled. The cost per operation is two float compares and a well-predicted branch, with no allocation on the fast path.
- The costs that are not visible in the code: (a) the value is polymorphic (number or object), so engines cannot keep it in an int32 register representation, and typed arrays cannot hold it; (b) division, modulo, bit ops and comparisons each need their own two-path code; (c) to JS callers a big value is an opaque wrapper, not a number or a BigInt.
- A cheaper sibling is "overflow-checked Int53": same fast path, but out-of-range throws instead of promoting. That keeps every Int a plain JS number forever (ideal for npm interop) and makes semantics identical on a Wasm backend using i64 plus a range check or f64.
- An int32 fast path (`(x + y) | 0` equality check) is an alternative that lets engines use integer registers, at the price of promoting far more often (anything past 2^31).

### Gaps
- No measurement found for Koka's scheme, for Scheme-to-JS compilers (Gambit, Hoot, BiwaScheme), or for a Dart design discussion considering double-with-overflow-check. The targeted search returned nothing relevant. This is a prime candidate for the local timing experiments.

## B1. Cost of crossing the JS/Wasm boundary

### Takeaway
A JS<->Wasm call with scalar arguments is cheap (order of a normal non-inlined call) in all engines since 2018-2021, but, as of V8's June 2025 statement, calls are still not inlined across the language boundary in shipping V8, so a boundary call in a hot loop defeats the optimiser on both sides. Strings are free only via JS string builtins/externref; anything copied into linear memory costs hundreds of nanoseconds and up. Published per-call numbers from engine vendors are scarce and old.

### Cited Findings
- Firefox, Oct 2018 (STALE-RISK): after optimisation, 100 million calls took roughly 450 ms wasm->JS (from ~750), ~450 ms JS->wasm (from ~5500), ~250 ms monomorphic JS->wasm; i.e. about 2.5-4.5 ns per call. "calls from WebAssembly to JS were almost as fast as JS to JS calls." The one case where JS->wasm is not faster than JS->JS: when the JIT would have inlined the JS callee. — [Mozilla Hacks: Calls between JavaScript and WebAssembly are finally fast](https://hacks.mozilla.org/2018/10/calls-between-javascript-and-webassembly-are-finally-fast-%F0%9F%8E%89/)
- V8 v9.0, March 2021 (STALE-RISK): "the JS-to-Wasm wrapper can now be inlined at the call site, simplifying the code and removing this extra frame", then experimental behind `--turbo-inline-js-wasm-calls`; numbers only as a chart image. — [V8 release v9.0](https://v8.dev/blog/v8-release-90)
- V8, June 2025 (Chrome M137): speculative `call_indirect` inlining and Wasm deopts shipped; Wasm-to-Wasm inlining now covers `call`, `call_ref`, `call_indirect`. Dart microbenchmarks average 1.59x; larger apps 1-8%. Cross-boundary inlining is listed as future work: "we can still extend inlining across the language boundary, e.g., for JavaScript-to-Wasm calls." — [v8.dev: Speculative Optimizations for WebAssembly](https://v8.dev/blog/wasm-speculative-optimizations)
- V8 source contains `src/compiler/wasm-inlining-into-js.cc` and a Turboshaft `wasm-in-js-inlining-reducer`; 2025-2026 review threads add `ref.cast` support and stack-trace tests for "Wasm-in-JS inlining" run "with Turbolev and Turboshaft inlining flags" (search summary; implies flag-gated, not confirmed shipped). — [V8 wasm-inlining-into-js.cc](https://chromium.googlesource.com/v8/v8.git/+/refs/heads/main/src/compiler/wasm-inlining-into-js.cc)
- Scala.js treats boundary crossings as a first-order performance cost: 1.20.1 lists "Generally, fewer hops across the Wasm-JS boundary" and 1.20.2 "Fewer Wasm-to-JS calls for JavaScript methods that return primitive values" as performance improvements. — [Scala.js 1.20.1](https://www.scala-js.org/news/2025/09/06/announcing-scalajs-1.20.1/); [Scala.js 1.20.2](https://www.scala-js.org/news/2026/01/05/announcing-scalajs-1.20.2/)
- Scala.js docs: "If the performance of your application depends a lot on JavaScript interop, the Wasm output may be (significantly) slower than the JS output." — [Scala.js WebAssembly backend](https://www.scala-js.org/doc/project/webassembly.html)
- i64 across the boundary is a JS `BigInt` (finished proposal, 2020). Kotlin/Wasm: "Long, ULong -> BigInt". — [WebAssembly finished proposals](https://github.com/WebAssembly/proposals/blob/main/finished-proposals.md); [Kotlin/Wasm JS interop](https://kotlinlang.org/docs/wasm-js-interop.html)
- Kotlin/Wasm boundary types: ints and floats -> `Number`; `String` -> `String`; function types -> Function; Kotlin objects only as `JsReference`, which "behave like empty frozen JavaScript objects"; arrays "Not supported in interop directly yet", only by copying to/from `JsArray`; "Other types: Not supported". — [Kotlin/Wasm JS interop](https://kotlinlang.org/docs/wasm-js-interop.html)
- Node's ESM integration enables JS string builtins automatically, and notes builtins "are compile-time imports that are linked during module compilation rather than during instantiation". — [Node.js ESM docs: Wasm modules](https://nodejs.org/api/esm.html)
- Secondary, undated university paper via search summary (unverified methodology): wasm-bindgen integer-argument calls 50-100 ns; short string 600-2,500 ns (UTF-16<->UTF-8 transcoding plus allocation); copying a 1 MB array 1-3 ms. — [LNU electronics journal article](https://publications.lnu.edu.ua/collections/index.php/electronics/article/download/5101/5613)
- Secondary, March 2026: a team reported a Rust/Wasm parser was slower than TypeScript, attributing it to fine-grained boundary crossings (search summary, not read). — [urandom.io: Your Rust WASM Was Slower Than TypeScript All Along](https://urandom.io/blog/2026-03-21-rust-wasm-slower-than-typescript)

### Inferences
- The dominant cost of a boundary call in 2026 is not the call itself (a few ns) but the lost inlining and the conversions: an i64 result materialises a BigInt, a GC struct is opaque to JS, an array must be copied or wrapped. A hybrid compiler should therefore choose island boundaries so that only i32/f64 scalars, externref-held JS values, and (via builtins) strings cross.
- If Pynkie Int64 is a BigInt on the JS side and i64 on the Wasm side, the boundary conversion is the standard one, but it allocates on the JS side unless V8's lowering sees through it; a two-word Int64 would need two i32 params instead (cheap, no allocation).
- "Wasm values as ordinary JS values" (Pynkie's stated requirement) holds only for numbers, strings (externref) and functions. Records and variants allocated in Wasm GC are opaque to JS until Custom Descriptors (Phase 3, no browser support listed) ships.

### Gaps
- No 2024-2026 engine-vendor per-call number found for V8, SpiderMonkey or JavaScriptCore. No JavaScriptCore source on JS<->Wasm call optimisation found at all.
- Whether V8's Wasm-into-JS inlining is on by default in any shipped Chrome is unverified. Smallest check: `d8 --help | grep wasm-in-js` or the local timing run.
- Typed array / linear-memory sharing costs (views over `memory.buffer`, detachment on grow) not sourced this session.

## B2. Precedent for hybrid JS-plus-Wasm output

### Takeaway
There is strong precedent for "an ES module whose implementation is Wasm with JS glue" (Scala.js, Kotlin/Wasm, dart2wasm) and for hand-chosen Wasm kernels inside npm packages, but I found no compiler that automatically partitions one program into JS and Wasm by profitability. The nearest thing historically was asm.js, whose optimisations Firefox switched off in 2026.

### Cited Findings
- Scala.js `ModuleKind.ESModule` with Wasm: "designed to be a drop-in replacement for the usual JavaScript backend"; "emits ES modules with the same layout and interface as those produced by the JS backend"; requires "A JavaScript host (i.e., we do not currently generate standalone Wasm)" supporting ES2022 and Wasm 3.0; stable since 1.22.0 (June 2026). It is whole-program: "does not yet support emitting multiple modules". — [Scala.js WebAssembly backend](https://www.scala-js.org/doc/project/webassembly.html); [Scala.js 1.22.0](https://www.scala-js.org/news/2026/06/20/announcing-scalajs-1.22.0/)
- Scala.js measured outcome: compute-dominated code "geomean 30% lower run time across our benchmarks"; output "about twice as big as the JS backend in `fullLink` mode", with hope of improvement via `wasm-opt`. — [Scala.js WebAssembly backend](https://www.scala-js.org/doc/project/webassembly.html)
- Scala.js exposes `LinkingInfo.isWebAssembly` as a link-time property so library code can branch per backend and have the dead branch eliminated. — [Scala.js 1.20.1](https://www.scala-js.org/news/2025/09/06/announcing-scalajs-1.20.1/)
- Scala.js 1.23.0 (Nov 2026) adds bare `ModuleKind.WasmModule` with `@WasmImport/@WasmExport`: "Only numeric types and arrays of numeric types are supported at the interface"; all JS interop features "fail to link". — [Scala.js 1.23.0](https://www.scala-js.org/news/2026/11/18/announcing-scalajs-1.23.0/); [Scala.js WebAssembly backend](https://www.scala-js.org/doc/project/webassembly.html)
- Scala.js removed its JS polyfills for string builtins in 1.22.0 and now requires engine support. — [Scala.js 1.22.0](https://www.scala-js.org/news/2026/06/20/announcing-scalajs-1.22.0/)
- Kotlin: separate `js` and `wasmJs` targets with different interop rules (no `dynamic` on Wasm; `js("code")` only as a top-level function body; ES modules only on Wasm); "the design of its JavaScript interoperability is still evolving". — [Kotlin/Wasm JS interop](https://kotlinlang.org/docs/wasm-js-interop.html)
- dart2wasm emits `main.wasm` plus a companion `main.mjs` runtime; supports only `dart:js_interop`/`package:web`; requires Chrome/Edge 137+, Safari 26.2+, Firefox 134+; the docs mention shipping "a `dart2js` fallback pathway for older browsers" (two whole-program builds, chosen at load time). — [Dart: WebAssembly compilation](https://dart.dev/web/wasm)
- Porffor (JS/TS-to-Wasm AOT): self-described "Research project, not yet intended for serious use"; pre-alpha; an undated slide reports Test262 at 47.68% (search summary). — [Porffor repository](https://github.com/CanadaHonk/porffor)
- asm.js: shipped Firefox 22 (2013); proved "a strict, statically typed subset of JavaScript can be recognized by an engine and compiled to fast native code"; optimisations disabled by default in Firefox 148 for maintenance cost and "extra attack surface in the VM"; asm.js code still runs through the normal JIT; recompiling to Wasm is recommended. — [SpiderMonkey blog: Saying goodbye to asm.js (May 2026)](https://spidermonkey.dev/blog/2026/05/20/saying-goodbye-to-asmjs.html)

### Inferences
- The proven shape is not "mixed output" but "same ES-module interface, interchangeable implementation": the caller cannot tell whether a module body is JS or Wasm. A hybrid Pynkie compiler could apply that per module (or per marked function group) rather than per program; Scala.js's inability to emit multiple Wasm modules today is an engineering limitation, not a principled one.
- asm.js's lesson for "numeric kernels as specially-shaped JS": do not depend on an engine recognising a dialect. The durable part is that `| 0`/`fround`-annotated JS is still ordinary, well-optimised JS; the fragile part was the dedicated validator/AOT path.
- Every language with both backends ended up needing a link-time "which backend am I" switch in its standard library (Scala.js `isWebAssembly`), which suggests Pynkie's runtime library should be written against an abstract numeric/collection primitive layer from the start.

### Gaps
- No example found of a compiler automatically selecting numeric kernels for Wasm while leaving the rest as JS. Not finding one in a handful of searches is weak evidence of absence.
- AssemblyScript, Emscripten, and specific npm packages (`sql.js`, `esbuild-wasm`, `@swc/wasm`, hashing/codec packages) were not researched this session; wasm-bindgen's type pages were located but not read ([types index](https://rustwasm.github.io/docs/wasm-bindgen/reference/types.html) lists sub-pages for numbers, `str`, `String`, number slices, `JsValue`).

## B3. Which pure code suits a Wasm island, and which does not?

### Takeaway
Evidence supports Wasm for compute that stays inside Wasm (indirect-call-heavy code, 64-bit arithmetic, collections internals) and argues against it for anything chatty with JS. Hard evidence is limited to Scala.js's aggregate figures and its release-note patterns; per-workload data is thin.

### Cited Findings
- Compute inside the language: 30% geomean lower run time on Wasm; interop-heavy: "may be (significantly) slower". — [Scala.js WebAssembly backend](https://www.scala-js.org/doc/project/webassembly.html)
- Areas Scala.js singled out for Wasm-specific wins: `java.util.ArrayList`, `ArrayDeque`, `PriorityQueue`, `RedBlackTree.fromOrdered`, varargs, "Faster allocation of arrays of primitive types", `Long.parseLong`, and startup "in the presence of large arrays of constants". — [Scala.js 1.20.1](https://www.scala-js.org/news/2025/09/06/announcing-scalajs-1.20.1/); [Scala.js 1.20.2](https://www.scala-js.org/news/2026/01/05/announcing-scalajs-1.20.2/)
- V8 on Wasm GC code: indirect-call inlining plus deopts gave 1.59x on Dart microbenchmarks and 8% on Dart Flute; a toy loop of 200M indirect calls went from ~675 ms to ~90 ms. — [v8.dev: Speculative Optimizations for WebAssembly](https://v8.dev/blog/wasm-speculative-optimizations)
- 64-bit integer kernels (hashes, PRNGs) on JS via BigInt cost 2-28 ns per op even after tuning for V8, and gain little on JavaScriptCore. Secondary. — [s4wave/goscript PR #480](https://github.com/s4wave/goscript/pull/480)
- Operations that are slow on Wasm "for no good reason, other than they require glue code to JavaScript": number/boolean/undefined type tests and boxing, number-to-string. — [js-primitive-builtins Overview](https://github.com/WebAssembly/js-primitive-builtins/blob/main/proposals/js-primitive-builtins/Overview.md)
- Cloudflare's guidance for Wasm in Workers: use it "to accelerate computationally intensive operations which do not involve significant I/O." — [Cloudflare Workers: Wasm in JavaScript](https://developers.cloudflare.com/workers/runtime-apis/webassembly/javascript/)

### Inferences
- Good island candidates for a functional language, in descending order of evidence: (1) Int64/UInt64-heavy code (hashing, PRNG, bit manipulation), where JS has no good native answer; (2) SIMD array kernels, where JS has no answer at all; (3) closure-heavy pure code and persistent-collection internals whose nodes never escape to JS, which benefit from typed struct fields and from V8's `call_ref` inlining; (4) parsers over bytes.
- Bad candidates: code whose results are records/variants that JS must read (opaque from Wasm GC), code calling npm functions in its inner loop (no cross-boundary inlining), and small functions called from JS hot loops.
- For a pure language the placement decision is unusually tractable: purity means an island's only interaction with the outside is its arguments and result, so the compiler can decide from types alone whether a function's boundary is "scalars and strings only".

### Gaps
- No workload-level published comparison (same functional program, JS vs Wasm GC, broken down by parser/collections/numeric) was found. The local experiments should cover this.

## B4. Practical mechanics: loading, sync limits, top-level await, inlining, CSP, restricted environments

### Takeaway
As of December 2026 a compiler can emit `import ... from "./x.wasm"` and have it work in Node (unflagged since 22.19/24.5), Deno (2.1+), and Vite 8, but not natively in any browser listed on the Wasm feature table, so browser delivery still goes through a bundler or explicit `WebAssembly.instantiate`. Wasm-backed modules are async modules, which breaks `require(esm)`. Wasm is unavailable or restricted under strict CSP, in Cloudflare Workers for runtime-generated bytes, under iOS Lockdown Mode, and in Hermes (early preview only).

### Cited Findings
- Wasm ESM Integration is Phase 3. TC39 Source Phase Imports is Stage 3; ESM Phase Imports is Stage 2.7. — [WebAssembly proposals README](https://github.com/WebAssembly/proposals/blob/main/README.md); [tc39 active proposals](https://github.com/tc39/proposals/blob/main/README.md)
- Node.js: "v24.5.0, v22.19.0: Wasm modules no longer require the `--experimental-wasm-modules` flag." Source phase imports added v24.0.0, stability 1.2 (release candidate); instance phase imports stability 1.1 (active development); JS string builtins auto-enabled for imported Wasm. If Wasm is unavailable, importing throws `ERR_WEBASSEMBLY_NOT_SUPPORTED`. — [Node.js ESM docs: Wasm modules](https://nodejs.org/api/esm.html)
- Node `require(esm)`: "only supports loading synchronous ES modules (that is, ES modules that do not use top-level `await`)". — [Node.js ESM docs](https://nodejs.org/api/esm.html)
- The Wasm feature table lists ESM integration as supported only in Deno 2.1; Chrome, Firefox, Safari and Node have no entry. This conflicts with Node's own docs (above), which I treat as authoritative for Node. — [webassembly.org/features](https://webassembly.org/features/); contradicted for Node by [Node.js ESM docs](https://nodejs.org/api/esm.html)
- Deno: "Starting in Deno 2.1, WebAssembly modules can be imported and their use is type checked." — [Deno docs: WebAssembly](https://docs.deno.com/runtime/reference/wasm/)
- Firefox: an intent-to-ship says Source Phase Imports turn on by default "as of Firefox 153"; Chrome has an Intent to Prototype with no milestone and a Chromium commit adding Wasm source phase support; the WebKit tracking bug is still NEW (search summaries, not read in full). — [Mozilla dev-platform intent](https://groups.google.com/a/mozilla.org/g/dev-platform/c/yaGHBIugfQA); [blink-dev intent to prototype](https://groups.google.com/a/chromium.org/g/blink-dev/c/swVnlGqhiI4); [WebKit bug 274908](https://bugs.webkit.org/show_bug.cgi?id=274908)
- MDN: `import source` is experimental; "Currently, only WebAssembly modules support source phase imports"; a host may support `import source` while rejecting plain `import * as ns from "./mod.wasm"`. — [MDN: import source](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import/source)
- Vite (docs v8.4.6): direct `.wasm` import "follows the WebAssembly/ES Module Integration proposal"; "a directly imported `.wasm` file behaves as an async module and requires top-level `await` support"; compiled with JS String Builtins and Imported String Constants enabled; `import source` supported and "will be the recommended alternative to `?init` once TypeScript 7.1 is released as stable"; in production builds ".wasm files smaller than `assetsInlineLimit` will be inlined as base64 strings"; for SSR these "only work in Node.js compatible runtimes". — [Vite: Features, WebAssembly](https://vite.dev/guide/features)
- webpack uses `experiments.asyncWebAssembly`; esbuild has no built-in ESM-integration loader (community `esbuild-plugin-wasm`, ESM output only) (search summary, mixed dates). — [esbuild-plugin-wasm](https://www.npmjs.com/package/esbuild-plugin-wasm)
- Synchronous compilation on the main thread: Chrome originally limited `new WebAssembly.Module()` to 4 KB; a V8 commit raised it to 8 MB (justified by Liftoff and lazy compilation; an 8 MB module compiled in under 200 ms on a Pixel 1); a 2023 intent proposed removing the limit; Firefox and Safari reportedly never had one. STALE-RISK (2023) and from a search summary. — [Chromium commit raising the sync limit](https://chromium.googlesource.com/chromium/src/+/d1a1a8fdd9b28feaf5d3accc0578092444a1083e); [blink-dev: deprecate module size limit](https://groups.google.com/a/chromium.org/g/blink-dev/c/nJw2zwaiJ2s)
- CSP: "If a page has a CSP header and `'wasm-unsafe-eval'` isn't specified in the `script-src` directive, WebAssembly is blocked from loading and executing on the page." `'unsafe-eval'` also permits it. — [MDN: CSP script-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src)
- Cloudflare Workers: Wasm must be a module bundled at build time ("Wrangler will bundle any Wasm module that ends in `.wasm` or `.wasm?module`") and then passed to `WebAssembly.instantiate()`; instantiate "at the top level of the script to avoid instantiation on every request". — [Cloudflare Workers: Wasm in JavaScript](https://developers.cloudflare.com/workers/runtime-apis/webassembly/javascript/)
- Compiling Wasm from bytes at runtime in Workers fails with "Wasm code generation disallowed by embedder" (community report plus a third-party test repo; search summary). This rules out base64-inlined Wasm on Workers. — [Answer Overflow thread](https://answeroverflow.com/m/1202287354459721778)
- Hermes (Feb 2026, maintainer's blog): Wasm modules are translated to Hermes bytecode and run by the same interpreter; supports core 1.0, exceptions, bulk memory, `i64` "via split 32-bit pairs", the JS API, and AOT via `hermesc --wasm`; missing SIMD, threads, native i64, "Performance optimizations"; GC not mentioned; "early preview", "not yet ready for production use". — [tmikov: WebAssembly Comes to Hermes](https://tmikov.blogspot.com/2026/02/webassembly-comes-to-hermes_01829874520.html)
- React Native 0.84 (Feb 2026) makes Hermes V1 the default engine (search summary). — [React Native 0.84](https://reactnative.dev/blog/2026/02/11/react-native-0.84)
- iOS Lockdown Mode disables JIT, and WebAssembly was on the disabled list in 2022 testing; WebKit bug 273824 (May 2024) reports Wasm blocked in Lockdown Mode "even if exception is added" (search summary; resolution unknown). — [WebKit bug 273824](https://bugs.webkit.org/show_bug.cgi?id=273824)
- Scala.js's Wasm backend baseline, for comparison: Node 25, Chrome 137, Firefox 134, Safari 26. — [Scala.js WebAssembly backend](https://www.scala-js.org/doc/project/webassembly.html)

### Inferences
- A Wasm island makes its containing ES module asynchronous (ESM integration or top-level `await WebAssembly.instantiate`). That propagates to every importer and makes the package un-`require()`-able in Node. The only synchronous route is `new WebAssembly.Module(bytes)` + `new WebAssembly.Instance` on inlined bytes, which works in Node and in browsers within the sync size limit, but fails under CSP without `wasm-unsafe-eval` and on Cloudflare Workers.
- Therefore a hybrid compiler needs every Wasm island to have a JS implementation as well (the Dart "fallback pathway" at function granularity), selected at load time. This is only sound if numeric semantics are identical on both sides (B5).
- Base64 inlining costs about 33% size before compression, plus decode time; fine for kernels of a few KB (Vite does it automatically below `assetsInlineLimit`).
- Requiring Wasm GC in an island raises the baseline to roughly Safari 18.2+/26; an island restricted to linear memory or pure scalars (i32/i64/f64, no GC, no strings) runs on essentially every Wasm engine including Hermes's preview.

### Gaps
- Bun's Wasm import behaviour: docs URL 404'd, not sourced.
- Rolldown-native (non-Vite) Wasm handling not sourced; one undated crate README said native ESM integration was "not yet supported" in Rolldown, which the Vite 8 docs appear to supersede.
- Exact Chrome version/state of the sync compile limit in 2026, and of source phase imports in Chrome and Safari, unverified. MDN browser-compat-data path for `import source` was not located.
- Current Wasm behaviour under Lockdown Mode on iOS 26/27 unverified.
- Cloudflare's own page stating the runtime-compile prohibition was not found; only community evidence.

## B5. Can a fixed set of numeric types have identical semantics on JS and Wasm, so the compiler may place code on either side?

### Takeaway
Yes. Scala.js is the existence proof: its Wasm backend is documented as having the same semantics as the JS backend, and its primitives "work exactly as on the JVM" on both. The price is that the JS side pays for exactness (int32 coercions, a Long implementation, `fround`); languages that declined to pay (Dart, Gleam, OCaml) are exactly the ones whose backends disagree.

### Cited Findings
- Scala.js Wasm backend: "Its semantics are the same as Scala.js-on-JS, including JavaScript interoperability features, with one big limitation" (`@JSExport`, which Custom Descriptors lifts). — [Scala.js WebAssembly backend](https://www.scala-js.org/doc/project/webassembly.html)
- Scala.js primitives: identical to the JVM except float `toString` and value-based runtime type tests. — [Scala.js semantics](https://www.scala-js.org/doc/semantics.html)
- Scala.js makes some error conditions configurable "undefined behaviors" with `Fatal`/`Compliant`/`Unchecked` modes, defaulting to `Fatal` in development links; as of 1.21 these include `NullPointerException`, `StringIndexOutOfBoundsException` and `NegativeArraySizeException`. — [Scala.js semantics](https://www.scala-js.org/doc/semantics.html); [Scala.js 1.21.0](https://www.scala-js.org/news/2026/04/04/announcing-scalajs-1.21.0/)
- A Scala.js bug fixed in 1.20.1 shows the kind of detail that leaks: "`doubleToLongBits` can observe non-canonical NaN bit patterns" (#5208). — [Scala.js 1.20.1](https://www.scala-js.org/news/2025/09/06/announcing-scalajs-1.20.1/)
- Idris 2 states the same goal for its fixed-width types ("supposed to behave the same across all backends"). — [Idris 2 JavaScript backend docs](https://idris2.readthedocs.io/en/latest/backends/javascript.html)
- Dart is the counter-example: dart2js numbers differ from the VM while dart2wasm matches the spec, so the two web backends of one language disagree with each other. — [Dart: Numbers in Dart](https://dart.dev/resources/language/number-representation); [v8.dev: WasmGC porting](https://v8.dev/blog/wasm-gc-porting)
- For a JS-interoperable language the cross-backend constraint also covers representation, not just arithmetic: numbers "must appear as JS `number`s when seen by JavaScript code". — [js-primitive-builtins Overview](https://github.com/WebAssembly/js-primitive-builtins/blob/main/proposals/js-primitive-builtins/Overview.md)

### Inferences
A candidate type set whose semantics can be made bit-identical on both sides, with the implementation each side would use (my synthesis from the findings above, not a sourced design):

| Type | JS implementation | Wasm implementation | Risk |
|---|---|---|---|
| Int32 / UInt32 (wrapping or checked) | number with `| 0` / `>>> 0`, `Math.imul`; checked = compare double result to coerced result | i32 | none; cheapest everywhere |
| Float64 | number | f64 | NaN payload bits observable only via bit-cast; canonicalise there |
| Float32 | number with `Math.fround` | f32 | none since `fround` is universal |
| Int64 / UInt64 | BigInt + `asIntN/asUintN(64)` (fast on V8 only) or two-word pair (fast everywhere) | i64 | JS-side speed; boundary allocates if BigInt |
| Integer (unbounded) | number up to 2^53-1 then BigInt (Koka scheme), or BigInt throughout | no native support; call JS or ship a bignum | Wasm side is the weak one |
| "Int" as checked 53-bit | number with range check, crash on overflow | f64 or i64 with range check | identical semantics trivially; always a plain JS number |
| SIMD vectors | no JS equivalent (scalar fallback only) | v128; avoid relaxed SIMD (results are implementation-defined by design) | JS fallback is slow, not wrong |
| Decimal | library on BigInt | library; no native support | Wasm side weaker |

- Division by zero, shift counts >= width, float-to-int conversion of NaN/out-of-range, and `min_int / -1` are the places where JS operators and Wasm instructions differ by default (Wasm traps on integer divide by zero and on non-saturating truncation; JS yields NaN/Infinity/0). The language must define each and both backends must implement the definition, e.g. Wasm's saturating `trunc_sat` matches a defined clamp, and JS's `| 0` matches Wasm's `i32.wrap` of a truncated value only for in-range inputs.
- Given purity plus identical numeric semantics, placement becomes a pure optimisation the user cannot observe, which is also what makes a JS fallback for every island (B4) sound.
- The default `Int` choice drives everything: a checked 53-bit or 32-bit Int is free to place anywhere and is always a JS number; an unbounded Integer default pins general code to JS (where BigInt lives) and makes Wasm islands attractive only for explicitly sized types.

### Gaps
- No source states the full list of JS-vs-Wasm arithmetic edge-case differences in one place; the list above is from the two specs as I know them and was not re-read this session. It should be checked against the Wasm core spec numeric section and ECMA-262 before being relied on.
- No language was found that documents a formal "placement-independent semantics" guarantee for a per-function hybrid; Scala.js's guarantee is whole-program.
