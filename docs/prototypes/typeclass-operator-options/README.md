# Option sheet: declaring type classes, instances and operators (issue 80)

The first slice writes its standard library in Pynkie, so source must be able to declare a type class, an instance and an operator. Earlier ADRs write these in passing (`class MapFailure p { ... }`, `instance Seq Result<_, e>`) without deciding the form. This sheet lays out the options. It recommends nothing; the grilling does that.

Nothing here was run. There is no parser, and no page was fetched: what other languages do is from memory throughout.

## Fixed already

- Type classes take type constructors, may have several parameters, and a type has one instance per type class in a program (ADRs 0003, 0010, 0011).
- A type opens its parameters in written order; an instance head marks open positions with `_` (ADR 0010).
- Type application uses angle brackets in both syntaxes, and a juxtaposed `List String` is an error (ADR 0018).
- One arrow, `->`. `=>` is an error that names the fix (ADR 0017).
- Paren writes types inline (`fn count(text: String): Int = ...`); Curry writes a signature line and an equation (ADR 0017). Clauses of a declaration sit inside braces after it (ADR 0017).
- Each operator is an alias of a named function (ADR 0008). `|>` is a standard library operator that declares a property: a Paren call on its right may omit its last argument (ADR 0017).
- Imports are qualified; a selective `exposing (...)` list exists; a fixed list of standard library names is in scope with no import (ADRs 0011, 0021).
- The sequencing class has `pure`, `bind` and `loop`, with a default for `loop`; an instance declares whether its `bind` is stack-safe (ADR 0022).
- Errors must not name a type class the user did not write (ADRs 0003, 0012).

## Claims this sheet rests on

| Claim | Source | Status |
|---|---|---|
| ADRs 0010 and 0022 write `class` and `instance` with juxtaposed parameters, in examples only | read on `main`, 2026-12-31 | verified |
| ADR 0018, decided after ADR 0010, makes juxtaposed type application an error | ADR 0018 | verified |
| ADR 0017 lists operator definitions and type class declarations as not decided | ADR 0017 | verified |
| In TypeScript, `class` declares a constructor with methods, `interface` a structural type, and `extends` and `implements` relate them | memory | unverified |
| Rust writes `trait`/`impl ... for` and `where` clauses; Haskell `class`/`instance` with `=>`; Swift names precedence groups; Haskell gives operators a number from 0 to 9 | memory | unverified |
| No language was found that gives an operator its precedence by naming an existing operator | memory | unverified, and not searched |

## Decisions

### 1. The keywords

| | Option | Example (Paren) |
|---|---|---|
| 1A | `class` and `instance`, as earlier ADRs write | `class Show<a> { ... }`, `instance Show<Int> { ... }` |
| 1B | `typeclass` and `instance` | `typeclass Show<a> { ... }` |
| 1C | `interface` and `implements` | `interface Show<a> { ... }`, `Int implements Show { ... }` |
| 1D | `trait` and `impl` | `trait Show<a> { ... }`, `impl Show<Int> { ... }` |

- **1A** optimises agreement with six ADRs and with every type-class tutorial. Cost: to a TypeScript writer `class` is a constructor with methods and state, which Pynkie does not have, so their guess about what `class Show` is would be wrong.
- **1B** optimises one word that is the glossary's own term and means nothing else in TypeScript. `class` then becomes an error that names the fix (a record of functions, or `typeclass`). Cost: a longer keyword that no other language uses.
- **1C** optimises the TypeScript writer's nearest words. Cost: a TypeScript interface is satisfied by shape with no declaration, and a Pynkie instance is declared once per type; the word invites writing an object of the right shape and expecting it to count.
- **1D** optimises a word many TypeScript writers know from Rust with no TypeScript meaning. Cost: Rust's `impl` is also used for plain methods on a type, which Pynkie has no form for.

### 2. Parameters and instance heads

| | Option | Example |
|---|---|---|
| 2A | Angle brackets, as every other type application | `typeclass Seq<m>`, `instance Seq<Result<_, e>>`, `typeclass MapFailure<p>` |
| 2B | Juxtaposed, as ADR 0010 wrote before ADR 0018 | `typeclass Seq m`, `instance Seq Result<_, e>` |

- **2A** optimises one rule for applying anything to a type. A constraint then reads as the head does: `Seq<m>`. Cost: nested brackets in instance heads, and ADR 0010's examples need rewriting.
- **2B** optimises a head that reads as a sentence. Cost: the only juxtaposition left in the type language, in the syntax where ADR 0018 made it an error.

### 3. Members, defaults and instance bodies

| | Option | Paren | Curry |
|---|---|---|---|
| 3A | A member is a definition with no body, written as each syntax writes a definition; a default is a member with a body | `fn show(value: a): String` | `show : a -> String` |
| 3B | Signature lines in both syntaxes | `show : a -> String` | `show : a -> String` |

