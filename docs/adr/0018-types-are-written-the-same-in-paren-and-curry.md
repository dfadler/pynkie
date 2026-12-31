# Types are written the same in Paren and Curry

A function has a declared number of parameters, and a function that returns a function is a different type from a two-parameter function (ADRs 0005, 0008). A foreign declaration, a record field, a service's field and a type class method have only a type to give that count. This records how both syntaxes write an applied type and a function type. The rule is ADR 0017's: the TypeScript writer's first guess is the spelling, and a spelling that would mean something else is an error that names the fix.

## Decisions

- **Type application uses angle brackets in both syntaxes:** `List<String>`, `Effect<String, NotFound, FileSystem>`, `Result<_, e>`, `m<a>`. In Curry a juxtaposed `List String` is an error that names the fix.
- **A function type lists its parameters in brackets in both syntaxes:** `(String, String) -> T`. One parameter may drop the brackets: `String -> T`. The type has the shape of the lambda that has it.
- **`A -> B -> C` is a function that returns a function,** the same type as `A -> (B -> C)`. It is called `f(a)(b)` in Paren and `(f a) b` in Curry.
- **A function of one tuple** doubles the brackets: `((String, Int)) -> T`.
- **A lambda with several parameters is written `(a, b) -> e` in both syntaxes,** as its type is. A lambda of one tuple is `((a, b)) -> e`. This settles the form ADR 0017 left open.
- **Parameter names are optional in a function type:** `(path: String, encoding: String) -> T`. A type names all of its parameters or none. Names reach documentation, hover and the emitted `.d.ts`. They never affect whether two types match.
- **There is no function type with no parameters.** Such a thing is an `Effect` value, or a function of `Unit`. `() -> T` is an error that names both. Where JavaScript expects `() => T`, the foreign boundary adapts by a fixed rule.
- **A set of several failure cases or services is a bracketed list,** as `only [Exit]` already is: `Effect<String, [NotFound, Denied], [FileSystem, Clock]>`. One item may drop the brackets. `NotFound | Denied` is an error that names the fix.
- **The type sets the parameter count.** When a Curry definition has a signature line, its equation binds all of the type's parameters or none of them: `add : (Int, Int) -> Int` goes with `add a b = ...` or `add = ...`. Anything else is an error. A definition with no signature takes its count from the equation.
- **An error about a parameter count states the counts in words beside the types** ("a function of 2 parameters") and carries a fix the tool can apply: the holes, the brackets or the wrapping lambda.
- **A type's angle brackets are brackets, not operators, where line ends are concerned.** A `>` that closes them never continues a statement onto the next line, so a signature that ends in `List<Int>` ends there. Line ends are suspended while they are open, as they are inside `(` and `[`, so a long type can be wrapped. A comparison `>` at the end of a line still continues. Added after this ADR was first recorded, from [issue 73](https://github.com/dfadler/pynkie/issues/73).

## Considered Options

- **`List String` in Curry, or both spellings accepted:** types would apply as values do, as in Elm, Haskell and PureScript. But every type in an error, a doc page and hover would have two spellings, and the only reader it serves is one with a Haskell habit.
- **One arrow per parameter in Curry (`String -> String -> T`), with a returned function in brackets:** the signature would read like the equation. But two different types would differ by one pair of brackets, readers of every curried language expect them to be equal, and none of the eight languages surveyed does it.
- **Brackets always required (`(String) -> T`):** no type could be misread, at the price of brackets on every one-parameter function, and unlike the lambda.
- **Commas without brackets (`String, String -> T`), as Roc:** the comma already separates record fields and type arguments, so the brackets come back wherever it matters.
- **A keyword (`fn(String, String) -> T`), as Gleam:** nothing to get wrong, and the heaviest spelling, most of all for a function passed to a function.
- **`() -> T` as a type, or only in foreign declarations:** says what JavaScript sees. But a pure function of nothing is a constant and an effect is already a value, so the type would be useful only at the boundary.
- **The equation sets the count:** Haskell-habit code would compile either way, but one signature would name two types, and a caller could not tell from it how to call.
- **`a b -> e` for a Curry lambda:** it reads like a Curry call, but the lambda and its type would differ and the formatter would gain a rule.
- **Names required in function types, or none allowed:** required names are TypeScript's rule and make `String -> Int` invalid; no names leaves `.d.ts` to invent them.
- **A union (`NotFound | Denied`) for a set:** the TypeScript writer's guess. But ADR 0017 refuses `|` in type declarations, and `only [Exit]` already writes a set as a list.
- **Messages that print the two types only:** enough when the types look different, but a count stated in words costs little and is what Elm, Roc, Gleam and ReScript do.
- **No line continues after any `>`, or a type may never end a line:** the first is decided by the character alone, but makes the comparison the one operator that does not continue. The second needs a terminator or a new signature form and reopens ADR 0017.

## Consequences

- No type needs a formatter rule: a type is the same text in both syntaxes, and one copied from an error, a doc page or the other syntax is already correct.
- A Curry signature no longer reads like its equation: `add : (Int, Int) -> Int` sits above `add a b = ...`.
- In Curry `(A, B) -> C` is a two-parameter function while `f (a, b)` passes one tuple (ADR 0008).
- A signature written from Haskell habit, `add : Int -> Int -> Int` above `add a b = ...`, is a valid type that means something else. The error lands on the equation and offers `(Int, Int) -> Int`.
- ADR 0010's `mapFailure : (e -> x) -> p<v, e> -> p<v, x>` is now written `(e -> x, p<v, e>) -> p<v, x>`.
- ADR 0004 says Curry has "curried functions". That describes how a call looks. Curry's function types are not curried.
- `Parser<List<Int>>= q` must be read as `>`, `>`, `=` in Curry as well as Paren, and `decode @List<User> body` puts angle brackets inside a Curry expression.
- ADR 0008 continues a statement when a line ends in an operator. That now means an operator waiting for its right side, which a closing angle bracket is not. ADR 0017's list of brackets that suspend line ends, `(` and `[`, gains a type's angle brackets.
- Whether `<` or `>` is a bracket or an operator depends on whether the reader is inside a type. It already has to know that to split `>>=`, and ADR 0008 keeps it knowable: `<` never begins a type inside an expression, and a type at a call is marked with `@`.
- The Curry guide that ADR 0007's evidence rests on wrote `List a` and one arrow per parameter. It is rewritten and rerun to see whether agents slip.
- Not decided here: the spelling of the `Unit` value (since decided by ADR 0026), the foreign boundary's rule for JavaScript's `() => T` (since decided by ADR 0028), how a function type fits ADR 0010's written-order rule, and the `.d.ts` output for each function type.

Decided in [How Curry writes types: type application and function types](https://github.com/dfadler/pynkie/issues/57). Prototype: [option sheet](https://github.com/dfadler/pynkie/blob/prototype/curry-types-options/docs/prototypes/curry-types-options/README.md). Its language survey was fetched by a subagent and not re-checked page by page.
