# An `Effect` or `Result` that is never used is an error

A value that holds an `Effect` or a `Result` and is then dropped stops the build. We chose an error over a warning because an `Effect` that is never used does nothing at all, and a `Result` that is never read drops a failure, so the program is not the one its author wrote.

## Decisions

- **What is refused:** a local binding that is never used, and a step whose value is never used, when the value's type is an `Effect` or a `Result`, or holds one in a `List`, `Option`, tuple or record. `sent = Console.log("done")` and a list of effects that is never run are both refused.
- **The fix** in an `Effect` block turns `=` into `<-`, or runs a list with `Effect.all` (ADR 0042). Both change what the program does, so neither is graded safe.
- **A deliberate drop** binds `_`: `let _ = result` in Paren, `_ = result` in Curry.
- **Other unused bindings** are a warning.

## Considered Options

- **A warning:** the program builds and silently does less than it says.
- **Refusing every unused value:** a half-written function stops building for a value that costs nothing.
- **An opt-in mark on user types, as Rust's `#[must_use]`:** useful later; `Effect` and `Result` cover the two mistakes that lose work or failures.
- **Following a value into a function that ignores its parameter:** `Function.always` does so on purpose.

## Consequences

- A function that takes an `Effect` and never runs it is not caught.
- In generic code the rule applies only where the checker knows the type.
- Commenting out the line that uses a binding can now turn a build red.
- The error-message corpus gains a case for a missing `<-`.
- Not decided here: an opt-in mark for user types.

Decided on 2027-01-01. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [138](https://github.com/dfadler/pynkie/issues/138).