- **3A** optimises one rule per syntax, the one ADR 0017 and ADR 0026 already follow: a Paren reader sees parameter names in a member, a default is just a member that has `= ...`, and an instance body is ordinary definitions. Cost: the two syntaxes differ inside the braces, as they do everywhere else.
- **3B** optimises identical text in both. Cost: Paren has no signature-line form anywhere else, and a default would need one.

In both, an instance body is a set of definitions in the syntax's own form, one per member, and a member with a default may be left out.

### 4. Superclasses and constraints

`=>` is an error (ADR 0017), so Haskell's `Eq a => Ord a` is not available.

| | Option | Superclass | A constrained function (Paren) | A constrained instance |
|---|---|---|---|---|
| 4A | `extends` for a superclass, a trailing `where` for constraints | `typeclass Ord<a> extends Eq<a> { }` | `fn sort(xs: List<a>): List<a> where Ord<a>` | `instance Show<List<a>> where Show<a> { }` |
| 4B | `where` for both | `typeclass Ord<a> where Eq<a> { }` | as 4A | as 4A |
| 4C | Bounds on declared type parameters | `typeclass Ord<a extends Eq> { }` | `fn sort<a extends Ord>(xs: List<a>): List<a>` | `instance Show<List<a extends Show>> { }` |

- **4A** optimises the TypeScript word for "has everything that one has", and one clause for "provided that". Constraints are inferred, so `where` is written only on published signatures (ADR 0011). In Curry the clause follows the signature line.
- **4B** optimises one word. Cost: a superclass (every instance must also have this) and a constraint (this holds only when) read the same.
- **4C** optimises the TypeScript writer's guess for a bounded generic. Cost: it cannot state a constraint on a partly applied type such as `Seq<m<_, Text>>` (ADR 0010) or one over two variables, so a second form is needed anyway; and Pynkie does not otherwise declare type variables.

### 5. Declaring that `bind` is stack-safe (ADR 0022)

| | Option | Example |
|---|---|---|
| 5A | A marker type class with no members, a subclass of the sequencing class | `instance StackSafe<Effect<_, f, s>> { }` |
| 5B | A clause inside the instance's braces | `instance Seq<Effect<_, f, s>> { stackSafe; ... }` |
| 5C | An annotation above the instance | `@stackSafe instance Seq<...> { }` |

- **5A** optimises no new feature: a program can declare the same kind of fact about its own classes, and the instance index (ADR 0011) already records it. Absent means not stack-safe, which is always safe: the compiler rewrites, and twins cover the rest. Cost: a claim with no members is checked by nothing but the law check (ADR 0022).
- **5B** optimises keeping the claim beside `bind`. Cost: a clause that exists for one class.
- **5C** optimises visibility. Cost: annotations are a feature Pynkie does not have.

In all three the claim is optional and absence means "not stack-safe".

### 6. Defining an operator

An operator is an alias of a named function (ADR 0008). Open: the statement, how precedence is given, and the pipe's property.

**Precedence and associativity.**

| | Option | Example |
|---|---|---|
| 6A | Named after an existing operator | `operator <> = append like +` |
| 6B | A number and a direction | `operator <> = append left 6` |
| 6C | Fixed by the operator's first character | `operator <> = append` (binds as `<` does) |

- **6A** optimises reading without a table: the new operator binds exactly as one the reader already knows, with its associativity. The built-in operators form the fixed ladder, in JavaScript's order. Cost: a new operator cannot sit between two existing levels, and no precedent was found.
- **6B** optimises full control. Cost: numbers nobody remembers, and two libraries can pick levels that make a mixed expression surprising.
- **6C** optimises nothing to write. Scala and OCaml do it. Cost: the spelling fixes the grouping, so `|>` binds like `|`.

**The pipe's property** is a clause in braces after the definition, as a foreign declaration's clauses are: `operator |> = Function.pipe like || { fillsLastArgument }`. The spelling of the clause is the only choice; the sheet has no alternatives worth laying out.

**Spelling.** An operator is made of symbol characters only. `//`, `/*`, `->`, `<-`, `=`, `=>`, `:`, `.`, `...`, `?` and `_` are not available.

### 7. Bringing an operator into scope

A qualified operator (`a Lines.+ b`) is unreadable, so operators need a rule.

| | Option |
|---|---|
| 7A | An operator is in scope only when the import lists it, `import Parser exposing ((<|>))`, or it is in the default scope (ADR 0021). Two operators with one spelling in scope is an error. |
| 7B | Importing a module brings all its operators into scope unqualified. |
| 7C | Operators are global: one definition per spelling in a whole program. |

- **7A** optimises ADR 0011's promise that a dependency adding a name cannot break a build: every operator in a file is traceable to an import line. Cost: a line to write.
- **7B** optimises convenience. Cost: a dependency that adds an operator can clash with one the importer already uses.
- **7C** optimises one meaning per symbol everywhere. Cost: two libraries cannot both define `<>`.

## Not laid out

- Deriving syntax, unnamed instances and deriving through a wrapper: on the map as type-class conveniences, not needed to write the first library by hand.
- Functional dependencies (ADR 0003): the first library has no multi-parameter class that needs one.
- The names of the classes themselves: issue 82.
