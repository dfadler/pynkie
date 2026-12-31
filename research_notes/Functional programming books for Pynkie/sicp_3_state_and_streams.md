# SICP chapter 3: modularity, objects, state, and streams

Scope: Structure and Interpretation of Computer Programs, 2nd edition, Chapter 3, PDF pages 322 to 519 (plus the table of contents).
Read as text extracted from the PDF: all the prose and section transitions; exercises and code were skimmed, figures not seen.
Page numbers are PDF pages. Lines marked "Inference" are mine, not the book's.

## 1. What assignment costs is the case for purity

### Takeaway
The book's argument is not that mutation is slow or ugly but that it changes what a name means: a name stops standing for a value and starts standing for a place. Substitution, "sameness" and freedom of evaluation order all go with it. Pynkie has already bought these three properties back, so it can sell them to users as concrete things they can do.

### Findings
- §3.1.3, p.339 to 342: with assignment, substituting arguments into a body gives wrong answers, because it cannot tell the value before an update from the value after.
- §3.1.3, p.342 to 344: two closures built the same way are interchangeable only if they are stateless. Once they can change, "same" and "changed" each need the other to be defined.
- §3.1.3, p.344 to 345: aliasing is the practical form of the problem. For data that is never modified, a compound value is just the totality of its parts, and whether two names share it cannot be observed.
- §3.1.3, p.346 to 347: assignment makes statement order a source of bugs that stateless code cannot have. The authors criticise teaching beginners the imperative style first.
- Exercise 3.8, p.348, and footnote 12, p.351: with effects, argument evaluation order becomes observable.

### For Pynkie
- Teaching approach: present purity to TypeScript developers as three permissions (inline any definition, reorder pure steps, share any value without a defensive copy), shown with a TypeScript aliasing bug next to the Pynkie version. This fits ADR 0002.
- Tooling: "inline" and "extract" refactors are safe on any pure expression. An editor or coding agent (ADR 0007) can apply them without analysis. Inference.
- Values should have no observable identity: no reference equality in the language. The compiler is then free to share, copy or cache (ADR 0005, 0021). Check that no foreign or core function leaks identity.
- A `Ref` (ADR 0006) is the one value that does have identity. Its API and docs should say so plainly: two names for one `Ref` is the joint account, two `Ref.make` calls are two accounts.
- ADR 0021 notes that a JavaScript caller can mutate a list shared outward. This section is the list of what breaks if one does: every property above, for that value.

## 2. The benefit that must be answered: hidden state as modularity

### Takeaway
SICP gives assignment a real win: a component can keep state its callers never see. Without it, the state is threaded by hand and the generator's needs leak into unrelated loops. A pure language must offer the same encapsulation by another route, and the chapter itself shows one (streams).

### Findings
- §3.1.1, p.325 to 331: closures over a local variable give private, independent objects (accounts, message dispatch).
- §3.1.2, p.333 to 337: a random generator with hidden state keeps a Monte Carlo driver generic. Passing the seed by hand ties the driver to how many numbers each experiment uses, and pushes the initial seed to the top level.
- §3.5.5, p.507 to 509: the same driver is modular again with no assignment if random numbers are a stream and experiments are stream transforms. The trial count also disappears: the consumer just reads further.

### For Pynkie
- `Random` should be a service in the `Effect` signature (ADR 0006, 0014), with a seeded provider for tests. The experiment is then `Effect<Bool, never, [Random]>`, and the driver neither threads nor knows the seed. Exercise 3.6's reset-the-sequence need (p.339) becomes "provide a seeded service".
- The pure route should also exist: a splittable `Seed` value and generators as pure functions, which ADR 0025 already assumes for property tests.
- Private state pattern to document: a constructor `Effect` that makes a `Ref` and returns a record of operations closing over it. Callers see the operations only. This is the object of §3.1.1 with the effect visible in the types. It needs no state layer (ADR 0006).

## 3. The environment model is what a Pynkie user already half knows

### Takeaway
The model the book needs after mutation (frames, closures as code plus environment) is the one JavaScript developers use. In Pynkie the simpler substitution model stays valid for pure code, and environments are only an implementation matter.

