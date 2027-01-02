# Definitions, expressions and comments in Paren and Curry

ADR 0008 fixed the spellings the two syntaxes share. This records how a program's definitions, expressions, types and comments are written. The rule behind most choices: Pynkie is for people who know TypeScript and JavaScript first, so their first guess is the default spelling in both syntaxes, and where that guess would mean something different in Pynkie it is an error that names the fix.

## Decisions

### Definitions and types

- **Functions and values.** Paren writes types inline: `pub fn count(text: String): Int = ...`. Curry writes a signature line and an equation: `pub count : String -> Int`, then `count text = ...`. `pub` goes on the signature when there is one. A signature may write `_` for a part it leaves to inference.
- **One equation.** A Curry function is one equation with a `match`. Several equations with patterns are an error that names the fix, because Paren has no form to convert them to.
- **Type declarations.** A new type lists its cases in braces in both syntaxes: `type Source { Stdin, File(path: String) }`. `type Stats = { ... }` names an existing type. `type T = A | B` is an error that names the fix.
- **Case fields are always named:** `failure NotFound(path: String)` in Paren and `failure NotFound (path : String)` in Curry. Construction and patterns stay positional. ADR 0043 lets a use name them as well.
- **A closed set** of failure cases or services is written with `only`: `only [Exit]`. `main` needs no annotation. The compiler checks its inferred type against the type the platform declares, and the platform names that type (`Cli.Program`) for anyone who writes it.

### Expressions

- **One arrow.** `->` is the arrow of a lambda, a match arm and a function type, in both syntaxes: `line -> String.trim(line)`. `=>` is an error that names the fix.
- **One block.** `do { }` is the block for pure and effectful code in both syntaxes. Its last line is the block's value, and in an effect block that line is a step. A bare `{` always starts a record, including after an arrow.
- **`return`** is reserved in both syntaxes and is an error that names the fix.
- **Record literals** use a colon, commas and field shorthand in both syntaxes: `{ lines: n, blank }`. `{}` is the empty record. Nested `with` stays the update form.
- **Matching** is `match x { }` in both syntaxes, with `if` guards: `Some(path) if path != "-" -> ...`. Arms are separated by line ends, and a comma is also allowed. `case ... of` is an error that names the fix.
- **The pipe** `|>` is an operator defined in the standard library. It declares a property: a Paren call on its right may omit its last argument, so `xs |> List.filter(f)` needs no hole. Any program's operator may declare the same property.
- **A placeholder** for code not written yet is `?name` in both syntaxes. "Hole" keeps meaning the `_` of an open argument (ADR 0008).

### Strings and comments

- **Strings** are double-quoted in both syntaxes and interpolate with `${ }`: `"no such file: ${path}"`. Any expression whose type has the text-conversion type class may go inside. Backticks are an error that names the fix.
- **Escapes** are `\n`, `\t`, `\\`, `\"`, `\$` and `\u{1F600}`. JavaScript's `\xNN` and four-digit `\uNNNN` are errors that name the fix.
- **A `"` string cannot cross a line end.** Multi-line text is written with `"""`.
- **Comments** are JavaScript's three forms in both syntaxes: `//`, `/* */`, and `/** */` for documentation, written in TSDoc form. Block comments do not nest. A module's documentation is a documentation comment at the top of the file, before the first import. The compiler writes documentation into the emitted `.d.ts`. `--` is an error that names the fix.

### Lines, words and commas

- **Line ends.** A line ending in `=` continues onto the next. `(` and `[` suspend line ends while open; `{` never does. This amends ADR 0008's line-end rule.
- **Reserved words** are the same set in both syntaxes, so a name never changes when a file is converted.
- **Trailing commas** are allowed, and the formatter prints them in multi-line records and lists.

### Foreign declarations

- **A JavaScript `throw`** is mapped by a Pynkie function the declaration names: `read throws missing`. The function receives the call's arguments and a plain record of the error's `name`, `message` and `code`, and returns a failure or nothing. Nothing leaves the `throw` a crash.
- **Clauses** such as `read throws missing` sit inside braces after the declaration.

