# Literals, `if`, local bindings, `provide` and the `Unit` value

Six expression forms the first slice uses had no spelling: number literals, list literals and patterns, a conditional, a local binding, the keys of `provide`, and the `Unit` value. Each now has one, chosen by ADR 0017's rule: a TypeScript writer's first guess is the spelling in both syntaxes, and where that guess would mean something else it is an error that names the fix.

This fills in what ADRs 0017 and 0018 listed as not decided, and it amends ADR 0008's `provide { fs: realFs }`, which was written before services were declarations (ADR 0014).

## Decisions

**Number literals**

- **Accepted:** decimal (`42`), digit separators (`1_000`), hexadecimal (`0xFF`), octal (`0o17`), binary (`0b1010`), a fraction (`1.5`) and an exponent (`1e3`, `1.5e-3`).
- **Errors that name the fix:** a leading zero (`017`), a missing digit beside the point (`.5`, `5.`), and the `n` suffix (`10n`). A literal takes its type from where it is used (ADR 0012), so a 64-bit integer needs no suffix.
- **Case:** hex digits and the exponent's `e` are accepted in either case, and the formatter prints one.
- **A negative number** is unary minus applied to a literal. In Curry an argument that is negative goes in brackets: `f (-1)`. `f -1` is a subtraction, and where that fails to type-check the error names the fix.

**Lists**

- **A literal** is brackets and commas: `[1, 2, 3]`, `[]`. `...` spreads a list into it: `[first, ...rest]`, `[...xs, x]`. It builds a `List` (ADR 0021).
- **A pattern** has the literal's form, with at most one rest: `[]`, `[first, ...rest]`, `[a, b]`, `[...init, last]`. `[a, b]` matches a list of exactly two.

**The conditional**

- `if (c) a else b`, in both syntaxes. It is an expression and `else` is required. The brackets around the condition are required. A branch of several lines is a block: `if (c) do { ... } else do { ... }`. `else if` chains.
- The ternary `c ? a : b` and `if c then a else b` are errors that name the fix.

**Local bindings**

- **Form:** a local definition is written as each syntax writes a top-level one. Paren: `let total = a + b` and `fn double(n) = n * 2`. Curry: `total = a + b` and `double n = n * 2`, with an optional signature line. This also records Paren's `let` for a top-level value, which ADR 0017 used without stating.
- **`const` and `var`** are errors that name the fix.
- **Shadowing:** an inner block or lambda may bind a name an outer scope already has. Binding the same name twice in one block is an error.
- **Patterns:** the left of a binding may be a pattern that cannot fail: a tuple `(a, b)` or a record `{ name, age }`. A pattern that can fail, such as `Some(x)` or a list pattern, is refused, and the error names `match`.

**`provide`**

- The keys of `provide` are services' declared names, qualified as imports require: `main provide { FileSystem: nodeFs }`. The declaration, the type, the call (`FileSystem.read(path)`, ADR 0014) and the `provide` all use one name.

**The `Unit` value**

- The value is written `Unit`, the type's own word. `()`, `undefined`, `void` and `null` are errors that name the fix.
- In Paren, `f()` on a function of `Unit` is an error that names the fix, `f(Unit)`.

## Considered Options

- **Decimal literals only, or JavaScript's forms exactly:** bit masks written in decimal, or the forms JavaScript's own linters warn about.
- **A negative literal told by spacing (`f -1`):** spacing would change what a line means.
- **`..` as the spread, or no spread in literals:** a TypeScript writer types three dots; and without a spread the pattern side still needs a way to say "this, then the rest".
- **First-and-rest patterns only:** `[a, b]` and `[...init, last]` are as cheap on an array, so nothing is gained by refusing them.
- **A list literal that resolves through a type class:** a `Set` could take `[1, 2, 3]`, at the cost of a second ambiguity rule beside the one numbers need. It can be added later without changing a program that type-checks today.
- **`if c then a else b`:** a new reserved word that is not a TypeScript writer's guess.
- **The ternary:** `?` already begins a placeholder (`?name`), and `:` is the type annotation in Paren.
- **No `if`, only `match` on a `Bool`:** the commonest branch in any program would be its longest form.
- **`let` in both syntaxes, or `const` in both:** Curry would write a value two ways; and `const` contradicts every sample program so far and gives functions a second form.
- **No shadowing at all, or rebinding in the same block:** renamed variables for the first; `let path = clean(path)` for the second, which a TypeScript writer reads as an error.
- **A binding that takes a name only:** tuples and records would each need a `match` with one arm.
- **A lower-case alias as the key of `provide`, or a list with no keys:** two names per service; or two services of the same shape that cannot be told apart, which ADR 0014 allows.
- **`unit`, `()` or `undefined` for the `Unit` value:** a reserved lower-case word; a value with no matching type spelling since ADR 0018 refuses `() -> T`; or a JavaScript value in a language that may not assume JavaScript (ADR 0005).
- **`f()` as sugar for `f(Unit)`:** friendlier, but an exception to ADR 0008's rule on too few arguments and out of step with ADR 0018.

## Consequences

- A writer who types `if (c) { a } else { b }` gets two records, by ADR 0017's rule that a bare `{` starts a record. The type error at that spot must say a block is written `do { }`. This is the same hazard ADR 0017 accepted for `x -> { a }`.
- `[x, ...xs]` built in a loop is the copying pattern ADR 0021 warns about, in its most natural spelling. The warning must fire there.
- In a Curry block a binding `total = a + b` and a step `total <- a` differ by the operator alone.
- `provide`'s argument is a record in shape only: its keys are capitalised, may be qualified, and field shorthand does not apply.
- `if`, `else` and `let` join the reserved words of both syntaxes. `const`, `var`, `then`, `undefined`, `void` and `null` must be recognised to give their errors, so they are not usable as names either.
- A TypeScript writer's guess loses in three places, each with an error that names the fix: `f()`, `const`, and braces after `if`.
- Whether an integer literal may also be a `Float` depends on the numeric ladder, which issue 82 owns.
- Nothing here was parsed. There is no parser, so that these forms do not collide with each other or with ADRs 0008, 0017 and 0018 is argued, not tested.
- Not decided here: raw strings, ranges, how an operator is defined, type class declarations, how a failure is raised, and a literal for any collection other than `List`.

Decided with the project owner on 2026-12-31 in [issue 79](https://github.com/dfadler/pynkie/issues/79). Option sheet: [expression syntax options](https://github.com/dfadler/pynkie/blob/prototype/expression-syntax-options/docs/prototypes/expression-syntax-options/README.md).
