# Functional programming books for Pynkie

This draws together seven reading notes in [research_notes/Functional programming books for Pynkie](../research_notes/Functional%20programming%20books%20for%20Pynkie/) and maps them onto Pynkie's recorded decisions (ADRs 0001 to 0029 on `main`, 31 December 2026). The sources are The Little Schemer, The Seasoned Schemer, Structure and Interpretation of Computer Programs (SICP), Professor Frisby's Mostly Adequate Guide, the J-Bob proof assistant from The Little Prover, and a preview of The Reasoned Schemer.

The book side is each reader's paraphrase with page or section locators in the notes. The Pynkie side is reasoning from the ADRs, not prototyped. Nothing here proposes cutting a feature: each cost is answered with a design or a decision to make.

## Claims this report rests on

| claim | source | status |
|---|---|---|
| A result built by a spread around the recursive call, `[f(x), ...go(rest)]`, is rewritten onto the core builder; a prepend onto an accumulator, `[x, ...acc]`, is not and gets a warning | ADR 0021, consequences ("The second rewrite") | verified |
| `&&` and `||` are library operators and no ADR states that they short-circuit | ADR 0029 operator list; keyword search of `docs/adr` | verified as absent by search only |
| No ADR says how a module exports a type without its constructors | keyword search of `docs/adr` and `GLOSSARY.md` | verified as absent by search only |
| ADR 0026 defines local definitions but does not say whether they may be recursive or mutually recursive | read of ADR 0026 "Local bindings"; keyword search | verified as absent by search only |
| No ADR names a lazy value, a stream type, memoisation, `traverse`, `Effect.all` or a concurrency primitive | keyword search of `docs/adr` | verified as absent by search only |
| `Divisible` carries both `/` and `%`, and every integer and float type joins through it | ADR 0029 ladder table | verified |
| A fair-interleaving `bind` is associative only up to answer order | reader's memory | unverified; a small miniKanren-shaped prototype settles it |
| A persistent queue needs memoised laziness to keep its amortised bound | reader's memory (Okasaki) | unverified; check against the source before designing `Queue` |

"Absent by search" covers the ADRs on `main` only. The option sheets on prototype branches were not read, so a name such as an early-exit fold may already be listed there.

One reader finding is contradicted by the first row. Two notes say the textbook "build the answer around the recursive result" recursion would warn in Pynkie and ask for a new rewrite. ADR 0021 already has that rewrite. Both notes carry a correction. What remains open is narrower: the accumulator shapes in section 3.

## Summary

| Idea from the books | Pynkie today | Status |
|---|---|---|
| Substitution as the model of evaluation | Strict, no mutation (ADR 0002) | Held for all pure code; worth a step-view tool |
| Structural recursion as the first loop | Depth bounded by memory (ADR 0013), list rewrites (ADR 0021) | Covered; accumulator appends open (3) |
| Data defined by its operations, behind a barrier | `pub` per definition (ADR 0011) | Constructor visibility undecided (1) |
| Local recursive helpers | Local `fn` (ADR 0026) | Recursion in local definitions unstated (2) |
| Delayed evaluation, streams, user control forms | Strict; `Unit -> a` as a delay | Lazy type, short-circuit rule, self-reference undecided (4) |
| Memoisation | No mutation in source | Needs a core or compiler facility (5) |
| Sequence pipelines | Array `List`, data-last, `|>` | Fusion and a lazy sequence to prototype (3, 4) |
| Monad versus applicative, traverse | `Mappable` and the sequencing class | Combining independent values undecided (6) |
| Escapes, generators, coroutines | `Step` and `loop` (ADR 0022), typed failure (ADR 0006) | Expressible as values; library names to choose (7) |
| Assignment, shared state, concurrency | `Ref` through `Effect`, scoped tasks (ADR 0006) | Primitives to design (8) |
| Laws for every interface | `Seq.checkLaws`, property tests (ADR 0025) | Generalise to every class (9) |
| Generic arithmetic and coercion | No implicit conversion (ADR 0012), numeric ladder (ADR 0029) | Coercion avoided; `Rational` and `Complex` fit to test (10) |
| Languages as programs | Views respell only (ADR 0020) | Embedded languages as values; compiler notes (11) |
| Teaching by small questions and earned abstractions | Book planned | Method to adopt (12) |

## Functional philosophy

**Purity keeps the simple model.** SICP teaches evaluation by substitution and then loses it when assignment arrives. Pynkie never loses it. The notes suggest selling purity to TypeScript writers as three permissions: inline any definition, reorder pure steps, share any value without a defensive copy. An editor action that inlines a call and simplifies, and a trace view that shows reduction steps, would make that visible with no prover.

**Abstraction is found, not announced.** Every source introduces a higher-order function only after several near-identical first-order ones exist. That is also a TypeScript writer's refactoring habit, so it is the order the Pynkie book should use.

**An interface without laws is only indirection.** The Mostly Adequate Guide states laws as runnable equations and refactors with them. J-Bob shows that a theorem has the same shape as a property test. See section 9.

