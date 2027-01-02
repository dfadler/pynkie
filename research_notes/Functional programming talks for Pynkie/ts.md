# Talks, TypeScript lane

Eight talks, auto-captions. Names and numbers may be mis-heard. "No ADR found" means a grep of `docs/adr/` found none; open issues were not checked.

Short names used below:

- [Vakil] https://youtu.be/Wo0qiGPSV-s
- [Nolen] https://youtu.be/SiFwRtCnxv4
- [Temple] https://youtu.be/fhyHgkH0ZEg
- [Gonzaga] https://youtu.be/1LCqHnaJJtY
- [Wroclaw] https://youtu.be/IgF44Qz9OpM
- [Fusco] https://youtu.be/p6cZO5V2ehw
- [De Ruwe] https://youtu.be/t4tjMeFYWEM
- [Williams] https://youtu.be/Pn-1so-Ibsg

## Ideas

### Boundary and interop

1. **Keep reference identity across the JavaScript boundary.** Persistent-data UIs detect change cheaply and get undo from shared, unchanged values [Nolen, Vakil]. ADR 0021 copies every incoming list, so a React caller that passes a list in and gets it back unchanged receives a new reference, and memoised components re-render. The same applies to lists inside records if the walk rebuilds the parents.
   - Solve: remember the copy-to-original pair and hand back the original on the way out, after the exit walk confirms it still matches (a caller may have mutated it since). Or keep the Pynkie copy and return it for the same input while its elements are equal.
   - Also promise that `record with {...}` and `List.map` returning identical elements keep identity where that is cheap. ADR 0005, 0021, 0008.
2. **String-literal unions need a first-class bridge.** TypeScript users model finite sets as `"online" | "pickup"` and discriminated unions [Temple, Gonzaga]. A Pynkie no-field case is a frozen object (ADR 0019), not a string. Let a sum type declare a string runtime form, or have the boundary convert, so `.d.ts` can say the literal union in both directions. ADR 0005 already promises a written translation for each missing construct; 0019.
3. **Bridge other discriminant names.** The talks use `kind`, `_tag` and `paymentMode` as the tag [Temple, Gonzaga]. Foreign declarations should map any discriminant field onto a Pynkie sum type without a hand-written shim. ADR 0005, 0019, 0028.
4. **Accept `AbortSignal` on an exported effect.** Promises are eager and cannot be cancelled; that was a stated reason to use observables [Wroclaw, first talk]. An exported `Effect` is a function returning a `Promise` (ADR 0005, 0019). `run({ signal })` and `run.result({ signal })` would give TypeScript callers cancellation. No ADR found on cancellation.

### Data and libraries

5. **Comparators and predicates as composable values in the first library.** One live-coding talk spends most of an hour building `all`, `reverse`, tie-break sorting and their types by hand [Wroclaw, second talk]. Ship `Order.by(field)`, `Order.thenBy`, `Order.reverse`, `List.sortBy`, and `Predicate.all/any/atLeast(n)`, with a `Monoid` instance so a run-time list of criteria folds into one. The `atLeast(n)` case was set there as an exercise. ADR 0029, 0003.
6. **Persistent vector and `Dict` early, with `List`'s names.** Structural sharing is the answer to copy cost in both immutability talks [Vakil, Nolen]. Nolen reports about a tenfold memory saving over cloned arrays for 100 undo snapshots (captions garble the figure). ADR 0021 makes them separate types; same function names make switching a one-line change.
7. **A transient-style builder for every persistent structure.** Nolen's transients gave persistent vectors roughly mutable-array build speed, with constant-time conversion both ways. ADR 0021 already has a core builder for `List`; expose the same shape for the others.
8. **Warn on quadratic updates.** A "set one element" on an array copies the whole array [Vakil]. Extend ADR 0021's prepend warning to `List.set`/`append` inside a fold or recursion, with a fix naming the vector. ADR 0007, 0021.
9. **Derive a draft type and its decoder.** A form needs an all-optional state and a strict payload where `email` exists only when paying online [Gonzaga]. He writes both by hand, then the decoder a third time with `io-ts`. Deriving `Draft<T>` plus `parse : Draft<T> -> Result<T, List<FieldError>>` from one sum type would remove all three. His version drops the errors by converting to `Option`; return all of them, with paths. ADR 0003 deriving.
10. **Deriving should emit case constructors and matchers, and does not need to be a library.** Gonzaga lists hand-written `fold`, constructors and two code-generation libraries as the price of sum types in TypeScript. Pynkie's constructors and `match` are built in; say so in the guide as a migration point from fp-ts. ADR 0003.