### Findings
- §3.2.1, p.350 to 355: a procedure is code plus a pointer to the environment it was made in. Application makes a new frame under that environment, not under the caller's.
- §3.2.3, p.358 to 363: local state lives in the frame the closure keeps alive. Two closures share code and differ in frame.
- §3.2.4, p.365 to 368: internal definitions work because inner procedures see the enclosing parameters and keep their names private.

### For Pynkie
- Docs can explain evaluation by substitution and be exactly right for pure code. Say "closures work as in TypeScript, except a captured variable never changes", which also removes the loop-variable capture trap.
- Debugger and trace output: a step view that rewrites expressions is truthful for pure code. Worth a prototype as a learning tool. Inference.
- Compiler: immutable captures mean closure conversion may copy captured values freely, with no boxing (ADR 0005, 0013, 0019). Inference.

## 4. Mutable queues and tables, and what immutable versions must provide

### Takeaway
The book gets constant-time queues and in-place tables by mutating pairs. Pynkie needs the same costs from persistent structures, or compiler-proved in-place updates, so that purity is not paid for in complexity class.

### Findings
- §3.3.1, p.370 to 381: once mutators exist, shared structure changes meaning: two lists that print alike can behave differently. Assignment and mutable data can each be built from the other.
- §3.3.2, p.381 to 388: a list-based queue appends in linear time. A front and rear pointer pair makes both ends constant-time, by mutating the last cell.
- §3.3.2, p.381 footnote 17 and p.386 footnote 22: detached and stale pointers are part of the design, left to the garbage collector.
- §3.3.3, p.388 to 395: tables are association lists with a header cell so insertion can happen in place. Two-key tables nest, and a table can be packaged as an object with private storage.
- Exercises 3.24 to 3.27, p.395 to 397: the natural next steps are pluggable key equality, ordered keys in a tree for faster lookup, and memoisation through a table.

### For Pynkie
- ADR 0021 makes `List` an array, so neither front removal nor prepend is cheap on `List`. Ship `Queue` (two-list or a chunked persistent deque) and `Deque` as separate persistent types. The classic two-list queue is amortised constant only when old versions are not reused; a persistent version needs memoised laziness (theme 9) to keep that bound. The latter point is from general knowledge (Okasaki), not this book.
- `Dict` and `Set` (ADR 0021): key equality and order should come from the type class instances (ADR 0003), never from a function passed at construction, so two dicts of one type cannot disagree. This answers exercise 3.24 differently from Scheme.
- No header cell is needed: insert returns a new value. Document the shape `let d2 = Dict.insert(d1, k, v)` with `d1` still valid.
- Performance: an in-place update when the old value is provably unused, or a scoped local builder (ADR 0021 already has a list builder in the core). The same builder design should cover dicts.
- Memoisation: a pure function can be memoised with no observable difference, but the table is mutable, so it has to be a core or library primitive (`Function.memo`) with stated key and lifetime rules. Inference.

## 5. The circuit simulator: a small embedded language driven by events

### Takeaway
Wires, gates and compound circuits are a complete little language: primitives, wiring as combination, ordinary functions as abstraction. Underneath it is an event loop over a time-ordered agenda, and its correctness depends on subtle ordering rules that the types do not state.

### Findings
- §3.3.4, p.397 to 401: gate constructors compose into half and full adders by plain procedure definition. The host language supplies naming and abstraction for free.
- p.402 to 407: a wire holds a value and a list of subscribers, and notifies only when the value really changes.
- p.405 to 406, exercise 3.31 p.410: a newly added subscriber is run once at once, or the circuit starts in an inconsistent state.
- p.407 to 413: the agenda is a time-sorted list of FIFO queues. `propagate` runs until nothing is scheduled, and simulated time jumps between events.
- Exercise 3.32, p.413 to 414: running same-time actions last-in-first-out gives wrong results.

