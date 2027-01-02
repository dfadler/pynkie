# Talks on concurrency: what Pynkie can take

Source: YouTube auto-captions of seven talks (listed at the end). "Inference" marks my reasoning, not a speaker's. Names and numbers heard through captions may be wrong.

Short links: [Java] https://youtu.be/fbI3qveS_Is, [Baker] https://youtu.be/1Wy5sq3s2rg, [BEAM] https://youtu.be/xe32ku9s14k, [HRT24] https://youtu.be/aPqMQ7SXSiw, [HRT-Now] https://youtu.be/sWeOIS14Myg, [RCU] https://youtu.be/1Q-RH2tiyt0, [ZIO] https://youtu.be/USgfku1h7Hw

## Ideas

### Cancellation at the JavaScript boundary (the main gap)

1. **A foreign declaration needs a cancellation clause.** ADR 0006 stops a task "only between steps", and a foreign promise is one step. Inference: a `timeout` or race around a hung foreign call cannot finish. ADR 0028 has `sync`, `throws` and `mismatch`, and nothing that passes an `AbortSignal`. HRT says cancellation must be asynchronous: request it, then wait until the operation confirms ([HRT24]).
   - Add a clause that names where the signal goes (an options field or an argument). The runtime aborts, then waits for the promise to settle.
   - With no clause, default to waiting (safe, and what [HRT24] calls a legitimate implementation).
   - A second, explicit clause lets the runtime abandon a read-only call. It is visible in the declaration, so the compiler can list it like trust markers.
   - The `.d.ts` binding generator (ADR 0014) can see `signal?: AbortSignal` and write the clause itself. Opportunity: most bindings become cancellable with no human work.
   - Touches ADR 0006, 0028, 0014.
2. **A late success must not leak its value.** An operation can finish after cancellation was asked for. If it produced a handle (an opened file), dropping it leaks, so HRT added a fifth awaiter hook for this ([HRT-Now]). JS version: `open` resolves after the abort. The clause set needs `release close` (or an `acquire(open, close)` primitive) so the runtime closes a value nobody will receive. A bracket written as two separate steps is not enough. ADR 0006, 0028.
3. **Effects exported to JavaScript need a way to be cancelled.** ADR 0019 makes an `Effect` a function returning a `Promise`. Give `run` and `run.result` an optional `{ signal }`. Abort starts the same cancellation, and the promise settles only after cleanup. HRT's first adoption requirement was interop with callback code in both directions ([HRT24]). ADR 0019.

### Task scopes

4. **A child's failure should interrupt the parent at once, not at join.** HRT's example: a heartbeat task fails beside an infinite accept loop, and the error is never seen ([HRT24]). ADR 0006 says a child cannot outlive its parent, which does not give this. Decide it explicitly. ADR 0006.
5. **Two scope kinds, told apart by types.** An HRT audience member wanted one failing connection to leave the others running; HRT's scope cancels all and leaves recovery to a hand-written try/catch ([HRT24]). Pynkie can do better:
   - fail-fast scope: child failure cases merge into the scope's failure type;
   - supervising scope: `spawn` accepts only an effect closed to no failure cases, so every handler must handle its own. Crashes are observed per task (ADR 0014).
   - The compiler then refuses the silently dropped error. ADR 0006, 0010, 0014.
6. **A scope handle as a value.** HRT calls passing it to free functions very rare, but common inside classes, where C++ forces an awkward `run` method that suspends forever ([HRT24]). ADR 0014 already builds services with an effect and a scope: let that builder start child tasks owned by the scope. Background refreshers and pools then need no detach. Decide what spawning into a closed scope does (a crash is the obvious answer). ADR 0014.
7. **No detach, including at bridges.** HRT needed an `UnsafeNursery` for callback bridges and admits it brings back the original two problems: nowhere for errors to go, and no async teardown ([HRT-Now]). Pynkie's answer can be a root scope owned by the platform or the JS caller, with a required error handler and an async `close`. The capability stays, without an unowned task. ADR 0014, 0019.
8. **Graceful shutdown for free.** Cancel `main`'s tree on the first SIGINT or SIGTERM, run cleanup, and let a second signal kill. HRT gets this by racing the server against a signal waiter, "zero lines" for the hard kill ([HRT-Now]). Make it the command-line platform's default. ADR 0014.
9. **`Exit` in a child task (open in ADR 0014):** treat it as any failure that no child scope handles. It rises through the tree, siblings are cancelled and cleanup runs (inference, consistent with [HRT24]).

