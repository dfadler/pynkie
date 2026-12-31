# Prototype: Paren and Curry as view definitions

Throwaway prototype for [issue 69](https://github.com/dfadler/pynkie/issues/69). It is not compiler code and nothing here ships.

**Corrected on 2026-12-31.** The first version was written without ADR 0018, which landed on `main` the same day. It spelled Curry types as `List Int` and let the equation decide where a signature splits. ADR 0018 says types are the same text in both syntaxes and the type sets the parameter count. The engine, the views, the checks and points 1 and 6 below now follow ADR 0018. The verdict did not change; the recommendation in point 6 did.

## Question

Can data templates, one per kind of tree node and read in both directions, express Paren and Curry and the ways they differ?

## Verdict

Yes, for the part of the language covered here. Paren and Curry are two data definitions over one tree. A small engine prints and parses with either, and five sample programs come back as the same tree from every view.

Three results change the design recorded on [issue 68](https://github.com/dfadler/pynkie/issues/68#issuecomment-8245258778):

1. **Printing Paren needs the compiler, not only the templates.** A trailing hole (`Int.add(1, _)`) can only be printed by knowing how many parameters the function declares. Curry needs no such lookup.
2. **An operator that clashes with a view should be escaped, not replaced by its named function.** The replacement reads back as a call, which is a different tree.
3. **"Proven when defined" is not met, and the obvious way to meet it is closed.** The engine uses ordered choice with backtracking. That gives one parse for any text, but it does not prove that printed text reads back as the tree it came from. A class with fixed lookahead would give that proof, but ADR 0018's `(a, b) -> e` cannot be read with fixed lookahead. See point 6.

## Run it

- Open `index.html` in a browser. It has a table of every program in every view, a box to type in, and eight walkthroughs of the awkward cases.
- `node docs/prototypes/syntax-views/check.mjs` runs the same engine from the command line and exits 1 on any failure. Add `--show` to print every program in every view.

The engine is the `<script id="engine">` block in `index.html`. The page around it is a shell.

## What was built

- **One tree.** Twenty-four kinds of node: definitions, type declarations, calls, lambdas, `match`, `do`, patterns, types.
- **Two official views.** Paren and Curry share 18 templates, including every type and the lambda (ADR 0018). Paren has 6 of its own and Curry has 5: the function definition, calls, constructor patterns and case fields.
- **Three users' views**, each written as changes on a base:
  - *Fat arrow (on Paren)*: one line, `respell: { "->": "=>" }`.
  - *Haskell habit (on Curry)*: `--` comments, `\a b -> e` lambdas, `case x of { }`, and `List Int` for type application. These are the spellings ADRs 0017 and 0018 turned down for Curry, kept as one person's view.
  - *Agent (on Paren)*: shows inferred types as annotations.
- **Checks.** 53 in all: 25 round trips (5 programs in 5 views), 11 exact spellings from ADRs 0008, 0017 and 0018, Paren to Curry and back for each program, and the cases in the sections below. Breaking the engine in two places (trailing holes, and the parameter-count check) made the checks fail, so they are not passing by accident.

## The six points

### 1. Definition shape

Expressible. One `FnDef` node prints as one statement in Paren and two in Curry:

```text
fn add(a: Int, b: Int): Int = a + b         add : (Int, Int) -> Int
                                            add a b = a + b
```

It needed four template features beyond a sequence, a list and an optional group:

- **A list shown in two places.** The parameters appear once as types in the signature and once as names in the equation. Reading back joins the two by position.
- **A repeated field.** The name appears twice and both must match.
- **A group that depends on several fields.** The signature line is printed when any parameter or the result has a written type. A missing one is `_`, as ADR 0017 says: `twice : (Int -> Int, _) -> _`.
- **A bracketed list that drops its brackets for one element.** ADR 0018 uses it three times: a function type, a signature, and a lambda's parameters.

The type sets the count, as ADR 0018 decides. `add : (Int, Int) -> Int` binds two names. `adder : Int -> Int -> Int` is a function of one parameter that returns a function, so its equation binds one. A signature written from Haskell habit is rejected with the counts in words:

```text
the signature of add is a function of 1 parameter but its equation binds 2
```

Not covered: an equation that binds none of the type's parameters (`add = ...`), which ADR 0018 also allows.

### 2. Calls and partial application

Expressible, once the tree has a fixed form: **a call holds the arguments supplied, with no trailing holes**. A hole in the middle stays a node.

- Curry prints that directly: `Int.add 1`, `Int.div _ 2`.
- Paren must print `Int.add(1, _)`, so it pads with holes up to the function's declared parameter count, and drops trailing holes when reading.

The parameter count is a question for the compiler. For a top-level function it comes from the declaration. For a function held in a local name it needs type inference. So the round-trip law holds given the same answers from the compiler, and a file that does not resolve cannot be shown in Paren with its trailing holes.

Not covered: the pipe's property from ADR 0017, where a Paren call to the right of `|>` may omit its last argument. That needs a template to see its parent. The prototype prints `ns |> List.filter(isEven, _)`, which is valid but not what the formatter is meant to print.

### 3. The escape form

Works, and lives in the lexer. `#` before a word makes it a name; `#` before punctuation makes it an operator.

```text
Paren:                          Haskell habit:              Fat arrow:
fn of(case) = case + 1          #of #case = #case + 1       fn of(case) = case + 1
fn rule(a, b) = a => b          rule a b = a => b           fn rule(a, b) = a #=> b
```

- `#` is a placeholder spelling. Whatever is chosen has to be barred from operator names, as `//` and `/*` are.
- The official views never print an escape, because their keywords are the language's reserved words.
- **Recommendation:** drop "an operator can fall back to its named function" from the issue 68 design. `rule(a, b)` and `a => b` are different trees unless the language says they are the same node, so the fall-back is not lossless. The escape is.

### 4. A user's view as changes on a base

Works. A change is either a respelling of a literal everywhere it appears, or a replacement template for one kind of node. The Fat arrow view is one line; the Haskell habit view is three templates and a comment marker.

When the base gains a clashing spelling: the prototype adds a construct spelled `a => b` to a "next edition" of Paren. The check that runs when a view is defined then reports, for Fat arrow on that edition:

```text
Lambda and Implies both read a name followed by =>
```

The view is rejected and files are shown in the official syntax. Paren's own next edition passes.

### 5. Derived information

Works as designed on issue 68.

- A template item names a question for the compiler (`paramType`, `resultType`). It prints only where the source has no written type.
- The view declares the marks (`«` and `»`). The lexer drops everything between them, so an annotation never reaches the tree.
- An edited annotation is ignored: changing `«: Int»` to `«: String»` reads back as the same program.

```text
fn isEven(n «: Int») «: Bool» = Int.rem(n, 2) == 0
```

Two gaps. The answers here are fixed strings standing in for a type checker. And they are spelled in Paren whatever the view; a real one would print the type through the view's own type templates.

### 6. The grammar class

Facts checked against sources this session:

| Claim | Status | Source |
|---|---|---|
| Whether an arbitrary context-free grammar is ambiguous cannot be decided | confirmed | [Ambiguous grammar](https://en.wikipedia.org/wiki/Ambiguous_grammar) |
| A parsing expression grammar gives at most one parse, because choice is ordered | confirmed | [Ford 2004](https://bford.info/pub/lang/peg.pdf), section 3.3 |
| Whether two such grammars accept any text in common cannot be decided | confirmed | Ford 2004, sections 3.4 and 3.7 |
| For a fixed k, whether a grammar is LL(k) can be decided, and an LL(k) grammar is unambiguous | confirmed | [LL grammar](https://en.wikipedia.org/wiki/LL_grammar) |
| One description can yield both a parser and a printer (Rendel and Ostermann, Haskell Symposium 2010) | confirmed that it was published; the paper was not read | [schedule](https://www.haskell.org/haskell-symposium/2010/schedule.html) |

**What the engine does.** Ordered choice with backtracking among templates that start a node, and precedence climbing for templates that continue one (calls and operators). That is the parsing expression grammar style.

**Why that is not enough.** One parse per text is not the round-trip law. The law is that printing a tree and reading the text gives back that tree. With ordered choice, text printed from a later alternative could be read by an earlier one. Ruling that out for every pair of alternatives is the question the third row says cannot be decided in general.

**Why fixed lookahead does not rescue it.** A class where each alternative is chosen by its next k tokens (LL(k)) would give the law by induction on the tree. The official syntaxes are not in that class, by my own reasoning and not from a source:

- ADR 0018 writes a lambda as `(a, b) -> e` and a function type as `(A, B) -> T`.
- ADR 0008 writes a tuple as `(a, b)`.
- A reader at the opening bracket cannot tell which it has until after the closing bracket, and the brackets can hold any number of names. No fixed k covers that.

The engine handles it by trying the lambda first and backing up. JavaScript has the same shape in its arrow functions.

**Where that leaves "proven when defined".** Open. Three ways forward, none settled here:

1. **Fixed lookahead plus a short list of named forms** that read a bracket and then decide. The law would be argued once for each named form and by induction elsewhere.
2. **Restrict template shapes** until the overlap question becomes decidable for them. I do not know whether a useful restriction exists.
3. **Test, do not prove.** Generate trees and check the round trip when a view is defined. ADR 0007 already puts a property-test runner in the compiler. This changes the issue 68 answer from "proven" to "tested".

**What the prototype's own check is.** A heuristic. It compares the first two required items of each template and flags a template that continues with a literal another one starts with. It caught the planted clash. It does not prove the law. The law itself was tested on 5 programs in 5 views.

## Other things found

- **A line that ends in `>` is ambiguous.** ADR 0008 says a statement continues when a line ends in an operator. Under ADR 0018 a Curry signature can end in `List<Int>`, and `>` is also an operator. The prototype's lexer treats `>` at a line end as the end of a type. The real one needs a rule. ADR 0018 notes that `>>=` must be split in a type but does not mention this.
- **The lexer needs the program's operators.** ADR 0008 lets a program define operators, so the set of punctuation depends on the program. This is true of Paren and Curry with or without views.
- **Spacing is partly the view's.** Curry's `File (path : String)` against Paren's `File(path: String)` is the same tokens with different spacing. The templates carry it as a mark on a literal, so "layout is regenerated" leaves the view a say in spacing.
- **Operators are not templates.** A binary operator is built into the engine, with precedence from a table, because operators belong to the program. Grouping brackets are also fixed in the engine.
- **Template order carries meaning.** The function type is listed before the plain type so the longer form is tried first. A view written as changes on a base inherits that order.

## Not covered

Definitions with no parameters and calls with no arguments, tuples, records and `with`, `provide` and `handle`, `if`, type classes, operator definitions, foreign declarations, named parameters in a function type, block and documentation comments, and comments anywhere but on their own line between definitions.

One of these is more than an omission: **a string is not a leaf.** `"total: ${f(x)}"` holds an expression that Curry spells `${f x}`. The prototype copies strings unchanged, which is wrong for any string with a call inside.

The guides under `docs/prototypes/agent-guide-experiment/round-2/` are older than ADRs 0017 and 0018 and use different spellings (`--` comments, `\x ->`, `case ... of`, `List a`).