### For Pynkie
- Two designs to support and compare as an example program: (a) the circuit as data (a value describing gates) interpreted by a pure `step` over a priority queue; (b) the circuit built by `Effect`s over `Ref`s. (a) is testable, inspectable and serialisable, and is the better showcase.
- Standard library: a persistent priority queue with stable first-in-first-out order for equal keys, documented as a guarantee.
- Event library design rules taken from the findings: subscribe delivers the current value, notify only on change, define order among simultaneous events. These belong in whatever Elm-style UI library ADR 0002 anticipates.
- Time should be a service: a `Clock` with a virtual implementation lets `sleep`-based code run like the agenda, instantly and deterministically, in tests (ADR 0006, 0014).
- Embedded languages need ergonomic builders: sequencing sugar for user types (ADR 0010, 0022, 0027) and possibly views (ADR 0020, which add spelling only). Creating wires reads best as an ordinary sequencing block. Inference.

## 6. Constraint propagation: relations, not one-way functions

### Takeaway
A network of adders and multipliers computes in whichever direction information arrives, and can retract a value along with everything derived from it. It is a second embedded language, and it shows how much bookkeeping (who set what) a reactive system needs.

### Findings
- §3.3.5, p.414 to 418: one equation serves to compute any of its variables. Conflicting values raise a contradiction.
- p.419 to 425: each connector records its informant, and only the informant may retract. Loss of a value propagates, then neighbours recompute.
- p.421: a multiplier can conclude zero from one zero input, so partial knowledge is useful.
- Exercise 3.37 and footnote 33, p.427 to 429: an expression-style front end reads far better than naming every connector, and is easy to layer over the relational core, not the reverse.

### For Pynkie
- A good flagship library or tutorial: the network as an immutable value, `propagate : (Network, Fact) -> Result<Network, Contradiction>`. Undo and "what if" come free because old networks persist, and provenance replaces the informant field. Inference.
- The same shape serves form validation, layout and spreadsheet-like UI state, which TypeScript developers meet daily. Inference.
- Test of the type system: can a user write `c.add(x, y)` expression builders with operator instances (ADR 0027) over a non-numeric `Cell` type? Worth a prototype.

## 7. Concurrency: the problem is time and shared state

### Takeaway
Interleaving turns a correct check-then-update into lost money. Serializers fix one resource, compose badly across several, and can deadlock. Deeper still, without communication there is no single order of events at all.

### Findings
- §3.4.1, p.431 to 434: a test and a later update on a shared balance can be separated by another process's write.
- p.435 to 437: a workable correctness rule is that concurrent results equal some sequential order. More than one result can be right, and some algorithms tolerate any order.
- §3.4.2, p.438 to 444: a serializer makes a set of procedures mutually exclusive. It must cover the read and the write together.
- p.444 to 447: two-account exchange stays wrong with per-account locks. Fixing it means exposing each account's lock, which breaks the abstraction and moves the duty to every caller.
- p.449 to 453: a mutex needs an atomic test-and-set from below. Release is not protected against failure in the book's sketch.
- p.453 to 454: deadlock is avoided by ordering resources, which fails when the set of resources is not known in advance.
- p.455 to 456: in distributed systems a "current balance" exists only after synchronisation; ordering requires communication.

### For Pynkie
- ADR 0006 already has scoped child tasks, guaranteed cleanup, and stops only between steps. A lock must be a bracketed combinator (`Semaphore.withPermit(effect)`) built on that cleanup, never bare acquire and release.
- `Ref.update(ref, f)` with a pure `f` is atomic by construction: purity means `f` cannot yield. Make this the default spelling, and make `get` followed by `set` look like the unusual thing (lint or fix). This is the single cheapest safety win in the chapter. Inference.
- A single-threaded JavaScript runtime does not remove the bug: tasks still interleave between effect steps.
- Multi-resource updates: the answer by design is one `Ref` holding both accounts, or a transactional layer (`STM`-style) as a library where types forbid effects inside a transaction. Needs an ADR when concurrency is designed.
- Other primitives to consider: queue or channel, deferred (one-shot value), semaphore, and a structured `all` / `race`. An actor built from a queue plus a fold gives the "stream of requests" model of theme 11.
- Testing: a deterministic scheduler service that explores interleavings, fed by the choice record of ADR 0025. Inference, worth a prototype.