### Combinators

10. **Require a limit on collection parallelism.** Mapping futures over a big list can take down a server ([ZIO]); Baker adds a windowed `when_all` for a million file paths ([Baker]). Spell it `Effect.forEach(limit, f)` with an explicit `unbounded` value. Also offer a semaphore: HRT spawns a million tasks behind 50 permits ([HRT-Now]). Undecided; ADR 0029 area.
11. **Name the policy, not the shape.** `all` (fail fast), `allResults` (each `Result`, so you know which failed, [Baker]), `race` (first to settle), `firstSuccess` (fails only if all fail). Java's `anyOf` fails on an early error although another source would succeed, and most of the audience guessed wrong ([Java]). Types can show it: `race` unions failures.
12. **Keep both errors.** HRT deliberately drops the second exception when a cancelled loser also fails ([HRT24] Q&A at [HRT-Now]). ADR 0006 already keeps a cleanup crash beside the original; apply the same rule to every loser and sibling. The trace has a list of suppressed reports. ADR 0006, 0014.
13. **Timeout is a combinator, never a parameter.** Passing timeouts down through layers breaks abstractions ([HRT24]). ZIO's timeout returns only after the old effect has terminated ([ZIO]). Document that it can take longer than the duration, and have the runtime report a cancellation that has not finished after a while, with the foreign call that holds it.
14. **Clock as a service** already makes these testable (ADR 0014). Ship a fake clock that advances when all tasks wait (inference). ADR 0038.

### Runtime

15. **Completing a signal or queue must never run the waiter inline.** HRT's bug: `trigger()` resumed a waiter synchronously inside an ordinary function, which nulled a pointer still in use. Their fix is a run queue ([HRT-Now]). Pure Pynkie code cannot see this, but foreign callbacks and test ordering can. State it as a runtime rule.
16. **Yield to the macrotask queue (inference, not in a talk).** An HRT questioner raised latency under cooperative scheduling ([HRT-Now]). In JS, a runtime that yields only through microtasks can starve timers and I/O, so a timeout around a CPU loop never fires. Specify a step budget that yields to timers, and test it. ADR 0006, 0013.
17. **Synchronous steps stay synchronous.** ZIO claims batching steps beats one pool submit per operation, about 100x on a synthetic benchmark (flag) ([ZIO]). HRT: one spawn costs about five allocations (flag) ([HRT-Now]). No promise per `<-`.
18. **State primitive** (undecided, ADR 0038 says no ADR names it): a `Ref` with `update` taking a pure function and returning a result. McKenney spends a talk making "move between two trees" atomic ([RCU]). With immutable values on one thread, one `Ref` holding both is atomic by construction. A fake can use the same primitive.
19. **Task tree dump.** Java thread dumps show the task hierarchy ([Java]); ZIO traces cross fiber boundaries ([ZIO]). Offer `pynkie` output listing live tasks, their raise or spawn sites (ADR 0019 site tables) and what each waits on, in machine-readable form. ADR 0007, 0015.

## Pain points reported, and where Pynkie stands

