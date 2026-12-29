# Runtime cost of type classes in compiled JavaScript

Research for [issue #16](https://github.com/dfadler/pynkie/issues/16). Sources were read on 2026-12-29.
This note lays out measurements and trade-offs. It does not choose a design.

## How to read this

- Every figure below is copied from the linked source. Nothing is estimated.
- Most published numbers are the tool authors' own summaries, not reproducible benchmarks. Each is labelled.
- "Not sourced" means no first-party measurement was found. Each such gap names the smallest benchmark that would settle it.
- Two sources could not be machine-read (see [Sources that could not be read](#sources-that-could-not-be-read)).

## Summary of the numbers

| What | Figure | Source | Kind |
|---|---|---|---|
| PureScript: optimising backend vs default dictionary-passing output, run time | 25-35% better | [purescript-backend-optimizer README](https://github.com/aristanetworks/purescript-backend-optimizer) | Authors' summary, no method given |
| Same, minified bundle size | 20-25% smaller | [same](https://github.com/aristanetworks/purescript-backend-optimizer) | Authors' summary |
| Same, minified and gzipped | 15-20% smaller | [same](https://github.com/aristanetworks/purescript-backend-optimizer) | Authors' summary |
| GHC native, small overloaded example: full specialisation vs none, run time | 0.635 s to 0.172 s | [Well-Typed, part 2](https://well-typed.com/blog/2024/06/choreographing-specialization-pt2/) | Measured, GHC 9.8.1 |
| Same, code size | 13,680 to 23,504 bytes | [same](https://well-typed.com/blog/2024/06/choreographing-specialization-pt2/) | Measured |
| GHC native, Cabal parser: full specialisation vs none, run time | 0.99% better | [same](https://well-typed.com/blog/2024/06/choreographing-specialization-pt2/) | Measured |
| Same, code size / compile time / compile memory | +24% / +30% / +46% | [same](https://well-typed.com/blog/2024/06/choreographing-specialization-pt2/) | Measured |
| Cabal parser: targeted specialisation, run time / compile time | 9.2% better / +8.5% | [same](https://well-typed.com/blog/2024/06/choreographing-specialization-pt2/) | Measured |
| Cabal parser: source rewritten to avoid one dictionary | about 30% better, compile time unchanged | [same](https://well-typed.com/blog/2024/06/choreographing-specialization-pt2/) | Measured |
| Swift whole-module optimisation vs per-file | "up to two or even five times" | [Swift blog](https://www.swift.org/blog/whole-module-optimizations/) | Authors' summary |
| Scala.js fully optimised vs JVM | 0.9x to 3x slower | [Scala.js performance](https://www.scala-js.org/doc/internals/performance.html) | Measured, June 2018 |
| Scala.js fully optimised vs hand-written JavaScript | 0.67x to 1.27x the time | [same](https://www.scala-js.org/doc/internals/performance.html) | Measured, three benchmarks |
| js_of_ocaml: CPS transform for effects, run time | "usually below 30%" slower | [js_of_ocaml performance](https://ocaml.org/p/js_of_ocaml/6.4.1/doc/performances.html) | Authors' summary |
| Same, code size | about 20% larger, up to 45% for Lwt/Async code | [same](https://ocaml.org/p/js_of_ocaml/6.4.1/doc/performances.html) | Authors' summary |
| V8 `await`: microtask ticks before / after V8 7.2 | at least 3 / 1 | [V8 blog](https://v8.dev/blog/fast-async) | Engine authors |
| Effect (TypeScript library) runtime vs plain code, trivial case | about 500x slower | [Effect docs, Myths](https://effect.website/docs/additional-resources/myths/) | Authors' statement |
| GHC JavaScript backend, hello world, minified | 5.5 MB before, 387 KB after size work | [Haskell blog](https://blog.haskell.org/report-of-js-code-minification/) | Measured, not a statistical benchmark |

## 1. The unoptimised cost

### What the plain compilation looks like

PureScript's default backend passes a table of implementations (a "dictionary") as an extra argument.
The PureScript book shows the output for a one-constraint function: `shout` becomes
`function (dict) { return function (a) { return show(dict)(a) + "!!!"; }; }`,
"a (curried) function of two arguments, not one"
([PureScript book, chapter 10](https://book.purescript.org/chapter10.html)).

Two costs stack in that output:

- **The dictionary argument.** Each overloaded call first looks up a method in the table, then calls it.
- **Currying.** PureScript functions "always get turned into JavaScript functions of a single argument"
  ([PureScript book, chapter 10](https://book.purescript.org/chapter10.html)), so each argument is a separate call.

Swift compiles unspecialised generic code the same way: one block of code that
"takes a table of function pointers and a box containing T as additional parameters"
([Swift OptimizationTips](https://github.com/swiftlang/swift/blob/main/docs/OptimizationTips.rst)).

### Speed

- **PureScript, default vs optimising backend:** the optimiser's authors report a "25-35% improvement in runtime".
  They give no method, hardware or raw data, and say it "varies by usecase"
  ([purescript-backend-optimizer README](https://github.com/aristanetworks/purescript-backend-optimizer)).
  This figure covers all of the optimiser's work (inlining, lighter data encoding, pattern matching), not dictionary removal alone.
- **PureScript's own compiler** added a limited fix in 0.15.3 that hoists compiler-made dictionary applications.
  The release note says heavy type-class code becomes "shorter, simpler, and faster" but gives no figure
  ([PureScript v0.15.3 release](https://github.com/purescript/purescript/releases/tag/v0.15.3)).
- **GHC native (not JavaScript):** on a small program built around overloaded arithmetic, unspecialised code ran in 0.635 s
  and allocated 3,390,132,896 bytes. Fully specialised code ran in 0.172 s and allocated 877,242,896 bytes
  ([Well-Typed, part 2](https://well-typed.com/blog/2024/06/choreographing-specialization-pt2/)).
  This is the clearest isolated measurement found, and it is for native code.
- **Dynamic dispatch blocks inlining.** The Rust book states that dynamic dispatch "incurs a runtime cost" and
  "also prevents the compiler from choosing to inline a method's code, which in turn prevents some optimizations"
  ([Rust book, trait objects](https://doc.rust-lang.org/book/ch18-02-trait-objects.html)).

**Not sourced:** an isolated measurement of dictionary passing on a JavaScript engine, separated from currying and other overheads.
No PureScript, GHC or Scala.js source gives one.
Smallest benchmark: one generic fold over a 1,000,000-element array, written four ways in plain JavaScript:
(a) curried with a dictionary argument, as PureScript emits; (b) uncurried with a dictionary argument;
(c) a direct call to the known implementation; (d) the implementation inlined by hand.
Run each with one instance and with four instances at the same call site, on V8, SpiderMonkey and JavaScriptCore.
The four-instance run matters because it shows the cost once the engine can no longer assume one target.

### Output size and readability

- **Size:** the PureScript optimiser reports 20-25% smaller minified bundles and 15-20% smaller minified and gzipped bundles
  than the default backend ([purescript-backend-optimizer README](https://github.com/aristanetworks/purescript-backend-optimizer)).
- **Dictionaries hold dead code.** Mark Jones reported that removing dictionaries by specialisation made programs smaller
  "in every single case that I tried", because functions that "had previously sat unreferenced inside dictionaries" could be dropped
  ([Jones, Haskell mailing list, 2001](https://mail.haskell.org/pipermail/haskell/2001-February/006761.html);
  [paper abstract](https://web.cecs.pdx.edu/~mpj/pubs/pepm94.html)).
- **Readability:** the optimiser's README shows default and optimised output side by side for several examples
  ([purescript-backend-optimizer README](https://github.com/aristanetworks/purescript-backend-optimizer)).
  No source measures readability.
- **GHC's JavaScript backend** shows what a heavy runtime costs before any type-class question arises:
  a hello world was 6.8 MB (5.5 MB minified), reduced to 2.2 MB (387 KB minified) by removing a string-reading dependency.
  The author says the figures show direction and are not statistical benchmarks
  ([Haskell blog](https://blog.haskell.org/report-of-js-code-minification/)).

## 2. What specialisation recovers

### PureScript optimising backend

- Applies "a more aggressive inlining pipeline" that is backend agnostic, and matches "applications of known instance dictionaries"
  ([README](https://github.com/aristanetworks/purescript-backend-optimizer)).
- Recovered: the 25-35% run time and 20-25% size figures above.
- Cost: "optimization and code-generation are currently not incremental", so the authors recommend it for production builds only.
  No compile-time figure is published ([README](https://github.com/aristanetworks/purescript-backend-optimizer)).
- Reliability: "The inliner follows some basic heuristics, but to get the most out of it you should configure inlining directives"
  ([README](https://github.com/aristanetworks/purescript-backend-optimizer)).

### GHC

- With `-O`, GHC specialises each overloaded function for the types it is called at in the same module,
  and imported ones under conditions ([GHC optimisation flags](https://downloads.haskell.org/ghc/latest/docs/users_guide/using-optimisation.html)).
- `-fspecialise-aggressively` is in no optimisation level because "it can massively increase code size"
  ([GHC optimisation flags](https://downloads.haskell.org/ghc/latest/docs/users_guide/using-optimisation.html)).
- Measured on the Cabal parser, GHC 9.8.1 ([Well-Typed, part 2](https://well-typed.com/blog/2024/06/choreographing-specialization-pt2/)):

| Configuration | Run time per file | Code size | Compile time | Compile max memory |
|---|---|---|---|---|
| Baseline (`-O` defaults) | 0.551 | 21,603,448 bytes | 40.8 | 326,160,981 bytes |
| Everything specialised | 0.546 (-0.99%) | +24% | 52.9 (+30%) | +46% |
| Targeted, profile-guided | 0.501 (-9.2%) | +3.9% | 44.2 (+8.5%) | +4.4% |
| One dictionary removed in source | 0.39 (about -30%) | 22,334,736 bytes | 40.5 | 331,612,160 bytes |

  The source gives no units for the time columns.

- Reading: specialising everything bought under 1% here and cost 30% compile time. Specialising the hot paths bought 9%.
  The authors note that generating every specialisation is "not always equivalent to max performance"
  ([Well-Typed, part 1](https://well-typed.com/blog/2024/04/choreographing-specialization-pt1/)).
- On the small arithmetic example the same "everything" setting took run time from 0.635 s to 0.172 s and code size from 13,680 to 23,504 bytes
  ([Well-Typed, part 2](https://well-typed.com/blog/2024/06/choreographing-specialization-pt2/)).
  The gain depends on how much of the hot path is overloaded.

**Not sourced:** whether these gains carry over to GHC's JavaScript backend. No measurement was found.
Smallest benchmark: build the Well-Typed `overloaded-math` example with the JavaScript backend at the three settings and time it on Node.

### Scala.js

Scala 3 type classes are "traits with one or more parameters whose implementations are provided as `given` instances"
([Scala 3 book](https://docs.scala-lang.org/scala3/book/ca-type-classes.html)), so instances are ordinary objects. No Scala.js source describes type-class-specific treatment; the figures below are for its general optimiser.

- Fully optimised Scala.js runs "between 0.9x and 3x slower than the JVM"; the development mode runs 0.9x to 6x slower
  ([Scala.js performance](https://www.scala-js.org/doc/internals/performance.html)).
- Against hand-written JavaScript on three benchmarks: worst case 1.27x slower, best case 0.67x the time
  ([Scala.js performance](https://www.scala-js.org/doc/internals/performance.html)).
- The optimiser runs at link time over everything reachable from the entry points.
  Libraries ship intermediate code (`.sjsir` files) so this works across separately compiled libraries
  ([Scala.js pipeline](https://www.scala-js.org/doc/internals/compile-opt-pipeline.html)).
- The benchmarks are object-oriented programs, not type-class-heavy code. They show what a link-time optimiser reaches on JavaScript, not what dictionaries cost.

### Rust (the upper bound)

- Rust copies generic code per concrete type, so "we pay no runtime cost for using generics"
  ([Rust book, generics](https://doc.rust-lang.org/book/ch10-01-syntax.html)).
- The price is "compile time" ("creating all those copies can take a while") and "binary size"
  ([rustc dev guide, monomorphization](https://rustc-dev-guide.rust-lang.org/backend/monomorph.html)).
  The guide gives no figures.

### Swift

- Specialisation needs the definition visible: only in the same file, "unless the -whole-module-optimization flag is used"
  ([Swift OptimizationTips](https://github.com/swiftlang/swift/blob/main/docs/OptimizationTips.rst)).
- Whole-module optimisation gives "up to two or even five times" the performance, and "heavily depends on the project"
  ([Swift blog](https://www.swift.org/blog/whole-module-optimizations/)). This covers inlining and specialisation together.

### Does specialisation always grow the code?

The sources disagree, and the difference is whole-program dead-code removal:

- GHC, compiling module by module: +24% on the Cabal parser, and 13,680 to 23,504 bytes on the small example ([Well-Typed, part 2](https://well-typed.com/blog/2024/06/choreographing-specialization-pt2/)).
- Jones's whole-program specialiser: smaller in every case tried
  ([Jones, 2001](https://mail.haskell.org/pipermail/haskell/2001-February/006761.html)).
- PureScript's whole-program optimiser: 20-25% smaller ([README](https://github.com/aristanetworks/purescript-backend-optimizer)).
- Jones also notes that specialising all polymorphism, not only overloading, gave "perhaps twice as many functions as the original"
  ([Jones, 2001](https://mail.haskell.org/pipermail/haskell/2001-February/006761.html)).

## 3. Sequencing code

### What exists

- **PureScript's built-in "magic do".** The default compiler rewrites bind and return for its effect type into plain statements:
  `Prelude[">>="](dict)(m1)(function(x) { return ...; })` becomes `function __do { var x = m1(); ... }`
  ([purs MagicDo module](https://hackage.haskell.org/package/purescript-0.15.8/docs/Language-PureScript-CoreImp-Optimizer-MagicDo.html)).
  It was extended to the `ST` type in 0.15.5 ([PureScript changelog](https://github.com/purescript/purescript/blob/master/CHANGELOG.md)).
  It applies only to those known types, not to user-defined monads or to code generic in the monad.
- **PureScript optimising backend.** Extends the same treatment: "Newtypes over `Effect` and `ST` also benefit from optimizations"
  ([README](https://github.com/aristanetworks/purescript-backend-optimizer)).
- **js_of_ocaml** compiles effect handlers by a partial continuation-passing transform. It "is not the default because the generated code can be slower, larger, and less readable"
  ([js_of_ocaml effects](https://ocaml.org/p/js_of_ocaml/6.4.1/doc/effects.html)).
  Cost: "Almost no impact for small monomorphic programs", slowdown "usually below 30%", code "about 20% larger",
  and up to 45% larger for code using `Lwt`, `Async` or `Incremental`
  ([js_of_ocaml performance](https://ocaml.org/p/js_of_ocaml/6.4.1/doc/performances.html)).
  Two mitigations are documented: an analysis keeps code that cannot perform effects in direct style,
  and a "double translation" mode keeps both versions of each function and picks one at run time
  ([js_of_ocaml effects](https://ocaml.org/p/js_of_ocaml/6.4.1/doc/effects.html)).
- **`async`/`await` on V8.** Before V8 7.2 each `await` took at least three microtask ticks and two extra promises. Since 7.2 it takes one tick
  ([V8 blog](https://v8.dev/blog/fast-async)). Each `await` still costs one tick, so code compiled this way does not run synchronously.
- **Generators.** The Effect library's authors state that async-await "uses the same mechanics as generators and they are equally performant".
  They also state Effect is about 500x slower than plain code on a trivial `1 + 1` case, which they call unrealistic,
  and that the runtime costs "about 25k of gzipped code"
  ([Effect docs, Myths](https://effect.website/docs/additional-resources/myths/)).
  These are statements, not published benchmarks.

### Whether each target closes the gap

| Target | What the sources support | Limit |
|---|---|---|
| Direct statements | Removes bind calls entirely for known effect types ([MagicDo](https://hackage.haskell.org/package/purescript-0.15.8/docs/Language-PureScript-CoreImp-Optimizer-MagicDo.html)) | Only when the monad is known at compile time |
| `async`/`await` | One microtask tick per `await` since V8 7.2 ([V8 blog](https://v8.dev/blog/fast-async)) | Still one tick per `await`, so not synchronous |
| Generators | Claimed equal to async-await ([Effect docs](https://effect.website/docs/additional-resources/myths/)) | No first-party measurement found |
| Continuation passing | Usually under 30% slower, 20% larger ([js_of_ocaml](https://ocaml.org/p/js_of_ocaml/6.4.1/doc/performances.html)) | Worst on higher-order, polymorphic code |

**Not sourced:** a measured comparison of the four targets on one workload, and any figure for bind on a user-defined monad or a monad transformer stack in JavaScript.
Smallest benchmark: a loop of 1,000,000 binds over a state monad, in plain JavaScript, in five forms:
(a) curried bind through a dictionary; (b) bind called directly; (c) direct statements; (d) a generator driven by a small runner; (e) `async`/`await`.
Repeat (a) and (b) for a state-over-exception stack to show how the cost grows per layer. Run on V8, SpiderMonkey and JavaScriptCore.

## 4. What cannot be specialised

| Case | Why it resists | How each language handles it |
|---|---|---|
| Polymorphic recursion | A function calls itself at a larger type each time, so the set of copies is unbounded | **GHC:** stops, since "we might generate an infinite number of specialisations", and keeps passing dictionaries ([GHC Specialise.hs](https://github.com/ghc/ghc/blob/master/compiler/GHC/Core/Opt/Specialise.hs)). **Rust:** compile error, "reached the recursion limit while instantiating" ([rustc test](https://github.com/rust-lang/rust/blob/master/tests/ui/infinite/infinite-instantiation.rs)) |
| Dictionary not known at the call | The dictionary arrives as a function argument (higher-rank and existential uses) | **GHC:** "not much point in specialising" when the dictionary "is lambda-bound" ([GHC Specialise.hs](https://github.com/ghc/ghc/blob/master/compiler/GHC/Core/Opt/Specialise.hs)). **Rust:** explicit `dyn` trait objects with a per-call lookup ([Rust book](https://doc.rust-lang.org/book/ch18-02-trait-objects.html)) |
| Separately compiled libraries | The caller cannot see the function body | **GHC:** will "never automatically specialize" an imported call without `INLINABLE`/`INLINE` or `-fspecialise-aggressively`; `base` stays unspecialised unless rebuilt ([Well-Typed, part 1](https://well-typed.com/blog/2024/04/choreographing-specialization-pt1/)). **Swift:** only within a module, except the standard library ([OptimizationTips](https://github.com/swiftlang/swift/blob/main/docs/OptimizationTips.rst)). **Rust:** instantiates the library's generic functions in the calling crate ([rustc dev guide](https://rustc-dev-guide.rust-lang.org/backend/monomorph.html)). **Scala.js:** ships intermediate code and optimises at link time ([pipeline](https://www.scala-js.org/doc/internals/compile-opt-pipeline.html)) |
| Whole instances | Specialising an instance copies every method at every type | **GHC:** refuses by default; it caused "a huge and entirely unnecessary blowup in program size" ([GHC Specialise.hs](https://github.com/ghc/ghc/blob/master/compiler/GHC/Core/Opt/Specialise.hs)) |
| Instances built from other instances | Needs specialising on a dictionary that is itself polymorphic | **GHC:** behind `-fpolymorphic-specialisation`, off by default and "may lead to incorrect runtime results" ([GHC flags](https://downloads.haskell.org/ghc/latest/docs/users_guide/using-optimisation.html)) |

The two strategies differ in what happens at the limit. Rust has no fallback, so unbounded cases are rejected or the programmer writes `dyn`.
GHC and PureScript always have dictionary passing as a fallback, so every program compiles and the unspecialised parts keep paying.

**Not sourced:** how often these cases occur in real code, as a share of calls or of run time. No source measures it.
Smallest study: instrument the PureScript optimiser to count, over a few large open-source applications,
call sites where the dictionary is statically known against those where it is not.

## 5. Design rules that keep it cheap

Each rule is paired with its cost. None is recommended over another here.

| Rule | Evidence that it helps | Cost |
|---|---|---|
| One instance per type and class | Rust enforces it with overlap and orphan rules ([Rust reference](https://doc.rust-lang.org/reference/items/implementations.html)). GHC needs a flag to specialise when "the selected instance is incoherent", and notes it "makes the choice of instance non-deterministic" ([GHC flags](https://downloads.haskell.org/ghc/latest/docs/users_guide/using-optimisation.html)) | Users cannot supply a second instance for a type without a wrapper type |
| Whole-program compilation | Jones and PureScript's optimiser both get smaller output ([Jones, 2001](https://mail.haskell.org/pipermail/haskell/2001-February/006761.html); [README](https://github.com/aristanetworks/purescript-backend-optimizer)). Swift reports up to 5x ([Swift blog](https://www.swift.org/blog/whole-module-optimizations/)) | Not incremental in PureScript's optimiser ([README](https://github.com/aristanetworks/purescript-backend-optimizer)) |
| Ship optimisable code with libraries | Scala.js `.sjsir` files ([pipeline](https://www.scala-js.org/doc/internals/compile-opt-pipeline.html)); GHC `INLINABLE` ([GHC pragmas](https://downloads.haskell.org/ghc/latest/docs/users_guide/exts/pragmas.html)) | GHC keeps every interface in memory, which is why it limits exposed bodies by default ([Well-Typed, part 1](https://well-typed.com/blog/2024/04/choreographing-specialization-pt1/)) |
| Specialise by default, not by annotation | GHC's opt-in model leaves calls unspecialised until the library author adds a pragma ([Well-Typed, part 1](https://well-typed.com/blog/2024/04/choreographing-specialization-pt1/)) | Specialising everything cost +30% compile time for under 1% on Cabal ([Well-Typed, part 2](https://well-typed.com/blog/2024/06/choreographing-specialization-pt2/)) |
| Inlining that is guaranteed, not heuristic | PureScript's optimiser needs directives "to get the most out of it" ([README](https://github.com/aristanetworks/purescript-backend-optimizer)). Rust's `inline` "is a hint. The compiler may ignore it" ([Rust reference](https://doc.rust-lang.org/reference/attributes/codegen.html)) | Forced inlining of a recursive function can make GHC diverge ([GHC pragmas](https://downloads.haskell.org/ghc/latest/docs/users_guide/exts/pragmas.html)) |
| Report missed specialisations | GHC's `-Wall-missed-specializations` names the function and the fix ([Well-Typed, part 1](https://well-typed.com/blog/2024/04/choreographing-specialization-pt1/)) | None stated |
| Known effect type compiled to statements | PureScript magic do ([MagicDo](https://hackage.haskell.org/package/purescript-0.15.8/docs/Language-PureScript-CoreImp-Optimizer-MagicDo.html)) | Covers only the built-in types |
| Uncurried calls | PureScript's one-argument functions are a separate cost from dictionaries ([PureScript book](https://book.purescript.org/chapter10.html)) | Not measured in any source |
| Cheap dictionaries where they remain | PureScript 0.13.3 stopped building empty dictionaries; 0.15.3 hoists dictionary applications ([PureScript changelog](https://github.com/purescript/purescript/blob/master/CHANGELOG.md); [v0.15.3](https://github.com/purescript/purescript/releases/tag/v0.15.3)) | No figures published |

## What a performance requirement can and cannot rest on

Supported by the sources:

- A whole-program optimiser over dictionary-passing output recovers 25-35% run time on JavaScript, by its authors' account.
- Specialising everything is not free and not always useful: +30% compile time for under 1% on one large native program, against 0.635 s down to 0.172 s on a small one.
- With whole-program dead-code removal, specialisation has reduced output size in every reported case.
- Some code cannot be specialised in any of the languages surveyed, so a fallback or a rejection rule is needed.

Not supported by any source found:

- The isolated cost of a dictionary argument on a JavaScript engine.
- The cost of bind for user-defined monads and transformer stacks in JavaScript.
- A like-for-like comparison of direct style, generators, `async`/`await` and continuation passing.
- Compile-time cost of whole-program specialisation for a JavaScript target.
- The share of real call sites that cannot be specialised.

The three benchmarks described above (sections 1, 3 and 4) would fill the first, second, third and fifth gaps. They need only a JavaScript engine, not a Pynkie compiler.

## Sources that could not be read

- [Jones, "Dictionary-free Overloading by Partial Evaluation", PDF](https://web.cecs.pdx.edu/~mpj/pubs/pepm94.pdf): the PDF text could not be extracted.
  Claims here come from the [abstract page](https://web.cecs.pdx.edu/~mpj/pubs/pepm94.html) and the author's [2001 mailing-list post](https://mail.haskell.org/pipermail/haskell/2001-February/006761.html). The paper's tables were not checked.
- [GHC issue 24584](https://gitlab.haskell.org/ghc/ghc/-/issues/24584) on hello-world bundle size: blocked by an access check. Its figures are not used.
- [Leijen, "Type Directed Compilation of Row-Typed Algebraic Effects", technical report PDF](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/08/algeff-tr-2016-1.pdf): Koka's selective continuation-passing transform for JavaScript. The PDF text could not be extracted, so no figures are taken from it.
