# Haskell lessons for Pynkie

This maps the findings in [Haskell pain points and criticism](Haskell%20pain%20points%20and%20criticism.md) onto Pynkie's recorded decisions (ADRs 0001 to 0003, the glossary, the wayfinder map in issue #2) and onto the compile-target recommendations currently open in the handoff session (issue #8, round 1).

The Haskell side is sourced in that report. The Pynkie side is my reasoning from the ADRs, not researched or prototyped. Nothing here proposes cutting a feature; every exposure is answered with a requirement or a decision to make early. Concrete designs for compile time, effects, stack safety and the open defaults are in [Proposed designs](#proposed-designs) at the end; they are proposals awaiting the maintainer's decision.

## The pattern to avoid

Haskell's criticisms are one mechanism repeated: a default that turned out wrong could not be removed, so it was patched by an optional layer, and the optional layers became dialects, competing libraries and upgrade waves. Pynkie's test for each decision is therefore: **is there exactly one blessed answer in the first release, and is there a mechanism to change it later without breaking dependencies?**

## Summary

| Haskell pain point | Pynkie today | Status |
|---|---|---|
| Lazy by default, space leaks | Strict (ADR 0002) | Avoided; stack-safety design proposed (1, C) |
| `String` as a list, five text types | Not decided | Recommendation made (2, D) |
| Records: clashes, weak update, lens dependence | Structural, row-inferable (ADR 0003) | Access avoided; update and instances open (3) |
| Partial functions, lazy `foldl`, numeric tower | Standard library unspecified | Recommendation made (4, D) |
| No standard, extensions, dialects | Editions mentioned; no rule on extensions | Exposed (5) |
| Type-level cleverness that does not scale to teams | HKT, multi-parameter classes, functional dependencies | Exposed (5) |
| `IO` only, mtl versus the rest, no effect consensus | One `Effect` with typed failure | Design proposed (6, B) |
| Several error mechanisms, lossy stack traces | Failure in `Effect`; crashes untracked | Partly avoided (6) |
| Orphan instances, coherence by convention | One instance, beside the type or class | Avoided |
| Class hierarchy mistakes are expensive to fix | Editions and codemods, unspecified | Open (7) |
| Slow compiles, now an adoption criterion | Not a stated requirement | Design proposed (8, A) |
| Optimisations that silently fail to fire | "Remove overhead where the type is known" | Partly avoided (8) |
| GC pauses, RTS tuning | JavaScript engine | Not applicable |
| Cabal, Stack, Nix; no integrated toolchain | Tooling unspecified | Open (9) |
| Upgrades break dependencies | Not decided | Exposed (10) |
| Thin docs, cannot compare libraries | Book planned (issue #17) | Open (11) |
| Operator soup, hard error messages | Error-message corpus required; syntax open | Partly avoided (12) |
| "Lacks critical libraries" | Binding generator proposed (issue #8) | Addressed if adopted |

## 1. Strictness: avoided, with two new hazards

ADR 0002 makes the choice Peyton Jones, Augustsson and Harper all point toward: strict and pure. What Haskell's defenders say laziness buys is composition, and what strict languages on JavaScript lose is stack safety. Pynkie needs an answer to both or it trades space leaks for stack overflows, which are the same kind of failure (invisible in the source, found in production).

- **Stack safety is a guarantee, not a hope.** Recursion is the only loop in a language without mutation, and JavaScript engines do not reliably eliminate tail calls. The compiler must turn self tail calls into loops, and the `Effect` runtime must sequence in constant stack. State both in the spec, with tests.
- **One explicit lazy type in the standard library** (and short-circuiting `&&`, `||`) for the composition cases, so nobody invents three.

## 2. Text: decide before the first standard library ships

Haskell never retired `String`; each fix added a type. Pynkie should ship exactly one text type and one bytes type, and never a second of either.

- Text is the JavaScript string at runtime. The decision that is easy to get wrong is what `length` and indexing mean, since JavaScript counts UTF-16 code units. Pick the semantics once (code points or grapheme-aware functions, with no numeric indexing by default) so a "correct text" library never needs to exist.
- Bytes are `Uint8Array` at runtime.

## 3. Records: finish the job in the syntax decision

Structural, row-inferable records remove field clashes outright. Haskell's remaining record pain is update, and its lens operator vocabulary exists to work around it.

- **Issue #10 should include record update and nested update** in its sample programs. If nested update is built in, optics stay an optional library and not a prerequisite.
- **Instances for structural records need a rule.** ADR 0003 says an instance lives beside the type or the class, but a structural record type has no declaration to live beside. Decide whether records get derived instances structurally (equality, ordering, printing), and whether anything else requires a named wrapper.

## 4. Standard library defaults

Snoyman's "bad parts" are almost all standard-library defaults, and alternative preludes are the resulting dialect. Pynkie's standard library is unspecified, so these cost nothing to adopt now.

- **No partial functions.** `head` returns the optional type. Indexing, division and parsing say in their types that they can fail.
- **Define what a crash is.** ADR 0002 says crashes are not tracked. Say which operations can crash at all (ideally a short closed list), so "pure code cannot fail" has a precise meaning.
- **Numbers.** JavaScript has one number type plus `BigInt`. Decide integer versus float up front; Haskell's numeric class hierarchy is a standing complaint and a retrofit here is the kind that never lands.
- **Batteries included**, so no alternative standard library has a reason to exist.

## 5. Dialects and cleverness: Pynkie's largest exposure

This is where Pynkie is most at risk of encoding the same mistake, because ADR 0003 deliberately takes the powerful end of the design. Hasura's reported reason for leaving was a cycle of clever type-level code, slow compiles and hard refactoring. Mercury and H-E-B stay only by enforcing a restricted subset by hand. Multi-parameter classes with functional dependencies are the feature through which type-level programming arrived in Haskell and PureScript.

The answer is not a smaller type system. It is making the language itself the "boring" subset, so teams never have to draw the line themselves.

- **No extension flags, ever.** One language per edition. Record this as an ADR; it is PureScript's choice and the direct answer to "every codebase is a dialect".
- **State the boundary of type-level computation.** Functional dependencies exist to keep inference working, as ADR 0003 says. Decide and record whether they may be used to compute types (type-level arithmetic, type-level strings). If the answer is no, enforce it in the checker so it is not a convention.
- **One canonical style, applied by the formatter and linter that ship with the compiler.** ADR 0003's concrete names (`List.map`) beside general ones (`map`) is a mild version of the same split; decide which the tooling prefers and when.
- **Make cleverness visible.** The compiler can report per-definition checking time and constraint-solving depth, so the cost shows up in review before it shows up in build times.

## 6. Effects and failure: one type is not yet one answer

One `Effect` with typed failure avoids Haskell's split between `Maybe`, `Either`, `ExceptT`, synchronous and asynchronous exceptions. Three gaps remain.

- **The environment question will be answered by someone.** ADR 0003 wants abstraction over effects and generic sequencing, which is exactly what makes monad transformers expressible. Without a blessed way to pass dependencies, carry state and substitute effects in tests, the ecosystem will produce mtl, ReaderT-over-Effect and several effect libraries, with the same lack of interoperation. Decide the blessed approach before the first release and ship it in the standard library.
- **Interruption and resource safety.** Haskell's `bracket` and asynchronous exception semantics are a long-running source of bugs. The `Effect` runtime needs defined cancellation and finalizer semantics from the first version.
- **Traces from day one.** Haskell got exception backtraces in 2024 and they are still lossy. An `Effect` failure should carry the source location where it was raised and the chain of effects it passed through, mapped through source maps. Cheap to design in, very hard to retrofit.

## 7. Editions and codemods are the load-bearing mechanism

ADR 0003 answers class-hierarchy mistakes with editions and codemods. That is the right answer, and it is currently only a sentence. Haskell's Applicative-Monad change took years and left the compiler out of step with its own standard. This item should move up the wayfinder map: it needs a design (what an edition can change, how two editions coexist in one program) before the standard library's hierarchy is published.

## 8. Compile time: make it a requirement like error messages

Compile time is the complaint that cuts across every Haskell audience, and Scarf's 2026 departure shows that agent-driven workflows have turned cold-build time into an adoption criterion. Pynkie's current plan has the same ingredients: whole-program compilation, specialisation, higher-kinded class resolution, derived instances and libraries distributed as source.

- **Give compile time the treatment ADR 0003 gives error messages:** a stated budget and a benchmark corpus that runs in CI.
- **Two modes with the same semantics.** A development build compiles per module with cached interfaces and passes instance tables; a release build does whole-program specialisation. Whole-program compilation is then never on the edit loop.
- **Cache compiled dependencies** per compiler version and edition, so source distribution does not mean recompiling the world.
- **No compile-time code execution.** Template Haskell is a named cause of slow builds and broken cross-compilation. Built-in deriving covers the common cases.
- **Specialisation must be observable.** Haskell performance depends on optimisations that silently fail to fire. The compiler should be able to list every call site where a class was not resolved statically, and why.
- This bears on issue #9: the implementation language sets the ceiling on compiler speed.

## 9. One toolchain

Survey respondents ask for a single integrated toolchain on the model of uv, and HLS's memory and reliability problems come from retrofitting an editor service onto a batch compiler.

- **One binary** that builds, checks, formats, tests, documents and serves the editor.
- **Design the compiler as a query-based library first**, so the language server is the same code, not a second implementation.
- Source-distributed libraries give jump-to-definition into dependencies for free, which HLS still lacks.

## 10. Upgrades must not break dependencies

In the 2025 survey, 27% had code broken by a compiler upgrade and three quarters of those blamed dependencies. The cause is structural: one `base` per compiler, so every bump forces a wave of version-bound changes.

- **Editions are per package.** A new compiler must compile every older edition, so upgrading the compiler never requires a dependency to change. This is what makes source distribution safe.
- **Separate a small compiler-known core from the standard library from the start**, and version the standard library as an ordinary package. Haskell is doing this split fifteen years late.
- **Enforce semantic versioning mechanically.** The compiler can diff a package's exported types against the last release and refuse a version number that understates the change, as Elm does.

## 11. Documentation and library choice

Only 36% of Haskell users agree libraries are well documented, and 26% can easily compare competing ones.

- Documentation examples are compiled and run as tests.
- Publishing requires documentation on every export.
- The book (issue #17) is the on-ramp Haskell users still ask for; the survey says the next need is intermediate material on application architecture.

## 12. Syntax

TypeScript-flavoured syntax already addresses the beginner errors the studies name (precedence and function application). The remaining decision for issue #10 is **user-defined operators**: the "operator soup" complaint only exists where libraries can mint them. Decide whether Pynkie allows them at all, or ships a fixed set.

## Notes on the open compile-target recommendations (issue #8, round 1)

- **Q2 (whole program plus source-distributed libraries):** sound for specialisation, but only safe with per-package editions (10) and a fast development mode with dependency caching (8). These should be recorded as conditions of the decision.
- **Q3 (foreign functions as `Effect`, pure only with a trust marker):** consistent with the lessons. Add a rule for foreign *values*: JavaScript can hand back `null` or `undefined` to a language that has neither, so the boundary either checks or the declaration is trusted, and the choice should be explicit.
- **Q4 (binding generator):** directly answers "lacks critical libraries", the top technical reason non-users give for avoiding Haskell.
- **Q7 (npm):** reusing a registry avoids rebuilding Hackage. Pynkie still needs its own documentation and discovery surface (11).
- **Q1, Q5, Q6, Q8:** no conflict with anything in the report.

## Suggested additions to the wayfinder map

Items for "Not yet specified", in the order the lessons suggest they bite:

1. Editions: what they can change, per-package scope, coexistence in one program (7, 10).
2. Compile-time budget and the development and release modes (8).
3. No-extensions rule and the boundary of type-level computation (5).
4. The blessed approach to environment, state and testing in `Effect` code; cancellation and finalizers; failure traces (6).
5. Standard library ground rules: text, bytes, numbers, no partial functions, what can crash (2, 4).
6. Record update syntax, instances for structural records, user-defined operators (3, 12).
7. Stack-safety guarantees (1).

## Proposed designs

Added after the maintainer asked for solutions in place of "exposed". These are proposals, not decisions. They rest on facts recalled from memory and not checked at source:

| Claim | Source | Status |
|---|---|---|
| Most JavaScript engines do not eliminate tail calls | memory | unverified |
| Row-polymorphic records and variants unify under ordinary inference (PureScript does this) | memory | unverified |
| OCaml compiles `map`-style recursion to loops ("tail recursion modulo constructor") | memory | unverified |
| JavaScript string length counts UTF-16 units; `Intl.Segmenter` gives graphemes | memory | unverified |
| Elm removed user-defined operators in 0.19 | memory | unverified |

### A. Compile time: build profiles with one semantics

The baseline meaning of a type class is a table of functions passed at runtime. That always works and compiles one module at a time. Specialisation is an optimisation on top, never something correctness needs, so the user chooses how much to pay.

| Profile | What it does | Use |
|---|---|---|
| `check` | Types only, no output, incremental | Editor and agent loop |
| `dev` | Per-module output, tables passed, cached by content | Run and test |
| `package` | Specialise and inline within each package | Libraries, faster dev runs |
| `program` | Whole-program specialisation and dead-code removal | Release |

- **Per-package overrides:** a project can set the level for each dependency, for example `program` for one hot library and `dev` for the rest.
- **Dependencies arrive prebuilt:** a published package carries source, per-module JavaScript and a typed interface with specialisable bodies. A cold `dev` build compiles only the project's own code.
- **One shared cache:** keyed by compiler version, package version and profile, shared across worktrees and optionally with CI.
- **Equivalence is tested:** the test suite runs under `dev` and `program`, and any difference is a compiler bug.
- **Budget:** a benchmark corpus in CI with a stated budget per profile, and `--timings` to show where time went.

### B. Effects: rows for the environment and for failure

`Effect<Env, Err, A>`, using the row machinery records already have for both extra parameters.

- **Environment is a record of services.** An effect needing `{ db }` sequenced with one needing `{ log }` infers `{ db, log }` by ordinary unification. No transformers, no lifting, no n-squared instances.
- **Failure is an open row of tagged cases.** Sequencing effects that fail with `NotFound` and `Timeout` infers both. Handling a case removes it from the type.
- **Tests swap the record.** `main` receives the real services from a platform package; a test passes fakes, including a controllable clock.
- **State** is a `Ref` created by an effect. The standard library ships no state transformer.
- **Foreign functions** stay raw effects with an empty environment; the standard library wraps them as services.
- **Cancellation:** child tasks are scoped to their parent and finalizers always run. Interruption happens only between effect steps.
- **Two channels only:** expected failures in `Err`, and crashes as untyped defects that still run finalizers and carry a trace.

This amends two decision records: ADR 0002 gains two type parameters, and ADR 0003 gains open tagged variants beside its closed sum types.

**Prototyped (branch `prototype/effect-rows-stack-safety`, `docs/prototypes/effect-rows/`).** A 250-line checker (ordinary unification with row types) infers all of the above with no annotations: needs merge on sequencing, providing removes a field and is scoped, failures accumulate and handling removes one, `main` is refused while anything is outstanding, and a wrong service type is refused. Two limits were found:

- A record of unknown shape cannot be provided (a helper that receives `services` and provides all of it). Naming the field works. So `provide` and `handle` must be language forms, not library functions.
- One effect used both inside and outside a `provide` or `handle` must be named by `let`; as a helper parameter it needs a higher-rank annotation, which ADR 0003 already requires annotations for.

Not tested: the `Monad` instance for a partially applied `Effect<Env, Err>`, and error-message quality on real programs.

### C. Stack safety: five layers

1. **Self and mutual tail calls** inside a module compile to loops, in every profile.
2. **Other tail calls** use a depth counter that bounces to a trampoline only when the stack gets deep.
3. **`map`-style recursion** that builds a result compiles to a loop.
4. **Effect sequencing** runs in an interpreter loop with its stack on the heap.
5. **Other deep recursion:** the compiler emits a second version of each such function with an explicit heap stack, and the fast version switches to it past a depth limit.

**Prototyped (same branch, `docs/prototypes/stack-safety/`).** The callback hole closes if every compiled function and every higher-order library function carries a second, heap-based entry point that a driver loop can find. Measured on Node 24, best of three, one machine:

| Workload | Plain | Depth counter | Retry on overflow | Always on the heap | Hand-tuned loop |
|---|---|---|---|---|---|
| List, 1,000,000 deep | overflow | 114 ms | 105 ms | 98 ms | 1.4 ms |
| Tree via `map` callback, 1,000,000 deep | overflow | 256 ms | 381 ms | 337 ms | 24 ms |
| `fib(30)`, shallow | 5.7 ms | 6.7 ms | 5.9 ms | 106 ms | 3.7 ms |
| Wide shallow tree, 349,525 items | 2.5 ms | 3.1 ms | 2.8 ms | 36 ms | 3.3 ms |

This changes layers 2 and 5:

- **Trigger on overflow, not on a depth counter.** Compiled code runs plain; if the stack overflows, the call is run again in its heap version. This is sound because Pynkie code is pure. It costs 4 to 12% on shallow code against 18 to 24% for a counter, and has no limit to tune. A fixed limit proved fragile: the same tree overflowed at a limit of 5,000 cold and passed at 8,000 once the engine had optimised the code.
- **The heap version should be a compiled state machine, not a generator.** Generators were about 70 times slower than a hand-written loop at a million deep.

Not tested: Safari and Firefox, recursion through a foreign JavaScript callback (still unprotected), and code-size growth from two versions per function.

### D. The open defaults

- **Text:** one `Text` type, a JavaScript string underneath. No bare `length` and no integer indexing; `countCodePoints` and `countGraphemes` are explicit, and iteration is by code point.
- **Bytes:** one immutable `Bytes` type over `Uint8Array`.
- **Numbers:** `Int` and `Float` are distinct, with no numeric hierarchy. `Int` is a 53-bit safe integer whose overflow is a defect. `Int32` (wrapping) and `BigInt` sit beside it. The cost of the overflow check is unmeasured.
- **Partial functions:** none. Indexing and `head` return the optional type.
- **What can crash:** a closed list of integer division by zero, integer overflow, resource exhaustion, an explicit `crash`, and a trusted foreign declaration that lied.
- **Record update:** TypeScript spread, plus dotted paths for nesting (`{ ...user, address.city: "Oslo" }`), so optics stay optional.
- **Instances for records:** the compiler supplies equality, ordering, printing and encoding structurally. Anything else needs a named wrapper type.
- **Operators:** a fixed set backed by type classes, plus a pipe. No user-defined operators.
- **Extensions:** none. Change comes only through editions.

## Outcomes

Routed from the backlog by one agent per report group; see `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| Settle which instances structural records get, and whether users may write them. | decided | #32 |
| Design editions: what changes, per-package scope, coexistence in one program. | fog | #2 |
| Ship one explicit lazy type in the standard library so nobody invents several. | fog | #2 |
| One text type and one bytes type; no bare length or integer index. | decided | ADR 0012 |
| Distinct Int and Float, checked 53-bit, sized ladder, no Haskell numeric hierarchy. | decided | ADR 0012 |
| No partial functions; head and indexing return an optional. | decided | ADR 0029 |
| Nested record update built in so optics stay optional. | fog | #2 |
| No extension flags ever; one language per edition; record as ADR. | fog | #2 |
| Compiler reports per-definition checking time and solving depth. | fog | #2 |
| Formatter or linter decides when concrete names like List.map beat general map. | fog | #2 |
| Blessed way for dependencies, test substitution and state; failure cases infer and merge. | decided | ADR 0006 |
| Scoped child tasks, cleanup always runs, interruption only between steps. | decided | ADR 0042 |
| Failures carry raise location and effect chain from day one. | decided | ADR 0014 |
| State compile and editor latency budgets with a benchmark corpus in CI. | decided | #148 |
| Budget and benchmark for cold and release builds, editor actions on large project. | fog | #2 |
| Four optimisation profiles, per-dependency override, prebuilt dependency artifacts. | decided | ADR 0019 |
| One dependency cache keyed by compiler, package and profile, shared across worktrees. | fog | #2 |
| No compile-time code execution; built-in deriving covers common cases. | fog | #2 |
| Compiler lists call sites where a class was not resolved statically, and why. | fog | #2 |
| One toolchain binary; compiler is a query library shared with the language server. | decided | ADR 0009 |
| New compiler compiles every older edition; upgrading never forces dependency changes. | decided | ADR 0005 |
| Publish refuses a version number that understates the exported type change. | decided | ADR 0005 |
| Documentation examples are compiled and run as tests. | decided | ADR 0040 |
| Publishing requires documentation on every export. | fog | #2 |
| Book and guides cover intermediate application architecture, not only beginners. | decided | #17 |
| Retry on engine overflow instead of depth counter; compiled state machine, not generators. | decided | ADR 0013 |
