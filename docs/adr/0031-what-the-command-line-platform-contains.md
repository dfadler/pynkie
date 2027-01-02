# What the command-line platform contains

The command-line platform is the package `@pynkie/cli`. Its `main` is a function of a start record, it provides four services (`FileSystem`, `Console`, `Clock`, `Env`), and `main` may end only in `Exit(code, message)`. The services are declared in the standard library, not in the platform, so a library that reads a file depends on `FileSystem` and runs on any platform that provides it (ADR 0014).

ADR 0014 decided what a platform is and ADR 0028 how one is declared. This names the contents the first program uses. It replaces the placeholder name `@pynkie/cli-platform` in ADRs 0019 and 0024.

## Decisions

- **The start record:** `{ arguments: List<String>, environment: List<(String, String)>, workingDirectory: String }`. `arguments` holds only the program's own arguments: the runtime's path and the script's path are not in it.
- **`main`:** `Start -> Effect<Unit, only [Exit], only [FileSystem, Console, Clock, Env]>`, where `Start` is that record and `Cli.Program` names the whole type (ADR 0017).
- **`Exit(code: Int, message: String)`** is declared by the platform (ADR 0014).
- **Exit codes:** `main` ending normally exits 0. `Exit(code, message)` writes `message` and a line end to standard error when it is not empty, and exits with `code`. A crash writes its report to standard error and exits 1.
- **The services,** each a module of `@pynkie/std` that a program imports by name:
  - `FileSystem { readBytes: (path: String) -> Effect<Bytes, [NotFound, Denied]>, writeBytes: (path: String, bytes: Bytes) -> Effect<Unit, [NotFound, Denied]> }`, with failure cases `NotFound(path: String)` and `Denied(path: String)`. Any other error from the host is a crash.
  - `Console { log: (line: String) -> Effect<Unit>, error: (line: String) -> Effect<Unit> }`, writing to standard output and standard error.
  - `Clock { now: Effect<Int>, sleep: (milliseconds: Int) -> Effect<Unit> }`. `now` is milliseconds since the Unix epoch; ADR 0042 added `sleep`.
  - `Env { get: (name: String) -> Effect<Option<String>> }`.
- **Text reads are Pynkie code** in the `FileSystem` module, over `readBytes` and `String.fromUtf8` (ADR 0021): `FileSystem.readText(path)` adds the failure case `InvalidUtf8(offset: Int)`, and `FileSystem.readTextLossy(path)` does not. `writeText` encodes and calls `writeBytes`.
- **`Option.toResult(failure, option)` and `Effect.fromOption(failure, option)`** take the failure first, so a pipe fills the option (ADR 0008).

The line counter, with every form now decided:

```text
import Text.Lines
import FileSystem
import Console
import Cli

failure NoPath

fn run(start) = do {
  path <- List.first(start.arguments) |> Option.toResult(NoPath)
  text <- FileSystem.readText(path)
  Console.log(Int.toString(Lines.count(text)))
}

pub fn main(start) =
  run(start) handle {
    NoPath -> Effect.fail(Cli.Exit(2, "usage: linecount <file>"))
    FileSystem.NotFound(path) -> Effect.fail(Cli.Exit(1, "linecount: no such file: ${path}"))
    FileSystem.Denied(path) -> Effect.fail(Cli.Exit(1, "linecount: cannot read: ${path}"))
    FileSystem.InvalidUtf8(offset) -> Effect.fail(Cli.Exit(1, "linecount: not UTF-8 text at byte ${offset}"))
  }
```

## Considered Options

- **Arguments as the host gives them, with the runtime and script first:** what `process.argv` holds, and every program would drop two.
- **Arguments and environment as services only, with no start record:** ADR 0014 chose the record.
- **The environment as a map:** maps are left out of the first library (ADR 0021).
- **Service declarations in the platform package:** a library that reads a file would depend on the command-line platform.
- **A text read as a field of the service:** every implementation and every fake would decode, and the strict read needs Pynkie's own validator for the byte offset.
- **One catch-all failure case for file errors:** a case that means "anything" (ADR 0017 turned the same down for `throw`).
- **A crash exits with 70:** distinguishable from `Exit(1, ...)`, but Node exits 1 on an uncaught error and that is what its users expect.
- **`Console.print` and `Console.printError`:** plainer words, against the rule that JavaScript's name wins where one exists (ADR 0029).

## Consequences

- The program imports three modules beyond the default scope. ADR 0029's twelve stay as they are.
- `Console.log` writes a line, as JavaScript's does; there is no way here to write without a line end.
- A missing file and an unreadable one are typed; a full disk or a path that is a directory is a crash. Real programs will want more cases.
- A crash and `Exit(1, ...)` give the same exit code.
- The line counter has four `handle` arms where the slice inventory's sketch had two, because the strict text read and `Denied` are typed.
- Nothing here was parsed, and the foreign bindings behind the four services are not written.
- Not decided here: standard input, directories, a child process, signals, whether `Exit` raised in a child task ends the program (open in ADR 0014), and a browser platform.

Decided on 2026-12-31. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [101](https://github.com/dfadler/pynkie/issues/101).
