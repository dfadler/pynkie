# JavaScript in 2026 narrows Pynkie's open choices

The JavaScript platform of December 2026 settles more of Pynkie's open questions than it leaves open: emit plain ES-module JavaScript with Pynkie values represented as ordinary JS values, state one ECMAScript edition as the floor, do tail-call elimination in the compiler, and treat WebAssembly as a possible second backend, never the first. The reasons are concrete. Only JavaScriptCore implements proper tail calls and the TC39 opt-in proposal is abandoned, so a loop-free language must make its own stack safety; every language with both a JS and a Wasm GC backend steers interop-heavy users to the JS one; and `require(esm)` is now stable on every maintained Node line, which removes any case for CommonJS output. Nothing TC39 has in flight will give Pynkie sum types, `match`, pipelines or structural equality: Records and Tuples was withdrawn, Composites is Stage 2, pattern matching is Stage 1, and Decorators fell back from Stage 3 to 2.7. The newly standard features that do matter (explicit resource management, `AbortSignal`, Temporal, iterator helpers, `Error.isError`) belong at the edges of Pynkie's runtime and standard library, not in its compiled core, and several are only two weeks old in Safari. The features the existing ADRs do not yet mention and that are worth designing around are the source-map Scopes proposal, `require(esm)` and import attributes, `Symbol.dispose` interop at the FFI boundary, `String.prototype.isWellFormed`, Node's `registerHooks` loader API and npm `exports` conditions. A real share of the evidence rests on a single dataset, on summarised fetches, or on the researchers' inference; the last section lists every such claim, and nothing here should enter an ADR without the check named beside it.

