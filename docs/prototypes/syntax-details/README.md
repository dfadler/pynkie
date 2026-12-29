# Syntax details: option sheets for the two syntaxes

**Throwaway design prototype** for [Syntax details: names, sequencing, operators and literals in the two syntaxes](https://github.com/dfadler/pynkie/issues/22). No compiler exists; nothing here has been parsed or type-checked. It is syntax on paper, so each open spelling can be judged with both syntaxes side by side.

Decisions 1 to 8 are the ticket's. Decision 9 was added on request and is conditional on another open ticket.

No winner is picked. Each option says what it optimises, what it costs, where a parser would trip, and whether the formatter can convert it between the two syntaxes without loss ([ADR 0004](../../adr/0004-two-surface-syntaxes-no-significant-whitespace.md) requires that it can).

The same content, side by side: open `index.html` in this directory.

## How to read this

- **Starter** is the working label for ADR 0004's starter syntax (the earlier prototype's "Middle"). **Haskell-leaning** is the other (that prototype's "Far", rewritten here with braces and `;` because layout is ruled out). The real names are decision 1.
- Every comparison to another language is marked **checked** (with a link to the page that was read) or **from memory** (not verified).
- Type-class names (`Monad`, `Add`), library functions and module names are placeholders.

### Assumptions this sheet had to make

These are not among the eight decisions, but every code sample depends on them. Each is a reading of the ADRs, stated so it can be overruled.

| # | Assumption | Why | If overruled |
|---|---|---|---|
| A1 | `;` separates items inside braces in both syntaxes. Haskell-leaning also ends each top-level declaration with `;`. Starter top-level declarations all begin with a keyword (`fn`, `let`, `type`, `class`, `instance`, `infix`) and need none. | ADR 0004: whitespace is never significant. The earlier prototype's Middle ended lines with a newline, which that rule excludes. Juxtaposition (`f x`) makes a separator unavoidable in Haskell-leaning. | Starter could drop `;` only with a grammar where no expression can start with `(`, `[`, `-` or `<` after another expression; decisions 2, 4 and 6 all add such starts. |
| A2 | A function has one parameter order, fixed by its declaration, and both syntaxes show it. Library samples take the data last, as the earlier Far did. Starter pipelines mark the piped position with `_`. | One language, one standard library. The earlier prototype wrote `List.map(_, f)` in Middle and `List.map f xs` in Far, which cannot both be the same function. | See decision 8, rule G2, for the other ways to settle it. |
| A3 | Outside decision 3 the optional type is written `Maybe`; outside decision 7 no `Effect` type is written out. | Keeps each sheet about one decision. | Nothing else changes. |

### Baseline: the same small program in both

**Starter**

```text
type Shape {
  Circle(radius: Float);
  Rect(width: Float, height: Float);
}

fn area(shape: Shape): Float =
  match shape {
    Circle(r) -> Float.pi * r * r;
    Rect(w, h) -> w * h;
  }

fn total(shapes: List<Shape>): Float =
  shapes |> List.map(area, _) |> List.sum
```

**Haskell-leaning**

```text
type Shape
  = Circle Float
  | Rect Float Float;

area : Shape -> Float;
area shape =
  case shape of {
    Circle r -> Float.pi * r * r;
    Rect w h -> w * h;
  };

total : List Shape -> Float;
total shapes =
  shapes |> List.map area |> List.sum;
```

## 1. Names and file extensions

ADR 0004 says the syntax is "chosen per file by extension". Two things are open: what the syntaxes are called, and what the files end in. The two axes combine freely.

### What was checked

Each candidate was looked up in [GitHub Linguist's `languages.yml`](https://github.com/github-linguist/linguist/blob/main/lib/linguist/languages.yml) (the list GitHub and many editors use), and the two floated ones also in two extension databases. Linguist has no entry for `.pnk`, `.pynk`, `.pyn`, `.pk`, `.pink`, `.pie`, `.pnkh`, `.pnks`, `.pnkt`, `.pnkc` or `.pynkie`.

| Extension | Clash found | Source (checked unless noted) |
|---|---|---|
| `.pnk` | No language or tool found. One database lists it as unrecognised; another has no entry. A third site (seen only in a search result; the page refused the fetch) lists "PN-editor Petri Net Key Data". One keystroke from `.png`. | [file-extensions.org](https://www.file-extensions.org/extension/pnk), [fileinfo.com](https://fileinfo.com/extension/pnk), [filesuffix.com](https://www.filesuffix.com/en/extension/pnk) |
| `.pynk` | No extension entry anywhere checked. The name `pynk` is taken on PyPI by a Python binding for the nuklear GUI library, and the `py` prefix reads as Python (`.pyc`, `.pyi`, `.pyx`). | [fileinfo.com](https://fileinfo.com/extension/pynk), [PyPI: pynk](https://pypi.org/project/pynk/) (search result) |
| `.pk` | **Clash.** GNU poke uses `.pk` for Poke programs; TeX uses PK for packed bitmap fonts. | [GNU poke manual](https://www.jemarch.net/poke-4.0-manual/html_node/Pickles.html), [TeX FAQ](https://texfaq.org/FAQ-pk) |
| `.pks`, `.pkb` | **Clash.** PL/SQL package specification and body. | [Linguist](https://github.com/github-linguist/linguist/blob/main/lib/linguist/languages.yml) (PLSQL) |
| `.pkl` | **Clash.** Python pickle files, and the Pkl configuration language. | [Linguist](https://github.com/github-linguist/linguist/blob/main/lib/linguist/languages.yml) (Pickle, Pkl) |
| `.pie` | **Clash.** ProtoPie and GlovePIE files; also the name of the language in *The Little Typer*. | [fileinfo.com](https://fileinfo.com/extension/pie), [Pie reference](https://docs.racket-lang.org/pie/index.html) (both from search results, not fetched) |
| `.pink` | No extension entry found, but several languages are already named Pink. | [pink-lang](https://github.com/pink-lang/pink) (search result) |
| `.pnkh`, `.pnks`, `.pnkt`, `.pnkc`, `.pynkie` | None in Linguist. Not searched further. | [Linguist](https://github.com/github-linguist/linguist/blob/main/lib/linguist/languages.yml) |

### Options for the extensions

**Option 1A: the two floated extensions, one each.** `.pnk` and `.pynk`.

**Starter**

```text
src/
  Main.pnk
  Geometry.pnk
```

**Haskell-leaning**

```text
src/
  Main.pynk
  Geometry.pynk
```

- Optimises: no new invention; both are free of clashes.
- Costs: they differ by one letter, so they are easy to mistype and neither says which syntax it is. `*.p*nk` is the only glob that covers both.
- Hazard: a module `Geometry` could exist as both `Geometry.pnk` and `Geometry.pynk`; the compiler needs a rule (an error).

**Option 1B: one stem, one suffix letter per syntax.** `.pnks` and `.pnkh` (or `.pnkt` and `.pnkh` if named by lineage).

**Starter**

```text
src/
  Main.pnks
  Geometry.pnks
```

**Haskell-leaning**

```text
src/
  Main.pnkh
  Geometry.pnkh
```

- Optimises: symmetry (neither syntax is "the" Pynkie extension), and `*.pnk?` covers both.
- Costs: the suffix letter has to track the names chosen below; four-letter extensions that look alike in a file list.
- Hazard: `.pnks` is one letter from PL/SQL's `.pks`.

**Option 1C: one extension, the syntax in a second dot.** `.s.pnk` and `.h.pnk`, in the manner of TypeScript's `.d.ts` (from memory).

**Starter**

```text
src/
  Main.s.pnk
  Geometry.s.pnk
```

**Haskell-leaning**

```text
src/
  Main.h.pnk
  Geometry.h.pnk
```

- Optimises: one language to every tool that keys on the last extension (language statistics, search filters, bundler loaders), which matches "one language, two views".
- Costs: editors must pick a grammar from a two-part suffix; support varies by editor (from memory). Module names must not contain dots.
- Hazard: a bare `Main.pnk` is then meaningless or needs a default, which would make one syntax primary.

**Option 1D: plain for one, marked for the other.** `.pnk` for Starter and `.pnkh` for Haskell-leaning.

**Starter**

```text
src/
  Main.pnk
  Geometry.pnk
```

**Haskell-leaning**

```text
src/
  Main.pnkh
  Geometry.pnkh
```

- Optimises: the shortest extension goes to the syntax newcomers meet first.
- Costs: it makes Starter the default and the other a variant, which sits badly with ADR 0004's "neither is a subset".

### Options for the names

| Option | Starter is called | Haskell-leaning is called | Optimises | Costs |
|---|---|---|---|---|
| 1N-a, by audience | Starter | Full, or Advanced | Tells a newcomer where to begin. | Implies a subset and a graduation, which ADR 0004 denies. A team that stays in it writes "starter" code forever. |
| 1N-b, by lineage | TS-style | Haskell-style (or ML-style) | Honest about what each looks like. | Ties the names to other languages; the glossary already steers away from "TypeScript-based". |
| 1N-c, by a visible trait | Call syntax (`f(a, b)`) | Curry syntax (`f a b`) | Self-describing, no rank, nothing borrowed. | Both begin with C, so they cannot abbreviate to one letter. "Paren" and "Curry" would. |
| 1N-d, invented pair | A brand name | A brand name | Memorable, no rank, room for a mascot. | Carries no information; both must be learned. |

Round trip: file names are outside the tree, so every option is lossless. The formatter needs one rule: converting a file changes its extension and nothing else in its name.

## 2. Sequencing in the starter syntax

Haskell-leaning is fixed by ADR 0004: `x <- e` inside `do { }`, with `pure` for a plain final value. The open question is what Starter writes. The earlier prototype used a postfix `?`, which the ticket calls easy to miss and awkward in pipelines.

Each option below is shown twice: a step fed by a **pipeline** (`path`), and a step **nested** inside another expression (`managerId` inside the `Map.get` call). The Haskell-leaning column is what the formatter would have to print for the same tree.

A sub-question runs through all four: **does a nested step exist at all?** Haskell-leaning has no nested form today. If Starter has one, lossless conversion needs one of:

- **N1.** Haskell-leaning gains an inline step, written `(<- e)` here, after Lean 4's nested actions (from memory). Idris 2 has the same idea as `!expr` ([checked](https://idris2.readthedocs.io/en/latest/tutorial/interfaces.html)).
- **N2.** Neither syntax has one; every step gets a name.
- **N3.** The formatter invents a name going one way and keeps a marker to fold it back. This is the only lossy-by-default route.

### Option 2A: postfix `?`

**Starter**

```text
let main = do {
  let args = Process.args?;
  let path =
    (List.head(args) |> Effect.fromMaybe(MissingArg, _))?;
  let count = countLines(path)?;
  Console.log("${path}: ${count} lines")?
}

fn managerName(users, id) = do {
  let user = Map.get(id, users)?;
  let manager = Map.get(user.managerId?, users)?;
  manager.name
}
```

**Haskell-leaning**

```text
main = do {
  args <- Process.args;
  path <- List.head args |> Effect.fromMaybe MissingArg;
  count <- countLines path;
  Console.log "${path}: ${count} lines";
};

managerName users id = do {
  user <- Map.get id users;
  manager <- Map.get (<- user.managerId) users;  -- needs N1
  pure manager.name;
};
```

- Optimises: the least ink, and steps compose inside any expression. Close to Rust's `?` ([checked](https://doc.rust-lang.org/reference/expressions/operator-expr.html)), widened from early return to any type with the sequencing type class.
- Costs: easy to miss at the end of a long line. In TypeScript `?` means optional or ternary (from memory). A step run only for its effect still needs `?`; without it the block silently builds an unused value, so a warning is required.
- Pipeline: `?` binds tighter than `|>`, so `a |> f(_)?` applies `?` to the last stage alone. The whole pipeline needs parentheses, as `path` shows.
- Parsing hazards: `?` must be kept out of operator names (decision 4), or `x ?- 1` and `x? - 1` differ by a space. Evaluation order of several `?` in one expression must be defined (left to right). Which `do` a `?` inside a lambda belongs to needs a rule. A `?` inside one branch of a conditional must not be hoisted above the condition.

### Option 2B: a prefix keyword (`yield` shown)

**Starter**

```text
let main = do {
  let args = yield Process.args;
  let path =
    yield List.head(args) |> Effect.fromMaybe(MissingArg, _);
  let count = yield countLines(path);
  yield Console.log("${path}: ${count} lines")
}

fn managerName(users, id) = do {
  let user = yield Map.get(id, users);
  let manager = Map.get(yield user.managerId, users);
  manager.name
}
```

**Haskell-leaning**

```text
main = do {
  args <- Process.args;
  path <- List.head args |> Effect.fromMaybe MissingArg;
  count <- countLines path;
  Console.log "${path}: ${count} lines";
};

managerName users id = do {
  user <- Map.get id users;
  manager <- Map.get (<- user.managerId) users;  -- needs N1
  pure manager.name;
};
```

- Optimises: visibility. The step is announced before the expression, where the eye starts. Effect-TS users already write `yield*` in generator code (from memory), and `await` is the same shape.
- Costs: the longest spelling. `yield` suggests generators and resuming, which is not what happens; ADR 0005 says sequencing does not compile to generators. Other keywords carry other baggage: `await` suggests async only, `try` suggests exceptions, `use` and `bind` are neutral but unfamiliar.
- Pipeline: reads well if the keyword binds looser than `|>`, so `yield a |> f(_)` takes the whole pipeline.
- Parsing hazards: that same loose binding makes nesting need parentheses in operator position: `(yield a) + (yield b)`. Inside call arguments (as above) the comma ends it. The keyword becomes reserved in both syntaxes, since a name legal in one file must be legal in the other.

### Option 2C: the arrow, as in Haskell-leaning

**Starter**

```text
let main = do {
  args <- Process.args;
  path <- List.head(args) |> Effect.fromMaybe(MissingArg, _);
  count <- countLines(path);
  Console.log("${path}: ${count} lines")
}

fn managerName(users, id) = do {
  user <- Map.get(id, users);
  managerId <- user.managerId;
  manager <- Map.get(managerId, users);
  pure(manager.name)
}
```

**Haskell-leaning**

```text
main = do {
  args <- Process.args;
  path <- List.head args |> Effect.fromMaybe MissingArg;
  count <- countLines path;
  Console.log "${path}: ${count} lines";
};

managerName users id = do {
  user <- Map.get id users;
  managerId <- user.managerId;
  manager <- Map.get managerId users;
  pure manager.name;
};
```

- Optimises: one sequencing form across both syntaxes. A `do` block converts line for line, and learning it in Starter is learning it for good. The form Haskell and PureScript use (from memory).
- Costs: no nested step unless N1 is adopted in both (`Map.get((<- user.managerId), users)`). The block then holds two kinds of line (`let x = e` and `x <- e`) that differ by one token. The last line is a step, so a plain final value needs `pure(...)`, a word the `?` form avoided.
- Pipeline: no problem; the arrow takes everything to its right.
- Parsing hazards: `x <- e` against `x < -e`. Whitespace cannot decide it (ADR 0004), so `<-` is always the arrow and a negative right operand of `<` needs parentheses. Haskell-leaning has the same hazard already. A pattern on the left (`(a, b) <- e`) looks like an expression until the arrow.

### Option 2D: a `let`-bang form

**Starter**

```text
let main = do {
  let! args = Process.args;
  let! path =
    List.head(args) |> Effect.fromMaybe(MissingArg, _);
  let! count = countLines(path);
  do! Console.log("${path}: ${count} lines")
}

fn managerName(users, id) = do {
  let! user = Map.get(id, users);
  let! managerId = user.managerId;
  let! manager = Map.get(managerId, users);
  manager.name
}
```

**Haskell-leaning**

```text
main = do {
  args <- Process.args;
  path <- List.head args |> Effect.fromMaybe MissingArg;
  count <- countLines path;
  Console.log "${path}: ${count} lines";
};

managerName users id = do {
  user <- Map.get id users;
  managerId <- user.managerId;
  manager <- Map.get managerId users;
  pure manager.name;
};
```

- Optimises: every line still starts with `let`, so a block reads as bindings, with the mark at the start of the line where it is hard to miss. F# computation expressions use `let!` and `do!` ([checked](https://learn.microsoft.com/en-us/dotnet/fsharp/language-reference/computation-expressions)); OCaml's `let*` is the same idea through user-defined binding operators ([checked](https://ocaml.org/manual/5.2/bindingops.html)).
- Costs: statement-only, so no nested step (N2 by construction). A step run for its effect needs its own form: `do!` inside `do { }` reads doubled; `let! _ = e` is the alternative.
- Pipeline: no problem; the binding takes the whole right-hand side.
- Parsing hazards: `let!` must be one token, or `let !x` collides with any future prefix `!`. If `!` is ever an operator character (decision 4), `let!` has to be carved out of it.

### What differs between 2A to 2D

| | 2A `?` | 2B keyword | 2C arrow | 2D `let!` |
|---|---|---|---|---|
| Mark sits | End of the step | Start of the step | Between name and step | Start of the line |
| Whole pipeline as a step | Needs parentheses | Natural | Natural | Natural |
| Nested step | Natural | Natural in arguments, parentheses elsewhere | Only with `(<- e)` | None |
| Step for its effect only | `e?` | `yield e` | `e` | `do! e` |
| Plain final value | Last expression | Last expression | `pure(e)` | Last expression |
| Same as Haskell-leaning | No | No | Yes | No |

## 3. The optional type's name

One type, two candidate names. This is a library name, not grammar, so both syntaxes spell it the same way apart from application.

### Option 3A: `Option`, with `Some` and `None`

**Starter**

```text
type User = { name: String, managerId: Option<Int> }

fn label(m: Option<String>): String =
  match m {
    Some(name) -> name;
    None -> "nobody";
  }

let first = List.head(users) |> Option.withDefault(guest, _)
```

**Haskell-leaning**

```text
type alias User = { name : String, managerId : Option Int };

label : Option String -> String;
label m =
  case m of {
    Some name -> name;
    None -> "nobody";
  };

first = List.head users |> Option.withDefault guest;
```

- Optimises: familiarity for the TypeScript audience. Rust, Scala, OCaml, fp-ts and Effect-TS use this name (from memory).
- Costs: `None` sits close to `Never` and to a TypeScript developer's `null`/`undefined` instincts. It is the name the Haskell-leaning reader does not expect.

### Option 3B: `Maybe`, with `Just` and `Nothing`

**Starter**

```text
type User = { name: String, managerId: Maybe<Int> }

fn label(m: Maybe<String>): String =
  match m {
    Just(name) -> name;
    Nothing -> "nobody";
  }

let first = List.head(users) |> Maybe.withDefault(guest, _)
```

**Haskell-leaning**

```text
type alias User = { name : String, managerId : Maybe Int };

label : Maybe String -> String;
label m =
  case m of {
    Just name -> name;
    Nothing -> "nobody";
  };

first = List.head users |> Maybe.withDefault guest;
```

- Optimises: the type reads as English in a field (`managerId: Maybe<Int>`), and it is the name in Haskell, Elm and PureScript (from memory), whose documentation Pynkie's style draws on. Both candidates chosen in ADR 0004 already used it.
- Costs: `Just` means nothing to a newcomer until explained.

### Option 3C: a name per syntax

`Option`/`Some`/`None` in Starter files and `Maybe`/`Just`/`Nothing` in Haskell-leaning files, mapped by the formatter.

- Optimises: each reader sees the name their background expects.
- Costs: one type with two names. Search, error messages and documentation fork, and it invites the same treatment for every other name.

### Notes for all three

- The case names leave the language. ADR 0005 exports sum types to JavaScript as discriminated unions with `.d.ts` types, so `Some` or `Just` is what a TypeScript caller will see and match on. Under 3C the compiler must pick one for output.
- Parsing hazards: none. They are ordinary identifiers in every option.

## 4. User-defined operators

Whatever is chosen, both syntaxes must be able to write it. The examples use a two-dimensional vector with `add` and `scale`.

### Option 4A: user-defined operators in both syntaxes

**Starter**

```text
fn add(a: Vec, b: Vec): Vec = Vec(a.x + b.x, a.y + b.y)
fn scale(k: Float, v: Vec): Vec = Vec(k * v.x, k * v.y)

infix left 6 <+> = add
infix left 7 *^ = scale

fn centroid(a: Vec, b: Vec, c: Vec): Vec =
  (1 / 3) *^ (a <+> b <+> c)

// A section, and the operator as a plain function.
let moved = List.map(_ <+> offset, points)
let sum = List.fold((<+>), zero, points)
```

**Haskell-leaning**

```text
add : Vec -> Vec -> Vec;
add (Vec ax ay) (Vec bx by) = Vec (ax + bx) (ay + by);
scale : Float -> Vec -> Vec;
scale k (Vec x y) = Vec (k * x) (k * y);

infixl 6 <+> = add;
infixl 7 *^ = scale;

centroid : Vec -> Vec -> Vec -> Vec;
centroid a b c = (1 / 3) *^ (a <+> b <+> c);

-- A section, and the operator as a plain function.
moved = List.map (<+> offset) points;
sum = List.fold (<+>) zero points;
```

- Optimises: the Haskell style ADR 0003 asks for. Parser, lens and algebra libraries read as their authors intend.
- Costs: readers meet symbols they cannot pronounce or search for. Elm removed user-defined operators in 0.19 for this reason ([checked](https://github.com/elm/compiler/blob/master/docs/upgrade-instructions/0.19.0.md)).
- The declarations above define an operator only as an alias of a named function, as PureScript does ([checked](https://github.com/purescript/documentation/blob/master/language/Syntax.md)). That gives every operator a name for error messages, documentation, search, and for the JavaScript export, which ADR 0005 says is an ordinary function and so needs a legal JavaScript name.

**How `<+>` avoids `<T>` in Starter.** The collision has three parts, each with a rule:

```text
let p: Parser<List<Int>>= q     // 1. type position: `>>=` must be `>`, `>`, `=`
let v = a <+> (b)               // 2. expression: `<+>` is one operator token
let n = max<Int>(a, b)          // 3. expression: a call-site type argument
```

1. **Types and expressions are lexed differently.** A type position is always announced by what precedes it (`:`, `type`, `class`, `instance`, `where`, the name after `fn`). There the parser takes `<`, `>` and `,` one character at a time; operators do not exist in types. Rust, Java and C++ split `>>` this way (from memory).
2. **In expressions, an operator is the longest run of operator characters.** `<+>`, `<|>`, `>>=` are single tokens and never open a type argument list, because no type starts with `+` or `|`.
3. **The call-site type argument is the only `<T>` inside an expression,** and decision 6 decides its form. If it stays `f<T>(x)`, the rule is TypeScript's: read `<` ... `>` as type arguments only when the contents parse as types and `(` follows (from memory). If it becomes `f::<T>(x)` or `f(@T, x)`, part 3 disappears.

Further rules this option needs in both syntaxes:

- Reserved, never operator characters or names: `=`, `->`, `<-`, `|`, `..`, `.`, `:`, `_`, `@`, `\`, and `?` if decision 2 picks it.
- Precedence comes from declarations that may be in another file, so the parser keeps a chain like `a <+> b *^ c` flat and the compiler resolves it after imports. The formatter never needs to: it keeps chains and parentheses as written.
- Starter needs spellings for sections and for an operator as a value. `_ <+> b`, `a <+> _` and `(<+>)` reuse the pipeline hole.

Parsing hazards: `a <-b` is always the arrow (decision 2C). An operator beginning with `-` meets negative literals. An operator may begin a line, which is one reason A1 keeps `;`.

### Option 4B: a fixed operator set backed by type classes, plus named functions

**Starter**

```text
instance Add<Vec> {
  fn add(a, b) = Vec(a.x + b.x, a.y + b.y);
}

fn scale(k: Float, v: Vec): Vec = Vec(k * v.x, k * v.y)

fn centroid(a: Vec, b: Vec, c: Vec): Vec =
  scale(1 / 3, a + b + c)

let moved = List.map(_ + offset, points)
```

**Haskell-leaning**

```text
instance Add Vec where {
  add (Vec ax ay) (Vec bx by) = Vec (ax + bx) (ay + by);
};

scale : Float -> Vec -> Vec;
scale k (Vec x y) = Vec (k * x) (k * y);

centroid : Vec -> Vec -> Vec -> Vec;
centroid a b c = scale (1 / 3) (a + b + c);

moved = List.map (+ offset) points;
```

- Optimises: every symbol in any Pynkie file is in the language reference. The lexer's operator set is closed, so the `<`/`>` rules above shrink to the well-known `>>` split. Gleam has no user-defined operators (from memory) and does not overload the built-in ones ([checked](https://tour.gleam.run/everything/)).
- Costs: the set has to be chosen up front, and it decides how much Haskell-style code is possible. If it stops at arithmetic and comparison, `<$>`, `<*>`, `>>=`, `<>` and `<|>` become named functions. If it includes them, they are in the language for everyone. Mixed-type operations (`Float * Vec`) need a type class with several parameters or a named function.
- Parsing hazards: none new. The fixed set still needs the section and operator-as-value spellings if those exist.

### Option 4C: a fixed set, plus any named function infix between backticks

**Starter**

```text
fn centroid(a: Vec, b: Vec, c: Vec): Vec =
  scale(1 / 3, a `add` b `add` c)

let moved = List.map(_ `add` offset, points)
let both = parserA `Parser.or` parserB
```

**Haskell-leaning**

```text
centroid : Vec -> Vec -> Vec -> Vec;
centroid a b c = scale (1 / 3) (a `add` b `add` c);

moved = List.map (`add` offset) points;
both = parserA `Parser.or` parserB;
```

- Optimises: infix reading without new symbols; every infix use is a searchable name. Haskell has this form ([checked](https://www.haskell.org/onlinereport/haskell2010/haskellch3.html)).
- Costs: one precedence for every backtick use (or fixity declarations for names, which brings back 4A's flat-chain rule). A TypeScript developer reads backticks as a template string. Backticks are awkward to quote in Markdown documentation.
- Parsing hazards: none in either syntax if strings never use backticks. The token between backticks must be a possibly qualified name, not an expression.

4B and 4C combine; 4A can include 4C.

## 5. Record update and nested update

An update builds a new record; nothing changes in place. Options 5A and 5B are two ways to write a flat update. Options 5C and 5D are two ways to reach a nested field, and either can sit on top of 5A or 5B.

The records used throughout:

**Starter**

```text
type Address = { street: String, city: String }
type Customer = { name: String, address: Address, visits: Int }
```

**Haskell-leaning**

```text
type alias Address = { street : String, city : String };
type alias Customer = { name : String, address : Address, visits : Int };
```

### Option 5A: copy inside the literal (spread)

**Starter**

```text
fn visit(c: Customer): Customer =
  { ..c, visits: c.visits + 1 }

fn rename(name: String, c: Customer): Customer =
  { ..c, name }

// Nested, one level at a time.
fn move(city: String, c: Customer): Customer =
  { ..c, address: { ..c.address, city } }
```

**Haskell-leaning**

```text
visit : Customer -> Customer;
visit c = { c | visits = c.visits + 1 };

rename : String -> Customer -> Customer;
rename name c = { c | name };

-- Nested, one level at a time.
move : String -> Customer -> Customer;
move city c = { c | address = { c.address | city } };
```

- Optimises: Starter is one dot away from what TypeScript developers write daily (`...c`, from memory), and matches Rust's `..base` ([checked](https://doc.rust-lang.org/reference/expressions/struct-expr.html)). Haskell-leaning is Elm's form ([checked](https://guide.elm-lang.org/core_language.html)).
- Costs: `..c` against TypeScript's `...c` is easy to mistype both ways. Nested update repeats the path (`c.address`) at every level.
- Semantics to settle: a spread can add a field (`{ ..c, vip: True }`); Elm's update cannot (from memory). The two spellings must mean the same tree node, so the language has to say whether an update may add fields or change a field's type.
- Parsing hazards: Starter's `{` also opens a block; `..` as the first token settles it, but `{ name }` alone is a one-field record or a block. In Haskell-leaning the base before `|` must be allowed to be an expression (`c.address`); Elm allows only a name there (from memory), which is why the earlier Far needed a `let`.

### Option 5B: a `with` form

**Starter**

```text
fn visit(c: Customer): Customer =
  c with { visits: c.visits + 1 }

fn rename(name: String, c: Customer): Customer =
  c with { name }

// Nested, one level at a time.
fn move(city: String, c: Customer): Customer =
  c with { address: c.address with { city } }
```

**Haskell-leaning**

```text
visit : Customer -> Customer;
visit c = c with { visits = c.visits + 1 };

rename : String -> Customer -> Customer;
rename name c = c with { name };

-- Nested, one level at a time.
move : String -> Customer -> Customer;
move city c = c with { address = c.address with { city } };
```

- Optimises: the same shape in both syntaxes, and the base is any expression with no ambiguity. It reads as a sentence. C# has `with` expressions in this position ([checked](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/operators/with-expression)); OCaml puts the word inside the braces, `{ c with visits = 0 }` ([checked](https://ocaml.org/manual/5.2/expr.html)).
- Costs: a new reserved word in both syntaxes. Unfamiliar to both audiences' main reference languages.
- Parsing hazards: precedence against application in Haskell-leaning: `f c with { ... }` is `(f c) with` or `f (c with ...)`, and a rule must say which. A `with` form naturally means "update existing fields only", which answers 5A's semantic question differently from spread.

### Option 5C: update by field path

**Starter**

```text
fn move(city: String, c: Customer): Customer =
  { ..c, address.city: city }

fn reset(c: Customer): Customer =
  { ..c, visits: 0, address.street: "", address.city: "" }
```

**Haskell-leaning**

```text
move : String -> Customer -> Customer;
move city c = { c | address.city = city };

reset : Customer -> Customer;
reset c = { c | visits = 0, address.street = "", address.city = "" };
```

- Optimises: nested update at the cost of a flat one, with no lens library. The earlier prototype invented this form; no language checked for this sheet has it in this spelling.
- Costs: a field key becomes a path, so three kinds of key exist (name, shorthand name, path). Rules are needed for overlapping keys (`address: a, address.city: x`), and for whether a path may pass through anything but a record.
- Parsing hazards: `address.city` where a field name is expected looks like field access or a qualified name. Shorthand must not apply to paths.

### Option 5D: nested braces

**Starter**

```text
fn move(city: String, c: Customer): Customer =
  c with { address with { city } }

fn reset(c: Customer): Customer =
  c with { visits: 0, address with { street: "", city: "" } }
```

**Haskell-leaning**

```text
move : String -> Customer -> Customer;
move city c = c with { address with { city } };

reset : Customer -> Customer;
reset c = c with { visits = 0, address with { street = "", city = "" } };
```

- Optimises: nested update without paths and without repeating the base; the nesting of the update mirrors the nesting of the data. PureScript does this as `p { address { postCode = pc } }` ([checked](https://github.com/purescript/documentation/blob/master/language/Records.md)).
- Costs: inside the braces, `address with { ... }` does not mean what it means outside them (there, `address` would be a variable). It needs `with` or another marker; under 5A's spread it would be `address: { .., city }`, a spread with no base.
- Parsing hazards: a field followed by `with` or `{` instead of `:` or `=`; one token of lookahead.

In every form, "set a field from its old value" still names the base twice (`visits: c.visits + 1`). None of the four addresses that.

## 6. List and tuple literals, and a call-site type argument

### Literals

List literals are `[1, 2, 3]` in every option. The options differ on tuples.

**Option 6A: parentheses for tuples in both.**

**Starter**

```text
let primes: List<Int> = [2, 3, 5]
let entry: (String, Int) = ("ada", 36)
let unit: () = ()

fn swap<A, B>(p: (A, B)): (B, A) =
  match p { (a, b) -> (b, a) }

let d = distance((0, 0), (3, 4))
```

**Haskell-leaning**

```text
primes : List Int;
primes = [2, 3, 5];
entry : (String, Int);
entry = ("ada", 36);
unit : ();
unit = ();

swap : (a, b) -> (b, a);
swap (a, b) = (b, a);

d = distance (0, 0) (3, 4);
```

- Optimises: one spelling in both syntaxes; the form Haskell, Elm, Rust and Python use (from memory).
- Costs: a false friend between the two syntaxes. Starter's `f(a, b)` is a call with two arguments; Haskell-leaning's `f (a, b)` is a call with one tuple. The formatter converts correctly (`f(a, b)` to `f a b`, `f((a, b))` to `f (a, b)`), but a reader moving between them will misread.
- Parsing hazards in Starter: `(a, b) -> e` is a two-parameter lambda or the start of a tuple until the arrow; `(A, B) -> C` is a two-parameter function type or a function from a tuple.

**Option 6B: TypeScript's square brackets for tuples in Starter.**

**Starter**

```text
let primes: List<Int> = [2, 3, 5]
let entry: [String, Int] = ["ada", 36]

fn swap<A, B>(p: [A, B]): [B, A] =
  match p { [a, b] -> [b, a] }

let d = distance([0, 0], [3, 4])
```

**Haskell-leaning**

```text
primes : List Int;
primes = [2, 3, 5];
entry : (String, Int);
entry = ("ada", 36);

swap : (a, b) -> (b, a);
swap (a, b) = (b, a);

d = distance (0, 0) (3, 4);
```

- Optimises: what a TypeScript developer already writes for tuple types (from memory), and it frees parentheses from the lambda ambiguity.
- Costs: `[1, 2]` is a list or a pair, and only the expected type says which. ADR 0003 wants every type inferable, so an unannotated `[1, 2]` needs a default (list) and a pair of same-typed values then needs an annotation.
- Parsing hazards: none in the grammar; the ambiguity moves to the type checker and to the formatter, which cannot print `[a, b]` in Haskell-leaning without types.

**Option 6C: a marked tuple in Starter.**

**Starter**

```text
let primes: List<Int> = [2, 3, 5]
let entry: #(String, Int) = #("ada", 36)

fn swap<A, B>(p: #(A, B)): #(B, A) =
  match p { #(a, b) -> #(b, a) }

let d = distance(#(0, 0), #(3, 4))
```

**Haskell-leaning**

```text
primes : List Int;
primes = [2, 3, 5];
entry : (String, Int);
entry = ("ada", 36);

swap : (a, b) -> (b, a);
swap (a, b) = (b, a);

d = distance (0, 0) (3, 4);
```

- Optimises: no ambiguity with calls, lambdas or lists, and no dependence on types. Gleam writes tuples as `#(1, 2.2, "three")` ([checked](https://tour.gleam.run/everything/)).
- Costs: a sigil neither audience expects; `#` is spent.
- Parsing hazards: none.

### Call-site type argument

Types are inferred, so this is rare, but some calls have a type that nothing else fixes (decoding, `read`, an empty collection).

**Option 6T-a: TypeScript's form in Starter, `@` in Haskell-leaning.**

**Starter**

```text
let user = decode<User>(body)
let none = List.empty<Int>()
```

**Haskell-leaning**

```text
user = decode @User body;
none = List.empty @Int;
```

- Optimises: each syntax uses its own tradition: TypeScript's `identity<string>("myString")` ([checked](https://www.typescriptlang.org/docs/handbook/2/generics.html)) and GHC's `read @Int "5"` ([checked](https://ghc.gitlab.haskell.org/ghc/doc/users_guide/exts/type_applications.html)).
- Costs: it is the one place `<` means a type inside an expression, which is the whole of decision 4's collision.
- Parsing hazards: `f<T>(x)` against `a < b > (c)`; the parser must try the type reading and fall back. A type argument on a value that is not called (`List.empty<Int>` with no `()`) has no `(` to confirm it. In Haskell-leaning, `@` must not also be an operator character.

**Option 6T-b: Rust's turbofish in Starter.**

**Starter**

```text
let user = decode::<User>(body)
let none = List.empty::<Int>()
```

**Haskell-leaning**

```text
user = decode @User body;
none = List.empty @Int;
```

- Optimises: no ambiguity at all. Rust requires `::` before `<` in expressions for exactly this reason ([checked](https://doc.rust-lang.org/reference/paths.html)).
- Costs: declarations say `fn decode<T>` and calls say `decode::<User>`, a difference TypeScript developers have never had to learn. `::` is spent.
- Parsing hazards: none.

**Option 6T-c: `@` in both.**

**Starter**

```text
let user = decode(@User, body)
let none = List.empty(@Int)
```

**Haskell-leaning**

```text
user = decode @User body;
none = List.empty @Int;
```

- Optimises: one marker across both syntaxes and no `<` in expressions, so decision 4's rule 3 disappears.
- Costs: a type sits in an argument list, which suggests types are values. Declared with `<T>`, supplied with `@T`.
- Parsing hazards: `@` is reserved in both. A function with no value parameters is called as `List.empty(@Int)`.

For all three: which type variable an argument fills is fixed in Starter by the `<A, B>` list, and in Haskell-leaning by nothing unless the signature says so. See decision 8, rule G5. Type ascription on an expression (`(decode(body) : Result<User, E>)`) can sit beside any of them and is not an alternative to them: it cannot name a variable that appears nowhere in the type.

## 7. The parameter order of `Effect`

The sequencing type class ranges over a type constructor with one open parameter: the produced value. Haskell-leaning leaves a parameter open by not writing the last one, so its instances want the value last and the failure first. The earlier prototype's Starter wrote `Effect<_, E>`, leaving any position open, and put the value first.

Both syntaxes are views of one language, so the real question is what the language allows in an instance. Each option is shown for two parameters and for a possible `Effect<Env, Err, A>`.

### Option 7A: value first everywhere

**Starter**

```text
fn readText(path: String): Effect<String, AppError>
let main: Effect<Unit, AppError>
instance Monad<Effect<_, E>> { ... }

// Three parameters: appended, so nothing existing moves.
fn readText(path: String): Effect<String, AppError, FileSystem>
instance Monad<Effect<_, E, Env>> { ... }

// With default type arguments.
let tick: Effect<Unit>
```

**Haskell-leaning**

```text
readText : String -> Effect String AppError;
main : Effect () AppError;
instance Monad (Effect _ err) where { ... };

-- Three parameters: appended, so nothing existing moves.
readText : String -> Effect String AppError FileSystem;
instance Monad (Effect _ err env) where { ... };

-- With default type arguments.
tick : Effect ();
```

- Optimises: reading order. The glossary describes an Effect as "what it produces and what it can fail with", in that order. Later parameters can take defaults, so `Effect<Unit>` can mean "cannot fail, needs nothing", and adding a third parameter breaks no existing signature. Effect-TS orders its type `Effect<Success, Error, Requirements>` ([checked](https://effect.website/docs/getting-started/the-effect-type/)).
- Costs: the language must allow an instance for a type with a parameter other than the last left open, in both syntaxes, and Haskell-leaning needs a spelling for it (`Effect _ err`). Inference then has to solve `m a` against `Effect String AppError` by consulting instances, not by peeling off the last argument. This sheet has not checked that against the literature; it is the main risk of this option. Default type arguments are a further language feature.
- Parsing hazards: `_` in a type becomes a third meaning of `_` (pattern wildcard, pipeline hole, open type slot). Haskell-leaning must tell `Effect ()` with defaults from a partial application of `Effect`.

### Option 7B: failure first everywhere, value last

**Starter**

```text
fn readText(path: String): Effect<AppError, String>
let main: Effect<AppError, Unit>
instance Monad<Effect<E>> { ... }

// Three parameters: the new one goes in front.
fn readText(path: String): Effect<FileSystem, AppError, String>
instance Monad<Effect<Env, E>> { ... }

// No defaults are possible; an alias instead.
type Task<A> = Effect<Never, A>
let tick: Task<Unit>
```

**Haskell-leaning**

```text
readText : String -> Effect AppError String;
main : Effect AppError ();
instance Monad (Effect err) where { ... };

-- Three parameters: the new one goes in front.
readText : String -> Effect FileSystem AppError String;
instance Monad (Effect env err) where { ... };

-- No defaults are possible; an alias instead.
type alias Task a = Effect Never a;
tick : Task ();
```

- Optimises: the type system. Instances are ordinary partial application, inference peels the last argument, and nothing new is needed. It is the order of Haskell's `Either e a` (from memory) and of ZIO's `ZIO[R, E, A]` ([checked](https://zio.dev/reference/core/zio/)).
- Costs: in Starter the type reads backwards from its description, and `Effect<E>` with one argument looks like a mistake to a TypeScript developer; `Effect<E, _>` is clearer but brings the `_` back. A third parameter has to go in front, which changes every signature already written. The result type (`Result<E, A>` or `Result<A, E>`) should follow the same order, and TypeScript developers who know Rust expect the value first there too (from memory).
- Parsing hazards: none.

### Option 7C: each syntax shows its own order

**Starter**

```text
fn readText(path: String): Effect<String, AppError>
let main: Effect<Unit, AppError>
instance Monad<Effect<_, E>> { ... }

fn readText(path: String): Effect<String, AppError, FileSystem>
```

**Haskell-leaning**

```text
readText : String -> Effect AppError String;
main : Effect AppError ();
instance Monad (Effect err) where { ... };

readText : String -> Effect FileSystem AppError String;
```

- Optimises: each reader sees the order their syntax makes natural, and the type system underneath stays as in 7B.
- Costs: one type read two ways. Error messages, documentation and conversations have to say which view they are in. Done for `Effect` alone it is a special case; done properly it is a general feature in which a type declaration gives a display order per syntax, and user-defined types (`Parser<A, E>`) expect it too.
- Parsing hazards: none in the grammar. Starter's `Effect<_, E>` becomes pure display and no longer needs open slots in the language.

## 8. Round-tripping

ADR 0004: "The formatter converts any file between the two without loss." This sheet takes **without loss** to mean two things, and says which one each rule secures:

- **Same tree.** Converting does not change the program: every construct in one syntax has a construct in the other that means the same node of the shared tree.
- **Stable text.** Converting a formatted file to the other syntax and back gives the original file, byte for byte. This can only hold for formatted files, because the formatter owns whitespace in both directions.

### General rules, needed whatever is chosen above

| # | Trouble spot | Rule that makes it lossless | Secures |
|---|---|---|---|
| G1 | **Currying against all arguments at once.** `f a b` and `f(a, b)`; `f a` is a partial application. | Functions have a declared number of parameters in the tree. Haskell-leaning `f a b` with all of them is the same node as `f(a, b)`. Fewer than all is a partial-application node, printed in Starter with holes: `add b` is `add(b, _)`. A function that returns a function is a different type from a two-parameter one, and prints as `f(a)(b)` and `(f a) b`. | Same tree, stable text |
| G2 | **Argument order.** Data-first reads well in Starter pipelines; data-last reads well curried. | One order per function, set by its declaration (A2). The formatter never reorders. Alternatives: Starter's `x \|> f(a)` could mean "supply the last argument", removing most holes; or the library could take data first and Haskell-leaning pipelines use holes. | Same tree |
| G3 | **Partial application and holes.** Starter `f(_, b)` leaves the first argument open; currying cannot say that. | `_` holes exist in the tree for any argument position. Haskell-leaning prints the trailing case by omission (`f a`) and the others as a lambda with a formatter-chosen name, or gains the same hole (`f _ b`). Only the second is stable text. | Same tree; stable text only if both have holes |
| G4 | **Operator sections and lambdas.** `(+ 1)`, `(<+> b)`, `.total`, `\x -> e`. | Each has a Starter spelling: `_ + 1`, `_ <+> b`, `_.total`, `x -> e`. A hole reaches to the nearest enclosing call argument or parentheses, in both syntaxes. | Same tree, stable text |
| G5 | **Signatures.** Haskell-leaning writes the type on its own line; Starter annotates parameters one by one and may annotate only some. Type variables are listed in Starter (`<A, B>`) and implicit in Haskell-leaning. | A definition has one optional type per parameter and result in the tree. Haskell-leaning needs a way to leave part of a signature unstated (`_` in a signature) to print a partly annotated Starter function. Type-variable order is order of first appearance unless a `forall a b.` says otherwise, and Starter's `<A, B>` list prints as that `forall` when the orders differ. | Same tree, stable text |
| G6 | **Comments.** `//` and `--`, at line ends, between declarations, inside expressions. | Comments are attached to tree nodes (before, after, or inside), never dropped, and only the marker changes. A comment that contains code is text and is not converted; documentation comments use a fenced form with a syntax tag so examples can be. | Stable text |
| G7 | **Redundant parentheses and blank lines.** `f (x)` in Haskell-leaning, `(a + b)` anywhere. | The formatter removes parentheses that grouping does not need in the target syntax and adds the ones it does; it keeps at most one blank line. Both are part of "formatted", so stable text holds for formatted files only. | Stable text for formatted input |
| G8 | **Definitions by clauses.** Haskell-leaning can match in parameters (`add (Vec ax ay) (Vec bx by) = ...`) and split a function into several clauses. | Patterns are allowed in Starter parameters (`fn add(Vec(ax, ay), Vec(bx, by))`). Several clauses either stay unavailable in Haskell-leaning or exist in Starter as repeated `fn`. A single `match` is not the same text, so desugaring would lose the original. | Stable text only if both have the form |
| G9 | **Names legal in one syntax only.** Keywords differ (`fn`, `match`, `of`, `where`, a sequencing keyword). | One reserved-word list for the language, the union of both syntaxes. Upper-case type variables in Starter (`T`) and lower-case in Haskell-leaning (`a`) convert by a fixed case rule, so `T` and `t` cannot both be in scope. | Same tree, stable text |
| G10 | **Local bindings.** Starter `{ let s = e; body }`; the earlier Far used `let ... in`. | A block of bindings ending in an expression is one node; Haskell-leaning prints it as `let { s = e; } in body`. | Same tree, stable text |

### Per option

| Option | Lossless? | Rule needed |
|---|---|---|
| 1A to 1D, 1N | Yes | Converting renames the extension only. Two files for one module name is an error. |
| 2A `?` | Line-level steps: yes. Nested steps: only with N1 or N2. | Tree has a "step" node. `let x = e?;` is `x <- e;`. `e?;` alone is `e;`. A final plain `v` is `pure v`; a final `e?` is a final step `e`. Nested `e?` needs Haskell-leaning's `(<- e)`, or is not allowed. |
| 2B keyword | Same as 2A | Same as 2A with `yield e` for `e?`. |
| 2C arrow | Yes, line for line | None beyond G1. With N1, `(<- e)` is the same token in both. |
| 2D `let!` | Yes | `let! x = e;` is `x <- e;`. `do! e;` is `e;`. No nested form exists to lose. |
| 3A, 3B | Yes | None; an identifier. |
| 3C | Same tree: yes. | A fixed rename table in the formatter. A user type named `Option` in a Haskell-leaning file must be rejected, or the table is ambiguous. |
| 4A user operators | Yes | Operators are aliases of named functions. The formatter keeps operator chains flat and keeps the author's parentheses, so it needs no precedence information. Sections by G4. One operator character set and one reserved list for both syntaxes. |
| 4B fixed set | Yes | None beyond G4. |
| 4C backticks | Yes | Backtick use is its own node, so ``a `add` b`` does not come back as `add(a, b)`. |
| 5A spread | Yes, once the semantics are one | `{ ..c, f: v }` and `{ c \| f = v }` are one node. The language decides whether that node may add fields. Shorthand (`name` for `name: name`) either exists in both, or the formatter always uses it when it applies and never stores it. |
| 5B `with` | Yes | Same keyword and shape; only `:` against `=` differs. |
| 5C paths | Yes | A path key is one node in both. |
| 5D nested braces | Yes | Nested update is one node in both. |
| 6A parentheses | Yes | `f(a, b)` is two arguments, `f((a, b))` one tuple; G1 tells them apart by the declared parameter count. |
| 6B `[ ]` tuples | **Not from syntax alone** | The formatter cannot tell a pair from a two-element list without types. It becomes lossless only if the formatter runs after type checking, or if `[a, b]` without an annotation is always a list. |
| 6C `#( )` tuples | Yes | A fixed respelling. |
| 6T-a, 6T-b, 6T-c | Yes | Type arguments are a list on the call node. Variable order by G5. |
| 7A value first | Yes | Needs `_` in type position in both syntaxes. With defaults, omitted arguments are omitted in both. |
| 7B failure first | Yes | Starter prints a partial type application either as `Effect<E>` or `Effect<E, _>`; pick one. |
| 7C order per syntax | Same tree: yes. | A fixed permutation for `Effect`, or a declared one per type. Aliases of `Effect` and type variables standing for it (`m a`) are not permuted, so the rule must be about the named type only. |

## 9. Spelling of `provide` and `handle` (depends on issue 19)

**This section is conditional.** Whether Pynkie has these two forms at all is undecided and belongs to [How failure types combine when effects are sequenced](https://github.com/dfadler/pynkie/issues/19). Nothing here argues for adopting them; it only shows how they would be spelled if they are.

- **`provide`** supplies a named service to an effect and removes it from the services the effect requires.
- **`handle`** deals with one named failure case and removes it from the effect's failure type. Cases it does not name pass through.

The [effect-failures prototype](https://github.com/dfadler/pynkie/blob/prototype/effect-failures/docs/prototypes/effect-failures/README.md) wrote both as library functions (`Effect.provide`, `Effect.catch`) and notes that taking a field out of a record type needs something new. Another session's work suggests they must be language forms, because a function type cannot say "the same type minus this one name". This sheet takes that as given and has not re-derived it.

Types are described in comments, not written out, so the samples do not depend on decision 7 or on issue 19's rule. An arm of `handle` is shown returning an effect; whether it may return a plain value is part of issue 19.

### `provide`

**Option 9P-a: a postfix keyword taking a record.**

**Starter**

```text
// loadConfig needs the service `fs`.
let test = Test.effect("reads the port", do {
  let config = (loadConfig("app.conf") provide { fs: fakeFs })?;
  Test.equal(config.port, 8080)?
})

// Several at once, or a record that already exists.
pub let main =
  Server.start("app.conf") provide { fs: realFs, net: realNet }
pub let main2 = Server.start("app.conf") provide Platform.services
```

**Haskell-leaning**

```text
-- loadConfig needs the service `fs`.
test = Test.effect "reads the port" (do {
  config <- loadConfig "app.conf" provide { fs = fakeFs };
  Test.equal config.port 8080;
});

-- Several at once, or a record that already exists.
main = Server.start "app.conf" provide { fs = realFs, net = realNet };
main2 = Server.start "app.conf" provide Platform.services;
```

- Optimises: the same shape in both syntaxes, and the same shape as `with` (option 5B). The effect comes first and what is done to it follows, so it chains: `e provide { ... } handle { ... }`.
- Costs: a postfix keyword is a new kind of thing unless 5B is also chosen. In a long expression the keyword is in the middle of the line.
- Parsing hazards: its precedence against `|>` and against application needs a rule: `a |> f(_) provide { ... }` and `f x provide { ... }` each have two readings. With postfix `?` (option 2A) it needs parentheses, as `config` shows.

**Option 9P-b: a prefix form with a body, shaped like a scope.**

**Starter**

```text
let test = Test.effect("reads the port",
  provide { fs: fakeFs } in do {
    let config = loadConfig("app.conf")?;
    Test.equal(config.port, 8080)?
  })

pub let main =
  provide { fs: realFs, net: realNet } in Server.start("app.conf")
pub let main2 = provide Platform.services in Server.start("app.conf")
```

**Haskell-leaning**

```text
test = Test.effect "reads the port" (
  provide { fs = fakeFs } in do {
    config <- loadConfig "app.conf";
    Test.equal config.port 8080;
  });

main = provide { fs = realFs, net = realNet } in Server.start "app.conf";
main2 = provide Platform.services in Server.start "app.conf";
```

- Optimises: it reads as what it is, a scope in which the services exist. One `provide` covers a whole `do` block, and it sits at the top where a reader looks for setup. It matches `let { ... } in body` (rule G10).
- Costs: it cannot be a pipeline stage; the provided effect must be wrapped. `in` becomes a keyword in Starter, which has no `let ... in`.
- Parsing hazards: where the body ends. It extends as far right as possible, like a lambda body, so `provide r in a |> f(_)` provides to the whole pipeline.

**Option 9P-c: a keyword shaped like a function call.**

**Starter**

```text
let test = Test.effect("reads the port", do {
  let config =
    (loadConfig("app.conf") |> provide({ fs: fakeFs }, _))?;
  Test.equal(config.port, 8080)?
})

pub let main =
  provide({ fs: realFs, net: realNet }, Server.start("app.conf"))
pub let main2 = Server.start("app.conf") |> provide(Platform.services, _)
```

**Haskell-leaning**

```text
test = Test.effect "reads the port" (do {
  config <- loadConfig "app.conf" |> provide { fs = fakeFs };
  Test.equal config.port 8080;
});

main = provide { fs = realFs, net = realNet } (Server.start "app.conf");
main2 = Server.start "app.conf" |> provide Platform.services;
```

- Optimises: nothing new to read. It is spelled like the library function the effect-failures prototype used, and it works as a pipeline stage in both syntaxes.
- Costs: it looks like a function and is not one. Whether it can be passed as a value, stored, or partly applied must be answered, and each "no" is a surprise the spelling invited. Error messages have to explain a keyword that looks like a name.
- Parsing hazards: none in the grammar; `provide` is reserved and parsed as a call. The hole in `provide(r, _)` is a hole in a language form, which rules G1 and G3 must either cover or forbid.

### `handle`

`loadConfig` can fail with `NotFound`, `Denied` or `BadSyntax`. Each option handles `NotFound` and lets the other two through.

**Option 9H-a: a postfix keyword with arms.**

**Starter**

```text
fn loadConfigOrDefault(path) =
  loadConfig(path) handle {
    NotFound(_) -> Effect.succeed(Config.default);
  }
// Can still fail with Denied or BadSyntax.

// More than one case, and after a provide.
let config =
  loadConfig(path)
    provide { fs: realFs }
    handle {
      NotFound(_) -> Effect.succeed(Config.default);
      Denied(p) -> askForAccess(p);
    }
```

**Haskell-leaning**

```text
loadConfigOrDefault path =
  loadConfig path handle {
    NotFound _ -> pure Config.default;
  };
-- Can still fail with Denied or BadSyntax.

-- More than one case, and after a provide.
config =
  loadConfig path
    provide { fs = realFs }
    handle {
      NotFound _ -> pure Config.default;
      Denied p -> askForAccess p;
    };
```

- Optimises: the effect first, then what happens if it fails, in the order it runs. The arms are the arms of `match` and `case`, so nothing new is learned inside the braces. Pairs with 9P-a.
- Costs: the braces look like a `match` but need not be exhaustive, and leaving a case out is the point. A reader has to know that from the keyword alone.
- Parsing hazards: the same precedence questions as 9P-a. `handle` is a common word; it becomes reserved in both syntaxes (rule G9), though `handleClick` and the like are unaffected.

**Option 9H-b: a `try` and `catch` pair.**

**Starter**

```text
fn loadConfigOrDefault(path) =
  try loadConfig(path) catch {
    NotFound(_) -> Effect.succeed(Config.default);
  }

let config =
  try loadConfig(path) provide { fs: realFs } catch {
    NotFound(_) -> Effect.succeed(Config.default);
    Denied(p) -> askForAccess(p);
  }
```

**Haskell-leaning**

```text
loadConfigOrDefault path =
  try loadConfig path catch {
    NotFound _ -> pure Config.default;
  };

config =
  try loadConfig path provide { fs = realFs } catch {
    NotFound _ -> pure Config.default;
    Denied p -> askForAccess p;
  };
```

- Optimises: recognition. Every TypeScript developer knows what the pair is for, and the opening keyword announces a failure-handling region before the expression starts.
- Costs: a false friend of the kind ADR 0004 counted against the Near candidate. There is no `throw` (ADR 0002), nothing is unwound, and an uncaught case stays in the type instead of escaping. Two keywords for one form. It is not `handle`, the name the ticket's discussion uses.
- Parsing hazards: `try` opens and `catch` closes the expression, so no precedence rule is needed. `try` is then unavailable as the sequencing keyword of option 2B.

**Option 9H-c: a prefix form shaped like each syntax's match.**

**Starter**

```text
fn loadConfigOrDefault(path) =
  handle loadConfig(path) {
    NotFound(_) -> Effect.succeed(Config.default);
  }

let config =
  handle loadConfig(path) provide { fs: realFs } {
    NotFound(_) -> Effect.succeed(Config.default);
    Denied(p) -> askForAccess(p);
  }
```

**Haskell-leaning**

```text
loadConfigOrDefault path =
  handle loadConfig path of {
    NotFound _ -> pure Config.default;
  };

config =
  handle loadConfig path provide { fs = realFs } of {
    NotFound _ -> pure Config.default;
    Denied p -> askForAccess p;
  };
```

- Optimises: it is `match x { }` and `case x of { }` with a different first word, so each syntax keeps its own habit and the difference from an exhaustive match is one keyword at the start of the line.
- Costs: the two syntaxes differ by `of`, as they already do for matching. As a prefix form it cannot be a pipeline stage. Two effects handled in a row nest instead of chaining.
- Parsing hazards: in Starter, the `{` that opens the arms follows an expression that may itself end in a record or a block (`handle f(x) { ... }` against a `provide { ... } { ... }` as above); `match` has the same hazard today. Haskell-leaning's `of` avoids it.

### What differs, and round trip

| | 9P-a postfix | 9P-b scope | 9P-c call-shaped | 9H-a postfix | 9H-b `try`/`catch` | 9H-c match-shaped |
|---|---|---|---|---|---|---|
| Same shape in both syntaxes | Yes | Yes | No: call against application | Yes | Yes | No: `{ }` against `of { }` |
| Usable as a pipeline stage | After the pipeline, with a precedence rule | No | Yes | After the pipeline, with a precedence rule | No | No |
| Chains with the other form | Yes | Nests | Through `\|>` | Yes | Nests | Nests |
| New reserved words | `provide` | `provide`, `in` | `provide` | `handle` | `try`, `catch` | `handle` |
| Round trip | Lossless; a form node | Lossless; a form node | Lossless only if holes in a form are defined | Lossless; a form node | Lossless; a form node | Lossless; `of` added and removed as for `case` |

For every option the form is its own node in the tree, never a call, so it cannot come back as a library function. The record after `provide` and the arms after `handle` convert by the rules records and match arms already have.

## Sources

Checked for this sheet (each was fetched and the cited phrase found in it):

- GitHub Linguist language list: <https://github.com/github-linguist/linguist/blob/main/lib/linguist/languages.yml>
- Extension databases: <https://www.file-extensions.org/extension/pnk>, <https://fileinfo.com/extension/pnk>, <https://fileinfo.com/extension/pynk>, <https://fileinfo.com/extension/pk>
- GNU poke manual, `.pk` convention: <https://www.jemarch.net/poke-4.0-manual/html_node/Pickles.html>
- TeX FAQ, PK files: <https://texfaq.org/FAQ-pk>
- Rust reference, `?` operator: <https://doc.rust-lang.org/reference/expressions/operator-expr.html>
- Rust reference, turbofish: <https://doc.rust-lang.org/reference/paths.html>
- Rust reference, functional update syntax: <https://doc.rust-lang.org/reference/expressions/struct-expr.html>
- F# computation expressions: <https://learn.microsoft.com/en-us/dotnet/fsharp/language-reference/computation-expressions>
- OCaml manual, binding operators and record `with`: <https://ocaml.org/manual/5.2/bindingops.html>, <https://ocaml.org/manual/5.2/expr.html>
- Idris 2 `!`-notation (prior art for a nested step): <https://idris2.readthedocs.io/en/latest/tutorial/interfaces.html>
- Elm guide, record update: <https://guide.elm-lang.org/core_language.html>
- Elm 0.19 upgrade notes, removed user-defined operators: <https://github.com/elm/compiler/blob/master/docs/upgrade-instructions/0.19.0.md>
- PureScript, nested record update and operator aliases: <https://github.com/purescript/documentation/blob/master/language/Records.md>, <https://github.com/purescript/documentation/blob/master/language/Syntax.md>
- Haskell 2010 report, backquoted identifiers as operators: <https://www.haskell.org/onlinereport/haskell2010/haskellch3.html>
- GHC user guide, visible type application: <https://ghc.gitlab.haskell.org/ghc/doc/users_guide/exts/type_applications.html>
- TypeScript handbook, explicit type arguments: <https://www.typescriptlang.org/docs/handbook/2/generics.html>
- C# `with` expression: <https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/operators/with-expression>
- Gleam language tour, operators and tuples: <https://tour.gleam.run/everything/>
- Effect-failures prototype (sibling session's branch, read for decision 9): <https://github.com/dfadler/pynkie/blob/prototype/effect-failures/docs/prototypes/effect-failures/README.md>
- Effect-TS, the Effect type: <https://effect.website/docs/getting-started/the-effect-type/>
- ZIO, `ZIO[R, E, A]`: <https://zio.dev/reference/core/zio/>

Seen only in search results, not fetched: the PyPI package `pynk`, filesuffix.com's `.pnk` entry (the page refused the fetch), fileinfo.com's `.pie` entry, the Pie reference, and the pink-lang repository.

From memory, not verified: Gleam having no user-defined operators; Lean 4's `(← e)` nested actions; how TypeScript disambiguates `f<T>(x)`; how Rust, Java and C++ split `>>`; which languages use `Option` or `Maybe`; fp-ts and Effect-TS naming; Elm's restriction of the update base to a name and its ban on adding fields; editor support for two-part extensions; Haskell's `Either e a`.

None of the fetched pages contained instructions addressed to automated readers.

## Summary

| Decision | Options | What differs |
|---|---|---|
| 1. Extensions | 1A `.pnk` + `.pynk`; 1B `.pnks` + `.pnkh`; 1C `.s.pnk` + `.h.pnk`; 1D `.pnk` + `.pnkh` | Whether the pair is symmetric, whether tools see one language or two, and how easily the two are confused. `.pnk` and `.pynk` are both free; `.pk`, `.pks`, `.pkl` and `.pie` are taken. |
| 1. Names | By audience; by lineage; by visible trait; invented pair | Whether the names imply a rank, borrow another language's name, or carry any information. |
| 2. Sequencing in Starter | 2A postfix `?`; 2B prefix keyword; 2C arrow `x <- e`; 2D `let!` | Where the mark sits, whether a pipeline needs parentheses, whether a step can nest, and whether the block is the same as Haskell-leaning's. Nested steps force a choice for Haskell-leaning too (N1 to N3). |
| 3. Optional type | 3A `Option`/`Some`/`None`; 3B `Maybe`/`Just`/`Nothing`; 3C one per syntax | Which audience recognises it. The case names appear in exported `.d.ts` types. |
| 4. Operators | 4A user-defined in both; 4B fixed set with type classes and named functions; 4C backtick infix | Whether the lexer's operator set is open, how much Haskell-style code is possible, and whether every infix use has a searchable name. 4A needs three lexing rules in Starter and aliases-only declarations. |
| 5. Record update | 5A spread; 5B `with`; plus 5C field paths or 5D nested braces | Whether the two syntaxes share a shape, whether the base can be any expression, whether an update may add fields, and how nested fields are reached. |
| 6. Tuples | 6A `( )` in both; 6B `[ ]` in Starter; 6C `#( )` in Starter | Ambiguity with calls and lambdas (6A), with lists (6B), or none (6C). 6B is the only option in this sheet the formatter cannot convert from syntax alone. |
| 6. Call-site type argument | 6T-a `f<T>(x)`; 6T-b `f::<T>(x)`; 6T-c `f(@T, x)`; Haskell-leaning `f @T x` in all | Whether `<` ever means a type inside an expression, which decides how hard 4A is. |
| 7. `Effect` order | 7A value first; 7B failure first; 7C per syntax | 7A reads naturally and allows defaults and a third parameter by appending, but needs instances with a non-last open parameter. 7B needs nothing new and reads backwards in Starter. 7C keeps both readings and splits how the type is shown. |
| 9. `provide` and `handle` (only if issue 19 adopts them) | `provide`: postfix keyword; scope with `in`; call-shaped keyword. `handle`: postfix keyword with arms; `try`/`catch`; match-shaped prefix | Whether the form chains or nests, whether it can be a pipeline stage, whether it looks like something it is not (a function, or exception handling), and which words become reserved. |
| 8. Round trip | Rules G1 to G10 and a rule per option | Everything converts with a stated rule except 6B. The costliest rules are G1 to G3 (currying, argument order, holes) and nested sequencing steps. |

## Found while preparing, outside the eight decisions

- **Line ends in Starter (A1).** The earlier Middle used newlines as terminators, which ADR 0004's whitespace rule excludes. This sheet writes `;`. The alternative needs its own look.
- **One argument order (A2, G2).** The earlier prototype's two candidates called the same library functions with different argument orders. One language needs one.
- **Whether an update may add or retype a field** (decision 5) is a type-system question that the spelling exposes.
- **Instances with a non-last open parameter** (decision 7A) is a type-system question; the earlier prototype's `instance Monad<Effect<_, E>>` assumed the answer.