| Pain | Talk | Pynkie |
|---|---|---|
| Detached task outlives the data it borrows | [HRT24], [Baker] | Avoided: GC, and children are scoped (ADR 0006) |
| Detached task errors dropped or kill the process | [HRT24] | Mostly avoided; supervision policy open (idea 5) |
| Two started futures, first fails, second left running | [Baker] | Avoided: effects are lazy values (ADR 0002). Same bug in JS with two `const p = f()` |
| Future already running, so `retry` does nothing | [ZIO] | Avoided (ADR 0002) |
| Extracting a variable changes behaviour | [ZIO] | Avoided (ADR 0002) |
| No way to stop a timed-out future | [ZIO] | Not yet for foreign and exported calls (ideas 1, 3) |
| Cleanup skipped on cancel; `try/finally` is not enough | [HRT24], [ZIO] | "Cleanup always runs" (ADR 0006); mechanism unspecified |
| Cleanup that must itself await | [HRT24], [Baker] | Avoided if cleanup is an `Effect`; say it cannot be cancelled midway |
| `if cancelled return` scattered through code | [HRT24] | Avoided: runtime stops between steps |
| Where code runs depends on lexical scope and imports | [ZIO] | Avoided today; matters once workers exist |
| Stack traces show the scheduler, not your code | [ZIO] | Addressed by ADR 0014 traces; check across task joins |
| Unbounded parallelism by default | [ZIO] | Open (idea 10) |
| Error type fixed to Throwable; handled errors stay in the type | [ZIO] | Avoided (ADR 0006) |
| Pinned virtual threads inside `synchronized` | [Java] | Not applicable; JS analogue is a long synchronous foreign call |
| Orphaned subprocess keeps mounts busy; kill is not instant | [HRT24] | Process service must wait for exit before cancel completes |
| Async cancel bolted on late is very costly | [HRT-Now] (Asio, Rust) | Decide ideas 1 to 3 before the foreign syntax ships |
| Few best practices, so people avoid coroutines | [HRT-Now] | One scope model and a short guide, checked by the compiler |

## Opportunities

- **Cancellation generated from TypeScript types.** No speaker has bindings that wire it automatically. Pynkie's generator can.
- **Supervision checked by types** (idea 5). The talks enforce it by convention, macros or runtime.
- **Leak-proof late results** (idea 2) declared in the binding, not hand-written per wrapper.
- **"Why is this still running?"** as a command: holder of a slow cancellation, suppressed errors, live tree. ZIO's speaker says monitoring and parallelism tuning tools did not exist (2019) ([ZIO]).
- **CPU work off the event loop.** The BEAM talk marks native functions for "dirty" CPU or I/O schedulers ([BEAM]). A similar clause could send a foreign or pure function to a worker, keeping the same `Effect` type and task scope.
- **Typed channels between workers** that move ownership: Rust refuses use after send ([BEAM]). Immutable Pynkie values can be copied with no such rule; transferable buffers are the case to design.
- **Adoption story:** HRT reports 40 to 50% less source after leaving callbacks (their own estimate) ([HRT24]).

## Disagreements

- **Eager or lazy children.** Java's `fork` starts a thread at once inside the scope ([Java]); Baker and HRT insist nothing runs until awaited ([Baker], [HRT24]). Pynkie: lazy values, eager on `spawn`.
- **What "first of" means on error.** Java's `CompletableFuture.anyOf` takes the first completion, even a failure; `ShutdownOnSuccess` waits for a success ([Java]).
- **Detach.** Baker says avoid it ([Baker]); HRT ships an unsafe escape for bridges ([HRT-Now]); the C++ `async_scope` proposal allows a public constructor, which HRT dislikes ([HRT24]).
- **One failure cancels all?** HRT: yes. A questioner running servers: no ([HRT24]).
- **Threads.** HRT prefers single-threaded cooperation and reports no latency trouble ([HRT-Now]); [ZIO] and [RCU] are built around many cores.
- **Finalizer guarantees.** The ZIO author says Monix and Cats Effect can miss finalizers that ZIO runs ([ZIO]). A 2019 claim by a competing author; do not repeat as current.

## Talks read

- [Java]: Balkrishna Rawool, structured concurrency and `StructuredTaskScope` on Java 21 preview (the API has since changed, from memory).
- [Baker]: Lewis Baker, lazy tasks, `when_all`, `take_until`, cancellation, async cleanup as future work.
- [BEAM]: Sonny Scroggin, Rust NIFs and ports for the BEAM. Mostly off-topic.
- [HRT24]: Dmitry Prokoptsev, HRT's nursery framework (CppCon). The richest source.
- [RCU]: Paul McKenney, RCU and atomic moves between trees. Mostly off-topic (shared-memory kernel techniques).
- [HRT-Now]: the same Prokoptsev talk at C++Now, with more Q&A (run queue, semaphore, second exception).
- [ZIO]: John De Goes, Scala `Future` compared with ZIO.