## Considered Options

- **`=>` for Paren lambdas, alone or with function types:** the TypeScript writer's first guess. But `x => { a }` would return a record where TypeScript runs a block, and Paren and Curry would write types differently. One arrow with an error for `=>` was chosen.
- **`\x -> e` for Curry lambdas:** Haskell's and Elm's form. Dropped for one lambda spelling in both syntaxes.
- **Inline types in both, or a keyword on every definition:** one statement per definition, but Curry loses the signature line that lets a type be read without the body.
- **Bare braces for a block:** `{ blank }` would then be a block or a record.
- **`=` and `|` for sum types:** `|` reads as a TypeScript union of existing types (ADR 0004).
- **Optional or positional case fields:** the runtime form and the failure report would have no names to show a TypeScript consumer.
- **Record fields with `=`:** contradicts `with` and `provide` in ADR 0008.
- **Backticks, a prefix, or no interpolation:** two string forms, a prefix nobody guesses, or every message joined by hand.
- **`--` in Curry, or both comment styles read everywhere:** `--` solves nothing JavaScript's forms do not; it only matches a Haskell writer's habit. Line comments only was also turned down: it has no block comment and uses `///`, which is not JavaScript's documentation form.
- **A built-in pipe, or an ordinary operator that needs `f(a, _)` in Paren:** the first gives the standard library something programs cannot do; the second puts a hole in every Paren pipeline stage.
- **`case x of { }`, or a different head per syntax, or postfix `match`:** two keywords for one construct, or a keyword met after the value.
- **`_name`, `todo`, or `...` for a placeholder:** one character from the hole, a name programs want, or the mark documentation uses for "omitted".
- **A mark for closed (`[Exit]!`), or a required annotation on `main`:** a mark nobody guesses, or an application that is no longer fully inferred.
- **Matching the thrown value in the declaration, returning failure values from JavaScript, or one catch-all case:** a pattern language used nowhere else, failure values built by hand in untyped code, or a case that means "anything".

## Consequences

- ADR 0008's line-end list gains `=`, and its "while a bracket is open" now means `(` and `[` only. A record's fields on separate lines end in commas.
- ADR 0006 said closed is written explicitly at `main`. It is now checked at `main`. The formatter can write the annotation on request.
- ADR 0014 wrote `mismatch -> BadShape` on its own line under a foreign declaration. That clause now sits inside the declaration's braces.
- `->` has three meanings in one syntax, and `Some(f) -> x -> f(x)` parses but reads badly.
- A writer who types `x -> { a }` expecting a block gets a record. The type error at that spot must say that a block is written `do { }`.
- `//` and `/*` cannot be operator names. `match`, `only`, `do`, `fn`, `type`, `failure`, `pub`, `return` and `throws` are reserved in both syntaxes, beside ADR 0008's.
- The pipe's property is a new idea in operator definitions, which have no syntax yet. No other language was found that does this.
- Reading a property of a thrown JavaScript value can run code, so the runtime copies the three fields before Pynkie code sees them. An error whose useful data is elsewhere needs more than this.
- The name of the text-conversion type class belongs to the core library decision.
- Not decided here: how Curry writes a lambda with several parameters, raw strings, `if`, a local `let` in Curry, how an operator is defined, list and number literals, type class declarations, how a failure is raised (since decided by ADR 0030), the keys of `provide`'s record, and the rest of a foreign declaration (renamed exports, promises, the trust marker's spelling; since decided by ADR 0028). ADR 0026 has since decided `if`, local bindings, list and number literals and the keys of `provide`.

Decided in [Definition and expression syntax in Paren and Curry](https://github.com/dfadler/pynkie/issues/56). Prototype: [option sheet](https://github.com/dfadler/pynkie/blob/prototype/syntax-options/docs/prototypes/syntax-options/README.md). Its language citations were re-checked by the session that wrote it, not independently.