**A small core that explains itself.** The Schemer books and SICP grow everything from a handful of forms and close with an evaluator written in the language. ADRs 0021 and 0029 already point this way. A closing chapter "a Pynkie evaluator in Pynkie" is a capstone and a stress test for sum types, `match` and ADR 0013.

## Decisions the books expose

### 1. Hiding a type's constructors

SICP's data abstraction, its symbolic-algebra simplifier and the Little Schemer's representation changes all rely on callers being unable to build or inspect a value directly. Structural records expose layout by design, so the barrier has to come from a sum type exported without its cases, ideally with the cases still usable in patterns when the author wants that. The same decision governs deriving: structural equality is wrong for a type with several representations of one value, such as an unreduced rational. Needs an ADR amending 0011.

### 2. Recursion in local definitions

The Seasoned Schemer spends chapters on local recursive helpers: they stop passing unchanged arguments and keep a helper's assumptions out of reach. State in an ADR that local definitions may be recursive and mutually recursive, and add a closure-capturing nested helper to the test sets of ADR 0013 (twins) and ADR 0021 (a captured rest is sliced as written).

### 3. List building beyond the two rewrites

ADR 0021 makes the textbook recursion linear. Still open: an accumulator grown by append (`[...seen, x]`), the reversed-prefix shape, and pipelines of `map`, `filter` and `reduce` that allocate an array per stage. Purity makes fusing adjacent stages legal. The question a prototype must answer is which crash surfaces first when two fused stages can both crash. Library names such as `scan`, `pairwise` and an early-exit fold remove most hand-written accumulators.

### 4. Delay in a strict language

Four notes reach the same cluster from different chapters:

- **Short-circuiting.** A user-written control form evaluates every argument. Decide whether `&&` and `||` are a compiler special case or whether a parameter can be marked delayed. A delayed-parameter marker would also serve `Option.getOrElse`, assertion messages and parser alternation.
- **One lazy value and one lazy sequence.** A `Lazy<a>` and a pull-based sequence beside the array `List`, sharing function names with `List` through the type classes. Keep the pure sequence apart from an effectful source that owns merging, time and cleanup; a TypeScript writer hears "stream" as the second.
- **Self-referential values.** Recursive parsers and self-defined sequences need a value that mentions itself under a lambda. Decide whether that is allowed with a check that the reference is delayed, and what the initialisation order of top-level values is across a module cycle (ADR 0011 allows cycles inside a package). The JavaScript default is a runtime error, which Pynkie should turn into a compile-time one.
- **Stack safety of thunk chains.** Forcing a long chain of suspended tails is the case ADR 0013 promises to survive. Prototype it.

### 5. Memoisation

Three notes independently conclude that memoisation is observationally pure, so it should not need `Effect`, yet its cache cannot be written in Pynkie source. ADR 0021 limits the core to what Pynkie cannot express, and this qualifies. The library shape should make self-reference explicit, for example `memo((self, n) => ...)`, so internal recursive calls go through the cache. `Lazy<a>` needs the same facility. Design points: key equality through type classes, cache lifetime, behaviour under concurrent tasks and what a crash inside the function leaves behind.

### 6. Combining independent values

The Mostly Adequate Guide separates dependent steps from independent ones and its hardest practical pages are about mixed containers. Pynkie's single `Effect` with `Result` steps joining a block (ADR 0022) removes the nesting. What is missing is the independent case: a guessable `Effect.all` over lists, tuples and records, a clearly named concurrent form, the same for `Result` and `Option`, and an error-accumulating validation type (one instance per type under ADR 0027 means it cannot be a second instance on `Result`). Do not let "combine" mean sequential in one type and concurrent in another without saying so.

### 7. Control without continuations

Every escape idiom in The Seasoned Schemer has a value-level form: an early-exit fold over ADR 0022's `Step`, `Option` for "try this subtree, else the sibling", typed failure with `handle` for aborting inside `Effect`, and a suspended sequence for generators. The `Done` wrapper should compile to a plain loop exit where the function is known, as ADR 0022 does for `loop`. Whether to offer `yield`-style sugar, which a TypeScript writer will guess, is a separate syntax decision.

### 8. State, time and concurrency

SICP's chapter on state gives a design order: model state as a pure step function folded over events first, a `Ref` second, concurrency last. For shared cells, `Ref.update` with a pure function is atomic by construction because a pure function cannot yield, so make it the default spelling and make read-then-write the unusual one. Locks belong as bracketed combinators on ADR 0006's cleanup. `Random` and `Clock` as services give seeded and virtual implementations for tests. A deterministic scheduler fed by ADR 0025's choice record is worth a prototype.

### 9. Laws as declarations

Generalise `Seq.checkLaws` to `Mappable`, `Eq`, `Ord` and each level of the numeric ladder, run on derived generators. State the caveats honestly: `Float` addition is not associative and `Int` crashes on overflow, so equations hold "when both sides produce a value". J-Bob shows a checker that only verifies steps can be small (its reader counted under 900 lines), which makes a later proof tool over the serialized middle stage realistic. Open: whether `law` is a language form or a convention over ordinary functions. An opt-in totality check on structurally decreasing recursion would help both law checking and coding agents (ADR 0007).

