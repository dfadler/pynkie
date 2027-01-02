# Scala talks: what Pynkie can take

Source: nine YouTube auto-captions (batch `scala.txt`). Captions mis-hear names and numbers; unsure ones are marked. Claims about what Pynkie has are from its ADRs; "not found" means a grep of the ADRs did not turn it up, not that it was ruled out.

Links:
[Style] https://youtu.be/kkTFx3-duc8 ·
[Effects] https://youtu.be/9TR--8gAcZ8 ·
[Types] https://youtu.be/_XQARZFWaXo ·
[Toolz] https://youtu.be/HTy2hBwTPTY ·
[Monads] https://youtu.be/B1FSxbmZpCE ·
[HTTP] https://youtu.be/0oVpLdgZqpE ·
[Noise] https://youtu.be/T_5lDvGFjY8 ·
[Intro] https://youtu.be/jQ65HiG5m3c ·
[Lean] https://youtu.be/IugW666w-M8

## 1. Ideas

### Upgrades that silently change meaning
1. **Report changed resolution across an upgrade.** Scala is changing how it ranks competing type-class instances; code can still compile and behave differently, so the team built a compiler warning for exactly that and delayed the change a version. They tried about 1,500 community projects and roughly a dozen broke. [Lean]
   - For Pynkie: a command that checks a program under two editions (or two dependency versions) and lists every call site whose resolved instance or definition differs. One instance per type removes ranking, but not changes in *which* definition a name or superclass method reaches. ADR 0003 (hierarchy changes through editions), 0024, 0007 (structured output for agents).
2. **Superclass triangles must never be ambiguous.** Asking only for a `Functor` while holding both an applicative and a monad instance was an ambiguity error for years; libraries worked around it with manual priority hierarchies. [Lean] Put this exact triangle in the type-checker test corpus. ADR 0003, 0027.

### Concurrency (no combinator names found in the ADRs)
3. **Make parallel failure deterministic.** With two failing branches, which error the parallel combinator returns depends on timing; the speaker calls it a caveat to know. [Effects] Pynkie promises replay and seeds (ADR 0007, 0038), so define it: report the first in *argument* order among those that ran, or keep all failures, and have replay record completion order. ADR 0006.
4. **Sequential to parallel should be a visible, small edit.** Renaming `mapN` to `parMapN` changes nothing else and is praised as explicit. [Effects] Give `Effect.all` / `Effect.allParallel` (same shape) rather than implicit parallelism. ADR 0006, 0029.
5. **A scheduling view instead of hand-added debug calls.** The teacher wrote his own `debug` extension (borrowed from FS2) to print the thread, because nothing else showed whether code ran in parallel. [Effects] `pynkie trace` could draw task start, stop and overlap from the runtime. ADR 0014 tracepoints, 0007.
6. **Long pure work starves other tasks.** The talk spends a section on async boundaries and a separate pool for blocking calls, and says Cats Effect 3 replaced a passed-around "blocker" object with a single `IO.blocking` constructor. [Effects] On JavaScript a pure loop holds the event loop, and ADR 0006 stops tasks only between steps, so a timeout cannot fire mid-loop. The per-fiber depth counter (ADR 0013) could also be a step budget that yields; add a foreign-declaration mark (or target service) for "run this in a worker". ADR 0005, 0006, 0013.
7. **Acquire in parallel, release in a defined order.** Resources as values compose, including parallel acquisition with parallel release, and a background task is itself a resource. [Effects] Scope-registered cleanup (ADR 0014) should state release order when the acquiring tasks ran in parallel.

### Services and testing
8. **Fake that falls through to the real thing.** With another team's service half built, one speaker put a mock in front of the real HTTP client: handled routes hit the mock, the rest go to the network, and the mock shrinks as the real one grows. Two lines. [HTTP] Pynkie has `unimplemented ... with` overrides (ADR 0014) and replay that fails on an unrecorded call (ADR 0038). Add a delegating form: `real with { get: ... }` on any service value, plus a per-route "not mine, pass on" result for request-handling services.
9. **In-memory client from a handler.** Because a server is a function from request to response, a client is built straight from it and tested with no port. [HTTP] A first-party HTTP platform should ship `Http.client(handler)` as its fake, fitting `simulate` (ADR 0038).
10. **Collect all failures as a plain function.** Form and config validation need every bad field, which fail-fast sequencing cannot give; Scalaz/Cats users need a separate validated type. [Toolz] With open failure cases, offer `Result.all` / `Effect.allValidated` returning a list of failures, so users do not learn a second abstraction. ADR 0006, 0010.

