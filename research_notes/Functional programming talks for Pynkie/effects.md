# Talks for Pynkie: effects

Source: auto-captions of six talks. Names and numbers may be mis-heard; "unsure" marks the doubtful ones.
"No ADR text found" means a keyword search of the ADRs, not a full read of each.

Links: [Kit] https://youtu.be/-mL7VVvkLGM, [Jenkins] https://youtu.be/_nG09Z_tdUU,
[Monads] https://youtu.be/b0EF0VTs9Dc, [Marminge] https://youtu.be/fJNLcpE52qg,
[King] https://youtu.be/0jI-AlWEwYI, [OCaml] https://youtu.be/z8SI7WBtlcA

## 1. Ideas

### Runtime and interop

- **Carry cancellation across both JavaScript boundaries.** Effect's promise wrapper hands out an abort signal, which Kit says most promise code ignores. He suspects unpropagated aborts cause stuck chat UIs (his guess).
  For Pynkie: a foreign declaration can ask for the task's `AbortSignal` (a clause in braces), and an exported `Effect`'s `run()` accepts one. ADR 0006 says a task stops only between steps, so a pending `fetch` keeps running unless the signal reaches it. No ADR text found. ADRs 0019, 0028. [Kit]
- **Decide the concurrency vocabulary now: fork, join, all, race, timeout, and a one-shot "deferred" cell.** Kit's ask-user-question tool is a deferred that parks for 228 s without blocking anyone, completed later by a UI reply, with a typed rejection. The OCaml talk shows the same needs (fork, yield, wait) written in direct style. ADR 0006 scopes child tasks, but no operation names were found in the ADRs searched. ADRs 0006, 0029. [Kit] [OCaml]
- **Per-session scoped state as a first-party pattern.** OpenCode needed a bespoke "instance state" keyed by the current session and released when it ends; Kit calls it one of the more complex abstractions there. A scoped, keyed service in the layers library would cover it. ADR 0014. [Kit]
- **A background child that does not block its parent, but is still owned.** Kit wants background agents and shell tools; today spawning sub-agents blocks his main session. "Cannot outlive the parent" needs a documented way to hand a task to a longer-lived scope (a server's supervisor). ADR 0006. [Kit]

### Performance

- **Treat `Effect` sequencing as a known call, never through a dictionary.** King shows that the real cost of effect abstractions is `bind` becoming unknown: it blocks inlining and fusion across neighbouring steps and allocates a closure per continuation. Pynkie has one concrete `Effect`, so an `<-` in an `Effect` block can compile to a direct runtime call, or be flattened. ADRs 0005 (nested closures), 0010, 0013. [King]
- **Specialise generic monadic code across modules in release builds.** In GHC, moving two benchmark functions into separate modules cost about two orders of magnitude (unsure of the factor, as heard). Pynkie owns the whole application at build time and can specialise `Seq`-generic functions, with a code-size budget (King's objection to doing it everywhere). ADRs 0010, 0019. [King]
- **Performance that does not depend on the optimiser noticing.** Make every effect benchmark a pair: one module and split modules, Effect-concrete and generic. Fail CI if they diverge. King's thesis is to explain a number before trusting it. ADR 0013 already has measured ratios to extend. [King]
- **Let a pure-in, pure-out algorithm use local mutation.** OCaml's `private` block marks references with a region and discharges them, so a factorial written with refs stays pure; the same trick "freezes" a value built by mutation. Pynkie's refs are effect-created, and nothing runs an `Effect` from pure code, so one local ref makes a whole algorithm effectful and viral. A built-in `local { ... }` form, checked like `handle` and `provide` (ADRs 0006 already uses higher-rank annotation there), would solve it. It also gives in-place array building for the quadratic append cases of ADR 0021. ADRs 0002, 0006, 0021. [OCaml]

### Types and diagnostics

- **A trace span per effectful function with no edits.** Kit gets nested telemetry spans by wrapping each function once with a label; Marminge's lint asks agents to add tracing. Both show people want it and must remember it. ADR 0014 leaves "a span per exported function" undecided: answer yes, as a development or opt-in build setting, named `Module.function`, with arguments chosen per span. [Kit] [Marminge]
- **Ship a local trace viewer in the binary.** Kit wrote his own terminal UI to filter spans by session ID, sort by duration, and find a span left open. `pynkie trace` could do that over the recorded-effects log, with structured output for agents. ADRs 0007, 0014. [Kit]
- **Commands for the service graph.** Kit asked an agent to draw which service depends on which and got a flat edge list first. `pynkie services` printing the provider tree from types is cheap and exact. ADRs 0007, 0014. [Kit]
- **Project-defined lint rules.** Marminge's main advice: turn each repeated review comment into a static check that runs free on every change; prose instructions decay. Also: no advisory level, only allow or block, because suggestions burn context and get ignored. Pynkie could let a project declare rules (forbidden import, forbidden service in a module, required handling) in Pynkie or `pynkie.toml`, reported with stable codes. No such mechanism found. ADRs 0007, 0024, 0020. [Marminge]
- **Lint the weak-type habits Effect users lint.** Unknown in the failure channel, unchecked JSON parsing, and raw platform modules were all errors in his demo. Pynkie rules out the third by design; keep it so that no catch-all failure or untyped decode can slip in through foreign code. ADRs 0005, 0014. [Marminge]
- **Cheap distinct ID types.** Kit's first migration step was branding session, message and workspace IDs, which are all strings and get swapped silently. Records are structural (ADR 0003), so make sure a one-line opaque wrapper with no runtime cost, with derived `Eq`, `Ord`, `ToString` and JSON, exists. A one-case sum type may do it; the cost in output is the thing to check (ADRs 0019, 0029). [Kit]
- **One definition of a data shape gives codec, docs, server and client.** Kit calls Effect's schema the piece he models everything with, and generates OpenAPI and clients from it. Pynkie's generic deriving (ADR 0003) can do this as libraries; JSON is still undecided (ADR 0029). Include refinements (positive integer, UUID) with checked constructors. [Kit] [Marminge]

### Agents, testing, adoption

- **Turn recordings into review evidence.** Marminge merges only with a before-and-after run of a scenario against the real application. `Test.replay` plus the recorded-effect log (ADRs 0007, 0038) could produce a structured before/after diff of effects and output for a pull request, as one command. [Marminge]
- **Record once, replay a nondeterministic dependency.** He records agent sessions and replays them through a swapped service, keeping orchestration and persistence real. ADR 0038 already does this; streaming responses, where chunk order matters, need to be in the recording format. [Marminge] [Kit]
- **An in-memory fake with scripted, step-wise replies.** Kit's fake LLM blocks until the test feeds the next chunk, so all production code runs. The fake kit of ADR 0038 should include this controllable shape, not only canned values. [Kit]
- **Put the standard library source where agents can read it.** Both the Effect users tell agents to clone the library repo. Pynkie's npm package can carry the std source and a command to print a definition. ADRs 0007, 0015. [Kit]
- **Make incremental adoption a documented path with a converter assist.** Kit migrated leaf-first, swapped routes behind a feature flag, and wrote a schema-to-Zod converter for the old boundary. A Pynkie guide for "one module at a time inside a TS app", plus emitting a Standard-Schema-style validator from exported types (that standard is my knowledge, not from the talk), would serve the same need. ADRs 0005, 0019. [Kit]
- **Durable workflows as a library over the effect record.** Marminge found an LLM orchestrator skipped verification steps and forgot pull requests; a deterministic, resumable engine fixed it. A journalled-step service (the same shape as ADR 0038 recordings, resumed rather than replayed) gives crash and quota recovery. ADRs 0007, 0014. [Marminge]

## 2. Pain points, and whether Pynkie avoids them

| Pain point | Source | Avoided? |
|---|---|---|
| Hidden inputs and outputs in signatures; order-dependent setters | [Jenkins] | Yes: services and failures in the type (ADRs 0006, 0014). |
| Shared data changed by whoever else holds it | [Jenkins] [Monads] | Yes inside Pynkie. At the boundary only partly: mutable JS values can be shared (ADRs 0012, 0021). |
| Testing needs monkey patching, and mocks drift untyped | [Kit] | Yes: provided services (ADRs 0006, 0038). |
| Wiring dependencies by hand | [Kit] | Yes for inference; the layers library is still untested against the row checker (ADR 0014). |
| Verbose TypeScript schema and service declarations | [Kit] | Largely yes: one `service` declaration; schemas depend on deriving that is not built. |
| Manual span instrumentation wrecks readability, needs error and interrupt handling | [Kit] | Partly: tracepoints and spans exist; automatic spans undecided. |
| Forgotten abort signals, leaked streams | [Kit] | Partly: scoped tasks and cleanup; no signal at the boundary found. |
| Agents copy existing patterns, including bad ones; AI review text says nothing | [Marminge] [Kit] | Partly: formatter and types; no project lint rules. |
| Agents write piles of low-value regression tests (1,000 lines for 100, his estimate) | [Marminge] | Partly: property tests and replay help; nothing flags a redundant test. |
| Suggestion-level diagnostics flood agent context | [Marminge] | Mostly: only a few warnings seen in ADRs; keep it that way. |
| Unhandled effects fail at run time in handler languages | [OCaml] | Yes: `main` is refused (ADR 0006). |
| Two copies of every higher-order function, `map` and `mapM` | [OCaml] | **No.** `List.map` with an `Effect` gives a list of effects, so a second traverse name is needed. See section 3. |
| Combining two monads needs a transformer stack and lifting | [OCaml] | Yes for failures and services. `Option` inside `Effect` still needs conversion. |
| Blocking calls stall a single-threaded loop | [Monads] | Yes: async is in the one `Effect` type (ADR 0002). |
| Promise chains nest and errors get lost | [Monads] | Yes: `<-` and typed failures. |
| Null reference errors | [Monads] | Yes (ADR 0003). |
| Cryptic inference errors far from the cause | [Monads] (Haskell), [Kit] (jargon) | Aimed at by ADRs 0003, 0006; unproven, as ADR 0006 says. |
| Effect abstractions that are fast only in one module | [King] | Unknown: no cross-module benchmark seen. |
| Heavy effect-library bundle size (improved in v4) | [Kit] | Likely: small runtime, tree-shakeable (ADR 0005). |
| A large codebase's tacit knowledge ages out as people leave | [Jenkins] | Partly: signatures hold the dependencies. |

## 3. Opportunities

- **Effect-polymorphic higher-order functions without a second name.** OCaml gets one `List.map` for both with effect variables. In Pynkie the options are a `map` over `Seq`-returning callbacks (a traversal the compiler specialises for `List` and `Effect`), or a loop form inside effect blocks. None of these talks shows a JavaScript option with both tracked effects and one `map`. ADRs 0010, 0021, 0022, 0029. [OCaml] [King]
- **"Effect" without the library tax.** Kit argues every language given an effect system adopted it as the default style, and TypeScript is the largest test (his claim, not checked). His costs are generator noise, repeated names, branding, wrappers for spans, and promise boundaries; a language removes all of them. Lead the pitch with those, shown side by side. ADR 0001. [Kit]
- **The attention budget.** Marminge receives about 500 pull requests a day (unsure) and says code is cheap and review is not. A language whose signature diff answers "what new services and failures did this change add?" lets a reviewer triage unread code. Make that a command: compare exported and internal effect types between two commits. ADR 0005 already compares exported types at publish. [Marminge]
- **Teaching effects without jargon.** Kit's animated tutorial and "do this, skip the theory" site exist because docs are encyclopedic. Pynkie's guide (ADR 0007) could have a short prescriptive layer first, tested like the rest. Effect animations in a playground are an open niche. [Kit]
- **An errors-as-two-kinds story that users arrive at anyway.** OCaml splits `raise` (bug, untracked) from `throw` (expected, tracked); this matches Pynkie's crash and failure. Use that framing in docs. ADRs 0006, 0014. [OCaml]
- **Projection views.** Kit wishes an editor would show TypeScript as a terser language when only reading. ADR 0020 views do exactly this; say so. [Kit]
- **Immutable logs and message passing as a library family.** Jenkins walks from side effects to actors, queues and append-only logs. Typed mailboxes over scoped tasks would be a natural first-party package. [Jenkins] [Monads]

## 4. Disagreements

- **Vocabulary.** Kit: never say "monad", it hinders. The Monads speaker teaches the concept head on, in plain JavaScript. [Kit] [Monads]
- **Types.** Monads speaker: types make monads harder to learn and do not stop subtle bugs. Kit: types are what let him and agents refactor safely. [Monads] [Kit]
- **Value of purity.** Monads speaker: the IO monad solves a problem you should not have; mutation is how the world works, and turn-based actors are the way. Jenkins and Kit: control effects in types. [Monads] [Jenkins] [Kit]
- **Mechanism.** OCaml: algebraic effects and handlers beat monads for ergonomics and speed. King: delimited continuations are the fast route in GHC. Kit is happy with monadic values in TypeScript. Pynkie's rejection of handlers (ADR 0002) stands on JavaScript's lack of continuations; the OCaml ergonomic points (direct style, one `map`) are what it must match. [OCaml] [King] [Kit]
- **Tracking built-in effects.** OCaml keeps exceptions and non-termination untracked and one coarse `io` arrow; Pynkie names each service. [OCaml]
- **Unit tests.** Marminge gives them no value and verifies the running program; Kit builds fakes and runs production code under tests. Both agree: mock as little as possible. [Marminge] [Kit]
- **Rewrites.** Jenkins: big rewrites nearly always fail. Kit refactors freely, but changes structure and behaviour in separate passes. [Jenkins] [Kit]
- **Are promises monads?** Monads speaker says yes and claims it as new. My knowledge, not from the talks: native promises flatten nested promises, so they break the laws; do not cite the claim. [Monads]

## 5. Talks read

| Talk | One line |
|---|---|
| [Effectifying OpenCode, Kit Langton](https://youtu.be/-mL7VVvkLGM) | Moving a large TypeScript agent tool to Effect; services, fakes, spans, agents. The richest source. |
| [Side-Effects Are The Complexity Iceberg, Kris Jenkins](https://youtu.be/_nG09Z_tdUU) | Effects as hidden inputs and outputs; from immutability to logs and actors. Introductory. |
| [Monads and Gonads, Google TechTalks](https://youtu.be/b0EF0VTs9Dc) | Monads and promises in JavaScript, about ES5 era; speaker appears to be Douglas Crockford (not named in captions). Dated. |
| [Code Is Cheap, Attention Isn't, Julius Marminge](https://youtu.be/fJNLcpE52qg) | Autonomous agent pipeline for T3 Code: lints, real-run evidence, workflow engine. |
| [Effects for Less, Alexis King](https://youtu.be/0jI-AlWEwYI) | Why Haskell effect libraries are slow; dictionary passing, `bind`, delimited continuations. |
| [Effective Programming, Jane Street](https://youtu.be/z8SI7WBtlcA) | Handlers and an effect type system for OCaml, including regions for local state; older prototype. |