### 10. Numbers and open-ended types

SICP's generic arithmetic needs runtime tags, a coercion table and a type tower. Coherent type classes and no implicit conversion avoid all three. Two fits to test by prototype: a user-defined `Rational` and `Complex` against the ladder, since `Divisible` carries `%` as well as `/`; and scalar-times-vector, which a single-parameter class cannot type. Heterogeneous collections chosen at run time need a documented answer: records of functions work today, existential types are the alternative.

### 11. Languages and the compiler

- Embedded languages are values: a sum type for the syntax, an evaluator, type classes and operator aliases for the surface. Offer both extension shapes on purpose and document when to use which.
- "Analyse once, run many times": a DSL that compiles its tree to closures is also a stress test for ADR 0013.
- Desugar in named passes to a small typed tree, keeping source spans so errors speak surface Pynkie. Do not call that tree "core", since the glossary uses Core for the primitive module.
- Preserve tail position through every lowering, and check it on the lowered tree.
- ADR 0013's twins are SICP's explicit stack: a liveness pass decides what is saved, and popped slots should be cleared so the stack does not retain garbage.
- In JavaScript emission, pass a destination and an exit down the generator to get clean statements without wrapper functions.
- A small reference interpreter over the middle stage gives a differential-testing oracle for the JavaScript output and for the self-hosted compiler (ADR 0009).

## Efficient data structures

- `Dict` and `Set` as balanced trees or hash tries with structural sharing and bulk union and intersection. Take ordering and equality from the type's instance, never from a function passed at construction: one instance per type guarantees two sets agree, so they can be merged structurally.
- A persistent `Queue` and `Deque`, since neither end of an array `List` is cheap to remove from, and a priority queue with a documented stable order for equal keys.
- The builder pattern of ADR 0021 extended to dicts, for bulk construction.
- Values with no observable identity, so the compiler may share, copy or cache freely. `Ref` is the one value with identity, and its equality should be named as such.
- Derived equality, ordering and debug printing on very deep structures must respect ADR 0013 too.

## Teaching and fun

- Ask the reader to predict, show a plausible wrong version and its real output, repair it, then name the rule. Rules can double as lint messages and diagnostics: what the operation accepts, what it got, the form to write instead.
- Earn each name with a pain first. For TypeScript readers: an aliasing bug, then pipes, then `Option` and `Result`, then `Effect`, then classes and laws.
- Use guessable names. Open spellings the Mostly Adequate reader flagged: `pure` against `of`, `bind` against `flatMap`, and `flat` or `flatten` for joining a nested value. Aliases a reader brings from other libraries could produce errors that name the Pynkie spelling, as ADR 0017 does for `=>`.
- Showcase programs that are small and unlike web server code: a picture combinator library with live preview, a digital-circuit simulator as data, a constraint network where undo is free because old versions persist, a symbolic simplifier, Huffman coding over `Bytes`, and a small relational library.
- A page mapping each JavaScript habit (`break`, `yield`, reassignment, a module-level cache, `Promise.all`) to its Pynkie form.

## Suggested next steps

ADRs to write: constructor visibility (1), local recursion (2), short-circuiting and delayed parameters (4), recursive value initialisation (4), the lazy value and sequence types (4), memoisation in the core (5), combining independent values (6), concurrency primitives (8), laws (9).

Prototypes: pipeline fusion and crash order (3), thunk-chain depth (4), `memo` (5), `Rational` and `Complex` against the ladder (10), a CPS `Search` type and fair `bind` against ADR 0013 (4, 11), a deterministic scheduler (8).

## Source coverage

| Source | What was read | Limits |
|---|---|---|
| The Little Schemer | Chapters 6, 8, 9 closely; 1 to 5 and 7 sampled; text from OCR | The scan lacks chapter 10 (the evaluator), the end of chapter 9 and some interior pages |
| The Seasoned Schemer | All 169 PDF pages, as images | The scan lacks many pages in chapters 15 to 20 and everything after printed page 194 |
| SICP chapters 1 and 2 | Prose and section summaries | Exercises and several subsections skimmed; figures not seen |
| SICP chapter 3 | Prose, PDF pages 322 to 519 | Exercises skimmed; figures not seen |
| SICP chapters 4 and 5 | Prose of most sections | Parts of 4.1, 4.3, 4.4 and much of chapter 5 skimmed; listed in the note |
| Mostly Adequate Guide | All 146 pages as text | This PDF ends at chapter 12, so no monoid chapter; diagrams not seen |
| J-Bob | `j-bob.scm` and language file read, proofs sampled; nothing executed | ACL2 version not read |
| The Reasoned Schemer | All 10 pages | A preview with no technical content; the relational themes are background from the reader's memory, marked as such |

Complete copies of the two Schemer books and the full Reasoned Schemer would close the largest gaps. No reader's claim about a book was re-checked against the PDF by a second reader.