### Types, tools, output
11. **Derivation must not be needed to type-check.** Macros whose result type is only known after expansion broke editor support; Scala settled on macros whose declared type is the type you get. [Style] State the same rule for `deriving`: the class declaration alone gives the types, so queries never run a deriver. ADR 0003, 0007.
12. **Derivation size belongs in the speed corpus.** Recursive implicit construction works at about 10 fields and not at about 200 (speaker's rough figures). [Lean] Add wide records and large sum types to compile-time tests. ADR 0003, 0009.
13. **Generated code must produce no warnings.** One maintainer says generated code's warnings filled the heap; fixing them took one package from about 4 h to 1 h 55 min (figures as heard). [Lean] Bindings from `.d.ts` (ADR 0005, 0014) should be warning-free by construction, and repeated diagnostics grouped by code. ADR 0015.
14. **Default output should be the useful one.** One talk argues that noisy defaults (`df`) are a broken tool even if flags fix them, and that noise costs people who think they filter it. [Noise] Test `pynkie`'s default output for `build` and `test` on success and on one failure. ADR 0015; agents pay per line (ADR 0007).

## 2. Pain points, and whether Pynkie avoids them

| Pain | Source | Pynkie |
|---|---|---|
| `Future` runs eagerly, so inlining a value changes behaviour | [Effects] [Intro] | Avoided (ADR 0002) |
| Function type hides failure and effects ("lying" signature, credited to Rúnar Bjarnason, caption garbled) | [HTTP] [Lean] | Avoided (ADR 0006) |
| Composing two kinds of failure or monad is painful | [Lean] | Avoided for failures and services (ADR 0006); other stacks not addressed |
| Blocking calls starve the shared thread pool | [HTTP] [Effects] | Different on JavaScript; CPU starvation is open (idea 6) |
| Imports needed, in the right order, to get instances and syntax | [Toolz] [Intro] | Avoided: one instance, no instance imports (ADR 0003, 0011). Operators do need imports (ADR 0027) |
| Missing-instance errors give no hint | [Lean] | Partly: error corpus (ADR 0003). The fix should name the package or wrapper to add |
| Internal type elaborations dumped into errors; speaker says sometimes impossible to fix | [Lean] | Risk: inferred rows are long. Hover summary and "step's own type" rule help (ADR 0006, 0010) |
| Computed types destroy types as documentation | [Lean] | Avoided (no type-level programming); inferred rows are the nearby risk, and `pynkie` can write annotations (ADR 0007) |
| Two kinds of function (method vs value) that compose differently | [Intro] | Avoided |
| `_` means several things; teacher says everybody is confused | [Intro] | Partly: `_` is Hole, pattern wildcard and open instance parameter (GLOSSARY, ADR 0027). Error messages should say which one is meant |
| Two libraries name the same ideas differently (apply vs cartesian; "ops" and "syntax" swapped) | [Toolz] [Intro] | Avoided by one standard library; concrete names (ADR 0003) |
| Long infix or combinator chains: readers cannot tell verbs from nouns; readers don't know clever operators | [Style] | Risk with user operators (ADR 0027). Query/hover should show the function name behind an operator |
| One huge expression with nothing named | [Style] | Not a language matter; `dbg` and tracepoints help (ADR 0014) |
| `foldLeft` with a tuple of accumulators: positions hide data flow | [Style] [Lean] | Not avoided (opportunity A) |
| Build tool and web framework started simple and grew complex | [Lean] | One binary (ADR 0015) |
| Easy things are not easy; language drifted into niches and newcomers stay away | [Lean] | Open (opportunity C) |
| Learning curve; teams train poorly | [HTTP] [Toolz] | Partly: concrete names first, guide from compiler (ADR 0003, 0007) |
| Mutable state and reference equality bugs | [Style] | Avoided |

## 3. Opportunities

**A. Named accumulators in pure code.** The language's designer, twice, years apart, says a local `var` updated in a loop is clearer than a tuple fold when two or three totals change, is invisible from outside, and that people contort code to avoid it. [Style] [Lean] Pynkie has no mutation outside effects. A pure form with named state, for example `for (x of items) with { price = 0, discount = 0 } { price = price + x.price }`, desugaring to a fold over a record, gives the readable version with purity intact. This is very near what a TypeScript writer would guess. ADR 0017, 0006 ("reference created by an effect"), 0021 (rewrite list building too). Not found in any ADR.

**B. Streams.** Returning every database row as a chunked JSON response in constant memory, with no extra code, is the HTTP talk's best selling point. [HTTP] `List` is an immutable array (ADR 0021) and no stream type turned up. A `Stream` with resource-safe close, interop with `AsyncIterable` and `ReadableStream`, and a JSON array encoder would fill a gap TypeScript users feel. ADR 0005, 0006.

**C. The one-screen CRUD service.** The HTTP talk fits JSON in, typed SQL and errors-to-500 on a few slides: happy path only, decoding failures and DB failures handled by default. [HTTP] The Lean talk says functional stacks make simple things hard. [Lean] Ship a first-party path where that program is the tutorial, with inferred failures mapped by the platform. ADR 0006, 0014.

**D. Typed interpolation for SQL, HTML, shell.** The HTTP talk likes that an SQL string with `${}` becomes a type-checked prepared statement. [HTTP] Pynkie's `${}` converts to text (ADR 0017, 0029), so the natural guess builds an injectable string. Let an interpolated literal target a type that receives fragments and values separately. No ADR found for this.

**E. Failure sets in published APIs.** The designer now thinks fine-grained declared exceptions defeat themselves, with Java's checked exceptions the warning, and values for expected errors. [Lean] Pynkie infers cases but requires annotations on published exports (ADR 0011). A new case in an open set may break callers who handled all of the old ones. An `pynkie api-diff` that says which failure and service changes break importers would be something checked-exception designs never offered.

**F. Deep abort without plumbing.** The Scala compiler throws from deep calls and catches higher up where the source position is known, because threading a value would pollute everything. [Lean] Inferred failure rows give this with types; it is a good documentation example of what Pynkie does that both camps want (ADR 0006).

**G. State machines in types.** Unused type parameters make "close a closed door" a compile error at no runtime cost, useful for builders and infinite-stream guards. [Types] Check that Pynkie allows an unused (phantom) parameter and can hide constructors; the ADRs searched do not say.

**H. Read-only vs may-mutate.** The designer calls it a real pity that a hash map type cannot say whether you may change it; Scala's capability tracking is still research. [Lean] Pynkie values are already immutable, so the remaining hole is foreign JavaScript objects: a foreign declaration that takes a value could say copy or trust, as ADR 0012 already weighs for `Bytes`.

## 4. Disagreements

- **Local mutation.** Odersky: use it when the scope is tight. [Style] [Lean] The HTTP speaker is committed to pure FP for local reasoning. [HTTP] The Lean host admits writing purely when it is not needed.
- **Purity overall.** Scala's designer explicitly does not want a pure language [Lean] and resists making everything lazy or monadic [Style]; the effect talks treat purity as the point. [Effects] [HTTP]
- **Combinators vs recursion.** Odersky: combinators first, but first-order pattern-matching recursion is underrated for newcomers. [Style]
- **Operators.** Odersky: symbols only if the audience already knows them. [Style] The workshop teacher: learn `andThen`-style symbols once and they read better. [Intro]
- **Type-level safety.** "Any effort to catch a bug at compile time is worth it" is a view Odersky rejects in favour of a test; his compiler checks tree phases at run time. [Lean] The types talks present phantom types and higher kinds as everyday tools. [Types] [Toolz]
- **Errors.** Values for expected cases, exceptions kept as panics [Lean], vs fail-fast effect errors plus `attempt` everywhere [Effects] [HTTP].
- **Library vs framework.** An audience answer (from "Daniel", likely Daniel Spiewak, unsure) says ZIO is a framework whose users eventually hit a wall, for example composing tracing; Cats is composable but hard to navigate. [Effects] Pynkie's built-in services and spans sit on the framework side, so third-party concerns must be able to hook them without forking (ADR 0014).
- **Monads vs applicatives.** Pustelnik prefers applicatives where possible. [Toolz] Pynkie has one sequencing class (ADR 0010).

## 5. Talks read

- [Martin Odersky: Scala with Style](https://youtu.be/kkTFx3-duc8): style choices, local state, operators, match vs dispatch, macro typing.
- [Adam Rosien: Essential Effects](https://youtu.be/9TR--8gAcZ8): lazy `IO`, parallelism, blocking, resources (caption says "Rosin").
- [Konrad Malawski: Types of Types in Scala](https://youtu.be/_XQARZFWaXo): tour of the type system; mostly off-topic, phantom types useful.
- [Jan Pustelnik: Scalaz and Cats toolboxes](https://youtu.be/HTy2hBwTPTY): type classes, functor, applicative validation.
- [Functional Justin: Monads with Scala 3](https://youtu.be/B1FSxbmZpCE): monad from Kleisli composition; mostly off-topic. The compiler needed hand-written types when deriving `flatMap`.
- [Paul Snively: FP Scala Meat and Potatoes](https://youtu.be/0oVpLdgZqpE): http4s and Doobie REST service, testing, streaming.
- [Against the Noise, Functional Scala 2020](https://youtu.be/T_5lDvGFjY8): CLI noise and an `xs` text tool (speaker possibly Paul Phillips, not named); second half is community politics, off-topic.
- [Pawel Szulc: Intro to FP in Scala, part 1](https://youtu.be/jQ65HiG5m3c): live workshop on basics; useful for learner confusions.
- [Scala Space podcast: Lean Scala](https://youtu.be/IugW666w-M8): Odersky on complexity, exceptions, instance priority, compile times, newcomers.
