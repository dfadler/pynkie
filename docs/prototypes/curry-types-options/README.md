# How Curry writes types: option sheet for type application and function types

Prepared for [issue 57](https://github.com/dfadler/pynkie/issues/57). It decides nothing: each numbered decision lists options, what each optimises, what it costs and how the cost could be paid. "Points to" marks what the eight surveyed languages do; the maintainer chooses. Nothing here was compiled or run, because no compiler exists.

Source of the question: guesses G6 and G17, item A10 and gaps C3 and C4 of the [slice inventory](https://github.com/dfadler/pynkie/blob/prototype/slice-inventory/docs/prototypes/slice-inventory/README.md).

## Fixed, and not reopened here

- Functions are not curried in the output. A function has a declared number of parameters and compiles to one JavaScript function taking all of them (ADR 0005).
- "A function that returns a function is a different type from a two-parameter function, and is called `f(a)(b)` in Paren and `(f a) b` in Curry" (ADR 0008).
- A full call is `f(a, b)` in Paren and `f a b` in Curry, and both compile to the same direct call (ADRs 0005, 0008).
- Leaving off trailing arguments is written by omission in Curry (`f a`) and with holes in Paren (`f(a, _)`); a Paren call with too few arguments is an error that suggests the holes (ADR 0008).
- Paren "keeps TypeScript's braces and `<T>` generics" (ADR 0004), so Paren writes `List<String>`.
- ADR 0008 writes `Effect<String, AppError, FileSystem>` "in both syntaxes", and `Effect<String>` cannot fail and needs nothing. ADR 0010 writes `m<a>`, `Result<_, e>` and `Effect<_, failures, services>`, and opens a type's parameters in written order.
- Tuples are `("ada", 36)` in both syntaxes, and in Curry `f (a, b)` passes one tuple (ADR 0008).
- The formatter converts any file between the syntaxes without loss, and whitespace other than a line end means nothing (ADRs 0004, 0008).
- A foreign declaration has a type and no equation, so the type alone must give the parameter count. The same holds for a record field, a service's field, a type-class method and a type alias.

Two things in the ADRs already bear on the answer and are quoted here because the inventory did not list them:

- ADR 0010 writes a function type: `class MapFailure p { mapFailure : (e -> x) -> p<v, e> -> p<v, x> }`. `mapFailure` takes a function and a value, so this spelling uses one arrow per parameter (option 2B below) and angle brackets (option 1A).
- ADR 0014 (on its branch, not on `main`) writes `pub service Logger { write: String -> Effect<Unit> }`, a one-parameter function type with no parentheses, and says the syntax of `service` is not decided.

## The lines every option rewrites

The line counter's types, from the slice inventory. Paren is the same under every option of decision 1; under decision 2 it changes only in option D.

```text
// Paren, as the inventory wrote it
type FileSystem = { read: (String) -> Effect<String, NotFound> }
foreign js "node:fs/promises" fn readFile(path: String, encoding: String): Effect<String, NotFound>
foreign js "node:process" let argv: Effect<List<String>>
foreign js "node:process" fn exit(code: Int): Effect<Unit>
foreign js "console.log" fn print(line: String): Effect<Unit>
```

Under ADR 0014 a foreign declaration implements a declared service, so the same types move into the service and the foreign line carries no function type of its own:

```text
// Paren, in ADR 0014's form (its spelling is not decided)
pub service FileSystem { read: (String) -> Effect<String, NotFound> }
foreign js "./fs.node.js" nodeFs: FileSystem
```

Either way the count has to come from a type with no equation beside it: `read`'s field type, or `readFile`'s declaration. Each option below shows both forms in Curry.

## What eight languages do

**F** means the page was fetched for this sheet and the fact read on it; **M** means from memory and not found on a fetched page. Links are in the claims table at the end.

| Language | Two-parameter function | Curried in the type? | Returns a function | Takes a function | No parameters | Type applied to arguments |
|---|---|---|---|---|---|---|
| Elm | `Int -> String -> String` F | yes: "every function accepts one argument" F | same type | `(a -> b) -> List a -> List b` F | none; `() -> a` takes unit M | `List Int` F; no partial application M |
| Haskell | `t1 -> t2 -> t3` F | yes: `Int -> Int -> Float` is `Int -> (Int -> Float)` F | same type | `(a -> b) -> c` M | none; `() -> a` M | `t1 t2`, a constructor may take fewer than all its arguments F; `Either e` M |
| PureScript | `a -> b -> c` F | yes: functions "always have exactly one argument" F | same type | `(a -> b -> c) -> Fn2 a b c` F | `Unit -> a`; `Fn0 a` for foreign code F | `Array Int` F; type synonyms cannot be partly applied F |
| OCaml | `string -> string -> string` F | yes F; a tupled function is `string * string -> string` | same type | `(string -> string) -> string` F | `unit -> float` F | postfix: `int list`, `(t1, t2) constr` F |
| Gleam | `fn(acc, a) -> acc` F | no; `fn(a) -> fn(b) -> c` is distinct M | `fn(a) -> fn(b) -> c` M | `fn(Int, fn(Int) -> Int) -> Int` F | `fn() -> a` M | `List(Int)` F |
| Roc | `Str, Str -> Str` F | no: "there's no automatic currying or partial application" F | `U64 -> (U64 -> U64)` F | `(a -> b) -> c` M | `{} -> List(a)` F | `List(Str)` F; no higher-kinded types F |
| ReScript | `(int, int) => int` F | no: uncurried since version 11 F | `int => int => int` M | `(~f: 'a => 'a, unit) => int` F | `unit => unit` F | `option<int>` F |
| Koka | `(int, int) -> exn int` F | no; `(a) -> ((b) -> c)` is distinct M | as left M | `(() -> <console,emit\|e> a) -> <console\|e> a` F | `() -> ndet int` F | `list<int>` F |

What the table shows:

- Every language that writes `a -> b -> c` for two parameters is curried in the type. None of the eight uses one arrow per parameter and also keeps the count in the type. Option 2B would be new among them.
- All four uncurried languages show the count with a comma-separated parameter list. Three bracket the list (Gleam, ReScript, Koka); Roc does not.
- PureScript, which is curried, added counted function types for foreign code as library types: `Fn2 a b c`, `Fn0 a`, and `EffectFn2` in its effect library (F). That is the count living in the type only at the boundary.
- Type application by juxtaposition goes with curried function types in Elm, Haskell and PureScript. Roc's current tutorial writes `List(Str)`; that this replaced `List Str` is from memory.

## Decisions

### 1. Type application in Curry

Paren writes `List<String>` in every option. The question is what Curry writes.

- **A. Angle brackets in both syntaxes.** Curry writes `List<String>`, `Effect<String, NotFound, FileSystem>`, `Result<_, e>`, `m<a>`.
  - Optimises: one spelling for types everywhere, so the formatter has no rule for type application, a type copied from an error message, a doc page or the other syntax is already correct, and ADRs 0008 and 0010 stand as written. Commas and a closing bracket make a left-out trailing parameter (`Effect<String>`) plain to see.
  - Costs: inside Curry, values apply by a space (`f a b`) and types by brackets and commas. The round-two Curry guide, which ADR 0007's evidence rests on, wrote `Effect value failure`, `List a` and `Effect (List String)`, so an agent or a Haskell reader will write `List String` out of habit. The lexing case the syntax-details sheet found in Paren (`Parser<List<Int>>= q`, where `>>=` must be read as `>`, `>`, `=`) arrives in Curry too.
  - Paying the cost: the Curry parser recognises a juxtaposed type and reports it with the bracketed spelling as a fix the tool can apply, and the guide is rerun with the new spelling to see whether agents still slip.
- **B. Juxtaposition in Curry.** Curry writes `List String`, `Effect String NotFound FileSystem`, `Effect (List String)`, `Result _ e`, `m a`.
  - Optimises: Curry applies types the way it applies values, with the same hole (`Result _ e` beside ADR 0008's `f _ b`). It matches the round-two guide and what Elm, Haskell and PureScript readers expect. No `<` or `>` in a Curry file means anything but an operator.
  - Costs: the formatter gains a rule each way (`F<A, G<B>>` and `F A (G B)`), which is mechanical and loses nothing. Every type in errors, docs and hover has two spellings. ADR 0008's "in both syntaxes" sentence and ADR 0010's notation must be amended to show both. `Effect String` is the full type with two parts left out, but a Haskell reader reads it as a partly applied type; under ADR 0010 a partly applied type always shows its hole (`Effect _ e s`), so the compiler is never unsure, only the reader. A type argument that is itself applied, or a failure set with more than one case, needs parentheses.
  - Paying the cost: the two spellings share one type printer with a syntax switch, which ADR 0004 already requires for everything else; the error-message corpus is written once and rendered twice.
- **C. Curry accepts both, and the formatter prints one.** C1 prints juxtaposition; C2 prints brackets.
  - Optimises: a type pasted from Paren and a type written from Haskell habit both compile, so neither audience meets an error for a spelling that is unambiguous. After formatting, files read as in A or B.
  - Costs: two spellings in one syntax until the formatter runs, which is a small case of the dialect problem ADR 0004 names. The Curry type parser handles both, including a mix such as `Effect<List String>`. Under C2 an agent's unformatted output and the formatted file differ on most type lines.
  - Paying the cost: format on save and in `check`, and a lint that refuses a mix inside one type.

Not listed as options: juxtaposition in Paren, and `List(String)` in both as Gleam and Roc write. ADR 0004 fixes `<T>` for Paren.

What each means for the cases the ADRs already write:

| Case | A, and Paren in every option | B |
|---|---|---|
| Plain application | `List<String>` | `List String` |
| Nested | `Effect<List<String>>` | `Effect (List String)` |
| Three-part `Effect` | `Effect<String, NotFound, FileSystem>` | `Effect String NotFound FileSystem` |
| Trailing parts left out | `Effect<String>`, `Effect<String, NotFound>` | `Effect String`, `Effect String NotFound` |
| Partly applied type | `Result<_, e>`, `Effect<_, failures, services>` | `Result _ e`, `Effect _ failures services` |
| Instance | `instance Seq Result<_, e>` | `instance Seq (Result _ e)` |
| Applied type variable | `p<v, e>` | `p v e` |
| Constraint on a partly applied variable | `Seq m<_, Text>` | `Seq (m _ Text)` |
| Type supplied at a call | `decode @List<User> body` | `decode @(List User) body` |

Two notes on the table. Under A in Curry, `decode @List<User> body` puts `<` after a type inside an expression; ADR 0008 says only that `<` never *begins* a type there, so it is allowed, but it is the one place a Curry expression would hold angle brackets. And no ADR spells a set of several failure cases or several services, so the third row with two failures cannot be written yet under either option; B needs that spelling to be bracketed, A does not.

The line counter in Curry (function types held at the inventory's guess, one arrow per parameter):

```text
-- 1A
type alias FileSystem = { read : String -> Effect<String, NotFound> }
foreign js "node:fs/promises" readFile : String -> String -> Effect<String, NotFound>
foreign js "node:process" argv : Effect<List<String>>
foreign js "node:process" exit : Int -> Effect<Unit>
pub service FileSystem { read : String -> Effect<String, NotFound> }   -- ADR 0014's form

-- 1B
type alias FileSystem = { read : String -> Effect String NotFound }
foreign js "node:fs/promises" readFile : String -> String -> Effect String NotFound
foreign js "node:process" argv : Effect (List String)
foreign js "node:process" exit : Int -> Effect Unit
pub service FileSystem { read : String -> Effect String NotFound }     -- ADR 0014's form
```

Points to: B. The three surveyed languages with `f a b` application all apply types by juxtaposition, and the only Curry guide tested on agents did too. A is what the ADRs currently write.

### 2. How a function type shows the declared parameter count

The type has to tell a two-parameter function from a function that returns a function, with nothing else to go by.

- **A. A bracketed parameter list in both syntaxes: `(String, String) -> T`.** A function that returns a function is `(String) -> (String) -> T`.
  - Optimises: one spelling, no formatter rule, and the count is the number of items between the brackets. It is what Koka and ReScript write, and close to the TypeScript type in the `.d.ts`.
  - Costs: in Curry the type looks like a Paren call while the call is `f a b`, and it looks like a function of one tuple, which ADR 0008 says `f (a, b)` is. A function of one tuple becomes `((String, Int)) -> T`. A Curry signature line no longer reads like its equation.
  - One sub-choice. **A1:** brackets are always required, so `Int -> Int -> Int` is not a type and the error offers `(Int, Int) -> Int`. **A2:** one parameter may drop them, as ADR 0014's `String -> Effect<Unit>` does; then `Int -> Int -> Int` is a valid type meaning a function that returns a function, and a Haskell-habit signature is accepted and means something else.
  - Paying the cost: A1 removes the silent misreading at the price of brackets on every one-parameter function; the tuple case is rare and the formatter prints the doubled brackets.
- **B. In Curry, one arrow per parameter: `String -> String -> T` is a two-parameter function.** A function that returns a function brackets its result: `String -> (String -> T)`. Paren writes these as in A, and the formatter converts.
  - Optimises: the signature lines up with the equation and the call (`readFile : String -> String -> T`, `readFile path enc = ...`, `readFile path "utf8"`). The brackets that separate the two types in a type are the same brackets that separate the two calls in an expression: `String -> (String -> T)` is called `(f a) b`. Every signature in the round-two Curry guide, and ADR 0010's `mapFailure`, are already correct.
  - Costs: `->` is no longer right-associative, so `a -> b -> c` and `a -> (b -> c)` differ by brackets alone, and a reader from Elm, Haskell, PureScript or OCaml expects them to be equal. None of the eight languages does this. The count belongs to the type, not to how it prints: with `type alias Handler = Request -> Response`, `String -> Handler` is a function that returns a function, and a type variable filled in with a function type does not join the chain. The formatter must never drop the brackets.
  - Paying the cost: every message that involves two such types states the counts in words (decision 5); hover shows "2 parameters"; the formatter rule is the mirror of the one ADR 0008 already has for `(f a) b`.
- **C. In Curry, commas separate parameters, as in Roc: `String, String -> T`.** A function that returns a function is `String -> (String -> T)`, with the brackets required. Paren writes these as in A.
  - Optimises: the count is the number of commas plus one, and the spelling cannot be mistaken for Haskell's. Roc is a working precedent with the same uncurried model.
  - Costs: the comma is already the separator in records and, under option 1A, in type arguments. `{ read : String, String -> T }` and `Map<String, String -> T>` each need brackets around the function type, and with them the spelling is option A without its opening bracket. A Haskell-habit `Int -> Int -> Int` is refused, or accepted as a function that returns a function if the brackets are made optional.
  - Paying the cost: require brackets wherever a comma already separates something, and have the formatter add them. It fits best with option 1B, where type arguments have no commas.
- **D. A keyword in front of the list in both syntaxes, as in Gleam: `fn(String, String) -> T`.** A function that returns a function is `fn(String) -> fn(String) -> T`.
  - Optimises: one spelling, no clash with tuples (`fn((String, Int)) -> T` is still clear), and no one reads it as curried.
  - Costs: the heaviest spelling, most of all for a function passed to a function. Paren changes too, so ADR 0014's and the inventory's samples are rewritten. In Curry the type still does not read like the call.
  - Paying the cost: none beyond the keystrokes; this option has no rule to get wrong.

One more spelling was found and is not offered as an option: named types per count, as PureScript's `Fn2 a b c` for foreign code. It gives the count but reads worst, and PureScript uses it only at the boundary.

How each writes the cases the ticket asks about:

| Case | A (both), and Paren under B and C | B, Curry | C, Curry | D (both) |
|---|---|---|---|---|
| Two parameters | `(String, String) -> T` | `String -> String -> T` | `String, String -> T` | `fn(String, String) -> T` |
| One parameter | `(String) -> T`; A2 also `String -> T` | `String -> T` | `String -> T` | `fn(String) -> T` |
| Returns a function | `(String) -> (String) -> T` | `String -> (String -> T)` | `String -> (String -> T)` | `fn(String) -> fn(String) -> T` |
| Takes a function (`List.map`) | `((a) -> b, List<a>) -> List<b>` | `(a -> b) -> List<a> -> List<b>` | `(a -> b), List<a> -> List<b>` | `fn(fn(a) -> b, List<a>) -> List<b>` |
| Effect value, no parameters (`argv`) | `Effect<List<String>>` | `Effect<List<String>>` | `Effect<List<String>>` | `Effect<List<String>>` |
| One tuple parameter | `((String, Int)) -> T` | `(String, Int) -> T` | `(String, Int) -> T` | `fn((String, Int)) -> T` |
| ADR 0010's `mapFailure` | `((e) -> x, p<v, e>) -> p<v, x>` | as written | `(e -> x), p<v, e> -> p<v, x>` | `fn(fn(e) -> x, p<v, e>) -> p<v, x>` |

An effect value has no arrow in any option: `argv : Effect<List<String>>` is a value, and performing it is what calls JavaScript. Whether a function with no parameters also exists is decision 3.

The line counter in Curry (type application held at option 1A, as the inventory wrote it):

```text
-- 2A: Curry and Paren the same
type alias FileSystem = { read : (String) -> Effect<String, NotFound> }
foreign js "node:fs/promises" readFile : (String, String) -> Effect<String, NotFound>
foreign js "node:process" exit : (Int) -> Effect<Unit>
pub service FileSystem { read : (String) -> Effect<String, NotFound> }

-- 2B: what the inventory guessed
type alias FileSystem = { read : String -> Effect<String, NotFound> }
foreign js "node:fs/promises" readFile : String -> String -> Effect<String, NotFound>
foreign js "node:process" exit : Int -> Effect<Unit>
pub service FileSystem { read : String -> Effect<String, NotFound> }

-- 2C
type alias FileSystem = { read : String -> Effect<String, NotFound> }
foreign js "node:fs/promises" readFile : String, String -> Effect<String, NotFound>
foreign js "node:process" exit : Int -> Effect<Unit>
pub service FileSystem { read : String -> Effect<String, NotFound> }

-- 2D: Curry and Paren the same
type alias FileSystem = { read : fn(String) -> Effect<String, NotFound> }
foreign js "node:fs/promises" readFile : fn(String, String) -> Effect<String, NotFound>
foreign js "node:process" exit : fn(Int) -> Effect<Unit>
pub service FileSystem { read : fn(String) -> Effect<String, NotFound> }
```

`argv` is `Effect<List<String>>` in all four. In Paren the inventory's foreign lines name their parameters (`fn readFile(path: String, encoding: String)`), so only `FileSystem`'s field holds a function type: `(String) -> Effect<String, NotFound>` under A, B and C, and `fn(String) -> ...` under D.

One thing the Curry lines lose in every option: the parameter names. The inventory's Paren `throws NotFound(path)` refers to a parameter by name, and its Curry version has no name to refer to. Koka allows names inside a function type (`(x : int, y : int) -> int`, F). Whether Pynkie's function types may carry names, for foreign declarations, docs and `.d.ts` output, is open and belongs with issue 56 or the foreign syntax.

Points to: A or D by precedent (all four uncurried languages use a comma-separated list, three of them bracketed). B is what Pynkie's own documents have written so far and has no precedent among the eight. C has one precedent, Roc.

### 3. A function with no parameters

Decision 2 shows the effect value. This asks whether `() -> T`, a function called with no arguments, is also a type. It matters at the boundary: JavaScript has such functions (`process.cwd()`), and callbacks handed to JavaScript are often `() => void`.

- **A. No such type.** A foreign function with no parameters is declared as an `Effect` value, as the inventory's `argv` is, and something delayed in pure code is a one-parameter function taking `Unit`.
  - Optimises: every arrow has at least one parameter, so option 2B needs no extra spelling, and "value or function" has one answer per type. It matches ADR 0005, where an exported `Effect` is a function returning a `Promise`. Elm, Haskell, PureScript, OCaml and ReScript all use a unit parameter.
  - Costs: a Pynkie function handed to JavaScript as a no-argument callback has no type that says so; the foreign declaration or the boundary has to adapt `Unit -> T` or an `Effect` to `() => ...`. The binding generator needs that translation written down.
  - Paying the cost: the adaptation is a fixed rule of the boundary, stated once in the foreign-code specification.
- **B. `() -> T` is a type.** Called `f()` in Paren and `f ()` in Curry.
  - Optimises: the type says exactly what JavaScript sees, the binding generator translates `() => T` directly, and Paren reads as TypeScript does. Gleam, Koka and Roc have a no-parameter or empty-record form.
  - Costs: in Curry `f ()` is also how a function of one `Unit` is called if `()` is the unit value, so either `Unit`'s value is spelt otherwise or the two types share a call. Under option 2B it is a second spelling for function types (`() -> T`) beside the arrow chain. A pure function with no parameters is a constant, so the type is useful only for effects and callbacks.
  - Paying the cost: spell the unit value `Unit`, not `()`.
- **C. Only in foreign declarations.** The declaration says the JavaScript function takes nothing; inside Pynkie the binding has an ordinary type.
  - Optimises: the boundary is exact and the language has no extra type.
  - Costs: one more piece of foreign-declaration syntax, and a Pynkie value passed out as a callback still needs A's adaptation.

Points to: A (five of eight), with the boundary rule owed either way.

### 4. How a Curry annotation line relates to the equation's parameters

The definition form itself belongs to [issue 56](https://github.com/dfadler/pynkie/issues/56). This decision is only about where the count comes from when both an annotation and an equation exist.

- **A. The type fixes the count, and the equation is checked against it.** `f a b = e` is shorthand for binding `f` to a two-parameter lambda. The equation may bind exactly as many parameters as the type declares, or none, in which case the body is any value of that type (`evens = List.filter isEven`).
  - Optimises: one rule for definitions, foreign declarations, record fields and type-class methods: read the type. Hover, docs and `.d.ts` show what was written. A wrong count is caught at the definition, not at a distant call.
  - Costs: `f : A -> B -> C` followed by `f a = \b -> ...` is refused under option 2B, although a Haskell reader thinks the two say the same thing. The author must choose the type deliberately.
  - Paying the cost: the message names both counts and offers both fixes (decision 5, mistake 4).
- **B. The equation fixes the count, and the annotation is read to fit it.** `f : A -> B -> C` with `f a b = ...` is a two-parameter function; with `f a = \b -> ...` it is a function that returns a function.
  - Optimises: Haskell-habit code compiles whichever way it is written, and the author never brackets a result type on a definition.
  - Costs: the same annotation text names two different types, so reading a signature no longer tells a caller how to call it. Where there is no equation (foreign declarations, fields, methods, aliases) a default is still needed, so A's rule exists anyway. The formatter would have to rewrite the annotation to keep conversion to Paren lossless.
  - Paying the cost: the formatter adds the brackets on save, which turns B into A with a silent fix.
- **C. No separate annotation line: Curry annotates parameters in the equation, as Paren does.** `count (text : String) : Int = ...`.
  - Optimises: the count is visible in the definition itself and cannot disagree with an annotation. Function-type syntax is then needed only for fields, foreign declarations and functions passed as arguments. OCaml, Gleam, ReScript and Koka can all annotate this way (from memory, except Gleam and Koka, whose fetched samples do).
  - Costs: Curry loses the signature line that Elm, Haskell and PureScript readers look for, and that every definition in the round-two guide used. A point-free definition has no parameter to annotate and still needs `name : Type`.
- **D. Both a signature line and inline annotations are accepted, and the formatter prints one.**
  - Optimises: either habit works.
  - Costs: two spellings before formatting, as in option 1C, and the rule from A is still needed for the signature form.

An unannotated definition is the same in all four: the count is the equation's. `run args = do { ... }` has one parameter, and `add = \a -> \b -> a + b` returns a function.

Points to: A. Elm, Haskell and PureScript use a separate signature line, and being curried they never face the question. Roc also annotates on a separate line and is uncurried, so its type alone gives the count (from memory, not fetched).

### 5. What a wrong parameter count says

ADR 0003 makes error messages a design requirement with a test corpus, and ADR 0004 shows them in the reader's syntax. The messages below are drafts written for this sheet, not output of any tool. They use `readFile` with two parameters and `add` with two `Int` parameters.

What the eight compilers say (all F, from each compiler's source or tests, except where noted):

| Compiler | Message |
|---|---|
| Elm | "The `f` function expects 2 arguments, but it got 3 instead." |
| Roc | Titles "Too Few Args" and "Too Many Args"; "The `f` function expects 2 arguments, but it got 3 instead." |
| Gleam | Title "Incorrect arity"; "Expected {n} arguments, got {m}" |
| ReScript | "The function takes just 2 unlabelled arguments, but is called with 3" |
| OCaml | "This function has type ... It is applied to too many arguments" |
| GHC | "is applied to too few arguments", "is applied to too many arguments" |
| Koka | "function is applied to too many arguments"; the too-few wording was not found |
| PureScript | no message specific to a call's argument count was found |

The mistakes, and where the option of decision 2 changes the message:

1. **Too many arguments in Curry: `readFile path "utf8" 3`.** The same under every option, because ADR 0008 makes `f a b c` one call: "`readFile` takes 2 parameters and was given 3. If its result is a function you meant to call, write `(readFile path "utf8") 3`."
2. **Too few arguments in Curry: `text <- readFile path`.** Not an arity error, because omission is partial application. The message comes from the place the value is used, and has to look back: "This step is a function, not an effect. `readFile` takes 2 parameters and was given 1, so `readFile path` is still waiting for `encoding`." Under 2A, 2C and 2D the type printed for the leftover function is `(String) -> ...`, `String -> ...` or `fn(String) -> ...`; under 2B it is `String -> ...`, which also looks like the tail of the signature.
3. **Too few arguments in Paren: `readFile(path)`.** Fixed by ADR 0008: an error that suggests `readFile(path, _)`. The same under every option.
4. **A signature written from Haskell habit.**
   - Under 2B with 4A, `add : Int -> Int -> Int` is correct for `add a b = a + b`. The mistake is the other way round, `add a = \b -> a + b`: "`add` is declared with 2 parameters but this equation binds 1 and returns a function. To take both, write `add a b = ...`. To return a function, declare `add : Int -> (Int -> Int)`."
   - Under 2A1 and 2D the signature does not parse: "A function type lists its parameters in brackets. Write `(Int, Int) -> Int`."
   - Under 2A2 and 2C with optional brackets the signature is valid and means a function that returns a function, so the error lands on the equation: "`add` is declared as a function of 1 parameter that returns a function, but this equation binds 2. To take both at once, declare `add : (Int, Int) -> Int`." (`Int, Int -> Int` under 2C.)
   - Under 2C with required brackets: "`Int -> Int -> Int` needs brackets or a comma. `Int, Int -> Int` takes two parameters; `Int -> (Int -> Int)` returns a function."
5. **A two-parameter function passed where a function that returns a function is wanted,** or the reverse.
   - Under 2A, 2C and 2D the two types look different (`(Int, Int) -> Int` against `(Int) -> (Int) -> Int`), and printing them is nearly enough.
   - Under 2B they differ by one pair of brackets (`Int -> Int -> Int` against `Int -> (Int -> Int)`), so the message must not rely on the types alone: "Expected a function of 1 parameter that returns a function. `add` is a function of 2 parameters. To convert it, write `\a -> add a _`."

Options for the rule the corpus follows:

- **A. Print the two types in the reader's syntax.** Cheapest, and enough under 2A and 2D. Under 2B, mistake 5 becomes a spot-the-brackets puzzle.
- **B. Always state the counts in words beside the types** ("a function of 2 parameters"). Elm, Roc, Gleam and ReScript do this. Costs a longer message and a rule that every function-type mismatch is checked for a count difference first.
- **C. B, plus a fix the tool can apply** (the holes, the brackets, the wrapping lambda) carried in the structured output ADR 0007 requires. Costs building and testing each fix; pays for itself most under 2B, where the fixes are what teach the bracket rule.

Points to: B or C. Four of the seven compilers with an arity message state the counts as numbers.

## How the decisions interact

- **1A with 2C:** commas separate both type arguments and parameters, so `Map<String, String -> T>` needs brackets. 1B with 2C has no such clash except in records.
- **1B with 2B** is the pair closest to the round-two Curry guide: `readFile : String -> String -> Effect String NotFound`. It is also the pair furthest from Paren, so the formatter and the type printer carry the most rules.
- **1A with 2A or 2D** has no formatter rule for types at all: a type is the same text in both syntaxes.
- **2A in Curry with tuples:** `(A, B) -> C` is a two-parameter function while `f (a, b)` passes one tuple. 2B, 2C and 2D do not have this.
- **2B makes decision 5 carry weight;** 2A and 2D make it nearly free.
- **ADRs to amend.** 1B or 1C: ADR 0008's `Effect` sentence and ADR 0010's notation. 2A, 2C or 2D: ADR 0010's `mapFailure` line. 2A1 or 2D: ADR 0014's `service` sample. Any choice: ADR 0004's "curried functions", which describes Curry's look and not its types.

## Left open by this sheet

- The spelling of a set of several failure cases or services inside `Effect` (no ADR writes one).
- Whether a function type may name its parameters.
- The function type under ADR 0010's written-order rule. ADR 0010 lists it as not tested. A function type's first written parameter is its argument, so a `Seq` or `Functor` instance over the result is refused by the rule as it stands, as with the values of `Map<k, v>`; and a function type of each count is a different type constructor.
- The exact `.d.ts` output for each of the two types, which is issue 58's.

## Summary

| # | Decision | Options | Points to |
|---|---|---|---|
| 1 | Type application in Curry | A `List<String>` in both; B `List String` in Curry; C both accepted, formatter prints one | B by precedent; A is what the ADRs write |
| 2 | Function type showing the count | A `(String, String) -> T` in both; B `String -> String -> T` in Curry, brackets for a returned function; C `String, String -> T` in Curry; D `fn(String, String) -> T` in both | A or D by precedent; B is what Pynkie's documents write and is new among the eight |
| 3 | A function with no parameters | A none, use an effect value or `Unit`; B `() -> T` is a type; C only in foreign declarations | A |
| 4 | Annotation line and equation | A the type fixes the count; B the equation fixes it; C inline annotations only; D both forms accepted | A |
| 5 | Wrong-count messages | A types only; B counts in words; C counts in words plus an applicable fix | B or C |

## Claims this sheet rests on

| Claim | Source | Status |
|---|---|---|
| The fixed facts listed at the top | ADRs 0004, 0005, 0008, 0010 on `main`, read this session | verified |
| ADR 0010 writes `mapFailure : (e -> x) -> p<v, e> -> p<v, x>` | ADR 0010, decisions list | verified |
| ADR 0014 writes `service Logger { write: String -> Effect<Unit> }` and leaves `service`'s syntax undecided | branch `adr-0014-services-main-and-foreign-code`, read this session; not merged | verified |
| The round-two Curry guide writes `Effect value failure`, `List a`, `Effect (List String)` and one arrow per parameter | `docs/prototypes/agent-guide-experiment/round-2/curry.md` | verified |
| The `Parser<List<Int>>= q` lexing case | syntax-details sheet on `prototype/syntax-details` | verified |
| No ADR spells a set of several failure cases | search of ADR 0006 for a spelling; none found | verified by search, not by a full reading |
| Elm: curried, `List Int`, arity message | [reading types](https://guide.elm-lang.org/types/reading_types.html), [function types](https://guide.elm-lang.org/appendix/function_types.html), [Type.hs](https://github.com/elm/compiler/blob/master/compiler/src/Reporting/Error/Type.hs) | fetched |
| Haskell: `->` groups to the right, type application by juxtaposition | [Haskell 2010 report, chapter 4](https://www.haskell.org/onlinereport/haskell2010/haskellch4.html) | fetched; `Either e` and the unit forms from memory |
| GHC's arity wording | [Ppr.hs](https://gitlab.haskell.org/ghc/ghc/-/blob/master/compiler/GHC/Tc/Errors/Ppr.hs) | fetched; wording assembled from pieces of the source |
| PureScript: one argument per function, `Fn2`, `Fn0`, `EffectFn2`, synonyms not partly applied | [Types.md](https://github.com/purescript/documentation/blob/master/language/Types.md), [Uncurried.purs](https://github.com/purescript/purescript-functions/blob/master/src/Data/Function/Uncurried.purs), [Effect/Uncurried.purs](https://github.com/purescript/purescript-effect/blob/master/src/Effect/Uncurried.purs), [PartiallyAppliedSynonym.md](https://github.com/purescript/documentation/blob/master/errors/PartiallyAppliedSynonym.md) | fetched from GitHub; Pursuit refused automated fetching |
| PureScript has no call-arity message | [Errors.hs](https://github.com/purescript/purescript/blob/master/src/Language/PureScript/Errors.hs) | fetched; absence found by search, so weaker than a positive finding |
| OCaml: curried, postfix type application, too-many-arguments wording | [values and functions](https://ocaml.org/docs/values-and-functions), [manual, types](https://ocaml.org/manual/5.3/types.html), [typecore.ml](https://github.com/ocaml/ocaml/blob/trunk/typing/typecore.ml) | fetched |
| Gleam: `fn(acc, a) -> acc`, `List(Int)`, "Incorrect arity" | [list.gleam](https://github.com/gleam-lang/stdlib/blob/main/src/gleam/list.gleam), [tour](https://tour.gleam.run/everything/), [error.rs](https://github.com/gleam-lang/gleam/blob/main/compiler-core/src/error.rs) | fetched; `fn(a) -> fn(b) -> c` being distinct and `fn() -> a` from memory |
| Roc: `Str, Str -> Str`, no currying, `U64 -> (U64 -> U64)`, `{} -> List(a)`, `List(Str)`, arity wording | [functions.md](https://github.com/roc-lang/roc/blob/main/docs/langref/functions.md), [types.md](https://github.com/roc-lang/roc/blob/main/docs/langref/types.md), [tutorial](https://www.roc-lang.org/tutorial), [report.zig](https://github.com/roc-lang/roc/blob/main/src/check/report.zig) | fetched; that `List(Str)` replaced `List Str`, and the higher-order form, from memory |
| ReScript: `(int, int) => int`, uncurried since version 11, arity wording | [function](https://rescript-lang.org/docs/manual/function), [uncurried mode](https://rescript-lang.org/blog/uncurried-mode), [too_many_arguments test](https://github.com/rescript-lang/rescript/blob/master/tests/error_tests/single/expected/too_many_arguments.res.expected) | fetched; `int => int => int` as a distinct type from memory |
| Koka: `(int, int) -> exn int`, named parameters in types, `() -> ndet int`, `list<int>`, too-many wording | [Koka book](https://koka-lang.github.io/koka/doc/book.html), [Infer.hs](https://github.com/koka-lang/koka/blob/master/src/Type/Infer.hs) | fetched; the nested form being distinct from memory |
| None of the eight uses one arrow per parameter with the count kept in the type | the survey above | holds for these eight only; no wider search was made |
| Every error message in decision 5 attributed to Pynkie | written for this sheet | drafts; no tool produced them |

The survey pages were fetched by a subagent on 2026-12-30 and its report was not re-checked page by page.
