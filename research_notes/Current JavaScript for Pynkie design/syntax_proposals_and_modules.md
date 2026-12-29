# TC39 syntax proposals and the JavaScript module, packaging and tooling landscape (as of 2026-12-29)

Reading notes for the report writer:

- All pages were fetched on 2026-12-29. Fetches go through a summarising model, so quoted code and dates are as that model reported them; anything load-bearing should be re-opened at the cited URL before it goes into an ADR.
- "Last presented" dates come from the Meeting Notes column of tc39/proposals. Some 2026-09/10/12 dates were listed there without a notes link; they are marked `*` and may be agenda entries, not confirmed presentations.
- Several proposal READMEs are stale relative to tc39/proposals (noted per item). Where they disagree, tc39/proposals is treated as the authority for stage.
- Claims I could not source this session are in the Gaps sections, labelled "memory, unverified", with the page that would settle them.

## A1. TC39 proposals overlapping functional-language syntax: stage, last presentation, champions, syntax, controversies

### Takeaway
None of the functional-syntax proposals (pattern matching, extractors, pipeline, partial application, `do`, ADT enums) is past Stage 2, and most have not been presented in years; the only syntax in this family that moved recently is `using` (Stage 4, May 2026), Decorators (demoted to 2.7, May 2026) and the module-phase work. Pynkie can treat `match`/`when`/`is`, `|>` with a topic token, `~(`, `do {}`, `void` bindings and `enum` as "reserved by intent" in JavaScript but should not wait for any of them.

### Cited Findings

Summary table (stage per tc39/proposals unless noted):

| Proposal | Stage | Last presented | Champions |
|---|---|---|---|
| Pattern Matching | 1 | 2023-09 per tc39/proposals; Feb 2024 update per notes (conflict, see below) | Jordan Harband, Mark Cohen, Tab Atkins, Daniel Rosenwasser, Jack Works, Ross Kirsling |
| Extractors | 2 (tc39/proposals); README says 1 | 2024-10 | Ron Buckton |
| Pipeline Operator | 2 | 2026-09* | J. S. Choi, Ron Buckton, Tab Atkins |
| Partial Application | 1 | 2021-10 | Ron Buckton |
| `do` expressions | 1 | 2021-01 | Kevin Gibbons |
| `async do` | 1 | 2021-03 | Kevin Gibbons |
| `throw` expressions | 2 | 2024-06 | Ron Buckton |
| Discard (`void`) bindings | 2 | 2026-01 | Ron Buckton |
| Enums | 1 | 2025-04 | Ron Buckton |
| Decorators / Decorator Metadata | 2.7 | 2026-05 | Kristen Hewell Garrett |
| Type Annotations | 1 | 2023-09 | Daniel Rosenwasser, Romulo Cintra, Rob Palmer |
| Module Expressions | 2 | 2022-11 | Surma, Nicolò Ribaudo |
| Module Declarations | 2 | 2026-09* | Mark Miller, Nicolò Ribaudo |
| `String.dedent` | 2 | 2026-01 | Hemanth HM, Justin Ridgewell |
| `Iterator.range` | 2 | 2026-01 | Jack Works |
| Call-this operator | 1 | 2022-03 | J. S. Choi |
| Function.pipe / flow | Inactive (withdrawn, rejected at Stage 1, 2022-07) | n/a | J. S. Choi |
| Record & Tuple (`#{}`, `#[]`) | Inactive (subsumed by Composites) | n/a | Robin Ricard, Richard Button |
| Composites | 2 | 2026-09* | Ashley Claymore |
| Operator overloading | Inactive (withdrawn) | n/a | Daniel Ehrenberg |
| Explicit Resource Management (`using`) | 4 (2026-05), ES2027 | 2026-05 | Ron Buckton |

