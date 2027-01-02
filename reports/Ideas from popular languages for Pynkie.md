# Ideas from popular languages for Pynkie

Date: 2027-01-01. Eight readers each took a group of languages and wrote a cited note. The notes are kept outside this repository. This report ranks what they found by how soon it needs a decision. Nothing here is decided, and nothing proposes cutting scope.

"Gap" means a keyword search of `docs/adr` (open ADR pull requests included for the repeated ideas) and the project map found no decision. It is not a full read of every ADR.

## Decide before the first slice hardens

These change checking, syntax or formats that would be costly to change once code exists.

| # | Idea | Seen in | Against today's decisions |
|---|---|---|---|
| 1 | **An `Effect` or `Result` that is built and never used is an error**, with a fix. No ADR stops `sent = Console.log("done")`, never used, from silently doing nothing. | Kotlin, PHP, C#, Rust | Gap |
| 2 | **The expected type controls interpolation.** `Sql`, `Html` and `Command` receive the fixed parts and values separately; a `String` joins as now. ADR 0017's `${ }` only produces text, which invites injection. | shell, Python, Java | Extends ADR 0017 |
| 3 | **Hidden constructors** (`pub opaque type`), with derived decoders, generators and boundary checks forced through the validating constructor. | Gleam, OCaml, Java serialization | Gap |
| 4 | **Every fix says whether it is safe to apply.** `check --fix` applies only safe ones, and the corpus rechecks each. This is a field in the diagnostic format. | Rust, Clang | Extends ADR 0007 |
| 5 | **Combining independent effects:** an `and` group or named `all`, `race` and bounded map, with stated rules for losers, `timeout` as a typed failure, and `AbortSignal` passed to foreign calls. | F#, Kotlin, Rust, Swift | Extends ADRs 0006, 0010, 0028 |
| 6 | **Decide named arguments, case field names and `?.`/`??`** before library signatures exist: define them, or make each an error naming the fix. | Python, Ruby, Swift, OCaml, Kotlin | Gap; field names challenge ADR 0017 |

