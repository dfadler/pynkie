# Tests are selected by path and name, limited by counted steps, and run in parallel workers

`pynkie test` takes paths and `--name` to choose tests, bounds each test by a count of steps and not by a clock, runs test files across worker processes, and has `--watch` and `--coverage`. We chose a counted limit because ADR 0035 already holds every budget to a count, so that a test passes or fails the same on every machine (ADR 0005). We chose parallel workers that are reused between files because a Pynkie test can reach another test only through foreign code or a real service, so there is little to isolate.

This is the rest of issue 107. ADR 0035 recorded the seed, replay and the property budgets. It writes replay as `pynkie test --record=<record> <test name>`; the test is named there with the selectors below.

## Decisions

### Selecting tests

- **Paths:** `pynkie test <path>...` runs the tests under each path. A path may be a directory, a test file, or a module's file, which selects the test file beside it (ADR 0032). `<file>:<line>` selects the test declared on that line.
- **Names:** `--name=<text>` keeps the tests whose name contains the text. It may be given more than once, and a test matching any of them is kept. Paths and names together keep what matches both.
- **Nothing matched:** a selector that matches no test is a wrong command and exits 2 (ADR 0015). A project with no tests exits 0 and says so.
- **In source:** three forms of the `test` statement, in both syntaxes:
  - `test.skip "name" = ...` is compiled and not run, and is reported as skipped.
  - `test.todo "name"` has no body and is reported as to do.
  - `test.only "name" = ...` makes the runner skip the other tests in that file. A run in which any `test.only` took effect exits 1 and names each one, so a forgotten `only` cannot pass a branch's checks.
- **`--bail`** stops the run after the first failing test.
- **No retry.** A test that fails and then passes is reported as not reproducible (ADR 0033), not run again until it passes.

### Shared set-up

- **Set-up is a function.** A test provides its own services (ADR 0014), so set-up shared by several tests is a function that takes the test's effect and provides them. There are no `beforeEach` or `afterEach` hooks.
- **A resource made once:** `Test.shared(key, acquire, release)` is an effect that yields a resource. The runner runs `acquire` the first time a worker needs that key and `release` when the worker ends. It is backed by `Test.Shared`, the second service the runner provides, after `Test.Draw` (ADR 0033).
- **A shared resource outlives a case.** A property test that uses one no longer starts every case from the same state, and the author answers for that.

```text
fn withStore(body) = body provide { Store: memoryStore }

test "a saved note can be read back" = withStore(do {
  id <- Store.save("note")
  text <- Store.read(id)
  text |> Test.equal("note")
})
```

### Limits

- **The step budget:** each run of a test's body may take at most 10,000,000 counted calls, counted as the depth limit counts them (ADR 0013). A body that takes more fails with a stable code (ADR 0007). The count is the same on every machine, so the failure is too, and a property that fails this way shrinks like any other.
- **Where it is set:** `--steps=<n>` for a run, and `Test.steps(count, effect)` for one test. `Test.cases(count, effect)` is the per-property form ADR 0035 left to the `Test` module. Both join the module of ADR 0033.
- **The stall limit:** a worker that completes no counted call for 30 seconds is waiting on foreign code or a real service. The runner ends that worker, reports the test as stalled, starts a new worker for the tests that remain, and exits 1. `--timeout=<milliseconds>` changes it. It measures time without progress, not total time, so a slow machine doing work does not reach it.
- **A fatal error in a worker** (stack or memory exhaustion, ADR 0014) is reported against the test that was running, and the run goes on in a new worker.
- **Enumeration** (ADR 0033) takes the first half of a property's case budget. A tree of choices that runs out within that half is reported as checked exhaustively.

### Parallel runs

- **Workers** are processes of the chosen runtime (`--runtime`, ADR 0015). `--jobs=<n>` sets how many, and the default is the number of processor cores.
- **A file runs in one worker,** its tests in declared order. Files are shared out between workers, and a worker runs many files.
- **What one test can see of another:** nothing through Pynkie code. Module-level definitions are values, and each test provides its own services. Two tests can meet only in the state of a foreign module or in a real service both reach. `--isolate` gives every file a new worker for a project that has such state.
- **`--shuffle`** runs files and tests in an order drawn from the run's seed (ADR 0035), to find tests that depend on each other through those two routes.
- **Results do not depend on `--jobs`.** Each property's seed comes from the run's seed and the test's name (ADR 0035), not from the order tests ran in.
- **Output:** events are written as they happen. The text summary lists failures by path and line, so two runs can be compared.

