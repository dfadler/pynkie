# Child tasks run inside their parent, and effects are combined by library functions

Independent effects run together through functions named as `Promise`'s are, `Effect.all` and `Effect.race`; one task is started with `Effect.start`; and `Effect.outcome` runs an effect in a child task and returns how it ended, crash included. A child task's failure or crash stops its parent. We chose this so that no failure is lost by not being looked at, and so that the names are the ones a TypeScript writer already knows.

ADR 0006 scopes a child task to its parent and ADR 0014 says a parent observes a crash at the task boundary as `Crashed(report)`. Neither names a way to start a task or to observe one. This does.

## Decisions

**Combining effects** (all in the `Effect` module)

- `Effect.all(effects)` runs a list of effects together and yields their values in list order. The first failure or crash stops the others.
- `Effect.allSettled(effects)` runs all of them to the end and yields a `List<Result<a, f>>`.
- `Effect.allLimited(limit, effects)` is `all` with at most `limit` running at once.
- `Effect.both(first, second)` takes two effects of different types and yields a tuple. `Effect.all` given effects of two types is an error that names it.
- `Effect.race(effects)` takes the first to end, by value or by failure, and stops the rest.
- `Effect.timeout(milliseconds, effect)` adds the failure case `TimedOut(milliseconds: Int)` and needs the `Clock` service, which gains `sleep`, so a test controls time.

**Starting and observing a task**

- `Effect.start(effect)` starts a child task and yields a `Task<a, f>`. The child's failure cases are part of the starting effect's type, so they are handled where it was started.
- `Task.join(task)` waits for the value. `Task.stop(task)` stops the task and runs its cleanup. (ADR 0047 has `stop` yield an `Option`, and makes joining a stopped task a crash.)
- **A child that fails or crashes stops its parent** at the parent's next step, whether or not the parent joins it. An `Exit` raised in a child therefore reaches `main` and ends the program, which ADR 0014 left open.
- **A child still running when its parent ends is stopped** (ADR 0006: it cannot outlive it).
- `Effect.outcome(effect)` runs the effect in a child task and never fails or crashes. It yields `Done(value)`, `Failed(failure)` or `Crashed(report)`, the cases of `Outcome<a, f>`. It is how a supervisor or `Test.crashes` observes a crash. To start a task and look later, start `Effect.outcome(effect)`.

**Stopping**

- Waiting on a foreign call counts as being between steps, so a stopped task does not wait for it. The result is discarded.
- A foreign field may carry a `signal` clause (ADR 0028): the function then receives an `AbortSignal` as its last argument, aborted when the task is stopped.
- `Effect.uninterruptible(effect)` runs an effect that a stop waits for.
- A pure computation is not interrupted. `Effect.yieldNow` is a step that lets other tasks run and lets a stop take effect.

## Considered Options

- **A block form for independent steps, as F#'s `and!`:** a second kind of step in both syntaxes for what `both` and `all` already say. It can be added later.
- **`fork`, `parallel`:** the words of other effect libraries; `start` says what happens, and `all` and `race` are `Promise`'s.
- **A child's failure reported only when joined:** a task nobody joins would fail in silence.
- **Waiting for children when the parent ends:** one child that never ends keeps the program alive.
- **Observing a crash from any effect, without a task boundary:** evaluation order becomes observable (ADR 0014).
- **Every foreign function receives an `AbortSignal`:** a Node function with optional trailing arguments would take it as one of them.

## Consequences

- Parent code cannot keep running past a failed child unless it wrapped the child in `Effect.outcome`.
- `Effect.start` puts the child's failure cases in the parent's type even if the task is stopped before it can fail.
- A foreign promise without `signal` runs to its end after its task is stopped.
- A long pure loop with no `yieldNow` blocks every other task on its thread.
- The `Clock` service of ADR 0031 (PR 104) gains `sleep`.
- The runtime needs core names for these primitives, beside those ADR 0029 added; the spec picks them.
- What other libraries and `Promise` do is from memory. Nothing was built or run.
- Not decided here: the contents of a crash report, values passed between running tasks (channels, shared state), and task-local values.

Decided on 2027-01-01. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [142](https://github.com/dfadler/pynkie/issues/142).
