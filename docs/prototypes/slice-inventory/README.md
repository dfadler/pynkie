# Slice inventory: what the line counter reaches of everything decided

Input for [First slice scope](https://github.com/dfadler/pynkie/issues/40). It lists every feature and requirement the ADRs decide and marks, as a fact about the program, whether the line counter of [issue 33](https://github.com/dfadler/pynkie/issues/33) reaches it. It recommends nothing: a mark says what the program touches, not what the slice should build.

Sources read: ADRs 0001 to 0011 on `main` (commit `34a4ac5`), ADR 0012 on branch `adr-0012-built-in-types`, `GLOSSARY.md`, issues 33 and 40, and the map (issue 2). Nothing was compiled or run; no compiler exists.

## The three marks

- **needed**: the line counter as issue 33 specifies it cannot be built, run or checked without this.
- **touched**: the program uses it, but a narrower form would give the same test results. The reason names that form.
- **not exercised**: nothing in the program or its tests reaches it.

Two conventions keep the marks factual:

- **Refusal only.** A rule whose whole effect is to refuse some other program (exhaustive matching, `main` refused while a failure is unhandled, one instance per type) is marked not exercised. The line counter is a program the rule accepts, and issue 33's tests never feed the compiler a program it must refuse.
- **"The tests"** are issue 33's four checks and nothing else: text and exit code for a real file, text and exit code for a missing file, the same on Bun and Deno, and a TypeScript file that type-checks against the emitted `.d.ts`. The two syntax versions must also compile to identical JavaScript.

## The program, written by hand

Each syntax version is its own package, because ADR 0008 says "A module may not exist in both forms" (see gap C1). Every `[Gn]` marks a spelling that no ADR fixes; the list follows the code. Where the round-two agent guides (`docs/prototypes/agent-guide-experiment/round-2/`) have a spelling, the guess follows them, but those guides are not decisions.

### Paren

```text
// linecount-paren/src/Text/Lines.p.pnk        module Text.Lines (ADR 0011)   [G1]
pub fn count(text: String): Int =              // [G2]
  String.lines(text) |> List.length            // [G3] [G12]
```

```text
// linecount-paren/src/Main.p.pnk              module Main
import Text.Lines                              // ADR 0011: gives Lines.count

failure NoPath                                 // [G4]
failure NotFound(path: String)                 // [G4]

type FileSystem = { read: (String) -> Effect<String, NotFound> }    // [G5] [G6]

foreign js "node:fs/promises" fn readFile(path: String, encoding: String): Effect<String, NotFound>
  throws NotFound(path)                                             // [G7]
foreign js "node:process" let argv: Effect<List<String>>            // [G7] [G8]
foreign js "node:process" fn exit(code: Int): Effect<Unit>          // [G7] [G9]
foreign js "console.log" fn print(line: String): Effect<Unit>       // [G7]
foreign js "console.error" fn printError(line: String): Effect<Unit>

let realFs = { read: path -> readFile(path, "utf8") }               // [G10]

fn run(args) = do {                                                 // [G11]
  path <- List.drop(2, args) |> List.head |> Result.fromOption(NoPath)   // [G3] [G8] [G13]
  text <- fs.read(path)                                             // [G5]
  print(Int.toText(Lines.count(text)))                              // [G14]
}

pub let main = do {                                                 // [G15]
  args <- argv
  run(args)
}
  provide { fs: realFs }                       // ADR 0008: a line starting with `provide` continues
  handle {                                     // ADR 0008: a line starting with `handle` continues
    NoPath -> do {
      printError("usage: linecount <file>")
      exit(2)
    }
    NotFound(path) -> do {
      printError("linecount: no such file: ${path}")                // [G16]
      exit(1)
    }
  }
```

### Curry

```text
-- linecount-curry/src/Text/Lines.c.pnk        module Text.Lines              [G1]
pub count : String -> Int                      -- [G2] [G6]
count text = String.lines text |> List.length  -- [G3] [G12]
```

```text
-- linecount-curry/src/Main.c.pnk              module Main
import Text.Lines

failure NoPath                                 -- [G4]
failure NotFound (path : String)               -- [G4]

type alias FileSystem = { read : String -> Effect<String, NotFound> }   -- [G5] [G6] [G17]

foreign js "node:fs/promises" readFile : String -> String -> Effect<String, NotFound>
  throws NotFound path                                              -- [G6] [G7]
foreign js "node:process" argv : Effect<List<String>>               -- [G7] [G8] [G17]
foreign js "node:process" exit : Int -> Effect<Unit>                -- [G7] [G9]
foreign js "console.log" print : String -> Effect<Unit>             -- [G7]
foreign js "console.error" printError : String -> Effect<Unit>

realFs = { read: \path -> readFile path "utf8" }                    -- [G10]

run args = do {                                                     -- [G11]
  path <- List.drop 2 args |> List.head |> Result.fromOption NoPath -- [G3] [G8] [G13]
  text <- fs.read path                                              -- [G5]
  print (Int.toText (Lines.count text))                             -- [G14]
}

pub main = do {                                                     -- [G15]
  args <- argv
  run args
}
  provide { fs: realFs }
  handle {
    NoPath -> do {
      printError "usage: linecount <file>"
      exit 2
    }
    NotFound path -> do {
      printError "linecount: no such file: ${path}"                 -- [G16]
      exit 1
    }
  }
```

### The TypeScript consumer and the expected runs

```ts
// consumer/check.ts                                                   [G18]
import { count } from "../linecount-paren/out/Text/Lines.js"
const n: number = count("a\nb\n")
```

```text
$ node out/Main.js notes.txt        -> stdout "2\n", exit 0            [G19]
$ node out/Main.js missing.txt      -> stderr "linecount: no such file: missing.txt\n", exit 1
```

The `NoPath` branch (no argument given) is in the program because taking the first argument can come back empty and `main` may not leave a failure unhandled (ADR 0006). Issue 33's tests do not run that branch.

### Guesses: syntax and names no ADR fixes

| # | What was guessed | What the ADRs do say |
|---|---|---|
| G1 | The source root is `src/`, and comments are `//` in Paren and `--` in Curry. | ADR 0011 uses `src/Text/Lines.p.pnk` as its example but leaves the manifest, which would name the root, undecided. No ADR fixes comment syntax. |
| G2 | How a function and a value are defined: `fn name(params): Type = body` and `let` in Paren; an equation `name params = body` with a separate `name : Type` line in Curry; where `pub` goes in Curry. | ADR 0004 says Paren is "expression-based with no `return`" and Curry has "curried functions". ADR 0011 says a definition "carries `pub`". Neither gives the definition form. |
| G3 | The pipe is spelt `\|>`. | ADR 0008 says "a pipe fills the last argument" and that a line may start with "a pipe"; it never spells it. |
| G4 | How a failure case is declared (`failure Name(field: Type)`), and how Curry names a case's field so both versions give the same runtime form. | ADR 0006: "Failure cases are declared before use". No form is given, and the round-two Curry guide writes positional fields (`Unreadable String`). |
| G5 | How a service is defined and used: a record type named `FileSystem`, provided under the name `fs`, and reached inside an effect by writing `fs.read(path)`. | ADR 0006: "A service is a named value an effect needs". ADR 0008 gives only `effect provide { fs: realFs }`. Issue 38 owns "How is a service defined and named". |
| G6 | How a function type is written, and how it shows the declared parameter count: `(String) -> T` in Paren; in Curry `String -> String -> T` is read as two parameters. | ADR 0008: "A function that returns a function is a different type from a two-parameter function". No ADR writes either type (see gap C3). |
| G7 | The whole foreign declaration: the keyword, the target tag `js`, how the JavaScript module and name are given, and `throws NotFound(path)` for turning a `throw` into a typed failure. | ADR 0005: declarations are "typed", "per output target", and each "says whether a JavaScript `throw` becomes a typed failure or a crash". No spelling exists. |
| G8 | Arguments come from a foreign `process.argv`, whose first two entries are dropped. | Issue 33 leaves "how command-line arguments reach `main`" to issue 38. |
| G9 | The exit code is set by a foreign `process.exit`. | Issue 33 leaves "how a program sets its exit code" to issue 38. |
| G10 | Lambdas: `x -> e` in Paren, `\x -> e` in Curry; record literals `{ field: value }`. | ADR 0008 uses `x -> f(x, b)` once, in prose. Record literals appear only inside `with` and `provide`. |
| G11 | A block of steps is `do { ... }`, a step may have no name, and the last step is the block's value. | ADR 0008 fixes only `name <- effect` and `(<- effect)`. ADR 0004 says Curry's sequencing is "written with braces". |
| G12 | `String.lines` and `List.length` exist with those names. | ADR 0012 defines what a line is, and says of text "There is no function called `length`". No ADR names a library function except `List.map` (ADR 0003, ADR 0008). |
| G13 | `List.drop`, `List.head` returning `Option`, and `Result.fromOption(failure, option)` exist; a `Result` step sits in an `Effect` block. | ADR 0006: "A pure step that can fail sequences straight into an effect block." See gap C2. |
| G14 | An `Int` becomes text through `Int.toText`. | ADR 0003 says printing is a built-in derivable type class; no ADR names the function or the instance for `Int`. |
| G15 | `main` is a `pub` value named `main` that takes nothing. Left without an annotation. | ADR 0002: the runtime performs effects "starting from `main`". ADR 0006: "Closed is written explicitly, at `main`" (see gap C5). Issue 38 owns "what does `main` receive from the platform". |
| G16 | String literals use double quotes and `${}` interpolation. | No ADR mentions string literal syntax. |
| G17 | In Curry, a type applied to arguments is written `Effect<String, NotFound>` and `List<String>`, and a record type needs `type alias`. | ADR 0008 writes `Effect<String, AppError, FileSystem>` "in both syntaxes". The round-two Curry guide writes `Effect value failure` and `List a` (see gap C4). |
| G18 | Output goes to `out/`, one `.js` and one `.d.ts` per module at the module's path, and the consumer imports by relative path. | ADR 0005: "Output is modules only". ADR 0011: "The compiler writes npm's entry points from the exposed-modules list". File layout is not decided. |
| G19 | The built program is started as `node out/Main.js <file>`; the count goes to standard output, the message to standard error, and a missing file exits with 1. | Issue 33 says "built, then run on Node" and "expected text and exit code" without giving the command, the stream, the text or the code. |

## Inventory

169 rows. Counts: **needed 39, touched 40, not exercised 90**. A row groups the sentences of an ADR that stand or fall together, so the count is of rows, not of sentences.

### ADR 0001: a new language

| # | Feature or requirement | ADR | Mark | Reason |
|---|---|---|---|---|
| 1 | Pynkie has its own compiler; it is neither a subset nor a superset of TypeScript. | 0001 | needed | Nothing else can turn the two source files into JavaScript. |
| 2 | Purity is a guarantee the compiler enforces. | 0001 | not exercised | Refusal only: the program is pure, and no test offers an impure one. |

### ADR 0002: strict evaluation, effects as values

| # | Feature or requirement | ADR | Mark | Reason |
|---|---|---|---|---|
| 3 | Strict evaluation. | 0002 | needed | Every call in the program compiles to an ordinary JavaScript call that evaluates its arguments first. |
| 4 | No mutation in source. | 0002 | not exercised | Refusal only: the program has none. |
| 5 | Effects are values of one `Effect` type; building one does nothing; only the runtime performs it, starting from `main`. | 0002 | needed | `main`, `run`, the file read and the prints are all `Effect` values. |
| 6 | One effect type for synchronous and asynchronous work; the runtime handles async. | 0002 | touched | The steps run one after another. Whether any waits depends on which JavaScript read is bound (G7); a runtime for one sequential chain would do. |
| 7 | Failure is part of an `Effect`'s type; pure code has no `throw`. | 0002 | needed | The missing file is the typed failure `NotFound`. |
| 8 | No way to run an `Effect` from pure code. | 0002 | not exercised | Refusal only: the program never tries. |
| 9 | Compiled output carries a small runtime that schedules async effects. | 0002 | touched | Something must perform `main`. No two tasks exist to schedule between; a runtime that runs one chain would do. |
| 10 | Effect code gets sequencing sugar. | 0002 | needed | Issue 33 names `<-` sequencing as something the program exercises. |
| 11 | Non-termination and crashes are not tracked by types. | 0002 | not exercised | Neither tested run crashes or loops. |

### ADR 0003: the type system

| # | Feature or requirement | ADR | Mark | Reason |
|---|---|---|---|---|
| 12 | Every type is inferred; annotations are optional. | 0003 | touched | `run`, `main` and `realFs` are written without annotations. With every definition annotated, checking against the annotations would do. |
| 13 | Higher-rank types need an annotation. | 0003 | not exercised | No function takes a generic function. |
| 14 | Declared, named sum types. | 0003 | touched | The program declares none. It uses the library's `Option` and `Result` and two failure cases; those alone would do. |
| 15 | Matching on a sum type must be exhaustive. | 0003 | not exercised | Refusal only. The `handle` arms name both cases. |
| 16 | No untagged unions; no `null`, `undefined` or `any`. | 0003 | not exercised | Refusal only. |
| 17 | Records are structural and inferable as "any record with these fields". | 0003 | touched | One record, `{ read }`, with a known type. A closed record of a stated type would do; nothing infers "any record with". |
| 18 | Absence is an explicit optional type. | 0003 | touched | `List.head` returns one, passed straight to `Result.fromOption`. Only that one use. |
| 19 | Type classes with higher-kinded types. | 0003 | touched | `<-` is used at `Effect` (and once with a `Result` step). A rule built in for `Effect` would give the same output. |
| 20 | One instance per type per type class across the program. | 0003 | not exercised | Refusal only; the program declares no instance. |
| 21 | Type classes with several parameters and functional dependencies. | 0003 | not exercised | None is used. |
| 22 | Deriving as a mechanism over a generic description of any type. | 0003 | not exercised | Nothing is derived. |
| 23 | Equality, ordering, printing and mapping are built-in derivable type classes. | 0003 | touched | Printing the count needs `Int` to text (G14). A plain function on `Int` would do. |
| 24 | JSON encoding and decoding derived by a library. | 0003 | not exercised | No JSON. |
| 25 | Error messages are a requirement with a test corpus, and never mention kinds the user did not write. | 0003 | not exercised | No test checks a diagnostic. |
| 26 | The standard library offers concrete names beside the general ones. | 0003 | touched | The program calls only concrete names (`List.head`, `String.lines`). The general ones are unused. |
| 27 | The compiler removes type-class overhead wherever the type is known. | 0003 | touched | `<-` resolves at a known type. The tests pass with or without the removal, as long as both syntaxes give the same output. |
| 28 | The class hierarchy changes through editions and shipped codemods. | 0003 | not exercised | One edition, no change. |

### ADR 0004: two syntaxes

| # | Feature or requirement | ADR | Mark | Reason |
|---|---|---|---|---|
| 29 | Exactly two surface syntaxes over one language, chosen per file by extension. | 0004 | needed | Issue 33: written once in each. |
| 30 | Paren: braces, `<T>` generics, expression-based, no `return`. | 0004 | needed | Half of the program's source. |
| 31 | Curry: curried functions, `f x` application, `<-` sequencing, braces. | 0004 | needed | The other half. |
| 32 | Indentation is never significant. | 0004 | needed | Both parsers must read the files by this rule; the `provide` and `handle` lines rely on it. |
| 33 | Each syntax can express every feature. | 0004 | touched | Only the forms the line counter uses need to exist in both. |
| 34 | The formatter converts any file between the two without loss, and ships with the compiler. | 0004 | not exercised | The tests compare compiled JavaScript, not converted source. |
| 35 | Errors and documentation are shown in the reader's chosen syntax. | 0004 | not exercised | No test reads an error or a document. |
| 36 | The set is fixed at two; users cannot add a syntax. | 0004 | not exercised | Refusal only. |
| 37 | Two front ends over one shared tree. | 0004 | needed | Identical JavaScript from both versions is one of the tests. |

### ADR 0005: output, building and foreign code

| # | Feature or requirement | ADR | Mark | Reason |
|---|---|---|---|---|
| 38 | The compiler emits standard JavaScript modules, and modules only. | 0005 | needed | The program is run as built output, and the consumer imports a module. |
| 39 | `.d.ts` type definitions are emitted. | 0005 | needed | The TypeScript consumer type-checks against them. |
| 40 | Source maps, with scopes so debuggers show Pynkie names. | 0005 | not exercised | No test reads a source map. See A17 for how they meet the identical-output test. |
| 41 | A target-neutral middle stage that output targets plug into. | 0005 | touched | One target is run. A middle stage with one consumer would do. |
| 42 | Nothing in the language or standard library may assume JavaScript. | 0005 | touched | It decides where file reading, arguments and the exit code may live (foreign code, not the core). Only the JavaScript target is run. |
| 43 | A native target and a TypeScript output target are later goals. | 0005 | not exercised | Neither is run. |
| 44 | Output states one ECMAScript edition as its floor. | 0005 | touched | Output must run on Node, Bun and Deno. Any edition all three accept passes; no test reads the stated floor. |
| 45 | Output is tree-shakeable by existing bundlers. | 0005 | not exercised | No bundler runs. |
| 46 | Values are plain, unfrozen JavaScript values. | 0005 | touched | A string, a number, a list of strings and one record cross between Pynkie and JavaScript. Only those. |
| 47 | The runtime form of every sum type and record is specified and the same in every build mode. | 0005 | touched | The forms of two failure cases, `Option`, `Result` and one record must be fixed for the identical-output test. Only those. |
| 48 | Sequencing compiles to nested closures, not generators. | 0005 | needed | `run`, `main` and the two handler blocks are sequenced. |
| 49 | Functions are not curried in output: a declared parameter count, one JavaScript function, a full call is a direct call in either syntax. | 0005 | needed | `count(text)` is called from TypeScript, and `readFile path "utf8"` and `readFile(path, "utf8")` must compile alike. |
| 50 | A partial application compiles to a closure where it is written. | 0005 | not exercised | The program has none; its pipes fill a last argument (ADR 0008). |
| 51 | A function that returns a function is a different type and compiles to exactly that. | 0005 | not exercised | No such function. |
| 52 | Output runs on Node, browsers, Deno and Bun; the runtime core uses no platform-specific API. | 0005 | touched | Node, Bun and Deno run the test; no browser does. |
| 53 | Code splitting at dynamic import points. | 0005 | not exercised | No dynamic import. |
| 54 | Two build modes: whole-program for release, per module with caching for development; tests run in both; a difference is a compiler bug. | 0005 | touched | Issue 33 says "built" and names no mode. One mode would do. |
| 55 | The optimiser is part of the compiler. | 0005 | not exercised | The tests pass on unoptimised output. |
| 56 | Libraries publish Pynkie source alongside compiled JavaScript. | 0005 | not exercised | Nothing is published. |
| 57 | Editions are per package; a new compiler compiles every older edition. | 0005 | not exercised | One compiler, one edition. |
| 58 | The compiler removes tail calls itself, including mutual recursion. | 0005 | not exercised | The program's own source has no recursion. It would be reached if `String.lines` or `List.length` were written in Pynkie (A7, A11). |
| 59 | A stack-safe loop is a required operation of the sequencing type class. | 0005 | not exercised | No effect repeats. |
| 60 | A foreign function returns an `Effect` unless it carries a trust marker. | 0005 | needed | Issue 33 names "foreign code behind `Effect`": the read, the prints, the arguments. |
| 61 | Trust markers declare a foreign function pure, and the compiler can list them. | 0005 | not exercised | No trusted declaration in the program as written. |
| 62 | A foreign declaration says whether a JavaScript `throw` becomes a typed failure or a crash. | 0005 | needed | The missing-file run depends on Node's rejection becoming `NotFound`. |
| 63 | Foreign values are checked against their declared type at the boundary, including for `null` and `undefined`; a mismatch names the binding. | 0005 | touched | The file's text and the argument list enter through foreign code. The tests pass with or without the check. |
| 64 | Skipping the check needs the trust marker; whether release builds keep the check is a setting. | 0005 | not exercised | Neither is used. |
| 65 | Foreign declarations are per output target. | 0005 | touched | One target. A declaration with no target tag would do. |
| 66 | Any package may contain foreign declarations. | 0005 | touched | As written the application holds them. If the standard library held them instead, this would not be reached. |
| 67 | The standard library uses no capability a user package lacks, apart from a small documented compiler-known core. | 0005 | touched | It decides how `String.lines`, `List.length` and `Int.toText` may be built. The program only calls them. |
| 68 | A binding generator that reads `.d.ts` and writes foreign declarations. | 0005 | not exercised | The foreign declarations are written by hand. |
| 69 | A one-way converter from pure TypeScript, and its purity analysis as tooling. | 0005 | not exercised | No TypeScript is converted. |
| 70 | Exports are ordinary functions with accurate `.d.ts` types, all arguments at once. | 0005 | needed | The consumer imports and calls `count`. |
| 71 | Sum types appear in `.d.ts` as discriminated unions, records as plain objects. | 0005 | not exercised | `count` takes a `String` and returns an `Int`; the consumer imports nothing else. |
| 72 | An exported `Effect` is a function returning a `Promise`. | 0005 | touched | Only if `main` is exported and started that way (G15, A15). The consumer does not import it. |
| 73 | An export may be marked synchronous, and the compiler checks the marker. | 0005 | not exercised | No marker. |
| 74 | The compiler installs from npm as a prebuilt binary per platform. | 0005 | not exercised | The tests need a compiler on one machine, however it got there. |
| 75 | Pynkie packages are npm packages under an org scope. | 0005 | touched | The consumer must reach the compiled module. A relative path to the output file would do (G18). |
| 76 | At publish, the compiler compares exported types with the last release and refuses an understated version. | 0005 | not exercised | Nothing is published. |

### ADR 0006: services and failure cases

| # | Feature or requirement | ADR | Mark | Reason |
|---|---|---|---|---|
| 77 | An `Effect` says what it produces, which failure cases it can end in and which services it needs. | 0006 | needed | `run` produces nothing, can end in `NoPath` or `NotFound`, and needs `fs`. |
| 78 | Failures and services are inferred, and merged when effects are sequenced. | 0006 | needed | `run`'s three steps carry different failures and services that must merge, annotated or not. |
| 79 | Failure cases are declared before use. | 0006 | needed | `NotFound` must exist for the foreign declaration and the `handle` arm to name. |
| 80 | Sets of failure cases appear only in failure positions: in `Effect` and in the plain result type. | 0006 | touched | The plain result type is used once, for the missing argument. |
| 81 | A pure step that can fail sequences straight into an effect block. | 0006 | touched | The argument step. Turning the `Option` into an `Effect` first would do. See gap C2. |
| 82 | Handling a failure case removes it from the type. | 0006 | needed | Issue 33 names "a declared failure handled with `handle`", and `main` ends with none left. |
| 83 | `main` is refused while any failure case is unhandled or any service unprovided. | 0006 | not exercised | Refusal only. |
| 84 | A written failure or service type is open; closed is written explicitly, at `main` and on parameters. | 0006 | touched | Annotations appear on the foreign declarations and the `FileSystem` type. `main` is left unannotated; the closed spelling is not fixed (C5). |
| 85 | Crashes are a second, untyped channel with a trace. | 0006 | not exercised | Neither tested run crashes. |
| 86 | A service is a named value an effect needs; sequencing merges what each step needs. | 0006 | needed | Issue 33 names "a service supplied with `provide`". |
| 87 | A service name has one type within an effect. | 0006 | not exercised | Refusal only; `fs` is used once. |
| 88 | Tests substitute a service by providing a different one. | 0006 | not exercised | Issue 33's tests run the built program against the real file system. |
| 89 | Handling a failure and providing a service are built-in forms. | 0006 | needed | Both are used on `main`. |
| 90 | An effect used inside and outside one of those forms must be bound to a name; as a parameter it needs a higher-rank annotation. | 0006 | not exercised | No effect is used both ways. |
| 91 | A child task is scoped to its parent and stopped only between steps. | 0006 | not exercised | No child task. |
| 92 | Cleanup always runs, cannot end in a typed failure, and a crash in cleanup is reported beside the original. | 0006 | not exercised | Nothing to clean up: the file is read whole. |
| 93 | Changing state is a reference created by an effect. | 0006 | not exercised | No state. |
| 94 | Hover shows a summary of long inferred types; the map's error-message rules are part of the decision. | 0006 | not exercised | No test reads hover or an error. |

### ADR 0007: coding agents as users

| # | Feature or requirement | ADR | Mark | Reason |
|---|---|---|---|---|
| 95 | The compiler prints a language guide and standard-library reference for its version, in either syntax; the agent skill is generated from it; coverage is tested. | 0007 | not exercised | No test reads the guide. |
| 96 | The error corpus has a section for TypeScript constructs Pynkie lacks. | 0007 | not exercised | No test checks a diagnostic. |
| 97 | Every diagnostic has a stable code, a structured form with a format version, and a longer explanation. | 0007 | not exercised | Same. |
| 98 | A fix is an edit a command can apply. | 0007 | not exercised | Same. |
| 99 | One run reports every independent error and no error caused by another. | 0007 | not exercised | Same. |
| 100 | Commands for the type at a position, the expanded `Effect`, the instances in scope and the trust markers. | 0007 | not exercised | No test asks. |
| 101 | A hole is a placeholder expression the compiler reports on; a release build refuses it. | 0007 | not exercised | The program has no hole. |
| 102 | The formatter writes inferred annotations onto exported definitions. | 0007 | not exercised | No formatter runs. `count`'s `.d.ts` needs its type, which the compiler has either way. |
| 103 | One expression, or one file with no project, is evaluated by a single command. | 0007 | not exercised | The program is two modules, built and then run. |
| 104 | The test runner is part of the compiler, with property tests, derived generators and a printed seed. | 0007 | not exercised | Issue 33's checks sit outside the compiler: run output, exit code, a TypeScript type-check. |
| 105 | A development build can record each effect and replay the recording. | 0007 | not exercised | Not used. |
| 106 | One binary carries checking, building, testing, formatting, the guide, the language server and an MCP server. | 0007 | touched | The build command only. |
| 107 | The language server and the commands are views over the same queries. | 0007 | not exercised | No language server runs. |

### ADR 0008: Paren and Curry details

| # | Feature or requirement | ADR | Mark | Reason |
|---|---|---|---|---|
| 108 | `.p.pnk` is Paren and `.c.pnk` is Curry. | 0008 | needed | It is how the compiler picks a parser for each of the four files. |
| 109 | A module may not exist in both forms; a bare `.pnk` file is an error. | 0008 | touched | It forces the two versions into separate source roots (C1). The refusal itself is not tested. |
| 110 | A line break ends a statement; continuation while a bracket is open, after an operator, comma or arrow, or before `.`, a pipe, `with`, `provide` or `handle`; `;` separates. | 0008 | needed | The files are many lines long. Used: open brackets, a line ending in an arrow, lines starting with `provide` and `handle`, and in Paren's `Text.Lines` a line ending in `=`, which is on the ADR's list only if `=` counts as an operator. Unused: `;`, a line starting with `.`, a pipe or `with`. |
| 111 | A step is `name <- effect`. | 0008 | needed | Three named steps. |
| 112 | A nested step is `(<- effect)`. | 0008 | not exercised | Not written. |
| 113 | The optional type is `Option` with `Some` and `None`, and the names appear in `.d.ts`. | 0008 | touched | An `Option` passes through one pipeline. Neither case is written, and none reaches `.d.ts`. |
| 114 | Programs may define operators; each is an alias of a named function. | 0008 | not exercised | The program defines none. Whether the pipe is one is not stated. |
| 115 | `Effect`'s parameters are value, failures, services; `Effect<String>` cannot fail and needs nothing. | 0008 | needed | The foreign declarations and `FileSystem` write `Effect<Unit>`, `Effect<List<String>>` and `Effect<String, NotFound>`. The three-parameter form is not written. |
| 116 | Record update is `record with { ... }`. | 0008 | not exercised | No update. |
| 117 | Tuples are written with parentheses. | 0008 | not exercised | No tuple. |
| 118 | A type supplied at a call is marked `@`. | 0008 | not exercised | None needed. |
| 119 | Supplying services is the postfix `provide` with a record. | 0008 | needed | `provide { fs: realFs }`. |
| 120 | Handling failures is the postfix `handle` with match arms; cases left out stay in the type. | 0008 | needed | Two arms, one binding a field. No case is left out. |
| 121 | A full call is `f(a, b)` in Paren and `f a b` in Curry. | 0008 | needed | Every call in both files. |
| 122 | A function-returning function is called `f(a)(b)` and `(f a) b`. | 0008 | not exercised | None. |
| 123 | One parameter order per function; library functions take the data last; a pipe fills the last argument. | 0008 | touched | Three pipes. Written as nested calls the program would not use it. |
| 124 | `_` holes in argument positions, operator sections and field access; a short Paren call is an error suggesting holes. | 0008 | not exercised | No hole. |
| 125 | `with`, `provide` and `handle` are reserved words; `_` is a wildcard in patterns. | 0008 | touched | `provide` and `handle` are read as keywords. `with` and `_` are not written. |
| 126 | The formatter prints trailing omission per syntax, keeps `(f a) b`, and converting changes only the extension. | 0008 | not exercised | No formatter runs. |

### ADR 0009: the compiler's host and shape

| # | Feature or requirement | ADR | Mark | Reason |
|---|---|---|---|---|
| 127 | The first compiler is written in Rust, as one Cargo workspace of library crates behind one `pynkie` binary. | 0009 | needed | It is the only compiler there will be to build the program with. The tests cannot tell which language it is written in. |
| 128 | Built around incremental queries from the first slice. | 0009 | not exercised | The tests do one cold build of four files and no rebuild. The ADR itself says "from the first slice". |
| 129 | Built around lossless syntax trees from the first slice. | 0009 | not exercised | Nothing prints source back. The ADR itself says "from the first slice". |
| 130 | The test corpus, error corpus and a serialized middle stage do not depend on Rust. | 0009 | touched | Issue 33's checks are already host-independent. The serialized middle stage and error corpus are not reached. |
| 131 | TypeScript is parsed in-process by a Rust parser; the TypeScript compiler runs as a separate process only when types are needed. | 0009 | not exercised | The consumer check runs TypeScript as a test step, not through the compiler. |
| 132 | A Pynkie-hosted compiler is a later goal. | 0009 | not exercised | Later by its own terms. |

### ADR 0010: the sequencing type class

| # | Feature or requirement | ADR | Mark | Reason |
|---|---|---|---|---|
| 133 | `<-` is one ordinary type class with `pure` and `bind`; `Option`, `List`, `Result` and `Effect` are instances. | 0010 | touched | Used at `Effect` only (plus the `Result` step, C2). `pure` is not written. The `Effect` instance alone would do. |
| 134 | The steps of a block merge by row unification under one instance. | 0010 | needed | Same fact as row 78: `run`'s steps differ in failures and services. |
| 135 | A type's parameters open in written order: `instance Seq Effect<_, failures, services>`. | 0010 | touched | Only `Effect`'s first parameter is opened. |
| 136 | An instance at a position the type does not open is refused. | 0010 | not exercised | Refusal only. |
| 137 | A second position is reached through a type class over two open parameters (`MapFailure`). | 0010 | not exercised | Not used. |
| 138 | A function using `handle` or `provide` is inferred as an `Effect` function, not a generic one. | 0010 | touched | `main` uses both, at a known `Effect`. |
| 139 | Hover and errors show a step's own declared type. | 0010 | not exercised | No test reads either. |
| 140 | A function generic over two positions carries a constraint on a partly applied variable. | 0010 | not exercised | No generic function. |
| 141 | A closed annotation cannot be sequenced with a step that adds a failure; a `let`-bound effect is generic and a parameter is not. | 0010 | not exercised | Neither occurs. |

### ADR 0011: modules and packages

| # | Feature or requirement | ADR | Mark | Reason |
|---|---|---|---|---|
| 142 | A module is one file; its path under the source root is its name; no header. | 0011 | needed | `import Text.Lines` must find `src/Text/Lines.p.pnk`. |
| 143 | A definition is private unless it carries `pub`. | 0011 | needed | `count` must be visible to `Main` and to the TypeScript consumer. |
| 144 | `import Text.Lines` gives qualified names. | 0011 | needed | `Lines.count`. |
| 145 | An alias and a selective `exposing` list. | 0011 | not exercised | Not written. |
| 146 | Importing everything unqualified only from the same package. | 0011 | not exercised | Not written. |
| 147 | Modules of one package may form a cycle, checked as one unit; packages form no cycle. | 0011 | not exercised | `Main` imports `Text.Lines` and not the reverse. |
| 148 | Exported definitions must be annotated at publish; applications stay fully inferred. | 0011 | not exercised | Nothing is published. |
| 149 | An instance may sit in any module of the package of its type or type class; lookup reads a per-package index. | 0011 | touched | Only the standard library's instances are looked up (for `<-`). A fixed table would do. |
| 150 | Three routes for a third package to join a type class and a type. | 0011 | not exercised | The program declares no instance. |
| 151 | `pub import` re-exports, same package only. | 0011 | not exercised | Not written. |
| 152 | The manifest lists the exposed modules; other packages import only those; the compiler writes npm's entry points from the list. | 0011 | touched | The consumer imports the output of `Text.Lines`. A relative path to the file would do (G18). See gap C6. |
| 153 | One instance per type is checked from the indexes; a tool offers the edit when a library adds a clashing instance. | 0011 | not exercised | Refusal only. |
| 154 | The publish-time API diff reads only the package's own source. | 0011 | not exercised | Nothing is published. |

### ADR 0012: built-in numbers, text and bytes

| # | Feature or requirement | ADR | Mark | Reason |
|---|---|---|---|---|
| 155 | `Int` is a 53-bit integer and a JavaScript `number`. | 0012 | needed | It is `count`'s result type, in the program and in the `.d.ts`. |
| 156 | `+`, `-` and `*` crash on overflow. | 0012 | not exercised | The program's source has no arithmetic. Counting happens inside `List.length` (A11). |
| 157 | Sized integers `Int8` to `UInt64`; wrapping, checked and saturating functions; shifts and bit operations. | 0012 | not exercised | None used. |
| 158 | Division and remainder floor; by zero crashes; `divide` returns `Option`. | 0012 | not exercised | No division. |
| 159 | `Float` and `Float32`; lawful equality and ordering; float to integer returns `Option`. | 0012 | not exercised | No float. |
| 160 | Numeric literals are polymorphic through a type class, defaulting to `Int` and `Float`. | 0012 | touched | Three literals (`2`, `2`, `1`), each at a known `Int`. Literals fixed to `Int` would do. |
| 161 | Arithmetic operators belong to a ladder of algebraic type classes. | 0012 | not exercised | No operator is written. |
| 162 | `String` is a sequence of Unicode scalar values, always well formed, stored as a JavaScript string on JavaScript. | 0012 | needed | The path, the file's text and the printed lines are `String`s, and `count` takes one from TypeScript. |
| 163 | `Char`; graphemes from a named function; no `length`; no integer index. | 0012 | not exercised | The program counts lines and looks at no character. |
| 164 | A line is what splitting on `\n` gives after dropping one `\r`; a final terminator starts no line; `""` has 0. | 0012 | needed | It is the number the real-file test expects. |
| 165 | `Bytes` is an opaque immutable type; crossing the boundary it is copied, trusted or immutable. | 0012 | not exercised | The file is read as text (G7). Reading bytes and decoding would reach it. |
| 166 | In `.d.ts`, parameters are plain types checked at the boundary and results are branded types usable as the plain type. | 0012 | needed | `count(text: string)` returning a branded `Int` is what the consumer type-checks against. The check itself is not run: the consumer is only type-checked. |
| 167 | The list of built-in operations that can crash is closed and the same in every build mode. | 0012 | not exercised | Neither tested run crashes. |
| 168 | A foreign string is scanned once for well-formedness on entry; a trust marker skips the scan. | 0012 | touched | The file's text and the arguments enter. The tests pass with or without the scan. |
| 169 | Errors about literals and operators name no type class the user did not write. | 0012 | not exercised | No test reads an error. |

## (a) Decisions the line counter needs that no ADR has made

| # | Undecided | Where the program hits it | Owner |
|---|---|---|---|
| A1 | How command-line arguments reach `main`. | `argv`, G8. | [Issue 38](https://github.com/dfadler/pynkie/issues/38) |
| A2 | How a program sets its exit code, and what code a run that ends normally, in a handled failure, or in a crash gives. | `exit(1)`, G9; both tests check the code. | Issue 38 |
| A3 | How a service is defined, named, written in a type and used inside an effect. | `FileSystem`, `fs.read`, G5. | Issue 38 |
| A4 | The foreign declaration: its syntax, how it names the JavaScript module, how a `throw` is mapped to a failure case and which throws map (a missing file against a permission error), and what it says about services. | Five declarations, G7. | Issue 38 for services and `main`; the syntax has no ticket |
| A5 | What a crash is at run time, and what the program prints and exits with when one happens. | A read that fails for a reason other than a missing file. | Issue 38, per the map |
| A6 | The binary's name and the build and run commands. | "Built, then run on Node". | [Issue 39](https://github.com/dfadler/pynkie/issues/39) |
| A7 | What is guaranteed about recursion depth. | Not in the program's own source. Reached if `String.lines` and `List.length` are written in Pynkie and the file is large. | [Issue 37](https://github.com/dfadler/pynkie/issues/37) |
| A8 | The package manifest: its file and format, the source root, the exposed modules. | `src/`, G1; the consumer's import, G18. | No ticket; listed under "Not yet specified" on the map |
| A9 | The definition and expression syntax of both languages beyond ADR 0008's shared spellings: functions, values, lambdas, blocks, type declarations, failure declarations, record literals, string literals and interpolation, comments, the pipe. | G1 to G4, G10, G11, G16. | No ticket |
| A10 | How a function type is written so that it shows the declared parameter count, in each syntax. | `FileSystem`'s field and the Curry foreign declarations, G6. | No ticket |
| A11 | Which standard-library functions exist, under what names, and whether each is Pynkie code, foreign code or compiler-known. | `String.lines`, `List.length`, `List.drop`, `List.head`, `Result.fromOption`, `Int.toText`, G12 to G14. | [Issue 40](https://github.com/dfadler/pynkie/issues/40) asks "which standard-library pieces"; the names have no ticket |
| A12 | `List`, `Unit`, `Bool` and `Result` as types: ADR 0012 covers numbers, text and bytes only. | The argument list; `Effect<Unit>`. | No ticket |
| A13 | The runtime form of sum types, records and failure cases. ADR 0005 says it "is specified"; no ADR specifies it. | The two failure cases, `Option`, `Result`, the service record; needed for identical output. | No ticket |
| A14 | Which ECMAScript edition is the floor. | Output must load on Node, Bun and Deno. | No ticket |
| A15 | The output's layout: file names, how emitted modules import each other and the runtime, where the runtime lives (inlined or a package), and what makes the built `Main` start performing `main`. | G18, G19. | Partly issues 38 and 39; layout has no ticket |
| A16 | Where the branded types of ADR 0012 are defined so that a consumer's `.d.ts` can name them. | `count`'s return type. | No ticket |
| A17 | What "identical JavaScript" compares. ADR 0005 requires source maps, and two source files cannot have the same map or the same source path. | The identical-output test. | No ticket |
| A18 | The exact text, stream and exit code for the missing-file run. | G19. | Goes with the spec; the mechanism is issue 38 |
| A19 | Whether a failed boundary check is a crash or a typed failure. | A JavaScript caller passing `count` an ill-formed string. Not reached by the tests. | "Not yet specified" on the map |
| A20 | How file bytes become a `String` when they are not valid UTF-8. | The real-file read. Not reached if the test file is valid. | No ticket |
| A21 | Whether the pipe is a built-in form or a user-definable operator (ADR 0008 allows defining operators). | Three pipes. | No ticket |

## (b) Places where two ADRs conflict or leave a gap

**C1. One module in both syntaxes.** Issue 33 is not an ADR, but it sets the test.

- ADR 0008: "A module may not exist in both forms".
- Issue 33: "written twice, once in Paren (`.p.pnk`) and once in Curry (`.c.pnk`). The two must compile to identical JavaScript."

The two versions therefore cannot share a source root. Nothing says whether they are two packages, and identical output then has to hold across two package names or paths.

**C2. A `Result` step inside an `Effect` block.**

- ADR 0006: "A pure step that can fail sequences straight into an effect block."
- ADR 0010: "Unification is the ordinary one for higher-kinded types: `m<a> = f<b>` always means `m = f` and `a = b`."

With one `bind : m<a> -> (a -> m<b>) -> m<b>`, a step of type `Result<String, NoPath>` and a step of type `Effect<...>` cannot share one `m`. No ADR says what turns the first into the second. The effect-failures prototype says the same of its own programs: "how such a step joins an `Effect` block is open."

**C3. Declared parameter count against Curry's types.**

- ADR 0008: "A function that returns a function is a different type from a two-parameter function".
- ADR 0004: Curry is "a Haskell-leaning syntax with curried functions".

No ADR writes a function type in either syntax. If Curry writes `String -> String -> T`, that spelling has to mean one of the two types and the other needs a different one. A foreign declaration has only a type and no equation, so the type alone must give the count.

**C4. Type application in Curry.**

- ADR 0008: "`Effect`'s parameters are written value first, then failures, then services, in both syntaxes: `Effect<String, AppError, FileSystem>`."
- ADR 0004: Paren "keeps TypeScript's braces and `<T>` generics", said of Paren only.

ADR 0010 writes `m<a>` and `Result<_, e>` throughout. The round-two Curry guide, which ADR 0007's evidence rests on, writes `Effect value failure` and `List a`. Whether Curry writes `List<String>` or `List String` is not stated.

**C5. Full inference against a closed `main`.**

- ADR 0003: "Every type can be inferred, with one exception below", the exception being higher-rank types. ADR 0011: "Applications and unpublished code stay fully inferred."
- ADR 0006: "Closed is written explicitly, at `main` and on a parameter that must not fail in other ways."

If `main` must carry a closed annotation, that is a second place an annotation is required. If it need not, nothing says how `main`'s inferred open type is closed. The closed spelling is not given.

**C6. An application whose module is imported.**

- Glossary: an application is "A package that has a `main` and that nothing else depends on."
- ADR 0011: "The package manifest lists the exposed modules. Other packages can import only those."
- Issue 33: "a small TypeScript file imports the pure counting function".

The line counter has a `main` and is imported from. Nothing says whether an application has exposed modules, or whether the pure module must be a second package.

**C7. The service position: a type or a name.**

- ADR 0008: "`Effect<String, AppError, FileSystem>`", with `FileSystem` in the services position.
- ADR 0008: "`effect provide { fs: realFs }`", and ADR 0006: "A service name has one type within an effect."

One writes a service as a type name, the other as a field name with a type. How `fs` relates to `FileSystem` is not stated. Issue 38 owns it.

**C8. The stack-safe loop.**

- ADR 0005: "a stack-safe loop is a required operation of the sequencing type class."
- ADR 0010: "Sequencing with `<-` is one ordinary type class with `pure` and `bind`".

ADR 0010 lists two operations and does not mention the third or amend ADR 0005.

**C9. Boundary checks and build modes.**

- ADR 0005: "Whether release builds keep the check is a setting."
- ADR 0005: "any difference in behaviour between them is a compiler bug", and ADR 0012: the crash list "is the same in every build mode", with "Crash checks off in release builds" rejected because it "contradicts ADR 0005".

A check that a setting removes in release changes what a bad foreign value does between modes. ADR 0012 leaves open "whether a failed boundary check is a crash or a typed failure".

**C10. Two things called a hole.**

- ADR 0007: "A hole is a placeholder expression."
- ADR 0008: "`_` in an argument position leaves that argument open", under the heading "Holes", and "An expression that is only `_` is an error."

ADR 0007's hole has no spelling, and the obvious one is refused by ADR 0008. ADR 0012's crash list also includes "a hole in a development build" while saying the list "is the same in every build mode"; ADR 0007 says "A release build refuses a program with a hole", so that entry can only occur in one mode.

**C11. Whole-program builds and a per-module import.**

- ADR 0005: "Applications are compiled whole-program for release."
- ADR 0005: "Exports are ordinary functions with accurate `.d.ts` types", and issue 33's consumer imports one module's function.

Nothing says whether a whole-program build still emits one JavaScript module and one `.d.ts` per Pynkie module.

**C12. Source maps and identical output.**

- ADR 0005: the compiler emits "source maps", with "source-map scopes so debuggers show Pynkie names".
- Issue 33: "The two must compile to identical JavaScript."

A source map names its source file and positions, which differ between `Main.p.pnk` and `Main.c.pnk`. See A17.
