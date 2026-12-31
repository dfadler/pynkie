# An integration test is declared, fakes ship with their services, and a test can run the built program

A test that reaches outside its process is written `test.integration`, and a plain `test` that calls foreign code with an effect fails. Each first-party service ships a fake beside it, a platform ships a function that runs a `main` against those fakes, a recording can stand in for a real service, and a test can run the built program or a JavaScript file that imports the built package. We chose a declared kind because it makes every plain test hermetic by rule, not by habit, and it lets a run leave the slow tests out before starting them.

ADR 0014 left a test platform of fakes and tests that replay a recording as "not chosen, not ruled out". This chooses both.

## Decisions

### The integration kind

- **`test.integration "name" = ...`** is the one kind of test that may call a foreign function that has an effect. It joins `test.skip`, `test.todo` and `test.only` (ADR 0036).
- **A plain `test` that reaches such a function fails,** with a stable code (ADR 0007) that names the binding. The check is made where the call crosses the boundary, so it holds however the implementation reached the test. Foreign functions marked `trust pure` are not affected.
- **`pynkie test` runs both kinds.** `--no-integration` leaves integration tests out and reports them as skipped.
- **Real implementations** are provided the usual way, by importing them from the platform's package: `body provide { FileSystem: nodeFs }`.
- **`Test.tempDirectory`** is an effect that yields a new directory and removes it when the test ends.

### Fakes

- **The package that declares a service ships its fake,** made by a function named `fake` in the service's module: `FileSystem.fake(files)`, `Console.fake`, `Clock.fake(start)`, `Env.fake(pairs)` for the command-line services (ADR 0031).
- **A fake is made by an effect** that yields the implementation and the functions that inspect it, such as the lines a fake `Console` received.
- **Every first-party fake passes its service's contract** (ADR 0037), the same function the real implementation passes in an integration test.
- **A platform ships `simulate`.** `Cli.simulate(main, world)` runs a `main` of the command-line platform against the fakes and yields the exit code, both output streams and the files as they ended. It is an end-to-end test of a program that stays in the process and is a plain `test`.

```text
test "counts the lines of a file" = do {
  result <- Cli.simulate(Main.main, {
    arguments: ["notes.txt"],
    files: [("notes.txt", "a\nb\n")],
    environment: [],
    time: 0
  })
  result.output |> Test.equal("2\n")
}
```

### Recordings

- **`Test.replay(name, effect)`** in an integration test serves the effect's service calls from a recording when one exists, so the test then touches nothing outside.
- **A recording is the development build's record of performed effects** (ADR 0007): each service call, its arguments and its result, as JSON with a format version. It is stored beside the test file, in `Lines.test.recordings/<name>.json`, and committed.
- **Writing one:** `pynkie test --update` (ADR 0040) runs the effect for real and writes the recording. A missing recording without `--update` fails the test and says so. Behaviour does not depend on the environment (ADR 0036).
- **A call the recording does not hold,** or holds with other arguments, fails the test at the first difference.

### The built program

- **`Test.runProgram(entry, input)`** builds the named entry module (ADR 0024) and runs it as a separate process on the chosen runtime, in both build modes. `input` holds the arguments, standard input, environment and working directory. It yields the exit code and both output streams. It is backed by the runner and allowed only in an integration test.
- **Consumer tests:** a file named `<name>.consume.ts` or `<name>.consume.js` beside a module is a JavaScript consumer. `pynkie test` builds the package, type-checks a `.ts` consumer with the TypeScript compiler as a tool dependency (ADR 0005), and runs each file on the chosen runtime. A consumer imports the package by its name, through `exports` (ADR 0016), and passes when it exits 0. It sees what a JavaScript caller sees, including the `TypeError` of ADR 0023.
- **Other JavaScript test runners** are not driven by `pynkie test`. A project that wants Vitest over `dist/` runs `pynkie build` first.

## Considered Options

- **Deciding the kind from what the test did:** nothing to write, but a run cannot leave such tests out before running them, and a plain test could begin to write to disk without anyone choosing that.
- **A file suffix or a directory for integration tests:** selectable by path, but one file could not hold a contract's plain and integration tests together, and nothing would stop a plain file reaching outside.
- **A separate package of fakes:** a fake kept away from its service drifts from it. Beside the service, it changes in the same commit and passes the same contract.
- **Recording by default when a recording is missing,** as Vitest writes a missing snapshot: a first run on another machine would silently record whatever that machine returned.
- **Running the project's JavaScript test runner from `pynkie test`:** Pynkie would own another tool's configuration.

## Consequences

- A fake that remembers what it was given needs state inside an effect. Which primitive gives it is not in any ADR read for this decision.
- A recording needs every recorded argument and result to be written as JSON and read back. The class that does that is not decided, and neither is how a secret in a recorded call is kept out of the file.
- `Test.runProgram` names the entry module as text, so a wrong name is found when the test runs.
- Consumer tests rest on three things taken from memory and not checked: that a package can import itself by name through `exports`, that Node at the version ADR 0016 requires runs a `.ts` file directly, and that Bun and Deno run the same file.
- The runner now provides more than `Test.Draw` and `Test.Shared` (ADRs 0033, 0036): a temporary directory, a process, and the recording store.
- Third-party services and platforms are not required to ship a fake or `simulate`. The convention is the same for them.
- Nothing here was parsed or built.
- Not decided here: the fields of `world` beyond the example, standard input for `simulate`, and replaying a recording in a plain test.

Decided on 2026-12-31. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [109](https://github.com/dfadler/pynkie/issues/109).
