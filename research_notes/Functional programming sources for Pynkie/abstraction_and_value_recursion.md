# Constructor visibility, abstract types and value recursion: notes for Pynkie

Read:

- Alexis King, [Parse, don't validate](https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/) (2019), whole post with footnotes, cited by section ("Parse").
- Alexis King, [Names are not type safety](https://lexi-lambda.github.io/blog/2020/11/01/names-are-not-type-safety/) (2020), whole post with footnotes, cited by section ("Names").
- Don Syme, *Initializing Mutually Referential Abstract Objects: The Value Recursion Challenge* (2005), all 22 pages as extracted text, cited by section and page ("Syme").

Not seen: linked posts and papers (including Syme's technical report), and the paper's typeset figures.
"(memory)" marks a claim from memory that was not checked. "(inference)" marks my own conclusion.
ADRs searched for constructor visibility, opaque types and top-level initialisation order: none decides either for user types or values (a grep of `docs/adr/` and `GLOSSARY.md`; only `Bytes` is called opaque, ADR 0012).

## 1. Parse into a type that keeps the answer

### Findings
- A validator and a parser can run the same check; only the parser's result type records that it passed (Parse, "The power of parsing").
- Weakening a result to `Maybe` pushes impossible cases onto every caller; strengthening the argument moves the check to where the data arrives ("Turning partial functions total").
- Scattered checks mean a program may act on part of its input before rejecting the rest ("The danger of validation").
- Advice: pick structures that rule out bad states (a map over a pair list), be wary of functions that return nothing and exist to fail, and parse in several passes where needed ("Parsing, not validating, in practice").

### For Pynkie
- ADR 0003, 0021, 0029: ship a constructive `NonEmpty` (first element plus list) in the standard library, with `toList` and the list-like instances so the vocabulary is not lost.
- ADR 0005, 0023: the boundary check validates shape only. A derived decoder that returns the refined type is the parse step; document the two as different layers.
- ADR 0006, 0007: a diagnostic could point at a function whose only result is "failed or `Unit`" and suggest returning the refined value (idea).

## 2. Opaque types and what `pub` exports

### Findings
- A type that cannot express an invariant can still get it from a hidden constructor and a smart constructor (Parse, "Parsing, not validating, in practice"; Names, "Newtypes as tokens").
- This is weaker than a constructive type: the home module is trusted, and consumers cannot pattern-match on the guarantee, so they write "impossible" branches that keep compiling after the type changes (Names, "Intrinsic and extrinsic safety", "Revisiting non-empty lists").
- Keeping it safe takes a written invariant, review of every change, no escape hatches and a small trusted module; libraries hold this better than churning application code ("Newtypes as tokens").
- A wrapper that is freely wrapped and unwrapped adds noise. Good uses: a second instance, reordering type parameters, keeping secrets out of logs, separating units ("Other newtype use, abuse, and misuse"). In short, "a name is not type safety" (King, "Names").

### For Pynkie
- ADR 0011, 0017: decide what `pub type` exports. Recommended: `pub type` exports the cases, which is a TypeScript writer's guess; `pub opaque type` exports the name only. The modifier is a property of the type, so `pub` keeps its one meaning. Same words in Paren and Curry. (Gleam spells it this way, memory.) An error for constructing or matching from outside names the module's public constructors.
- ADR 0003: records are structural, so `type Stats = { ... }` cannot hide anything. Opacity needs a declared type: `opaque type Email { Email(text: String) }`.
- ADR 0019, cost: that wrapper allocates a tagged object. Measure it; if it matters, unbox single-case, single-field opaque types, which amends ADR 0019's runtime form and needs its `Some(None)` objection checked (an unboxed wrapper inside another type stays distinct only if that outer type is tagged).
- ADR 0011: the publish-time API diff should treat an opaque type's cases as private, so the representation can change freely.
- ADR 0032: test files see only `pub`, so a property test beside the module exercises exactly the surface King says to test. Nothing to change; worth saying in the docs.

## 3. Back doors around an opaque type

King's example: derived `Generic` or `Read` instances build an empty `NonEmpty` without the constructor (Names, "Newtypes as tokens"). Pynkie has more such doors, so each needs an answer (all inference).

### For Pynkie
- **JavaScript callers (ADR 0005, 0019, 0023).** A sum value is a plain tagged object, so a caller can write `{ tag: "Email", text: "x" }` and the shape check accepts it. Solve: an opaque type may declare a pure invariant function, which the boundary check runs on arguments and foreign values after the shape check, as it already range-checks `Int`. Emit a brand and no fields in `.d.ts`. An opaque type with no invariant declared is listed beside the trust markers. The cost falls only on boundary crossings. A `WeakSet` of genuine values would fail across two copies of a module, which ADR 0019 rules out.
- **Derived decoders (ADR 0003, 0005).** The generic description must not build an opaque value from outside. Deriving is requested in the home module, and construction goes through the invariant, so a JSON decoder fails with a typed failure.
- **Derived `Mappable` (ADR 0003, 0029).** Mapping over an ordered or deduplicated wrapper can break it. Derive it only for a type with no invariant, or let the author write it.
- **Wrapper types (ADR 0011).** "Derives every instance of the wrapped type" must mean instances visible from the wrapper's declaring module, and a wrapper of an opaque type stays opaque.
- **Derived generators (ADR 0025).** Generate through the invariant (bounded `filter`), or let the module give a generator built from its smart constructors. Command sequences over the public API suit containers.
- **Printed counterexamples (ADR 0025).** "As Pynkie source" cannot use a hidden constructor. Print the smart-constructor call, or the shrunk record alone with a readable `Debug` form marked as not source.
- **`Debug` (ADR 0029, 0014).** It shows structure only when derived, so a secret-holding type simply does not derive it. Check that `dbg`, traces and test reports honour this.
- **Literals (ADR 0012, 0026).** `Email.parse("a@b.c")` returns `Option` even for a constant. Pynkie is pure, so the compiler could run the parser at build time on literal arguments and report a bad literal, giving smart constructors the comfort of literals (idea, needs a design).

## 4. Value recursion in a strict language

### Findings
- Without recursive values, programmers fill holes with mutable cells or nulls, or expose an abstract type's representation (Syme §1 p1-2, §4.1 p10-11).
- An immediate dependency is a reference read while the bindings are being built; a delayed one is read later from inside a closure. In general the two cannot be told apart statically (§2.2 p4).
- Syme's mechanism makes each binding of a recursive group a lazy cell, forces them in order, and fails at run time on an immediate cycle. Plain recursive functions pay nothing (§2.1 p3, §2.3 p4-5, §2.6 p7-8). The compiler warns on use and rejects obvious cases such as `x = x + 1` (§2.5 p7).
- Real cases: caching a function inside its own recursion (§3 p8-9), automata states (§4 p9-10), codecs for recursive data, where a `delay` combinator breaks the immediate cycle (§5 p11-12), and widget graphs (§6 p12-14).
- Initialisers with effects make the order observable and risky; .NET and Java class initialisers can show null across mutual references (§2.7 p8, §7 p15-16).
- A `Delayable` type class could mark the types that may sit in a cycle (§8 p19).

### For Pynkie
No ADR says whether a top-level or local value may refer to itself, or in what order values are built. This needs its own ADR, touching 0002, 0011, 0017, 0019, 0026.

- **Order.** The compiler sorts top-level values by what they read, over the whole package, so source order does not matter. This fits ADR 0011, which already checks a module cycle as one unit.
- **Recursion.** Allow it. References under a function definition are delayed. A cycle made only of direct reads (`x = x + 1`, Syme's unbroken codec pair) is a compile error that names the cycle and the fix.
- **Unclear cases.** `x = make(() -> x)` depends on whether `make` calls its argument. Compile such groups to lazy cells with a check. Pynkie's initialisers are pure, so unlike Syme's setting the outcome does not depend on timing or order of effects: a bad cycle fails on every load, and `pynkie check` or `test` can force all top-level values and report it before release (inference; `trust pure` foreign calls are the exception, ADR 0037). This avoids a whole-program "does it call its argument" analysis, under which editing a dependency's body could stop dependants compiling.
- **A `lazy` combinator.** Give recursive codecs, parsers and generators a `delay`/`lazy(() -> codec)` in the library (§5; ADR 0025's recursive generators need it too). A type class like Syme's `Delayable` is possible with ADR 0003's classes.
- **Derived instances (ADR 0003).** Instances for mutually recursive types are mutually recursive values. The compiler must generate them with delayed references, or derivation itself crashes at load.
- **ES module cycles (ADR 0019, 0016).** Modules of a package may import in a cycle and each becomes one ES module. A top-level value read across the cycle before its module has run throws a `ReferenceError`, and which module runs first depends on who imported first (memory; verify with two files in Node). Top-level `await` is already banned and does not help. Solve without runtime cost: move the values of a cyclic group into one file under `dist/_pynkie/`, in sorted order, and re-export them from their modules. This amends ADR 0019's one-file-per-module layout for such groups only.
- **Depth (ADR 0013).** Forcing a long chain of lazy cells is recursion and must go through the same depth-safe path.
- **Services (ADR 0014).** Service records that refer to each other hold functions, so they are delayed and need no special form.

## Open checks
- The ESM cycle behaviour above (two-file Node script).
- Whether F# kept initialisation graphs with a warning (memory: yes), as evidence of how users fare with the run-time check.
- Allocation cost of single-field opaque wrappers.
