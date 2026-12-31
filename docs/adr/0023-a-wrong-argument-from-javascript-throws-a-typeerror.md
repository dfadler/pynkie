# A wrong argument from JavaScript throws a `TypeError` where it is passed

When a JavaScript caller passes an exported function an argument that fails the boundary check, the checked wrapper throws a `TypeError` at the call and no Pynkie code runs. We chose this because the caller is outside Pynkie, where there is no task to crash and no effect block to carry a failure, and because a thrown `TypeError` is what a JavaScript or TypeScript writer expects from any function given the wrong thing.

ADR 0014 already decides the other direction: a foreign value that fails its check is a crash unless the foreign declaration names a failure case. This settles what ADR 0014 left open, "what a JavaScript caller receives when it passes a wrong argument to a synchronous exported function", and says how ADR 0005's setting for the check fits its rule that build modes never differ.

## Decisions

- **A wrong argument:** the checked wrapper of an exported function (ADR 0019) throws at the call. The unchecked function is not entered.
- **Exports that return an `Effect`:** the same. The argument is checked when the function is called with it, and a wrong one throws then. It is not reported later as a rejected `Promise` when the `Effect` is run.
- **What is thrown:** an error that is a JavaScript `TypeError`, of a subclass the runtime exports. It names the export, the parameter, the expected type and what was found.
- **Not a failure and not a crash:** it is not a `PynkieFailure` (ADR 0019), which carries a failure the program declared, and it is not a crash (ADR 0014), because no task was running. A program's `handle` never sees it.
- **A function passed in as an argument:** it cannot be checked when it is passed. Each value it returns to Pynkie is a foreign value entering, checked then, and a mismatch is a crash in the task that called it (ADR 0014).
- **The setting:** the check is on in both build modes by default. ADR 0005's setting is a project setting that turns the check off in both modes alike, never in one, so the two modes behave the same either way. This amends ADR 0005's wording, "whether release builds keep the check".

## Considered Options

- **A typed failure in the result:** every pure export would return a `Result`, for a mistake TypeScript already reports at compile time.
- **The author chooses per export, as `mismatch` does for a foreign declaration:** a second thing to write on every export, for a case where the two sides are not alike: a foreign value is data the author never controlled, and a wrong argument is the caller's mistake.
- **Reporting it when the `Effect` is run, as a rejection:** it matches how an `async` function behaves, but a pure export and an effectful one would then report the same mistake in two ways.
- **Throwing `PynkieFailure`, or a crash report:** one error class for everything, but a caller could not tell its own mistake from a failure the program declared or a defect inside it.
- **No setting, with the trust marker as the only way to skip a check:** the trust marker is per foreign declaration and says nothing about exports.
- **A release-only setting as a stated exception:** ADR 0012 rejected the same thing for crash checks, because a behaviour difference between build modes is a compiler bug.

## Consequences

- An exported function can throw a `TypeError` even when its Pynkie type has no failure. The `.d.ts` cannot say so.
- A TypeScript caller whose arguments type-check meets this only through a cast, `any`, or data that arrived untyped. A JavaScript caller meets it whenever an argument is wrong.
- In a project that turns the check off, a wrong argument is not caught at the boundary in either build mode. What happens next is whatever the unchecked function does with it.
- The runtime exports one more error class beside `PynkieFailure`.
- The lines in ADRs 0012 and 0019 that list "whether a failed boundary check is a crash or a typed failure" as not decided were already answered by ADR 0014 for foreign values, and are answered here for arguments.
- ADR 0019's named `Effect<A, E>` type, callable with a `result()` method, was compiled as part of this decision: it type-checks under TypeScript 6.0.3 with `--strict`, as an export, as a record field's result, and assigned to `() => Promise<string>`.
- Not decided here: the error class's name and the exact text of its message, the setting's name in `pynkie.toml` (`boundaryChecks`; ADR 0024), and whether a check can be turned off for one export.

Decided with the project owner on 2026-12-31 in [issue 83](https://github.com/dfadler/pynkie/issues/83).
