# A resource is released by the scope that acquired it

`Effect.acquireRelease` gets a resource and registers its release in one step that a stop cannot split, cleanup runs to the end once begun, and `Task.stop` says whether the task had already finished. We chose this so that stopping a task never leaks what it holds.

ADR 0006 says cleanup always runs and ADR 0014 that it is registered in the scope that built a thing. Neither names how. ADR 0042 left joining a stopped task open.

## Decisions

- **Acquire and release:** `open(path) |> Effect.acquireRelease(close)`. Acquiring runs uninterruptibly and the release is registered when it succeeds, with no point between where a stop can land. A release is an effect with no failure cases (ADR 0006).
- **Cleanup alone:** `Effect.defer(cleanup)` registers an effect with the current scope.
- **Scopes:** a task is a scope, and `Effect.scoped(effect)` makes a smaller one. A scope's cleanups run when it ends, however it ends, last registered first.
- **Cleanup is not interrupted** by a stop from outside it. It may still start tasks and stop them, so `Effect.timeout` inside a release bounds it. There is no default time limit.
- **`Task.stop(task)`** stops the task, waits for its cleanup, and yields an `Option<a>`: `Some` if the task had already finished with that value, `None` if it was stopped. This amends ADR 0042.
- **`Task.join` of a stopped task crashes,** with a report that says the task was stopped.

## Considered Options

- **Acquire and register as two steps under `Effect.uninterruptible`:** correct only when the author remembers.
- **A `Stopped` failure case on every `join`:** every caller would handle a case that only the code calling `stop` can cause.
- **A `Stopped` case in `Outcome`:** a child that fails or crashes already stops its parent, so there is little else to observe.
- **A default cleanup deadline:** behaviour would depend on the machine's speed, and an abandoned cleanup leaks what it was releasing.
- **A `using` statement:** new syntax for what two functions say.

## Consequences

- A cleanup that never ends holds up its scope, and everything waiting on it.
- Joining a task that some other holder may stop can crash depending on timing. The holder that stops is the one told safely.
- `Effect.acquireRelease`, `defer` and `scoped` need runtime primitives with core names (ADR 0029).
- Nothing was built or run.
- Not decided here: what a platform does on a second interrupt signal, and a resource shared between scopes.

Decided on 2027-01-02. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [174](https://github.com/dfadler/pynkie/issues/174).
