# TypeScript interoperability: levels and their costs

Research for [issue #14](https://github.com/dfadler/pynkie/issues/14). It builds on the [prior-art survey](https://github.com/dfadler/pynkie/blob/research/prior-art/docs/research/prior-art-ts-adjacent-languages.md) and does not repeat it. Sources are primary only: official docs, the tools' own repos and READMEs, and maintainer posts. Checked 2026-12-28. No tool was downloaded, installed or run. Where a claim could not be verified from a primary source, the text says so; see also [Not verified](#not-verified).

## Summary

1. Emitting `.d.ts` is the cheap, established level (Gleam, ReScript, Kotlin/JS). It puts no foreign code inside Pynkie, so it costs the purity guarantee nothing.
2. Generators from `.d.ts` exist for F#, Kotlin, Scala.js, OCaml/ReScript, Dart and Rust, but none for PureScript or Gleam. Every one of them approximates: `any` becomes an unchecked type, generic conditional and mapped types are dropped, and several maintainers say the output needs hand editing.
3. No `.d.ts` carries purity or effect information, and TypeScript's own types are unsound by design. Reading declarations can save typing, but it cannot tell the compiler what is pure; that must come from a human annotation or a blanket rule.
4. A Rust compiler can parse `.d.ts` in-process (oxc, swc), but resolving types needs a checker. In December 2026 the choices are the TypeScript 7.1 API (a JavaScript client in front of a Go process), an experimental WebAssembly build, or `tsrs`, a Rust port announced ten days before this was written.
5. Every language surveyed trusts the declared type of a foreign function. Haskell and PureScript let the binding author claim purity unchecked; Elm removes the claim by allowing only messages. That choice, not the `.d.ts` question, decides how strong Pynkie's guarantee is.

## Levels at a glance

| Level | What it gives | What it costs | Who does it | Effect on purity guarantee |
|---|---|---|---|---|
| 0. Messages only | JS reachable through typed messages; no foreign calls | No direct use of npm libraries; every use needs a JS-side adapter | Elm | Intact: no foreign function is ever typed as pure |
| 1. Emit `.d.ts` | TypeScript code can call Pynkie with types | A mapping from Pynkie types to TS types; a decision on how effects and curried functions appear to TS callers | Gleam, ReScript, Kotlin/JS | None for Pynkie code; TS callers are outside the guarantee |
| 2. Hand-written foreign declarations | Any JS/TS function callable from Pynkie | Bindings written and maintained by hand; types trusted, not checked | PureScript, Gleam, ReScript, Fable, Kotlin/JS, Haskell | As strong as the binding author's honesty, unless the language forces an effect type on every foreign import |
| 3. Generate declarations from `.d.ts` | Bindings for a library in one command | A generator to build and keep up with TypeScript; lossy output; often hand editing | ts2fable and Glutinum (F#), Dukat and Karakum (Kotlin), ScalablyTyped (Scala.js), ts2ocaml (OCaml, ReScript), js_interop_gen (Dart), ts-gen and ts-bindgen (Rust) | Same as level 2, but the declarations are now machine-written from a source with no effect information |
| 4. Read `.d.ts` in the compiler | `import` of an npm package just works | A TypeScript checker inside or beside the compiler; a permanent dependency on TypeScript's evolution; all of level 3's lossiness, now invisible | None of the languages surveyed here or in the prior-art survey | Same as level 3, with no generated file for a human to review |

## Level 0: messages only (baseline)

Covered in the prior-art survey: Elm has no FFI; the only routes to JS are flags, ports and custom elements ([Elm guide: limits](https://guide.elm-lang.org/interop/limits.html)). Ports are declared in a `port module` and are typed as `Cmd` (outgoing) or `Sub` (incoming); the guide says the compiler "does not know what goes on in JavaScript" and advises against making a port per JS function ([Elm guide: ports](https://guide.elm-lang.org/interop/ports.html)). It is listed here because it is the one design where the purity guarantee has no trusted hole.

## Level 1: emitting `.d.ts` or TypeScript source

**Who does it.**
- Gleam: opt-in `typescript_declarations = true` ([gleam.toml reference](https://gleam.run/documentation/gleam-toml-reference)).
- ReScript: `@genType` writes `.gen.tsx` files ([TypeScript integration](https://rescript-lang.org/docs/manual/typescript-integration)).
- Kotlin/JS: `generateTypeScriptDefinitions()` emits `.d.ts` for declarations marked `@JsExport`. Since 1.8.20 it is opt-in, and the docs call it Experimental: "It may be dropped or changed at any time" ([What's new in Kotlin 1.8.20](https://kotlinlang.org/docs/whatsnew1820.html)).
- PureScript: no first-party support. Community tools exist ([purescript-tsd-gen](https://hackage.haskell.org/package/purescript-tsd-gen), [purescript-ts-bridge](https://pursuit.purescript.org/packages/purescript-ts-bridge/4.0.0)); their quality was not assessed.

**What it takes.** The compiler already knows its own types, so emit needs no TypeScript checker. TypeScript itself moved in this direction: `isolatedDeclarations` (5.5) exists so that tools can "generate declaration files without needing to look at the implementation of the module - and without reimplementing a full type-checker" ([TypeScript 5.5 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-5.html)).

**Costs reported.**
- The mapping has to pick TS shapes for types TS lacks. ReScript maps `option<'a>` to `a | undefined` and restricts genType to in-source builds with limited namespace support ([TypeScript integration](https://rescript-lang.org/docs/manual/typescript-integration)).
- Calling convention shows through. PureScript's curried, dictionary-passing output makes JS callers apply arguments one at a time ([PureScript FFI guide](https://github.com/purescript/documentation/blob/master/guides/FFI.md)); ReScript removed currying partly because of the wrappers it emitted ([Uncurried mode](https://rescript-lang.org/blog/uncurried-mode)).
- Open for Pynkie, with no prior art found: how an effectful Pynkie value (a monadic action, or a port) should be typed for a TS caller.

**Purity.** TS code that calls Pynkie is outside the compiler. Nothing foreign enters Pynkie, so the guarantee is untouched, provided callbacks passed in from TS are treated as foreign (level 2 rules).

## Level 2: hand-written foreign declarations

The prior-art survey covers PureScript (`foreign import`), Gleam (`@external`) and ReScript (`external`). Additions:

- **Fable (F#).** Imports use `[<Import>]` attributes with a `jsNative` placeholder body. `[<Emit>]` pastes raw JS: "The emit snippet is not validated by the F# compiler". The dynamic `?` operator "is not type-safe", and casts "bypass the F# type checker" with no runtime check ([Fable: JS features](https://fable.io/docs/javascript/features.html)).
- **Kotlin/JS.** The `external` modifier makes the compiler assume the implementation "is provided externally". Casts to external interfaces "always succeed" (with a compile-time warning), and `unsafeCast` does "no type checking ... at all during runtime" ([Kotlin: use JavaScript code from Kotlin](https://kotlinlang.org/docs/js-interop.html)). The `dynamic` type "basically turns off Kotlin's type checker" and disables null checks ([Kotlin: dynamic type](https://kotlinlang.org/docs/dynamic-type.html)).
- **Gleam.** The externals guide does not mention purity or effects; the compiler "cannot verify that the function implemented in the other language returns the specified types, or even that it exists" ([Gleam externals](https://gleam.run/documentation/externals/)).

How the pure languages mark effects at this level is in [How purity survives](#how-purity-survives-each-level).

**Cost.** Every binding is written by hand and trusted. PureScript's guide says the FFI will "void the warranty" of the typechecker and that returned data "cannot generally be trusted to be defined and non-null" ([PureScript FFI guide](https://github.com/purescript/documentation/blob/master/guides/FFI.md)).

## Level 3: generating declarations from `.d.ts`

### Tools found

| Tool | Target | Reads `.d.ts` with | Status (repo checked 2026-12-28) |
|---|---|---|---|
| [ts2fable](https://github.com/fable-compiler/ts2fable) | F# (Fable) | `typescript` npm package (listed in its [package.json](https://github.com/fable-compiler/ts2fable/blob/master/package.json)) | Active; last push Dec 2026 |
| [Glutinum](https://github.com/glutinum-org/cli) | F# (Fable) | `typescript` npm package (in its [package.json](https://github.com/glutinum-org/cli/blob/main/package.json)) | Active; last push Dec 2026 |
| [Dukat](https://github.com/Kotlin/dukat) | Kotlin/JS | Not stated in README | "Kotlin Experimental"; last push Aug 2025; removed from the Gradle plugin in 1.8.20 |
| [Karakum](https://github.com/karakum-team/karakum) | Kotlin/JS | Not stated in README | Active; last push Dec 2026 |
| [ScalablyTyped](https://scalablytyped.org/docs/readme.html) | Scala.js | Its own parser written in Scala ([`ts/.../parser`](https://github.com/ScalablyTyped/Converter/tree/master/ts/src/main/scala/org/scalablytyped/converter/internal/ts/parser)) | Last push Sep 2026; GPL-3.0 |
| [ts2ocaml](https://github.com/ocsigen/ts2ocaml) | OCaml (js_of_ocaml), ReScript v11+ | "the TypeScript compiler API" (README) | Last push Oct 2026; ReScript support in 2.0.0-beta |
| [js_interop_gen](https://github.com/dart-lang/web/tree/main/js_interop_gen) | Dart | Runs on Node 22+; refers to "the TypeScript Program/Compiler" | In the dart-lang/web repo |
| [ts-gen](https://github.com/wasm-bindgen/wasm-bindgen/tree/main/crates/ts-gen) | Rust (wasm-bindgen) | `oxc_parser`, then its own resolution passes ([README](https://docs.rs/crate/ts-gen/0.1.0/source/README.md)) | 0.1.0, March 2026 |
| [ts-bindgen](https://github.com/ratchetdesigns/ts-bindgen) | Rust (wasm-bindgen) | Not stated in README | "currently alpha software"; last push Oct 2023 |

**PureScript:** no generator. [purescript-read-dts](https://github.com/purescript-codegen/purescript-read-dts) binds the TypeScript compiler API, but its author says it "lacks documentation" and "The missing part is the codegen itself" ([paluh, PureScript Discourse](https://discourse.purescript.org/t/using-typescript-compiler-api-to-help-generating-bindings/3826)); its last push was May 2023.
**ReScript:** no first-party generator; ts2ocaml is from the Ocsigen project. The prior-art survey notes that genType's import side is deprecated.
**Gleam:** no generator was found by search; this is an absence of evidence, not a statement from the Gleam team.

So the two languages closest to Pynkie's goals (PureScript, Elm) have no working generator, and the tools that exist all target languages without effect tracking.

### How much of TypeScript they translate

| Construct | What the tools do | Source |
|---|---|---|
| `any`, `unknown` | Glutinum: `any`, `unknown`, `symbol`, `never`: "All four are `obj`". ScalablyTyped: references to an ignored library become `js.Any`. ts2ocaml: helper types named `any`, `never`, `unknown` in a support file. | [Glutinum limitations](https://glutinum.net/guide/limitations/), [ScalablyTyped options](https://scalablytyped.org/docs/conversion-options), [ts2ocaml ReScript docs](https://github.com/ocsigen/ts2ocaml/blob/main/docs/rescript.md) |
| `null`, `undefined`, optional | ScalablyTyped: optional properties become `js.UndefOr[T]`, nullable returns `T \| Null`, optional parameters become duplicated overloads. Fable bindings use `[<AllowNullLiteral>]` and `option` for optional members. Dart: an intersection with `null` or `undefined` is treated as `never`. | [ScalablyTyped encoding](https://scalablytyped.org/docs/encoding), [Fable JS features](https://fable.io/docs/javascript/features.html), [js_interop_gen README](https://github.com/dart-lang/web/blob/main/js_interop_gen/README.md) |
| Unions | ts2fable: erased unions `U2`, `U3`, ... which Fable says "are not checked by the compiler". Glutinum: literal unions become string enums, mixed unions erased unions. ScalablyTyped: small unions by method duplication, large ones rewritten as a base trait; string literal types are faked ("We cheat a bit"). ts2ocaml: `Union.t` wrappers, polymorphic variants for discriminated unions. | [ts2fable README](https://github.com/fable-compiler/ts2fable), [Fable JS features](https://fable.io/docs/javascript/features.html), [Glutinum](https://glutinum.net/), [ScalablyTyped encoding](https://scalablytyped.org/docs/encoding), [ts2ocaml js_of_ocaml docs](https://github.com/ocsigen/ts2ocaml/blob/main/docs/js_of_ocaml.md) |
| Overloads | Glutinum: a union-typed parameter "gives one overload per case", capped by `--max-overloads` (default 16). ScalablyTyped: overloads duplicated then merged where JVM erasure collides, literal-type overloads renamed (`getContext_2d`). Kotlin: an overloaded external base-class function cannot be overridden. | [Glutinum README](https://github.com/glutinum-org/cli), [ScalablyTyped encoding](https://scalablytyped.org/docs/encoding), [Kotlin JS interop](https://kotlinlang.org/docs/js-interop.html) |
| Classes, interfaces | ScalablyTyped: interfaces become `@js.native` traits; creating one "is done by casting". ts2fable: callable interfaces get `Invoke`, constructable ones `Create`. ts2ocaml: classes alias an opaque JS type; subtyping is an option (`tag` "doesn't support diamond inheritance"). Dart: extension types over `JSObject`. ts-bindgen: newtype structs plus traits for hierarchies. | [ScalablyTyped encoding](https://scalablytyped.org/docs/encoding), [ts2fable README](https://github.com/fable-compiler/ts2fable), [ts2ocaml ReScript docs](https://github.com/ocsigen/ts2ocaml/blob/main/docs/rescript.md), [js_interop_gen README](https://github.com/dart-lang/web/blob/main/js_interop_gen/README.md), [ts-bindgen README](https://github.com/ratchetdesigns/ts-bindgen) |
| Mutation | Carried over, not restricted. ScalablyTyped: `readonly` members become `val`, others `var`. ts2fable emits properties `with get, set`. Dart: readonly properties become getters. | [ScalablyTyped encoding](https://scalablytyped.org/docs/encoding), [ts2fable README](https://github.com/fable-compiler/ts2fable), [js_interop_gen README](https://github.com/dart-lang/web/blob/main/js_interop_gen/README.md) |
| Conditional, mapped, `keyof`, indexed access | Glutinum: resolved only when the argument type is known, otherwise `obj` ("A conditional whose result depends on a type parameter of the caller is `obj`"). ScalablyTyped: static mappings like `Pick` are evaluated; generic ones like `Partial<T>` are kept as a comment, which the docs call "a subtle red flag". ts2ocaml: these are "simply impossible to simulate in OCaml" and left untyped. | [Glutinum limitations](https://glutinum.net/guide/limitations/), [ScalablyTyped encoding](https://scalablytyped.org/docs/encoding), [ts2ocaml README](https://github.com/ocsigen/ts2ocaml) |
| Generics | Glutinum drops constraints (`<T extends Node>` becomes `<'T>`). ScalablyTyped comments bounds out: "treat bounds as documentation". ts-gen: "type parameters are erased to their base types". | [Glutinum limitations](https://glutinum.net/guide/limitations/), [ScalablyTyped encoding](https://scalablytyped.org/docs/encoding), [ts-gen README](https://docs.rs/crate/ts-gen/0.1.0/source/README.md) |
| `this`, numbers | Glutinum drops `this` parameters. ScalablyTyped says it is "generally impossible" to know whether `this` matters for a function-valued property. `number` becomes `Double` (ScalablyTyped) or `float` (ts2ocaml default). | Same pages as above |

No tool's documentation mentions purity, effects or side effects. That is expected: their target languages do not track effects, and `.d.ts` has nowhere to state them.

### What the maintainers say about the limits

- **ts2fable:** "the parser is not perfect and some tweaking by hand may be needed" ([README](https://github.com/fable-compiler/ts2fable)).
- **Glutinum:** has a limitations page; wrongly generated constructs are bugs, `obj` is the stated fallback, and for awkward APIs it recommends a hand-written helper ([limitations](https://glutinum.net/guide/limitations/)).
- **Dukat:** the Kotlin team removed its Gradle integration in 1.8.20 ([release notes](https://kotlinlang.org/docs/whatsnew1820.html)). The removal issue, filed by a JetBrains engineer, says Dukat "is hardly to use just out-of-box, it can generate code, which will fail compilation" ([KT-54445](https://youtrack.jetbrains.com/issue/KT-54445/KJS-Remove-dukat-integration)).
- **ScalablyTyped:** the converter may not terminate, run out of memory or throw, because TypeScript is "a complex and evolving language" with "corner cases that it doesn't _yet_ handle" ([import problems](https://scalablytyped.org/docs/import-problems)). The encoding page admits that "a bunch of things are decidedly suboptimal" and that interface augmentation is not emitted. One option makes `@material-ui/core` take "~600 seconds to compile" instead of about 35 ([conversion options](https://scalablytyped.org/docs/conversion-options)).
- **ts2ocaml:** does not try to "perfectly replicate TypeScript's type system"; turning the output into an idiomatic API is "the human's job" ([README](https://github.com/ocsigen/ts2ocaml)). Some options can emit code that does not compile ([js_of_ocaml docs](https://github.com/ocsigen/ts2ocaml/blob/main/docs/js_of_ocaml.md)).
- **ts-bindgen:** "known issues that will prevent generation of reasonable bindings for some typescript idioms" ([README](https://github.com/ratchetdesigns/ts-bindgen)).
- **PureScript community:** the compiler API "is a huge beast in itself and the documentation is sparse" (edwardw); whether to support "all TS types or just a subset" is unresolved (thought2) ([Discourse thread](https://discourse.purescript.org/t/using-typescript-compiler-api-to-help-generating-bindings/3826)). These posters' maintainer status was not verified.

### The input itself is not trustworthy

- TypeScript's design goals list as a non-goal: "Apply a sound or 'provably correct' type system" ([TypeScript Design Goals](https://github.com/microsoft/TypeScript/wiki/TypeScript-Design-Goals)).
- The handbook: the type system "allows certain operations that can't be known at compile-time to be safe" ([Type Compatibility](https://www.typescriptlang.org/docs/handbook/type-compatibility.html)).
- A `.d.ts` for a JS library is a separate hand-written description of that library; nothing in the sources read claims it is checked against the implementation. (Stated here as background, not as a cited fact.)

## Level 4: reading `.d.ts` directly in the compiler

No language in this survey or the prior-art survey does this. The pieces that exist:

**Parsing only (no types resolved), from Rust.**
- oxc: "Parses `.js(x)` and `.ts(x)`", and "Passes all parser tests from Test262 and 99% from Babel and TypeScript" ([oxc parser](https://oxc.rs/docs/guide/usage/parser.html)). The page does not mention `.d.ts` by name, but ts-gen uses `oxc_parser` for exactly that ([ts-gen README](https://docs.rs/crate/ts-gen/0.1.0/source/README.md)).
- swc: `swc_ecma_parser` has a TypeScript mode with a `dts` flag ([TsSyntax](https://docs.rs/swc_ecma_parser/latest/swc_ecma_parser/struct.TsSyntax.html)).
- A parser gives a syntax tree. Following imports, merging declarations, expanding aliases and evaluating conditional or mapped types is checker work. ts-gen wrote its own passes to "resolve references, merge var+interface patterns" and still erases generics.

**The official TypeScript checker.**
- Up to 6.0, the compiler API is a JavaScript library (`createProgram`, `getTypeChecker`) installed from npm and run on Node ([Using the Compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API)). ts2fable, Glutinum and ts2ocaml use it by being Node programs themselves.
- TypeScript 7.0 is a native (Go) port and shipped with no API: "it does not ship with an API" ([Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)).
- TypeScript 7.1 added a new one, split into entry points (`typescript/sync`, `typescript/async`, `typescript/ast`, and an experimental `typescript/wasm`). API objects must be disposed so they do not leak "on the Go side" ([Announcing TypeScript 7.1](https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/)). The wiki warns that "TypeScript 7.1 will have a completely different API" from 6.0.
- Neither post documents a client for languages other than JavaScript. The 7.1 post says the WebAssembly build can be "consumed as a library and instantiated", which might be usable from a Rust host; nothing read confirms it.

**TypeScript checkers written in Rust.**
- stc: the repo is archived (last push January 2024); its README still says "early stage" ([dudykr/stc](https://github.com/dudykr/stc)).
- Ezno: "does not currently support enough features to check existing projects" and is explicitly not "1:1" with `tsc` ([kaleidawave/ezno](https://github.com/kaleidawave/ezno)).
- tsrs: the Oxc project announced on 2026-12-18 "a Rust port of the TypeScript compiler and language server", first stable release, targeting TypeScript 7.1, developed "in collaboration with the TypeScript team" ([announcement](https://oxc.rs/blog/2026-12-18-tsrs-7-1), [docs](https://oxc.rs/docs/guide/usage/typechecker.html)). The pages list a CLI, a Node.js API and a WASM package. They do not describe a Rust crate API, state a licence, or make a conformance claim beyond asking users to report differences.

**What it would take, by route.**

| Route | Runtime dependency | Main risk |
|---|---|---|
| Shell out to a Node helper that uses the TS API and prints a simplified description | Node plus the `typescript` package on the user's machine | The API changed completely between 6.0 and 7.1 |
| Embed the 7.1 WASM build | A WASM runtime inside the compiler | Marked experimental; use from a non-JS host is undocumented |
| Link tsrs | None if a crate API exists | Ten days old; crate API and licence not documented |
| Parse with oxc or swc and resolve types yourself | None | Re-implementing part of the checker; ts-gen's result erases generics |

Whichever route is taken, the translation problems of level 3 remain. The difference is that the lossy translation happens inside the compiler on every build, with no generated file for a person to read or correct, and compile time now includes TypeScript's (see ScalablyTyped's compile-time figures above).

## How purity survives each level

**What the compiler must assume about a foreign function.** Every source read says the same thing: the declared type is trusted.
- Haskell 2010: "no check for consistency with the C type of the imported label is performed", and "It is the responsibility of the programmer to ensure this consistency" ([Haskell 2010 Report, ch. 8](https://www.haskell.org/onlinereport/haskell2010/haskellch8.html)).
- PureScript: "nothing is guaranteed" once you leave the type system ([FFI guide](https://github.com/purescript/documentation/blob/master/guides/FFI.md)).
- Gleam, ReScript, Fable, Kotlin: see level 2.

**How foreign code is marked effectful.**

| Language | Mechanism | Can a foreign function be declared pure? | Checked? |
|---|---|---|---|
| Haskell | The result type of a `foreign import` "may or may not be in the IO monad" | Yes. A non-IO import "asserts that the external entity is a true function"; if it is not, "the system behaviour is undefined" | No ([Haskell 2010, ch. 8](https://www.haskell.org/onlinereport/haskell2010/haskellch8.html)) |
| PureScript | Give the import an `Effect` type; `EffectFn1..N` for uncurried effectful JS functions and callbacks | Yes. The guide says it "would be incorrect" to give an effectful computation a plain function type, but nothing stops it | No ([FFI guide](https://github.com/purescript/documentation/blob/master/guides/FFI.md), [Effect.Uncurried](https://github.com/purescript/purescript-effect/blob/master/src/Effect/Uncurried.purs)) |
| Elm | No foreign imports in user code; JS is reached only through `Cmd`/`Sub` ports | No (kernel code is limited to two organizations, per the prior-art survey) | Not applicable: nothing to check ([ports](https://guide.elm-lang.org/interop/ports.html)) |
| Roc | All I/O comes from the platform host | Covered in the prior-art survey | Not researched further here |
| Gleam, ReScript, Fable, Kotlin/JS, Scala.js | None; these languages do not track effects | Not applicable | Not applicable |

Two patterns follow. In the monadic languages the escape hatch is a type annotation the author must get right, and a wrong "pure" annotation silently breaks the guarantee. In Elm the hatch has only one shape, so there is nothing to get wrong, at the price recorded in the prior-art survey.

**What generation and direct reading add.** A `.d.ts` signature such as `(x: string) => number` does not say whether the function reads a clock, mutates its argument or throws. A generator or an in-compiler reader therefore has three options, none of which was found in an existing tool because none targets an effect-tracking language:
1. Treat every imported function as effectful.
2. Treat every imported function as pure (unsound for most of npm).
3. Require a human-written overlay that marks the pure ones.

## Not verified

- **Gleam and ReScript generators.** Absence rests on web searches and the projects' docs, not on a maintainer statement. A third-party ReScript tool (`@juspay/rescript-bindgen`) appeared in search results and was not examined.
- **Dukat and Karakum internals.** Neither README says how `.d.ts` is read, or how `any`, unions, `null` or overloads are mapped. Karakum's relationship to Dukat and to JetBrains was not established. Dukat's standalone tool is still referred to by the 1.8.20 notes, but the repo's last push was August 2025; whether it is maintained is not stated anywhere read.
- **ScalablyTyped scale and `any` mapping.** No library count and no explicit rule for `any` were found in its docs. The "own parser" claim rests on the repo's directory layout and the contributor guide's mention of parser unit tests.
- **ts2fable versus Glutinum.** Neither project's pages state how they relate; both are active.
- **TypeScript 7.x API transport.** That the 7.1 JavaScript API talks to the Go process over IPC, and that 7.0 exposed `typescript/unstable/*`, appears only in third-party issues and pull requests, not in the two Microsoft posts read. The 7.1 API's stability level is not stated.
- **tsrs.** Everything is from two pages on oxc.rs. Not verified: whether it can be linked as a Rust library, its licence, its conformance to `tsc`, and the TypeScript team's own description of the collaboration.
- **oxc and `.d.ts`.** The parser page does not name `.d.ts`; support is inferred from ts-gen's use of `oxc_parser`.
- **swc `dts` flag.** The field exists; its documented behaviour is a bare "`.d.ts`".
- **`.d.ts` accuracy.** That hand-written declaration files can disagree with the JS they describe is stated as background without a citation.
- **Community emitters for PureScript** (tsd-gen, ts-bridge) were found but not read in depth.
- **Koka, Idris and other effect-typed languages' FFI rules** were not researched; the Koka manual could not be read in full.
- **Text addressed to an AI.** One page contained some: the tsrs announcement has a "Copy agent task" block telling an agent to install tsrs and compare it with `tsc`. It was treated as page content and not acted on. The ScalablyTyped repo contains a `CLAUDE.md`, which was not opened.

## Implications for Pynkie

These are trade-offs, not a recommendation.

**Level 1 (emit).**
- Independent of the other levels and of the compiler's implementation language: it needs no TypeScript checker.
- It does depend on the compile target and the effect model. With monads, an effectful export is a value of some action type and the `.d.ts` must say how TS runs it (a thunk, a Promise, an opaque type plus a `run` function). With ports, the natural exports are the port endpoints (send and subscribe functions), which have simple TS types, and pure functions.
- Curried versus uncurried output decides how pleasant the emitted types are; ReScript's reversal is the cautionary case.

**Level 2 (hand-written declarations).**
- With monads, this is the PureScript and Haskell shape. The design question is whether a foreign import may be given a pure type at all. Allowing it matches both languages and leaves a trusted hole in "purity is a compiler guarantee". Forbidding it (every foreign import must return an effect type) closes the hole for purity, though not for type correctness, and makes pure JS helpers such as string or math functions awkward to use.
- With ports, there are no foreign declarations in the Elm sense; the equivalent work is writing the JS adapter and the message types. The guarantee stays whole and the per-library cost is higher.
- A mixed design (ports for applications, a restricted trusted FFI for a core set of packages) is what Elm's kernel code is; Elm's own account of that restriction's cost is in the prior-art survey.

**Level 3 (generate from `.d.ts`).**
- It pays off most where level 2 is the bottleneck, which is the monadic, open-FFI design. Under ports, a generator could at most produce message types or adapter stubs; no prior art for that was found.
- The generator must choose a purity default (the three options above). "Everything effectful" is sound and makes generated bindings uniformly monadic; an overlay file restores pure types at the cost of hand work and trust.
- Pynkie's type system decides how lossy generation is. Without untagged unions, overloads, subtyping or a dynamic type, more of each `.d.ts` falls back to an opaque type, as Glutinum's `obj` and ts2ocaml's untyped fallbacks show. Adding those features to ease interop changes the language.
- A generator can be a separate program in any language (ts2fable, Glutinum and ts2ocaml are Node programs written in F#), so it does not constrain the compiler's implementation language. Its output is reviewable and can be edited, which every maintainer quoted above says is needed.
- Maintenance is open-ended: ScalablyTyped's stated goal of converting 100% of valid declaration files is unmet, and Dukat's integration was withdrawn.

**Level 4 (read `.d.ts` in the compiler).**
- This is the only level where the implementation language matters. A Rust compiler has parsers ready (oxc, swc) but must get type resolution from Node, WASM, a brand-new Rust port, or its own code. A compiler written in TypeScript would have the checker in-process; that option belongs to the implementation-language decision, not this one.
- It ties Pynkie's release cadence to TypeScript's. The API changed completely between 6.0 and 7.1.
- For purity it has level 3's problem with less visibility: no file where a person marks a function pure, unless an overlay mechanism is added, at which point it resembles level 3 with caching.
- Under ports it has little to attach to, since ports carry messages, not function types.
- No surveyed language has shipped it, so costs here are projections from level 3 tools rather than reports.

**Cross-cutting.**
- The levels stack: 1 is independent, 3 produces what 2 consumes, and 4 is 3 without the intermediate file. Choosing a higher level later does not invalidate work on a lower one, provided the foreign-declaration form (level 2) is designed with machine generation in mind.
- The purity guarantee is set at level 2 by one rule: may foreign code be typed as pure, and by whom. Levels 3 and 4 inherit that rule and add volume.
- Ports versus monads largely determines how far up the ladder is useful. Monads with an open FFI make levels 2 to 4 meaningful and put the guarantee in the hands of binding authors. Ports make levels 2 to 4 mostly moot and keep the guarantee in the compiler.
- "Interoperates with TypeScript" could honestly describe level 1 alone (as it does for Gleam). Whether that meets the maintainer's intent is a question for the decision ticket.
