# Functional programming talks for Pynkie: design lane

From YouTube auto-captions, so names and numbers may be mis-heard. "Not found in ADRs" means a text search of `docs/adr/` found no decision, not that none exists elsewhere.

Talk keys: [Evan] https://youtu.be/XZ3w_jec1v8 · [Feldman] https://youtu.be/QyJZzq0v7Z4 · [Olsen24] https://youtu.be/QujM1S3tP-I · [Olsen22] https://youtu.be/AbCWHZljhkM · [Zig] https://youtu.be/YXrb-DqsBNU · [Wlaschin] https://youtu.be/srQt1NAHYC0 · [Hickey] https://youtu.be/SxdOUGdseq4

## 1. Ideas

### Correctness gaps worth checking

- **`Float` breaks the `Additive` promise.** [Wlaschin] shows what associativity buys: splitting work across CPUs and adding only new data to an old total. ADR 0029 says `Additive` promises associativity, and `Float` joins it through the ladder, but IEEE addition is not associative. Decide before any library code regroups a reduce: word the promise as approximate for floats, or add a marker class for exact associativity that parallel and incremental functions require. Touches ADR 0029, 0012.
- **`trust pure` checks can miss argument mutation.** [Olsen22] tells of a parameter object altered five calls down. `Test.checkPure` (ADR 0037) compares two results. Also snapshot the argument and compare it after each call. A development build could go further and freeze values handed to foreign code, so the write fails at its source. Values are plain and unfrozen today (ADR 0005). Touches ADR 0037, 0005.
- **`_` over a sum type silently absorbs new cases.** [Zig] opens with exactly this bug: a type switch missed one integer type, and an erroring default would have caught it. Pynkie requires exhaustive matches (ADR 0003) but `_` is a wildcard (ADR 0008). Add a query or report listing every wildcard that covers a named case, and have the "add a case" flow show them. Agents especially will write `_` to get to green. Touches ADR 0008, 0007; no cut needed.
- **Law checks beyond `Seq`.** [Wlaschin] ties each law to a practical gain (closure: reduce; associativity: parallelism; identity: empty input). Ship `checkLaws` for `Additive`, `Eq`, `Ord` and other classes with laws, using derived generators, and offer an edit that adds the test when an instance is declared. Touches ADR 0029, 0025.

### Tools

- **Effect inventory command.** [Olsen24] sells FP by counting one Clojure library (Pedestal): about 21 effectful places against 460 pure functions, roughly 96% pure. Pynkie knows this from types. A `pynkie` command could print, per module and package: pure versus effectful definitions, services used, trust markers; with a diff mode for review ("this change made 3 pure functions effectful"). Useful to agents and humans, and a marketing number. Touches ADR 0007, 0015.
- **Used-operations report for services.** [Hickey] argues interfaces should be far smaller than usual; [Wlaschin] takes it to one method each. The compiler can report which operations of each service a program or test reaches, suggest a split, and let a fake supply only those, refusing at compile time if an unsupplied one is reachable. Touches ADR 0028, 0038.
- **Decorating a service.** [Wlaschin]'s logging wrapper is the everyday case. The guide should show one pattern: a `provide` that takes the current service and returns a wrapped one (log, retry, cache, limit). If `provide` cannot refer to the outer instance, that is the gap. Touches ADR 0026, 0006.
- **Leak report in the test runner.** [Zig]'s test runner prints where unfreed memory was allocated. The analogue: a test fails when it ends with fibers still running or resources unreleased, showing where each started. Touches ADR 0038, 0006.
- **Teach the monoid move in diagnostics.** [Wlaschin]: when records cannot be combined, map to a summary that can, then reduce (customers to stats, logs to daily summaries). A derived `Additive` for records whose fields are all `Additive` would make this free. Deriving is already a general mechanism (ADR 0003).

### Language and adoption

