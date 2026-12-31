# Option sheet: the expression syntax the first slice still needs (issue 79)

Six forms the first slice uses have no decided spelling: number literals, list literals and patterns, a conditional, a local binding, the keys of `provide`, and the `Unit` value. This sheet lays out the options for each. It recommends nothing in the tables; the grilling does that.

Nothing here was run. There is no parser, so every claim about what "reads as" something is an argument from the rules already decided, not a test.

## Fixed already

- A TypeScript writer's first guess is the default spelling in both syntaxes, and where that guess would mean something else it is an error that names the fix (ADR 0017).
- `do { }` is the one block, and a bare `{` always starts a record (ADR 0017).
- `match x { }` exists in both syntaxes, with `if` guards on arms (ADR 0017).
- `?name` is the placeholder for code not written yet (ADR 0017).
- `(` and `[` suspend line ends while open; `{` does not. A line that ends in an operator, a comma, an arrow or `=` continues (ADRs 0008 and 0017).
- Tuples are `("ada", 36)`. A lambda of several parameters is `(a, b) -> e`. `() -> T` is not a type (ADRs 0008 and 0018).
- A numeric literal is polymorphic through a type class and defaults to `Int` and `Float` (ADR 0012).
- A `List` is an immutable array; first-and-rest recursion is compiled as a walk by position (ADR 0021).
- `Bool`'s literals are `true` and `false`. `Unit` is a compiler-known type whose one value is `undefined` at run time (ADR 0021).
- A service is declared (`pub service FileSystem { ... }`) and asked for by name: `FileSystem.read(path)` (ADR 0014). `effect provide { ... }` takes a record (ADR 0008).
- Reserved words are the same set in both syntaxes (ADR 0017).

## Claims this sheet rests on

| Claim | Source | Status |
|---|---|---|
| ADR 0017 lists `if`, a local `let` in Curry, list and number literals and the keys of `provide` as not decided | ADR 0017, last consequence | read on `main`, 2026-12-31 |
| ADR 0018 lists the spelling of the `Unit` value as not decided | ADR 0018, last consequence | read on `main` |
| ADR 0017 never writes a `let`, in Paren or Curry, outside that "not decided" line | grep of ADR 0017 for `let` | read on `main`; so the Paren form is the sample programs' habit, not a recorded decision |
| ADR 0008's `provide { fs: realFs }` predates ADR 0014's declared services | dates of the two ADRs | inference |
| JavaScript's numeric literal forms: decimal, `0x`, `0o`, `0b`, `_` separators, exponent, `n` suffix for BigInt, a legacy leading-zero octal | memory | unverified |
| What Rust, Elm, Gleam, Kotlin, Scala and Swift write for each form | memory | unverified; no page was fetched for this sheet |

## Decisions

### 1. Number literals

`List.drop(2, args)` and `exit(2)` are in the line counter.

| | Option | Accepts |
|---|---|---|
| 1A | JavaScript's forms, less the ones that mislead | `42`, `1_000`, `0xFF`, `0o17`, `0b1010`, `1.5`, `1e3`, `1.5e-3` |
| 1B | Decimal only, with separators | `42`, `1_000`, `1.5`, `1e3` |
| 1C | JavaScript's forms exactly | all of 1A, and `017`, `.5`, `5.`, `10n` |

- **1A** optimises the TypeScript writer's guess for every form they use on purpose. Left out, each as an error that names the fix: a leading zero (`017`, which JavaScript reads as octal or decimal depending on the digits), a missing digit beside the point (`.5`, `5.`), and the `n` suffix (a literal is polymorphic under ADR 0012, so a 64-bit integer needs no suffix).
- **1B** optimises the smallest lexer. Cost: bit masks and colour values are written in decimal.
- **1C** optimises "anything JavaScript accepts". Cost: `017` and `5.` are the forms JavaScript's own linters warn about, and `10n` suggests a type per suffix, against ADR 0012.

Sub-choices, each independent of the option:

- **Which class a literal belongs to.** A literal with a point or an exponent is fractional; one without is integral. Whether an integral literal may also be a `Float` (`let x: Float = 1`) depends on the numeric ladder, which issue 82 owns.
- **A negative number.** `-1` is unary minus applied to `1` in both syntaxes. In Curry `f -1` then reads as `f - 1`, a subtraction. Either Curry requires `f (-1)` and reports `f -1` with the fix, or a `-` with a space before it and none after is a negative literal. The first is one rule; the second makes spacing mean something, against ADR 0008's "indentation never means anything" in spirit.
- **Upper or lower case.** `0xFF` and `0xff`, `1e3` and `1E3`. Accept both and let the formatter pick, or accept one.

