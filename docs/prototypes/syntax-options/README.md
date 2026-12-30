# Definition and expression syntax: option sheet

Prepared for [Definition and expression syntax in Paren and Curry](https://github.com/dfadler/pynkie/issues/56). It lays out thirteen decisions and chooses none. Each option shows a fragment of the first slice's line counter in Paren and in Curry, what the option optimises, what it costs, how the cost could be paid, how it stands against the four fixed rules, and which languages chose it. "Evidence points to" in the summary marks what the surveyed languages and the agent-guide experiment lean towards; the maintainer chooses.

Not covered here, by instruction: how Curry writes types (type application, function types, and how a function type shows the declared parameter count). Another sheet has that. Where a sample needs a type it uses ADR 0008's `Effect<String, NotFound>` and ADR 0014's `String -> Effect<Unit>` unchanged in both syntaxes.

## The four fixed rules

Every option is checked against these. An option's **Rules** line names only the rules it strains; "passes" means all four hold.

| Rule | Text | Source |
|---|---|---|
| R1 | Indentation never means anything. | ADR 0004, ADR 0008 |
| R2 | A line break ends a statement. It continues while a bracket is open, when the line ends in an operator, comma or arrow, or when the next line starts with `.`, a pipe, `with`, `provide` or `handle`. `;` separates two statements on one line. | ADR 0008 |
| R3 | The formatter converts a file between Paren and Curry without loss: converting there and back gives the original file. | ADR 0004, ADR 0008 |
| R4 | A coding agent that knows TypeScript (for Paren) or Haskell (for Curry) should guess the form, or be told the form by the error when it guesses wrong. | ADR 0007 |

## Claims this sheet rests on

| Claim | Source | Status |
|---|---|---|
| The fixed spellings: `<-` steps, `(<- e)`, `with`, `provide`, `handle`, `_` argument holes, tuples, `@Type`, declared parameter count, data-last arguments, operators as aliases of named functions, "an expression that is only `_` is an error" | ADR 0008 on `main` | verified, read this session |
| `pub` marks an exported definition; imports are qualified; exported definitions need annotations only when a package is published | ADR 0011 on `main` | verified |
| A failure case is declared before use; a written failure or service set is open; "closed is written explicitly, at `main` and on a parameter" | ADR 0006 on `main` | verified |
| `pub service Logger { write: String -> Effect<Unit> }`; `foreign js "./fs.node.js" nodeFs: FileSystem`; `mismatch -> BadShape`; the platform declares `main`'s type and the failure cases it may end in, such as `Exit(code, message)`; `main` is a function of a start record; `dbg` is refused by a release build | ADR 0014 on branch `adr-0014-services-main-and-foreign-code`, **not merged** | verified as written there; could change before merge |
| A hole is a placeholder expression, reported with its expected type; a release build refuses it | ADR 0007 on `main` | verified |
| A declaration "says whether a JavaScript `throw` becomes a typed failure or a crash" | ADR 0005, quoted by the slice inventory (G7); ADR 0005 itself was not re-read | verified at second hand |
| The guesses G1 to G19 and items A4, A9, A21, C5, C10 | [slice inventory](https://github.com/dfadler/pynkie/blob/prototype/slice-inventory/docs/prototypes/slice-inventory/README.md), branch `prototype/slice-inventory` | verified, read this session |
| What the eight round-two agent runs wrote (`${}` in seven outputs, `\|>` in all eight, no `=>` lambda in any Paren output, `\x ->` in every Curry output, no block comment, no `++` or `<>`) | `grep` over `docs/prototypes/agent-guide-experiment/round-2/out/*.txt`, run this session | verified as line counts; the outputs were not re-read by hand, and the guides taught these spellings, so this shows agents follow a guide, not what they guess unaided |
| What other languages do | the linked pages, fetched 2026-12-30 by three reading agents through a page summariser, then re-fetched by a script that searched each page's text for each quoted form as a literal string | verified for the quoted forms: each is on its page as written here, or its distinctive part is where the sheet shortens with `...`. Eleven forms differed from the summariser's version and were corrected. Two are grammar productions, not examples: Haskell's `con { f :: T }` and `case e of { p | g -> e ; ... }`. Prose claims about a page (what it does not mention, what a rule means) rest on the summariser's reading. That Rust has no pipe is an absence, checked as `\|>` not appearing on its operators page. Anything tagged *(memory)* was not fetched |
| The runtime form of sum types, records and failure cases | none: inventory item A13 says no ADR specifies it | unverified; decisions 4, 5 and 13 depend on it |
| `Result.fromOption`, `List.head`, `Console.print`, `Int.toText`, `fail`, the platform module `Cli` and its `Start` type exist under those names | none | placeholders, not claims |

## The program the fragments come from

The slice inventory's hand-written line counter predates ADR 0014. This is the same program moved onto ADR 0014 (a declared service, a foreign declaration that implements it, `main` as a function of the platform's start record, `Exit` as the platform's failure case). Every spelling in it that a decision below covers is the inventory's guess and is a placeholder.

```text
// Paren: src/Text/Lines.p.pnk
pub fn count(text: String): Int =
  String.lines(text) |> List.length

// Paren: src/Main.p.pnk
import Text.Lines
import Cli exposing (Start, Exit, Console)

failure NotFound(path: String)

pub service FileSystem { read: String -> Effect<String, NotFound> }

foreign js "./fs.node.js" nodeFs: FileSystem

pub fn main(start: Start) = do {
  path <- List.head(start.args) |> Result.fromOption(Exit(2, "usage: linecount <file>"))
  text <- FileSystem.read(path)
  Console.print(Int.toText(Lines.count(text)))
}
  provide { FileSystem: nodeFs }
  handle {
    NotFound(path) -> fail(Exit(1, "linecount: no such file: ${path}"))
  }
```

```text
-- Curry: src/Text/Lines.c.pnk
pub count : String -> Int
count text = String.lines text |> List.length

-- Curry: src/Main.c.pnk
import Text.Lines
import Cli exposing (Start, Exit, Console)

failure NotFound (path : String)

pub service FileSystem { read : String -> Effect<String, NotFound> }

foreign js "./fs.node.js" nodeFs : FileSystem

pub main start = do {
  path <- List.head start.args |> Result.fromOption (Exit 2 "usage: linecount <file>")
  text <- FileSystem.read path
  Console.print (Int.toText (Lines.count text))
}
  provide { FileSystem: nodeFs }
  handle {
    NotFound path -> fail (Exit 1 "linecount: no such file: ${path}")
  }
```

The program as specified has no lambda, no sum type of its own, no record of its own and no `match`. Where a decision needs one, the fragment uses one of three small variants, and says which:

- **V1, skip blank lines:** `count` filters out lines that are empty after trimming. Needs a lambda.
- **V2, `Stats`:** `Text.Lines` also exports a `Stats` record with `lines` and `blank` (ADR 0011's own example is `exposing (count, Stats)`).
- **V3, no pipe into `Result`:** `main` inspects `List.head(start.args)` with a `match` in place of `Result.fromOption`.

## Findings that cut across the decisions

These came out of checking options against R2 and R3. Each affects several decisions, so they are stated once.

- **X1. A line ending in `=`.** Every definition form below may break after `=`. R2's list has "operator, comma or arrow". Whether `=` is an operator is not stated (the inventory raised this). Either `=` joins the list, or a body must start on the definition's line.
- **X2. Reserved words must be the same set in both syntaxes.** If `match` is a keyword only in Paren and `of` only in Curry, a Curry function named `match` cannot be converted to Paren without renaming, which breaks R3. Every keyword any option introduces is reserved in both.
- **X3. Which braces suspend a line end.** R2 says "while a bracket is open". The braces of a block cannot count, or `do { a <- x` newline `b <- y }` would be one statement. The braces of a record literal can count or not: with a comma after each field the line already ends in a comma. The simplest reading is that `(` and `[` suspend line ends and `{` never does. It needs saying.
- **X4. Comment markers and operator names share one space.** Programs may define operators (ADR 0008). If `//` is a comment only in Paren and `--` only in Curry, an operator named `--` defined in a Paren file cannot be written in Curry. Both markers must be unusable as operator names in both syntaxes.
- **X5. Clause lines under a declaration.** The services sheet wrote `mismatch -> BadShape` on its own line under a foreign declaration. No line starting with `mismatch` or `throws` is on R2's list, so that line is a new statement. Decision 13 lists the ways out.

## Not on issue 56's list, found while writing the program

Nothing fixes these and no decision below covers them. They are listed so they are not lost: how a failure is raised (`fail(...)` above is a placeholder); `if` (`if c { a } else { b }` in the round-two Paren guide, `if c then a else b` in the Curry guide); local `let` in Curry outside a block (`let { } in` in the guide); how an operator is defined (ADR 0008 says only that it is an alias of a named function); list literals; number literals; boolean operators and negation; type class and instance declarations (the guides have spellings, no ADR does); and the keys of `provide`'s record now that a service is a declared name (ADR 0008 writes `{ fs: realFs }`, the program above writes `{ FileSystem: nodeFs }`).

## 1. Functions, values, annotations and `pub`

The question has three parts: whether a definition starts with a keyword, whether its types are written inline or on a line of their own, and where `pub` goes when there are two lines.

### 1A. Keywords and inline types in Paren; an equation and a signature line in Curry

```text
// Paren
pub fn count(text: String): Int =
  String.lines(text) |> List.length
let usage = "usage: linecount <file>"

-- Curry
pub count : String -> Int
count text = String.lines text |> List.length
usage = "usage: linecount <file>"
```

- Optimises: each audience's habit. This is the inventory's guess (G2) and the round-two guides' spelling.
- Costs: a Curry definition is two statements that must stay together. `pub` has two possible homes in Curry: the signature line when there is one, the equation when there is not (`pub main start = ...` above). A Paren definition that annotates some parameters and not others (`fn f(a: Int, b) = ...`) has no Curry form, because a signature line is all or nothing.
- How to pay: the formatter keeps the pair adjacent and moves `pub` when an annotation is added or removed. For partial annotations either Curry's signature line accepts `_` for an unwritten part, or Paren refuses partial annotation. X1 applies.
- Rules: R3 strained by partial annotations until one of the two payments is made.
- Who chose it: Paren's half is Scala's `def add(x: Int, y: Int): Int = x + y` ([tour](https://docs.scala-lang.org/tour/basics.html)) and close to Koka's `fun fold(t : tree<k,a>, ...) : b` ([book](https://koka-lang.github.io/koka/doc/book.html)). Curry's half is Elm's `half : Float -> Float` then `half n = n / 2` ([guide](https://guide.elm-lang.org/types/reading_types.html)), Haskell and PureScript with `::` ([report](https://www.haskell.org/onlinereport/haskell2010/haskellch4.html), [syntax](https://github.com/purescript/documentation/blob/master/language/Syntax.md)), and Roc ([tutorial](https://www.roc-lang.org/tutorial)). Elm, Haskell and PureScript export through a list in the module header, not a mark on the definition, so none of them shows where `pub` goes.

### 1B. Inline types in both: one statement per definition

```text
// Paren
pub fn count(text: String): Int =
  String.lines(text) |> List.length

-- Curry
pub count (text : String) : Int =
  String.lines text |> List.length
```

- Optimises: R3. The two forms differ only in how parameters are grouped, a definition is one statement, `pub` has one home, and a partial annotation converts as it stands.
- Costs: a reader from Haskell or Elm expects the signature line and uses it as the summary of a function. With no signature line, a function type is never written at a definition.
- How to pay: the type-at-position query and the generated reference (ADR 0007) print `count : String -> Int` for every definition; an agent that writes a signature line gets an error carrying the inline form as its fix.
- Rules: R4 strained in Curry; the error must do the teaching.
- Who chose it: OCaml allows annotations on the parameters of `let g x = ...` ([values and functions](https://ocaml.org/docs/values-and-functions)); the annotated form `let g (x : int) : int = ...` is *(memory)*.

### 1C. One binding form: a function is a value bound to a lambda

```text
// Paren
pub let count = (text: String): Int ->
  String.lines(text) |> List.length

-- Curry
pub count : String -> Int
count = \text -> String.lines text |> List.length
```

- Optimises: one form to learn, and it is what TypeScript code looks like today: `export const pi = 3.14` and `(n) => parseInt(n)` ([modules](https://www.typescriptlang.org/docs/handbook/2/modules.html), [functions](https://www.typescriptlang.org/docs/handbook/2/functions.html)). Roc defines functions this way: `full_name = |first_name, last_name| { ... }` ([tutorial](https://www.roc-lang.org/tutorial)).
- Costs: the declared parameter count (ADR 0008) is read off a lambda, so `let f = g` and `let f = x -> g(x)` must both give `f` a count. Everything decision 2 costs is paid at every definition. ADR 0004 turned down the syntax "closest to TypeScript (`const`, `=>`, ...)" as full of false friends; this is near it.
- How to pay: a definition whose right side is a lambda written in place is compiled as a declared function; anything else takes the count of its type.
- Rules: passes, given decision 2.

### 1D. A keyword starts every definition in both syntaxes

```text
// Paren
pub fn count(text: String): Int =
  String.lines(text) |> List.length

-- Curry
count : String -> Int
pub fn count text = String.lines text |> List.length
let usage = "usage: linecount <file>"
```

- Optimises: error recovery and R2. Every top-level statement starts with a word that says what it is (`fn`, `let`, `type`, `failure`, `service`, `foreign`, `import`), so the parser restarts cleanly at the next one after an error, and an equation can never be mistaken for an expression statement. ADR 0008 gave error messages as its reason for line ends; this serves the same end.
- Costs: Haskell and Elm write `count text = ...`, and an agent will too.
- How to pay: a bare equation at the top level is an error whose fix inserts the keyword. This combines with 1B to remove the signature line as well.
- Rules: R4 strained in Curry.
- Who chose it: OCaml (`let`), Gleam (`pub fn factorial(x: Int) -> Int {`, [tour](https://tour.gleam.run/everything/)), Koka (`fun`, `val`), Rust (`pub fn`, [reference](https://doc.rust-lang.org/reference/items/functions.html)). Rust, Gleam and Koka are private by default with `pub` on the definition, as ADR 0011 already decided for Pynkie ([Rust visibility](https://doc.rust-lang.org/reference/visibility-and-privacy.html); Koka's book states it only in a changelog entry).

Sub-question under 1A and 1D: with a signature line, `pub` goes on the signature (as above), on the equation, or on both. On the signature it sits beside the type a reader of the API wants; on the equation it survives deleting the annotation.

## 2. Lambdas

Fragments use variant V1.

### 2A. `x -> e` in Paren, `\x -> e` in Curry

```text
// Paren
String.lines(text) |> List.filter(line -> String.trim(line) != "") |> List.length

-- Curry
String.lines text |> List.filter (\line -> String.trim line != "") |> List.length
```

- Optimises: ADR 0008 already writes `x -> f(x, b)` in prose, and `\x ->` is the Haskell, Elm and PureScript form ([Elm syntax](https://elm-lang.org/docs/syntax), [report](https://www.haskell.org/onlinereport/haskell2010/haskellch3.html)). This is the inventory's guess (G10). In the round-two runs every Curry output used `\` and no Paren output wrote `=>`.
- Costs: Paren's `->` now means three things: a lambda, a match arm and a function type. `Some(f) -> x -> f(x)` parses but reads badly. With several parameters, `(a, b) -> e` must be told apart from a function of one tuple, which ADR 0008's parameter count makes a different type: the tuple form would be `((a, b)) -> e` in Paren and `\(a, b) -> e` in Curry. A TypeScript writer's first guess is `=>`.
- How to pay: `=>` is one more entry in ADR 0007's table of TypeScript constructs, with `->` as the fix.
- Rules: passes.

### 2B. `=>` in Paren, `\x -> e` in Curry

```text
// Paren
String.lines(text) |> List.filter(line => String.trim(line) != "") |> List.length

-- Curry
String.lines text |> List.filter (\line -> String.trim line != "") |> List.length
```

- Optimises: the TypeScript and Scala guess ([TypeScript](https://www.typescriptlang.org/docs/handbook/2/functions.html), [Scala](https://docs.scala-lang.org/tour/basics.html)), and it gives lambdas an arrow that match arms and types do not use.
- Costs: Paren has two arrows. TypeScript also writes function types with `=>`, so a writer will carry it into types, where Pynkie has `->`. ADR 0004 names `=>` among the false friends. ADR 0008's prose example becomes wrong.
- Rules: passes; the converter maps one arrow to the other.

### 2C. A keyword in both: `fn`

```text
// Paren
String.lines(text) |> List.filter(fn(line) -> String.trim(line) != "") |> List.length

-- Curry
String.lines text |> List.filter (fn line -> String.trim line != "") |> List.length
```

- Optimises: ADR 0008's rule that one spelling serves both syntaxes where it can. A lambda is a definition without a name, so it starts with the definition's keyword. No backslash: a backslash inside a JSON tool call or a shell string must be escaped, which is a place agents slip *(inference, not measured)*.
- Costs: longer, and a Haskell writer's `\` is refused.
- How to pay: `\x ->` is an error whose fix is the `fn` form. Pairs naturally with 1D.
- Rules: R4 strained in Curry.
- Who chose it: Gleam `fn(a) { a + 1 }` ([tour](https://tour.gleam.run/everything/)), Koka `fn(x){ ... }` ([book](https://koka-lang.github.io/koka/doc/book.html)), OCaml `fun x -> x * x` ([values and functions](https://ocaml.org/docs/values-and-functions)).

### 2D. Bars in both: `|x| e`

```text
// Paren
String.lines(text) |> List.filter(|line| String.trim(line) != "") |> List.length

-- Curry
String.lines text |> List.filter (|line| String.trim line != "") |> List.length
```

- Optimises: one spelling, no arrow at all, so `->` keeps two meanings in place of three.
- Costs: neither TypeScript nor Haskell has it. `|` sits beside `|>` in every pipeline, and Curry may want `|` for guards (decision 10) or cases (decision 4).
- Rules: R4 strained in both.
- Who chose it: Rust `|j| ...` ([closures](https://doc.rust-lang.org/reference/expressions/closure-expr.html)) and Roc, which moved from `\x ->` to `|n| n / 5` ([tutorial](https://www.roc-lang.org/tutorial); the earlier form is *(memory)*).

## 3. A block of steps and its value

ADR 0008 fixes `name <- effect` and `(<- effect)`. Open: the word that opens a block, whether pure code has a separate block form, and what the block's value is. The fragments shorten `main` by reading `start.path`, a field the baseline program does not have.

### 3A. `do { }` for steps, a separate form for pure code, the last line is a step

```text
// Paren
pub fn main(start: Start) = do {
  text <- FileSystem.read(start.path)
  let n = Lines.count(text)
  Console.print(Int.toText(n))            // a step; its value is the block's
}
fn half(n: Int): Int = { let h = n / 2; h }   // a pure block

-- Curry
pub main start = do {
  text <- FileSystem.read start.path
  let n = Lines.count text
  Console.print (Int.toText n)
}
half n = let { h = n / 2 } in h
```

- Optimises: it is Haskell's `do`, which may be written with explicit braces ([report, layout](https://www.haskell.org/onlinereport/haskell2010/haskellch2.html)) and whose last statement must be an expression that gives the block's value ([report, expressions](https://www.haskell.org/onlinereport/haskell2010/haskellch3.html)). PureScript is the same ([syntax](https://github.com/purescript/documentation/blob/master/language/Syntax.md)). It is the inventory's guess (G11) and what all eight round-two runs wrote.
- Costs: two block forms. A plain value at the end needs `pure(v)`; in the experiment three runs marked as a guess whether `pure` works in an optional block (ADR 0007). In Paren a bare `{` now opens either a pure block or a record literal: `{ n }` is a block returning `n` or a record with field `n`.
- How to pay: a rule for the bare brace (see decision 6), or 3B.
- Rules: passes, once the brace rule is stated.

### 3B. One block, `do { }`, for pure and effectful code alike

```text
// Paren
pub fn main(start: Start) = do {
  text <- FileSystem.read(start.path)
  let n = Lines.count(text)
  Console.print(Int.toText(n))
}
fn half(n: Int): Int = do { let h = n / 2; h }

-- Curry
pub main start = do { ... }                   -- as 3A
half n = do { let h = n / 2; h }
```

- Optimises: one block form in both syntaxes, and no brace ambiguity, since a block always starts `do {` and a record never does. A block with no `<-` has the type of its last line, whatever that is, so nothing new is needed in the checker *(inference from Haskell's translation of `do`, where a block of `let`s and a final expression is that expression)*.
- Costs: `do` on pure code reads oddly, and to a TypeScript reader `do` starts a loop. Curry loses `let ... in`.
- How to pay: `let ... in` and a bare-brace block can each be accepted and printed back as `do { }` by the formatter, at the cost of R3 for files that used them; or they are errors with a fix.
- Rules: passes.

### 3C. Bare braces in Paren, `do { }` in Curry

```text
// Paren
pub fn main(start: Start) = {
  text <- FileSystem.read(start.path)
  Console.print(Int.toText(Lines.count(text)))
}

-- Curry
pub main start = do {
  text <- FileSystem.read start.path
  Console.print (Int.toText (Lines.count text))
}
```

- Optimises: what TypeScript, Rust, Gleam and Scala writers expect a body to look like. In Rust and Gleam a `{ }` block's value is its final expression ([Rust blocks](https://doc.rust-lang.org/reference/expressions/block-expr.html), [Gleam tour](https://tour.gleam.run/everything/)).
- Costs: the brace ambiguity of 3A on every function body. Roc has it and resolves it by making `{ birds }` a block and requiring `{ birds, }` for the one-field record ([tutorial](https://www.roc-lang.org/tutorial)). JavaScript has it too: an arrow function returning an object literal needs parentheses *(memory)*.
- How to pay: Roc's rule, or no field shorthand (decision 6B), or records that cannot be written with one shorthand field.
- Rules: passes; the converter adds and removes `do`.

### 3D. The last line is a value, not a step

```text
// Paren
fn countFile(path: String) = do {
  text <- FileSystem.read(path)
  Lines.count(text)                           // the block is Effect<Int, NotFound, FileSystem>
}
pub fn main(start: Start) = do {
  n <- countFile(start.path)
  (<- Console.print(Int.toText(n)))           // ending on a step needs the nested-step form
}

-- Curry
countFile path = do {
  text <- FileSystem.read path
  Lines.count text
}
```

- Optimises: no `pure`, so the double wrap and the "does `pure` work here" guess of ADR 0007's evidence cannot happen. Scala's `for ... yield e` works this way ([for comprehensions](https://docs.scala-lang.org/tour/for-comprehensions.html)).
- Costs: a block that ends on a step, which is most of them, needs `(<- step)` on its last line. A Haskell writer's closing `pure x` produces an effect inside an effect.
- How to pay: a final line that is already a value of the block's own effect type is taken as a step. That is a rule decided by types, which costs a clear error when the two readings differ; or a closing `pure(x)` is a warning with a fix.
- Rules: R4 strained in Curry.

Sub-questions for any option: whether `let name = value` is the pure binding inside a block in both syntaxes; whether an unnamed step whose value is not `Unit` is an error (so a dropped result is written `_ <- step`); and whether a pattern may stand left of `<-`.

## 4. Type declarations: sum types, records, aliases

The glossary fixes two facts: a sum type is declared and named, and two records with the same fields are the same type. So `type Stats = { ... }` can only ever name an existing type. Fragments use V2 and a `Source` sum type (read standard input when no path is given).

### 4A. Braced cases in Paren; `=` and `|` in Curry; `type alias` in Curry

```text
// Paren
pub type Source {
  Stdin
  File(path: String)
}
pub type Stats = { lines: Int, blank: Int }

-- Curry
pub type Source
  = Stdin
  | File String
pub type alias Stats = { lines : Int, blank : Int }
```

- Optimises: each audience's habit; these are the round-two guides' forms. Curry's is Elm's `type User = Regular String Int` and `type alias` ([custom types](https://guide.elm-lang.org/types/custom_types.html), [aliases](https://guide.elm-lang.org/types/type_aliases.html)).
- Costs: Paren names a case's fields and Curry does not, so converting Paren to Curry drops `path` and the two cannot give one runtime form (decision 5 has the ways out). A line starting with `|` is not on R2's list; the Curry guide added it without an ADR. `alias` is a second keyword that says nothing the `=` and the record braces do not already say.
- Rules: R2 needs `|` added to the continuation list. R3 fails until Curry can name fields.

### 4B. Braced cases in both

```text
// Paren
pub type Source {
  Stdin
  File(path: String)
}
pub type Stats = { lines: Int, blank: Int }

-- Curry
pub type Source {
  Stdin
  File (path : String)
}
pub type Stats = { lines : Int, blank : Int }
```

- Optimises: ADR 0008's shared-spelling rule, and no `|` anywhere, which ADR 0004 calls a false friend of TypeScript's union. Cases are separated by line ends or commas. `type Name { }` always makes a new type and `type Name = ...` always names an existing one.
- Costs: a Haskell or Elm writer's `type Source = Stdin | File String` is refused.
- How to pay: that form is an error whose fix is the braced form.
- Rules: R4 strained in Curry.
- Who chose it: Gleam `pub type Person { Person(name: String) }` and `pub type Number = Int` ([tour](https://tour.gleam.run/everything/)); Rust `enum Animal { Dog(String, f64), Cat { name: String } }` ([enumerations](https://doc.rust-lang.org/reference/items/enumerations.html)); Koka's grammar allows braces though its tour uses layout ([spec](https://raw.githubusercontent.com/koka-lang/koka/master/doc/spec/spec.kk.md)).

### 4C. `=` and `|` in both

```text
// Paren
pub type Source = Stdin | File(path: String)
pub type Stats = { lines: Int, blank: Int }

-- Curry
pub type Source = Stdin | File (path : String)
pub type Stats = { lines : Int, blank : Int }
```

- Optimises: one declaration form for everything, and the shape Haskell, Elm, PureScript and OCaml share ([PureScript types](https://raw.githubusercontent.com/purescript/documentation/master/language/Types.md), [OCaml](https://ocaml.org/manual/5.3/typedecl.html)).
- Costs: to a TypeScript reader `A | B` is a union of existing types ([narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)), and ADR 0007 lists "`|` between types" among the TypeScript constructs Pynkie lacks. `type T = A` is ambiguous between a new type with one case `A` and a name for an existing type `A`. A long list needs line-start `|`.
- How to pay: a one-case sum type needs a distinct mark, or a leading `|`.
- Rules: R2 needs `|` on the list. R4 strained in Paren: it guesses, but guesses the wrong meaning.

### 4D. Two keywords: one for a new type, one for a name

```text
// Paren
pub data Source { Stdin, File(path: String) }
pub type Stats = { lines: Int, blank: Int }

-- Curry
pub data Source { Stdin, File (path : String) }
pub type Stats = { lines : Int, blank : Int }
```

- Optimises: the keyword says which kind of declaration it is before the reader reaches `=` or `{`. Haskell and PureScript split `data` from `type` this way ([report](https://www.haskell.org/onlinereport/haskell2010/haskellch4.html)); Scala 3 uses `enum` and `type` ([ADTs](https://docs.scala-lang.org/scala3/reference/enums/adts.html)).
- Costs: one more reserved word. `enum`, the word TypeScript and Rust writers would guess, is on the glossary's avoid list for a sum type.
- Rules: passes. The case syntax inside is 4B's or 4C's.

Not offered: a keyword for a wrapper type. ADR 0011's wrapper is a sum type with one case in every option above.

## 5. Failure cases, and how Curry names a case's fields

This applies to the cases of a sum type as much as to failure cases. The constraint: both syntax versions must compile to identical JavaScript, so a case's fields must have the same runtime names from either file. The runtime form itself is undecided (inventory A13).

### 5A. Fields are always named; Curry writes `(name : Type)`

```text
// Paren
failure NotFound(path: String)
... NotFound(path) -> fail(Exit(1, "..."))

-- Curry
failure NotFound (path : String)
... NotFound path -> fail (Exit 1 "...")
```

- Optimises: one runtime form with real names, which is what a TypeScript consumer of the `.d.ts` sees and what ADR 0014's `Exit(code, message)` already reads like. Construction and patterns stay positional in both syntaxes. This is the inventory's guess (G4).
- Costs: a Haskell or Elm writer's `failure NotFound String` is refused; the round-two Curry guide taught exactly that.
- How to pay: the error's fix inserts a name taken from the type (`string`) for the writer to improve.
- Rules: R4 strained in Curry.
- Who chose it: Gleam's labelled fields ([tour](https://tour.gleam.run/everything/)), Koka's `Node(color: color, left: tree, ...)` ([tour](https://raw.githubusercontent.com/koka-lang/koka/master/doc/spec/tour.kk.md)), Scala's `case Some(x: T)` ([ADTs](https://docs.scala-lang.org/scala3/reference/enums/adts.html)).

### 5B. Names are optional in both

```text
// Paren
failure NotFound(path: String)        // or: failure NotFound(String)

-- Curry
failure NotFound (path : String)      -- or: failure NotFound String
```

- Optimises: both habits are accepted, and conversion is exact because a name is kept when written and absent when not.
- Costs: two runtime shapes, one with names and one with positions, and an exported `.d.ts` with fields called by number. A convention is needed for which to use.
- How to pay: the publish check (ADR 0011) can require names on the cases of exported types, as it requires annotations.
- Rules: passes.
- Who chose it: Rust's tuple and struct variants ([enumerations](https://doc.rust-lang.org/reference/items/enumerations.html)); OCaml's `Br of 'a * 'a tree` beside `RGB of {r : int; ...}` ([type definitions](https://ocaml.org/manual/5.3/typedecl.html)); Gleam, where positional fields are also allowed.

### 5C. A case holds at most one value; several fields are a record

```text
// Paren
failure NotFound({ path: String })
... NotFound(e) -> fail(Exit({ code: 1, message: "linecount: no such file: ${e.path}" }))

-- Curry
failure NotFound { path : String }
... NotFound e -> fail (Exit { code: 1, message: "linecount: no such file: ${e.path}" })
```

- Optimises: field names are record field names, which both syntaxes already spell the same way, so there is nothing new to convert and one obvious runtime form.
- Costs: construction is no longer positional, and ADR 0014's `Exit(code, message)` would be written with a record. More braces at every use.
- How to pay: field shorthand (decision 6A) shortens construction to `NotFound({ path })`.
- Rules: passes.
- Who chose it: Elm, whose guide notes a variant may carry a record ([custom types](https://guide.elm-lang.org/types/custom_types.html)); Haskell's record syntax `con { f :: T }` ([report](https://www.haskell.org/onlinereport/haskell2010/haskellch4.html)); OCaml's inline records.

### 5D. Positional only, in both

```text
// Paren
failure NotFound(String)

-- Curry
failure NotFound String
```

- Optimises: the smallest declaration, the Elm and Haskell default, and the round-two Curry guide as written.
- Costs: no names for a TypeScript consumer, for hover, or for the failure report of ADR 0014. A case with two `String` fields is told apart only by order.
- How to pay: a doc comment per field, which tools would have to parse.
- Rules: passes. R4 strained in Paren, where `(path: String)` is the reflex.

Sub-questions: whether the keyword is `failure` (the glossary's word; `error` is on its avoid list); and whether several cases may share one declaration, such as `failure { NoPath, NotFound(path: String) }`.

## 6. Record literals

ADR 0008 already writes `c with { address with { city } }` and `provide { fs: realFs }`, so a colon between field and value and a shorthand for a field named like its variable both appear in a decided form. Fragments use V2.

### 6A. Colon, commas, and field shorthand

```text
// Paren
{ lines: List.length(all), blank }
provide { FileSystem: nodeFs }

-- Curry
{ lines: List.length all, blank }
provide { FileSystem: nodeFs }
```

- Optimises: identical in both syntaxes, and identical to what ADR 0008's `with` and `provide` show. It is the TypeScript form, shorthand included ([object initialiser](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Object_initializer)), and PureScript's ([records](https://raw.githubusercontent.com/purescript/documentation/master/language/Records.md)) and Roc's.
- Costs: with shorthand, `{ blank }` is a record or a block wherever a bare brace can open a block (3A, 3C). In Curry, `:` also marks an annotation, so `{ x: 1 }` and `{ x : Int }` differ only in what follows the colon.
- How to pay: 3B removes the bare-brace block; otherwise Roc's rule that the one-field shorthand record needs a trailing comma.
- Rules: passes, given a brace rule.

### 6B. Colon and commas, no shorthand

```text
// Paren
{ lines: List.length(all), blank: blank }

-- Curry
{ lines: List.length all, blank: blank }
```

- Optimises: `{ name }` can only be a block, so the ambiguity is gone without touching decision 3. Elm has no shorthand ([core language](https://guide.elm-lang.org/core_language.html)).
- Costs: `with { address with { city } }` in ADR 0008 uses shorthand, so either `with` keeps it alone or that example is amended. TypeScript writers use shorthand constantly.
- Rules: passes.

### 6C. `=` between field and value

```text
// Paren
{ lines = List.length(all), blank = blank }

-- Curry
{ lines = List.length all, blank = blank }
```

- Optimises: a record value and a record type never look alike. Elm `{ first = "John", last = "Hobson", age = 81 }`, Haskell `C1 {f1 = 3}`, OCaml `{num=1; denom=3}` ([Elm](https://guide.elm-lang.org/core_language.html), [report](https://www.haskell.org/onlinereport/haskell2010/haskellch3.html), [OCaml](https://ocaml.org/manual/5.3/coreexamples.html)).
- Costs: it contradicts the spelling ADR 0008 fixed for `with` and `provide`, which would need amending, and it is not what a TypeScript writer guesses.
- Rules: R4 strained in Paren.

Sub-questions: whether a trailing comma is allowed and printed by the formatter; whether `{}` is the empty record, `Unit`, or neither; and the round-two Curry guide's "`.x` alone is the function that reads field `x`", which ADR 0008 already spells `_.x`.

## 7. String literals, escapes and interpolation

### 7A. Double quotes with `${ }` in both

```text
// Paren
fail(Exit(1, "linecount: no such file: ${path}"))

-- Curry
fail (Exit 1 "linecount: no such file: ${path}")
```

- Optimises: one string form, the same in both syntaxes. It is the inventory's guess (G16) and the guides' spelling; seven of the eight round-two outputs used it and none used a joining operator. Roc has exactly this: `"${greeting} there"` ([tutorial](https://www.roc-lang.org/tutorial)).
- Costs: in TypeScript `"${x}"` is not interpolation, since that needs backticks ([lexical grammar](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Lexical_grammar)), so a TypeScript writer may reach for backticks, and a literal `${` needs an escape. The lexer must follow nested braces and quotes inside `${ }`.
- How to pay: backticks get an entry in ADR 0007's table; or only a name or a field path is allowed inside `${ }`, as Rust allows only bare identifiers inside `{}` ([std::fmt](https://doc.rust-lang.org/std/fmt/)).
- Rules: passes.

### 7B. Backticks interpolate; double quotes never do

```text
// Paren
fail(Exit(1, `linecount: no such file: ${path}`))

-- Curry
fail (Exit 1 `linecount: no such file: ${path}`)
```

- Optimises: exactly TypeScript. A `$` in a plain string is only a `$`.
- Costs: two string forms. Backticks are awkward to quote in Markdown, where agents and documentation write code *(inference)*. Haskell has no interpolation at all, so the form is new to a Curry writer either way.
- Rules: passes.

### 7C. No interpolation: join strings with an operator

```text
// Paren
fail(Exit(1, "linecount: no such file: " ++ path))

-- Curry
fail (Exit 1 ("linecount: no such file: " ++ path))
```

- Optimises: the smallest lexer and nothing to decide about what may be interpolated. Elm uses `++` ([core language](https://guide.elm-lang.org/core_language.html)) and Gleam `<>` ([tour](https://tour.gleam.run/everything/)); the Haskell report, PureScript's syntax page and OCaml's lexical reference describe no interpolation.
- Costs: every message is assembled by hand, and both guides already taught `${ }` without a run stumbling on it.
- How to pay: a library formatting function.
- Rules: passes. R4: a TypeScript writer will try `${ }`.

### 7D. A prefix marks an interpolated string

```text
// Paren
fail(Exit(1, s"linecount: no such file: ${path}"))

-- Curry
fail (Exit 1 s"linecount: no such file: ${path}")
```

- Optimises: plain strings stay plain and interpolation is opted into, with one quote character. Scala's `s"$name is $age years old"` and `${2 + 2}` ([string interpolation](https://docs.scala-lang.org/scala3/book/string-interpolation.html)).
- Costs: neither audience guesses the prefix, and forgetting it prints `${path}` literally with no error.
- How to pay: a warning for `${` inside an unprefixed string.
- Rules: R4 strained in both.

Sub-questions for any option:

- **What may be interpolated.** Only a `String`, as in Roc, where operands must be strings; or any type with `Show`, which makes `show` implicit. The baseline writes `Int.toText(...)` because nothing decides this.
- **Escapes.** `\n`, `\t`, `\\`, `\"` and `\u{1F600}`, the form Rust and Gleam use ([Rust tokens](https://doc.rust-lang.org/reference/tokens.html)); or also JavaScript's `\xNN` and four-digit `\uNNNN`, which a TypeScript writer knows but which can spell half of a surrogate pair. Koka's draft spec has `\x`, `\u` and `\U` forms.
- **Line ends inside a string.** R2 suspends line ends for brackets, not for quotes. If a `"` string may not cross a line end, an unclosed quote is reported on its own line and cannot swallow the file; multi-line text then needs its own form. Elm, PureScript and Scala use `"""` ([Elm syntax](https://raw.githubusercontent.com/elm/elm-lang.org/master/pages/docs/syntax.elm)); Gleam and PureScript let `"` span lines; Roc prefixes each line with `\\` ([all syntax](https://www.roc-lang.org/examples/AllSyntax/README)).
- **Raw strings.** Rust and Koka write `r#"..."#`; OCaml `{|...|}` ([lexical conventions](https://ocaml.org/manual/5.3/lex.html)); PureScript's `"""` does no escape processing.

## 8. Comments and doc comments

### 8A. `//` in Paren, `--` in Curry

```text
// Paren
/// The number of lines in `text`, counted as ADR 0012 defines a line.
pub fn count(text: String): Int = ...       // a trailing comment

-- Curry
-- | The number of lines in `text`, counted as ADR 0012 defines a line.
pub count : String -> Int                   -- a trailing comment
```

- Optimises: each audience's reflex. This is the inventory's guess (G1) and the guides' spelling.
- Costs: finding X4. The one thing the two lexers disagree on is which two characters start a comment, and an operator spelt with the other syntax's marker cannot be converted. Doc comments need a pairing too (`///` with `-- |`).
- How to pay: `//` and `--` are both refused as operator names in both syntaxes.
- Rules: R3 passes only with that payment.
- Who chose it: `//` is TypeScript, Rust, Gleam, Koka and Scala; `--` is Elm, Haskell and PureScript (pages below).

### 8B. `//` in both, `///` for documentation

```text
// Paren
/// The number of lines in `text`.
pub fn count(text: String): Int = ...

// Curry
/// The number of lines in `text`.
pub count : String -> Int
```

- Optimises: ADR 0008's shared-spelling rule. A comment converts by copying it. `///` is Rust's and Gleam's documentation comment ([Rust comments](https://doc.rust-lang.org/reference/comments.html), [Gleam tour](https://tour.gleam.run/everything/)).
- Costs: a Haskell writer's `--` is refused, or worse, parses as an operator.
- How to pay: `--` is refused as an operator name, so the error can say "comments are `//`".
- Rules: R4 strained in Curry.

### 8C. `--` in both, `-- |` for documentation

```text
-- Paren
-- | The number of lines in `text`.
pub fn count(text: String): Int = ...

-- Curry
-- | The number of lines in `text`.
pub count : String -> Int
```

- Optimises: the shared-spelling rule, on the side of Haskell ([Haddock](https://haskell-haddock.readthedocs.io/latest/markup.html)), Elm and PureScript, where every documentation line needs the `|` ([syntax](https://raw.githubusercontent.com/purescript/documentation/master/language/Syntax.md)).
- Costs: a TypeScript writer's `//` is refused, and `--` reads as a decrement.
- Rules: R4 strained in Paren.

### 8D. `#` in both, `##` for documentation

```text
# The number of lines in `text`.
```

- Optimises: one marker that belongs to neither audience, so neither is favoured (ADR 0008's argument for the names Paren and Curry), and no clash with an arithmetic operator.
- Costs: both audiences guess wrong. PureScript uses `#` for its pipe.
- Rules: R4 strained in both.
- Who chose it: Roc, `#` and `##` ([tutorial](https://www.roc-lang.org/tutorial)).

Sub-questions for any option:

- **Block comments.** None at all, as in Gleam ([Gleam for Elm users](https://gleam.run/cheatsheets/gleam-for-elm-users/)): every comment ends at its line end, which fits R2 and means an unclosed comment cannot swallow a file. Or `/* */` and `{- -}`, which nest in Rust, Scala, Elm and Haskell. No round-two output wrote a block comment.
- **TSDoc.** TypeScript's documentation comment is `/** */` ([JSDoc reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html)). Whatever the source spelling, the compiler can write documentation into the emitted `.d.ts` in that form so a TypeScript editor shows it *(inference)*.
- **Module documentation.** A module has no header (ADR 0011), so a comment about the whole module needs its own marker. Gleam uses `////` and Rust `//!`.

## 9. The pipe: its spelling, and whether it is built in

ADR 0008 says a pipe "fills the last argument" and that a line may start with one. One fact shapes every option: in Paren, a call with fewer arguments than the function declares is an error (ADR 0008). So `x |> List.filter(f)` cannot be an ordinary operator applied to `List.filter(f)` in Paren, though `x |> List.filter f` can be exactly that in Curry. Fragments use V1 with a named predicate.

### 9A. A built-in form in both syntaxes

```text
// Paren
String.lines(text) |> List.filter(isCounted) |> List.length     // means List.length(List.filter(isCounted, lines))

-- Curry
String.lines text |> List.filter isCounted |> List.length
```

- Optimises: the spelling the guides taught and all eight round-two runs used. The two syntaxes read alike, and the compiler emits a direct call with nothing allocated.
- Costs: in Paren `List.filter(isCounted)` means one thing after a pipe and is an error anywhere else. The pipe is not a function, so it cannot be passed or sectioned. It is one thing the standard library can do that a program cannot, which is the reason ADR 0008 gave for refusing a fixed operator set.
- How to pay: the rule is stated as syntax: if the right side is a call, the left side becomes its last argument; otherwise the right side is applied to the left.
- Rules: passes.
- Who chose it: Gleam, whose `|>` is part of the language and fills the first argument, with `string.append("3", _)` to aim elsewhere ([tour](https://tour.gleam.run/everything/)); Roc, also first argument ([tutorial](https://www.roc-lang.org/tutorial/)).

### 9B. An ordinary operator defined in the standard library

```text
// Paren
String.lines(text) |> List.filter(isCounted, _) |> List.length

-- Curry
String.lines text |> List.filter isCounted |> List.length
```

- Optimises: no special form. `|>` is an alias of a named function under ADR 0008's own operator rule, so it can be searched for, passed, and joined by `<|` or a composition operator that a program could equally define. `f(a)` keeps one meaning in Paren.
- Costs: every Paren stage that takes another argument carries `, _`. A TypeScript writer will leave it off.
- How to pay: ADR 0008 already makes that an error that suggests the holes, and already has the formatter print holes in Paren. The optimiser must inline the operator to keep the direct call *(inference)*.
- Rules: passes. R4: the error does the teaching in Paren.
- Who chose it: Elm, `infix left 0 (|>) = apR` in its core library ([Basics.elm](https://raw.githubusercontent.com/elm/core/master/src/Basics.elm)), though Elm programs cannot define operators since 0.19 ([upgrade notes](https://raw.githubusercontent.com/elm/compiler/main/docs/upgrade-instructions/0.19.0.md)); OCaml, `external ( |> ) : 'a -> ('a -> 'b) -> 'b` ([stdlib.mli](https://raw.githubusercontent.com/ocaml/ocaml/trunk/stdlib/stdlib.mli)); Haskell's `&`, `infixl 1` ([Data.Function](https://hackage-content.haskell.org/package/base-4.22.1.0/docs/Data-Function.html)); PureScript, `infixl 1 applyFlipped as #` ([Data.Function](https://raw.githubusercontent.com/purescript/purescript-prelude/master/src/Data/Function.purs)), which is the alias-of-a-named-function rule ADR 0008 adopted.

### 9C. A library operator, and a property any operator may declare

```text
// Paren
String.lines(text) |> List.filter(isCounted) |> List.length

-- Curry
String.lines text |> List.filter isCounted |> List.length

// the operator's definition, spelling undecided
operator |> = Function.pipe, fills last
```

- Optimises: Paren reads as in 9A and the pipe is still an ordinary, searchable alias as in 9B. The elision is a declared property of an operator ("a Paren call on my right may omit its last argument"), so a program's own pipe-like operator, such as one that maps over an effect, can have it too. Nothing is reserved to the standard library.
- Costs: a new idea in operator definitions, which have no syntax yet, and a Paren reader must know which operators carry the property.
- How to pay: the formatter can print the omitted `_` on request, and the type-at-position query shows the full call.
- Rules: passes.
- Who chose it: none found.

### 9D. No pipe operator: a dot fills the last argument

```text
// Paren
String.lines(text).List.filter(isCounted).List.length()

-- Curry
(String.lines text).List.filter isCounted .List.length
```

- Optimises: the chain a TypeScript writer types by reflex. Koka's `s.encode(3)` is `encode(s,3)` ([book](https://koka-lang.github.io/koka/doc/book.html)); Scala has a `pipe` method ([ChainingOps](https://www.scala-lang.org/api/current/scala/util/ChainingOps.html)); Rust chains methods and has no pipe ([operators](https://doc.rust-lang.org/reference/expressions/operator-expr.html)).
- Costs: the dot would mean field access, module qualification and piping. Imports are qualified by default (ADR 0011), so every stage carries its module name after the dot. Curry has no natural form. ADR 0008's "a line may start with a pipe" would have nothing to refer to.
- Rules: R4 strained in Curry. Listed for completeness; the qualified names make it read badly here.

Spelling, for 9A to 9C: `|>` is Elm's, OCaml's, Gleam's and Roc's. `#` (PureScript) and `&` (Haskell) are the alternatives, each known to one community. TypeScript has no pipe; the TC39 proposal is at stage 2 with a different design ([proposal](https://raw.githubusercontent.com/tc39/proposal-pipeline-operator/main/README.md)), so a TypeScript writer has no habit to break.

## 10. Pattern matching

`handle { NotFound(_) -> ... }` in ADR 0008 already fixes what an arm looks like. Open: the head, and guards. Fragments use V3.

### 10A. `match x { }` in Paren, `case x of { }` in Curry

```text
// Paren
match List.head(start.args) {
  Some(path) if path != "-" -> countFile(path)
  Some(_) -> countStdin()
  None -> fail(Exit(2, "usage: linecount <file>"))
}

-- Curry
case List.head start.args of {
  Some path | path != "-" -> countFile path
  Some _ -> countStdin
  None -> fail (Exit 2 "usage: linecount <file>")
}
```

- Optimises: each audience's habit; the round-two guides' forms. `case e of { p | g -> e ; ... }` with braces is legal Haskell ([report](https://www.haskell.org/onlinereport/haskell2010/haskellch3.html)).
- Costs: two heads and two guard spellings for one construct, beside a `handle` that is spelt the same in both. Finding X2: `match`, `case` and `of` are all reserved in both syntaxes. Curry's `|` guard sits beside `|>`.
- Rules: passes, given X2.

### 10B. `match x { }` in both, guards with `if`

```text
// Paren
match List.head(start.args) {
  Some(path) if path != "-" -> countFile(path)
  ...
}

-- Curry
match List.head start.args {
  Some path if path != "-" -> countFile path
  ...
}
```

- Optimises: ADR 0008's shared-spelling rule; one keyword, and arms identical to `handle`'s.
- Costs: a Haskell writer's `case ... of` is refused.
- How to pay: an error with the fix.
- Rules: R4 strained in Curry.
- Who chose it: Rust `Some(x) if x < 10 => e` ([match](https://doc.rust-lang.org/reference/expressions/match-expr.html)); Roc, which moved to `match color { ... }` ([tutorial](https://www.roc-lang.org/tutorial/); the earlier `when ... is` is *(memory)*); Koka; OCaml's `match ... with` and `when` ([expressions](https://ocaml.org/manual/5.3/expr.html)). Gleam writes the same shape with the word `case` ([tour](https://tour.gleam.run/everything/)).

### 10C. Postfix `match`, like `handle`

```text
// Paren
List.head(start.args) match {
  Some(path) -> countFile(path)
  None -> fail(Exit(2, "usage: linecount <file>"))
}

-- Curry
List.head start.args match {
  Some path -> countFile path
  None -> fail (Exit 2 "usage: linecount <file>")
}
```

- Optimises: one shape for the three forms that take arms or a record after a value: `with`, `handle` and `match`. A match can end a pipeline, and a line starting with `match` continues the statement as `handle` does.
- Costs: `match` joins R2's list of line-start keywords, which amends ADR 0008. A reader meets the keyword after the value.
- Rules: R2 needs the amendment. R4 strained in both, less so for Scala readers.
- Who chose it: Scala 3, `x match { case ... }` ([control structures](https://docs.scala-lang.org/scala3/book/control-structures.html)).

### 10D. `case x of { }` in both

```text
// Paren
case List.head(start.args) of {
  Some(path) -> countFile(path)
  None -> fail(Exit(2, "usage: linecount <file>"))
}

-- Curry
case List.head start.args of { ... }
```

- Optimises: shared spelling on the side of Haskell, Elm and PureScript ([Elm](https://guide.elm-lang.org/types/pattern_matching.html)). `case` is also the word in TypeScript's `switch`, the nearest thing TypeScript has ([narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)).
- Costs: two keywords where one would do, and `of` is a common name to reserve.
- Rules: passes.

Sub-questions: whether arms are separated by line ends alone or also by commas (finding X3 decides whether a line end inside the braces counts); whether Curry may define a function by several equations with patterns, as Haskell does. Paren has no such form, so a file using it would not convert back to itself unless Paren gains one.

## 11. The placeholder hole

ADR 0007's hole is a placeholder the compiler reports on and a release build refuses. ADR 0008 uses `_` for an open argument and makes a lone `_` an error. The inventory (C10) notes that both are called "a hole". Fragments leave the file-reading step unwritten.

### 11A. `?`, optionally named

```text
// Paren
text <- ?readText
Console.print(Int.toText(Lines.count(text)))

-- Curry
text <- ?readText
Console.print (Int.toText (Lines.count text))
```

- Optimises: a mark that cannot be mistaken for a name, the same in both syntaxes. The name lets the compiler's report and a later edit refer to one hole among several.
- Costs: `?` was the sequencing mark ADR 0008 turned down for Paren, and TypeScript uses it for optional chaining; neither is in Pynkie, so the cost is only a reader's first glance.
- Rules: passes. A Haskell writer's `_name` needs an error pointing here.
- Who chose it: PureScript, `?foo`, where a bare `?` is not allowed ([differences from Haskell](https://raw.githubusercontent.com/purescript/documentation/master/language/Differences-from-Haskell.md)); Idris, `?greeting` ([tutorial](https://idris2.readthedocs.io/en/latest/tutorial/typesfuns.html)).

### 11B. `_name`: an underscore followed by a name

```text
// Paren
text <- _readText

-- Curry
text <- _readText
```

- Optimises: the Haskell guess. GHC reports `_` and `_name` with the expected type and the values that fit ([typed holes](https://ghc.gitlab.haskell.org/ghc/doc/users_guide/exts/typed_holes.html)), which is the report ADR 0007 describes.
- Costs: `_` alone makes a function (ADR 0008) and `_x` is a placeholder, two meanings one character apart. In TypeScript, Rust and Haskell patterns a leading underscore means "unused", so `_path` in an expression will be written by accident.
- How to pay: none found that keeps the spelling.
- Rules: passes on paper; the confusion C10 names stays.

### 11C. A word: `todo`

```text
// Paren
text <- todo("read the file or standard input")

-- Curry
text <- todo "read the file or standard input"
```

- Optimises: the guess of anyone who knows Rust or Gleam, and it carries a reason that the crash report of a development build can print. It sits beside `dbg`, which ADR 0014 already has a release build refuse.
- Costs: `todo` is a name programs want for their own use if it is reserved.
- How to pay: make it an ordinary standard-library name the compiler recognises, as with `dbg`, not a keyword.
- Rules: passes.
- Who chose it: Gleam `todo`, a warning at compile time and a crash when run ([tour](https://tour.gleam.run/everything/)); Rust `todo!()` ([std](https://doc.rust-lang.org/std/macro.todo.html)); Elm `Debug.todo`, unavailable with `--optimize` ([Debug.elm](https://raw.githubusercontent.com/elm/core/master/src/Debug.elm)); Scala `???` ([Predef](https://raw.githubusercontent.com/scala/scala3/main/library/src/scala/Predef.scala)); Lean `sorry` ([reference](https://lean-lang.org/doc/reference/latest/Tactic-Proofs/Tactic-Reference/)).

### 11D. An ellipsis: `...`

```text
// Paren
text <- ...

-- Curry
text <- ...
```

- Optimises: it is what people already write for "not written yet", so a sketch is a program the compiler can check around.
- Costs: documentation uses `...` for "omitted", ADR 0008 included (`handle { NotFound(_) -> ... }`), so an example pasted from a guide compiles with holes in it. In TypeScript `...` is spread. It carries no name or reason.
- How to pay: the release build's refusal catches a pasted example before it ships; `...` could take a name after it.
- Rules: passes.
- Who chose it: Roc, where `...` becomes a crash saying "not implemented" ([all-syntax test](https://raw.githubusercontent.com/roc-lang/roc/main/test/echo/all_syntax_test.roc)).

Naming: whichever spelling is chosen, the glossary could give ADR 0007's form its own word ("placeholder") and keep "hole" for ADR 0008's `_`.

## 12. A closed `Effect`, and whether `main` is annotated

ADR 0006: a written set of failure cases or services is open, meaning "at least these", and "closed is written explicitly, at `main` and on a parameter that must not fail in other ways". ADRs 0003 and 0011 say an application is fully inferred. ADR 0014 adds that the platform declares the type `main` must have. The inventory (C5) records the collision. The samples write a set as the effect-failures prototype did, `[A, B]`; that notation belongs to the types sheet.

The surveyed languages all mark the other side: closed is the plain form and open carries the mark. Koka writes `<exn,filesys|e>` with a tail and `<exn,filesys>` without ([book](https://koka-lang.github.io/koka/doc/book.html)); Roc writes `[Count(U32), Custom(Str), ..]` for open ([tag unions](https://www.roc-lang.org/docs/main/langref/tag-unions/)); OCaml writes ``[> `Off | `On ]`` for open and ``[`Nil | `Cons of 'a * 'a vlist]`` for closed ([polymorphic variants](https://ocaml.org/manual/5.3/polyvariant.html)); PureScript writes `{ language :: String | l }` ([records](https://raw.githubusercontent.com/purescript/documentation/master/language/Records.md)). ADR 0006 chose the opposite default, so no precedent was found for 12A or 12B.

### 12A. A word before the part: `only`

```text
// Paren
pub fn main(start: Start): Effect<Unit, only [Exit], only [Console]> = do { ... }

-- Curry
pub main : Start -> Effect<Unit, only [Exit], only [Console]>
main start = do { ... }
```

- Optimises: it reads as what it means, and each part closes separately, so a parameter can be closed in its failures and open in its services.
- Costs: one more reserved word, and a long annotation on `main`.
- Rules: passes.

### 12B. A mark on the set

```text
// Paren
pub fn main(start: Start): Effect<Unit, [Exit]!, [Console]!> = do { ... }

-- Curry
pub main : Start -> Effect<Unit, [Exit]!, [Console]!>
```

- Optimises: short.
- Costs: nobody guesses it, and `!` means "effectful" in Roc and "not" in TypeScript. If programs may define operators with `!` in them, the mark needs care in the lexer.
- Rules: R4 strained in both.

### 12C. The platform names the closed type

```text
// Paren
pub fn main(start: Start): Cli.Program = do { ... }

-- Curry
pub main : Start -> Cli.Program
main start = do { ... }
```

- Optimises: ADR 0014 already has the platform declare `main`'s type, so the application writes a name and never spells closedness. Roc's command-line platform does this: it declares `main!`'s type itself ([basic-cli](https://raw.githubusercontent.com/roc-lang/basic-cli/main/platform/main.roc)).
- Costs: the platform's author still needs 12A or 12B to write `Program`, and so does anyone closing a parameter. This narrows who meets the spelling; it does not remove it.
- Rules: passes.

### 12D. `main` is checked, not annotated

```text
// Paren
pub fn main(start: Start) = do { ... }      // inferred; the compiler compares it with the platform's type

-- Curry
pub main start = do { ... }
```

- Optimises: ADR 0003 and ADR 0011 hold as written: an application carries no required annotation. The compiler infers `main`'s open type and checks it against the type the platform declares, reporting each unhandled failure case and unprovided service by name.
- Costs: it amends ADR 0006's "closed is written explicitly, at `main`" to "closed is checked at `main`". A reader of `Main` does not see what the program can end in without asking a tool.
- How to pay: the formatter can write the annotation on request (ADR 0007 already has it write inferred annotations onto exported definitions), using 12C's name.
- Rules: passes.
- Who chose it: Haskell requires `main` to have type `IO τ` ([report, modules](https://www.haskell.org/onlinereport/haskell2010/haskellch5.html)); that the annotation may be left off is *(memory)*. Rust's reference states what `main` must return ([crates](https://doc.rust-lang.org/reference/crates-and-source-files.html)), and a Rust `fn` always writes its parameter types.

The two halves separate: 12A or 12B answers "how is closed written", and is needed for parameters whatever happens at `main`; 12C and 12D answer "must `main` carry it".

## 13. What a foreign declaration leaves open: a JavaScript `throw`

ADR 0005 has each declaration say whether a `throw` becomes a typed failure or a crash. ADR 0014 makes a foreign declaration the implementation of a whole service, `foreign js "./fs.node.js" nodeFs: FileSystem`, and writes `mismatch -> BadShape` for a failed boundary check. The line counter's case (inventory A4): a missing file must become `NotFound(path)`, and a permission error must stay a crash.

Under ADR 0014 the declaration points at a JavaScript file written for the service, so some hand-written JavaScript exists in every option. 13A and 13B keep that file to plain calls; they would save the file altogether only if a declaration could also rename an export and fix an argument (`read` is `readFile(path, "utf8")`), which is a further sub-question.

### 13A. Clauses in the declaration that match on the thrown value

```text
// Paren
foreign js "./fs.node.js" nodeFs: FileSystem {
  read(path) throws { code: "ENOENT" } -> NotFound(path)
}

-- Curry
foreign js "./fs.node.js" nodeFs : FileSystem {
  read path throws { code: "ENOENT" } -> NotFound path
}
```

- Optimises: the mapping is in Pynkie, beside the type, where a tool can list it with the trust markers (ADR 0007). Anything no clause matches is a crash, which answers "which throws map" one case at a time.
- Costs: a small pattern language over untyped JavaScript values (a property equal to a literal, perhaps a class name), used nowhere else. A failure field taken from the thrown value, not from an argument, needs its own boundary check.
- How to pay: restrict patterns to property-equals-literal and build failure fields from arguments only; reach for 13B when that is not enough.
- Rules: passes, with the clauses inside braces (finding X5).
- Who chose it: none found in this exact form. ReScript matches a caught JavaScript exception as `JsExn(payload)` with an untyped payload, in code and not in the declaration ([exceptions](https://rescript-lang.org/docs/manual/exception)).

### 13B. The declaration names a Pynkie function that maps the thrown value

```text
// Paren
foreign js "./fs.node.js" nodeFs: FileSystem {
  read throws missing
}
fn missing(path: String, thrown: Thrown): Option<NotFound> =
  match Thrown.text("code", thrown) {
    Some("ENOENT") -> Some(NotFound(path))
    _ -> None                                 // None: it stays a crash
  }

-- Curry
foreign js "./fs.node.js" nodeFs : FileSystem {
  read throws missing
}
missing path thrown =
  case Thrown.text "code" thrown of {
    Some "ENOENT" -> Some (NotFound path)
    _ -> None
  }
```

- Optimises: no new pattern language. The mapping is ordinary code that can be tested, and it has the call's arguments.
- Costs: an opaque `Thrown` type and a small library to read it. Reading a property of a JavaScript value can run a getter, so calling these readers pure is a claim the compiler cannot check.
- How to pay: the readers carry a trust marker, or the runtime copies the standard error fields (`name`, `message`, `code`) into a plain record before Pynkie code sees them.
- Rules: passes.
- Who chose it: the Effect library for TypeScript, where `Effect.try` and `tryPromise` take a `catch` function from the thrown value to a typed error, and without one the error is `UnknownException` ([creating effects](https://effect.website/docs/getting-started/creating-effects/)).

### 13C. No mapping in Pynkie: the JavaScript file returns failure values, and any `throw` is a crash

```text
// Paren
foreign js "./fs.node.js" nodeFs: FileSystem

-- Curry
foreign js "./fs.node.js" nodeFs : FileSystem
```

```js
// fs.node.js: a sketch; how JavaScript builds a failure value is undecided (inventory A13)
export const read = (path) =>
  readFile(path, "utf8").catch((e) => (e.code === "ENOENT" ? failure("NotFound", { path }) : Promise.reject(e)))
```

- Optimises: nothing to add to the declaration beyond what ADR 0014 wrote. The file that knows Node's error codes is the file that handles them.
- Costs: failure values are built in untyped JavaScript, so their runtime form becomes something authors write by hand and the boundary must check. Every binding needs a JavaScript file, so ADR 0005's binding generator must emit JavaScript as well as declarations. ADR 0005's "says whether a `throw` becomes a typed failure or a crash" is answered "always a crash", which amends it.
- How to pay: the runtime exports a small constructor for failure values, and a returned failure is checked against the service's declared cases like any other value.
- Rules: passes.
- Who chose it: Elm goes further and allows no direct call, only messages through ports ([ports](https://guide.elm-lang.org/interop/ports.html)). Gleam's externals page gives `@external(javascript, "./project_ffi.mjs", "reverse_list")` and says nothing found about thrown exceptions beyond a warning about runtime errors ([externals](https://gleam.run/documentation/externals/)).

### 13D. A flag: every `throw` from this function becomes one declared case

```text
// Paren
failure Thrown(value: Foreign)
foreign js "./fs.node.js" nodeFs: FileSystem {
  read throws Thrown
}
// refined in Pynkie, once, where the service is wrapped:
FileSystem.read(path) handle {
  Thrown(e) -> if Foreign.text("code", e) == Some("ENOENT") { fail(NotFound(path)) } else { crash(e) }
}

-- Curry
failure Thrown (value : Foreign)
foreign js "./fs.node.js" nodeFs : FileSystem {
  read throws Thrown
}
```

- Optimises: the smallest thing a declaration can say, and one the binding generator can emit for every function without knowing anything about it.
- Costs: the service's type carries a case that means "anything", and telling a missing file from a refused one moves into Pynkie code that every such service repeats. Turning the rest back into a crash needs an explicit crash form.
- How to pay: a second service declared in Pynkie wraps the raw one and exposes `NotFound`; 13A or 13B can be added later as sugar over this.
- Rules: passes.
- Who chose it: Rust's wasm-bindgen, where `#[wasm_bindgen(catch)]` makes an imported function return `Result<(), JsValue>` ([catch](https://wasm-bindgen.github.io/wasm-bindgen/reference/attributes/on-js-imports/catch.html)); PureScript, `try :: Effect a -> Effect (Either Error a)` ([Effect.Exception](https://raw.githubusercontent.com/purescript/purescript-exceptions/master/src/Effect/Exception.purs)); Scala.js, which wraps a thrown value in `js.JavaScriptException` ([exceptions](https://www.scala-js.org/doc/interoperability/exceptions.html)).

Other parts of a foreign declaration that ADR 0014 leaves open, each a sub-question:

- **Where clauses sit (finding X5).** Inside braces after the declaration, as above; or `throws` and `mismatch` join R2's line-start keywords, which amends ADR 0008; or as marks before the declaration, the way Gleam's `@external` and wasm-bindgen's attribute sit.
- **Export names and fixed arguments.** Whether a service field must have the JavaScript export's name, or a clause can rename it and fix arguments.
- **Promises.** Whether a JavaScript function that returns a promise needs a mark, or any field of `Effect` type accepts either. A rejected promise is a `throw` for every option above.
- **The trust marker's spelling.** ADR 0014 keeps "a foreign function carrying a trust marker for purity" outside the service rule and the glossary defines the term; nothing spells it.
- **The target tag and module string.** `js` and a quoted path are the inventory's guess (G7). Koka writes a body per target, `js inline "..."` and `c inline "..."` ([float64.kk](https://raw.githubusercontent.com/koka-lang/koka/master/lib/std/num/float64.kk)).

## Summary

| # | Decision | Options | Evidence points to |
|---|---|---|---|
| 1 | Definitions, annotations, `pub` | A keywords in Paren, equation and signature in Curry; B inline types in both; C everything is `let` and a lambda; D a keyword starts every definition | A is what the guides taught; only B and D make a definition one statement |
| 2 | Lambdas | A `x ->` and `\x ->`; B `=>` and `\x ->`; C `fn` in both; D bars in both | A (ADR 0008's prose, and the round-two runs) |
| 3 | Blocks | A `do { }` plus a pure block; B `do { }` for everything; C bare braces in Paren; D last line is a value | A or B; B removes the brace ambiguity |
| 4 | Type declarations | A braces in Paren, `\|` in Curry; B braces in both; C `\|` in both; D two keywords | none; A breaks R3 until decision 5 is settled |
| 5 | Case fields | A always named; B names optional; C one record; D positional only | A or B (identical output needs names) |
| 6 | Record literals | A colon with shorthand; B colon, no shorthand; C `=` | A (ADR 0008 already shows it) |
| 7 | Strings | A `"${ }"`; B backticks; C no interpolation; D a prefix | A (the round-two runs; Roc) |
| 8 | Comments | A `//` and `--`; B `//` in both; C `--` in both; D `#` | none; A needs both markers barred as operators |
| 9 | Pipe | A built in; B library operator with holes in Paren; C library operator with a declared elision; D dot | spelling `\|>`; built in or not: none |
| 10 | Matching | A `match` and `case of`; B `match` in both; C postfix `match`; D `case of` in both | none |
| 11 | Placeholder | A `?name`; B `_name`; C `todo`; D `...` | A or C; B keeps the confusion C10 names |
| 12 | Closed `Effect`, `main` | A `only`; B a mark; C the platform's name; D checked, not written | none for the spelling; C and D both fit ADR 0014 |
| 13 | A foreign `throw` | A match clauses; B a mapping function; C JavaScript returns failures; D one blanket case | D has the most precedent; none shows A |

Unverified and worth settling before a spelling is fixed: the runtime form of cases and records (decisions 4, 5 and 13 lean on it); whether `=` ends a line that continues (X1); which braces suspend a line end (X3); and ADR 0014 itself, which is not merged. The quoted forms were each checked as literal text on their pages; what a page is said to leave out was read through a summariser and is worth a second look before it is relied on.