- **Concurrency limits that compose.** [Hickey] admits no answer to every library sizing its own thread pool to the core count. An effect runtime can have one: a named, application-owned concurrency budget that libraries draw from, provided like a service so a test can set it to 1. I found no ADR deciding concurrency combinators. Opportunity to decide this first. Touches ADR 0006, 0014.
- **Queues as the standard decoupler.** [Hickey] and [Olsen24] both put queues between parts, to separate "when and where" from "what". Ship a queue in the first concurrent library, with a typed failure for closed and a fake that drains deterministically. ADR none.
- **Generic data over records.** [Hickey] wants information left as data that generic functions work on; [Zig] writes a generic `dump` in four lines by looping over fields. ADR 0003's generic type description is Pynkie's answer. Make field-wise derive (diff, merge, redact, JSON) short enough to beat a hand-written version; ADR 0029 leaves deriving syntax open.
- **Find a killer app, not only a feature list.** [Feldman] credits adoption to a killer app (Rails), platform exclusivity or an easy upgrade, and says FP languages lack all three. Pynkie cannot rename `.ts` to `.pnk` (ADR 0001), so it needs the first. Candidate: "agent writes it, compiler proves what it touches", since the effect list in a type is a permission manifest for generated code. His Elm example is a UI library with no CSS. ADR 0007.
- **Lean on the Kotlin route.** [Feldman]: Kotlin is a different language that won with full interop plus a converter. ADR 0005 already has a converter for pure TypeScript. Add a "convert one function" flow where the converter's refusal explains what is impure and what service would express it. ADR 0005.
- **State the exit path.** [Evan] names switching cost as the problem a small author has no answer to. Pynkie can: say and test that `dist/` JavaScript and `.d.ts` can be checked in and maintained without Pynkie. I did not verify that ADR 0019's output is readable enough for this; check it.

## 2. Pain points, and whether Pynkie avoids them

| Pain | Talk | Pynkie |
|---|---|---|
| Function signature claims `int -> int` but throws | [Wlaschin] | Mostly: typed failures. Integer divide by zero and overflow still crash (ADR 0012, deliberate). Cheap help: make a literal zero divisor a compile error and offer a checked division returning `Option`, if not already in the library |
| Null pyramid, nested error handling | [Wlaschin] | Yes: sequencing and failures (ADR 0010, 0022) |
| Hidden mutation deep in the call stack | [Olsen22], [Olsen24] | Yes inside Pynkie; no for JavaScript holding a value (ADR 0005, 0021) |
| Torn data across threads | [Olsen22] | Yes: immutability (ADR 0002) |
| Hard to tell what a function touches without reading all of it | [Olsen24] | Yes: services in types |
| Copying cost of immutable data; tree-based persistence is what made FP practical | [Olsen24] | Partly: `List` is an array, so one-at-a-time changes copy it (ADR 0021). The compiler rewrites some shapes and warns on others. Persistent vector, `Dict`, `Set` are separate types, and maps and sets are still undecided (ADR 0029). Ship them early, with the warning naming the replacement |
| Values and references confused; state leaks through every wrapper | [Hickey] | Yes: no mutation; `Effect` marks it |
| One symbol with many jobs (Lisp parens) | [Hickey] | Watch: `_` is wildcard and hole (ADR 0008), `class` differs from TypeScript's (ADR 0027), `+` also concatenates (ADR 0029) |
| `fold` bakes left-to-right order into "what" | [Hickey] | Open: only `reduce` is listed (ADR 0029). See the monoid idea |
| Large interfaces are hard to split | [Hickey] | Partly: services are declared sets; see used-operations report |
| FP words (monad, functor) and zen-like docs scare people | [Wlaschin], [Olsen22] | Yes: `Mappable`, `Seq` (ADR 0029). The guide should lead with problems, not theory |
| Arrogant communities | [Feldman] | Not a language matter |
| Strong types force vocabulary that dynamic FP avoids | [Olsen22] | Real cost; full type classes (ADR 0003) need very good diagnostics to pay it |
| "Fields ignored by a generic loop because of a default branch" | [Zig] | See the wildcard idea |
| Slow, huge installs; build system sprawl | [Zig] | Largely: one binary (ADR 0015). Keep install to seconds and measure it |
| Dependencies assumed present on the builder's machine | [Zig] | Partly: own lockfile (ADR 0015); output is JavaScript |
| Language work swamped by site, packages, releases, community | [Evan] | Partly: npm hosts packages (ADR 0016), so no registry to run |