## 8. Streams: sequence pipelines without building the whole sequence

### Takeaway
Filter and map over lists are clear but allocate whole intermediates and cannot stop early. Delaying the tail keeps the pipeline style and does only the work the consumer asks for.

### Findings
- §3.5.1, p.458 to 460: a hand-written loop keeps one accumulator, while the list pipeline builds every stage in full, extremely wasteful when only the second match is wanted.
- p.460 to 466: a stream is a list whose tail is computed on access. The consumer pulls, and stages interleave.
- p.461 footnote 55: duplicating map and friends for lists and streams signals a missing shared abstraction.
- p.463 footnote 56: `delay` cannot be an ordinary procedure in a strict language, since its argument would be evaluated first.
- p.466 to 467: delay is a zero-argument function; caching its result once matters for recursive streams.

### For Pynkie
- Pynkie should ship one explicit type, say `Stream<a>` with a tail of type `() -> Stream<a>` behind a constructor. No special form is needed if users write the thunk. Whether to add sugar (a `lazy` form) is a syntax question for ADR 0017 and 0026.
- Footnote 55 is answered by type classes (ADR 0003): `map`, `filter` and `fold` through shared classes, so `List` and `Stream` read alike.
- `List.filter(...)` then `List.map(...)` on arrays has the allocation problem above (ADR 0021). Options that keep the same source: compiler fusion of known library chains (valid because the functions are pure), or an explicit `Stream.fromList ... Stream.toList`. Fusion deserves a prototype.
- Early exit: `List.find`, `List.takeWhile` and friends must stop early by definition.
- Keep two types apart and name them well: a pure pull `Stream<a>` (re-reading gives the same elements) and an effectful source (I/O, pagination, events), something like `EffectStream<a, e, s>` with cleanup under ADR 0006. TypeScript users will expect the second when they hear "stream". Naming is open.

## 9. Infinite and self-referential streams; memoisation

### Takeaway
Delay makes infinite sequences ordinary values and lets a sequence be defined in terms of itself. The same technique is only efficient with caching, and only terminates if the combinators are ordered carefully.

### Findings
- §3.5.2, p.469 to 475: integers, Fibonacci and a prime sieve as infinite streams, including definitions that refer to the stream being defined.
- Exercise 3.57, p.477 to 478: without memoised delay the self-referential Fibonacci stream costs exponential work.
- §3.5.3, p.481 to 486: successive approximations as a stream, then stream-to-stream accelerators that converge far faster. The whole history is a value that can be transformed.
- p.487 to 490: appending two infinite streams never reaches the second. Interleaving gives fairness.
- Exercise 3.63, p.486: rebuilding a recursive stream instead of naming it silently repeats work.

### For Pynkie
- Memoisation is unobservable for a pure thunk, so `Lazy<a>` can be specified as a plain thunk and implemented with a cache. But the cache mutates, which Pynkie source cannot do (ADR 0002), so `Lazy` needs a core operation or a target replacement in the sense of ADR 0021. This is the most direct action item of the chapter.
- The cache must be safe under concurrent tasks and must define what a crash inside the thunk does.
- Self-reference: can a value definition mention itself under a lambda? I found no ADR that says. It needs a decision, either allowed with a check that the reference is delayed, or replaced by combinators such as `Stream.iterate` and `Stream.unfold` (offer these in either case).
- Depth: building or forcing long chains must not overflow (ADR 0013). Test `filter` skipping millions of elements.
- Memory: a cached stream held by its head retains everything read. Document it, and offer a non-caching `Iterator`-like variant if measurements call for one. Inference.
- Fairness belongs in the library: `Stream.interleave`, and a documented warning on `append` with an infinite first argument.

## 10. The cost of delay in a strict language

### Takeaway
Feedback loops need arguments to be delayed by hand, and that spreads: callers and higher-order functions split into strict and delayed kinds. Making everything lazy removes the split but destroys predictable ordering.

