# Foreign code is tested at its boundary, and a trust claim is checked in tests

The JavaScript behind a foreign declaration is tested by calling it from a test and letting the boundary check compare every value it returns with the declared type. In `pynkie test` that check is on for every foreign value, including the ones a trust marker or a project setting exempts in a normal build. We chose this because the check that knows the declared type already exists (ADR 0005), so the missing part was only that nothing made tests exercise it or told an author which claims no test had reached.

## Decisions

- **A test provides a foreign implementation like any other value** of the service's type (ADR 0014): `body provide { FileSystem: nodeFs }`. A test that calls foreign code with an effect is an integration test (ADR 0038). A `trust pure` function is called from any test.
- **The boundary check is always on in `pynkie test`.** `boundaryChecks = false` (ADR 0024) does not apply to a test build, and a field marked `trust unchecked` (ADR 0028) is checked there too. A mismatch on a `trust unchecked` field fails the test with a stable code (ADR 0007) that names the binding and the marker.
- **Declared outcomes are tested as written.** A declaration that turns a mismatch into a failure case (`mismatch -> BadShape`) or an error into one (`throws`) yields that failure in a test, and the test asserts it with `Test.failsWith` (ADR 0033).
- **`trust pure` is checked for determinism:** `Test.checkPure(gen, f)` draws an argument, calls `f` twice and fails unless the two results are equal by `Eq`. The boundary check covers the result's type on both calls.
- **Agreement with a Pynkie definition** is an ordinary property: draw an argument, call both, and `Test.equal` the results. This is how a foreign replacement for a library function is checked (ADR 0021).
- **A contract is a function over an implementation.** `fn fileSystemContract(fs) = ...` holds the checks every implementation of a service must pass. One test calls it with the real implementation and one with each fake, so a fake that drifts from the real thing fails.
- **Nothing calls a foreign function with generated arguments on its own.** A foreign function with an effect acts on the real world, and random arguments to `writeBytes` write random files. The author chooses the generator.
- **Coverage counts the boundary.** With `--coverage` (ADR 0036), each foreign binding is counted as called or not, and each `throws` arm and `mismatch` clause as taken or not. Every `pynkie test` run lists the trust markers no test reached.
- **Declarations are compared with TypeScript's types.** `pynkie ts check` translates the `.d.ts` of the module a foreign declaration names, with the binding generator's translation (ADR 0005), and reports each place the hand-written type disagrees. `pynkie ts bind --check` reports generated bindings that no longer match their `.d.ts`. TypeScript stays a tool dependency.
- **`--runtime` may be given more than once** on `pynkie test`, and the run repeats on each runtime, since a foreign declaration is written per target.

```text
test.integration "the real file system passes the contract" =
  fileSystemContract(nodeFs)

test "hypot is the same twice" =
  Test.checkPure(Gen.tuple(Gen.float, Gen.float), pair -> Math.hypotOf(pair))
```

## Considered Options

- **Fuzzing every foreign binding from its declared type:** finds mismatches without a test being written, and performs real effects with arguments nobody chose.
- **Leaving `trust unchecked` unchecked in tests:** a test would then run exactly what ships. The marker exists because the check costs time in production; a test run is where that cost is affordable and where a false claim should surface.
- **Refusing to build while a trust marker has no test:** the strongest rule, but a marker's test may need a real service that is not present on every machine. The list in every run keeps it visible.
- **Checking `trust pure` in the compiler:** the body is JavaScript, which the compiler does not read.

## Consequences

- A test build checks more than a release build does. A `trust unchecked` field can pass in production and fail in a test, which is the point, and it means tests are slower at the boundary than the program is.
- `Test.checkPure` shows that a function gives equal results twice. It cannot show that the function does nothing else.
- A `.d.ts` can be wrong, so a disagreement from `pynkie ts check` says the two descriptions differ, not which one is right.
- How deep the boundary check goes for a function value returned by JavaScript is not stated in any ADR read for this decision.
- How a function of several parameters is given one drawn tuple is written here as a wrapper (`Math.hypotOf`); a shorter form depends on tuple patterns in a lambda, which no ADR shows.
- Nothing here was parsed or built.
- Not decided here: the codes of the new diagnostics, and what `pynkie ts check` does for a module with no `.d.ts`.

Decided on 2026-12-31. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [110](https://github.com/dfadler/pynkie/issues/110).
