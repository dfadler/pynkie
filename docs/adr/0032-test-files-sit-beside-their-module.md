# A test file sits beside its module, and a test is a named effect

A module's tests live in a file beside it, `Text/Lines.test.p.pnk` next to `Text/Lines.p.pnk`, and each test is declared as `test "name" = ...` with a body that is an effect. We chose the neighbouring file because it is where a TypeScript writer looks (`lines.test.ts`), and a named effect because a test that needs a service is then written like any other code and provides its own (ADR 0014).

This settles what ADR 0024 left open, and gives `pynkie test` (ADR 0015) something to find.

## Decisions

- **Where:** a test file has the module's path with `.test` before the syntax extension: `src/Text/Lines.test.p.pnk` or `.test.c.pnk`. It need not be in the same syntax as its module.
- **What it is:** a module that only `pynkie test` compiles. It is never exposed, never an entry module and never in `dist/`. A file ending `.test.p.pnk` with no module of that name beside it is allowed, for tests that span modules.
- **What it sees:** what any other module of the package sees, which is `pub` definitions through imports. It does not see private definitions.
- **A test:** `test "counts two lines" = <effect>`, a top-level statement allowed only in a test file. The body is an `Effect<Unit, f, s>`; a pure check is an effect that needs nothing.
- **Passing and failing:** a test passes when its effect ends normally. It fails when the effect ends in any failure case or crashes, and the report shows the failure's value and trace (ADR 0014).
- **Services:** a test provides every service its body needs; one left unprovided is refused (ADR 0014). Instances a test file declares exist only in the test build (ADR 0024).
- **Both build modes:** `pynkie test` runs every test in development and release mode (ADR 0005).

```text
import Text.Lines
import Test

test "a final line end starts no line" =
  Test.equal(2, Lines.count("a\nb\n"))
```

## Considered Options

- **A `test/` directory that mirrors `src/`:** keeps tests out of the source tree, at the cost of two trees to keep in step and a second place to look.
- **Tests inside the module they test:** they could see private definitions, but every module would carry code that must be stripped from a build.
- **A test as an exported function whose name starts with `test`:** no new statement, but names cannot hold a sentence, and a convention on names is invisible to the compiler.
- **A test that returns a `Bool`:** a failing test could not say what it expected.
- **Test files that see private definitions:** convenient, and a second visibility rule that only tests have.

## Consequences

- `test` is reserved in both syntaxes.
- A helper that only tests need must be `pub`, or live in a test file.
- The source tree holds files that are not part of the package's modules. `exposed` and `entry` in `pynkie.toml` cannot name them (ADR 0024).
- `Test.equal` in the example is a placeholder. The assertion functions, and how a property test of ADR 0025 is declared, belong to the test library.
- Nothing here was parsed.
- ADR 0033 decides the `Test` module's functions and adds one service a test may leave unprovided, `Test.Draw`.
- Not decided here: selecting tests by name, a set-up shared between tests, and snapshot tests.

Decided on 2026-12-31. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [102](https://github.com/dfadler/pynkie/issues/102).
