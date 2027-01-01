# Ideas from C# and F#

What C#, F#, Roslyn and the .NET tooling suggest for Pynkie. Sources are official documentation and maintainers' posts, fetched 2027-01-01. Anything from memory is marked (unverified). Code sketches use Paren, and their spellings are proposals.

Ideas are in order of strength. Pynkie facts were checked by reading ADRs 0003, 0006, 0007, 0010, 0015, 0017 and 0022, the map, and keyword searches of the other ADRs in this worktree. ADR numbers the map cites that are not in `docs/adr/` here were taken from the map's gist lines.

## 1. Independent steps in a block (F# `and!`)

Takeaway: let a block say that some steps do not depend on each other, and let the type decide what that means.

- F# `let! ... and!` binds several computations the author declares independent. A builder may run them in parallel or accumulate their results, and later bindings cannot be used inside the group ([computation expressions](https://learn.microsoft.com/en-us/dotnet/fsharp/language-reference/computation-expressions)).
- The design RFC names parallel requests, form validation and error accumulation as uses, and reports far less recomputation for incremental graphs ([FS-1063](https://github.com/fsharp/fslang-design/blob/main/FSharp-5.0/FS-1063-support-letbang-andbang-for-applicative-functors.md)).
- The RFC dropped an `and!` form for resources because cleanup guarantees were hard to establish (same RFC). ADR 0006's scoped tasks answer this, but it needs to be stated.
- In C#, awaiting a combined task rethrows only one of several failures; the rest stay on the task object ([task exception handling](https://learn.microsoft.com/en-us/dotnet/standard/asynchronous-programming-patterns/task-exception-handling)). Pynkie should decide what two concurrent failures produce before it ships anything.

For Pynkie: **EXTENDS ADR 0010 and ADR 0006.** No ADR found defines concurrent combination of effects or accumulation of errors.

```
do {
  user <- fetchUser(id)
  and orders <- fetchOrders(id)      // concurrent; cannot mention `user`
  and prefs <- fetchPrefs(id)
  render(user, orders, prefs)
}
```

- A second class (`Both`, with one operation `both : (m<a>, m<b>) -> m<(a, b)>`) gives the meaning. `Effect` runs concurrently and interrupts siblings on the first failure; a `Validation` type collects every failure; a form or parser type builds its shape without running steps.
- The formatter or a lint can offer to turn adjacent independent `<-` steps into a group. Purity makes the independence of names checkable; it does not make reordering effects safe, so it stays an offer.
- The second syntax and ADR 0022's bare-`Result` rule need a case each: do two bare `Result` steps in a group keep both failures?

## 2. Compiler plugins that are pure Pynkie (Roslyn analyzers, code fixes, generators)

Takeaway: let a library ship its own diagnostics, fixes, codemods and derivations, and get the safety .NET cannot from the language itself.

- Roslyn analyzers with code fixes ship as packages and are unit-tested with marked-up source and expected fixed output ([analyzer tutorial](https://learn.microsoft.com/en-us/dotnet/csharp/roslyn-sdk/tutorials/how-to-write-csharp-analyzer-code-fix)).
- Incremental generators require deterministic logic, or cached results are wrong ([design](https://raw.githubusercontent.com/dotnet/roslyn/main/docs/features/incremental-generators.md)). Authors must also avoid putting symbols, syntax nodes or plain collections in the pipeline, because equality breaks caching ([cookbook](https://raw.githubusercontent.com/dotnet/roslyn/main/docs/features/incremental-generators.cookbook.md)). All of this is convention in C#.
- The cookbook rules out generators that add language features or rewrite code, to avoid dialects (same cookbook).
- Interceptors, added to let generators redirect calls, carry editor blind spots and an opaque versioned location encoding ([interceptors](https://raw.githubusercontent.com/dotnet/roslyn/main/docs/features/interceptors.md)).

For Pynkie: **NEW** (ADR 0003 covers derivation from a type description; ADR 0007 covers compiler-owned fixes).

- A plugin is a pure function over a public, versioned syntax-and-types value: `check : ModuleInfo -> List<Diagnostic>`. With no services in its type it cannot read files or the network, so running a dependency's plugin in the editor is safe by construction (given that trust markers are refused inside plugins). Caching needs only value equality, which every Pynkie value has.
- Codes are namespaced by package (`http/0003`) and follow ADR 0007's structured form, including applicable edits.
- A library's breaking release ships its codemod this way. The map already wants codemods for editions; this gives the same tool to every package.
- Plugins never change what a program means. This keeps the generator rule and ADR 0020's "a view adds nothing".
- Cost: the public tree becomes a compatibility surface. Version it by edition, as ADR 0007 does the diagnostic format.

## 3. Deprecation and experimental marks the compiler reads

Takeaway: a library author needs a way to say "moving away from this" and "not stable yet" that tools can act on.

- `Obsolete` yields a warning or an error with the author's message; `Experimental` yields a diagnostic the consumer must opt past ([attributes](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/attributes/general)). Each can carry its own diagnostic ID and documentation URL (unverified).

For Pynkie: **NEW.** No ADR or map line mentions deprecation.

```
@deprecated("use Text.lines", replace: s -> Text.lines(s))
pub fn splitLines(s: String): List<String> = ...

@experimental("shape may change before 1.0")
pub fn stream(...) = ...
```

- `replace` is ordinary type-checked Pynkie, so the fix `pynkie` offers (ADR 0007) and the codemod are the same text and cannot rot unnoticed.
- Using an experimental definition needs a per-package allow entry, so it is listable like a trust marker.
- A message string alone (C#) leaves a person or agent to guess the migration.

## 4. How new warnings reach old code (warning waves, severity, suppression)

Takeaway: decide now that upgrading the compiler never adds a warning to unchanged code by itself.

- C# ships new warnings on existing code in numbered "warning waves" that projects opt into through an analysis level ([warning waves](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/compiler-messages/warning-waves)). One wave warns about all-lowercase type names so that future keywords stay free (same page).
- .NET has at least three suppression mechanisms: config-file severity, pragmas and an attribute with a justification ([suppressing warnings](https://learn.microsoft.com/en-us/dotnet/fundamentals/code-analysis/suppress-warnings)).

For Pynkie: **NEW.** ADR 0021 already has a warning; no decision found on severity or suppression. It bears on the map's editions item.

- New warnings are tied to the edition; `pynkie check --next-edition` previews them.
- One suppression form, on the line, with a code and a required reason: `// @allow list-copy: at most 3 items`. A suppression that no longer suppresses anything is itself reported. The map records `@expect-error` for tests; this is its sibling.
- `pynkie query allows` lists them all, as for trust markers.

## 5. A built effect that is never run

Takeaway: an effect that is only a value fails silently when dropped, so the compiler must catch it.

- The C# analogue is the un-awaited or `async void` call, whose failures cannot be caught and whose completion nobody can observe ([async best practices](https://learn.microsoft.com/en-us/archive/msdn-magazine/2013/march/async-await-best-practices-in-asynchronous-programming)).
- C# tasks start when created, so a forgotten await still runs (unverified). In Pynkie it does not run at all.

For Pynkie: **NEW** (an error-corpus entry under ADR 0007). ADR 0002 makes the mistake possible by design.

```
do {
  x = log("start")        // error: `x` is an Effect that is never run. Fix: `<- log("start")`
  List.map(save, users)   // as a non-final step: a List<Effect>. Fix: `Effect.forEach(save, users)`
  done
}
```

An unused value of type `Effect`, or a container of them, is an error with an applicable fix.

## 6. Cancellation must reach foreign calls

Takeaway: implicit cancellation is better than .NET's token threading, but only if the signal gets to JavaScript.

- .NET cancellation is cooperative: a token is created, passed to every operation, and polled or registered on; some waits cannot be interrupted without a callback ([cancellation](https://learn.microsoft.com/en-us/dotnet/standard/threading/cancellation-in-managed-threads)).

For Pynkie: interruption between steps is decided (**CONFIRMS ADR 0006**). Interrupting a foreign call in progress is **NEW**; no mention of `AbortSignal` was found in any ADR, so ADR 0028 is what it would extend.

```
foreign get = { export fetchText  abort: signal }   // the runtime passes an AbortSignal
```

Without it, a timed-out request keeps running and its late result is dropped. The binding generator can add the clause wherever a `.d.ts` takes a `signal`.

## 7. Units of measure

Takeaway: dimensioned numbers with inference are cheap at run time and no mainstream TypeScript tool offers them (unverified).

- F# checks and infers units over floats and integers, supports unit-generic code, and erases units completely ([units of measure](https://learn.microsoft.com/en-us/dotnet/fsharp/language-reference/units-of-measure)).
- Erasure means no code can print or inspect a unit at run time, and conversions back to plain numbers are explicit (same page).
- The design follows Andrew Kennedy's work on integrating unit inference with Hindley-Milner ([HOPL paper](https://fsharp.org/history/hopl-final/hopl-fsharp.pdf), section 12).

For Pynkie: **NEW**; it extends ADR 0012 and needs its own unification rule in ADR 0003's inference.

```
unit ms
unit s = 1000 ms        // declared ratio: the compiler can write the conversion
fn timeout(after: Int<ms>): Effect<...>
timeout(5<s>)           // error with fix: Unit.convert(5<s>)
```

Solve the F# limits: keep a compile-time description of a unit so `Debug`, JSON schemas and property-test reports can name it. Units work in type-class instances (`+` keeps them, `*` combines them, which ADR 0029's numeric ladder must allow). `.d.ts` output brands them. Integers matter as much as floats here: money in cents, milliseconds, pixels. Interaction with row unification is unproven and needs a prototype.

## 8. Type-provider results without compile-time I/O

Takeaway: take the payoff (types from a schema) and refuse the mechanism (running code that reaches outside while checking).

- F# type providers create types from a database, URL or sample file, lazily, inside the compiler ([type providers](https://learn.microsoft.com/en-us/dotnet/fsharp/tutorials/type-providers/)).
- They run in the editor when code is merely browsed, so the IDE has to ask the user to trust each one ([security](https://learn.microsoft.com/en-us/dotnet/fsharp/tutorials/type-providers/type-provider-security)).
- Erased providers' types cannot be used from other assemblies ([type providers](https://learn.microsoft.com/en-us/dotnet/fsharp/tutorials/type-providers/)).

For Pynkie: **EXTENDS ADR 0005** (binding generator).

```toml
[generate.db]
plugin = "@pynkie/sql"
input  = "schema/db.json"     # committed snapshot
```

- `pynkie gen --refresh db` is the one step allowed to reach the world: it updates the snapshot. Generation itself is a pure plugin (idea 2) from snapshot to ordinary Pynkie source.
- `pynkie check` reports when generated output no longer matches the snapshot. Builds are offline and repeatable.
- The same path serves OpenAPI, GraphQL, SQL and the `.d.ts` binding generator, so users get what the compiler gets (the map's "users have the same feature" test).

## 9. One-file programs and the REPL (F# Interactive, `dotnet run app.cs`)

Takeaway: dependencies written in the file, a cache, a shebang, and a one-command route to a project.

- F# scripts reference packages inline with `#r "nuget: Name, version"`, load other scripts, and run by shebang ([F# Interactive](https://learn.microsoft.com/en-us/dotnet/fsharp/tools/fsharp-interactive/)). An omitted version takes the latest (same page).
- .NET 10 file-based apps use `#:package Name@version` lines, accept source on standard input, and have `dotnet project convert` to make a project ([file-based apps](https://learn.microsoft.com/en-us/dotnet/core/sdk/file-based-apps)).
- The same page documents the traps: config files in parent directories silently apply, caching can go stale, and parallel runs of one file can collide. With a project in the current directory, `dotnet run file.cs` runs the project instead.

For Pynkie: **EXTENDS ADR 0015**, which leaves the in-file dependency syntax open.

```
#!/usr/bin/env -S pynkie run
import "npm:@pynkie/http@2.1.0" as Http     // version required
```

- Ordinary syntax that `fmt` and `convert` understand, not a comment.
- `pynkie run -` reads standard input, which suits agents (ADR 0007). `pynkie init --from script.p.pnk` converts.
- A script ignores surrounding project files, and the cache key covers the resolved dependency set.
- For the REPL ticket: `dotnet fsi` needs `;;` to end input; braces and ADR 0017's line rules should make that unnecessary. Echo each binding's inferred type, as fsi does.

## 10. Queries: never fall back silently

Takeaway: a library that translates Pynkie into SQL or anything else must refuse what it cannot translate.

- Entity Framework used to run untranslatable parts of a query on the client. A filter could fetch a whole table and look fine in development; version 3.0 made it an error ([breaking change](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-3.x/breaking-changes)).
- LINQ works by turning a lambda into an expression tree ([expression trees](https://learn.microsoft.com/en-us/dotnet/csharp/advanced-topics/expression-trees/)). The tree has been frozen for years: it lacks many C# features since version 6, and new node types would break every provider (same page). A maintainer described the blocker as investment, not technology ([discussion 4727](https://github.com/dotnet/csharplang/discussions/4727)).

For Pynkie: **NEW.** Pynkie has no quoting, and should get query translation without copying LINQ's.

- A query is ordinary data built from typed combinators: `User.table |> Query.where(u -> u.age |> Sql.gt(30))`. Here `u` holds column values, not numbers, so an untranslatable operation is a type error and there is no fallback to take.
- Column records come from the generator in idea 8 or from deriving over structural records.
- If plain lambdas (`u -> u.age > 30`) are wanted later, that needs a quotation feature with a stated, versioned subset. Recording this keeps the choice deliberate.

## 11. Total user-defined patterns (F# active patterns)

Takeaway: let an abstract type offer a view that `match` can check for exhaustiveness.

- F# active patterns define named cases over any input. Complete ones partition it; partial ones may not match; only single-case ones take parameters; there are at most seven cases ([active patterns](https://learn.microsoft.com/en-us/dotnet/fsharp/language-reference/active-patterns)).

For Pynkie: **NEW**; extends ADR 0017's `match`.

```
pub view Sign(n: Int): Negative | Zero | Positive = ...
match Sign(n) { Negative -> ..., Zero -> ..., Positive -> ... }
match url { via Route.parse(User(id)) -> ..., _ -> ... }
```

- The first form may already work: a function returning a sum type is a complete pattern. The gap is nesting a view inside another pattern, as in the second line.
- Purity removes the worry that matching has effects. Cost is still hidden, so a view is marked at the use site and evaluated once per match. No seven-case limit: cases come from a declared sum type.

## 12. A committed public-surface file

Takeaway: an API change should show up in review as a diff.

- Roslyn's PublicApiAnalyzers keep shipped and unshipped API listings in text files and flag undeclared additions, with a fix ([help](https://raw.githubusercontent.com/dotnet/roslyn-analyzers/main/src/PublicApiAnalyzers/PublicApiAnalyzers.Help.md)). Package validation compares a library with a released baseline ([overview](https://learn.microsoft.com/en-us/dotnet/fundamentals/apicompat/package-validation/overview)).

For Pynkie: **NEW** (ADR 0011 requires annotations at publish but no baseline was found). `pynkie publish` derives the listing itself and refuses a version number too small for the change, including added failure cases and services, which are part of the signature (ADR 0006).

## Brief confirmations

- **CONFIRMS ADR 0010 and 0022.** F# computation expressions are a per-builder desugaring tied to no one abstraction, with more than twenty optional builder methods ([reference](https://learn.microsoft.com/en-us/dotnet/fsharp/language-reference/computation-expressions)). That is flexible but each block means something different. One class with lawful operations is easier to learn; idea 1 takes the one part that is missing. Keep custom keywords out.
- **CONFIRMS ADR 0009.** Roslyn's immutable, full-fidelity trees that tolerate broken code made the compiler a platform ([overview](https://github.com/dotnet/roslyn/blob/main/docs/wiki/Roslyn-Overview.md)). Red-green trees give parents and positions over shared immutable nodes, at an allocation cost ([Lippert](https://ericlippert.com/2012/06/08/red-green-trees/)).
- **CONFIRMS ADR 0002 and 0005.** C# async splits functions by colour, and blocking on it can deadlock ([best practices](https://learn.microsoft.com/en-us/archive/msdn-magazine/2013/march/async-await-best-practices-in-asynchronous-programming)). .NET is now moving the state machines into the runtime ([runtime async](https://raw.githubusercontent.com/dotnet/runtime/main/docs/design/specs/runtime-async.md)). Pynkie's runtime already owns suspension.
- **CONFIRMS ADR 0005.** Fable packages ship F# source because consumers compile it ([authoring](https://fable.io/docs/your-fable-project/author-a-fable-library.html)).
- **CONFIRMS ADR 0012.** Fable's 32-bit integers are JavaScript doubles and do not overflow as on .NET; culture, reflection and regular expressions differ too ([compatibility](https://fable.io/docs/javascript/compatibility.html)). The lesson: a host platform's semantics leak unless the language defines its own. Pynkie should check regular expressions the same way before a native target.

## Traps to avoid

- **Two ways to write a query.** C# query syntax is rewritten into method calls by name ([specification](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/language-specification/expressions#1222-query-expressions)). It is a second dialect covering only some operators, with errors that surface as overload failures. Use pipes and `do`.
- **Lazy sequences that look like collections.** LINQ queries run when enumerated, possibly several times with different results ([introduction](https://learn.microsoft.com/en-us/dotnet/csharp/linq/get-started/introduction-to-linq-queries)). ADR 0021's `List` is an array; any lazy stream type should be a visibly different type.
- **Ambient context.** `await` captures a hidden synchronization context, and `ConfigureAwait` is confusing enough to need a long FAQ ([FAQ](https://devblogs.microsoft.com/dotnet/configureawait-faq/)). Where an effect runs must be in the program (a service or a combinator), never inherited invisibly.
- **Retrofitted guarantees.** Nullable reference types need per-file directives, four project modes and a multi-phase migration, and generated code is exempt ([migration](https://learn.microsoft.com/en-us/dotnet/csharp/nullable-migration-strategies)). Make guarantees complete before 1.0.
- **"latest" as a language version.** Microsoft warns against it because builds then differ between machines ([options](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/compiler-options/language)). An edition is always a fixed value.
- **Universal structural comparison.** Don Syme writes that F#'s generic comparison could have been left out or much constrained ([HOPL](https://fsharp.org/history/hopl-final/hopl-fsharp.pdf), section 21.2). Type-class equality (ADR 0003) avoids it; keep it that way for functions and floats.
- **A second, ad hoc generic mechanism.** The same section calls statically resolved type parameters fragile and hard to fix without breaking code. Syme also declines type classes in F# unless C# gains them, which shows what a host language costs.
- **Precedence copied without testing.** `<|` cannot be chained as intended, a borrowed precedence never fixed (same section). Test ADR 0027's operator ladder with chains.
- **Point-free public APIs.** F#'s own guidance warns that curried values lose parameter names in tooltips and debugging ([conventions](https://learn.microsoft.com/en-us/dotnet/fsharp/style-guide/conventions)). A lint for exported definitions without parameter names would suit Curry.
- **Implicit imports.** The same guidance calls `AutoOpen` magic. Pynkie's fixed in-scope list should stay fixed.

## Not covered

- C# records, pattern matching and discriminated-union proposals (the union status page returned 404), collection expressions, primary constructors.
- Error-message quality in F# and C#, beyond what is above.
- Hot reload, ahead-of-time compilation and trimming, which matter for the native target.
- Debugger support and async stack traces (the long async article was only partly read).
- NuGet supply-chain features, central package management.
- F# signature files and file ordering (module research already exists).
- C# `CancellationToken` in async streams, channels, and `System.Reactive`.
- Only sections 12 and 21.2 of the F# HOPL paper were read, through a crude text extraction.
