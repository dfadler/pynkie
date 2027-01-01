# Ideas from data, shell, numeric, spreadsheet, verification and configuration languages

Languages covered: SQL, Bash, PowerShell, Nushell, R, Julia, MATLAB, Excel, Ada/SPARK, Roc, Unison, Koka, Mojo, Dafny, Pkl, CUE, Nix. Sources read on 2027-01-01. Anything marked (unverified) rests on memory or a secondary summary. Ideas are ordered best first.

## 1. Typed interpolation: a string with holes need not be a `String`

**Takeaway:** decide this before `"${x}"` becomes the way people build SQL, HTML and command lines.

- Unquoted shell expansion is split and glob-expanded, so data turns into several arguments or file names ([ShellCheck SC2086](https://www.shellcheck.net/wiki/SC2086)).
- The same shape of bug in SQL and HTML is injection (unverified, common knowledge).
- ADR 0017 makes `${}` join text through the text-conversion class, which is the unsafe path for all three.

**For Pynkie: EXTENDS ADR 0017.** The literal's expected type picks how it is built. With `String` expected it joins, as now. With `Sql`, `Html` or `Command` expected, the instance receives the fixed parts and the values apart.

```
class Interpolate<t, v> { build: (List<String>, List<v>) -> t }

Db.query("select * from users where name = ${name}")   // parameterised, never spliced
Process.run(cmd"git log -n ${count} -- ${path}")       // each hole is one argument
```

Costs and answers: a literal with no expected type would be ambiguous, so it defaults to `String`. A `String` variable never converts to `Sql`, and the error says to write the literal at the use site. The prefix form in the second line is optional, since ADR 0017 rejected prefixes people cannot guess. The expected type alone can do the work.

## 2. Assurance levels, with contracts written once

**Takeaway:** copy SPARK's ladder, so verification is something a module climbs and not a second language.

- SPARK names five targets: Stone (valid subset), Bronze (data flow), Silver (no run-time errors, the default for critical code), Gold (key properties), Platinum (full functional correctness). The top two are advised only for parts ([usage scenarios](https://docs.adacore.com/spark2014-docs/html/ug/en/usage_scenarios.html)).
- The same contract can be checked at run time and proved statically, and `Contract_Cases` are checked to be disjoint and complete ([subprogram contracts](https://docs.adacore.com/spark2014-docs/html/ug/en/source/how_to_write_subprogram_contracts.html)).
- A failed proof shows the path, sometimes a counterexample and a suggested missing precondition, and says whether the prover ran out of time or gave up ([unproved checks](https://docs.adacore.com/spark2014-docs/html/ug/en/source/how_to_investigate_unproved_checks.html)).
- Dafny's `audit` lists the places where a proof rests on an `{:axiom}` assumption ([reference manual](https://dafny.org/dafny/DafnyRef/DafnyRef); behaviour known here through a search summary).

**For Pynkie: NEW.** Nothing in the ADRs or the map gives functions preconditions. (The map's verification item is about the compiler itself.) Pynkie starts higher than Ada: purity and exhaustive matching give Bronze for free. The rest of the ladder:

```
pub average = (xs: List<Float>) -> Float
  requires List.length(xs) > 0
  ensures result >= Option.withDefault(List.minimum(xs), 0.0)
  do { ... }
```

1. Today: `requires` and `ensures` are pure expressions, checked in dev and test builds.
2. `pynkie test` derives a property test from each contract (generators of ADR 0025). No one writes the test.
3. Later: `pynkie prove` discharges them. It reports per definition as proved, tested or assumed, and `pynkie query` lists assumptions beside trust markers.

Costs and answers: run-time cost is handled by the release setting, as with ADR 0023's boundary checks. Solver brittleness is handled by proof being a separate command whose limits are step counts, not time (the ADR 0036 rule), and whose failure never changes what builds. Check complexity against `Int` overflow, which crashes: a Silver-like "cannot crash" proof is a natural first target for the closed crash list of ADR 0012.

## 3. Opaque types as the way to get constrained values

**Takeaway:** range types and "validated" types need one thing first, a type whose constructors stay in its module.

- Roc has opaque types: outside the defining scope, values come only from its functions, which protects invariants ([tutorial](https://www.roc-lang.org/tutorial)).
- Pkl attaches constraints to types, such as a range on an `Int` ([language reference](https://pkl-lang.org/main/current/language-reference/index.html)). Ada has range types (unverified).

**For Pynkie: NEW** as far as a search of the ADRs in this worktree shows: nothing says whether `pub type` exports constructors.

```
pub opaque type Port = Port(Int)
pub fromInt = (n: Int) -> Option<Port> if (n > 0 && n < 65536) Some(Port(n)) else None
```

Records are structural, so opacity belongs to sum types. Deriving and the boundary check must go through the constructor function, or JSON decoding and JavaScript callers bypass the invariant. Later, `type Port = Int where it > 0` can be sugar over this once contracts exist.

## 4. A subprocess service that never takes a command string

**Takeaway:** Pynkie can be a scripting language without inheriting the shell's failure rules.

- `set -e` is unreliable: exemptions are intricate and version-dependent, `local x=$(cmd)` hides failure, and only a pipeline's last status counts ([BashFAQ 105](https://mywiki.wooledge.org/BashFAQ/105)).
- PowerShell has three error categories, plus native exit codes outside that system, and `-ErrorAction` and `$ErrorActionPreference` behave differently ([about_Error_Handling](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_error_handling)).
- Nushell commands declare pipeline input and output types, checked at parse time ([custom commands](https://www.nushell.sh/book/custom_commands.html)).

**For Pynkie: NEW.** ADR 0031 leaves child processes undecided.

```
out <- Process.run("git", ["status", "--porcelain"])   // Effect<String, [NonZeroExit, NotFound], [Process]>
```

A non-zero exit is a typed failure by default, with `Process.status` for commands where it is an answer. No shell is involved, and arguments are a list (or the `Command` literal of idea 1). Pipelines are a value that fails if any stage fails. A `Process` fake (ADR 0038) makes scripts testable, which no shell offers.

## 5. A command line interface derived from a type

**Takeaway:** the type of the arguments is the parser, the help text and the completion script.

- Nushell turns `def main` parameters into arguments, comments into help, and `def "main run"` into subcommands ([scripts](https://www.nushell.sh/book/scripts.html)).
- MATLAB declares size, class, validators, defaults and name-value options in one `arguments` block ([argument validation](https://www.mathworks.com/help/matlab/matlab_prog/function-argument-validation-1.html)).

**For Pynkie: EXTENDS ADR 0031** (the start record keeps raw arguments) through ADR 0003's deriving.

```
type Args =
  /** Count lines in files. */
  Args({ files: List<String>, /** Skip blank lines */ skipBlank: Bool })
derive Cli.Parse for Args
```

A sum type gives subcommands, `Option` an optional flag, an opaque type (idea 3) a validator. This needs the generic description to carry doc comments. A `#!` first line should be accepted by both syntaxes so `pynkie run` scripts are executable (ADR 0015 covers running one file, not shebangs).

## 6. Plan mode: show what a program would do

**Takeaway:** PowerShell's `-WhatIf` is the feature Pynkie's service design can do correctly.

- `-WhatIf` and `-Confirm` only work where each function opts in, and preferences do not propagate between script modules, which Microsoft's own article calls dangerous ([ShouldProcess](https://learn.microsoft.com/en-us/powershell/scripting/learn/deep-dives/everything-about-shouldprocess)).

**For Pynkie: EXTENDS ADR 0014 and ADR 0007** (record and replay). Every effect already goes through a declared service, so `pynkie run --plan` needs no opt-in from library authors. A service declaration marks its fields that change the world:

```
pub service FileSystem { read: String -> Effect<String>, changes write: (String, String) -> Effect<Unit> }
```

Unchanging calls run for real; `changes` calls are printed. The hard part is a later read that depends on a skipped write. Answer: first-party platforms ship an overlay (writes go to an in-memory layer over the real files), and where a result cannot be invented the plan stops there and says so. An unmarked field defaults to `changes`, so forgetting is safe. `--confirm` is the same hook with a prompt, useful for agent-written scripts.

## 7. Let code demand an optimisation

**Takeaway:** a rewrite that silently does not apply is a performance bug with no message.

- Koka's `fip` and `fbip` ask the compiler to check in-place reuse statically, with a bound on allocations; shared data still allocates at run time ([FP2 paper](https://www.microsoft.com/en-us/research/wp-content/uploads/2023/05/fbip.pdf); details from a search summary, and whether a violation warns or errors is unverified).

**For Pynkie: EXTENDS ADR 0013 and ADR 0021**, whose loop, list-walk and builder rewrites apply to some shapes and not others.

```
@expect(loop)        // error with the reason if this is not compiled to a loop
sum = (xs, acc) -> ...
```

Also `pynkie query rewrites Text.Lines.count` for agents. Later targets add `@expect(inPlace)` for native reuse. The annotation changes no meaning, so it stays safe across editions if the error is only ever "the compiler got worse or the code changed".

## 8. Class laws as checks every instance runs

**Takeaway:** generic code is only as correct as what instances promise.

- A widely read account of Julia's composability bugs blames imprecise, unchecked interfaces: packages fine alone gave silent wrong results together, some through offset-indexed arrays ([yuri.is](https://yuri.is/not-julia/)).

**For Pynkie: EXTENDS ADR 0022 and ADR 0029**, which ship `Seq.checkLaws` for one class. Let any class declare laws, and have `pynkie test` run them for every instance in the package with derived generators.

```
class Eq<a> { eq: (a, a) -> Bool
  law symmetric (x: a, y: a) = eq(x, y) == eq(y, x) }
```

No one writes per-instance tests, and the laws are also the class's documentation. A third-party instance is checked in its own package.

## 9. Cache pure test results by what they depend on

**Takeaway:** purity means an unchanged test cannot change its answer.

- Unison caches test results until something in the test's dependency graph gets a new hash, and for that reason bars `IO` from ordinary tests ([testing](https://www.unison-lang.org/docs/usage-topics/testing/)). Definitions are identified by hash, so renames do not break them and typechecked results can be kept ([big idea](https://www.unison-lang.org/docs/the-big-idea/)).

**For Pynkie: EXTENDS ADR 0036.** Hash each definition over its normalised syntax tree (the same in Paren and Curry, ignoring comments) and its dependencies. `pynkie test` skips plain tests whose hash passed before and says how many it skipped. Integration tests never cache. Property tests draw a new seed per run (ADR 0035), so they rerun by design. The key includes compiler version, target, runtime and the bytes of any trusted JavaScript. `--no-cache` exists.

## 10. Error hints written by library authors

**Takeaway:** the library knows why people hit its errors.

- Julia lets a package register a hint for an error type; the interface is still experimental ([register_error_hint](https://docs.julialang.org/en/v1/base/base/#Base.Experimental.register_error_hint)).

**For Pynkie: NEW.** ADR 0007 covers compiler diagnostics only. Julia's handler is code run at error time; Pynkie's should be data checked at build time, so the compiler never runs library code and structured output stays stable:

```
@hint(mismatch: found String, "Parse it first with `Url.parse`")
pub get = (url: Url) -> Effect<Response>
```

Also useful on missing instances. The hint is shown as the package's words, labelled with its name, after the compiler's own message.

## 11. Check the ecosystem before shipping a change

**Takeaway:** make "who does this break" a command.

- PkgEval runs the Julia package ecosystem's tests against Julia versions ([PkgEval](https://github.com/JuliaCI/PkgEval.jl)).
- CRAN expects authors to run reverse-dependency checks and give affected maintainers at least two weeks ([policies](https://cran.r-project.org/web/packages/policies.html)).

**For Pynkie: NEW** (the map has an API diff via ADR 0011 and edition codemods, not dependents' tests). Libraries publish source (ADR 0005), so `pynkie publish --check-dependents` can build and test dependents in a sandbox, with the hash cache of idea 9 keeping it cheap. The compiler's own release gate does the same over all published packages, which is also the test that "a new compiler compiles every older edition". Running strangers' foreign code needs the sandbox and ADR 0005's foreign-code controls.

## 12. A "superseded" stage beside "deprecated"

**Takeaway:** "use the new one" and "the old one is going away" are different messages.

- The R lifecycle has stable, experimental, deprecated and superseded. Superseded code stays, gets no warning and only critical fixes ([stages](https://lifecycle.r-lib.org/articles/stages.html)).
- testthat editions are opted into per package, chosen because semantic versioning would not spare dependents ([third edition](https://testthat.r-lib.org/articles/third-edition.html)). **CONFIRMS** ADR 0005's per-package editions.

**For Pynkie: EXTENDS** the map's editions items. `@superseded("List.sortBy")` shows in docs, completions and the agent guide but never warns; `@deprecated` warns and ships a codemod; `@experimental` must be opted into by the importer in `pynkie.toml`. Agents in particular need the guide to list only the current name.

## 13. Pynkie as its own configuration language

**Takeaway:** a pure, typed module is already what Pkl and CUE are reaching for.

- Pkl has constrained types, object amendment and output renderers for JSON, YAML and more ([reference](https://pkl-lang.org/main/current/language-reference/index.html)).
- CUE rejects override: a concrete value seen anywhere is final, so no one has to trace an inheritance chain ([logic of CUE](https://cuelang.org/docs/concept/the-logic-of-cue/)).

**For Pynkie: EXTENDS ADR 0007** (evaluate one file). `pynkie eval --format=json deploy.p.pnk` prints a value through derived codecs. A definition with no `Effect` is guaranteed hermetic and terminating within a step budget (ADR 0036's kind of limit). Composition is ordinary functions and `with`. To answer CUE's "where did this come from", `--explain path` names the expression that produced a field. This also gives CI and workflow files a typed source. It does not replace `pynkie.toml`.

## 14. Queries checked against the real schema

**Takeaway:** keep SQL as SQL and generate the types.

- Squirrel reads `.sql` files, asks Postgres for the types, writes typed functions and decoders, and has a `check` for CI. It cannot infer parameter nullability ([Squirrel](https://squirrel.hexdocs.pm/)).
- `sqlc vet` runs lint rules over queries, including on `EXPLAIN` plans ([vet](https://docs.sqlc.dev/en/latest/howto/vet.html)).

**For Pynkie: NEW** (a first-party library and generator, shaped like `pynkie ts bind`). Generated functions return `Effect<..., [Database]>`, so tests fake the database. Nullable parameters: default to non-null and let a comment in the `.sql` file mark `Option`. General form worth deciding: a sanctioned way for generators to plug into `pynkie build` and `check` for staleness, since there are no macros.

## 15. Live expressions in a file

**Takeaway:** a spreadsheet shows every intermediate value; give source files that without a REPL session.

- Excel gained `LET` for named intermediates and `LAMBDA` for user functions; the team also wrote a formal semantics and a reference implementation in TypeScript because the product's code was the only exact spec ([Microsoft Research](https://www.microsoft.com/en-us/research/blog/lambda-the-ultimatae-excel-worksheet-function/)).
- Unison's scratch files evaluate watch expressions, which is also how tests are written ([testing](https://www.unison-lang.org/docs/usage-topics/testing/)).

**For Pynkie: EXTENDS** the open REPL (#125) and editor (#124) tickets. A `// ?` or `> expr` line is evaluated by `pynkie run --watch-values` and shown inline by the language server, hash-cached as in idea 9. It fits ADR 0007 better than a REPL: a command that exits. The Excel team's lesson also supports a small executable reference interpreter as the oracle for the two backends and rewrites (**EXTENDS ADR 0034**).

## Smaller confirmations

- **Purity visible in the name or arrow** (Roc's `!` suffix and `=>`, [tutorial](https://www.roc-lang.org/tutorial)): Pynkie shows it in the `Effect` type. CONFIRMS ADR 0002.
- **`dbg` in pure code, stripped from release** (same source): CONFIRMS ADR 0014. Roc also allows inline `expect` inside functions that reports and continues; Pynkie has no counterpart. **NEW**, and it fits as a sibling of `dbg`, or as idea 2's checks.
- **Pipe syntax added to SQL** to fix ordering and learnability ([Google](https://research.google/pubs/sql-has-problems-we-can-fix-them-pipe-syntax-in-sql/)): CONFIRMS ADR 0008's data-last pipes, and is a model for the query library's shape.

## Traps to avoid

- **Guessing types from text.** Excel turned gene symbols into dates or numbers; a 2016 study found it in about a fifth of papers with Excel gene lists ([PubMed](https://pubmed.ncbi.nlm.nih.gov/27552985/)) and a 2021 follow-up about 31% ([PLOS](https://journals.plos.org/ploscompbiol/article?id=10.1371%2Fjournal.pcbi.1008984)) (figures via search summary). Decoders (CSV, JSON, CLI arguments) take the type from the program and never sniff.
- **Silent conversion in a validator.** MATLAB's argument block may convert class and reshape the value ([docs](https://www.mathworks.com/help/matlab/matlab_prog/function-argument-validation-1.html)). Derived parsers (idea 5) reject.
- **Locale-dependent defaults.** R changed `stringsAsFactors` partly because sort order varied by locale ([R blog](https://developer.r-project.org/Blog/public/2020/02/16/stringsasfactors/index.html)). No default `Ord`, case mapping or formatting should read the locale.
- **Permissiveness that becomes permanent.** SQLite keeps nullable primary keys and other oddities because databases depend on them; strictness arrived as opt-in `STRICT` ([quirks](https://www.sqlite.org/quirks.html), [strict tables](https://www.sqlite.org/stricttables.html)). Refuse first; loosening later is safe.
- **A null that is neither true nor false.** `NOT IN` with a NULL matches nothing and `CHECK` passes unknowns ([modern-sql](https://modern-sql.com/concept/three-valued-logic)). CONFIRMS `Option` and lawful floats; the SQL library must map NULL to `Option` and not import three-valued logic.
- **An experimental feature everyone depends on.** Nix flakes remain experimental with open design problems and a split community ([nix.dev](https://nix.dev/concepts/flakes)). Give every experiment an exit date and do not let the ecosystem build on it (supports the map's no-extension-flags rule).
- **Correctness features that need opt-in everywhere** (PowerShell `-WhatIf` above) and **error behaviour set by ambient variables** (same article set). Neither belongs in Pynkie.
- **Compile latency found late.** Julia 1.9 cut time to first execution by caching native code and precompiling workloads, at 10 to 50% longer precompile ([highlights](https://julialang.org/blog/2023/04/julia-1.9-highlights/)). CONFIRMS the map's compile-time budget; measure first-run latency of `pynkie run file` too.

## Not covered

- **Mojo:** only its argument conventions were read ([ownership](https://mojolang.org/docs/manual/values/ownership)): immutable borrow by default, with explicit mutable and owned forms and an exclusivity rule. Relevant to the native target's reuse analysis; no source-level idea for a language without mutation.
- **Julia multiple dispatch, Unicode identifiers and broadcasting; MATLAB and R vectorised operators; data frames and notebooks.** No research done. Typed data frames over structural records deserve their own study.
- **Ada** beyond SPARK (ranges, named arguments, restriction profiles), **Bash** beyond two failure modes, **Nix** evaluation model, **Unison** distributed computing and abilities, **Roc's** current compiler rewrite and dispatch design.
- **Koka** effect handlers (already weighed in ADR 0002).