## 3. Opportunities

- **Effect types as a supply-chain signal.** Nobody in these talks can say what a dependency is allowed to do. Publish each package's services and trust markers, and flag at `pynkie add` or upgrade when they grow. Builds on [Olsen24]'s counting and ADR 0014, 0037. Caveat: foreign code can lie; say so in the report.
- **Policy in one place.** [Hickey] calls scattered conditionals and rules the hard, poorly served part, along with declarative data work inside languages (LINQ, Datalog). Decision tables as ordinary values with an exhaustiveness and overlap checker would fill this. ADR none.
- **Incremental computation from laws.** [Wlaschin]'s incremental totals could be a library keyed on an exact-associativity class: maintained aggregates over changing lists. ADR none.
- **Independent-language funding.** [Evan] lists patronage, consulting, grants, editor or usage licences, hosting and donations, and says the "open source way" assumes a business behind it. Hosting gets copied by anyone, not only Amazon. [Zig] answers with a non-profit foundation and a public argument that venture-backed tools predictably degrade. No ADR covers governance or funding; worth deciding early, including what happens if the sole author stops. Evan also warns that a licence that depends on an editor needs the editor first.
- **Toolchain as a useful thing on its own.** [Zig] wins users through `zig cc` before they write Zig. Pynkie's equivalent is already noted in ADR 0005: the purity analysis for TypeScript. Shipping it standalone is a cheap on-ramp.

## 4. Disagreements

- **Types.** [Wlaschin]: static types document and prevent bad inputs. [Olsen22]: dynamic typing spares a whole vocabulary. [Hickey]: every field bug passed the type checker and tests; guardrails do not make software simple.
- **Pattern matching.** [Wlaschin] and [Zig] value closed cases, checked in full. [Hickey] says switch and matching tie together many who-does-what pairs in one closed place, and prefers open polymorphism (type classes). Pynkie has both; the guide should say when each fits.
- **Dependency injection.** [Wlaschin] uses partial application and says no framework is needed. [Hickey] also says pass subcomponents in. Pynkie instead records needs in the type (ADR 0006), which keeps them visible; partial application hides them.
- **Purity wording.** [Olsen24] dislikes "pure" as moralising and calls it an engineering choice. Worth copying in the guide's tone.
- **Performance.** [Feldman] calls "FP is slow" a myth but concedes no GC language suits manual memory control. [Olsen24] stakes practicality on persistent structures, which Pynkie's array `List` deliberately is not.
- **`fold`.** [Wlaschin] recommends it over loops; [Hickey] rates it still entangled with order.

## 5. Talks read

- "The Economics of Programming Languages", Evan Czaplicki, https://youtu.be/XZ3w_jec1v8 : how languages are funded and how funding bends design.
- "Why Isn't Functional Programming the Norm?", Richard Feldman, https://youtu.be/QyJZzq0v7Z4 : popularity comes from killer apps, platforms, upgrade paths; OO's success mostly coincidental.
- "Functional Programming in 40 Minutes", Russ Olsen, https://youtu.be/QujM1S3tP-I : pure functions, persistent data, bridges to effects.
- "Expert Talk: Functional Programming", Russ Olsen and Christian Romney, https://youtu.be/AbCWHZljhkM : interview covering the same ground with war stories.
- "Intro to the Zig Programming Language", Andrew Kelley, https://youtu.be/YXrb-DqsBNU : mostly off-topic for FP; useful on tooling, distribution, funding.
- "Functional Design Patterns", Scott Wlaschin, https://youtu.be/srQt1NAHYC0 : functions as values, sum types, totality, bind, map, monoids.
- "Simple Made Easy", Rich Hickey, https://youtu.be/SxdOUGdseq4 : simple (unentangled) against easy (familiar); values, queues, small abstractions.