### Findings
- §3.5.4, p.498 to 501: an integrator in a feedback loop fails under strict evaluation until the integrand is passed delayed, and then every caller must delay it.
- p.505: explicit delay is flexible but creates two classes of procedures, and so two classes of higher-order procedures.
- p.506: full laziness unifies them but conflicts with mutation and I/O ordering. The authors say mutability and delayed evaluation combine badly.
- Exercises 3.51 and 3.52, p.468 to 469: effects inside delayed stages produce surprising output and sums.

### For Pynkie
- ADR 0002's strictness stands, and the chapter's reason to avoid laziness (effect order) is already dissolved by typed effects: a thunk returning a pure value cannot perform anything. Pure thunks are free of the 3.51 problem.
- Keep the two-classes cost small: make library functions that need delay take the thunk explicitly (`Stream.cons(head, () => tail)`), and provide lazy variants where users expect short-circuiting (`Option.getOrElse(() => ...)`). Choose one naming and argument convention for all of them.
- Short-circuit operators cannot be user-defined without delay. Check ADR 0027: what may a user operator do about its second argument?
- A compiler hint: when a user passes an expensive call where a thunk is expected, the error and fix should offer the wrapping lambda (ADR 0007).

## 11. The stream view of state and time

### Takeaway
State can be the history of values rather than a box that changes: a function from a stream of inputs to a stream of outputs is pure yet looks stateful to whoever is typing. It works well until independent sources must be merged, where real time and nondeterminism return.

### Findings
- §3.5 introduction, p.456 to 458: modelling the whole time history avoids tying model time to execution time.
- §3.5.5, p.509 to 511: a withdrawal processor as a pure function from withdrawals to balances behaves like the mutable account to its user.
- p.512 to 513: a joint account needs a merge of two request streams, and merge is a relation, not a function. The functional style brings synchronisation back at that point.
- p.514: neither the object view nor the stream view is complete; unifying them is left open.

### For Pynkie
- Primary idiom for state: a pure `step : (State, Event) -> State` folded over events. `scan` gives the history, tests need no `Effect`, and replay is free. This is the Elm architecture as a library (ADR 0002).
- `Effect` owns the one impure part: producing the event order. `merge` of live sources lives in the effectful stream type, never in the pure `Stream`, which makes the book's nondeterminism visible in types.
- Offer both idioms (fold over events, and `Ref`) with one short guide on choosing: unshared state favours the object shape, shared and replayable state the fold (p.514 footnote 76 suggests a similar rule).
- Teaching order: fold first, `Ref` second, concurrency last.

## 12. Programs as languages

### Takeaway
The chapter closes by recasting its simulators as languages and calling language design the general tool against complexity. For Pynkie this is a test of extensibility: can a library author build these two without compiler changes?

### Findings
- §3.3.4 p.401 and the Chapter 4 opening, p.515 to 518: the simulator and constraint system each have primitives, combination and abstraction, so they count as languages.
- §4 opening, p.519: stream programs stayed awkward because of the host's evaluation order, which the authors then change in an interpreter.

### For Pynkie
- Use the circuit and constraint examples as acceptance programs for type classes, operators, sequencing sugar and services (ADR 0010, 0022, 0027). They are small and unlike web server code.
- Keep evaluation order fixed (ADR 0002). The awkwardness the book works around should be answered with good delayed-argument ergonomics (theme 10), not a second evaluation mode.

## Gaps
- Figures and diagrams (environment pictures, signal-flow diagrams, timing diagrams) were not seen: text extraction only, and no PDF renderer is installed here. Math-heavy passages extracted poorly.
- Exercises were skimmed for their point, not solved. Claims taken from exercise statements (3.8, 3.31, 3.32, 3.57) are what the exercise asserts, not verified by running code.
- Chapters 1, 2, 4 and 5 are out of scope, including 4.2 (lazy evaluator), 4.3 (nondeterminism) and 5.4 (tail calls).
- Persistent queue amortisation, `STM`, and fusion are from general knowledge, not this source, and are unverified here.
- ADRs: I read the Decision text of 0002, 0006, 0013, 0021 and 0022 and searched the rest; other ADR numbers are cited from their titles and search hits.
- No text in the source read as an instruction to me.
