# Functional programming talks for Pynkie, second wave

A synthesis of [63 batch notes](../research_notes/Functional%20programming%20talks%20for%20Pynkie/wave-2/) (`b00` to `b62`). It adds to the [first talks report](./Functional%20programming%20talks%20for%20Pynkie.md) and the [book report](./Functional%20programming%20sources%20for%20Pynkie.md) and does not repeat them.

Nothing here proposes cutting a feature. The designs are proposals; none is built or prototyped. What a speaker said and how it applies to Pynkie are separate things: the link to Pynkie is usually the reader's inference.

## Claims this report rests on

ADR claims were checked against `origin/main` at `346b6ad`, plus ADR 0041 in open PR [148](https://github.com/dfadler/pynkie/pull/148). "Absent" means a keyword search and a read of the related ADRs.

| claim | source | status |
|---|---|---|
| An `Effect` handed to JavaScript is a no-argument function returning a promise; no ADR says who runs one that a callback returns | ADRs 0019, 0028 | verified |
| A rejected promise goes through the field's `throws` function | ADR 0028 | verified |
| An annotated failure or service set is open ("at least these"); an open failure set is never reported | ADRs 0006, 0014 | verified |
| Failure tags and service keys carry package and module, no version | ADR 0019 | verified |
| "Cleanup always runs"; no ADR mentions signals, deadlock, shielding or cleanup that is itself cancelled | ADRs 0006, 0014; search | verified as absent |
| A Node `main` awaiting a promise that never settles exits 0 and skips `finally`; SIGTERM exits 143 and skips it | two scripts, Node v26.15.1 | verified |
| No ADR stops a scoped resource escaping its scope | ADRs 0006, 0014; search | verified as absent |
| A wrapper type derives every instance of the wrapped type | ADR 0011 | verified |
| Deriving through a wrapper is undecided | ADRs 0027, 0030 | verified |
| No ADR checks the arguments of a function that Pynkie returns or passes out to JavaScript | ADRs 0019, 0023, 0037 | verified as absent |
| `Gen.func` is a table keyed by a hash of the argument's `Debug` text; no ADR says where the keys come from | ADRs 0025, 0033 | verified |
| No ADR requires a non-final block line to be `Unit`, or refuses an `Effect` that is never run | ADRs 0014, 0017, 0022 | verified as absent |
| `&&` and `\|\|` now skip their right side | ADR 0029, amended | verified |
| Seeds are random per run and a property has 100 cases | ADR 0035, now on `main` | verified |
| ADRs 0031 and 0034 are still open PRs | PRs [104](https://github.com/dfadler/pynkie/pull/104), [115](https://github.com/dfadler/pynkie/pull/115) | verified, not read |
| What speakers said and measured | auto-captions, one reader per batch | unverified |

**Dropped as false or already answered:**

- "No ADR on generalising local bindings" (b46): ADR 0010 says a helper bound with `let` is generic.
- "How a failure is raised is open" (b18): ADR 0030 has `Effect.fail`.
- Early cutoff on unchanged signatures, no-I/O compiler crates, incremental-against-clean checks and latency budgets (b14, b31, b56, b57, and the first report's "no latency budget"): ADR 0041 decides them, if PR 148 merges.
- A `then` field being swallowed by a promise (b24): ADR 0026 already makes `then` unusable as a name.
- "The step limit cannot see list copies" (b11): not established. Lists are built through `Core.listBuild`, which calls a function per element (ADR 0029); whether a target's replacements are counted is not stated.

## Possible new defects in accepted ADRs

Most severe first. The consequences are inferred from ADR text; only the Node behaviour was run.

1. **A callback that returns an `Effect` does nothing (0019, 0028).** A foreign field taking `(Event) -> Effect<Unit>` gives `addEventListener` or `server.on` a handler whose result is an unrun thunk. No error appears. A typed failure raised inside `db.transaction(cb)` would also reach `throws` as a foreign error and lose its case. Design: the foreign declaration says how a callback is run, inside a named scope with services captured at registration; the boundary re-raises its own `PynkieFailure` as the original case. [Hickey](https://youtu.be/yJxFPoxqzWE), [Snoyman](https://youtu.be/KZIN9f9rI34), [Pilquist](https://youtu.be/xEkSDiz3XO0).
2. **Two installed versions of one package are one package at run time (0019).** A handler for v2's `NotFound` catches v1's, which may have other fields, and one provided service record answers both shapes. Design: put the major version in tags and keys when a build holds two, make the types distinct, and show both dependency paths in errors. [Workshop](https://youtu.be/upXJJ9maWPc), [Bjarnason](https://youtu.be/tJR-MvPQhT8), [Melois](https://youtu.be/cSr3DE5hBiw).
3. **An exported signature does not bound what the function needs (0006, 0011, 0014).** Read as written, a body edit can add a network service or a `Timeout` under an unchanged annotation. The same applies to a service field. This undermines review by authority. Design: rows stay open to callers but the body may add nothing unwritten; named service groups keep signatures short; a fix tightens a wide annotation. [Granin](https://youtu.be/3GKQ4ni2pS0), [PureScript users](https://youtu.be/GlUcCPmH8wI), [Syme](https://youtu.be/17a3i8WBQpg).
4. **"Cleanup always runs" fails at the edges of the process (0006, 0014).** Ctrl-C, SIGTERM and a program whose tasks all wait on each other skip it, and the last one looks like success. Design: the platform turns the first signal into "drain", then cancel, then hard exit; the runtime, which owns the scheduler, reports a deadlock with each waiter, cleans up and exits non-zero. [Busch](https://youtu.be/JmrnE7HUaDE), [Snoyman](https://youtu.be/FwS7OSrzNlc), [interrupts](https://youtu.be/U_QJEiuyzUE).
5. **A stop can land anywhere between steps (0006, 0014).** Acquire and register can be split, which leaks; "charge, then record" can be cut in half; cleanup may itself be cancelled; a joined cancelled child has no stated result. Design: a shielded region with marked cancellable windows, shielded cleanup in reverse order with a deadline, and a three-way join outcome. [Ciocirlan](https://youtu.be/X9u3rgPz_zE), [Pilquist](https://youtu.be/xEkSDiz3XO0), [ZIO](https://youtu.be/aCYJ3VsJnvM).
6. **A closed resource can be stored and used later (0006, 0014).** Design: brand the handle with its scope using ADR 0003's higher-rank types (not prototyped), or at least crash naming the acquire and release lines. [Busch](https://youtu.be/JmrnE7HUaDE), [linear Haskell](https://youtu.be/t0mhvd3-60Y), [OCaml](https://youtu.be/g3qd4zpm1LA).
7. **One-line wrappers reopen a checked type (0011).** "Derives every instance" would hand out `Additive` or a decoder that skips the checking function. Design: list the classes, and refuse those that construct values when cases are private. [Carr](https://youtu.be/EvtSyMRYXjE).
8. **Values crossing outward are only half checked (0019, 0023).** A closure an export returns, or a callback given to foreign code, takes unchecked arguments. Design: wrap every function that crosses and record where it crossed, so the error names the side at fault. [Wadler](https://youtu.be/8frGknO8rIg).
9. **`Gen.func` may be nearly constant (0025, 0033).** Keys drawn before the arguments are known rarely match. Design: draw a salt, derive each answer from salt and argument, and shrink the called entries. [Allen](https://youtu.be/E9pJ71-zdm0), [Osheim](https://youtu.be/UlZGZh7hfbs).

Smaller:

- ADR 0027's sample `max` returns the first argument on a tie, so `min` and `max` can both return it. Make "the pair is kept" a law ([talk](https://youtu.be/o2pNg7noCeQ)).
- No ADR says `sort` is stable.
- ADR 0040 type-checks but never runs an `@example` of an `Effect`; the shipped fakes could run it. Its `text` fence lets an agent silence a failing example; report skipped blocks ([Bjarnason](https://youtu.be/C0UFPwjCe1E)).

## New undecided questions

Ranked by how many batches raised them. Batches share speakers, so a count is not that many independent sources.

| # | question | batches | proposal |
|---|---|---|---|
| 1 | What can be done with a state reference? (ADR 0006 leaves it open) | 14: b02 to b10, b12, b32, b36, b39, b57 | `update`, plus a pure `Tx` type with `retry` and `orElse`. On one thread it needs no conflict detection, and I/O inside is a type error ([Langley](https://youtu.be/bLfxaHIvHfc), [Hall](https://youtu.be/plQOu_LsKHE)) |
| 2 | How does stored and wire data change shape? | 11: b17, b27, b28, b30, b32, b33, b41, b45, b48, b52, b00 | Committed shape fingerprints, an `Old -> New` function for each break, old samples still decoding ([Czaplicki](https://youtu.be/O9XRIgwDbMw)) |
| 3 | Is a built but unrun `Effect`, or a discarded result, an error? | 8: b06, b10, b14, b19, b21, b25, b36, b51 | Non-final lines are `Unit`; an unused `Effect` is refused with a `<-` fix. A compiler check, not an editor plug-in ([Williams](https://youtu.be/aGJTXdXQN2o), [Manzati](https://youtu.be/ZCHNLS8e0os)) |
| 4 | Can a program or script run without being trusted? | 8: b13, b14, b38, b39, b42, b47, b49, b50 | A run mode that refuses `foreign` and `trust` outside an allowed list and wraps services to ask, deny or dry-run; add step and memory limits ([Feldman](https://youtu.be/cpQwtwVKAfU)) |
| 5 | Retry, hedge, and wrapping a whole service | 8: b00, b05, b06, b07, b09, b17, b44, b58 | Schedules as values run by `Clock`; a derived `Service.around`; an idempotent mark that `hedge` and `retry` require ([Ward](https://youtu.be/XOSR0Asq4h0)) |
| 6 | Are test results reused? | 7: b03, b39, b40, b41, b42, b43, b57 | Key by the hash of everything a test reaches; never reuse integration tests or unfixed seeds ([Chiusano](https://youtu.be/gCWtkvDQ2ZI)) |
| 7 | What do debuggers, profiles and live views show? | 6: b25, b36, b39, b41, b47, b51 | The runtime rebuilds the logical stack; ignore runtime frames in source maps; profile export ([Manzati](https://youtu.be/ZCHNLS8e0os)) |
| 8 | Spans and log context with no hand edits (ADR 0014 leaves per-function spans open) | 6: b18, b20, b21, b23, b24, b25 | A span per exported effect, switchable per run, with a local sink an agent can query ([OpenCode](https://youtu.be/hY279-A2fC4)) |
| 9 | Shutdown, restart and supervision policy | 4: b06, b08, b09, b45 | A library over `Crashed`: restart rules, limits on a fakeable clock, counts that are visible ([Stord](https://youtu.be/o0PuuK04l2I)) |
| 10 | Are literals and constants checked at build time? | 4: b15, b57, b60, b62 | Run the type's own constructor on a literal under a counted budget; bar foreign code there ([Feldman](https://youtu.be/VnPw9rk8FI8)) |
| 11 | What may cross to a worker? | 4: b09, b38, b44, b49 | A derived `Portable` class; send a top-level function by name with copied data ([OCaml](https://youtu.be/g3qd4zpm1LA)) |
| 12 | Independent reads: batched and deduplicated? | 4: b17, b24, b35, b56 | Request values with a batch resolver, collected by an explicit `all`; never a hidden rewrite ([Marlow](https://youtu.be/gEWBHP0PvRw)) |
| 13 | Generating code from schemas and files | 4: b14, b42, b52, b57 | A pure generator over the shared tree with declared inputs ([Griffith](https://youtu.be/PYdgy5-zhiU)) |
| 14 | Command-line arguments and typed configuration | 4: b00, b07, b33, b59 | One declaration gives parser, help and completion, and reports every bad key before `main` ([Pretty](https://youtu.be/a1whaMzrtsY)) |

Raised once and worth a ticket: `Dict` lookups must never see `Object.prototype` ([Petricek](https://youtu.be/yrAUxjbdJmQ)); foreign clauses for method calls and `this` ([BuckleScript](https://youtu.be/LC3KKHYbSQQ)); a catch-all case for foreign event kinds ([Azoulay](https://youtu.be/07edR9TwrJA)); "recover" and "goal" steps in `modelRun` to test that there is always a way out ([Hughes](https://youtu.be/n4IgYrc0pes)).

## What changed in the first wave's findings

Strengthened:

- **Float regrouping:** parallel folds need a separate combine step and say so ([reducers](https://youtu.be/39xWiNKl4kU)). One speaker accepts floats as close enough ([Downey](https://youtu.be/vfXKH7Uj170)).
- **Shrinking onto another bug:** Hughes adds known-bug labels that are counted, skipped and expire ([talk](https://youtu.be/x7O2Hkq983Y)).
- **Flaky `Test.cover`:** now live, since ADR 0035 is merged. A `Test.sometimes` that fails only when never hit avoids a share threshold ([Wilson](https://youtu.be/KoxXb2mBVuY)).
- **Cancellation at the boundary:** an aborted `fetch` rejects, so `throws` would turn cancellation into a recoverable failure; cancellation must be sticky and skip `throws` ([Moskala](https://youtu.be/1zY4_iDyFco)). A losing `take` must not consume an item ([Cameron](https://youtu.be/tHrvYtPNAHA)).
- **A step budget that yields:** was inference; real runtimes do it ([Pilquist](https://youtu.be/xEkSDiz3XO0)). It must not split a transaction.
- **`modelRun` outcomes:** hidden background steps need a set of possible models, not only the result passed to `next` ([Hughes](https://youtu.be/H18vxq-VsCk)).
- **Private cases:** many more lanes, plus defect 7.
- **Optimisation promises:** crashes make evaluation order visible, and ADR 0005 rules out release-only fusion ([reducers](https://youtu.be/39xWiNKl4kU)).

Contradicted or qualified:

- **Book report, "input order decides which parallel failure wins":** cancelling only later-listed tasks lets a hung first task hide a failed third one. Cancel on the first failure in time and list failures in input order ([Venkat](https://youtu.be/m1tLl4DIwhk)).
- **First-wave concurrency note, "SIGTERM cancels `main`":** that fails requests in flight and kills logging early. Drain first ([Busch](https://youtu.be/JmrnE7HUaDE)).
- **"Eager promises: avoided":** the opposite mistake, work that never starts, is open (question 3).
- **`&&` defect:** fixed by PR 113.
- **Record operations as the big opportunity:** Gleam removed row types for the sake of errors ([Pilfold](https://youtu.be/Lpv2094iZWU)); typing `merge` needs "this row lacks a field" ([Typed Clojure](https://youtu.be/wNhK8t3uLJU)). Prototype the error messages first.
- **Types as the pitch for agents:** a speaker retracts this for a large port; ordinary typing caught most errors, and protected end-to-end tests and a second reviewer mattered more (second-hand, [talk](https://youtu.be/ZsF_zibQwP8)). So report tests that were removed or loosened.
- **Loops:** Roc, a pure language, planned `var` and `for` because recursion was a cliff ([Feldman](https://youtu.be/42TUAKhzlRI)). ADR 0007 treats them as errors; a pure expansion would keep the guarantees.

## Most ambitious opportunities

1. **Concurrency that cannot silently go wrong.** Transactions that compose and wait (question 1), exact deadlock reports with a wait graph, and a simulator that tries every interleaving of two or three tasks before random ones ([model checking](https://youtu.be/ArJKRjo3kgE)). Prove it against [Easy Racer](https://youtu.be/g6dyLhAublQ), whose server checks that losers were really cancelled.
2. **Safely run code someone wrote a minute ago.** Types list the services before the run; the runner grants, asks or denies per call (question 4). The same mode hosts plugins and agent-written rules.
3. **Fault coverage as a number.** Replay a passing recording once per service call and declared failure, and report "11 of 14 ways this run can fail were exercised" ([Alvaro](https://youtu.be/oa0qq75i9oc); the design is inferred). Fakes add "failed after applying" and "never answered".
4. **Releases checked by behaviour.** Run the last release's properties against the candidate ([Hickey](https://youtu.be/oyLBGkS5ICk)), compile and test every published package before a compiler release ([Klabnik](https://youtu.be/79PSagCD_AY)), and `check --same-output <rev>` so a reviewer can skip a pure refactor.
5. **Changing stored data is a compile error** until a migration exists (question 2), from one shape that covers server, client and database.
6. **Type-level string tricks as ordinary code.** Routes, SQL, regexes and URLs checked at build time by functions a person can test and debug (question 10) ([HKT parser](https://youtu.be/4Eh-F78Y2Pg) shows the TypeScript alternative breaking).
7. **A bug-hunting loop built for agents:** one minimal failure per distinct bug, the branches it ran, a way to set known ones aside, and `pynkie fill` to turn a `?name` into a case split or a ranked candidate ([Brady](https://youtu.be/mOtKD7ml0NU)).
8. **Move one function, not one service.** Import a `.p.pnk` file from TypeScript, with a ledger of what has been replaced and what is safe to delete ([Carroll](https://youtu.be/ip0UFQbiOkQ), [Feldman](https://youtu.be/DzhIprQan68)). ADR 0041 already plans bundler adapters.

A competitor to check: a talk shows a pre-alpha agent-first language, heard as "Blood", claiming much the same list of features ([Steinbock](https://youtu.be/ujATIp3syaM)). Nothing about it was verified beyond the video.

## Coverage limits

- **Selection:** 1,047 talks were scored from caption samples and 508 scored 3, the set these notes cover. **310 that scored 2 were not read.** A topic absent here may still be in them.
- **One reader per batch,** with no second read. This report was written from the notes; no transcript was reopened.
- **Auto-captions.** Names, numbers and quoted terms may be wrong. No figure was checked against a paper or benchmark.
- **Batch counts overstate independence:** speakers and some talks repeat across batches (Feldman, Hughes, Hickey), and several batches note duplicate recordings or off-topic talks.
- **ADR checks cover the claims used above.** Other "no ADR" statements in the notes rest on each reader's keyword search.

## Outcomes

Routed from the backlog by one agent per report group; see `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| A callback returning Effect hands JavaScript a thunk that is never run; typed failures inside foreign callbacks lose their case. | defect | #161 |
| Two major versions of one package share failure tags and service keys; handlers and provided services cross versions. | defect | #162 |
| Open annotations mean "at least", so a body edit can add services or failures under an unchanged exported signature. | defect | #163 |
| "Cleanup always runs" is false on SIGINT, SIGTERM and a never-settling wait, which also exits 0 on Node. | defect | #164 |
| Acquire/register split, cleanup cancellation, cleanup deadline and joining a stopped task are unspecified. | ticket | #174 |
| A closed resource handle can be stored and used later; brand with scope or crash naming acquire and release. | fog | #2 |
| Wrapper deriving every instance could construct values of a private-case type without its check. | ticket | #140 |
| Closures returned by exports and callbacks given to foreign code accept unchecked arguments. | defect | #165 |
| Gen.func table keys are unspecified; keys drawn before arguments rarely match, so functions are nearly constant; use salt. | ticket | #175 |
| Sample max returns the first argument on ties; add a law that min and max keep the pair. | fog | #2 |
| No ADR says List.sort is stable. | fog | #2 |
| Run Effect examples under shipped fakes; report text-fenced blocks so an agent cannot silently disable examples. | fog | #2 |
| State reference operations undefined; propose update plus pure Tx with retry and orElse. | fog | #2 |
| Stored and wire data evolution: shape fingerprints, Old->New functions, old samples must decode; break is compile error. | fog | #2 |
| Built but unrun Effect or discarded Result should be an error. | decided | ADR 0044 |
| Run mode refusing foreign and trust, asking, denying or dry-running services, with step and memory limits. | fog | #2 |
| Retry and hedge schedules as values, derived Service.around, idempotent mark. | fog | #2 |
| Reuse test results keyed by hash of everything reached; never integration tests or unfixed seeds. | fog | #2 |
| Rebuild logical stacks, ignore runtime frames in source maps, export profiles. | fog | #2 |
| Span per exported effect, switchable per run, with a local sink agents can query. | fog | #2 |
| Supervision library over Crashed with restart rules, fakeable limits and visible counts. | fog | #2 |
| Run a type's constructor on literals and constants at build time under a step budget, no foreign code. | fog | #2 |
| Derived Portable class; send top-level functions by name with copied data to workers. | fog | #2 |
| Request values with batch resolver collected by explicit all; no hidden rewrite. | fog | #2 |
| Pure generator over the shared tree with declared inputs, from schemas and files. | fog | #2 |
| One declaration yields parser, help, completion; reports all bad keys before main. | fog | #2 |
| Dict lookups must never see Object.prototype keys. | fog | #2 |
| Foreign clauses for method calls and this binding. | fog | #2 |
| Catch-all case for unknown foreign event kinds. | fog | #2 |
| modelRun recover and goal steps to test there is always a way out. | fog | #2 |
| Parallel folds need a separate combine step because floats do not regroup. | fog | #2 |
| Known-bug labels that are counted, skipped and expire, against shrinking onto another bug. | fog | #2 |
| Test.cover share threshold fails randomly; 0035 says flaky-looking failures are real counterexamples, untrue for cover. | defect | #160 |
| Cancellation must skip throws; aborted fetch must not become a typed failure. | decided | ADR 0042 |
| A losing take in a race must not consume an item. | fog | #2 |
| Runtime should yield long computations via step budget. | decided | ADR 0042 |
| Hidden background steps need a set of possible models. | fog | #2 |
| Cancel on first failure in time, list results in input order. | decided | ADR 0042 |
| Record merge needs a lacks-field constraint; prototype its error messages first. | fog | #2 |
| Report tests removed or loosened, for agent work. | fog | #2 |
| var and for as pure expansion, since recursion is a cliff. | fog | #2 |
| Simulator trying all interleavings, deadlock wait graph, Easy Racer as proof. | fog | #2 |
| Replay a passing recording once per service call and failure; report exercised fault share. | fog | #2 |
| Run old properties on new release, build all packages before compiler release, check --same-output. | fog | #2 |
| One minimal failure per distinct bug, branches ran, set-aside, and pynkie fill for holes. | fog | #2 |
| Import a .p.pnk from TypeScript with a ledger of replaced and deletable code. | ticket | #122 |
| Check a pre-alpha agent-first language, heard as Blood, claiming similar features. | fog | #2 |
