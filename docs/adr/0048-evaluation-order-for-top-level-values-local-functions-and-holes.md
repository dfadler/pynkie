# The order things are evaluated: top-level values, local functions and holes

Top-level values are built in the order their dependencies need, whatever file or line they are on; adjacent local functions may call each other; and the arguments written beside a hole are evaluated once. We chose these so that the meaning of a program never depends on which module JavaScript happens to load first.

## Decisions

**Top-level values**

- Definitions may be written in any order and may use later ones.
- A value is built once, before `main`, after every value it needs. A value that needs itself other than from inside a function body is a compile error that shows the cycle.
- Where values in modules that import each other need one another, the compiler emits them in one file under `dist/_pynkie/`, in order, and each module path re-exports them, so no read comes before its value.

**Local functions**

- A run of adjacent local functions is one group: each may call itself and the others, and use values bound before the run.
- A local value sees only what is bound before it, and never itself. A lambda bound with `let f = ...` is a value; recursion in it is an error whose fix writes it as a function.
- Using a local name before it is bound is an error.

**Holes**

- In `f(a(), _)`, and in Curry's `f (a ())` with arguments left off, `f` and `a()` are evaluated once, left to right, when the expression is evaluated. Only what the hole stands for waits. This corrects ADR 0008's wording, "the function `x -> f(x, b)`", which would evaluate `b` on each call.
- A right operand of an operator declaring `skipsRight` (ADR 0029) is not evaluated early: in `_ && check()`, `check()` runs on a call only if needed.

## Considered Options

- **Leaving top-level order to JavaScript's module loading:** a `ReferenceError` that depends on which module was imported first.
- **Forbidding cycles between modules:** ADR 0011 allows them.
- **Building each top-level value on first use:** every read pays a check, and a crash moves to wherever the first read was.
- **Every local binding visible to every other, or none recursive:** the first lets a value be read before it exists; the second makes a local loop impossible.
- **Hole arguments evaluated on each call:** `f(a, _)` and Curry's `f a` are converted into each other and must agree.

## Consequences

- A top-level value that crashes does so as the program loads, before `main`.
- A JavaScript module's importer runs those builds at import.
- `dist/` gains shared files for value cycles, and the emitted layout there is not one file per module for them (ADR 0019).
- Nothing was built or run. That ES module cycles raise on early reads is from memory.

Decided on 2027-01-02. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issues: [176](https://github.com/dfadler/pynkie/issues/176), [177](https://github.com/dfadler/pynkie/issues/177), [178](https://github.com/dfadler/pynkie/issues/178).
