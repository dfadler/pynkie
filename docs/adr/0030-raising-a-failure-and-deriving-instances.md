# Raising a failure is `Effect.fail`, and an instance is derived with `derive ... for`

A program raises a failure by calling an ordinary library function, `Effect.fail(NotFound(path))`, and asks the compiler for instances with one statement, `derive Eq, Ord, Debug for Colour`. We chose a function over a keyword because a failure is a value (ADR 0019) and an effect that fails is a value too (ADR 0002), so nothing about raising needs syntax; and a standalone statement for deriving because an instance may live apart from its type (ADR 0011).

This settles what ADRs 0017 and 0027 left open.

## Decisions

**Raising a failure**

- `Effect.fail : failure -> Effect<a, [failure], s>` is a function in the `Effect` module. A failure case is built like any other value: `Effect.fail(Exit(2, "usage: linecount <file>"))`.
- In pure code a failure is a `Result`: `Err(NotFound(path))`. As a step of an `Effect` block it joins the block (ADR 0022).
- `throw` is reserved in both syntaxes and is an error that names the fix.
- A crash is a different thing (ADR 0006) and is raised by `crash(message)`, the library's name for `Core.crash` (ADR 0029).

**Deriving**

- `derive Eq, Ord, Debug for Colour` is a statement at the top level of a module. It declares the named instances, written by the compiler from the type's description (ADR 0003).
- It follows the rule for where an instance may live (ADR 0011): the module is in the package of the type or of the class.
- A class is derivable when its package supplies a derivation; `Eq`, `Ord`, `Debug` and `Mappable` are (ADRs 0003, 0029), and so is the test library's `Arbitrary` (ADR 0033). `ToString` is not: text for people is written by hand.
- For a type with parameters the compiler adds the constraints the instance needs: `derive Eq for Option` gives `instance Eq<Option<a>> where Eq<a>`.

## Considered Options

- **A keyword, `fail NotFound(path)` or `raise`:** shorter, but a second way to make an effect, and a form the standard library would have that programs could not write.
- **`throw`:** the TypeScript writer's guess. It suggests a statement that leaves the function, and Pynkie has neither statements nor exceptions; an effect that fails is a value that can be stored and passed on.
- **A clause on the type, `type Colour { ... } deriving (Eq, Ord)`:** keeps the instances beside the type, but cannot derive for a type declared elsewhere, which ADR 0011 allows.
- **`instance Eq<Colour> derived`, one statement per instance:** reuses `instance`, at three lines where one says it.
- **An annotation, `@derive(Eq)`:** a feature Pynkie does not have.

## Consequences

- `fail` is not a keyword, so `Effect.fail` in the last line of a `handle` arm is how a program turns one failure into another.
- `derive`, `for` and `throw` join the reserved words of both syntaxes.
- A type's derived instances are not visible at its declaration; the instances-in-scope query of ADR 0007 is how a reader finds them.
- How a library supplies a derivation for its own class is not decided here; the first slice needs only the five named above, which the compiler derives itself.
- Not decided here: deriving through a wrapper type, unnamed instances, and the syntax by which a class's package states its derivation.

Decided on 2026-12-31. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [100](https://github.com/dfadler/pynkie/issues/100).