Tickets, in row order: [1](https://github.com/dfadler/pynkie/issues/138), [2](https://github.com/dfadler/pynkie/issues/139), [3](https://github.com/dfadler/pynkie/issues/140), [4](https://github.com/dfadler/pynkie/issues/141), [5](https://github.com/dfadler/pynkie/issues/142), [6](https://github.com/dfadler/pynkie/issues/143).

Suggested start: 1, then 3, then 2. Idea 1 is small and closes a silent failure, and 3 and 2 shape the standard library's types.

## Design into the formats and interfaces early

| # | Idea | Seen in | Against today's decisions |
|---|---|---|---|
| 7 | **Packages ship their own rewrites.** `@deprecated` carries a type-checked replacement; `pynkie fix` applies it; golden files test it. Found by more groups than any other idea. | Go, Dart, Swift, ReScript, Elixir, C# | Extends the editions item, ADR 0007 |
| 8 | **A written definition of "breaking"** and `pynkie api diff`, covering new failure cases, services and sum cases, with `open` types and a downstream program as evidence. | Rust, Swift, TypeScript | Extends ADRs 0005, 0011 |
| 9 | **Libraries write their own type errors**, as checked data rather than code. | Rust, Julia, Kotlin | Extends ADRs 0007, 0027 |
| 10 | **No code runs at build or install time.** Compile-time evaluation and generators are pure Pynkie under a step budget, as are third-party lints and fixes. | Zig, C#, Composer | Gap |
| 11 | **Warning policy:** new warnings arrive with editions, one suppression form with a required reason that expires when unneeded. | Rust, C#, Swift | Gap |
| 12 | **Dependency defaults:** hold back very new releases, report newly reachable services, foreign code and trust markers on upgrade. | Rust, Go, Python, Ruby | Extends ADRs 0015, 0016 |

## Things purity makes cheap that other languages struggle with

| # | Idea | Seen in | Against today's decisions |
|---|---|---|---|
| 13 | **Flight recorder:** a release crash dumps recent service calls, which replay as a test. | JFR, Go | Extends ADRs 0014, 0038 |
| 14 | **Skip a plain test whose dependency hash already passed.** | Unison, Go | Extends ADR 0036 |
| 15 | **Fault sweeps:** rerun a test, failing or cancelling each service call in turn; seeded task schedules and a fake clock. | Zig, Go | Extends ADRs 0025, 0038 |
| 16 | **`pynkie run --plan`:** print the world-changing calls without making them, with no per-library opt-in. | PowerShell | Extends ADR 0014 |
| 17 | **Hash-based bisect over compiler rewrites**, to find the one that changed behaviour, such as the loop rewrite on an unlawful instance. | Go | Gap |
| 18 | **Contracts written once** (`requires`/`ensures`): checked at run time, run as property tests, later proved. | Ada/SPARK, Dafny | Gap |
| 19 | **Any class declares laws** that run for every instance. | Haskell-adjacent, Dafny | Extends ADRs 0022, 0029 |

## Later, but worth a ticket

- Refactorings as commands and editor actions: move a module and rewrite imports, write match arms, add a case (Gleam, Merlin).
- Reload that uses types to decide whether to keep, migrate or restart state (Dart; tickets 122 and 123).
- Notebook or REPL where pure cells rerun freely and effect cells run on request (ticket 125).
- Single-file scripts with versioned dependencies in a header (uv, .NET, Rust).
- `if` and `for` inside list literals, instead of a builder DSL (Dart).
- Units of measure (F#; needs a prototype with inference).
- A command-line parser derived from a type; a subprocess service that takes argument lists and never a shell string.
- `dbg` that prints each stage of a pipeline; supervisors over task boundaries.

## Decisions these challenge

- **Map, "no extension flags, ever":** it leaves no way to trial a feature before it is permanent. A separate `next` compiler whose packages cannot be published would keep the rule for the ecosystem.
- **ADR 0019 at the boundary:** TypeScript data often uses `kind` or string literals as discriminators. Foreign types could declare the name and values.
- **ADR 0017:** naming case fields at construction and in patterns.

## Traps other languages fell into

- A mode where a type's guarantee depends on your dependencies (Dart's mixed null safety).
- Retrofitted guarantees that need per-file settings (C# nullable types).
- Experiments with no exit date that the ecosystem comes to depend on (Nix flakes).
- A migration tool removed in a later release (Dart). Keep every edition codemod in the current binary.
- Shipping a rewritten compiler without its tool API (TypeScript 7.0).
- One mechanism with many meanings (Scala 2 `implicit`).
- Reporting commands that exit 0 with findings.

## External claims

A second reader checked these eight against official sources. The other claims in this report are as one reader reported them, without a source here.

- [TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) (2026-07-08) shipped without a programmatic API; [7.1](https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/) (2026-12-17) ships a new, different one. ADR 0005's binding generator should be designed against it.
- [Go](https://go.dev/blog/inliner) inlines calls to `//go:fix inline` functions, refusing some cases.
- [Python 3.15](https://docs.python.org/3/whatsnew/3.15.html) suggests its own name for `push` or `toUpperCase` on built-in types, from a fixed table.
- [Kotlin](https://kotlinlang.org/docs/unused-return-value-checker.html) checks unused return values; by default only for marked functions.
- [Rust](https://doc.rust-lang.org/reference/attributes/diagnostics.html) lets a trait author supplement the missing-impl error.
- [F#](https://learn.microsoft.com/en-us/dotnet/fsharp/language-reference/computation-expressions) uses `and!` for independent bindings.
- [Dart](https://dart.dev/tools/dart-fix) packages can ship data-driven fixes that `dart fix` applies.
- [Rust](https://rustc-dev-guide.rust-lang.org/diagnostics.html) grades suggestions; only `MachineApplicable` ones apply mechanically.

## Not covered

Visual Basic, Delphi, Fortran, COBOL, Prolog, Solidity, Groovy and assembly had no reader. Haskell, PureScript, Elm, JavaScript and the FP books were already researched. Most web pages were read through a summarising fetch tool, and some claims were recalled from memory.

## Outcomes

Routed from the backlog by one agent per report group; see `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| Unused Effect or Result is an error | decided | ADR 0044 |
| Expected type controls interpolation for Sql, Html, Command | decided | #139 |
| pub opaque type with validating constructors forced on decoders and generators | decided | #140 |
| Every fix says whether it is safe to apply | decided | ADR 0045 |
| Combining effects: all, race, bounded map, timeout, AbortSignal | decided | ADR 0042 |
| Decide named arguments, case field names, ?. and ?? | decided | ADR 0043 |
| @deprecated carries a type-checked replacement; pynkie fix applies it; golden tests | fog | #2 |
| Written definition of breaking and pynkie api diff, covering failures, services, cases | fog | #2 |
| Libraries write their own type errors as checked data | fog | #2 |
| No code runs at build or install; generators and third-party lints are pure, budgeted | fog | #2 |
| New warnings arrive with editions; one suppression form with reason that expires | fog | #2 |
| Hold back new releases; report new services, foreign code, trust markers on upgrade | fog | #2 |
| Release crash dumps recent service calls that replay as a test | fog | #2 |
| Skip a plain test whose dependency hash already passed | fog | #2 |
| Fail or cancel each service call in turn; seeded schedules and fake clock | fog | #2 |
| pynkie run --plan prints world-changing calls without making them | fog | #2 |
| Hash-based bisect over compiler rewrites to find behaviour changes | fog | #2 |
| requires/ensures checked at run time, run as property tests, later proved | fog | #2 |
| Any class declares laws run for every instance | fog | #2 |
| Move module, write match arms, add case as commands and editor actions | fog | #2 |
| Reload uses types to keep, migrate or restart state | fog | #2 |
| Pure cells rerun freely, effect cells on request | decided | #125 |
| Single-file scripts with versioned dependencies in a header | decided | ADR 0015 |
| if and for inside list literals instead of a builder DSL | fog | #2 |
| Units of measure; needs an inference prototype | fog | #2 |
| Argument parser derived from a type; subprocess service taking argument lists, never shell strings | fog | #2 |
| dbg printing each pipeline stage; supervisors over task boundaries | fog | #2 |
| Trial features in a next compiler whose packages cannot publish | fog | #2 |
| Foreign types declare discriminator name and values, such as kind or string literals | fog | #2 |
| Design binding generator against TypeScript 7.1's new API | fog | #2 |
| Every edition codemod stays in the current binary | fog | #2 |