### 2. List literals and patterns

The first library's `List` functions and the tests need both.

**The literal.**

| | Option | Example |
|---|---|---|
| 2A | Brackets and commas; `...` spreads a list in | `[1, 2, 3]`, `[]`, `[first, ...rest]`, `[...xs, x]` |
| 2B | Brackets and commas; `..` spreads | `[first, ..rest]` |
| 2C | Brackets and commas, no spread | `[1, 2, 3]`; joining is `List.append` |

- **2A** optimises the TypeScript writer's guess, including for building a list from another. Cost: `[x, ...xs]` in a loop is the copying pattern ADR 0021 warns about, written in the most natural syntax there is; the warning has to fire here.
- **2B** optimises telling Pynkie's spread from JavaScript's at a glance. It is what Rust and Gleam write. Cost: a TypeScript writer types three dots and gets an error.
- **2C** optimises making the copy visible as a function call. Cost: no literal way to say "this, then the rest", which the pattern side still needs.

**The pattern.**

| | Option | Example |
|---|---|---|
| 2P | The literal's own form, with at most one rest | `[]`, `[first, ...rest]`, `[a, b]`, `[...init, last]` |
| 2Q | First-and-rest only | `[]`, `[first, ...rest]` |

- **2P** optimises one form to learn: a pattern looks like the list it matches. `[a, b]` matches a list of exactly two. A rest at the front or in the middle is constant-time on an array, so nothing forbids it.
- **2Q** optimises the smallest matcher. Cost: `[a, b]` and `[...init, last]` are refused though the array makes them cheap.

**What the literal builds.** It builds a `List` (ADR 0021). A literal that resolves through a type class, so that a `Set` or a persistent vector takes `[1, 2, 3]` too, is the route ADR 0012 took for numbers. It costs an ambiguity rule for a literal whose type nothing else fixes, on top of the one numbers already need. It can be added later without changing any program that type-checks today, since the default would be `List`.

### 3. A conditional

The line counter has none. The library does (`clamp`, `min`, `abs`, a search that stops).

| | Option | Example |
|---|---|---|
| 3A | `if (c) a else b`, an expression, `else` required | `if (n < 0) 0 - n else n` |
| 3B | `if c then a else b` | `if n < 0 then 0 - n else n` |
| 3C | The ternary | `n < 0 ? 0 - n : n` |
| 3D | No `if`; `match` on a `Bool` | `match n < 0 { true -> 0 - n, false -> n }` |

- **3A** optimises the TypeScript writer's guess for the keyword and the brackets. The brackets also end the condition in Curry, where `if c a else b` could not be told from an application. A branch that needs several lines is a block: `if (c) do { ... } else do { ... }`. `else if` chains fall out. Cost: the writer's next guess is braces, and `if (c) { a } else { b }` parses as two records with shorthand fields. That is the hazard ADR 0017 already accepts for `x -> { a }`, with the same answer: the type error at that spot must say a block is written `do { }`.
- **3B** optimises no brackets and a word that ends the condition. Elm, Haskell and OCaml write it. Cost: `then` is a new reserved word, and it is not a TypeScript writer's guess.
- **3C** optimises the TypeScript writer's guess for a conditional that is an expression. Cost: `?` already begins a placeholder (`?name`), so `c ?a : b` has two readings, and `:` is the type annotation in Paren.
- **3D** optimises one branching construct. `if` as a word then exists only as a guard. Cost: the commonest branch in any program is its longest form, and a writer who types `if` gets an error.

In every option `else` is required: the form is an expression and both branches have one type. An `if` with no `else` is a statement, and Pynkie has none.

### 4. A local binding

ADR 0017 leaves "a local `let` in Curry" open, and on reading it does not record the Paren form either. The sample programs write `let x = v` in Paren, at the top level and inside `do { }`.

| | Option | Paren, inside `do { }` | Curry, inside `do { }` |
|---|---|---|---|
| 4A | Each syntax writes a local definition as it writes a top-level one | `let total = a + b`; `fn double(n) = n * 2` | `total = a + b`; `double n = n * 2` |
| 4B | `let` in both | `let total = a + b` | `let total = a + b` |
| 4C | `const` in both | `const total = a + b` | `const total = a + b` |

