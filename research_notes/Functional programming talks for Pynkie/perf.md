# Performance lane: talk notes for Pynkie

Source: eight YouTube auto-caption transcripts. Names and numbers are as heard and unchecked. "ADR" means `docs/adr/`.

## Ideas

1. **Make optimisations queryable and their loss visible.** Roc's first in-place-mutation analysis (uniqueness types) worked but was brittle: a small edit elsewhere could silently switch it off, so they moved to alias analysis ([Feldman](https://youtu.be/vzfy4EKwG_Y)). Pynkie's correctness of speed rests on similar rewrites (list walk, spread-to-builder, tail calls, `loop` rewrite). Add a `pynkie query` answer for each function: which rewrites applied, and for each that did not, the line that blocked it. Let a function declare "must be linear" in a test, so an agent's refactor fails loudly. ADR 0013, 0015 (query list undecided), 0021.
2. **Scaling tests in the differential harness.** PHP's ahead-of-time compiler was 10 times slower than the interpreter, mostly because extra temporaries defeated copy-on-write and made a string loop quadratic ([phc talk](https://youtu.be/kKySEUrP7LA)). Behaviour equality between dev and release does not catch this. Run each rewritten shape at two sizes and fail on superlinear growth. ADR 0005, 0021.
3. **Constant folding in the Rust compiler is a second implementation of JavaScript arithmetic.** phc avoided divergence by folding through the PHP interpreter itself ([phc](https://youtu.be/kKySEUrP7LA)). Pynkie has its own semantics, so the equivalent is: fold using the core's definitions, including overflow crashes (never fold a crash into a wrapped value) and float printing, and fuzz folded against unfolded output. ADR 0009, 0012, 0005.
4. **Identity preservation as a guarantee-adjacent optimisation.** Immutability lets UI libraries skip work with a cheap old/new check, which put Elm ahead in rendering benchmarks ([Feldman](https://youtu.be/vzfy4EKwG_Y)). Have `with` updates that change nothing, and `map`/`filter` that keep every element, return the input object. It is unobservable in Pynkie and visible to React-style `===` checks in a TypeScript host. Measure the cost of the comparison first. ADR 0019, 0021.
5. **A second path to in-place work: fresh values only.** ADR 0021 rejects one-owner update because it needs ownership analysis. Roc shows it can be done statically (Morphic solver, from UC Berkeley, name as heard) ([Feldman](https://youtu.be/vzfy4EKwG_Y)). The cheap slice needs no whole-program analysis: a list built inside the function and not yet shared can be updated through the builder. Extend the same rewrite to accumulator prepend (`[x, ...acc]`: append to a builder, reverse once at exit), which today only warns. ADR 0021.
6. **Do not assume effect overhead is near zero.** Roc says wrapped effects cost only closures, and its closures are unboxed and defunctionalised ([Feldman](https://youtu.be/vzfy4EKwG_Y)). On JavaScript, Pynkie's nested closures are heap allocations that only the engine may remove. Benchmark an effect-heavy loop against hand-written `async` code, and consider fusing adjacent synchronous steps or defunctionalising known continuations. ADR 0002, 0005, 0006.
7. **Benchmark with representative types and containers.** Feldman's comparison swung on Java `ArrayList` against arrays, and on JavaScript 64-bit integers (BigInt) against doubles ([Feldman](https://youtu.be/vzfy4EKwG_Y)). This supports the 53-bit `Int`. It also means `Int64` in hot code deserves a lint or a note from the query in idea 1. ADR 0012.
8. **Stable layout for release output.** Jane Street saw 10 to 20 per cent (as heard) from code layout alone, and profile-guided layout also removed unexplained run-to-run slowdowns ([Yorsh](https://youtu.be/UZhjIYwwObE)). The JavaScript analogue is keeping emitted order and object shapes deterministic so engine benchmarks are comparable. Byte-equal output is already required (ADR 0019); also pin definition order to something that does not move with unrelated library edits. Inferred analogy, not tested on V8.
9. **Treat foreign results and retention pessimistically.** One unknown type spread through phc's whole-program analysis and made every optimisation unsafe until library functions were annotated ([phc](https://youtu.be/kKySEUrP7LA)). In Pynkie, any in-place rewrite must assume foreign code keeps a reference to every list it was handed, unless a declaration says otherwise. A small "does not retain" claim, checked in tests, would recover the optimisation. ADR 0021, 0037.
10. **Validate events at the platform edge.** The single runtime error logged against Elm at NoRedInk apparently came from a browser extension firing events a human could not produce ([Czaplicki](https://youtu.be/sl1UQXgtepE)). Browser platform event decoding should reject and report, not crash. ADR 0014, 0023.

## Pain points

| Pain | Talk | Does Pynkie avoid it? |
| --- | --- | --- |
| Purely functional swap-heavy code (quicksort) is longer and slow without in-place rewrite | [Feldman](https://youtu.be/vzfy4EKwG_Y) | Not for user code. Library functions can be replaced per target (0021). For the rest: idea 5, or a tested foreign kernel (0037). |
| Haskell's fast version needs `unsafe` mutable slices that can corrupt memory | [Feldman](https://youtu.be/vzfy4EKwG_Y) | Yes, there is no unsafe mutation in source (0002). |
| Missing tail calls means hang or stack overflow | [Feldman](https://youtu.be/vzfy4EKwG_Y) | Yes (0005, 0013). |
| Optimiser or lowering silently changes complexity class | [phc](https://youtu.be/kKySEUrP7LA) | Partly: warnings for some shapes (0021). See ideas 1, 2. |
| Language defined by its implementation; literal meaning changed in a minor release | [phc](https://youtu.be/kKySEUrP7LA) | Yes in design: editions and core definitions as specification (0005, 0021). |
| Huge native standard library blocks a second implementation | [phc](https://youtu.be/kKySEUrP7LA) | Yes: small core, Pynkie definitions for library functions (0021). |
| Native add-ons need a binary per OS, CPU and Node version; ARM is often missing | [Callahan](https://youtu.be/bac0dGQbUto) | Partly: plain JavaScript output. Check the `pynkie` binary's own platform matrix (0015), or ship a Wasm build as fallback. |
| Data from a "type-safe" TypeScript/GraphQL backend is not what it claims | [Czaplicki](https://youtu.be/sl1UQXgtepE) | Yes at the boundary (0005, 0023, 0037). This was the main bug source Elm users named. |
| Nested immutable updates are boilerplate; optics are the usual answer | [Miller](https://youtu.be/uwrCQmpZ8Ts), [Arrow Meta](https://youtu.be/WKR384ZeBgk) | Yes for records: nested `with`. Updating one list element or one sum case inside a record may still be verbose; worth a check. |
| Jargon and higher-kinded concepts intimidate newcomers | [Miller](https://youtu.be/uwrCQmpZ8Ts), [Czaplicki](https://youtu.be/sl1UQXgtepE) | Mostly a naming and docs matter. Keep error messages free of category terms. |
| Code generated by plugins shows false red errors in the editor unless the plugin also describes it | [Arrow Meta](https://youtu.be/WKR384ZeBgk) | Yes while there are no plugins. Any future generator (bindings, instances) should feed the same checker the editor uses. |
| Compiler extension points are undocumented; building on internals took months | [Arrow Meta](https://youtu.be/WKR384ZeBgk) | Not applicable yet. |
| Wasm passes only four numeric types; everything else is generated glue | [Hoffman](https://youtu.be/YDQICTKlr9g) | Relevant to typed foreign declarations for Wasm modules (0005). |
| Optimiser changes break programs and only a rarely run test notices | [Yorsh](https://youtu.be/UZhjIYwwObE) | Partly: tests run in both modes (0005). Make the differential harness run on every optimiser change. |
| Hours-long or noisy performance feedback stalls work | [Yorsh](https://youtu.be/UZhjIYwwObE) | Open. |

## Opportunities

- **Predictable performance as a stated contract.** No speaker offers users a way to know whether an optimisation still applies after an edit. Roc hit brittleness, Yorsh's users hit unexplained slowdowns, phc hit silent quadratics. A compiler that reports and tests its own rewrites would be new, and agents would use it more than people (ADR 0007).
- **One module, one day, inside a TypeScript app.** NoRedInk (captioned "No Starch Ink") put Elm on one page element in under a week, and said incremental adoption was what mattered ([Czaplicki](https://youtu.be/sl1UQXgtepE)). Pynkie's `.d.ts` output fits; a recipe per bundler and error tracker would finish it. ADR 0019.
- **Safe authoring for non-engineers and agents.** Brilliant (as heard) had content authors write Elm interactives, trusting that type-checked code would not break the page ([Czaplicki](https://youtu.be/sl1UQXgtepE)). Pynkie can go further with explicit services, but crashes (overflow, division by zero) survive type checking, so such a host needs crash isolation per embedded module.
- **Decision-maker evidence.** The same talk argues adoption stalls because benefits are not stated in business terms, and that one trusted advocate runs a bounded experiment. A command reporting boundary checks, test coverage and production crashes of Pynkie modules would give that advocate numbers.
- **One library for npm without native builds.** Where a hot kernel is needed, a Wasm module behind a typed foreign declaration avoids the binary matrix ([Callahan](https://youtu.be/bac0dGQbUto)). A binding generator for Wasm exports could own the glue.
- **Capability lists match services.** A Wasm module can do only what the host imports into it ([Hoffman](https://youtu.be/YDQICTKlr9g)). Pynkie's platforms and services could map onto WASI imports for a later Wasm target, keeping the same guarantee at run time. ADR 0006, 0014.
- **Short-lived server processes.** phc argues ahead-of-time compilation beats JIT when a request lives under a second ([phc](https://youtu.be/kKySEUrP7LA)). By inference, whole-program release output for serverless should care about start-up and unoptimised-engine speed, so benchmark cold runs too. ADR 0005.

## Disagreements

- **Testing.** Corvus (as heard) and Vendr barely test their Elm code; NoRedInk tests heavily from habit ([Czaplicki](https://youtu.be/sl1UQXgtepE)). Yorsh and Minsky hold that types plus a few tests beat either alone, and types did not catch her miscompilation ([Yorsh](https://youtu.be/UZhjIYwwObE)).
- **How hard to optimise.** Feldman pushes a pure language to match C++ ([Feldman](https://youtu.be/vzfy4EKwG_Y)). OCaml deliberately keeps code generation simple, predictable and portable, and upstream resists complex passes ([Yorsh](https://youtu.be/UZhjIYwwObE)).
- **Ahead of time or JIT.** Biggar (speaker assumed, not named in captions) favours ahead of time for web requests, JIT elsewhere ([phc](https://youtu.be/kKySEUrP7LA)).
- **Where purity is enforced.** Arrow Meta adds purity warnings and refactorings as opt-in plugins on Kotlin ([Arrow Meta](https://youtu.be/WKR384ZeBgk)); the others assume the language enforces it.

## Talks read

- [Outperforming Imperative with Pure Functional Languages](https://youtu.be/vzfy4EKwG_Y), Richard Feldman: Roc's overhead reduction and in-place mutation. Most relevant. "Fastest but C++" rests on a two-day-old textbook quicksort.
- [Compiling and Optimizing Scripting Languages](https://youtu.be/kKySEUrP7LA), phc maintainer: ahead-of-time PHP. Older, but strong on optimiser hazards.
- [Practical WebAssembly](https://youtu.be/bac0dGQbUto), Dan Callahan, 2017: Wasm introduction, dated. Mostly background.
- [A Decision Maker's Guide to Typed Functional Languages](https://youtu.be/sl1UQXgtepE), Evan Czaplicki, 2024: six company cases. About adoption, not performance. The closing name in the captions does not match the title.
- [Functional Programmer Lingo Explained](https://youtu.be/uwrCQmpZ8Ts), Katie Miller: Haskell vocabulary. Off-topic for performance.
- [WebAssembly with Rust](https://youtu.be/YDQICTKlr9g), Kevin Hoffman, 2019: hosting Wasm modules, imports, WASI. Marginal.
- [Arrow Meta](https://youtu.be/WKR384ZeBgk), Lambda World 2019: Kotlin compiler plugins. Off-topic for performance.
- [Compiler Optimization with Greta Yorsh](https://youtu.be/UZhjIYwwObE), Jane Street: superoptimisation, profile-guided layout, OCaml backend.
