# A step is what the source sequences

A task can be stopped before any continuation of an `Effect`'s `bind` runs, counted in the source and not in the emitted code. We chose the source so that an optimisation can never change where a program may be stopped.

ADR 0006 says a task is stopped only between steps, and ADR 0042 names two cases without defining one.

## Decisions

- **A step** is one of: a `<-` or a bare line in a `do` block of an `Effect`; a continuation given to `Effect.map` or `Effect.flatMap`; each turn of `loop`; and a call of a service operation.
- **A stop takes effect** before the next step starts. Waiting on a foreign call is already between steps (ADR 0042).
- **Rewrites keep steps.** Putting recursion onto `loop` (ADR 0013), inlining and any other change leaves a stop point where the source had one.
- **Pure code has no steps** and is not interrupted.
- **Fairness:** the runtime may switch tasks at any step, and does so after a bounded number of them, so a long effectful loop does not starve other tasks. The number is the runtime's and is not observable as a promise.

## Considered Options

- **Steps as the emitted binds:** a release build could remove a stop point that a development build has.
- **Only `yieldNow` and foreign waits:** a recursive effect could never be stopped.
- **Every function call:** stops inside pure code would break the guarantee that it runs to the end.
- **Switching tasks only at waits:** a loop that never waits would starve the rest.

## Consequences

- Emitted code checks for a stop at every step, and removing that check is not a legal optimisation. Its cost is not measured.
- Code may assume nothing runs between two lines of pure code, and may not assume that between two steps.
- Which task runs next is not specified, so a test that depends on an order is wrong.
- Nothing was built or run.
- Not decided here: what counts as a "counted call" for depth and test budgets ([issue 185](https://github.com/dfadler/pynkie/issues/185)).

Decided on 2027-01-02. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [184](https://github.com/dfadler/pynkie/issues/184).