### Tooling and adoption

11. **Put inference-under-composition cases in the error corpus.** Composing generic functions before the data is known fails or widens to `object`/`unknown` in TypeScript, and `pipe` needs one hand-written overload per arity [Wroclaw, second talk; Gonzaga on `flow`]. Test `pipe` and composition with field access on a not-yet-known record, and make an unresolved type name the call that should fix it. ADR 0003, 0017.
12. **Signatures first.** Both Gonzaga and the Wroclaw speaker write types before bodies. Pynkie's holes (ADR 0007) cover this; document the workflow, including that `check` passes on the rest of the program with holes.
13. **Adoption guide: one painful module, same deploy pipeline.** Williams (on Rust at npm) advises no rewrites, take a part that already hurts, change one variable, reuse the existing deployment even if less ideal, and show code. Pynkie's per-module JS plus `.d.ts` fits (ADR 0019). Ship a recipe: one module in an existing TypeScript repo, same bundler and CI, with a before/after of memory spread and error rate.
14. **Never shame the newcomer's style.** Rust's `allow(bad_style)` spelling nearly lost her CTO, and was renamed after a fight [Williams]. Any Pynkie naming or style warning should have neutral wording and one switch. ADR 0007, 0024.
15. **Show that release speed is the default.** A naive Rust log parser was slower than Node because of a buffer default and a missing `--release` flag [Williams]. Measure Pynkie's dev build against release, and have `run`/`test` say which mode produced a timing. ADR 0015, 0005.

## Pain points reported, and whether Pynkie avoids them

| Pain | Talk | Pynkie |
|---|---|---|
| In-place mutation surprises co-workers; `sort` and `push` mutate | Vakil, Temple | Avoided (0002, 0029 `sort` returns new) |
| `readonly` is shallow; deep immutability needs a dense mapped type | Temple | Avoided in Pynkie; not for JS holders of a returned value (0021, by design) |
| Immutable library syntax looks like mutation | Vakil | Avoided (no mutation to confuse it with) |
| Immutable values need a library and conversion at every edge | Vakil, Nolen | Avoided for `List`; persistent types not yet specified |
| `null` means not found, error, or not applicable | Temple | Avoided (`Option`, `Result`) |
| `any` spreads through exported types | Temple | Avoided (0003) |
| Wrong string gives an empty result, not an error | Temple | Avoided with sum types; TS-facing form needs idea 2 |
| Optional fields allow invalid combinations | Temple, Gonzaga | Avoided with sum types |
| Thrown exceptions are invisible in signatures | Temple, Fusco | Avoided (0006 typed failures; crashes separate) |
| `a[0]` typed as present on an empty array; `parseInt` yields `NaN` | Gonzaga | Avoided (0029 returns `Option`) |
| Validation returns a boolean, then code casts | Gonzaga | Partly: exhaustive types help; derived parsing is idea 9 |
| A forgotten case silently falls through | Temple, Gonzaga | Avoided (0003 exhaustive). Note `_` arms give this up; a lint for `_` on own sum types would help (Temple avoids `default` on purpose) |
| Annotating return types needed for exhaustiveness checks | Gonzaga | Avoided |
| No higher-kinded types; fp-ts encodes them by hand | Gonzaga | Avoided (0003) |
| No pipe operator; overload ladders for `pipe` | Gonzaga, Wroclaw | Avoided (0017) |
| Manual currying so the fixed argument comes first | Wroclaw | Avoided (holes, data-last, 0008) |
| FP vocabulary (functor, monoid, HKT) scares learners | Gonzaga, Wroclaw | Mitigated (0003 concrete names) |
| Reactive libraries have many near-identical operators; steep for newcomers | Wroclaw | Open: no stream type found |
| Type-level recursion caps near 1000; editor stalls; odd number-constraint errors | De Ruwe | Avoided by not computing in types; but see opportunities |
| Stack overflow from recursion | Wroclaw, Fusco | Avoided (0013) |
| Runtime errors and very large logs that are slow to parse | Williams | Partly: typed failures and traces (0014) |
| Node memory use fell over under publish processing | Williams | Not addressed; JS output has the same heap |
| Allocation pressure makes FP slower | Fusco, Nolen | Open; optimiser work, and ideas 6-7 |
| Shared mutable state across threads needs locks | Fusco | Avoided (no shared mutation) |
| A small requirement change forces a rewrite of a stream pipeline (log lines plus the line before) | Fusco | Depends on the library: ship `zip`, `windows(2)`, `pairwise`, `scan` from the start (0029) |

## Opportunities