One correction to the brief before the detail: [Type system: inference, data types and type classes](https://github.com/dfadler/pynkie/issues/7) is closed and recorded as ADR 0003 (own type system, structural records, declared sum types, no `null`/`undefined`/`any`, type classes with higher-kinded types, sequencing syntax for any suitable type class). The findings below therefore bear on that decision's consequences, chiefly runtime representation and [Runtime cost of type classes in compiled JavaScript](https://github.com/dfadler/pynkie/issues/16), and not on the decision itself.

## Update: verification and benchmarks (2026-12-29)

After this report was written, 24 of its weak claims were re-read from primary sources ([verification.md](../research_notes/Current%20JavaScript%20for%20Pynkie%20design/verification.md)) and its three recommended benchmarks were run ([benchmarks](../research_notes/Current%20JavaScript%20for%20Pynkie%20design/benchmarks/)). Where this section and the text below disagree, this section is right.

### Corrections

- **TypeScript 7.1 is released** (2026-12-17) and ships a programmatic API (`typescript/sync`). Statements below that the API is "expected" or "does not exist yet" are out of date. Printing `.d.ts` from Pynkie's own types is still the cheapest route, but reading `.d.ts` through the checker is now possible.
- **JSPI in Node** arrived in 25.0.0 and was backported to 24.20.0, not first in 26. Firefox 153, Chrome 137 and Safari 27 are confirmed.
- **Node 27 will be LTS.** From Node 27, every release line is promoted to LTS; the schedule entry was not a misread.
- **`using` in Safari** is confirmed as 27.3 (2026-12-14), desktop and iOS.
- **`Error.isError` in stable Safari is still partial** (returns `false` for `DOMException`); it is ES2026 and not Baseline.
- **`--experimental-transform-types`** exists in Node 24 and was removed in Node 26. Node 26 adds a flag that allows `.ts` under `node_modules` only for private packages.
- **`require(esm)`** is non-experimental from 25.4.0 and 24.15.0, and still a release candidate in Node 22.
- **Vite's `handleHotUpdate` is not deprecated.** Vite's docs say deprecation is planned for a future major and advise not moving off it yet.
- **Late-2026 TC39 dates.** Composites and JSON.parse options were real agenda items in September and November. Pipeline and Module Declarations were only named in a housekeeping item; Pipeline's last real discussion was 2026-01-21. Async Context was last presented 2026-05-20, Extractors 2024-10-09, Pattern Matching 2023-09-26, Structs 2024-10-08. Stages are unchanged.
- **Decorators** moved from Stage 3 to 2.7 on 2026-05-19; the reasons are confirmed in the official notes.
- **Effect 4 bundle figures** are both real: 35.6 kB to 7.1 kB is a minimal program in the release post; about 70 kB to about 20 kB is a larger program in the beta post.
- **Source map scopes** resolution is on by default in Chrome 151 DevTools; the full UI is described for Chrome 157 and 158.

Still unsettled: minutes for the September and November 2026 TC39 meetings are unpublished, and Import Text's edition is not stated (Stage 4 reached at the November meeting).

### Benchmarks

Median of 9 runs, nanoseconds per operation, on one Apple M3 Pro. Micro-benchmarks with tiny bodies, so real programs will show smaller ratios. Deno was run but is an x86_64 build under emulation on this machine and is left out. Firefox and Safari were not measured.

| Case | Node 24.21 (V8 13.6) | Bun 1.3.9 (JavaScriptCore) |
|---|---|---|
| 3-bind effect block, nested closures | 23.3 | 23.4 |
| 3-bind effect block, generator | 177.5 | 112.3 |
| 3-bind effect block, hand-written state machine | 20.0 | 20.2 |
| 10-bind effect block, nested closures | 19.9 | 18.5 |
| 10-bind effect block, generator | 74.9 | 47.9 |
| Recursive effect loop, 100k steps, closures | 18.9 | 15.5 |
| Recursive effect loop, 100k steps, generators | 854.4 | 461.8 |
| Create record, class | 7.2 | 5.0 |
| Create record, class + `Object.freeze` | 24.4 | 52.0 |
| Read 3 fields, class | 1.1 | 2.4 |
| Read 3 fields, class + `Object.freeze` | 1.2 | 2.5 |
| Update via constructor, class | 2.4 | 4.5 |
| Update via constructor, class + `Object.freeze` | 23.0 | 47.3 |
| Mutual recursion, direct calls | 0.6 | 0.6 |
| Mutual recursion, merged into one loop | 0.4 | 0.5 |
| Mutual recursion, closure trampoline | 6.0 | 5.1 |
| Mutual recursion, bounce-record trampoline | 5.4 | 4.1 |
| Mutual recursion, bounce every 50 frames | 1.1 | 0.5 |

What they change:

- **Sequencing sugar:** nested closures are now the measured choice, not just the correct one. Generators cost 2.5 to 8 times more per bind and 30 to 45 times more in a recursive loop. A state machine gains about 15% over closures, too little to justify yet.
- **Freezing:** creation is 3 to 10 times slower and updates about 10 times slower; reads are unaffected. "Do not freeze by default" stands on evidence.
- **Stack safety:** a full trampoline costs about 10 times a direct call, but bouncing every 50 frames costs at most twice on V8 and nothing measurable on JavaScriptCore. Mutual-recursion safety is therefore cheap, which weakens the case for stopping at self-recursion only.

## Compile target: JavaScript wins on interop, and the compiler must supply the tail calls

This section maps to [Compile target and JavaScript interop](https://github.com/dfadler/pynkie/issues/8).

### No engine tail calls outside JavaScriptCore, and no path to them

**Only JavaScriptCore (Safari, Bun) implements ES2015 proper tail calls; V8 and SpiderMonkey do not** ([js_of_ocaml tail call docs](https://ocaml.org/p/js_of_ocaml/6.4.1/doc/tailcall.html)). The TC39 proposal for a syntactic opt-in is listed as abandoned and no other tail-call proposal exists ([tc39/proposals inactive list](https://github.com/tc39/proposals/blob/main/inactive-proposals.md)); the Firefox implementation bug is unassigned and its front-end dependency is WONTFIX ([Bugzilla 723959](https://bugzilla.mozilla.org/show_bug.cgi?id=723959)). The researchers confirmed the split locally: a million self and mutual tail calls throw `RangeError` on Node 24.21 and Deno 2.9.7 and complete on Bun 1.3.9. That measurement has no external source; it is one machine, default flags.

The practical trap is that code which is stack-safe only because of engine tail calls passes on Bun and Safari and overflows on Node and Chrome. Stack limits are byte-based and vary widely: the same local run measured roughly **10,400 trivial frames on Node 24 and 53,200 on Bun**, falling to about 5,700 and 31,900 for a five-argument function, against V8's default `--stack-size=984` kB. A naive `map` over a 10,000-element list will overflow on Node with realistic frames (researchers' inference from those numbers).

Existing compilers fall into three tiers. Most turn self tail calls into loops and nothing else (Elm, PureScript's `purs`, Gleam, Kotlin `tailrec`, Scala `@tailrec`). js_of_ocaml adds a trampoline for mutual recursion that bounces only every `tc_depth` calls (default 50) and leaves other tail calls unoptimised; full tail-call elimination needs its CPS mode, which "has a performance cost" ([js_of_ocaml tail call docs](https://ocaml.org/p/js_of_ocaml/6.4.1/doc/tailcall.html)). purs-backend-optimizer extends elimination to mutually recursive binding groups and reports 25-35% runtime improvement over `purs` ([purescript-backend-optimizer README](https://github.com/aristanetworks/purescript-backend-optimizer)). No surveyed compiler makes deep non-tail recursion stack-safe automatically; they rely on stack-safe library functions or on tail recursion modulo cons ([OCaml manual](https://ocaml.org/manual/tail_mod_cons.html)).

**What this implies.** Because Pynkie has no loops, self-tail-call-to-loop is the floor, the standard library must be stack-safe by construction, and effectful recursion can be made stack-safe once, inside the `Effect` interpreter loop. **Left to the maintainer:** whether to stop at tier one, add mutual-recursion elimination (the js_of_ocaml bounded trampoline is the cheapest documented scheme), or adopt tail recursion modulo cons so that naive `map` is safe; and whether the language *guarantees* tail calls or only promises them for self-recursion. No per-call trampoline overhead figure was found for any compiler, so that choice needs a benchmark.

### WebAssembly gives guaranteed tail calls and taxes every npm call

Wasm 3.0 (released 2025-09-17) includes garbage collection, typed references, tail calls and exception handling, and ships in every major browser ([Wasm 3.0 announcement](https://webassembly.org/news/2025-09-17-wasm-3.0/)). Tail calls work for static and dynamic callees, which is the one clear technical advantage over JS for a loop-free language. Against that, the projects with both backends are blunt. Scala.js says applications relying heavily on JS interop may be "(significantly) slower" on Wasm, that JavaScript cannot call exported Scala methods, and that its Wasm output is about twice the size of its JS output in `fullLink` mode, while compute-bound code runs 30% faster ([Scala.js Wasm docs](https://www.scala-js.org/doc/project/webassembly.html)). wasm_of_ocaml still emits a `.js` loader, loads asynchronously, needs Binaryen, and uses JSPI for effects, with CPS as the default alternative because stack switching is flag-only ([wasm_of_ocaml since 6.1](https://ocaml.org/backstage/2026-04-16-wasm-of-ocaml-what-changed-since-6-1)). Every mature Wasm GC language except Hoot and MoonBit keeps its JS backend, and each added Wasm years after JS (researchers' inference from the survey).

**What this implies.** For a language whose value is calling npm libraries, JavaScript is the primary target. Keeping the compiler's intermediate representation free of JS-specific assumptions preserves a later Wasm backend at no cost now. **Left to the maintainer:** only whether to record "Wasm is out of scope for the first compiler" explicitly. JSPI and stack switching matter only if that door is reopened; note that JSPI's Firefox version is disputed (see the last section).

### State the floor as an ECMAScript edition, and separate syntax from built-ins

Every surveyed compiler states its baseline as an ECMAScript edition, none as browser versions or Node LTS lines. Gleam's is one sentence, "ECMAScript 2022 or higher", with down-levelling delegated to a bundler ([Gleam compatibility reference](https://gleam.run/documentation/compatibility-reference/)). TypeScript 7 removed ES5, defaults `target` to the latest stable edition (`es2026` in 7.1), and separates emitted syntax (`target`) from assumed globals (`lib`) ([TSConfig target](https://www.typescriptlang.org/tsconfig/target.html)). Kotlin/JS shows the cost of an old default: generators and `BigInt` sit behind opt-in targets ([Kotlin/JS project setup](https://kotlinlang.org/docs/js-project-setup.html)).

The Node lines decide what a floor means in practice. Node 22 is Maintenance LTS until 2027-04-30, Node 24 until 2028-04-30, and Node 26 has been Active LTS since 2026-10-28 ([Node release schedule](https://github.com/nodejs/Release/blob/main/schedule.json)).

| Built-in or syntax | Node 22 | Node 24 | Node 26 | Last browser to ship |
|---|---|---|---|---|
| Iterator helpers, Set methods, `Array.fromAsync`, import attributes | yes | yes | yes | Safari 18.4 (2025-03-31) for iterator helpers |
| `Promise.try`, RegExp modifiers | no | yes | yes | Safari 26 for modifiers |
| `using`, `DisposableStack`, Float16Array | no | yes | yes | Safari 27.3 (2026-12-14) for `using` |
| `Error.isError` | no | 24.3+ | yes | Safari partial only; not Baseline |
| Uint8Array base64 | no | no | yes | Chrome 140 |
| Temporal, `Iterator.concat`, `Map.getOrInsert` | no | no | yes | Safari 27.3 for Temporal |
| `Math.sumPrecise`, `Iterator.zip`/`includes`/`join` | no | no | no | Safari 27.3 for zip/includes/join |

Versions are from `@mdn/browser-compat-data` v8.1.14 and release dates from the `web-features` dataset ([BCD](https://github.com/mdn/browser-compat-data/tree/main/javascript); [web-features](https://github.com/web-platform-dx/web-features)), with Node 26's contents confirmed by its release post ([Node.js v26.0.0](https://nodejs.org/en/blog/release/v26.0.0)). Baseline's "widely available" label is defined for browsers only and says nothing about Node: `Math.sumPrecise` is Baseline newly available and absent from every Node release, while `using` has been in Node 24 since 2025 and in Safari for two weeks.

**What this implies.** Pynkie needs two statements: which syntax the compiler emits, and which globals its runtime and standard library call. Since no compiler exists yet and Node 22 leaves support in April 2027, the oldest supported Node at any plausible first release is Node 24, which makes "ES2025 syntax and built-ins, anything newer feature-detected by the runtime" a defensible floor (the report's inference, not a finding). **Left to the maintainer:** the edition itself, whether to offer a version knob at all (Gleam offers none), and whether the floor tracks Node LTS or a fixed edition.

### Emit ESM only, never top-level await, and print `.d.ts` from Pynkie's own types

`require(esm)` has been unflagged since Node 22.12 and 20.19 and is "no longer experimental" in 25.4; it requires a fully synchronous graph, and top-level await anywhere throws `ERR_REQUIRE_ASYNC_MODULE` ([Node.js modules docs](https://nodejs.org/api/modules.html)). PureScript has emitted ES modules only since 0.15 ([PureScript 0.15 announcement](https://discourse.purescript.org/t/purescript-v0-15-0-released/2989)). So ESM-only output is consumable from CommonJS provided module initialisation never awaits, which fits effects-as-values: module evaluation can be pure, and every emitted module can be marked side-effect-free for bundlers (researchers' inference).

On types, Gleam prints one `.d.ts` per module straight from its compiler ([Gleam v0.22](https://gleam.run/news/gleam-v0.22-released/)). TypeScript 7.0 "does not ship with an API"; a new, different one is expected in 7.1, and embedders stay on the 6.0 API meanwhile ([Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)). The alternative of emitting TypeScript is real but narrower than it looks: Node strips erasable TypeScript natively and stably since 24.12, but "refuses to handle TypeScript files inside folders under a `node_modules` path", ignores `tsconfig.json`, and rejects enums, decorators and `.tsx` ([Node.js TypeScript docs](https://nodejs.org/api/typescript.html)). Anything published to npm still needs `.js` plus `.d.ts`. If TypeScript is emitted with every export annotated, Oxc can produce declarations without the TypeScript compiler ([Oxc isolated declarations](https://oxc.rs/docs/guide/usage/transformer/isolated-declarations)).

**What this implies.** Emit JavaScript and print declarations from Pynkie's own typed tree; it has no dependency on any TypeScript version, and the TypeScript 7 API gap is a concrete reason not to build on the compiler API in 2026-2027. **Left to the maintainer:** how Pynkie types with no TypeScript equivalent (higher-kinded types, type-class constraints, nominal sum types) appear in `.d.ts`, since declarations can be faithful only for the subset meant for JS callers; and whether TypeScript output is offered at all for JSR, which accepts only JS/TS ESM ([JSR publishing docs](https://jsr.io/docs/publishing-packages)).

## ADR 0003's types need their own equality, hashing and data layout

This section maps to the consequences of [Type system: inference, data types and type classes](https://github.com/dfadler/pynkie/issues/7) and to [Runtime cost of type classes in compiled JavaScript](https://github.com/dfadler/pynkie/issues/16), and it feeds the interop half of [Compile target and JavaScript interop](https://github.com/dfadler/pynkie/issues/8).

### JavaScript will not supply structural equality

Records and Tuples is inactive, "Subsumed by Composites" ([tc39/proposals inactive list](https://github.com/tc39/proposals/blob/main/inactive-proposals.md)), withdrawn because browsers would not accept a slower `===` ([Igalia, April 2025 plenary](https://blogs.igalia.com/compilers/2025/05/20/summary-of-the-april-2025-tc39-plenary/)). Its successor, Composites, is Stage 2. Its October 2026 draft makes a composite an **interned, frozen, null-prototype object**, so `Composite({a:1}) === Composite({a:1})` with no change to `Map`, `Set` or the equality operators ([Composites spec draft](https://tc39.es/proposal-composites)). It is shallowly immutable, has no tuples, interns per realm, cannot be held weakly, costs more to create the more keys it has, and its README says "Expect changes" ([proposal-composites README](https://github.com/tc39/proposal-composites)). Structs is Stage 2, last presented October 2024, with writable fields; Immutable ArrayBuffers and JSON.parse options (`freeze`) are Stage 2.7 ([tc39/proposals](https://github.com/tc39/proposals/blob/main/README.md)).

Every surveyed language therefore ships its own equality. Elm's generic `_Utils_eq` crashes when asked to compare functions ([elm/core Utils.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/Utils.js)); Gleam's `isEqual` compares functions by reference and has no cycle detection ([Gleam prelude](https://raw.githubusercontent.com/gleam-lang/gleam/main/compiler-core/templates/prelude.mjs)); PureScript passes a type-class dictionary as an extra first argument ([PureScript by Example, ch. 10](https://book.purescript.org/chapter10.html)). Native `Map` and `Set` compare object keys by reference, so each language also ships its own map: Elm a red-black tree over `comparable` keys, Gleam a CHAMP trie with its own hashing ([gleam stdlib dict.mjs](https://raw.githubusercontent.com/gleam-lang/stdlib/main/src/dict.mjs)). Immutable.js took hash-collision denial-of-service advisories in 2026 ([immutable-js releases](https://github.com/immutable-js/immutable-js/releases)).

**What this implies.** ADR 0003 already chose the PureScript side of this fork: equality and ordering are type-class instances, derived on request, so the checker rejects equality on functions at compile time and no generic deep walk is needed. Two consequences follow that the ADRs do not yet state (the report's inference). First, a hash-based `Map` needs a hashing class beside equality, or the standard library takes Elm's route of ordered trees keyed on the ordering class. Second, any tree or trie collection needs a collection-specific equality instance, because two equal trees can differ in shape. **Left to the maintainer:** ordered tree or hashed trie for the default dictionary, whether hashing is seeded against collision attacks, and whether to leave room for Composites as an opt-in key representation later. Do not design around Composites now.

### Lay out records and variants for engine shapes, and do not freeze by default

Engines key property access on an object's shape, fixed by its keys and the order they were added; `{x, y}` and `{y, x}` differ ([Shapes and Inline Caches](https://mathiasbynens.be/notes/shapes-ics)). V8 also tracks a per-field representation that only widens (Smi to Double to HeapObject), and generalising it deoptimises dependent code ([V8 fields and elements kinds](https://chromium.googlesource.com/v8/v8.git/+/main/docs/objects/fields-and-elements.md)). No surveyed compiler freezes ordinary records or variants; ReScript freezes only a singleton marker ([ReScript Primitive_option](https://raw.githubusercontent.com/rescript-lang/rescript/master/packages/@rescript/runtime/Primitive_option.res)). The researchers found **no measurement of `Object.freeze` cost newer than 2019**, and the old ones disagree.

The surveyed representations split into plain JS data that TypeScript reads directly and private shapes that need bindings. ReScript is the closest to TypeScript discriminated unions: payload-less constructors are strings, payload constructors are objects with a `TAG` field, and `@tag("kind")` renames the discriminant ([ReScript variant docs](https://rescript-lang.org/docs/manual/variant)). PureScript's constructor classes are explicitly "not public APIs" ([PureScript by Example, ch. 10](https://book.purescript.org/chapter10.html)), and Elm's shapes differ between debug and optimised builds ([elm/core Utils.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/Utils.js)), which rules out a stable JS-facing layout.

**What this implies.** Construct each variant through one code path with the tag first; read the tag and branch before touching payload fields. For ADR 0003's structural records, a canonical field order (sorted keys, as Composites itself stores them) keeps equal record types in one shape regardless of how the source wrote them; functions polymorphic over "any record with these fields" will still see several shapes at one access site (the report's inference from the shape model, unmeasured). Freeze at the export boundary or in a debug mode, if at all, and benchmark first. **Left to the maintainer:** whether the variant layout is a public, TypeScript-readable contract (ReScript-style string tag under a fixed key) or private with generated accessors (Gleam ships `Result$isOk`-style helpers); whether functions are curried at runtime, which PureScript pays for with `Fn2`/`runFn2` wrappers at every export; and how dictionaries from type classes appear to JS callers.

### Optional values, numbers and strings each force a boundary rule

ReScript erases options (`Some(5)` is `5`, `None` is `undefined`) and Fable does the same with `null`; both need a boxed marker for nested options and a runtime check in polymorphic code ([ReScript null/undefined/option](https://rescript-lang.org/docs/manual/null-undefined-option); [Fable compatibility](https://fable.io/docs/javascript/compatibility.html)). Elm, PureScript and Gleam keep the optional as a real tagged value and convert at every boundary. Unit compiles to `undefined` in ReScript, Gleam and Kotlin, which lets `() => void` callbacks interoperate unwrapped.

For integers there are three implemented strategies. PureScript wraps to 32 bits with `| 0` on every add and multiply and defines division by zero as 0 ([purescript-prelude Semiring.js](https://raw.githubusercontent.com/purescript/purescript-prelude/master/src/Data/Semiring.js); [EuclideanRing.js](https://raw.githubusercontent.com/purescript/purescript-prelude/master/src/Data/EuclideanRing.js)). Gleam uses unchecked doubles on JS and also defines division by zero as zero ([Gleam language tour](https://tour.gleam.run/everything/)). Fable and Kotlin reserve `BigInt` for 64-bit types. No current benchmark supports `BigInt` as a default `Int`, and Decimal is Stage 1 ([tc39 stage 1 proposals](https://github.com/tc39/proposals/blob/main/stage-1-proposals.md)).

Every surveyed language keeps the JS string. Gleam defines `length` as grapheme clusters in linear time with a separate constant-time code-unit size ([gleam stdlib string.gleam](https://raw.githubusercontent.com/gleam-lang/stdlib/main/src/gleam/string.gleam)). Lone surrogates can enter from JS; `isWellFormed`/`toWellFormed` have been standard since ES2024, while code-point string comparison is still Stage 1 ([tc39 finished proposals](https://github.com/tc39/proposals/blob/main/finished-proposals.md)).

**Left to the maintainer**, since each is a genuine fork with shipped precedent on both sides: whether the optional type is erased (free `T | undefined` for TypeScript, special nested case) or tagged (uniform, conversion at boundaries), and if erased whether absence is `undefined` or `null`; whether `Int` is 32-bit wrapping or an unchecked double, and what integer division by zero does given that pure code cannot throw; and what `String` length and `Char` mean. The report's inference on one point: with unchecked doubles, `1` and `1.0` are indistinguishable at runtime, which only matters if equality or hashing is generic. Under ADR 0003 they are type-directed, so that hazard does not arise.

## The Effect runtime is an interpreter loop, and new JavaScript features belong at its edges

This section maps to ADR 0002's "small runtime", to the FFI half of [Compile target and JavaScript interop](https://github.com/dfadler/pynkie/issues/8), to the sequencing sugar in [Syntax feel: the same programs in candidate syntaxes](https://github.com/dfadler/pynkie/issues/10), and to the unspecified standard library.

### Three runtimes converge on one recipe

Elm's scheduler, PureScript's Aff and Effect 3 all represent effects as tagged plain objects run by an iterative loop with a heap-allocated continuation stack; only an async node returns control to the host ([elm/core Scheduler.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/Scheduler.js); [purescript-aff Aff.js](https://raw.githubusercontent.com/purescript-contrib/purescript-aff/main/src/Effect/Aff.js); [effect 3.21.2 fiberRuntime.ts](https://cdn.jsdelivr.net/npm/effect@3.21.2/src/internal/fiberRuntime.ts)). All three run synchronous steps inline and leave the loop only at an async boundary, which is exactly ADR 0002's single type. Elm's version is the minimum and is not a model for robustness: it has no finalizers and no `try`/`finally` around the drain, so a thrown kernel exception can wedge it. Aff adds bracket with interruption masking. Effect 3 adds a per-fiber operation budget; Effect 4 documents a default of 2048 operations before yielding and a replaceable scheduler, recommending a synchronous one on Cloudflare Workers because request-owned timers can be discarded ([Effect v4 Scheduler API](https://www.effect.website/docs/v4/api/effect/Scheduler)). Gleam's promise-based design is simpler but a bare promise is eager, uncancellable and always async, so it cannot carry ADR 0002's contract.

**What this implies.** Tagged objects, an iterative loop, a heap continuation stack, a re-entrancy-guarded run queue, an operation budget and an injectable host-yield function are the low-risk default. Even with no `throw` in pure code, the drain needs `try`/`finally` because foreign code throws. **Left to the maintainer:** whether a forked fiber starts synchronously or deferred (Aff exposes a flag; the ordering is observable), what a "run synchronously" entry point does on meeting an async node, and what a JS caller receives (always a promise is simplest). No independent benchmark compares interpreter, generator and promise designs; the only numbers are the Effect team's own.

### Generators are the wrong target for ADR 0003's sequencing syntax

Effect drives `Effect.gen` from inside its interpreter by calling `iterator.next(value)` in a loop ([effect 3.21.2 fiberRuntime.ts](https://cdn.jsdelivr.net/npm/effect@3.21.2/src/internal/fiberRuntime.ts)), and its documentation records the friction: `yield*` in place of `await`, and an explicit `return yield*` after a failure for narrowing ([Effect docs: Using Generators](https://effect.website/docs/getting-started/using-generators/)). A generator object cannot be cloned or rewound, so "the rest of the generator" resumes once. The notes state that from the researchers' memory of the language semantics, not from a fetched source. ADR 0003 says the sequencing syntax works for any type with the right type class, which includes lists and parsers whose bind calls the continuation many times.

**What this implies.** Compile sequencing sugar to nested bind closures, which is correct for every instance and is what PureScript and Elm emit. A per-block state machine or a generator is an optimisation to consider only for `Effect` and only after measuring. **Left to the maintainer:** nothing on correctness; the open question is whether readable stepping in a debugger is worth a second code path for `Effect`, which the Scopes work in the tooling section may make unnecessary.

### `using`, `AbortSignal` and AsyncContext are boundary adapters

Explicit resource management is Stage 4 for ES2027 ([tc39 finished proposals](https://github.com/tc39/proposals/blob/main/finished-proposals.md)). Disposal runs in reverse declaration order, every resource is disposed even if an earlier disposal throws, and failures chain through `SuppressedError` as a linked list with the newest error outermost ([proposal README](https://github.com/tc39/proposal-explicit-resource-management)). It is lexical and exception-driven: disposers receive no exit reason, there is no interruption masking, and a fiber interrupted while suspended is not exiting a block. Aff's bracket, by contrast, chooses the release handler by outcome and runs it masked. `AbortSignal` is Baseline widely available but cannot express masking or "wait for the finalizers" ([MDN: AbortSignal](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal)); Effect passes one to its async callback as an adapter for cancellable APIs, not as its own mechanism ([Effect docs: Creating Effects](https://effect.website/docs/getting-started/creating-effects/)). There is still no language-level cancellation. AsyncContext is a Stage 2 draft dated 2026-12-10 with web integration still being specified ([AsyncContext spec draft](https://tc39.es/proposal-async-context/)).

**What this implies** (researchers' inference, which this report adopts). Keep scopes, finalizers, interruption and context inside the runtime's own data structures and do not emit `using` in compiled code. Use the JS features in four places: acquire a JS value that has `Symbol.dispose` or `Symbol.asyncDispose` into the current Pynkie scope; let a running Pynkie scope implement `Symbol.asyncDispose` so JS callers can write `await using`; create one `AbortController` lazily per foreign async call and accept an incoming signal to interrupt the root fiber; and provide one hook that runs a foreign call inside host context, bound to `AsyncLocalStorage` where it exists. Given that `using` reached Safari on 2026-12-14, feature-detect `Symbol.dispose` and never require the syntax. **Left to the maintainer:** whether resource scopes are first-class values in the language surface, and whether interruption is a third outcome visible in types or only in the runtime.

### The FFI declaration states the failure contract

Effect's foreign constructors encode four contracts: `sync` must not throw (a throw is a defect), `try` maps a throw to a typed failure, `promise` must not reject, `tryPromise` maps rejection to a typed failure ([Effect docs: Creating Effects](https://effect.website/docs/getting-started/creating-effects/)). Typed failures live in the type; defects do not but are recorded ([Effect docs: Two Error Types](https://effect.website/docs/error-management/two-error-types/)). Aff has one untyped channel; Elm's scheduler has no `try`/`catch` at all. `Promise.try` is Baseline newly available since January 2025; **`Error.isError` is not Baseline**, with Safari support partial per one dataset and absent per another ([web-features](https://github.com/web-platform-dx/web-features); [caniuse](https://caniuse.com/wf-is-error)).

**What this implies.** Pynkie's FFI declaration is where an author states "cannot throw", "throws, decoded to failure type E", "returns a promise that cannot reject" or "returns a promise, rejection decoded to E"; the runtime wraps every foreign call in `try`/`catch` regardless, because the compiler cannot check the claim. A fiber's result is then failure, defect or interruption, and an Effect exported to JS surfaces as a promise that rejects with a wrapper distinguishing the three. `Error.isError` gets an `instanceof` fallback. **Left to the maintainer:** whether defects are recoverable in the language or only reported, and the exact FFI syntax, which is one of the sample programs in [Syntax feel: the same programs in candidate syntaxes](https://github.com/dfadler/pynkie/issues/10).

### Standard library: build streams and collections natively, lean on Temporal with care

Async iterator helpers are Stage 2 with a draft from June 2024 and no intent to ship ([proposal-async-iterator-helpers](https://github.com/tc39/proposal-async-iterator-helpers)); Observable ships only in Chromium ([web-features explorer: observable](https://web-platform-dx.github.io/web-features-explorer/features/observable/)); shared structs are stalled at Stage 2, so immutability buys safe copying across workers but not sharing. A Pynkie stream therefore belongs inside the language over `Effect`, with async iterators and Web Streams as conversion targets (researchers' inference). Persistent collections remain library code everywhere: Elm ships a 32-way tree array, Gleam a CHAMP dictionary with private transient updates for bulk construction; ES2023's `toSorted`/`with` and the iterator helpers are copy-on-write conveniences, not persistent structures.

Temporal is Stage 4 for ES2027 and its types are immutable values, a natural fit. It is native in Firefox 139, Chrome 144, Safari 27.3 and Node 26, and **absent from Node 22 and 24** ([BCD Temporal](https://github.com/mdn/browser-compat-data/blob/main/javascript/builtins/Temporal.json)). The smallest polyfill reports 19.1 kB min+gzip against 52.1 kB for the reference one, by its own author's account ([temporal-polyfill README](https://unpkg.com/temporal-polyfill/README.md)).

**Left to the maintainer:** linked list or JS array as the default sequence (Elm and Gleam chose lists and must convert to sort; ReScript and PureScript chose arrays); whether a date and time module is built on Temporal's model now with an optional polyfill import, or deferred until Node 24 leaves support in April 2028; and whether parallelism is in scope at all for a first version, where single-threaded fibers with worker offload as an FFI effect is the realistic model.

## Syntax: nothing from TC39 will arrive in time, and four tokens mislead

This section maps to [Syntax feel: the same programs in candidate syntaxes](https://github.com/dfadler/pynkie/issues/10).

None of the functional-syntax proposals is past Stage 2. Pattern matching, enums, partial application and `do` expressions are Stage 1; extractors, pipeline, `throw` expressions and `void` discard bindings are Stage 2; type annotations are Stage 1 and last presented in September 2023 ([tc39/proposals](https://github.com/tc39/proposals/blob/main/README.md); [stage 1 list](https://github.com/tc39/proposals/blob/main/stage-1-proposals.md)). Decorators and Decorator Metadata are listed at **Stage 2.7 after four years at Stage 3**; the stated reasons (thin test262 coverage, no shipping engine, no active champion) come from one secondary meeting summary ([petamoriken, 2026-05 meeting](https://scrapbox.io/petamoriken/2026-05_%E3%81%AE_TC39_meeting)). TypeScript adds no expression syntax of its own: its design goals say "Avoid adding expression-level syntax" ([TypeScript design goals](https://raw.githubusercontent.com/wiki/microsoft/TypeScript/TypeScript-Design-Goals.md)), and `--erasableSyntaxOnly` rejects `enum` and namespaces ([TypeScript 5.8 notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html)). JavaScript's sum-type story is a three-proposal chain (enums, extractors, pattern matching) with no presentation since April 2025. That supports ADR 0001 and means Pynkie's syntax should be chosen for readers, not for alignment with a moving target.

The shipped precedents disagree with TC39's drafts in instructive ways.

| Construct | TC39 draft | Shipped in JS-adjacent languages | Risk for a TypeScript reader |
|---|---|---|---|
| Match arms | `match (x) { when p: e; default: e; }` | Flow `match (x) { p => e, }`; Gleam `case x { p -> e }`; ReScript `switch x { \| p => e }` | Two incompatible `match` shapes already exist |
| Bindings in patterns | Bare identifier compares; binding needs `let`/`const` | Flow requires `const`; Gleam and ReScript bind lowercase names and capitalise constructors | Opposite defaults; capitalised constructors avoid the keyword |
| Pipe | `x \|> f(%)`, topic token unsettled | Gleam `x \|> f(a)` inserts first argument; Civet `x \|> f` applies; ReScript uses `->` and deprecates `\|>` | Three meanings for one glyph |
| `enum` | Frozen object of primitive constants, mandatory initialisers; ADT form only a "future direction" | Flow `enum Status {Active, Paused, Off}` | Reads as constants, not a sum type |
| `\|` in a type | n/a | TypeScript: untagged union of existing types; ReScript: declares new constructors | Reader assumes right-hand names already exist |
| Discard | `void` | `_` in Flow, Gleam | `_` is an ordinary identifier in JS |
| Effect sequencing | `do { }` (Stage 1, last presented 2021) | Gleam `use x <- f()`; ReScript experimental `let?`; `Effect.gen` with `yield*` | `use` sits one letter from JS `using` |

Sources: [pattern matching README](https://raw.githubusercontent.com/tc39/proposal-pattern-matching/main/README.md); [Flow match docs](https://flow.org/en/docs/match/); [Gleam language tour](https://tour.gleam.run/everything/); [ReScript 12 release](https://rescript-lang.org/blog/release-12-0-0); [Civet reference](https://civet.dev/reference); [pipeline README](https://raw.githubusercontent.com/tc39/proposal-pipeline-operator/main/README.md); [enum README](https://raw.githubusercontent.com/tc39/proposal-enum/main/README.md); [discard bindings README](https://raw.githubusercontent.com/tc39/proposal-discard-binding/main/README.md).

**What this implies.** The candidate syntaxes for the four sample programs should be written knowing that `|>`, `match`, `enum` and `|` in type position each carry a meaning a TypeScript developer will assume. The researchers' analysis, which is inference with no user research behind it, favours constructor-call declarations in the Gleam style (`Circle(radius: Float)`) to signal "new constructor", `=>` arms as the most readable at first sight, and keeping `let`, `=`, `async`/`await` and `throw` out of positions where their JS evaluation rules would be assumed. F#-style pipes failed at TC39 twice and Hack pipes have been at Stage 2 since 2021 with no settled topic token, so the chance of a future collision with any `|>` semantics is low but real; ReScript's different glyph is the precedent for avoiding it. **Left to the maintainer:** all of it. This is the decision where the findings constrain least. The one firm input is negative: do not wait for, or bend the grammar toward, any Stage 1 or Stage 2 proposal. `#{ }` is not safe to claim either, since Composites names it as a possible follow-on.

## Modules, distribution and tooling, and what they say about the compiler's language

This section maps to the unspecified module system, CLI and distribution, and tooling areas, and to [Implementation language for the compiler](https://github.com/dfadler/pynkie/issues/9).

### One source module to one ES module

Import attributes and JSON modules are ES2025 and stable in Node; `import defer` and source-phase imports are Stage 3 with no browser shipping `import defer` ([Node.js ESM docs](https://nodejs.org/api/esm.html); [tc39/proposals](https://github.com/tc39/proposals/blob/main/README.md)). Vite 8 is Rolldown-based and a Rollup-shaped `transform` hook returning `{ code, map }` still covers Vite, Rolldown and Rollup ([Vite plugin API](https://vite.dev/guide/api-plugin)). Rolldown runs its own TypeScript transform after plugin hooks and rejects source maps that Rollup tolerates ([Rolldown plugin API](https://rolldown.rs/apis/plugin-api)). Node's recommended customisation API is the synchronous `module.registerHooks()`, at stability 1.2 ([Node.js module docs](https://nodejs.org/api/module.html)). Civet covers the bundler matrix with one unplugin package plus a Node loader ([Civet integrations](https://civet.dev/integrations)).

**What this implies.** A Pynkie data import should map to import attributes. If each source file compiles to one ES module with no cross-module compile-time state, a per-file `transform` plugin and Vite's hot reload follow almost for free; whole-program emit makes both much harder. That collides directly with [Runtime cost of type classes in compiled JavaScript](https://github.com/dfadler/pynkie/issues/16): removing dictionary overhead by specialising across modules is whole-program work (the report's inference). **Left to the maintainer:** whether development builds are per-file with dictionaries passed and release builds whole-program and specialised, or whether one mode serves both.

### Ship libraries as compiled ESM on npm; ship the compiler as per-platform binaries or as JavaScript

npm places no restriction on file types but Node executes only JavaScript from `node_modules`; JSR is "designed for ESM only" and takes only JS and TS ([JSR: Why JSR](https://jsr.io/docs/why)). npm trusted publishing generates provenance automatically from GitHub Actions and GitLab and needs npm CLI 11.5.1 and Node 22.14 or later ([npm trusted publishers](https://docs.npmjs.com/trusted-publishers)). ReScript 12 distributes its compiler as platform-specific npm packages such as `@rescript/linux-x64` ([ReScript 12 release](https://rescript-lang.org/blog/release-12-0-0)); Elm's npm package is an installer that downloads a binary ([elm on npm](https://npmjs.com/package/elm)); Gleam's compiler is Rust with a third-party npm wrapper around a Wasm build ([Gleam FAQ](https://gleam.run/frequently-asked-questions/)).

**What this implies.** Pynkie libraries travel as npm packages of compiled `.js` plus `.d.ts`. If Pynkie-to-Pynkie dependencies also travel through npm, the package needs a way to locate interface or source files, and a custom `exports` condition does that with no registry cooperation (researchers' inference). **Left to the maintainer:** npm as the only registry (ReScript's route, compiling dependency sources from `node_modules`) or a Pynkie registry compiling from source (Gleam and Elm).

For [Implementation language for the compiler](https://github.com/dfadler/pynkie/issues/9) the notes contain no direct research; what follows is the report's inference from the distribution and tooling findings. A native-language compiler means maintaining a per-platform package matrix plus a Wasm build for a browser playground. A compiler written in TypeScript or JavaScript installs as an ordinary npm dependency, runs in the playground unchanged, and can be called in-process by the bundler plugin and the Node loader, which is the per-file path above; it must still be published as `.js`, since Node will not strip types under `node_modules`. TypeScript's own move to Go bought 7.7x to 11.9x faster builds ([Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)), so the performance ceiling of a JS-hosted compiler is a known cost. The notes found no source showing that Oxc or Biome accept foreign grammars, so parser reuse should not be assumed in either language. **Left to the maintainer:** the choice itself, weighing fluency and self-hosting, which the JS findings do not touch.

### Emit source-map scopes, the one tooling feature built for languages like this

ECMA-426 is a published standard (first edition December 2024) ([ECMA-426](https://ecma-international.org/publications-and-standards/standards/ecma-426)). Its Scopes proposal, at stage 3 of the source-map group's process, encodes original scopes, variable bindings, hidden generated ranges and inlined call sites in one `scopes` field ([ecma426 scopes proposal](https://raw.githubusercontent.com/tc39/ecma426/main/proposals/scopes.md)). Chrome DevTools for Chrome 157-158 uses it to show original names in the Scope view and stack traces and to step logically over inlined and outlined functions ([New in DevTools, December 2026](https://developer.chrome.com/blog/new-in-devtools-december-2026)), and a codec is published ([source-map-scopes-codec](https://jsr.io/@chrome-devtools/source-map-scopes-codec/0.9.0/README.md)).

**What this implies.** This is the feature most worth designing for that no ADR mentions. A compiler knows its own scopes exactly, so it can hide curried wrappers, bind closures and interpreter frames from stack traces and show Pynkie names, which removes much of the debugging argument for generator output. Emit standard v3 mappings from the first day and shape runtime calls so they can be marked as hidden ranges. Editor support means a self-built language server, formatter and linter, the Gleam route, because Pynkie's types are not TypeScript's and the TypeScript 7 embedding API does not exist yet. **Left to the maintainer:** sequencing. Whether bundlers preserve the `scopes` field, and whether Firefox and Safari read it, was not established.

## What is unverified, conflicting or inferred

Three caveats apply to everything above. Nearly every page was read through a summarising fetch, so quoted wording and individual table cells need re-opening before they are copied into an ADR. Engine version numbers come from one dataset, `@mdn/browser-compat-data`, not from the engines' release notes. And the engine-optimisation sources are from 2017-2019. The specific conflicts and gaps follow.

| Claim | What the notes say | Status | Smallest check |
|---|---|---|---|
| First Safari with `using` | BCD and caniuse say 27.3 (2026-12-14); WebKit lists full support in Technology Preview 250; one secondary article said no stable timeline; one search summary said desktop 26.4 but not iOS. MDN still labels `DisposableStack` limited availability while the web-features dataset says Baseline newly available | Conflicting; 27.3 has the two strongest sources | Safari 26.x/27.x release notes |
| Firefox version for JSPI | Wasm features table and Bugzilla target milestone say 153, but the bug still shows a behind-pref flag; v8.dev says 139; Scala.js docs say 143 Nightly | Conflicting | [Bugzilla 2044809](https://bugzilla.mozilla.org/show_bug.cgi?id=2044809) and Firefox 153 release notes |
| Effect 4 bundle size | InfoQ relays 35.6 kB to 7.1 kB; the Effect beta post says about 70 kB to about 20 kB. All Effect 4 performance figures are vendor-measured | Conflicting, unreproduced; not relied on here | Effect 4.0 release post |
| Late-2026 "last presented" dates | 2026-09, 2026-10 and 2026-12 dates in tc39/proposals for Composites, Pipeline, Module Declarations, JSON.parse options, Collection Normalization, Amount and others have no linked notes | Unverified; could be agenda entries | [tc39/notes meetings](https://github.com/tc39/notes/tree/main/meetings) |
| Node 27 as LTS | `schedule.json` gives v27 an LTS date (2027-10-20) and a 2030 end of life, unusual for an odd-numbered line | Unverified; policy change or misread | [nodejs/Release](https://github.com/nodejs/Release) |
| `Promise.try` Stage 4 date | Extracted as 2026-07, impossible for an ES2025 feature | Extraction error; edition is consistent | finished-proposals.md |
| `Error.isError` | Edition: ES2026 per finished-proposals, ES2027 per a search summary of MDN. Safari: partial from 18.4 per BCD, unsupported per caniuse | Conflicting on both points | MDN page and BCD `Error.json` |
| Import Text | Listed finished with edition ES2026 and a 2026-11 meeting; the other note found Stage 4 but no publication year. A November 2026 Stage 4 would normally mean ES2027 (the report's inference) | Suspect | finished-proposals.md |
| V8 version for `using` | v8.dev says Chromium 134 and V8 13.8; Chrome 134 corresponds to V8 13.4 | Source inconsistent; Chrome 134 stands | v8.dev article |
| `Iterator.prototype.chunks`/`windows` | BCD shows no Chrome support and no Node or Deno data; no web-features entry | Single source | chromestatus |
| JS string builtins in Chrome | Features table says 130, MoonBit says 131 | Minor conflict | features table |
| Composites design | Interned objects with working `===` in the October 2026 draft; a different design (special handling in `Map`/`Set`) in April 2025; one researcher's memory disagreed with the current README | Verified against the draft, and unstable by the proposal's own account | proposal README |
| Proposal stages where README and index disagree | Extractors (index 2, README 1); JSON.parse options (index and draft 2.7, README 2); explicit resource management README still says Stage 3; Decorators FAQ and Node docs still say Stage 3 | Index treated as authoritative | tc39/proposals |
| Pattern matching last presented | 2023-09 in the index; a February 2024 update in the notes; a blog claim of Stage 3 is contradicted by the index | Conflicting dates; Stage 1 is firm | tc39/notes 2024-02 |
| Reasons for the Decorators demotion | One machine-translated secondary summary | Secondary only | official 2026-05 notes |
| AsyncContext and Structs status | Stage from proposal pages plus secondary meeting summaries; no official 2026 notes read | Partly secondary | tc39/notes |
| TypeScript 7 down-level floor | Current docs say ES2015; a December 2025 progress post (snippet only) said `es2021` | Docs preferred | TSConfig target page |
| TypeScript 7.1 and its API | Not found whether released | Unknown | TypeScript blog |
| Wasm feature table cells | Read through a summarising fetch; Safari 27 and Node 26 for JSPI not confirmed from release notes | Re-check before quoting | features.json |
| Kotlin/Wasm stable, Flutter figures, Jane Street 2x-8x | Search summaries or secondary sources; several pages not opened | Secondary | the linked pages |
| `await using` in a `for-of` head | Proposal README contradicts itself | Unresolved | ECMA-262 text |
| `Object.freeze` cost | 2019 design doc and older benchmarks that disagree; nothing for 2023-2026 | No current evidence | local benchmark |
| 10x slowdown for object-literal disposables | One blog post | Blog only | local benchmark |
| Tail-call and stack-depth numbers | Measured locally by the researchers on one macOS arm64 machine; no external source; Firefox and Safari not measured | Indicative only | rerun on target hosts |
| Generators are one-shot; yield-primitive ordering (`scheduler.yield`, `setImmediate`, `MessageChannel`, `setTimeout`); `AbortSignal.any`/`timeout` availability; Bun runs `.ts` in `node_modules`; Gleam ships formatter and language server in one binary; TypeScript adopts syntax at Stage 3 | From the researchers' memory, explicitly not fetched | Unverified | MDN and the projects' docs |
| Vite `handleHotUpdate` | Vite 8.4.6 plugin page documents it with no deprecation notice, against guidance that it is deprecated for `hotUpdate` | Conflicting | [Vite environment plugins guide](https://vite.dev/guide/api-environment-plugins) |
| Deno docs on Node type stripping | Say Node 24 still needs `--experimental-transform-types`; Node docs say the flag was removed in v26 | Deno page stale | Node docs |
| Design recommendations | The runtime recipe, FFI contract shape, `using` at the edges only, canonical record field order, per-file versus whole-program split, ES2025 floor, and everything about the implementation language are inference by the researchers or by this report, labelled where they appear | Inference | prototypes and benchmarks |

Areas the notes did not research at all, so the report is silent on them: Immer, RRB vectors, `Intl.Segmenter`, `structuredClone`, Web Streams support across hosts, unhandled-rejection behaviour, Rust ports of the TypeScript checker, PureScript's distribution, and whether any Wasm GC language consumes npm packages with TypeScript typings as a first-class workflow.

## Conclusion

The picture that emerges is that JavaScript in 2026 is a better *host* and a worse *model* than it was when Elm, PureScript and Gleam made their choices. As a host it now offers stable ESM everywhere including from `require`, standard import attributes, a source-map format that can describe a foreign language's scopes, and provenance-backed publishing; these make a small language's packaging and debugging tractable in ways they were not. As a model it has moved away: TC39 withdrew value types, cannot agree on a pipe token, demoted decorators, and has left pattern matching untouched, while TypeScript has committed to adding no expression syntax at all. Pynkie should therefore take everything from the platform's plumbing and nothing from its language-design pipeline.

Three of the remaining decisions interact and are best taken together. The data representation (erased or tagged optionals, public or private variant layout, curried or uncurried functions) determines how cheap interop is and what the `.d.ts` can honestly say. The per-file versus whole-program split determines both bundler integration and how type-class dictionaries are eliminated. And the stack-safety tier determines what the standard library is allowed to assume. Each has a cheap experiment the notes could not substitute for: a benchmark of bind closures against generators and of frozen against unfrozen records on current V8 and JavaScriptCore, and a trampoline overhead measurement. Running those three before writing the compile-target ADR would convert most of this report's inference into evidence.

## Outcomes

Routed from the backlog by one agent per report group; see `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| Emit ESM only; require(esm) covers CommonJS callers | decided | ADR 0016 |
| Emitted modules never await at load | decided | ADR 0002 |
| State floor as ECMAScript edition, syntax separate from built-ins | decided | ADR 0019 |
| Compiler supplies tail calls and stack safety, including mutual recursion | decided | ADR 0013 |
| JavaScript first; Wasm a later backend | decided | ADR 0005 |
| Print .d.ts from Pynkie's own types | decided | ADR 0019 |
| How exports with class constraints or higher-kinded types appear in .d.ts and reach JS callers | ticket | #180 |
| Ordered tree or hashed trie for the default Map, seeded hashing, collection-specific equality | fog | #2 |
| Leave room for TC39 Composites as key representation | rejected | Stage 2 and unstable; report says do not design around it |
| Variant and record layout: tag first, sorted fields, public and TypeScript-readable | decided | ADR 0019 |
| Do not freeze values by default | decided | ADR 0005 |
| Whether functions are curried at runtime | decided | ADR 0005 |
| Tagged or erased Option, Int width, division by zero, String length | decided | ADR 0012 |
| Effect runtime is an iterative loop with a heap continuation stack | decided | ADR 0013 |
| Forked task start order, operation budget and host yield, injectable scheduler | fog | #2 |
| Compile sequencing to nested closures, not generators | decided | ADR 0005 |
| Adopt Symbol.dispose values into scopes, asyncDispose for JS callers, host context hook | fog | #2 |
| Surface form for resource scopes and registering cleanup | fog | #2 |
| Whether interruption is a third visible outcome | fog | #2 |
| Foreign declaration states throw, reject and decode contract; runtime always catches | decided | ADR 0028 |
| Whether defects are recoverable or only reported | decided | ADR 0042 |
| JS caller gets a promise rejecting with a wrapper; sync only if proved | decided | ADR 0019 |
| Streams over Effect, converting to async iterators and Web Streams | fog | #2 |
| Date and time on Temporal's model with optional polyfill | fog | #2 |
| Linked list or array as default sequence | decided | ADR 0021 |
| Worker offload for parallelism | fog | #2 |
| Do not wait on TC39; avoid misleading \|>, match, enum, union tokens | decided | ADR 0017 |
| A Pynkie data import maps to JavaScript import attributes | fog | #2 |
| Per-module development builds, whole-program release | decided | ADR 0005 |
| Vite plugin and Node registerHooks loader for .pnk files | decided | #122 |
| Libraries ship compiled ESM plus source on npm; compiler as per-platform binaries | decided | ADR 0005 |
| Publish with npm trusted publishing and provenance | fog | #2 |
| Which language the compiler is written in | decided | ADR 0009 |
| Emit source-map scopes from the start | decided | ADR 0005 |
