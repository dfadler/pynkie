# Case fields may be named at a use, and `?.` and `??` work on `Option`

A case's fields may be named where it is built or matched, calls take no named arguments, and `?.` and `??` are defined over `Option`. We chose by ADR 0017's rule: a TypeScript writer's guess is the spelling where it means the same thing, and `?.` and `??` do; where it cannot, as with named arguments under currying, it is an error that names the fix.

This amends ADR 0017, under which construction and patterns were positional only.

## Decisions

**Named case fields**

- A use may name the fields: `File(path: p, size: 3)` in Paren, `File (path: p) (size: 3)` in Curry, matching how each declares them. Failure cases are the same.
- One use is all positional or all named. Named fields may be in any order, and are evaluated in source order.
- Construction names every field. A pattern may leave fields out.
- There is no shorthand: `File(path)` is positional. A positional binding whose name is another field's name is a warning.

**Calls**

- A call never names its arguments, and a parameter has no default. The way to do both is a record of options: `connect(defaults with { port: 80 })`, as `with` is already written (ADR 0008). `f(name: x)` and a default in a signature are errors that name this.

**`??`**

- `option ?? fallback` is the value inside `Some`, or the fallback, which runs only when needed. It is an ordinary library operator declaring `skipsRight` (ADR 0029).
- It groups as in JavaScript, and mixing it with `||` or `&&` needs brackets.
- On a `Result` it is an error that names `Result.withDefault`, so a failure is not dropped by habit.

**`?.`**

- `user?.name`, where `user` is an `Option` of a record, is an `Option`: `None` stays `None`. A field that is itself an `Option` is not wrapped twice, as in TypeScript.
- Where the checker cannot tell whether the field is an `Option`, it asks for an annotation.
- `f?.()` and `x?.[i]` are errors that name the fix.

## Considered Options

- **Named arguments with defaults:** `f(a)` could then mean a call that takes the default or a function still waiting for an argument (ADR 0008's declared parameter count).
- **Named fields required, or a brace form `File { path }`:** the first rewrites every existing use; the second is, in Curry, a case applied to a record.
- **`?.` and `??` as errors naming `match` or `Option.map`:** they would mean what a TypeScript writer expects, so there is nothing to warn about.
- **`?.` that always wraps:** `Option<Option<a>>` where TypeScript gives one level.

## Consequences

- Adding a field breaks positional patterns and not named ones; reordering fields silently shifts positional uses of the same type, and the warning catches only the ones whose names give it away.
- `?.` is the one place a result's type depends on whether a field's type is an `Option`, so inference there can ask for an annotation.
- `??` needs `?` in an operator's spelling. A single `?` and `?.` stay unavailable, and `?name` stays the placeholder (ADR 0017). This amends ADR 0027's list.
- A library function with several optional settings takes a record, and should export its defaults.
- Nothing was parsed. That named fields in Curry collide with no other form is argued, not tested.
- Not decided here: punning in named patterns, and `?.` over types other than `Option`.

Decided on 2027-01-01. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [143](https://github.com/dfadler/pynkie/issues/143).