- **4A** optimises one rule per syntax: a definition is written the same at any depth, a local function may carry its signature line in Curry as a top-level one does, and `convert` maps each local definition as it maps a top-level one. Cost: inside a Curry block, `total = a + b` and a step `total <- a` differ by the operator alone.
- **4B** optimises a keyword that marks a binding in both syntaxes. Cost: a Curry file writes values two ways, `name = value` at the top and `let name = value` inside, and a local function needs a rule of its own.
- **4C** optimises the TypeScript writer's guess: nothing in Pynkie is reassigned, and `const` is what they write for that. Cost: every sample program and guide so far writes `let`, and `const` for a function is `const f = (n) -> ...`, a second way to define one.

Sub-choices:

- **The word a TypeScript writer does not get.** Under 4A or 4B, `const` and `var` are errors that name the fix. Under 4C, `let` and `var` are.
- **Shadowing.** May a block bind a name its enclosing scope already has? Allowed (Rust), or an error (Elm). An error costs a renamed variable now and then; allowing it costs a class of bugs where the wrong `path` is used.
- **Patterns on the left.** `let (a, b) = pair` and `let { name, age } = user` take a tuple or record apart. A pattern that can fail to match (`let Some(x) = opt`) is refused, because a binding has no other branch.

### 5. The keys of `provide`

ADR 0008 wrote `effect provide { fs: realFs }` before services were declarations. ADR 0014 then made a service a declared name, asked for as `FileSystem.read(path)`, and the services part of an `Effect` lists those names.

| | Option | Example |
|---|---|---|
| 5A | The key is the service's name, written as a type is, qualified as imports require | `main provide { FileSystem: nodeFs }`, `provide { Fs.FileSystem: nodeFs }` |
| 5B | The key is a lower-case alias the service declares | `provide { fs: nodeFs }` |
| 5C | No keys: a list of implementations, each known by its type | `provide [nodeFs, systemClock]` |

- **5A** optimises one name per service everywhere: the declaration, the type, the call and the `provide` all say `FileSystem`. Field shorthand does not apply, because the key is a declared name and not a variable. Cost: a record whose keys are capitalised and may be qualified is unlike every other record, so it is a record in shape only.
- **5B** optimises a `provide` that looks like an ordinary record. Cost: every service has two names, and how `fs` relates to `FileSystem` is the gap the slice inventory called C7.
- **5C** optimises the least to write. Cost: two services of the same shape (`pub service Audit = Logger`, ADR 0014) cannot be told apart by their implementation's type, so the list needs a marker for exactly the case ADR 0014 created.

### 6. The `Unit` value

`Unit` is the type. Its one value needs a spelling for `pure(...)` at the end of an effect and for calling a function of `Unit`.

| | Option | Example |
|---|---|---|
| 6A | `Unit`, the type's own word | `pure(Unit)` |
| 6B | `unit`, lower case | `pure(unit)` |
| 6C | `()` | `pure(())` |
| 6D | `undefined` | `pure(undefined)` |

- **6A** optimises one word, capitalised like every other value that is built by name (`None`, `Stdin`). Cost: a type and a value share a spelling, as a case with no fields and its type do in `type Unit { Unit }`.
- **6B** optimises telling the value from the type. Kotlin's object and Gleam's `Nil` are near it. Cost: a reserved lower-case word that programs might want as a name.
- **6C** optimises the empty tuple, which Haskell, Rust and Elm write. Cost: ADR 0018 refuses `() -> T` as a type, so `()` would be a value with no matching type spelling; in Paren `f(())` reads badly and `f()` is the call a TypeScript writer expects to work.
- **6D** optimises the TypeScript writer's guess for "nothing", and it is the runtime form. Cost: it names a JavaScript value in a language that may not assume JavaScript (ADR 0005), and it invites `null` beside it.

Sub-choice: **calling a function of `Unit` in Paren.** `f()` is what a TypeScript writer types. Either `f()` is sugar for `f(Unit)`, or it is an error that names the fix. ADR 0008 makes a call with fewer arguments than declared an error, which `f()` would be an exception to.

## What the line counter looks like under the forms nearest the sample programs

Taking 1A, 2A, 4A and 5A, with ADR 0021's names and ADR 0022's bare `Result` step:

```text
fn run(args) = do {
  path <- List.drop(2, args) |> List.first |> Option.toResult(NoPath)
  text <- FileSystem.read(path)
  print(Int.toString(Lines.count(text)))
}
```

The program itself reaches only decision 1. The rest is reached by the standard library and the tests, which the first slice also builds.

## Not laid out

- Raw strings, how an operator is defined, type class declarations and how a failure is raised: ADR 0017 lists them as open, and issues 80 and 81 own the ones the slice needs.
- A list literal that resolves through a type class (decision 2, last paragraph).
- Ranges (`[1..10]`), which no part of the first library needs as syntax: `List.range` is a function.
