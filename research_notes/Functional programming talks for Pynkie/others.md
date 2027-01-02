# Talks for Pynkie: "others" lane

Six talks, all read in full, all featuring Richard Feldman (one is a three-way chat). So this lane is one person's view, plus Erik Doernenburg.
Source is auto-captions. Roc details are from talks about five years old; Roc has likely changed since (unverified, not checked).
Link keys: [PRAG](https://youtu.be/3n17wHe5wEw), [STATIC](https://youtu.be/Tml94je2edk), [PROC](https://youtu.be/vQPHtAxOZZw), [NEXT](https://youtu.be/6YbK8o9rZfI), [IDEAL](https://youtu.be/MPyUvtPFDSg), [ROC](https://youtu.be/6qzWm_eoUXM).
"Pynkie already" claims were checked by searching the ADRs, not by running a compiler.

## 1. Ideas

**Run a program that has type errors (development only).** Treat each ill-typed expression as an automatic `?name` placeholder: it reports at build time and crashes only if reached. Feldman says blocking errors stop you running tests mid-refactor, and Roc aims not to block [ROC](https://youtu.be/6qzWm_eoUXM), [STATIC](https://youtu.be/Tml94je2edk). TypeScript writers already expect this.
Pynkie already has the machinery: placeholders compile in development, release refuses them. Cost to solve: ADR 0005 calls build-mode behaviour differences bugs, so release must refuse, never behave differently; `check` and CI still exit 1. Touches the placeholder rule, ADR 0015.

**A "who can have done this?" query.** Feldman's main debugging argument: only functions returning an effect type can have changed the database, so the search space collapses [PRAG](https://youtu.be/3n17wHe5wEw). Pynkie is finer than Elm's `Task` because effects name services. A command such as "list every definition that needs `Database`, with call paths from `main`" turns the type system into a debugger, especially for agents. ADR 0006, 0007, 0015.

**Cache test results.** NoRedInk reportedly never had a flaky Elm test in about six years, because pure tests cannot flake [PRAG](https://youtu.be/3n17wHe5wEw). Go one step further: a test with only fake services is a function of its code, so skip it when the hashes of everything it reaches are unchanged. Large win for agent edit loops. Integration tests stay uncached; property tests key on the seed too. Needs deterministic child-task scheduling under test. ADR 0015, 0038, 0025.

**Report effect changes on dependency upgrade.** The JavaScript failure Feldman describes: a function deep in someone's package gains a side effect in a non-breaking update [PRAG](https://youtu.be/3n17wHe5wEw). Pynkie types show new services, but an open or inferred caller may absorb them quietly. Print "this upgrade adds Network to these exports of yours", including new trust-marked foreign code. ADR 0011, 0037.

**Show the inferred decoder, and guard it against typos.** Roc infers the JSON shape from field use, so a missing field fails at decode rather than later [STATIC](https://youtu.be/Tml94je2edk). The unmentioned hazard: misspell `.name` once and the schema now demands the misspelling, with no compile error. Pynkie derives decoders and infers records, so it can have this. Fix: tooling shows the expected shape at each `decode`, and diagnoses a decoded field that no declared type mentions, with a fix that adds `@User`. ADR 0003, 0018.

**Catch-alls over failure sets should say what they swallow.** In the Roc demo one catch-all silences a dozen file errors, and `Ah!`-style handling passes the checker [ROC](https://youtu.be/6qzWm_eoUXM). Keep the form; record in structured diagnostics or hover the cases it covers, and report when a dependency upgrade adds a case under an existing catch-all. ADR 0006, 0014.

**Group long missing-case lists.** The same demo shows a wall of file-error tags [ROC](https://youtu.be/6qzWm_eoUXM). Group by the call that introduced each case and offer a fix inserting arms. ADR 0006, 0007.

**Show warnings only after errors are gone.** Roc holds harmless warnings (unused import) until no error remains [ROC](https://youtu.be/6qzWm_eoUXM). Cheap, and it saves agent context. ADR 0007.

**Diagnostics must speak source terms after desugaring.** Roc's sugar leaked as a function named `0` in "unused argument" messages [ROC](https://youtu.be/6qzWm_eoUXM). Test this for `do` blocks and both syntaxes. ADR 0017, 0020.

**Evaluate constant pure calls at build time.** Any pure call on constants can be precomputed, and pure functions can be memoized safely [PRAG](https://youtu.be/3n17wHe5wEw). Costs: a step budget, identical crash behaviour in both modes, output-size limit. A library `memo` would need core support since there is no mutation. ADR 0005, 0019, 0021.

**Parallel map that is a one-word change.** With purity, `map` to parallel map needs no reasoning about safety [PRAG](https://youtu.be/3n17wHe5wEw). On JavaScript the cost is workers: closures do not transfer. The compiler knows each function's module and captures, so it can ship them, and fall back to serial for small inputs. No ADR found on parallelism.

**In-place update when the compiler proves no one else sees the value.** Feldman names copying as the main cost of immutability; Roc cancels reference counts at compile time [PRAG](https://youtu.be/3n17wHe5wEw), [IDEAL](https://youtu.be/MPyUvtPFDSg). On a GC host, a static uniqueness analysis could extend the list rewrites already in ADR 0021.

**Set a startup budget for `pynkie run file`.** Feldman benchmarked compile-plus-run hello world: C++ near 300 ms, Node near 35 ms, with Python as Roc's target (his numbers, as captioned) [ROC](https://youtu.be/6qzWm_eoUXM). Add the same benchmark, cached and uncached, against `node` and `python`. ADR 0015, 0009.

**A blessed recipe for stateful domains.** See Doernenburg's story below. Write the worked example: customer and product records, one module per type named after it (Czaplicki's convention, cited in [PROC](https://youtu.be/vQPHtAxOZZw)), pipes, a reference held by a service. Give editor completion after `value |>` so discovery matches `value.`. ADR 0006, 0011.

## 2. Pain points

| Pain | Source | Pynkie |
|---|---|---|
| Reordering calls breaks code through hidden mutation or I/O | [PRAG](https://youtu.be/3n17wHe5wEw), [NEXT](https://youtu.be/6YbK8o9rZfI) | Avoids: no mutation, effects are values |
| Purity by convention rots transitively, across packages | [PRAG](https://youtu.be/3n17wHe5wEw) | Avoids, except trusted foreign claims (ADR 0037 checks them) |
| JavaScript promises start on creation | [PRAG](https://youtu.be/3n17wHe5wEw) | Avoids (ADR 0002) |
| "Colored" functions: one new effect changes every caller's type | [PRAG](https://youtu.be/3n17wHe5wEw) | Mostly softened by inference; annotated exports still change. An auto-fix for annotations would close it |
| Flaky tests and mocking | [PRAG](https://youtu.be/3n17wHe5wEw), [IDEAL](https://youtu.be/MPyUvtPFDSg) | Avoids via services and fakes (ADR 0038) |
| Null and undefined errors: thousands in production before Elm | [STATIC](https://youtu.be/Tml94je2edk) | Avoids (ADR 0003, boundary checks ADR 0005) |
| `JSON.parse` plus a type lets bad data fail far away | [STATIC](https://youtu.be/Tml94je2edk) | Avoids with derived decoders |
| Reference equality on objects surprises | [STATIC](https://youtu.be/Tml94je2edk) | Avoids: equality is derived |
| Ceremony: classes, getters, schema objects | [STATIC](https://youtu.be/Tml94je2edk) | Avoids: inference, structural records |
| Cryptic type errors | [STATIC](https://youtu.be/Tml94je2edk), [IDEAL](https://youtu.be/MPyUvtPFDSg) | Aims to; real messages are listed as untested in ADR 0006 |
| Laggy editors; slow compiles (his top Rust complaint) | [STATIC](https://youtu.be/Tml94je2edk), [IDEAL](https://youtu.be/MPyUvtPFDSg) | Rust compiler (ADR 0009); needs measured budgets |
| Gradual typing forces a complex type system and runtime cost | [STATIC](https://youtu.be/Tml94je2edk) | Avoids (ADR 0003) |
| Fragile base class: override breaks sibling methods | [PROC](https://youtu.be/vQPHtAxOZZw) | Avoids: no inheritance |
| One interface per single class, never swapped in two years | [IDEAL](https://youtu.be/MPyUvtPFDSg) | Avoids: provide a different service |
| Hybrid ecosystems mix old and new primitives inconsistently | [NEXT](https://youtu.be/6YbK8o9rZfI) | Avoids (ADR 0001); the foreign boundary is where to watch |
| Nested callbacks indent without end | [ROC](https://youtu.be/6qzWm_eoUXM) | Avoids with `do` blocks |
| Paren-free calls: beginners put parentheses in the wrong place | [ROC](https://youtu.be/6qzWm_eoUXM) | Paren syntax avoids; Curry may hit it, so it needs a targeted diagnostic |
| Origin of an imported module is unclear in long import lists | [ROC](https://youtu.be/6qzWm_eoUXM) | Check ADR 0011 paths make the package visible |

## 3. Opportunities

- **Static typing with TypeScript looks and a sound checker.** What people told Feldman they like about TypeScript is the red squiggle, more than correctness [STATIC](https://youtu.be/Tml94je2edk). So the language server and instant feedback are the product, not an add-on. Soundness plus non-blocking errors is a pair he says is achievable [STATIC](https://youtu.be/Tml94je2edk).
- **Do not lead with speed or bundle size.** Elm beat React and friends on both and, he says, nobody cared [IDEAL](https://youtu.be/MPyUvtPFDSg). The successful compile-to-JavaScript languages pitched themselves as still JavaScript. Pynkie's lead should be typed foreign code, npm reach and readable output.
- **Large internal business applications.** Both speakers note a big, quiet market of in-house apps with teams of hundreds [IDEAL](https://youtu.be/MPyUvtPFDSg). It rewards one language on server and browser, testability and refactoring, all Pynkie strengths. It is also where FP was rejected (below), so the recipe and examples matter.
- **Functional style without guarantees is where people are now.** Books on "functional X" abound, but reordering and refactoring guarantees need a pure language [NEXT](https://youtu.be/6YbK8o9rZfI), [PRAG](https://youtu.be/3n17wHe5wEw). Pynkie can sell exactly that difference to TypeScript teams already writing in this style.
- **Tests, formatter, packages designed in from the start** [IDEAL](https://youtu.be/MPyUvtPFDSg). Pynkie does this; Roc listed testing and packages as not started [ROC](https://youtu.be/6qzWm_eoUXM).
- **Pitch by measurable claims.** Feldman avoids "simpler" and "elegant" and states checkable properties: cacheable, reorderable, parallel-safe, never flaky, small debug search space [PRAG](https://youtu.be/3n17wHe5wEw). Each could be a Pynkie demo or a benchmark run with agents (ADR 0007).
- **Ecosystem-wide guarantee.** Elm's package registry being entirely pure is what he calls an unbeatable benefit [PRAG](https://youtu.be/3n17wHe5wEw). A registry badge or filter for "no trust-marked foreign code" would give Pynkie the same while keeping interop.

## 4. Disagreements

- **Functional only or hybrid.** Doernenburg wants classes for state-heavy parts beside functional code; Feldman wants one small set of primitives [IDEAL](https://youtu.be/MPyUvtPFDSg).
- **Does FP stick with enterprise teams?** Doernenburg: a client team used Clojure on a well-suited backend for about two years, reported a good experience, then chose Kotlin for the next service, citing state, objects and known patterns. Feldman knows such stories and the opposite ones, where people will not go back [IDEAL](https://youtu.be/MPyUvtPFDSg). Clojure is dynamic, so this does not isolate FP from missing types.
- **WebAssembly.** Doernenburg expects it to bring other languages (Blazor) to in-house web apps; Feldman expects little change outside games [IDEAL](https://youtu.be/MPyUvtPFDSg).
- **Memory.** Feldman prefers reference counting to tracing GC for latency; Doernenburg says GC simply works and most programmers should not care [IDEAL](https://youtu.be/MPyUvtPFDSg). Moot for the JavaScript target.
- **What objects are.** Kay's definition (messaging, extreme late binding) against Stroustrup's (program organisation); Feldman says industry kept the second and dropped the first [PROC](https://youtu.be/vQPHtAxOZZw).
- **Audience member vs Java:** forced structure helps or hurts; Feldman grants that losing classes loses an obvious way to organise code [PROC](https://youtu.be/vQPHtAxOZZw).

## 5. Talks read

- [Functional Programming for Pragmatists](https://youtu.be/3n17wHe5wEw): measurable trade-offs of purity. The most useful of the six.
- [Why Static Typing Came Back](https://youtu.be/Tml94je2edk): ceremony, error quality and feedback loops; argues against gradual typing.
- [The Return of Procedural Programming](https://youtu.be/vQPHtAxOZZw): decline of inheritance and messaging; mostly outside FP.
- [The Next Paradigm Shift in Programming](https://youtu.be/6YbK8o9rZfI): history, and pure FP as the next step; much overlap with the above.
- [The Ideal Programming Language](https://youtu.be/MPyUvtPFDSg): conversation with Doernenburg; memory and concurrency parts are mostly off-topic.
- [A Taste of Roc](https://youtu.be/6qzWm_eoUXM): tutorial and demo of error accumulation and platforms; the WebAssembly and editor parts are mostly off-topic.

Unsure: all figures (NoRedInk's line counts of about half a million Elm, survey percentages, benchmark times) and some names (Martin "Snider"; contributor names in the Roc demo) come from captions.
