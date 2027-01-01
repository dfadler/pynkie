# Ideas from TypeScript, ReScript, Gleam, OCaml/Reason, Elixir/Erlang and Clojure

Checked 2027-01-01. Web sources were read through a summarising fetch tool, so wording is paraphrased and fine detail should be re-read before it goes into an ADR. Claims marked (unverified) come from memory or a third party. Code sketches are illustrations, not proposed final syntax.

Prior art issue [#3](https://github.com/dfadler/pynkie/issues/3) already covered how Gleam, ReScript, Elm, PureScript, Roc and Effect relate to JavaScript (unchecked externals, `.d.ts` emit, ReScript dropping currying). That is not repeated.

ADRs 0030, 0031, 0033 to 0036, 0039 and 0040 are cited by the map but are not in this worktree, so labels that touch them rest on the map's one-line summaries.

Order: best first within rough groups; the ranking is in the last section.

## 1. Refactorings and code actions as commands

Takeaway: an edit the compiler can compute exactly should be a command, not something an agent retypes.

- Gleam's language server lists 42 code actions, including add missing patterns, fill labels with `todo`, generate function, generate type, generate decoder, extract function-like edits (variable, constant, record), convert to and from pipe and `use`, qualify and unqualify, and replace `_` with the inferred type ([reference](https://gleam.run/documentation/language-server-reference)).
- TypeScript editors offer rename, extract, move to new file, convert parameters to an object, infer return type, organize imports, and updating imports when a file moves ([VS Code docs](https://code.visualstudio.com/docs/typescript/typescript-refactoring)).
- OCaml's Merlin has "destruct" (write the match cases from a value's type) and "construct" (propose expressions for a hole) ([Tarides](https://tarides.com/blog/2022-12-21-advanced-merlin-features-destruct-and-construct/), seen only as a search summary).

For Pynkie: **NEW** (ADR 0007 requires offered fixes and editor/command parity, and decides no refactoring). Because a module's name is its path (ADR 0011), "move or rename module" must be a compiler command that rewrites every import and `pynkie.toml`'s module lists.

```
pynkie refactor move Text.Lines Text.Line
pynkie refactor destruct src/Main.p.pnk:12:9     # write the match arms
pynkie refactor construct src/Main.p.pnk:20:5    # candidates for a ?placeholder
pynkie refactor add-case Shape.Triangle          # add the case and a ?todo arm in every match
```

Every action also appears as an LSP code action from the same query. The last one is the answer to "adding a case breaks twenty files".

## 2. Deprecations that carry their own rewrite

Takeaway: a deprecation should ship the replacement as a template the compiler applies.

- ReScript 12 deprecates APIs and ships a codemod; the tool rewrites calls whose declarations carry a migrate template ([release notes](https://rescript-lang.org/blog/release-12-0-0), [issue 9404](https://github.com/rescript-lang/rescript/issues/9404), which also notes that syntax is not rewritten yet). v13 removes what v12 deprecated ([PR 9052](https://github.com/rescript-lang/rescript/pull/9052)).
- Elixir stages deprecations: documented only, then warning (the replacement must already be three minor versions old), then removal only in a major release ([policy](https://elixir.hexdocs.pm/compatibility-and-deprecations.html)).
- OCaml generalised "deprecated" into named alerts that a user can enable, disable or make fatal per category ([manual](https://ocaml.org/manual/5.3/alerts.html)).

For Pynkie: **EXTENDS** the map's "editions and codemods" item. That item covers the standard library per edition; this gives the same tool to every package author.

```
/** @deprecated use Lines.count */
pub deprecated(replace: (text) -> Lines.count(text))
fn lineCount(text: String): Int = Lines.count(text)
```

`pynkie fix --deprecations` applies them; the template is type-checked against the old signature when the package is built, so a wrong codemod cannot be published. Named categories (`deprecated`, `experimental`, `unsafeForBrowser`) give OCaml's alerts without a second mechanism, and a project can make one fatal.

## 3. A written definition of "breaking" for the publish check

Takeaway: the publish check already refuses understated versions; Pynkie's inferred failures and services make "what is a break" non-obvious and worth writing down.

- Rich Hickey splits change into growth (provide more, require less) and breakage (require more, provide less, change a name's meaning), and prefers new names to breaking old ones ([transcript](https://github.com/matthiasn/talk-transcripts/blob/master/Hickey_Rich/Spec_ulation.md)).
- Gleam 1.20 (30 December 2026) makes `gleam publish` compare the public API with the last release and warn on an understated bump, and refuses to publish 0.x versions ([announcement](https://gleam.run/news/banning-zerover-and-verifying-semver/)).
- ReScript lets a variant carry a catch-all case, and then every `switch` must handle it ([variants](https://rescript-lang.org/docs/manual/variant)).

For Pynkie: **EXTENDS** ADR 0005 (the check exists). To record:

- A new failure case or a new service in an exported signature is breakage (the caller must handle or provide more). Removing one is growth.
- A new case on an exported sum type is breakage unless the type was declared open to growth. Open types force a `_` arm outside their package:

```
pub type Event { Opened(path: String), Closed(path: String), .. }
```

- `pynkie api diff` prints the classification per definition, as structured output, before publish.
- Pynkie refuses rather than warns (already so), and could refuse 0.x too.

## 4. Hidden constructors

Takeaway: a sum type needs a way to export the name without the cases.

- Gleam's `pub opaque type` exports the type while only its module can construct or match it, which is how validated values are made ([tour](https://tour.gleam.run/everything/)).

For Pynkie: **NEW**. No ADR found says whether `pub` on a sum type exports its cases (grep of `docs/adr` for "opaque" and "constructor"). ADR 0011 keeps `pub` to one meaning, so the extra word should be separate.

```
pub opaque type Email { Email(text: String) }
pub fn parse(text: String): Option<Email> = ...
```

The emitted `.d.ts` must brand it so TypeScript callers cannot build one either (the boundary check of ADR 0019 needs to know how to check it; a brand alone can be forged).

## 5. Foreign data in the shapes TypeScript actually uses

Takeaway: let a foreign type say how its cases are represented, so that discriminated unions and string literal unions cross without conversion code.

- ReScript sets the discriminator field with `@tag`, the runtime value of a case with `@as` (including `null` and `undefined`), and removes the wrapper with `@unboxed` where cases can be told apart at run time; the compiler rejects overlapping cases ([variants](https://rescript-lang.org/docs/manual/variant)).
- TypeScript APIs lean on literal unions built with template literal types and mapped types ([templates](https://www.typescriptlang.org/docs/handbook/2/template-literal-types.html), [mapped](https://www.typescriptlang.org/docs/handbook/2/mapped-types.html)).

For Pynkie: **CHALLENGES** ADR 0019 at the boundary only. ADR 0019 fixes `{ tag: "Case", ... }`, which is right for Pynkie's own types, but a `.d.ts` union discriminated by `type` or `kind`, or `"get" | "post"`, then needs a hand-written converter per type. The binding generator (ADR 0005) needs a translation for these anyway.

```
foreign type Method { Get = "get", Post = "post" }
foreign type Shape tag "kind" {
  Circle(radius: Float) = "circle",
  Rect(w: Float, h: Float) = "rect",
}
```

These compile to the JavaScript shape directly and the generated boundary check validates them. Template literal types can be translated to an opaque type with a generated parser; mapped and conditional types are evaluated by the TypeScript checker and emitted as their results.

## 6. Supervision as a library over task boundaries

Takeaway: ADR 0014 gives crash observation at a task boundary; OTP shows what policy to build on it.

- OTP supervisors have restart strategies (`one_for_one`, `one_for_all`, `rest_for_one`), restart types (always, only on abnormal exit, never), ordered shutdown with timeouts, and a restart intensity limit (more than N restarts in T seconds makes the supervisor itself give up, so the fault escalates) ([design principles](https://www.erlang.org/doc/system/sup_princ.html)).

For Pynkie: **EXTENDS** ADR 0014 (which already says a supervisor is buildable with no private capability) and ADR 0006 (scoped children). A first-party library:

```
Supervisor.run(
  { strategy: RestForOne, limit: { restarts: 3, within: Duration.seconds(5) } },
  [Supervisor.permanent("db", connect), Supervisor.transient("worker", work)],
)
```

Time comes from the `Clock` service, so a test checks the restart policy without waiting. Exceeding the limit is a typed failure naming the child and carrying the last crash report. Reverse-order shutdown falls out of scoped cleanup. Crash reports should record restart history, which belongs in the undecided crash-report contents.

## 7. `dbg` that understands pipelines

Takeaway: one `dbg` at the end of a pipeline should show every stage.

- Elixir's `dbg/2` prints the value at each step of a pipeline and can step through stages interactively; `tap` passes a value through a side effect unchanged ([Kernel](https://elixir.hexdocs.pm/Kernel.html)). Gleam has `echo`, usable mid-pipeline, and an action to remove all of them ([tour](https://tour.gleam.run/everything/)).
- Clojure's `tap>` sends values to registered listeners and discards them when none exist ([reference](https://clojure.org/reference/repl_and_main)).

For Pynkie: **EXTENDS** ADR 0014 (`dbg` and `trace` decided). Since `|>` is known to the compiler through its declared property (ADR 0017):

```
lines |> List.filter(isCounted) |> List.length |> dbg
// Main:4  lines                     = ["a", "", "b"]
//         |> List.filter(isCounted) = ["a", "b"]
//         |> List.length            = 2
```

The same per-stage output as structured events gives agents intermediate values without edits.

## 8. Build on the TypeScript 7.1 API, and learn from the gap before it

Takeaway: the binding generator has a new API to target, and TypeScript's own port shows what happens when tools depend on compiler internals.

- TypeScript 7.0 (July 2026) is a Go port, 8 to 12 times faster on full builds, and shipped with no programmatic API; tools kept using a 6.0 compatibility package ([7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)).
- 7.1 (17 December 2026) adds a new API (`typescript/sync`, `typescript/async`, snapshots), with its documentation still under review, and an experimental WebAssembly build ([7.1](https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/)).

For Pynkie: **EXTENDS** ADR 0005 (the generator reads `.d.ts` through the TypeScript compiler). Write it against the 7.x API from the start, not the old one. The WebAssembly build is worth testing as a way to run the generator and `pynkie ts check` without a separate install (unverified that it is usable from Rust).

For Pynkie's own surface: **CONFIRMS** ADR 0007 and extends ADR 0009: expose a versioned protocol and structured output, never the compiler's internal trees, so the internals can be rewritten.

## 9. Deterministic diagnostics under parallel checking

Takeaway: decide now that parallelism never changes output.

- TypeScript 7 checks in parallel and made stable type ordering mandatory ([7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)).

For Pynkie: **EXTENDS** ADR 0019 (identical output is decided for `.js` and `.d.ts`). The same rule should cover diagnostics, the order of inferred failure cases and services in printed types, and JSON-lines output at any worker count. Agents diff this output. A corpus case (ADR 0034) runs with one and many workers and compares bytes.

## 10. Explaining rebuilds and compile-time coupling

Takeaway: a compile-time budget needs a command that says why something was rechecked.

- Elixir's `mix xref` graphs dependencies labelled runtime, export or compile, points out "compile-connected" chains that cause wide recompilation, and can fail CI above a threshold ([xref](https://mix.hexdocs.pm/Mix.Tasks.Xref.html)).
- The TypeScript performance wiki points users at `--explainFiles`, `--extendedDiagnostics` and `--generateTrace`, and advises annotated return types and avoiding large unions ([wiki](https://github.com/microsoft/TypeScript/wiki/Performance)).

For Pynkie: **EXTENDS** the map's compile-time budget and per-definition checking time. `pynkie query why-rechecked Main` names the changed definition and the edge that carried it. Module cycles are allowed (ADR 0011), so a cycle report matters: a cycle is one checking unit.

## 11. Annotated exports as the unit of parallel checking

Takeaway: once exports are annotated, dependants need only the signatures.

- TypeScript's `isolatedDeclarations` requires explicit types on exports so that declaration files can be produced one file at a time and projects checked in parallel, with a quick fix that writes the annotations ([5.5 notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-5.html)).

For Pynkie: **CONFIRMS** ADR 0011 and 0007 (annotations at publish; the formatter writes them). **Extends** them: where a module happens to be annotated, the incremental checker should cut off at its signature, including inside application code, without requiring annotations.

## 12. Naming fields where cases are built and matched

Takeaway: Pynkie can get most of the value of labelled arguments from named case fields and records.

- Gleam labels are optional at call sites, reorderable, free at run time, with `quantity:` shorthand ([tour](https://tour.gleam.run/everything/)); its editor can add or fill them.
- OCaml's labels and optional arguments interact badly with inference: label order matters for unknown functions and optional arguments need annotations in higher-order code ([manual](https://ocaml.org/manual/5.3/lablexamples.html)).

For Pynkie: **CHALLENGES** ADR 0017's "construction and patterns stay positional". Fields are already mandatory in declarations, and `Rect(3.0, 4.0)` silently accepts swapped arguments of one type.

```
Rect(w: 3.0, h: 4.0)
match shape { Rect(h:, ..) -> h }
```

Positional stays allowed. For functions, keep one calling form: a record argument with defaults written `search(defaults with { limit: 10 })`, which avoids OCaml's inference problems. A TypeScript writer's `f(name: x)` on a function should be an error naming the record form.

## 13. `satisfies` as the one in-expression type check

Takeaway: TypeScript writers know the word; use it for "check this, here".

- `satisfies` checks an expression against a type without changing the inferred type ([4.9 notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html)).

For Pynkie: **NEW** (no expression annotation found in the ADRs; not exhaustively checked). Pynkie has no subtyping, so the widening problem mostly disappears; what remains is pinning a type mid-expression to localise an error or resolve an ambiguity:

```
rows |> List.map(parse) satisfies List<Result<Row, ParseError>> |> Result.all
```

## 14. Executable Markdown notebooks

Takeaway: literate documents that run in dependency order would serve the REPL question, docs and bug reports at once.

- Livebook notebooks are a Markdown subset (`.livemd`), run in a predictable order with their packages declared, and mark stale cells ([livebook.dev](https://livebook.dev/)).
- Clojure users work from an editor connected to a REPL and keep experiments in `comment` forms in the source file ([guide](https://clojure.org/guides/repl/enhancing_your_repl_workflow)).
- Elixir doctests run `iex>` examples from documentation, and are not advised for side effects ([DocTest](https://ex-unit.hexdocs.pm/ExUnit.DocTest.html)).

For Pynkie: **NEW**, input to [issue 125](https://github.com/dfadler/pynkie/issues/125) and [126](https://github.com/dfadler/pynkie/issues/126). `pynkie run notes.md` checks and runs fenced `pynkie` blocks as one program, writes results back on request, and reuses single-file dependencies (ADR 0015) and `@example` checking (ADR 0040). Purity means a stale cell is computable exactly, and recorded effects (ADR 0007) let a re-run replay I/O. A connected-editor "evaluate this expression" covers the rest of a REPL.

## 15. Type errors that libraries can explain

Takeaway: a library knows why its constraint failed better than the compiler does.

- Erlang's EEP 54 lets a library supply a function that turns an error into per-argument explanations ([EEP 54](https://www.erlang.org/eeps/eep-0054)). It is a run-time mechanism.

For Pynkie: **EXTENDS** the error-message rules on the map. Translate to compile time: a type class or a function may carry a message used when resolution fails.

```
class ToJson<a> { ... } on missing "add `derive ToJson for ${a}`"
```

Purely textual, so no type-level computation, and it keeps the diagnostic code stable (ADR 0007).

## Smaller confirmations

- **Effect handlers.** OCaml 5 handlers do not check statically that effects are handled; an unhandled one raises at run time, and continuations are one-shot with leaks if never resumed ([manual](https://ocaml.org/manual/5.3/effects.html)). **CONFIRMS** ADR 0006's typed services over untyped handlers.
- **`use` (Gleam).** Flattens any callback-taking call ([tour](https://tour.gleam.run/everything/)). `<-` with scoped cleanup covers this (ADR 0010, 0006); a bracket-style library function should work with `<-`. **CONFIRMS**.
- **Protocols (Elixir).** Consolidation makes implementations defined in tests silently ineffective ([Protocol](https://elixir.hexdocs.pm/Protocol.html)). **CONFIRMS** one instance per program and test-only instances existing in the test build.
- **Spec (Clojure).** One description serves checking, instrumentation and generation ([rationale](https://clojure.org/about/spec)). **CONFIRMS** derived generators and boundary checks (ADR 0005, 0037). The further step worth taking is that a smart constructor's predicate (idea 4) also drives its generator.
- **Transducers (Clojure).** Composed steps with no intermediate collections ([reference](https://clojure.org/reference/transducers)). For Pynkie this should be an optimiser job: fuse pipelines of `List.map`/`filter` over pure functions. **EXTENDS** ADR 0021 (no decision on fusion found). Crash order must be preserved or the language must say it is unspecified.
- **Package retirement.** Hex allows unpublish only briefly and otherwise offers "retire", which still resolves but warns ([FAQ](https://hex.pm/docs/faq)). npm's `npm deprecate` is the nearest equivalent (unverified); `pynkie publish` could expose it with a reason and replacement name.
- **Erasable syntax.** TypeScript added a flag to forbid its own constructs that need emit, because runtimes now strip types ([5.8](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html)). A reminder for any later TypeScript output target to emit erasable syntax only.

## Traps to avoid

- **Shipping a rewrite without the tool API.** TypeScript 7.0 left embedded-language and lint tooling on the old compiler for five months ([7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/), [7.1](https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/)).
- **Constructs with run-time meaning borrowed into a typed surface** (`enum`, `namespace`, parameter properties) that later have to be banned ([5.8](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html)). TypeScript also lists soundness as a non-goal ([design goals](https://github.com/microsoft/TypeScript/wiki/TypeScript-Design-Goals)); Pynkie should not import its habits along with its syntax.
- **Two meanings for one pipe.** Gleam deprecated the implicit form where `a |> f(b)` could mean `f(b)(a)` ([1.18](https://gleam.run/news/a-field-day-for-gleams-language-server/), search summary). Pynkie's rule lets a Paren call on the right omit its last argument; a function returning a function there needs one defined reading, with an error for the other. Check against ADR 0017.
- **Old and new pipe operators side by side.** ReScript is deprecating `|>` in favour of its first-argument `->` ([12](https://rescript-lang.org/blog/release-12-0-0), [pipe](https://rescript-lang.org/docs/manual/pipe)). Pynkie is data-last; keep exactly one pipe.
- **Error messages left for later.** Clojure's surveys ranked them at or near the top complaint for years ([2016](https://www.clojure.org/news/2017/01/31/state-of-clojure-2016), [2018](https://www.clojure.org/news/2018/03/19/state-of-clojure-2018), search summaries). Clojure later added error phases and a structured triage step ([reference](https://clojure.org/reference/repl_and_main)); Pynkie's structured diagnostics should carry the phase from the start.
- **Untracked control effects** (OCaml 5, above).
- **Optional arguments in a fully inferred language** (OCaml, above).
- **Lint-like tools that exit 0 with findings** make CI blind; a third party reports this of `rescript-tools reanalyze` ([PR](https://github.com/leynos/rescript-skill/pull/1), unverified). ADR 0015's exit code 1 should apply to every reporting command.

## Ranking

1. Refactorings as commands (1). NEW.
2. Deprecations with rewrites (2). EXTENDS map.
3. Foreign representation clauses (5). CHALLENGES 0019.
4. Definition of breaking, open sum types (3). EXTENDS 0005.
5. Hidden constructors (4). NEW.
6. Supervision library (6). EXTENDS 0014.
7. Pipeline `dbg` (7). EXTENDS 0014.
8. Deterministic diagnostics (9). EXTENDS 0019.
9. Named construction and patterns (12). CHALLENGES 0017.
10. Executable notebooks (14). NEW.

## Not covered

- Reason as a separate syntax, beyond what issue #3 records about its split with ReScript.
- OCaml modules and functors, `ppx`, dune and odoc in any depth (cram and expect tests overlap the decided snapshot tests).
- Erlang hot code loading, distribution, and `:observer` live inspection. A live task-tree inspector is a plausible follow-up to idea 6.
- Elixir's set-theoretic type system (the page redirect was not followed), macros, and `with`.
- ReScript's build system and dead-code analysis setup; Gleam's build tool beyond publish.
- `tsserver` protocol detail, and whether TypeScript 7.1 restores every refactoring (neither announcement says).