### Watch

- **`--watch`** keeps the runner alive and runs again when a source file changes. It is a flag and never the default, so a command given by an agent or a script always ends (ADR 0007).
- **What runs again:** the tests whose test file, or any module it imports directly or through others, changed. The compiler's incremental queries (ADR 0009) already hold that graph.
- **Tests that failed in the last run go first.** A failing property's shrunk record is kept in memory and replayed before new cases, so a fix is checked against the counterexample that prompted it. Nothing is written to disk, which keeps ADR 0035's "no file of past failures".
- **Each rerun is a whole run** in structured output, with its own first and last events. The language server offers the same runs from the same queries (ADR 0007).

### Coverage

- **`--coverage`** makes the compiler count executions itself, in the development-mode build. It counts each expression and each branch: an `if` arm, a `match` arm, a guard and a `handle` arm.
- **Reports are in Pynkie source positions:** a text summary, a per-file event in structured output, and an `lcov` file at `coverage/lcov.info`, which existing JavaScript coverage tools read.
- **What is counted:** the package's modules. Test files and foreign code are not. All cases of a property count together.
- **`--coverage-min=<percent>`** exits 1 when the share of branches covered is below it.

### Compatibility surfaces

- **Surfaces:** the flags above, the test events' fields and the exit codes (ADR 0015), the diagnostic codes (ADR 0007), and the version at the start of a record's text form (ADR 0035).
- **Not surfaces:** the layout of derived generators, how the library's generators spend choices, the order of shrink passes and the order of enumeration. Any release may change them.
- **What follows:** a seed repeats a run only with the same compiler version and the same sources. The run's first event carries the compiler's version beside the seed, and a record carries the version that wrote it. Replaying a record from another version works and warns that its generators may have changed.

## Considered Options

- **A regular expression for `--name`,** as Vitest's `-t` takes: Pynkie has no regular expression dialect to borrow, and test names are sentences that substrings pick well.
- **Selecting by module name as well as by path:** two spellings for one thing (ADR 0015).
- **`beforeEach` and `afterEach` hooks:** set-up that runs without being called, sharing state the test's type does not show. A function does the same and is visible.
- **A time limit per test, 5 seconds as in Vitest:** the same test passes on one machine and fails on another, which ADR 0035 ruled out for budgets. The step budget catches the test that never ends, and the stall limit catches the wait that never returns.
- **A new process for every file by default, as Vitest does:** it guards module state, which Pynkie modules do not have, and costs a process start per file. It remains as `--isolate`.
- **Tests of one file running at the same time:** nothing prevents it for tests that provide fakes, but order within a file is then no longer the declared order in reports. Not ruled out.
- **Watch by default outside continuous integration, as Vitest does:** the command would behave differently by environment, and an agent's command would not end.
- **Coverage from the JavaScript engine through source maps:** differs between Node, Bun and Deno, and maps poorly onto code the compiler rewrote, such as a recursion turned into a loop (ADR 0013).
- **A `[test]` table in `pynkie.toml`:** ADR 0035 declined it for budgets. A project writes its flags in its own script, and the table can be added later without changing a test.

## Consequences

- `test.skip`, `test.todo` and `test.only` are new forms of a reserved statement. Nothing here was parsed.
- The step budget needs the development-mode runtime to keep a total of counted calls. Its cost is not measured. The release-mode run of a test is bounded only by the stall limit, so development mode runs first and a test over its budget there is not run in release mode.
- A test that waits on a real service for longer than the stall limit fails on a slow network. That is a machine-dependent result, confined to tests that reach outside the process.
- `Test.shared` takes a key as text, because a pure value has no identity to key on. Two uses of one key with different `acquire` effects is an error the runner reports.
- The numbers (10,000,000 steps, 30 seconds, half the cases) are first guesses with no measurement behind them.
- Reused workers mean a foreign module's state can leak between files until someone passes `--isolate` or `--shuffle` finds it.
- Coverage is measured in development mode only. Release mode may rewrite the code it would count.
- Not decided here: the schema of the test events (ADR 0015), an HTML coverage report, a flag that runs only one build mode, and how the language server shows a run.

Decided on 2026-12-31. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [107](https://github.com/dfadler/pynkie/issues/107).
