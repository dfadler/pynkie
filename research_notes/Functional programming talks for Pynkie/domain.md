# Domain modeling talks: findings for Pynkie

Source: YouTube auto-captions, so names, numbers and quoted terms may be misheard. "None" means no existing ADR covers it. "Gap checked" means I grepped `GLOSSARY.md` and `docs/adr/` and found no decision, not that every ADR was read.

## Ideas

1. **Types whose constructors stay private.** Gap checked: `pub` makes a definition visible (ADR 0011), and nothing says whether a public type can hide its cases. Validated emails, bounded strings and quantities all depend on this ([Wlaschin](https://youtu.be/1pSH8kElmM4), [Kern](https://youtu.be/yan1YOXvAUM)). Wlaschin admits privacy gets fiddly in F# and people skip it. Make it one word on the declaration and cheap enough to be the default habit. Touches 0011, 0017.
2. **Decide what an invariant-carrying type means at the JavaScript boundary.** A Pynkie case is a plain `{ tag, ...fields }` object (0019) and the boundary check is about the expected type (0023), so a JavaScript caller could build a "verified" email that has the right shape. Options: a branded type in `.d.ts` (the base package already publishes brands, 0029), a runtime mark set only by the module, or requiring such types to enter through their checking function. The same question covers derived JSON decoders: they must call the smart constructor, not build the case directly. Touches 0019, 0023, 0003.
3. **Failure accumulation as a first-class form.** Reporting one invalid field at a time is a user-facing bug; all violations should come back together ([Fusco, Devoxx UK](https://youtu.be/SN_hqTn4N6Y)). Gap checked: one sequencing class (0010) short-circuits and I found no accumulating counterpart. A `Validation` type, or a record-shaped `all` that collects failure cases, would fill it. It can reuse the open failure sets of 0006.
4. **Validated record builder derived from field types.** If each field type has its own checking function, the compiler can derive "raw record in, domain record or every error out". This removes the hand-written constructor checks that both languages in [Kern](https://youtu.be/yan1YOXvAUM) needed. Touches 0003.
5. **Deriving with per-field facts.** Length limits, ranges, lookup keys and "managers only" are domain rules that end up scattered over database, API and tests ([Luchini](https://youtu.be/EDojA_fahvM), who attaches them as metadata and generates schema, specs and GraphQL). Put the facts in types where possible (a `String50`), so derived generators, decoders and schemas respect them. Field-level permission metadata is the case types handle least well. Touches 0003, 0025.
6. **Event and stored-data compatibility check.** Published events can never be removed, so a badly designed one stays forever ([Richardson](https://youtu.be/kQO0WnPo4sw)). Young points to weak or hybrid serialization for versioning and defers the details to another talk ([Young](https://youtu.be/8JKjvY4etTY)). Pynkie could keep a committed schema file for types marked as stored, and have `pynkie check` refuse a change whose derived decoder cannot read the old shape, unless an upcast function is supplied. Touches 0003, 0015; otherwise none.
7. **Replay-diff across versions.** Young stores every command, reruns all of them against new code weekly and reads the differences ([Young](https://youtu.be/8JKjvY4etTY)). Pynkie already records and replays effects (0007, 0038). Add a mode that replays a corpus of production-shaped recordings and reports changed outputs as a diff rather than a pass or fail. This is a strong loop for agents refactoring code. It needs redaction, since recordings hold real data.
8. **Snapshot invalidation for free.** Young warns that snapshots bring back schema versioning, and are stored beside the stream, tagged with a version ([Young](https://youtu.be/8JKjvY4etTY)). A library could hash the fold's state type (and ideally its code) and discard stale snapshots automatically. The generic type description (0003) gives the type half; a code hash would need compiler help.
9. **Decider shape in the first-party library.** `execute(state, command) -> errors or events`, `apply(state, event) -> state`, `seed`. Richardson found the Haskell type-family version elegant and struggled to copy it in Scala, where he hardwired the error type ([Richardson](https://youtu.be/kQO0WnPo4sw)). Pynkie has multi-parameter classes with functional dependencies (0003) and open failure sets (0006), so it can be written without that compromise. Worth using as a design probe program.
10. **State-machine view.** Making states separate types (cat, cat with catch, full cat) turns invalid calls into compile errors ([Fusco](https://youtu.be/K6BmGBzIqW0)). The compiler can draw the transition graph from the signatures between such types. Luchini's clients printed generated model diagrams, annotated them and sent scans back ([Luchini](https://youtu.be/EDojA_fahvM)). Touches 0020 (views), 0015 (`query`, whose list is undecided).
11. **Domain-expert view.** Wlaschin and Kern both show type files to non-programmers, and Wlaschin says most experts can only read about halfway ([Wlaschin](https://youtu.be/1pSH8kElmM4), [Kern](https://youtu.be/yan1YOXvAUM)). A read-only view (0020) that prints types and signatures as plain "one of / all of / takes, gives" sentences closes the other half without a second source of truth.
12. **Queryable model for agents.** Luchini exposes the domain model as data and queries it, for example for every to-many field and its parent ([Luchini](https://youtu.be/EDojA_fahvM)). `pynkie query` over types and fields would let an agent answer "what breaks if I add a field" without reading files. Touches 0007, 0015.

## Pain points reported, and whether Pynkie avoids them

| Pain | Source | Pynkie |
|---|---|---|
| Null is a valid value of every type | [Wlaschin](https://youtu.be/1pSH8kElmM4), [Kern](https://youtu.be/yan1YOXvAUM) | Avoided (0003 explicit optional) |
| One class per wrapper type means many files and ceremony | [Kern](https://youtu.be/yan1YOXvAUM) (seven files for a vehicle) | Avoided in part: one-line wrapper (0011); hiding the constructor is open (idea 1) |
| Adding a variant is silently unhandled under inheritance | [Wlaschin](https://youtu.be/1pSH8kElmM4) | Avoided (exhaustive matching, 0003) |
| A "one or two engines, never two electric" rule leaks through mutable lists | [Kern](https://youtu.be/yan1YOXvAUM) | Avoided (sum types, immutability) |
| Mocks and stubs drift: tests pass, production is wrong | [Bernhardt](https://youtu.be/yTkzNHF6rMs), [Fusco](https://youtu.be/SN_hqTn4N6Y) | Well covered: fakes pass the same contract as the real service (0037, 0038) |
| Integrated tests get super-linearly slow | [Bernhardt](https://youtu.be/yTkzNHF6rMs) | Covered: `simulate` and recordings (0038) |
| Record update in an immutable style is awkward | [Bernhardt](https://youtu.be/yTkzNHF6rMs) Q&A | Avoided (`with`, nested, 0008) |
| Exceptions do not compose and clash with lambdas | [Fusco](https://youtu.be/SN_hqTn4N6Y), [Ghosh](https://youtu.be/TiwNrioZoTo) | Avoided (0006); accumulation open (idea 3) |
| Stacking Either, Future and repository injection needs monad transformers | [Ghosh](https://youtu.be/TiwNrioZoTo) | Avoided: `Effect` carries services and failures (0006, 0014). Worth a docs example aimed at this |
| Passing a connection to every function, or writing a Reader by hand | [Fusco](https://youtu.be/K6BmGBzIqW0) (calls the Java version embarrassing) | Avoided (services, 0014) |
| Actors are untyped, do not compose, and spread through designs | [Ghosh](https://youtu.be/TiwNrioZoTo) | No actor layer decided. A typed stream or queue library should come before any actor one |
| Blocking calls give unbounded latency | [Ghosh](https://youtu.be/TiwNrioZoTo) | Effects run async on JavaScript; timeouts and backpressure are library work |
| Boolean flag lists such as a salary calculator's are unreadable | [Fusco](https://youtu.be/K6BmGBzIqW0) | Avoidable with functions in lists |
| One new field means editing database, API, validation and test data | [Luchini](https://youtu.be/EDojA_fahvM) | Partly: deriving (0003). No database or API schema story yet |
| Functional core and shell is easy to erode, and the shell goes untested | [Bernhardt](https://youtu.be/yTkzNHF6rMs) (150-line shell with no tests) | Better than anyone here: purity is in the types, and shells run on fakes |
| Read models lag writes, so a UI can miss its own update | [Richardson](https://youtu.be/kQO0WnPo4sw) | Not a language matter; a library pattern |
| At-least-once delivery needs idempotent handlers | [Richardson](https://youtu.be/kQO0WnPo4sw) | Not covered (opportunity below) |

## Opportunities

- **Typed sagas and compensations.** Richardson's order flow spans services, and preconditions can change between steps, so each step needs an undo ([Richardson](https://youtu.be/kQO0WnPo4sw)). A library where a step cannot be declared without its compensation (or an explicit "none"), with the failure set of the whole saga inferred, would be rare in TypeScript. Durable steps could reuse the recording format (0038).
- **Idempotent handlers you can test.** The property runner (0025) could deliver each event twice, or replay a prefix, and assert the same state. Duplicate delivery is stated as a drawback by Richardson and nobody in these talks offers a tool.
- **Invariant across aggregates.** "Open orders must not exceed credit" cannot be one transaction once data is split ([Richardson](https://youtu.be/kQO0WnPo4sw)). A generator of interleavings over fake services would find violations before production.
- **Bounded-context contracts.** The same word means different things per context, and types stop unifying at the boundary, where a message protocol is needed ([Ghosh](https://youtu.be/TiwNrioZoTo), [Wlaschin](https://youtu.be/1pSH8kElmM4)). Packages own types and instances (0011); a published message schema with a compatibility check (idea 6) and a "conformist or not" direction would cover it.
- **Projections as a library.** Young's point is that a projection is a left fold and needs no framework, and a new one must run from event zero ([Young](https://youtu.be/8JKjvY4etTY)). That run must be stack-safe and streaming, which 0013 helps with. A tiny typed `project` with checkpoint and rebuild would be the whole product.
- **Atomic-update groups.** Wlaschin groups fields that must change together and Richardson makes the aggregate the transaction unit with ID references only ([Wlaschin](https://youtu.be/1pSH8kElmM4), [Richardson](https://youtu.be/kQO0WnPo4sw)). A typed `Id<Order>` in the base library is cheap and prevents the ID mix-ups Wlaschin describes.

## Disagreements

- **How far "it compiles, so it is correct" goes.** Fusco says the typed cat story needs no tests ([Fusco](https://youtu.be/SN_hqTn4N6Y)). Bernhardt says static typing catches only call-shape mismatches, not two algorithms that fail to cooperate ([Bernhardt](https://youtu.be/yTkzNHF6rMs)).
- **Data with behaviour, or apart.** Bernhardt keeps immutable objects with methods. Fusco wants thin data and static pure functions. Richardson moved behaviour out into a type class. Ghosh parameterizes modules of functions.
- **Throwing from constructors.** Kern's C# and F# versions return or throw and he calls returning the more common choice; Wlaschin and Fusco insist on a returned value.
- **Actors.** Bernhardt trusts them as the general concurrency style and points to Erlang. Ghosh limits them to protecting mutable state and supervision, never the public API.
- **Monads in teaching.** Wlaschin says domain modeling needs none of that vocabulary. Fusco says learn it as one more pattern. Ghosh builds the design on it. This supports Pynkie teaching modeling first.
- **Where the model lives.** Wlaschin and Kern: the type file is the model. Luchini: the model is plain data with many generated views. Kern also keeps the database model separate and classical.
- **Databases in the core.** Bernhardt puts Postgres in the shell and only an immutable database in the core. Young and Richardson remove current state from storage altogether.

## Talks read

- [Event Sourcing, Greg Young, GOTO 2014](https://youtu.be/8JKjvY4etTY): facts only, state as a fold, projections, snapshots, audit. The fraud story names "Chris harn" (Chris Harn, unsure) and the replay rate of about 700,000 events a second is unsure.
- [Boundaries, Gary Bernhardt, RubyConf 2012](https://youtu.be/yTkzNHF6rMs): values as boundaries, functional core and imperative shell, isolated testing.
- [Domain Modeling Made Functional, Scott Wlaschin, NDC](https://youtu.be/1pSH8kElmM4): types as the domain model, illegal states unrepresentable, wrapper types.
- [From object oriented to functional domain modeling, Mario Fusco, Devoxx](https://youtu.be/K6BmGBzIqW0): Java 8 functions, Try, Reader.
- [From object oriented to functional domain modelling, Mario Fusco, Devoxx UK](https://youtu.be/SN_hqTn4N6Y): largely the same talk, plus a clearer point on accumulating errors and a question on command undo.
- [Declarative Domain Modeling for Datomic Ion/Cloud, Tiago Luchini, ClojureTV](https://youtu.be/EDojA_fahvM): one model, generated schemas and views; library name heard as "Holder" (probably Hodur) and "Licinia" (probably Lacinia). The deployment half is off-topic. Captions give the surname as "Puccini"; the title's "Luchini" is used.
- [Domain modelling in OOP and FP, C# and F#, Marcin Kern, NDC](https://youtu.be/yan1YOXvAUM): side-by-side vehicle insurance model.
- [From Functional to Reactive, Debasish Ghosh, GOTO 2015](https://youtu.be/TiwNrioZoTo): algebra of domain APIs, effect stacking, bounded contexts, streams over actors.
- [Developing Functional Domain Models with Event Sourcing, Chris Richardson, SBTB 2015](https://youtu.be/kQO0WnPo4sw): aggregates, events, CQRS, sagas, Scala type classes.