- **Effect-aware concurrency with cancellation.** "Run these two slow calls in parallel" is painful with threads and unreadable with nested callbacks [Fusco]; promises cannot cancel [Wroclaw]. A small `Effect.all`/`race`/`timeout` with structured interruption and `AbortSignal` at both boundaries (ideas 4) is the gap. No ADR found beyond the mention of fibers (0013) and task boundaries (0014).
- **A stream type with few operators.** Marble.js treats every request, event and middleware as a stream transform and built a buffer-until-terminator socket handler in a few lines, but its author says newcomers struggle [Wroclaw]. A pull-based stream with `List`'s names would cover it without the operator zoo.
- **Typed HTTP routing with ordering in the types.** Marble.js enforces path, then method, then middleware, then handler, and infers the body from an `io-ts` schema [Wroclaw]. Pynkie can do this with ordinary types plus derived decoders, with better errors.
- **Library-author ergonomics without type-level programming.** De Ruwe's real use for template literal and recursive types is autocomplete and red squiggles in libraries such as styled-components (routes, colours, CSS values). Pynkie has no type-level computation, so offer compile-time checked literals: a derivable, user-written validator that runs on string literals at build time, with the message the author chooses.
- **"A pair programmer in the compiler".** Williams credits correct-by-default and exact suggested fixes for selling Rust, more than speed. ADR 0007's structured fixes are this; market it that way.
- **Predictability as the selling point.** Williams found the narrow memory spread of Rust-built Wasm mattered more than the speed gain. Publish p99 and spread in Pynkie's benchmarks, not means.
- **A learning path with an intermediate level.** Rust noticed a hole between beginner book and expert guide and wrote domain books [Williams]. Pynkie's guide could have task guides (CLI, HTTP, form, UI state) between tour and reference. Documentation generation from `/** */` (0017) should be a `pynkie` verb; ADR 0015 lists five verbs and none is docs.

## Disagreements

- **Purity versus pragmatism.** Fusco: mix OOP and FP, local mutation and `for` loops are fine when confined, about 80-85% functional is enough. The Marble.js speaker: `const` only, recursion for all loops. Gonzaga: no side effects in functions. Pynkie sides against local mutation (0002), so its library must make Fusco's confined-loop cases as short: `fold`, windows, builder.
- **Exceptions.** Temple: avoid throwing; it breaks the signature. Fusco: fine for truly unrecoverable errors only. Pynkie's failure/crash split (0006) satisfies both.
- **Redundant annotations.** Gonzaga: always annotate. Wroclaw: annotates to state intent; an audience member calls it duplication, and the speaker says it depends on the team. Pynkie: optional, required on published exports (0011).
- **Where FP is slow.** Fusco: allocation makes it slower today. Nolen: persistent push about 3.5x slower than array push (83 vs 288 ms for 1M, as captioned), with transients about level. Marble.js claims to beat Express (own 1.0 benchmark, not rerun).
- **Adding variants.** Fusco: OOP interfaces make adding a type easy, functions make adding an operation easy. Type classes plus sum types let Pynkie users pick; worth a guide page.
- **TypeScript as a place to learn FP.** Gonzaga says it is a poor first language for it, though good for spreading the ideas.

## Talks read

- [Anjana Vakil, Immutable data structures for functional JS](https://youtu.be/Wo0qiGPSV-s): tries, path copying, Mori and Immutable.js.
- [David Nolen, Immutability: Putting the Dream Machine to Work](https://youtu.be/SiFwRtCnxv4): persistent vectors, transients, cheap undo in UIs.
- [Thiago Temple, Communicating Intention with Functional TypeScript](https://youtu.be/fhyHgkH0ZEg): result and option unions, no `any`, invalid states.
- [Giovanni Gonzaga, TypeScript and FP: an introduction](https://youtu.be/1LCqHnaJJtY): fp-ts, sum types, parsing over validating.
- [Wroclaw TypeScript #3](https://youtu.be/IgF44Qz9OpM): two talks, Marble.js (reactive server; speaker possibly "Joseph") and live-coded typed composition.
- [Mario Fusco, OOP vs and FP](https://youtu.be/p6cZO5V2ehw): Java-centred case for mixing paradigms; largely off-topic for TypeScript.
- [Dante De Ruwe, The Fun Side of Advanced TypeScript](https://youtu.be/t4tjMeFYWEM): Wordle and arithmetic in types; mostly off-topic except library ergonomics.
- [Ashley Williams, Convincing Your Company to Use Rust](https://youtu.be/Pn-1so-Ibsg): off-topic for FP; useful on adoption and tooling.
