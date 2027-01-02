# Effects, concurrency and laziness: notes for Pynkie

Read:

- Marlow, Brandy, Coens, Purdy, "There is no Fork" (Haxl, ICFP 2014), all 13 PDF pages as extracted text. Cited as Haxl §n. Figures were not seen.
- N. J. Smith, [Notes on structured concurrency](https://vorpus.org/blog/notes-on-structured-concurrency-or-go-statement-considered-harmful/) (2018), full article. Cited as Smith, section. Diagrams not seen.
- L. Augustsson, [More points for lazy evaluation](http://augustss.blogspot.com/2011/05/more-points-for-lazy-evaluation-in.html) (2011), post and the first few comments. Cited as Augustsson, section.
- R. Harper, [The Point of Laziness](https://existentialtype.wordpress.com/2011/04/24/the-real-point-of-laziness/) (2011), post (comments only skimmed in part). Cited as Harper.

Claims about Pynkie come from `GLOSSARY.md` and `docs/adr/`. Anything marked (unverified) is from memory or inference and was not checked. The design ideas are proposals; none was built or type-checked.

## Most urgent: `&&` and `||` have no decided short-circuit

ADR 0029 lists `&&` and `||` as library operators, and ADR 0027 says an operator stands for a named function. Pynkie is strict (ADR 0002). A search of the ADRs found nothing saying the right side is skipped. Read literally, `n > 0 && expensive(n)` evaluates both sides, and a guard such as `ok || crash(...)` always crashes. Section 3 has a design that fixes this for operators and for user functions alike.

## 1. Combining independent effects (Haxl)

### Findings
- Bind forces order because the second step needs the first one's value. Applicative `<*>` takes two finished descriptions, so a runtime can advance both (§4). The difference is visible in the data dependency, with no fork in user code.
- Execution goes in rounds: run until everything is blocked, fetch all requests together, resume (§5.1). This gives batching across unrelated modules, and a per-run cache deduplicates requests (§6). The authors note rounds can be suboptimal for latency (§5.1, §11).
- It is sound only because fetches are read-only: order and concurrency must be unobservable (§5.4). Writes are returned and run afterwards, or restricted so no fetch can see them (§9.3).
- The concurrent `<*>` deliberately disagrees with the one derived from bind, which Haskell's documentation forbids (§5.4).
- `mapM` and `sequence` written with bind silently serialise; the library had to redefine them (§5.5).
- Users prefer the block notation, so the authors proposed rewriting independent block steps to `<*>` (§7).
- Failures stay deterministic: a failure on the right is held while the left is still blocked, so the leftmost failure wins whatever the timing (§8.1, Figure 5).
- Evaluation: disabling concurrency raised median latency by 51% (§9.2).

### For Pynkie
- Keep `<-` sequential. Pynkie effects write, so Haxl's precondition does not hold in general (ADR 0002, 0014). ADR 0025 already relies on one lawful sequencing class with no disagreeing applicative (ADR 0010, 0022).
- Give concurrency a name: `Effect.all` over a list, plus a form for mixed result types. A named function is not a class instance, so no law is broken (ADR 0029).
- For mixed types, fixed-arity `zip`, `zip3` read badly. Proposal: a `concurrently { a <- x; b <- y; ... }` block in which the checker refuses a step that mentions an earlier step's name. That is Haxl §7's independence test used as a check, not a silent rewrite (ADR 0010, 0017).
- Failure and service sets should merge across the branches as they do across block steps, which ADR 0006 already infers. Whether the row checker handles `List<Effect<a, e, s>>` with different sets per element needs a prototype.
- Make the sequential versus concurrent choice visible in library names (`List.map` then a sequential or a concurrent collector), so §5.5's accidental serialisation can be seen and linted. Provide a concurrency limit argument or variant for long lists.
- Batching and caching can be a library on top: a service whose requests are collected while sibling branches are blocked. The one thing to reserve now is that the runtime can tell when all branches of an `all` are blocked (ADR 0002, 0006, 0014). A cached, replayable run also suits tests (ADR 0038).

## 2. Concurrency API shape (structured concurrency)

### Findings
- A primitive that starts a task and returns at once breaks the rule that a call has finished when it returns. Smith counts threads, callbacks, futures and promises as the same shape, and says this breaks abstraction, cleanup and error propagation ("go statement considered harmful").
- A nursery block does not exit until every child has exited (Smith, "Nurseries").
- A fixed "run these together" list is not enough: a server accept loop spawns tasks it cannot list in advance ("support dynamic task spawning").
- The escape hatch is passing the nursery as a value. A function that outlives itself this way shows it in its arguments, and the lifetime stays bounded ("There is an escape").
- A child error cancels the siblings, waits for their cleanup, then rises in the parent ("Automated error propagation works").
- Cancellation takes effect at the next checkpoint, and cleanup is always waited for ("No, really, nurseries always wait").
- Restart policies can be library types shaped like a nursery; that requires passing a function, not an already started handle ("quack like a nursery").

### For Pynkie
- ADR 0006 already decided the core rule (a child cannot outlive its parent; stops only between steps). No ADR read here gives the API. Proposed set: `Effect.all`, `Effect.race`, `Effect.timeout` (race against the clock service), and a scope value for dynamic spawning, roughly `Effect.scoped(scope -> ...)` with `Scope.start(scope, work)` (ADR 0006, 0014, 0029).
- An `Effect` is a description that can be run again, so restart and retry need no extra wrapping (GLOSSARY, Effect).
- Typing to solve: a scope's type must carry the failure and service sets its children may add, so that a child started by a helper still shows up where the scope is opened. Prototype this on the row checker (ADR 0006, 0010). A scope that escapes its block is refused at run time in Trio (footnote 4); Pynkie needs the same answer, or a type-level one.
- Decide which failure wins when siblings race to fail. Trio cancels on the first error in time; Haxl §8.1 picks the leftmost. Suggested: cancel on first, report that one in the type, and keep the others in the trace (ADR 0014 traces).
- A child's crash is observed at the task boundary (ADR 0014); say whether `all` re-raises it after cancelling siblings (suggested: yes). ADR 0014 also leaves open what `Exit` in a child does.
- "Stopped only between steps" cannot interrupt one long foreign promise. Let a foreign declaration opt into receiving an `AbortSignal` through a clause, so cancellation reaches `fetch` and similar (ADR 0028). The runtime must still wait or detach in a defined way for calls that ignore it.
- JavaScript event listeners are the callback form of the same problem. Foreign subscriptions should register their removal in the current scope (ADR 0005, 0014).
- Error-message corpus: a TypeScript writer will look for an unawaited promise. An `Effect` built and never sequenced does nothing; report it (ADR 0007, 0014).

## 3. Short-circuiting and delayed parameters

### Findings
- Augustsson's case is abstraction: a strict language has short-circuit `if` built in, but a user cannot write `and` or `when` with the same behaviour unless the argument can be delayed. Explicit thunks work and are noisy ("Lazy functions").
- Naming a repeated expression can change behaviour under strictness. A thunk fixes the crash case but recomputes; run-once needs a memoised lazy value ("Lazy bindings").
- His largest complaint is reuse: `any` built from `map` and `or` loses early exit, so functions get rewritten by hand ("Reuse"). He concludes a strict language with lazy bindings, functions and constructors is usable ("Summing up").
- A commenter on that post notes Scala declares a parameter by-name and wraps the argument automatically.
- Harper argues for eagerness as the default: predictable cost, real inductive types, easier parallelism. Laziness earns its place with effects: a stream is an ephemeral producer, and memoising it gives a persistent value that can be replayed. In his words, memoisation is "a matter of functionality" rather than efficiency.
- Harper also holds that infinite sequences need no laziness: a function from index to value serves.

### For Pynkie
- **Delayed parameters.** Let a declaration mark a parameter, for example `fn and(left: Bool, right: lazy Bool): Bool`. The caller writes a plain expression; the compiler passes a `Unit -> Bool` and the body's uses force it. Then `&&`, `||`, `Option.withDefault`, a `when` and user control functions are ordinary Pynkie, which ADR 0027's aim of no library-only rules wants (ADR 0021, 0029).
  - ADR 0018 refuses `() -> T` and ADR 0026 refuses `f()`, so a hand-written thunk is `Unit -> a`. That is the noise Augustsson describes, and another reason for the marker.
  - In pure code, delaying changes only cost, crashes and non-termination, so an unmarked call site is less risky than in Scala. Hover and editor hints can still show it.
  - To settle: the function's type when passed as a value (the marker must be part of the type, or the compiler wraps at that point); how it meets holes, `|>` and omitted arguments (ADR 0008, 0018); the `.d.ts` shape (ADR 0019).
  - The compiler should inline `&&` and `||` to JavaScript's own, so no closure is allocated (ADR 0019).
- **Effects already delay.** Building an `Effect` does nothing, so `when(cond, effect)` needs no marker. The trap that remains is a pure argument evaluated while building, such as `crash` or a costly message (GLOSSARY, Effect; ADR 0002).
- **Run-once values.** Add `Lazy<a>` for "at most once, only if needed". Pynkie source cannot write the memo cell without mutation, so it is a `Core` operation, which is the contained benign effect Harper says Haskell makes hard (ADR 0021, 0029). It also serves recursive values such as self-referring decoders and generators.
- **Early exit across a pipeline.** `List.some`, `every` and `find` stop early, but `xs |> List.map(f) |> List.some(p)` maps everything first, because a list is an array (ADR 0021). Two complementary answers:
  - a pull-based stream type in the library, with its own `map`, `filter` and `some`. Its name cannot be `Seq`, which is the sequencing class (ADR 0029). Memoisation is a separate operation, following Harper's ephemeral and persistent split.
  - optimiser fusion of `map`, `filter` and `some` chains. Purity permits reordering, but fusion can skip a crash the unfused code would hit, so decide whether that is an allowed difference (ADR 0014, 0019).
- **Effectful streams** (files, sockets, server events) are where Harper's point lands hardest: a stream whose pull is an `Effect`, with cleanup tied to the task scope of section 2 (ADR 0006).

## Unverified points

- Scala's by-name syntax and Swift's `@autoclosure` as precedents for the marker (unverified).
- GHC later shipped Haxl §7's rewrite as `ApplicativeDo` (unverified).
- Effect-TS, Kotlin coroutine scopes and Swift task groups as other shapes worth comparing before choosing names (unverified).
- `AbortSignal` is accepted by `fetch` but not by every JavaScript asynchronous API (unverified).
