# Module system: option sheet

Prepared for [Module system: imports, exports, visibility and files](https://github.com/dfadler/pynkie/issues/35). It lays out nine decisions and chooses none. Facts about other languages come from [the module-systems research note](https://github.com/dfadler/pynkie/blob/research/module-systems/docs/research/module-systems.md) ("the note") and link to the source the note read. Nothing was re-researched. A sentence tagged *(memory)* is unverified recall, the note's or mine; one tagged *(inference)* is my own reasoning and no language was found doing it.

## What the sheet rests on
| claim | source | status |
|---|---|---|
| One instance per type and type class in a whole program, "beside the type or the class" | ADR 0003, read this session | verified |
| Per-module development builds and whole-program release builds must behave identically; publish compares exported types with the last release | ADR 0005, read this session | verified |
| `.p.pnk` is Paren, `.c.pnk` is Curry, a module may not exist in both forms, a line break ends a statement | ADR 0008 on `origin/adr-0008-syntax-details` (unmerged) | verified |
| The compiler is built on incremental queries | ADR 0009 on `origin/adr-0009-implementation-language` (unmerged) | verified |
| A failure type written in an annotation is open ("at least these cases") | ADR 0006 on `origin/adr-0006-effect-services-failures` (unmerged) | verified |
| The formatter can write inferred annotations onto exported definitions | ADR 0007 | verified |
| What the eight surveyed languages do | the note, which marks its own unverified sentences | as the note states |

## Conventions in the samples
- Each sample shows Paren first, then Curry, in one block. `//` and `--` comments are placeholders, as are `fn`, `let`, `pub`, `import`, `exposing`, `as`, `instance` and every module name. Spelling them is not part of this ticket, except where a decision says so.
- Imports name modules, never files, in every option. An import that carried the file ending would break each importer when the formatter converts a file, since ADR 0008 changes the ending on conversion. TypeScript is the counter-example: a source imports `"./math.js"`, and the handbook lists the runtime error for getting it wrong ([Modules, Theory](https://www.typescriptlang.org/docs/handbook/modules/theory.html)).
- The running example is a `Lines` module with a public `count`, a private helper `isCounted`, and a type `Stats`.

## 1. How a module name maps to a file and folder
### 1A. The path is the name; the file has no header
```text
// src/Text/Lines.p.pnk        is module Text.Lines
pub fn count(text: String): Int = ...

-- src/Text/Lines.c.pnk        is module Text.Lines
pub count : String -> Int
```
- Optimises: one fact, stated once. A person or an agent finds the file from the name with no search (ADR 0007). The both-forms error of ADR 0008 is a directory listing.
- Costs: renaming a module is a file move, and a pasted file does not say what it is.
- How others answer: Gleam ("comes from the name of the file it's in", [tour](https://tour.gleam.run/everything/)) and OCaml ("always derives the module name" from the file, [manual](https://ocaml.org/manual/5.3/comp.html)) accept it; tools print the name. A rename command that moves the file and rewrites importers closes the first cost *(inference)*.

### 1B. A header names the module; the path is free
```text
// src/anything/count.p.pnk
module Text.Lines
pub fn count(text: String): Int = ...

-- src/anything/count.c.pnk
module Text.Lines
pub count : String -> Int
```
- Optimises: folders can follow team structure, not module names. A file is self-describing.
- Costs: finding a module means reading every header. Two files claiming one name, including a Paren and a Curry file, are found only by that scan.
- How others answer: PureScript's compiler takes a list of source files and reads each header *(memory, per the note)*; the Haskell Report says nothing about files. Under ADR 0009 the scan is one cached query *(inference)*.

### 1C. Header and path must agree
```text
// src/Text/Lines.p.pnk
module Text.Lines exposing (count)

-- src/Text/Lines.c.pnk
module Text.Lines exposing (count)
```
- Optimises: both benefits above. The header is also the natural place for an export list (2B).
- Costs: two things to change on a rename, and a new error ("header says X, path says Y").
- How others answer: Elm (module `Post` "would need to live in" `src/Post.elm`, [guide](https://guide.elm-lang.org/webapps/modules.html)) and GHC (`A.B.C` at `A/B/C.hs`, [user guide](https://ghc.gitlab.haskell.org/ghc/doc/users_guide/separate_compilation.html)). The formatter can rewrite the header from the path *(inference)*.

### 1D. Modules form a tree declared in source, and may be written inline
```text
// src/Text.p.pnk
pub module Lines                         // loads src/Text/Lines.p.pnk or Lines.c.pnk
module Internal { fn isCounted(line: String): Bool = ... }

-- src/Text.c.pnk
pub module Lines
module Internal { isCounted : String -> Bool; isCounted line = ... }
```
- Optimises: small private modules without a file each, and visibility that follows the tree.
- Costs: a module is no longer a file, so "per-module build" (ADR 0005) needs a definition. A missing `module` line orphans a file silently. An inline module takes its file's syntax, so the formatter cannot convert it alone.
- How others answer: Rust. "Every source file is a module, but not every module needs its own source file" ([Modules](https://doc.rust-lang.org/reference/items/modules.html)); it compiles the whole crate as one unit.

Sub-questions for any option: whether file names carry the module's capitals (`Lines.p.pnk`, as Elm and GHC) or the compiler capitalises (`lines.p.pnk`, as OCaml), which matters on case-insensitive file systems *(inference)*; and the source root (Elm lists `source-directories`).

## 2. What is exported by default, and how exports are stated
### 2A. Private by default; a marker on each exported definition
```text
pub type Stats = { lines: Int, blank: Int }
pub fn count(text: String): Int = String.lines(text) |> List.filter(isCounted, _) |> List.length
fn isCounted(line: String): Bool = not(String.isBlank(line))
pub type alias Stats = { lines : Int, blank : Int }
pub count : String -> Int
count text = String.lines text |> List.filter isCounted |> List.length
isCounted line = not (String.isBlank line)
```
- Optimises: visibility is read at the definition and changed in one place. Nothing is public by accident.
- Costs: the surface is scattered through the file. In Curry the marker has to sit on the signature line or the definition line, and a definition with no signature needs a rule.
- How others answer: Gleam (`pub`), Rust (`pub`, plus scoped `pub(crate)`), TypeScript (`export`). A command that prints a module's surface gathers it (ADR 0007 already requires what the editor shows to be a command).

### 2B. Private by default; one export list in the header
```text
module Text.Lines exposing (Stats, count)
type Stats = { lines: Int, blank: Int }
fn count(text: String): Int = ...
fn isCounted(line: String): Bool = ...
module Text.Lines exposing (Stats, count)
type alias Stats = { lines : Int, blank : Int }
count text = ...
isCounted line = ...
```
- Optimises: the whole surface in the first lines, identical in both syntaxes, so the formatter has no conversion rule.
- Costs: every export is two edits, and the list can name what no longer exists. Needs a header, so it excludes 1A.
- How others answer: Elm (`exposing`, [guide](https://guide.elm-lang.org/webapps/modules.html)). There a sum type is listed as `Stats` to hide its cases and `Stats(..)` to export them *(memory)*.

### 2C. Public by default; an optional export list narrows it
```text
// no list: Stats, count and isCounted are all exported
fn isCounted(line: String): Bool = ...

-- no list: Stats, count and isCounted are all exported
isCounted line = ...
```
- Optimises: nothing to write in scripts and first programs.
- Costs: every helper in a published package is API, so under ADR 0005's publish check renaming `isCounted` is a breaking change.
- How others answer: Haskell and PureScript *(memory, per the note)* by a convention of always writing the list; OCaml by adding an `.mli`. Pynkie could make the list required at publish only *(inference)*.

Sub-question for all three: how a sum type is exported without its cases, so a module controls construction. Gleam has an opaque type and Roc has `::` (both in the note); Elm omits `(..)` *(memory)*.

## 3. Import forms, and whether everything can be imported unqualified
The use site is where the syntaxes differ: `Lines.count(text)` and `Lines.count text`.

### 3A. Qualified by default, alias, selective list; no open import
```text
import Text.Lines                        // Lines.count(text)
import Text.Lines as L                   // L.count(text)
import Text.Lines exposing (count, Stats)   // count(text)
import Text.Lines                        -- Lines.count text
import Text.Lines as L                   -- L.count text
import Text.Lines exposing (count, Stats)   -- count text
```
- Optimises: every name's origin is in the file. A dependency that adds an export cannot break or shadow anything, so an addition is always a minor change for the publish check.
- Costs: operators (ADR 0008) and common types need a selective import each. Long import blocks.
- How others answer: Gleam has exactly these forms and says "Generally it is best to use qualified imports", with types imported unqualified ([tour](https://tour.gleam.run/everything/)). A formatter fix that adds the missing import handles the block.

### 3B. As 3A, plus an explicit open import
```text
import Text.Lines exposing (..)          // count(text), and every other export
import Text.Lines exposing (..)          -- count text, and every other export
```
- Optimises: DSL-like modules (parsers, HTML) read without qualifiers.
- Costs: a reader cannot tell where `count` comes from. A new export in the dependency can collide with a local name, so additions stop being safely minor.
- How others answer: Elm allows it and recommends `exposing` on "zero or one of your imports". Pynkie's formatter could expand `(..)` to the names used when a package is published *(inference)*.

### 3C. Open by default; qualifying is the opt-in
```text
import Text.Lines                        // count(text)
import Text.Lines as Lines               // Lines.count(text)
import Text.Lines                        -- count text
import Text.Lines as Lines               -- Lines.count text
```
- Optimises: the shortest import line and the Haskell habit.
- Costs: as 3B, on every import.
- How others answer: Haskell and PureScript; PureScript's docs advise explicit lists to avoid conflicts ([Modules](https://raw.githubusercontent.com/purescript/documentation/master/language/Modules.md)).

Sub-questions: whether the default qualifier is the last segment (`Lines`, as Gleam) or the full name (`Text.Lines`); and whether any module is imported without being asked for. The note does not cover default imports. If the standard library gets one and user packages cannot, that touches ADR 0005's rule that the standard library has no capability a user package lacks.

Instances are never named in an import in any option: Haskell's Report says they "cannot be explicitly named on import or export lists" ([§5.4](https://www.haskell.org/onlinereport/haskell2010/haskellch5.html)), and with one instance per program there is nothing to select.

## 4. Whether import cycles are allowed, and at what unit
Sample: `Team` holds `User`s and `User` names its `Team`.

```text
// Team.p.pnk                            // User.p.pnk
import User                              import Team
pub type Team = { members: List<User.User> }     pub fn teamName(u: User): String = Team.name(u.team)

-- Team.c.pnk                            -- User.c.pnk
import User                              import Team
pub type alias Team = { members : List User.User }   teamName u = Team.name u.team
```

### 4A. No cycles between modules
- Result: the sample is an error naming both imports. The fix is one module, or a third holding both types.
- Optimises: the module is the unit of per-module builds with no further rule, and JavaScript output has no module cycle.
- Costs: forced merges and a shared "Types" module, which Haskell users call an architecture smell ([Discourse](https://discourse.haskell.org/t/hs-boot-files-should-i-use-them/9164)).
- How others answer: Elm, PureScript, Gleam and OCaml ban them. Elm's hint lists merging first and treats 400 to 1000 line modules as normal ([hint](https://raw.githubusercontent.com/elm/compiler/master/hints/import-cycles.md)).

### 4B. Cycles allowed inside a package; packages form no cycle
- Result: the sample compiles as written.
- Optimises: code is organised by meaning, not by dependency order.
- Costs: Elm's stated one: "If you change *one* of them, you must now recompile *all* of them." The per-module unit of ADR 0005 becomes the group of modules in a cycle. In JavaScript a cycle can read a binding before its module has run *(memory, per the note)*.
- How others answer: Rust checks the crate as one unit and is incremental inside it by queries, where an unchanged result stops recomputation of its dependents ([rustc dev guide](https://rustc-dev-guide.rust-lang.org/queries/incremental-compilation.html)); ADR 0009 chose that design. For the run-time hazard, OCaml requires each cycle to pass through functions and still has a run-time error ([recursive modules](https://ocaml.org/manual/5.3/recursivemodules.html)); Pynkie could emit a cycle group as one JavaScript module, or reject a top-level value that needs another in its own cycle at compile time *(inference)*.

### 4C. Cycles allowed where the interface is known without checking bodies
- Result: the sample compiles if every definition used across the cycle carries a type annotation (`teamName` in Curry would need its signature).
- Optimises: the freedom of 4B while each module is still checked alone against its neighbours' annotations.
- Costs: depends on decision 8, and a cycle through inferred definitions is an error that must explain itself.
- How others answer: GHC needs a hand-written `hs-boot` file, which users report must be kept in sync by hand and gives poor errors (same Discourse thread). TypeScript's `isolatedDeclarations` shows an interface can be produced from annotated exports without the checker ([5.5 notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-5.html)). Reading the interface from annotations in place, with no second file, is *(inference)*.

## 5. Where an instance may be declared, and how one-per-program is checked
ADR 0003 says "beside the type or the class". PureScript reads that as the same module, Rust as the same crate. Sample: `Stats` is defined in `Text.Lines`, `Show` in the standard library.

### 5A. In the module that defines the type, or the module that defines the type class
```text
// src/Text/Lines.p.pnk                  legal: the type lives here
instance Show<Stats> { fn show(s) = "${s.lines} lines" }
// src/Text/Report.p.pnk                 error: neither Show nor Stats is defined here

-- src/Text/Lines.c.pnk                  legal
instance Show Stats where { show s = "${s.lines} lines" }
-- src/Text/Report.c.pnk                 error
```
- The check: compiling a module looks only at that module. Two instances for one pair would have to sit in the type's module and the class's module, which must then import each other; under 4A that cannot happen and under 4B the two are one unit *(inference)*. Both build modes run the same local check.
- Optimises: the instance is found by opening one of two files, and the interface a dependent reads is the module's own.
- Costs: modules grow, and a type's module imports every class it has an instance of.
- How others answer: PureScript ("Banning orphan instances also ensures global uniqueness of instances", [Type classes](https://raw.githubusercontent.com/purescript/documentation/master/language/Type-Classes.md)). Deriving (ADR 0003) keeps most instances to one line.

### 5B. Anywhere in the package that defines the type or the type class
```text
// src/Text/Report.p.pnk                 legal: same package as Stats
instance Show<Stats> { fn show(s) = "${s.lines} lines" }

-- src/Text/Report.c.pnk                 legal
instance Show Stats where { show s = "${s.lines} lines" }
```
- The check: each package keeps an index of its instance heads (type class and type, no bodies). A duplicate inside the package is found in the index; across packages one of the two depends on the other and sees its index. Instance lookup reads the index, never the import list, or a module's meaning would depend on what it imports and ADR 0005's identical-behaviour rule would fail *(inference)*.
- Optimises: instances can be grouped (`Text.Lines.Json`), and a type's module need not import every class.
- Costs: finding an instance needs a tool. The compiled module imports a file its source never names. GHC's version of this cost is reading "the interface file of every orphan module", "usually wasted work" ([separate compilation](https://ghc.gitlab.haskell.org/ghc/doc/users_guide/separate_compilation.html)).
- How others answer: Rust ("only if either the trait or at least one of the types ... is defined in the current crate", [Implementations](https://doc.rust-lang.org/reference/items/implementations.html)). The index is a small cached query under ADR 0009 *(inference)*.

Sub-question for both: a type class with several parameters. PureScript allows the instance with the class or with at least one of its types, and defers the functional-dependency rule to a blog post. Two type modules that do not import each other could then both declare one, which the local check of 5A does not see; the index of 5B does.

## 6. A third package cannot join a type class and a type
`@x/json` defines `Encode`; `@y/money` defines `Money`; neither depends on the other; `@z/bridge` wants `Encode` for `Money`. Under 5A and 5B it may not declare it. Rust users call this "one big reason why it's difficult to build new popular crates built around traits" ([project goal](https://github.com/rust-lang/rust-project-goals/blob/main/src/2024h2/Relaxing-the-Orphan-Rule.md)). The options combine; the decision is which exist and which is the documented answer.

### 6A. A wrapper type
```text
pub type JsonMoney { JsonMoney(Money) }
instance Encode<JsonMoney> { fn encode(JsonMoney(m)) = Json.string(Money.format(m)) }
pub type JsonMoney = JsonMoney Money
instance Encode JsonMoney where { encode (JsonMoney m) = Json.string (Money.format m) }
```
- Optimises: no new rule; ADR 0003 already says "Different behaviour needs a wrapper type".
- Costs: the wrapper "propagates throughout" and needs `Money`'s other instances again; PureScript users call it a "worse user experience" ([Discourse](https://discourse.purescript.org/t/some-thoughts-on-type-class-instances-in-libraries/2680)).
- How others answer: PureScript documents it. ADR 0003's deriving could give the wrapper every instance of the wrapped type in one line *(inference)*.

### 6B. An optional dependency: `@y/money` declares the instance in a module built only when `@x/json` is installed
```text
// @y/money, src/Money/Json.p.pnk        compiled only when @x/json is present
instance Encode<Money> { fn encode(m) = Json.string(Money.format(m)) }

-- @y/money, src/Money/Json.c.pnk
instance Encode Money where { encode m = Json.string (Money.format m) }
```
- Optimises: a real instance beside the type, with no cost to users who lack `@x/json`.
- Costs: one of two maintainers must agree; "a library can't be considered useful until it implements all of 25 different utility crates' traits" ([rfcs#1856](https://github.com/rust-lang/rfcs/issues/1856)). A PureScript reply doubted conditional modules fit incremental compilation. How npm states an optional dependency was not checked.
- How others answer: Cargo features, with `serde` as its own example ([features](https://doc.rust-lang.org/cargo/reference/features.html)).

### 6C. Explicit values: the type class's package also takes the implementation as an argument
```text
// @z/bridge
pub let moneyEncoder: Encoder<Money> = Encoder.string |> Encoder.contramap(Money.format, _)
// user: Json.encodeWith(moneyEncoder, price)

-- @z/bridge
moneyEncoder : Encoder Money
moneyEncoder = Encoder.string |> Encoder.contramap Money.format
-- user: Json.encodeWith moneyEncoder price
```
- Optimises: the bridge is an ordinary published value; no instance rule is involved.
- Costs: implicit composition is lost (`List<Money>` needs `Encoder.list(moneyEncoder)`), and libraries carry two APIs.
- How others answer: given in the PureScript thread as "stop using classes for codecs". Elm has only this.

### 6D. The application, and only the application, may declare the missing instance
```text
// the app's Main.p.pnk; @z/bridge exports encodeMoney as a plain function
instance Encode<Money> { fn encode(m) = Bridge.encodeMoney(m) }

-- the app's Main.c.pnk
instance Encode Money where { encode m = Bridge.encodeMoney m }
```
- Optimises: the join works with no wrapper and no maintainer's consent. Nothing depends on an application, so no one downstream can be broken, and a duplicate appears as an error in the one program that has it.
- Costs: uniqueness now needs a program-wide index of instance heads in both build modes (the 5B index, one level up). If `@y/money` later adds the instance the application stops compiling until it deletes its own. **Amends ADR 0003**, since the application is beside neither.
- How others answer: no surveyed language ships it. Rust's goal to try it for binary crates was not accepted for 2024 (same project-goal page).

## 7. Re-exports, and what they do to the publish-time diff
Sample: the package's front module `Text` republishes `count` from `Text.Lines`. The spelling follows decision 2; `pub import` is shown.

```text
// src/Text.p.pnk
pub import Text.Lines exposing (count, Stats)

-- src/Text.c.pnk
pub import Text.Lines exposing (count, Stats)
```

### 7A. No re-exports
- Result: the sample is an error. `Text` must define a wrapper, `pub fn count(text) = Lines.count(text)`, and cannot republish `Stats` as the same type.
- Optimises: an export's home is where it is written. The publish diff reads each module alone.
- Costs: the public shape is the file layout. Elm users report duplicated types, constructor functions in place of matching, and difficulty with "a single exposed module" ([Discourse](https://discourse.elm-lang.org/t/how-to-re-export-values-and-types-from-a-module/3142)).
- How others answer: Elm refused because "breaking changes in the dependency are suddenly breaking changes in this module" ([elm/compiler#931](https://github.com/elm/compiler/issues/931)). A package-level surface (9A) softens the cost.

### 7B. Re-export only from modules of the same package
- Result: the sample is legal; `pub import Json exposing (Value)` from another package is an error.
- Optimises: a front module over private internals, while the diff still reads only the package's own source, so Elm's objection does not arise.
- Costs: a package cannot bundle a dependency's names into its own API, so users import both. A dependency's types still appear inside exported signatures, so the diff must account for dependency versions in every option *(inference)*.
- How others answer: no surveyed language draws this line; it is Rust's `pub use` restricted to the crate *(inference)*.

### 7C. Re-export anything, including another package's names
- Result: both lines above are legal.
- Optimises: umbrella packages and preludes built by anyone, which fits ADR 0005's "no privileged packages".
- Costs: the package's surface varies with the version of the dependency installed. A wildcard form makes a dependency's new name the package's new name. TypeScript measured the compile cost of `export *` chains ([TypeScript#64719](https://github.com/microsoft/TypeScript/issues/64719)).
- How others answer: Haskell and PureScript (`module X`), Rust (`pub use`), OCaml (`include`), TypeScript. For the diff, the compiler can treat a re-exported dependency's major version as part of the package's own, and refuse the wildcard form across packages *(inference)*.

In all three a re-exported type is the same type, so its instances come with it and decision 5 is unaffected.

## 8. Whether exported definitions must carry type annotations
ADR 0003: "By convention, later a warning, exported definitions are annotated."

```text
pub fn count(text: String): Int = ...    // annotated
pub fn count(text) = ...                 // inferred
pub count : String -> Int                -- annotated
count text = ...
pub count text = ...                     -- inferred
```

### 8A. Convention, then a warning (ADR 0003 as written)
- Optimises: full inference everywhere, as ADR 0003 promises.
- Costs: a module's interface exists only after its bodies are checked, so interfaces cannot be produced in parallel and option 4C is unavailable. A body edit can change an exported type unnoticed until the publish diff.
- How others answer: GHC fingerprints each declaration in the interface and skips dependents whose inputs are unchanged ([separate compilation](https://ghc.gitlab.haskell.org/ghc/doc/users_guide/separate_compilation.html)); a query compiler gets the same cutoff (ADR 0009).

### 8B. Required when a package is published; a warning otherwise
- Optimises: published APIs are deliberate, and the publish diff compares what the author wrote. Applications and scripts keep 8A.
- Costs: two rule sets, and the build-time benefits of 8C do not reach application code.
- How others answer: TypeScript's team recommends annotating exported types ([Performance](https://github.com/microsoft/TypeScript/wiki/Performance)) without requiring it. ADR 0007's formatter writes the annotations, so the cost at publish is one command.

### 8C. Required on every exported definition
- Optimises: a module's interface is read from its text, so modules check in parallel, 4C becomes possible, and a signature is always there for a reader or an agent.
- Costs: **amends ADR 0003**, which makes annotations optional outside higher-rank types. Under ADR 0006 an annotated failure type is open, so an annotation may not pin an exported `Effect`'s failures or services; whether a required annotation is read as closed is a question for that ADR.
- How others answer: TypeScript's opt-in `isolatedDeclarations`, whose notes say it "may not be the right choice" for every project. ADR 0007's formatter makes the typing cost zero.

OCaml's separate `.mli` file is the fourth known answer. With two syntaxes it adds the question of which syntax an interface file is written in, so it is listed here and not developed.

## 9. How a package states its public surface
Sample: `@pynkie/text` wants `Text.Lines` public and `Text.Lines.Internal` usable only inside the package. The mechanism here is not source syntax in 9A and 9D, so those samples are the same for both; the module sources are shown in both.

### 9A. The package manifest lists the exposed modules
```text
// manifest (file and format undecided)        exposed-modules: [Text, Text.Lines]
// src/Text/Lines/Internal.p.pnk:  pub fn isCounted(line: String): Bool = ...
-- src/Text/Lines/Internal.c.pnk:  pub isCounted : String -> Bool
```
- Optimises: the surface is one list, readable without the compiler. `pub` keeps one meaning: visible to other modules.
- Costs: a second place to edit, and a second list beside whatever npm's own manifest says about entry points.
- How others answer: Elm's `exposed-modules` ([elm.json](https://raw.githubusercontent.com/elm/compiler/master/docs/elm.json/package.md)) and Roc's package header. The compiler can write npm's entry points from the list *(inference)*.

### 9B. Visibility levels in source: public, package, private
```text
pub(package) fn isCounted(line: String): Bool = ...
pub fn count(text: String): Int = ...
pub(package) isCounted : String -> Bool
pub count : String -> Int
```
- Optimises: one mechanism for modules and packages; an internal helper is marked where it is written.
- Costs: the surface is scattered across files, and a third level must be taught. Fits 2A, not 2B.
- How others answer: Rust's `pub(crate)`, where a public item is reachable only if its ancestor modules are ([Visibility](https://doc.rust-lang.org/reference/visibility-and-privacy.html)). A command prints the surface; the publish diff already computes it.

### 9C. The package's root module is its surface
```text
// src/Text.p.pnk is all that importers of @pynkie/text can see
pub import Text.Lines exposing (count, Stats)

-- src/Text.c.pnk
pub import Text.Lines exposing (count, Stats)
```
- Optimises: one file is the API, and file layout is free to change.
- Costs: needs 7B or 7C. Large packages get one flat namespace or nested re-exports.
- How others answer: Dune wraps a library under one top-level module by default ([library stanza](https://dune.readthedocs.io/en/stable/reference/dune/library.html)); Rust's crate root with `pub use`.

### 9D. A naming convention marks internal modules; nothing is enforced
```text
// manifest: internal-modules: [Text.Lines.Internal]; other packages may still import it
-- the same manifest line serves Curry modules
```
- Optimises: an escape hatch for users who need an internal.
- Costs: either the publish diff ignores internals and their users break without warning, or it counts them and nothing is internal.
- How others answer: Gleam, where the note reports internal modules stay importable and carry no stability promise ([gleam.toml](https://gleam.run/documentation/gleam-toml-reference)).

## The line counter under two combinations
Two modules: `Lines` is pure, `Main` performs effects. Standard-library names and the failure-case spelling (ADR 0006) are placeholders. Whether `List`, `String` and `Effect` need an import is the default-import sub-question of decision 3; they are imported here.

### Combination X: 1A, 2A, 3A (path names the module, `pub`, qualified imports)
```text
// src/Lines.p.pnk
import Std.String
import Std.List
pub fn count(text: String): Int =
  String.lines(text) |> List.filter(isCounted, _) |> List.length
fn isCounted(line: String): Bool = not(String.isBlank(line))

// src/Main.p.pnk
import Lines
import Std.List
import Std.Effect
import Std.Process
import Std.File
import Std.Console
pub let main = do {
  args <- Process.args
  path <- List.head(args) |> Effect.fromOption(MissingArg, _)
  text <- File.readText(path)
  Console.log("${path}: ${Lines.count(text)} lines")
} handle {
  MissingArg -> Console.error("usage: lines <file>")
  NotFound(p) -> Console.error("no such file: ${p}")
}

-- src/Lines.c.pnk
import Std.String
import Std.List
pub count : String -> Int
count text = String.lines text |> List.filter isCounted |> List.length
isCounted : String -> Bool
isCounted line = not (String.isBlank line)

-- src/Main.c.pnk
import Lines
import Std.List
import Std.Effect
import Std.Process
import Std.File
import Std.Console
pub main = do {
  args <- Process.args
  path <- List.head args |> Effect.fromOption MissingArg
  text <- File.readText path
  Console.log "${path}: ${Lines.count text} lines"
} handle {
  MissingArg -> Console.error "usage: lines <file>"
  NotFound p -> Console.error "no such file: ${p}"
}
```

The program may also mix: `Lines.c.pnk` beside `Main.p.pnk` changes no line of either file.

### Combination Y: 1C, 2B, 3B (header with export list, one open import)
Only the lines that differ from X are shown. The bodies lose `pub` and are otherwise the same.

```text
// src/Lines.p.pnk
module Lines exposing (count)
import Std.String
import Std.List exposing (..)            // filter(isCounted, _) |> length

// src/Main.p.pnk
module Main exposing (main)
import Lines exposing (count)            // "${path}: ${count(text)} lines"

-- src/Lines.c.pnk
module Lines exposing (count)
import Std.String
import Std.List exposing (..)            -- filter isCounted |> length

-- src/Main.c.pnk
module Main exposing (main)
import Lines exposing (count)            -- "${path}: ${count text} lines"
```

In Y the header and import lines are identical in both syntaxes. In X the only syntax-specific module line is where `pub` sits on a Curry definition.

## Summary
| # | Decision | Options | Depends on |
|---|---|---|---|
| 1 | Module name to file | A path only · B header only · C both, must agree · D declared tree with inline modules | 2B needs a header (B or C) |
| 2 | Default visibility and export statement | A private, `pub` marker · B private, header list · C public unless listed | 9B fits A |
| 3 | Import forms | A qualified, alias, selective, no open import · B plus explicit open import · C open by default | publish diff (ADR 0005) |
| 4 | Import cycles | A none · B allowed inside a package · C allowed across annotated definitions | C needs 8C, or 8B for packages |
| 5 | Where an instance may sit | A module of the type or class · B package of the type or class | check for A leans on 4 |
| 6 | Third package joining class and type | A wrapper · B optional dependency · C explicit values · D application-only instance | D needs a program-wide index |
| 7 | Re-exports | A none · B own package only · C anything | 9C needs B or C |
| 8 | Annotations on exports | A convention and warning · B required at publish · C required always | 4C, ADR 0006 |
| 9 | Package surface | A manifest list · B visibility levels · C root module · D convention only | 7, 2 |

## Conflicts and tensions with recorded ADRs
Two options would amend an ADR:

- **6D amends ADR 0003.** An instance declared by the application is beside neither the type nor the type class.
- **8C amends ADR 0003.** It turns "by convention, later a warning" into an error and adds a second case where an annotation is required.

The rest are tensions an option must answer, not contradictions:

- **ADR 0003, "beside".** 5A and 5B are both readings of it; the ADR does not pick one.
- **ADR 0005, identical behaviour in both build modes.** 5B and 6D hold only if instance lookup never reads the import list. 4B holds only if a cycle group is one unit in both modes and top-level values in a cycle are ordered or rejected at compile time.
- **ADR 0005, publish-time diff.** 2C makes every helper API. 3B and 3C make an added export able to break an importer, so "minor" stops being safe for additions. 7C makes a package's surface depend on a dependency's version. 9D leaves undefined whether internal modules are diffed.
- **ADR 0005, no privileged packages.** A default import set (decision 3) is a privilege unless any package can supply one.
- **ADR 0006 (unmerged), open annotations.** Under 8B and 8C an annotated export may not fix its failures and services, which weakens "the interface is the annotation".
- **ADR 0008 (unmerged), one form per module.** Under 1B the both-forms error needs every header read. Under 1D an inline module cannot be converted apart from its file.
- **ADR 0007.** 1B makes a module's file unknowable from its name without a query; 2A, 5B and 9B each rely on a command that prints what the source scatters.

Not covered, because the note has no source for it: default imports and preludes, how npm states optional dependencies and entry points, and Roc's current rules.