- Stage 2/2.7/3 rows, champions and dates above — [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md)
- Stage 1 rows (Pattern Matching, Partial application, `do`, Enums, Type Annotations, Call-this, `async do`) — [tc39/proposals stage-1](https://raw.githubusercontent.com/tc39/proposals/main/stage-1-proposals.md)
- Other Stage 1 syntax proposals worth knowing about: "Declarations in Conditionals" (2026-07), "Linear Matching" (Michael Ficarra, 2026-07), "Private declarations" (2026-07), "Slice notation", "Negated `in`/`instanceof`", "Function and Object Literal Decorators" — [tc39/proposals stage-1](https://raw.githubusercontent.com/tc39/proposals/main/stage-1-proposals.md)
- Inactive rows and rationales (Record & Tuple "subsumed by Composites"; Function.pipe/flow withdrawn after rejection at Stage 1 in 2022-07; operator overloading withdrawn for cost/complexity) — [tc39/proposals inactive](https://raw.githubusercontent.com/tc39/proposals/main/inactive-proposals.md)
- Finished list: Explicit Resource Management, Temporal, Joint Iteration, `Atomics.pause` reached Stage 4 in 2026-05 (ES2027); Import Attributes and JSON Modules are ES2025; "Import Text" appears in the finished list — [tc39/proposals finished](https://raw.githubusercontent.com/tc39/proposals/main/finished-proposals.md)

Pattern Matching:
- Current README syntax uses `match (x) { when <pattern>: <expr>; default: <expr>; }`; arms are separated by `:` not `=>`, a `TypeError` is thrown when nothing matches. Example: `match (res) { when { status: 200, let body, ...let rest }: handleData(body, rest); default: throwSomething(); }` — [proposal-pattern-matching README](https://raw.githubusercontent.com/tc39/proposal-pattern-matching/main/README.md)
- `is` is a boolean operator that can introduce bindings: `if (x is [let head, ...let rest]) { ... }`; `is not` also exists — [proposal-pattern-matching README](https://raw.githubusercontent.com/tc39/proposal-pattern-matching/main/README.md)
- Pattern forms: primitives (SameValue), identifiers/member expressions as *value* patterns (compared, not bound), bindings require `let`/`const`/`var`, array patterns check exact length, object patterns, extractor patterns `Option.Some(...)` via `Symbol.customMatcher`, combinators `and`/`or`/`not` (mixing without parentheses is a syntax error), guards `if (expr)`. Built-in custom matchers exist for primitive wrappers, functions/classes and `RegExp` — [proposal-pattern-matching README](https://raw.githubusercontent.com/tc39/proposal-pattern-matching/main/README.md)
- Open issues listed: iterator consumption in array patterns, optional properties `key?: pattern`, `__proto__`, binding scope in loop heads; statement-bodied arms depend on do-expressions; void patterns, `async match`, relational patterns, `catch` integration are deferred — [proposal-pattern-matching README](https://raw.githubusercontent.com/tc39/proposal-pattern-matching/main/README.md)
- Activity: a Stage 1 update in February 2024 "revived" the proposal; the repository's last push was reported as 2024-09-27; a May 2025 blog claim that it reached Stage 3 is contradicted by the official list (secondary sources, via search summary) — [tc39/notes 2024-02 feb-7](https://github.com/tc39/notes/blob/HEAD/meetings/2024-02/feb-7.md); [proposal repo](https://github.com/tc39/proposal-pattern-matching)

Extractors:
- Syntax: `const Foo(y) = x;` (binding) and `Foo(y) = x;` (assignment); the extractor's `[Symbol.customMatcher](value)` returns an iterable that the parenthesised pattern destructures. Example: `const C = { [Symbol.customMatcher](value) { return typeof value === "string" && [value.length]; } }; const C(n) = "hello"; // n: 5` — [proposal-extractors README](https://raw.githubusercontent.com/tc39/proposal-extractors/main/README.md)
- Designed to pair with ADT enums and pattern matching: `enum Message of ADT { Move({ x, y }) }`, `const Message.Move({ x, y }) = msg;`, `when Message.Move({ x, y }): ...` — [proposal-extractors README](https://raw.githubusercontent.com/tc39/proposal-extractors/main/README.md)
- Open issues: iterable allocation overhead for object destructuring; object-extractor syntax `const Point{ x, y } = p` excluded for now; adoption by pattern matching still to be agreed. README header says Stage 1 while tc39/proposals lists Stage 2 — [proposal-extractors README](https://raw.githubusercontent.com/tc39/proposal-extractors/main/README.md); contradicted on stage by [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md)

Pipeline Operator:
- Stage 2, Hack-style: the right-hand side is an expression containing a topic reference. Example: `value |> one(%) |> two(%) |> three(%)`. The topic token is `%` as a placeholder that the README says will "almost certainly not be the final choice"; `^` and others remain open and the token must be settled before Stage 3 — [proposal-pipeline-operator README](https://raw.githubusercontent.com/tc39/proposal-pipeline-operator/main/README.md)
- F#-style pipes were presented for Stage 2 twice and failed: engine implementers raised memory-performance concerns, there were `await` syntax concerns and ecosystem-fragmentation concerns; champions state that reverting to F# pipes would likely make TC39 reject pipes entirely — [proposal-pipeline-operator README](https://raw.githubusercontent.com/tc39/proposal-pipeline-operator/main/README.md)
- A search for any 2026 plenary outcome on the topic token found only 2021–2022 material — [bikeshedding wiki](https://github.com/tc39/proposal-pipeline-operator/wiki/Bikeshedding-the-Hack-topic-token)

Partial Application:
- Stage 1. Syntax `f~(…)` with `?` placeholders, `?N` ordinal placeholders and `...` rest: `const addOne = add~(1, ?); addOne(2); // 3`. Open issue: whether `?` is the right token given `?.` and `??` — [proposal-partial-application README](https://raw.githubusercontent.com/tc39/proposal-partial-application/main/README.md)

`do` expressions:
- Stage 1. `let x = do { let tmp = f(); tmp * tmp + 1 };`. Early errors if the block ends in a declaration, an `if` without `else`, or a loop; `break`/`continue`/`return` allowed where otherwise valid; cannot appear in statement position (conflict with `do-while`). Open issues: completion value of declarations, sloppy-mode function hoisting — [proposal-do-expressions README](https://raw.githubusercontent.com/tc39/proposal-do-expressions/master/README.md)

`throw` expressions:
- Stage 2. `const x = a ? throw b : c;`. Binary operators and `?` cannot follow an unparenthesised `throw` operand; an expression statement cannot begin with `throw` — [proposal-throw-expressions README](https://raw.githubusercontent.com/tc39/proposal-throw-expressions/main/README.md)

Discard (`void`) bindings:
- Stage 2. `using void = new UniqueLock(mutex);`, `const { z: void, ...obj1 } = obj;`, `const [a, void] = iter;`, `array.map((void, i) => i)`. `void` was chosen because `_` is a valid identifier in existing code. Pattern-matching champions are reluctant to adopt discard patterns without consistent destructuring syntax; `const void = bar()` at top level is an error — [proposal-discard-binding README](https://raw.githubusercontent.com/tc39/proposal-discard-binding/main/README.md)

Enums and ADT enums:
- Stage 1 since 2025-04-15. `enum PlayState { idle = "idle", running = "running", paused = "paused" }`. Values limited to Number, String, Symbol, BigInt; auto-initialisation was removed after delegate objections, so every member needs an initialiser; runtime form is a null-prototype, non-extensible object with `Symbol.iterator` yielding `[key, value]` — [proposal-enum README](https://raw.githubusercontent.com/tc39/proposal-enum/main/README.md)
- Stated goal is compatibility with TypeScript `enum`; TypeScript would keep auto-initialisers by emitting explicit ones, add the iterator, and eventually deprecate reverse mapping and (under consideration) declaration merging; `const enum` stays TypeScript-only — [proposal-enum README](https://raw.githubusercontent.com/tc39/proposal-enum/main/README.md)
- ADT enums are a "future direction" only: members as constructors (`Option.Some(123)`, `Option.None()`), discriminant mechanism undecided, matching depends on Extractors and Pattern Matching; alternatives floated for auto-init are `enum Numbers of Number { ... }` or `auto enum` — [proposal-enum README](https://raw.githubusercontent.com/tc39/proposal-enum/main/README.md)

Decorators (move back to Stage 2.7 — confirmed):
- tc39/proposals lists Decorators and Decorator Metadata at Stage 2.7, last presented 2026-05 — [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md)
- The proposal README header says "Stage: 2.7" but gives no reason, and its FAQ still says decorators "have reached stage 3" — [proposal-decorators](https://github.com/tc39/proposal-decorators)
- A Japanese-language meeting summary (secondary source, machine-translated) records that at the May 2026 meeting both were demoted to 2.7 because test262 coverage is insufficient, no engine has shipped, and there is no active champion — [petamoriken, 2026-05 TC39 meeting](https://scrapbox.io/petamoriken/2026-05_%E3%81%AE_TC39_meeting)
- Syntax unchanged: `@defineElement("my-class") class C extends HTMLElement { @reactive accessor clicked = false; }` — [proposal-decorators](https://github.com/tc39/proposal-decorators)
- Node's docs still describe decorators as "a TC39 Stage 3 proposal" and treat them as a parser error under type stripping — [Node.js TypeScript docs](https://nodejs.org/api/typescript.html)

Type Annotations (types as comments):
- Stage 1; README carries a warning that it "has not been updated regularly"; most recent notes cited are September 2023. Engines would ignore annotations, `interface`, `type` aliases, generics, `as`, `import type`, non-null `!`; enums, namespaces, parameter properties and JSX are excluded; `declare`, overloads and class modifiers are undecided. Unresolved: where a type expression ends, and generic call syntax `add<number>(4, 5)` (a `::` prefix is only an example). `satisfies` is not mentioned — [proposal-type-annotations README](https://raw.githubusercontent.com/tc39/proposal-type-annotations/main/README.md)

Module Expressions / Declarations:
- Module declarations: `export module uppercaseModule { export function uppercase(s) { return s.toUpperCase(); } }`; each has its own top-level scope, can be statically imported, aimed at letting bundlers emit several modules in one file. Module expressions (`module { }`) are dynamic and usable only with `import()` / `new Worker()`. Open issues include privacy objections (Brave), bundle identity, caching granularity, and import-map integration — [proposal-module-declarations README](https://raw.githubusercontent.com/tc39/proposal-module-declarations/main/README.md)

Others:
- `Iterator.range`: Stage 2, `Iterator.range(0, Infinity).take(1000).filter((x) => !(x % 3)).toArray()` — [proposal-iterator.range README](https://raw.githubusercontent.com/tc39/proposal-iterator.range/main/README.md)
- Call-this: Stage 1, tentative `~>` syntax (`val~>toString()` vs `toString.call(val)`); a revival of the Stage 0 bind operator without the unary form; competes with the Stage 1 "extensions" proposal (which uses `::`); complementary to `|>` — [proposal-call-this README](https://raw.githubusercontent.com/tc39/proposal-call-this/main/README.md)
- Composites (successor to Record & Tuple): Stage 2, function API only (`Composite({ x: 1, y: 4 })`, `Composite.isComposite`), no literal syntax; `#{ x: 1 }` is floated only as a possible separate follow-on. As summarised, composites with equal contents are the same object so `===` works; they are ordinary objects (`typeof "object"`), shallowly immutable — [proposal-composites README](https://raw.githubusercontent.com/tc39/proposal-composites/main/README.md)

### Inferences
- The ADT story in JavaScript is a three-proposal dependency chain (Enums Stage 1 → Extractors Stage 2 → Pattern Matching Stage 1), all with Ron Buckton or a large champion group, none presented since April 2025. JavaScript will not have native sum types or `match` on any horizon relevant to Pynkie's first releases.
- If Pynkie wants its syntax to *age well* against TC39, the proposals' current shapes suggest: constructor-call patterns `Some(x)` (extractors), `when`/`default` arms or at least avoiding `case`, bindings distinct from value patterns, `and`/`or`/`not` combinators, `void` rather than `_` as discard. But these are Stage 1–2 and have changed shape repeatedly (pattern matching alone has had `case`, `when (...)`, `when ... :`), so matching them exactly buys little.
- Decorators falling to 2.7 after four years at Stage 3 with zero shipping engines is evidence that TC39 stage is a weak predictor of arrival; the type-annotations proposal is effectively dormant (three years without presentation), which weakens any plan that assumed browsers will run typed source.
- `#{}` / `#[]` are free of an active proposal, but Composites still names `#{ }` as a possible follow-on, so the tokens are not fully safe.

### Gaps
- Whether Pipeline, Module Declarations and Composites were actually presented in 2026-09 (the `*` dates) and with what outcome: tc39/notes for 2026-09 was not opened. Check https://github.com/tc39/notes/tree/main/meetings.
- Pattern Matching last-presented date conflicts (2023-09 in the summarised tc39/proposals table versus a February 2024 update in tc39/notes); I did not find any 2025–2026 presentation. The README may also lag the spec; check the proposal's commit log.
- Official TC39 notes for the May 2026 Decorators demotion were not read; the reasons rest on one secondary source.
- `String.dedent` README could not be fetched (404 on `main`); stage and champions are from tc39/proposals only. Memory, unverified: the API is `String.dedent` usable as a tag and as a function wrapping another tag.
- The old bind operator (`::`) proposal's formal status was not found in the inactive list; only call-this's description of it as a "Stage-0" predecessor.
- The Composites interning/`===` description differs from my memory of the 2025 design (equality only inside `Map`/`Set` and `Composite.equal`); re-read the README before relying on it.

## A2. Syntax TypeScript reserved or adopted (5.x–7.x) and its policy on TC39 syntax

### Takeaway
TypeScript has added no expression-level syntax of its own in the 5.x–7.x line; it only tracks TC39 (decorators, `using`, import attributes, `import defer`) and has been steering users toward erasable-only syntax since 5.8. TypeScript 7.0 (Go port) shipped on 2026-07-08 with no new syntax.

### Cited Findings
- Design goals: "Align with current and future ECMAScript proposals", "Avoid adding expression-level syntax", "Use a consistent, fully erasable, structural type system"; non-goal: "emit different code based on the results of the type system" — [TypeScript Design Goals wiki](https://raw.githubusercontent.com/wiki/microsoft/TypeScript/TypeScript-Design-Goals.md)
- `--erasableSyntaxOnly` (5.8) errors on `enum`, namespaces/modules with runtime code, parameter properties, and `import =`/`export =`; motivated by Node's type stripping, which "requires that any TypeScript-specific syntax cannot have runtime semantics" — [TypeScript 5.8 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html)
- `import defer * as ns from "..."` is supported from 5.9, namespace imports only, not downlevelled, only under `--module preserve`/`esnext`; 5.9 also adds stable `--module node20` — [TypeScript 5.9 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-9.html)
- `isolatedDeclarations` (5.5) requires explicit annotations on exports so that tools can "generate declaration files without needing to look at the implementation of the module - and without reimplementing a full type-checker" — [TypeScript 5.5 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-5.html)
- TypeScript 6.0 (2026-03-23) "acts as the bridge between TypeScript 5.9 and 7.0": `strict` on by default, `module` defaults to `esnext`, `target` defaults to latest (es2025), `types` defaults to `[]`; `target: es5`, `moduleResolution node`/`classic`, `amd`/`umd`/`systemjs`, `baseUrl`, `outFile` deprecated or removed; `module Foo {}` namespaces hard-deprecated; import `asserts` is an error (use `with`); Temporal types and `#/` subpath imports added. No new syntax and no enum deprecation announced — [Announcing TypeScript 6.0](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/)
- TypeScript 7.0 (2026-07-08): no new syntax announced; deprecated 6.0 options become hard errors — [Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)
- The TC39 enum proposal states TypeScript has agreed to adopt its differences (iterator instead of reverse mapping, etc.) if it advances — [proposal-enum README](https://raw.githubusercontent.com/tc39/proposal-enum/main/README.md)

### Inferences
- TypeScript's own direction (erasable-only, no expression syntax, `enum` discouraged in practice by `erasableSyntaxOnly` and Node) means the TS grammar will not grow `match`, `|>` or ADTs before TC39 does. A language that wants those cannot be a TS subset, which supports ADR-0001.
- Keywords a TS reader already associates with fixed meanings: `satisfies`, `using`/`await using`, `accessor`, `enum`, `namespace`, `declare`, `type`, `interface`, `as`, `is` (type predicates), `asserts`, `infer`, `keyof`, `readonly`, `out`/`in` (variance), `const` type parameters, `defer` (after `import`), `with` (import attributes). Reusing any of these with a different meaning costs first-sight readability.

### Gaps
- Memory, unverified this session (check the per-version release notes at https://www.typescriptlang.org/docs/handbook/release-notes/overview.html): `satisfies` and `accessor` arrived in 4.9; standard decorators and `const` type parameters in 5.0; `using`/`await using` in 5.2; import attributes (`with`) in 5.3.
- No explicit written TypeScript policy statement of the form "we adopt syntax at Stage 3" was fetched; the design goals are the closest primary source. Memory, unverified: the team's stated practice is to implement at Stage 3.
- Whether TypeScript will back decorators out or freeze them after the 2.7 demotion: nothing found.

## A3. How JS-family and adjacent languages write sum types, pattern matching, pipelines and effect sequencing

### Takeaway
Every language surveyed that added matching to JS-like syntax chose `=>` or `->` arms and constructor-call patterns; pipelines split into "first-argument insertion" (Gleam, ReScript `->`) and "function application" (Civet, F#-style), with nobody outside TC39 using a Hack topic token. Effect sequencing is either callback-flattening sugar (Gleam `use`, ReScript experimental `let?`) or generators (`Effect.gen`).

### Cited Findings

Flow (JS superset, has shipped `match`):
- Match expression, comma-separated `pattern => expr` arms: `const label = match (n) { 0 => 'zero', 1 | 2 => 'small', _ => 'other', };`. Match statements use block arms without commas and no fallthrough — [Flow match docs](https://flow.org/en/docs/match/)
- Patterns: literals, object patterns with `const` bindings (`{type: 'error', const msg} => ...`), array patterns, or-patterns with `|`, wildcard `_`, guards `{type: 'valid', const age} if (age < 0) => ...`; enum members as patterns (`Status.Active => ...`) — [Flow match docs](https://flow.org/en/docs/match/)
- Exhaustiveness is checked (`match-not-exhaustive`, `match-unused-pattern`), guarded arms do not count toward exhaustiveness, and a runtime exception is thrown if nothing matches. Flow enums use `enum Status {Active, Paused, Off}`; component syntax is `component AgePane(...)` — [Flow match docs](https://flow.org/en/docs/match/)

Gleam:
- Sum types: `pub type Shape { Circle(radius: Float) Rectangle(width: Float, height: Float) }`; construction `Circle(radius: 2.0)` — [Gleam language tour](https://tour.gleam.run/everything/)
- Matching: `case n { 0 -> "zero"  x if x > 100 -> "big"  _ -> "other" }`; exhaustiveness checked; guards cannot contain function calls — [Gleam language tour](https://tour.gleam.run/everything/)
- Pipe: `x |> f(a, b)` becomes `f(x, a, b)` (first-argument insertion); a capture `_` relocates it: `|> string.append("3", _)` — [Gleam language tour](https://tour.gleam.run/everything/)
- Effect/callback sequencing: `use username <- result.try(get_username())` turns the rest of the block into a callback passed as the last argument; the tour itself warns overuse hurts readability — [Gleam language tour](https://tour.gleam.run/everything/)
- Modules: `pub` for visibility, `pub opaque type` hides constructors, `import gleam/io`, `import gleam/string as text`, `import gleam/io.{println}`, `import gleam/string_tree.{type StringTree}`; JS FFI via `@external(javascript, "./my_package_ffi.mjs", "now") pub fn now() -> DateTime`, with annotations trusted unchecked — [Gleam language tour](https://tour.gleam.run/everything/)
- Gleam deliberately excludes type classes, exceptions, mutation, overloading and optional arguments: "Gleam will always be a small and cohesive language" — [Gleam FAQ](https://gleam.run/frequently-asked-questions/)

ReScript 12:
- Variants: `type base = Start | Stop | Pause` and variant spread `type extended = | ...base | Resume`; matching: `switch event { | ...base as core => Console.log2("base", core) | Resume => Console.log("resuming") }` — [ReScript 12 release post](https://rescript-lang.org/blog/release-12-0-0)
- Pipe is `->` (first-argument): `emailPattern->RegExp.test("someone@example.com")`; OCaml's `|>` and `@@` are deprecated in v12 — [ReScript 12 release post](https://rescript-lang.org/blog/release-12-0-0)
- v12 adds unified arithmetic operators across int/float/bigint (and `+` on strings), dict literals and patterns, regex literals, and an opt-in experimental `let?` that unwraps options/results — [ReScript 12 release post](https://rescript-lang.org/blog/release-12-0-0)

Civet (compiles to TypeScript):
- Pipe is F#-style function application: `data |> Object.keys |> console.log` becomes `console.log(Object.keys(data))`; `&` and `.` placeholders build one-argument functions. Docs say it is "Based on F# pipes and TC39 Proposal: Pipe Operator" — [Civet reference](https://civet.dev/reference)
- `a := 10` compiles to `const a = 10;`, `.=` to `let`; `if`/`else` usable as expressions; destructuring conditions `if {x, y} := getLocation()` act as patterns — [Civet reference](https://civet.dev/reference)

ts-pattern (library):
- `match<number | string>(input).with(P.string, () => 'it is a string!').with(P.number, () => 'it is a number!').exhaustive();` with helpers `P._`, `P.union`, `P.select`, `P.when`. `.exhaustive()` gives a compile-time error for unhandled cases and throws at runtime; the README notes exhaustive checking can lengthen compile times — [ts-pattern README](https://raw.githubusercontent.com/gvergnaud/ts-pattern/main/README.md)

Effect:
- `const program = Effect.gen(function* () { const amount = yield* fetchAmount; return \`Final amount: ${amount}\` })`; `yield*` plays the role of `await`. The old adapter form `function* ($) { yield* $(effect) }` is deprecated since TypeScript 5.5 made inference work. After `Effect.fail` an explicit `return yield*` is needed for TypeScript to narrow — [Effect docs: Using Generators](https://effect.website/docs/getting-started/using-generators/)

### Inferences
- `=>` for match arms (Flow, ReScript, Rust, Scala, C#) is the dominant JS-adjacent choice, while TC39 currently uses `when p: e;`. Flow shipping `match (x) { p => e, }` in a real JS dialect means two incompatible `match` shapes already exist in the ecosystem; Pynkie choosing Flow's shape would be the most "first-sight readable" and the TC39 shape the most "future-aligned", and they cannot both be satisfied.
- Flow's requirement of `const` before bindings and TC39's `let`/`const` both exist to disambiguate bindings from value patterns in a language where identifiers already denote values. A new language with capitalised constructors (Gleam, ReScript) avoids the keyword noise; this is a place where diverging from JS proposals is cheap and well-precedented.
- Generators-as-do-notation (`Effect.gen`) is the incumbent effect syntax a TS developer may already know; its pain points (`yield*` precedence, `return yield*` for narrowing, single-shot generators) are the ones a native sequencing sugar would remove. Gleam's `use x <- f(...)` is the closest shipping precedent for monadic bind sugar in a brace language.

### Gaps
- Rust, Swift, Kotlin examples were not fetched. Memory, unverified: Rust `enum Shape { Circle { r: f64 }, Rect(f64, f64) }` with `match s { Shape::Circle { r } => ..., _ => ... }` and `?` for error propagation (https://doc.rust-lang.org/book/ch06-00-enums.html); Swift `enum` with associated values and `switch` using `case .circle(let r):` (https://docs.swift.org/swift-book/documentation/the-swift-programming-language/enumerations/); Kotlin `sealed interface` plus `when (x) { is Circle -> ... }` with smart casts (https://kotlinlang.org/docs/sealed-classes.html).
- User praise/complaints: no survey or issue-tracker evidence was collected for any of these languages; only the documentation's own caveats (Gleam on `use`, ts-pattern on compile time, Effect on `return yield*`) are sourced. Hegel was not researched.
- ReScript `async`/`await` syntax and Civet's `switch` pattern matching, `do` blocks and enums were not in the fetched page portions (the Civet reference is longer than one fetch).
- Effect `pipe` example not fetched (see https://effect.website/docs/getting-started/building-pipelines/).

## A4. Where a TypeScript developer would be misled by familiar tokens

### Takeaway
The highest-risk tokens are `|>` (three incompatible semantics in the wild), `match` (two incompatible shapes plus TC39's value-versus-binding rule), `enum` (TC39 and TS are converging on a plain constant object, not a sum type), and `|` in type position (untagged union in TS, tagged variant separator in ML-family languages).

### Cited Findings
- `|>` means "evaluate RHS expression with topic `%`" in the TC39 proposal (`value |> one(%)`), "call RHS function with LHS" in Civet (`data |> Object.keys`), and "insert LHS as first argument of the RHS call" in Gleam (`x |> f(a, b)` is `f(x, a, b)`) — [pipeline README](https://raw.githubusercontent.com/tc39/proposal-pipeline-operator/main/README.md); [Civet reference](https://civet.dev/reference); [Gleam tour](https://tour.gleam.run/everything/)
- ReScript moved away from `|>` to `->` and deprecates `|>` in v12 — [ReScript 12 release post](https://rescript-lang.org/blog/release-12-0-0)
- In TC39 pattern matching a bare identifier in a pattern is a *value* to compare against, and binding needs `let`/`const`; Flow likewise requires `const` — the opposite of Rust/Gleam/ReScript where a lowercase identifier binds — [pattern-matching README](https://raw.githubusercontent.com/tc39/proposal-pattern-matching/main/README.md); [Flow match docs](https://flow.org/en/docs/match/)
- TC39 `match` arms use `when p: expr;`, Flow uses `p => expr,` — [pattern-matching README](https://raw.githubusercontent.com/tc39/proposal-pattern-matching/main/README.md); [Flow match docs](https://flow.org/en/docs/match/)
- `|` inside a pattern is an or-pattern in Flow, while TC39 uses the word `or` — [Flow match docs](https://flow.org/en/docs/match/); [pattern-matching README](https://raw.githubusercontent.com/tc39/proposal-pattern-matching/main/README.md)
- `enum` in the TC39 proposal is a frozen object of primitive constants with mandatory initialisers; ADT enums are only a future direction with possible `enum X of ADT` spelling — [proposal-enum README](https://raw.githubusercontent.com/tc39/proposal-enum/main/README.md)
- `void` in binding position is proposed as the discard marker; `_` remains an ordinary identifier in JS — [proposal-discard-binding README](https://raw.githubusercontent.com/tc39/proposal-discard-binding/main/README.md)
- `is` is proposed as a runtime matching operator (`x is [let head, ...]`), while in TypeScript `x is T` is a type-predicate annotation — [pattern-matching README](https://raw.githubusercontent.com/tc39/proposal-pattern-matching/main/README.md)
- `do { }` as an expression cannot be used in statement position because of `do-while` — [do-expressions README](https://raw.githubusercontent.com/tc39/proposal-do-expressions/master/README.md)
- `?` is the partial-application placeholder and `~(` the partial-call marker; `~>` is tentatively call-this — [partial-application README](https://raw.githubusercontent.com/tc39/proposal-partial-application/main/README.md); [call-this README](https://raw.githubusercontent.com/tc39/proposal-call-this/main/README.md)
- `use` in Gleam is callback-flattening sugar, visually close to JS `using` (resource disposal, now Stage 4) — [Gleam tour](https://tour.gleam.run/everything/); [tc39/proposals finished](https://raw.githubusercontent.com/tc39/proposals/main/finished-proposals.md)

### Inferences
- `type T = A | B` in TS is an untagged structural union where `A` and `B` are existing types; in ReScript `type t = A | B` *declares* constructors `A` and `B`. If Pynkie uses `type` + `|` for nominal sum types, a TS reader will assume the right-hand names refer to existing types and that structural subtyping applies. Using a distinct keyword or constructor-call syntax (`Circle(radius: Float)` Gleam-style) signals "new constructor" at first sight.
- `switch` carries fallthrough and statement semantics; ReScript reuses the word with entirely different rules. `match` avoids that baggage but collides with two pending shapes; either choice needs one sentence of explanation, but `match` with `=>` arms mis-teaches less.
- `=>` in match arms is read by TS developers as "arrow function", which is harmless when arms are expressions but confusing if an arm body is a block that is *not* a function body (no `return`). Flow hit this by having separate expression and statement forms.
- Strict + pure semantics create silent traps for tokens that look identical: `let` (rebindable in JS), `=` (assignment), `async`/`await` (eager promises versus effect values), `throw`. A familiar keyword with different evaluation rules misleads more than an unfamiliar keyword.
- If Pynkie adopts `|>`, first-argument or function-application semantics will conflict with JavaScript if Hack pipes ever ship; given the proposal has been at Stage 2 since 2021 with an unresolved token, that risk is low but non-zero, and ReScript's choice of a different glyph (`->`) is the precedent for sidestepping it.

### Gaps
- No user-research data on which of these confusions actually bite; the list is analytical.

## B1. ES module features: status and engine support

### Takeaway
Import attributes and JSON modules are standard (ES2025) and stable in Node; `require(esm)` is stable in Node (unflagged since 22.12/20.19, non-experimental in 25.4); source-phase imports and `import defer` are Stage 3 but not shipped in browsers; text/bytes imports are standardised or close but still flagged in Node. A new language should emit plain static ESM without top-level await and treat everything else as optional.

### Cited Findings
- Import Attributes and JSON Modules: finished, ES2025 — [tc39/proposals finished](https://raw.githubusercontent.com/tc39/proposals/main/finished-proposals.md)
- Node: import attributes and JSON modules "no longer experimental" in v18.20.5, v20.18.3, v22.12.0, v23.1.0; import assertions (`assert`) dropped in v22.0.0 — [Node.js ESM docs](https://nodejs.org/api/esm.html)
- Source Phase Imports: Stage 3 (last presented 2026-05); Node supports `import source mod from './library.wasm'` since v24.0.0 at stability 1.2 (release candidate); Wasm modules unflagged in v22.19.0/v24.5.0 — [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md); [Node.js ESM docs](https://nodejs.org/api/esm.html)
- ESM Phase Imports: Stage 2.7 (2026-10*); Deferred Re-exports (`export defer`): Stage 2.7 (2026-09*); "Include default export in `export *`": Stage 2.7 — [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md)
- Deferring Module Evaluation (`import defer * as ns`): Stage 3, last presented 2026-07, champion Nicolò Ribaudo — [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md)
- `import defer` engine status (search summary): no engine found to have shipped it; V8 parsing work reviewed October 2025; Firefox has a work-in-progress pref; WebKit committed static `import defer` semantics on 2026-05-13; MDN marks it experimental, not Baseline — [MDN import defer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import/defer); [caniuse](https://caniuse.com/mdn-javascript_statements_import_defer); [WebKit bug 313827](https://bugs.webkit.org/show_bug.cgi?id=313827)
- Import Text: README header says Stage 4, `import text from "path/to/file.txt" with { type: "text" };` (champion Eemeli Aro); Node has it behind `--experimental-import-text` at stability 1.0 — [proposal-import-text README](https://raw.githubusercontent.com/tc39/proposal-import-text/main/README.md); [Node.js ESM docs](https://nodejs.org/api/esm.html)
- Import Bytes: Stage 2.7, last presented 2025-09 (Steven Salat); not documented in Node's ESM page — [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md); [Node.js ESM docs](https://nodejs.org/api/esm.html)
- Sync Imports: Stage 2 (2026-01, Guy Bedford); API is `const ns = import.sync('./mod.js')`, throws if the module is not synchronously available or uses top-level await — [proposal-import-sync README](https://raw.githubusercontent.com/tc39/proposal-import-sync/main/README.md)
- `import.meta` in Node: `dirname`/`filename` stable since v22.16.0/v24.0.0; `main` added v22.18.0/v24.2.0 (stability 1.0); `resolve()` synchronous, stability 1.2; top-level await unflagged since v14.8.0 — [Node.js ESM docs](https://nodejs.org/api/esm.html)
- `require(esm)`: added v22.0.0/v20.17.0; unflagged in v23.0.0, v22.12.0, v20.19.0; "no longer experimental" in v25.4.0. Requires the ESM graph to be fully synchronous; top-level await anywhere in the graph throws `ERR_REQUIRE_ASYNC_MODULE` — [Node.js modules docs](https://nodejs.org/api/modules.html)
- Interop details: `require()` conditions become `["node", "require", "module-sync"]`; a namespace with a `default` export gets `__esModule: true`; `export { Point as 'module.exports' }` controls what `require()` returns — [Node.js modules docs](https://nodejs.org/api/modules.html)
- TypeScript models `require(esm)` under `--module nodenext` since 5.8 — [TypeScript 5.8 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html)

### Inferences
- With `require(esm)` stable on every maintained Node line, ESM-only output with no top-level await is consumable from CommonJS; a Pynkie compiler has no need to emit CJS or dual packages. The one rule to bake in: never generate top-level `await` in module initialisation (which fits "effects as values" well, since module evaluation can be pure).
- A pure language's modules have no evaluation side effects, so `import defer` semantics are unobservable; Pynkie could let bundlers treat every module as side-effect-free (`"sideEffects": false`) rather than adopting defer syntax.
- Import attributes (`with { type: "json" }`, and `"text"` soon) are the standard hook for non-code assets; a Pynkie import form for data should map to them rather than inventing loader syntax.

### Gaps
- Browser versions for import attributes/JSON modules and for source-phase imports were not checked (see MDN/caniuse).
- Whether Import Text's Stage 4 has engine implementations beyond Node's flag, Deno and Bun: not checked. The finished-proposals summary did not give its publication year.
- Module-sync-assert, ESM phase imports details (`import.source`, `import.defer`, instance phase) were not read.

## B2. Node type stripping, Deno and Bun running TypeScript, and what it means for emitting TypeScript

### Takeaway
Node runs erasable TypeScript natively and stably (stable since v24.12/v25.2), but refuses `.ts` under `node_modules`, ignores tsconfig, requires explicit `.ts` import extensions, and rejects `.tsx`, enums and decorators. So "emit TypeScript" works for applications and for JSR, but anything published to npm still needs `.js` + `.d.ts`.

### Cited Findings
- Type stripping history: added v22.6.0; enabled by default in v23.6.0/v22.18.0; no warning from v22.18.0/v24.3.0; "now stable" in v24.12.0/v25.2.0 (Stability 2); `--experimental-transform-types` removed in v26.0.0; disable with `--no-strip-types` — [Node.js TypeScript docs](https://nodejs.org/api/typescript.html)
- "Node.js will replace TypeScript syntax with whitespace, and no type checking is performed", so "source maps are unnecessary for correct line numbers" and none are generated — [Node.js TypeScript docs](https://nodejs.org/api/typescript.html)
- Unsupported: enums, namespaces with runtime code, parameter properties, import aliases, decorators (parser error), tsconfig `paths`; `.tsx` is unsupported; "Node.js ignores `tsconfig.json` files" — [Node.js TypeScript docs](https://nodejs.org/api/typescript.html)
- Extensions are mandatory (`import './file.ts'`), and type-only imports must use `import type` or inline `type` or they fail at runtime — [Node.js TypeScript docs](https://nodejs.org/api/typescript.html)
- "To discourage package authors from publishing packages written in TypeScript, Node.js refuses to handle TypeScript files inside folders under a `node_modules` path."; `--experimental-strip-private-modules` relaxes this only for `"private": true` packages, for local development — [Node.js TypeScript docs](https://nodejs.org/api/typescript.html)
- Node's recommended tsconfig for stripped code: `noEmit`, `target: esnext`, `module: nodenext`, `rewriteRelativeImportExtensions`, `erasableSyntaxOnly`, `verbatimModuleSyntax` — [Node.js TypeScript docs](https://nodejs.org/api/typescript.html)
- `module.stripTypeScriptTypes(code)` exists (stability 1.2) and throws on non-erasable syntax; its output "should not be considered stable across Node.js versions" — [Node.js module docs](https://nodejs.org/api/module.html)
- Node `load` hooks may return formats `'module-typescript'` and `'commonjs-typescript'` as well as `'module'`, `'commonjs'`, `'json'`, `'wasm'` — [Node.js module docs](https://nodejs.org/api/module.html)
- `module.registerHooks()` (synchronous, in-thread; added v23.5.0/v22.15.0; stability 1.2) is the recommended customisation API; `module.register()` is deprecated (v25.9.0, runtime deprecation DEP0205 in v26.0.0) — [Node.js module docs](https://nodejs.org/api/module.html)
- Deno strips types and runs without checking by default (`deno run`; `--check` opts in; `deno test`/`deno bench` check by default), supports enums and other non-erasable syntax without flags, and ships its checker in the binary; it has no `outDir` and uses `deno transpile`/`deno pack` to produce JS — [Deno TypeScript docs](https://docs.deno.com/runtime/fundamentals/typescript/)
- JSR: "TypeScript source files are published directly to JSR"; for runtimes without native TS, JSR transpiles and supplies `.d.ts` automatically — [JSR: Why JSR](https://jsr.io/docs/why)

### Inferences
- Emitting erasable TypeScript (ESM, explicit `.ts` extensions, `import type`, no enums/namespaces/decorators) gives a single artefact that runs directly on Node ≥ 22.18, Deno and Bun, carries types without a separate `.d.ts` generator, and stays line-accurate if the compiler preserves line structure. This is the Civet model.
- It does not remove the npm publishing step: for npm the compiler (or a downstream `tsc`/oxc pass) must still produce `.js` + `.d.ts`. If emitted TS always annotates exports, `isolatedDeclarations`-style emit makes that step trivial (see B3).
- Emitting TS couples Pynkie's output to TS's *type* grammar (not its expression grammar). That is a weaker coupling than being a TS subset, but it means Pynkie types must be expressible as TS types, or erased to `unknown`/opaque brands at the boundary.
- A Node loader for `.pynkie` files during development is cheap: a `registerHooks` `load` hook returning `format: 'module'` (or `'module-typescript'` to let Node strip).

### Gaps
- Bun's handling of TypeScript (runs `.ts`/`.tsx` directly, including in `node_modules`, transpiling rather than stripping) is from memory, unverified; the fetched plugin page did not cover it. Check https://bun.com/docs/runtime/typescript.
- Deno's docs page says Node still needs `--experimental-transform-types` "as of Node 24", while Node's docs say the flag was removed in v26 — the Deno page is stale on this point.
- Whether the `node_modules` restriction is planned to be lifted: nothing found beyond the private-package flag.

## B3. TypeScript 7 (Go port), Rust ports, `isolatedDeclarations`, and the cheapest sound way to emit `.d.ts`

### Takeaway
TypeScript 7.0 is released (2026-07-08) but ships with no programmatic API; the new API is promised for 7.1 and embedders (Volar/Vue/Svelte/Astro, typescript-eslint) remain on the 6.0 API. For a third-party compiler the cheapest sound route to `.d.ts` is to emit declarations directly from its own typed AST (or emit TS with fully annotated exports and run an `isolatedDeclarations` emitter such as Oxc's), not to call `tsc`.

### Cited Findings
- TypeScript 7.0 announced 2026-07-08 as "a 10x faster native port"; installed as `typescript` from npm; nightlies move from `@typescript/native-preview` to `typescript@next` — [Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)
- 7.0 "does not ship with an API"; 7.1 is expected to bring "a new (and different) API"; `@typescript/typescript6` provides `tsc6` and re-exports the 6.0 API in the interim; "Projects using Vue, MDX, Astro, Svelte, and others will need to continue using TypeScript 6.0 for now." — [Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)
- Build speedups 7.7x–11.9x at default `--checkers 4` (vscode 125.7s → 10.6s); language server is LSP-based and multi-threaded; releases planned every 3–4 months — [Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)
- 7.0 notes that checking parallelises more easily "on codebases that leverage `--isolatedDeclarations` and separate syntactic declaration file emit" — [Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)
- At the June 2026 RC, `--isolatedDeclarations` checking was called out as an exception to the otherwise near-complete port (search summary; not confirmed closed in 7.0 final) — [Announcing TypeScript 7.0 RC](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0-rc/)
- `isolatedDeclarations` semantics: errors when an export's type cannot be written without inference; trivially inferable exports (`export let x = 10`) are exempt; `transpileDeclaration` API introduced for per-file emit — [TypeScript 5.5 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-5.html)
- Oxc's transformer emits declarations without the TypeScript compiler for isolated-declarations code, standalone (`isolatedDeclaration` in `oxc-transform`) or alongside JS output; Oxc reports 20–40x faster than `tsc` for `.d.ts` emit (vendor benchmark, 2024) — [Oxc isolated declarations docs](https://oxc.rs/docs/guide/usage/transformer/isolated-declarations); [Oxc transformer alpha post](https://oxc.rs/blog/2024-09-29-transformer-alpha)
- Gleam generates one `.d.ts` per module directly from its own compiler when `typescript_declarations = true` is set under `[javascript]` in `gleam.toml` (since v0.22) — [Gleam v0.22 release post](https://gleam.run/news/gleam-v0.22-released/)
- Civet's unplugin does `.d.ts` generation as part of the bundler integration — [Civet integrations](https://civet.dev/integrations)
- JSR generates `.d.ts` for npm-compat consumers from published TS, which is why it enforces "no slow types" on exports — [JSR publishing docs](https://jsr.io/docs/publishing-packages)

### Inferences
- Since Pynkie has its own type checker, every export already has a known type; printing a `.d.ts` from that is a pretty-printer, with no dependency on any TypeScript version or API. This is what Gleam does and is the only route with zero coupling to TS's release schedule (matching the standing preference).
- If the compile target is TypeScript instead, emitting explicit annotations on all exports makes the output `isolatedDeclarations`-clean, so any of `tsc`, tsgo, Oxc or JSR can produce `.d.ts` per file without type-checking the output. That is the cheapest route that reuses existing tools.
- "Sound" here is limited by the mapping: Pynkie types with no TS equivalent (higher-kinded types, effect rows, nominal ADTs) need an encoding (branded/opaque types, discriminated unions with a tag field). The `.d.ts` can be faithful only for the subset intended for JS callers; this is a design decision, not a tooling one.
- The TS 7 API gap (none in 7.0, new shape in 7.1) is a concrete reason not to build Pynkie tooling on the TypeScript compiler API in 2026–2027.

### Gaps
- TypeScript 7.1 status as of December 2026 (released? API shape, IPC or in-process?) was not found.
- How 7.0 packages its native binaries (per-platform optional dependencies?) is not stated in the announcement.
- Rust ports of the type checker (e.g. stc, Ezno, or Oxc/Biome type-aware linting via tsgo) were not researched; no reliable source collected.
- How `rolldown-plugin-dts`/tsdown choose between Oxc and `tsc` for declarations: search returned nothing.

## B4. Packaging in late 2026

### Takeaway
ESM-only npm packages are now safe on all maintained Node versions; npm trusted publishing (OIDC) gives provenance by default; JSR accepts only JavaScript/TypeScript ESM. New compilers ship as per-platform native binaries selected via npm optional dependencies (ReScript 12 moved to this), with Wasm builds as a secondary channel.

### Cited Findings
- `require(esm)` is stable and unflagged across Node 20.19+, 22.12+, 23+ and non-experimental in 25.4 — [Node.js modules docs](https://nodejs.org/api/modules.html)
- TypeScript 6/7 defaults push ESM: `module` defaults to `esnext`; `moduleResolution node10` and `baseUrl` are gone in 7.0; `#/` subpath imports supported under `nodenext`/`bundler` — [Announcing TypeScript 6.0](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/); [Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)
- Node recommends subpath imports (`#...`) as the alternative to tsconfig `paths` — [Node.js TypeScript docs](https://nodejs.org/api/typescript.html)
- JSR: "a runtime-agnostic registry for JavaScript and TypeScript code", "designed for ESM only", "a superset of npm"; "You cannot publish CommonJS modules."; exported APIs must avoid "slow types" unless bypassed; tokenless OIDC publishing and provenance only from GitHub Actions — [JSR: Why JSR](https://jsr.io/docs/why); [JSR publishing docs](https://jsr.io/docs/publishing-packages)
- npm trusted publishing: GitHub Actions, GitLab CI/CD and CircleCI (cloud runners); provenance attestations are generated automatically for GitHub Actions and GitLab when publishing public packages from public repos via OIDC ("you don't need to add the `--provenance` flag"); requires npm CLI ≥ 11.5.1 and Node ≥ 22.14.0 — [npm trusted publishers docs](https://docs.npmjs.com/trusted-publishers)
- ReScript 12 distributes the compiler as platform-specific npm packages (e.g. `@rescript/linux-x64`) so only the matching binary is installed; runtime moved to `@rescript/runtime`; stdlib built into the compiler — [ReScript 12 release post](https://rescript-lang.org/blog/release-12-0-0)
- Elm's official `elm` npm package is an installer that downloads the binary into `node_modules`; direct download from GitHub is the documented alternative; community forks exist to cover more platforms — [elm on npm](https://npmjs.com/package/elm)
- Gleam: compiler written in Rust; three targets (Erlang abstract forms, Erlang source, JavaScript source); packages linked from hex.pm and packages.gleam.run; a third-party npm package `gleam-compiler` wraps the Wasm build — [Gleam FAQ](https://gleam.run/frequently-asked-questions/); [gleam-compiler on npm](https://npmjs.com/package/gleam-compiler)
- Gleam FFI modules are referenced as `.mjs` files (`@external(javascript, "./my_package_ffi.mjs", "now")`) — [Gleam tour](https://tour.gleam.run/everything/)
- Civet is consumed through npm-installed integrations (unplugin, Node loader, Babel/Bun/Jest plugins) and compiles to TypeScript — [Civet integrations](https://civet.dev/integrations); [Civet reference](https://civet.dev/reference)

### Inferences
- JSR cannot host Pynkie *source* as a first-class language; a Pynkie package could publish its emitted TypeScript to JSR (and get docs, `.d.ts` and npm compatibility for free), but JSR would not understand `.pynkie` files. npm has no such restriction on file types but Node will not execute anything except JS from `node_modules`.
- The realistic distribution matrix: (1) compiler as a native binary behind an npm wrapper with per-platform `optionalDependencies` (esbuild/Biome/ReScript pattern), plus a Wasm build for playgrounds and unsupported platforms; (2) Pynkie libraries as npm packages containing compiled ESM `.js` + `.d.ts` (required), optionally also the Pynkie source/interface files for Pynkie-to-Pynkie consumers. The second point raises a design question the languages answer differently: Gleam and Elm compile dependencies from source via their own registries (Hex, package.elm-lang.org), whereas ReScript uses npm and compiles dependencies' sources in `node_modules`.
- If Pynkie-to-Pynkie dependencies travel through npm, the package needs a convention for locating interface/source files (a custom `exports` condition such as `"pynkie"`, or a field in `package.json`); `exports` conditions are open-ended, so this needs no registry cooperation.

### Gaps
- PureScript distribution (purs binary via npm installer, Spago, the PureScript Registry): search returned nothing; unverified.
- Whether Gleam's official release channels include an npm package (I believe not; binaries via GitHub releases/Homebrew/asdf) — memory, unverified. The FAQ did not confirm single-binary bundling of build tool, formatter, LSP and package manager; memory says yes (see https://gleam.run/language-server/).
- esbuild/oxc/Biome's optional-dependency packaging was not fetched; only ReScript's adoption of the same pattern is sourced.
- No data collected on the share of new npm packages that are ESM-only, or on `exports` condition conventions (`types` first, `default` last) — see https://nodejs.org/api/packages.html.

## B5. Build-tool integration surface

### Takeaway
Vite 8 is Rolldown-based and a Rollup-shaped plugin (`resolveId`/`load`/`transform` returning `{ code, map }`) still covers Vite, Rolldown and Rollup; a plugin that outputs TypeScript must account for Rolldown running its own TS/JSX transform *after* plugin `transform` hooks. Civet's approach (one unplugin package plus a Node loader) is the proven minimum for a new language.

### Cited Findings
- Current docs cover Vite v8.4.6: "Vite plugins extends Rolldown's plugin interface with a few extra Vite-specific options."; `this.meta.rolldownVersion` exists only on "Rolldown powered Vite (i.e. Vite 8+)" — [Vite plugin API](https://vite.dev/guide/api-plugin)
- Hook filters: `transform: { filter: { id: fileRegex }, handler(src, id) {...} }`, "also supported by Rollup 4.38.0+ and Vite 6.3.0+"; plugins should also check inside the handler for backward compatibility — [Vite plugin API](https://vite.dev/guide/api-plugin)
- "the `moduleParsed` hook is **not** called during dev, because Vite avoids full AST parses"; "All rolldown hooks are per-environment hooks."; virtual modules use a `\0` prefix — [Vite plugin API](https://vite.dev/guide/api-plugin)
- Transform returns `{ code, map }`; the docs example is `return { code: compileFileToJS(src), map: null }` — [Vite plugin API](https://vite.dev/guide/api-plugin)
- Rolldown's plugin interface is "almost fully compatible with Rollup's"; unsupported hooks include `shouldTransformCachedModule`, `resolveImportMeta`, `renderDynamicImport`; import attributes reach hooks only with `experimental.importAttributes` — [Rolldown plugin API](https://rolldown.rs/apis/plugin-api)
- Rolldown runs its internal TypeScript/JSX transform after `transform` hooks; plugins that need JS in `transform` must pre-transform with `rolldown/utils` (extra overhead) or use `this.parse` with `lang` — [Rolldown plugin API](https://rolldown.rs/apis/plugin-api)
- Rolldown validates source maps strictly; maps Rollup accepts can fail with "Reference to non-existing source at position 1" — [Rolldown plugin API](https://rolldown.rs/apis/plugin-api)
- Bun: one plugin API for runtime and bundler (`onResolve`, `onLoad` returning `contents` + `loader`); loaders include js, jsx, ts, tsx, json, toml, yaml, text, css; native (NAPI) plugins can only use `onBeforeParse` and must be thread-safe — [Bun plugins docs](https://bun.com/docs/runtime/plugins)
- Civet's unplugin "integrates Civet into Vite, esbuild, Astro, Farm, Rolldown, Rollup, and Webpack, including `.d.ts` generation"; separate Node ESM/CJS register script, Babel, Bun, Jest and Gulp plugins — [Civet integrations](https://civet.dev/integrations)
- Node's own hook for running a custom language is `module.registerHooks({ resolve, load })` — [Node.js module docs](https://nodejs.org/api/module.html)

### Inferences
- What a new language must supply, minimum: (a) a compiler callable per file that returns code plus a v3 source map; (b) one `transform`-hook plugin (unplugin covers the bundler matrix); (c) a Node `registerHooks` loader and a Bun `onLoad` plugin for running without a bundler; (d) HMR falls out of Vite's module graph if each source file maps to one ES module with no cross-module compile-time state. If compilation needs whole-program information (type-directed emit, cross-module inlining), per-file transform plugins and HMR get much harder — relevant to whether Pynkie's emit depends on types.
- If the plugin returns TypeScript, Vite/Rolldown will strip it after the plugin (the id must look like TS, or the plugin must set the module type); returning plain JS avoids depending on that ordering. Either way, emit maps with valid `sources` indices because Rolldown rejects sloppy maps.
- A pure language can mark every output module side-effect-free, giving bundlers maximal tree-shaking; this is a packaging advantage worth designing the module-to-file mapping around (one source module to one ES module).

### Gaps
- unplugin's current hook coverage and Rspack/esbuild plugin specifics were not fetched (https://unplugin.unjs.io/).
- Rolldown's `moduleType` return field, `transformWithOxc`, and Rolldown 1.0 release status were not confirmed from the fetched pages. Note: the fetched Vite page (v8.4.6) documents `handleHotUpdate` and does not mention the `hotUpdate` hook or any deprecation, which conflicts with guidance elsewhere that `handleHotUpdate` is deprecated in favour of `hotUpdate`; check https://vite.dev/guide/api-environment-plugins.
- No measurement of JS-plugin overhead in Rolldown (the reason native/Rust plugins exist).

## B6. Editor and tooling expectations

### Takeaway
A language server is table stakes (TypeScript itself moved to LSP in 7.0); Gleam builds everything itself in one compiler, while Civet rides TypeScript's tooling by compiling to TS and linting the output. Embedding into the TypeScript language service (Volar-style) is not viable on TS 7 until the 7.1 API lands.

### Cited Findings
- TypeScript 7.0's language server is LSP-based and multi-threaded, with auto-imports, inlay hints, code lenses; time-to-first-error in VS Code fell from ~17.5 s to under 1.3 s — [Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)
- Tools that embed TypeScript (Vue, MDX, Astro, Svelte, Angular editor support, typescript-eslint) must stay on the 6.0 API until 7.1 — [Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)
- Civet: VS Code extension (also on Open VSX), `civet-lsp` for Zed/Neovim/Helix/Sublime, a Monaco package; its ESLint plugin "lints transpiled JS/TS output" — [Civet integrations](https://civet.dev/integrations)
- A third-party TypeScript LSP plugin (`ts-gleam`) exists to import Gleam files from TS using Gleam's generated declarations — [ts-gleam on npm](https://npmjs.com/package/ts-gleam)
- ReScript 12 ships a rewritten build system with finer dependency tracking as part of the toolchain — [ReScript 12 release post](https://rescript-lang.org/blog/release-12-0-0)
- Gleam keeps the language small ("minimal feature set") — relevant because one team maintains compiler and tooling — [Gleam FAQ](https://gleam.run/frequently-asked-questions/)

### Inferences
- Two viable strategies: (1) Gleam-style, where the compiler binary is also formatter, LSP and build tool, giving full control and no TS coupling at the cost of building everything; (2) Civet-style, compiling to TS and delegating type errors, hovers and linting to TS tooling via source maps, which is cheap but ties diagnostics quality to TS and breaks down when the source language's types differ from TS's. Because Pynkie has its own type system (ADR-0001), strategy 1 is the consistent choice, with `.d.ts` as the only bridge to TS tooling.
- Oxc and Biome parse only JS/TS(/JSON/CSS); neither offers a plugin surface for foreign grammars, so formatter and linter for Pynkie must be self-built (inference from their scope; not sourced this session).

### Gaps
- Memory, unverified: Gleam ships `gleam format` and `gleam lsp` in the compiler binary and maintains a tree-sitter grammar (https://github.com/gleam-lang/tree-sitter-gleam); ReScript ships a formatter and an editor-analysis binary; GitHub syntax highlighting (Linguist) expects a TextMate or tree-sitter grammar. None fetched.
- No sources collected on Biome/Oxc plugin systems (Biome GritQL plugins, oxlint JS plugins) or on what users of small languages report as the most-missed tooling.
- Zed/Helix/Neovim's reliance on tree-sitter for highlighting is from memory.

## B7. Source maps and debugging

### Takeaway
ECMA-426 is a published Ecma standard (1st edition, December 2024) with a living draft; the Scopes proposal is at Stage 3 of TG4's process and Chrome DevTools now uses it for original variable names, logical stepping and inlined frames. A new language should emit standard v3 mappings now and plan to add the `scopes` field.

### Cited Findings
- ECMA-426 "Source map format specification", 1st edition, December 2024; living draft at tc39.es/ecma426 (snapshot dated 2026-05-27); TC39-TG4 was formed in July 2023 — [Ecma: ECMA-426](https://ecma-international.org/publications-and-standards/standards/ecma-426); [ECMA-426 draft](https://tc39.es/ecma426/)
- Scopes proposal: authors Holger Benl and Simon Zünd; stated to be "at stage 3 of the process"; encodes original scopes (tree with positions, name, kind, stack-frame flag, variables), generated ranges (linked to original scopes, can be hidden or marked as stack frames), variable bindings (expressions to recover original variable values; can vary across sub-ranges or be unavailable), and inlined call sites; adds a single top-level `"scopes"` string field (VLQ-encoded) — [ecma426 scopes proposal](https://raw.githubusercontent.com/tc39/ecma426/main/proposals/scopes.md)
- Chrome DevTools ("New in DevTools – December 2026", covering Chrome 157–158): brings "original variable and function names from your authored files into the Scope view, stack traces, and expression evaluation"; Step/Step over/Step out "use source map scopes to step logically over and out of inlined and outlined functions"; outlined helper frames are merged into their logical callers — [Chrome DevTools blog, December 2026](https://developer.chrome.com/blog/new-in-devtools-december-2026)
- `@chrome-devtools/source-map-scopes-codec` (published on JSR) encodes/decodes the scopes format and tracks the proposal — [source-map-scopes-codec on JSR](https://jsr.io/@chrome-devtools/source-map-scopes-codec/0.9.0/README.md)
- A Debug ID proposal (Luca Forstner) is at Stage 2 in the ecma426 repository (search summary) — [tc39/ecma426](https://github.com/tc39/ecma426)
- Node generates no source maps for stripped TypeScript because positions are preserved; `node:module` exposes `findSourceMap` and `SourceMap` classes — [Node.js TypeScript docs](https://nodejs.org/api/typescript.html); [Node.js module docs](https://nodejs.org/api/module.html)
- Rolldown rejects source maps with out-of-range `sources` references — [Rolldown plugin API](https://rolldown.rs/apis/plugin-api)

### Inferences
- Scopes is the piece that matters for a non-JS language: it lets DevTools show Pynkie variable names and hide compiler-generated frames (curried wrappers, effect-runtime trampolines, pattern-match helpers). Since the compiler knows its own scopes exactly, emitting `scopes` is far easier for a source-language compiler than for a minifier, and a ready-made codec exists.
- For a language where effects are values run by an interpreter/runtime, the "hide this generated range from stack traces" and "inlined call site" features are what would make stack traces readable; this argues for designing the emitted runtime calls so they can be annotated as hidden ranges.
- Bindings expressions let the debugger evaluate an original variable from generated code, but DevTools' expression evaluation still evaluates JavaScript, not Pynkie; debugging will remain "Pynkie names over JS semantics".

### Gaps
- Which bundlers/compilers emit `scopes` today and whether Rolldown/Vite preserve or compose the field through the pipeline: not found. Firefox and Safari DevTools support: not checked.
- Whether a 2nd edition of ECMA-426 (2025 or 2026) has been published: the search found only the December 2024 edition; check the Ecma page.
- Range mappings proposal status: not found.
- Node's `--enable-source-maps` behaviour and performance cost were in the truncated part of the module docs.
