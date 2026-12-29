# Prior art: functional languages that live alongside TypeScript and JavaScript

Research for [issue #3](https://github.com/dfadler/pynkie/issues/3). Sources are primary only: official docs, the projects' own repos, and posts by their maintainers. Checked 2026-12-28. Where a claim could not be verified from a primary source, the text says so; see also [Not verified](#not-verified).

## Summary

1. Every project here that is its own language (Elm, PureScript, Gleam, ReScript, Roc) reaches JS through hand-written, unchecked type declarations; none of them reads `.d.ts` files, so the npm/TS ecosystem is not free for a new language.
2. The stricter the purity guarantee, the narrower the door to JS: Elm allows only message passing and gets no JS-ecosystem leverage; PureScript, Gleam and ReScript allow direct FFI and accept that foreign code can break the type system's promises.
3. Emitting TypeScript declarations is cheap and common (Gleam, ReScript); consuming them is the unsolved half.
4. Staying inside TypeScript (Effect) keeps all tooling and interop, but purity becomes a convention enforced by a library, an editor plugin and a patched `tsc` rather than by the language.
5. No surveyed compiler is self-hosted; all are written in a typed systems or functional language (Haskell, Rust, OCaml, Zig), and two projects rewrote theirs (Gleam, Roc).

## Comparison

| | Kind | Compiles to | Calls JS/TS via | Consumes `.d.ts` | Emits TS types | Compiler written in | Main reported cost |
|---|---|---|---|---|---|---|---|
| Elm | New language | JavaScript (or an HTML file) | Flags, ports, custom elements only; no FFI | No (not verified as a stated policy) | No first-party support found | Haskell | Cannot lean on the JS ecosystem; slower package growth; single-author pace |
| PureScript | New language | JavaScript (ES modules) | `foreign import` plus a same-named `.js` file; types trusted | No | No first-party support | Haskell | Unchecked FFI; naive default output; ecosystem-wide CommonJS to ESM migration |
| Gleam | New language | Erlang or JavaScript | `@external(javascript, "./file.mjs", "fn")`; types trusted | No | Yes, opt-in `.d.ts` | Rust | Two targets with different semantics; externals unchecked and not portable |
| ReScript | New language (OCaml descendant) | JavaScript, one file per module | `external` declarations; types trusted | No (docs do not describe it) | Yes, genType `.gen.tsx` | OCaml | Inherited OCaml baggage (currying, tool sprawl) later removed by breaking changes |
| Roc | New language | Machine code or WebAssembly; never JS | Platform host in another language provides all I/O | Not verified | Not verified | Zig (rewritten from Rust) | Not a JS-ecosystem language at all; reaches Node only by embedding |
| Effect | TypeScript library | N/A (plain TS) | Is TypeScript | Yes (it is TS) | Yes (it is TS) | N/A (uses `tsc`) | Purity by convention; runtime and bundle overhead; needs plugin for Effect-specific errors |

Compiler languages are from the GitHub languages API for each repo ([elm/compiler](https://github.com/elm/compiler), [purescript/purescript](https://github.com/purescript/purescript), [gleam-lang/gleam](https://github.com/gleam-lang/gleam), [rescript-lang/rescript](https://github.com/rescript-lang/rescript), [roc-lang/roc](https://github.com/roc-lang/roc)), where the largest language is respectively Haskell, Haskell, Rust, OCaml and Zig.

## Elm

**Relationship.** A separate language with its own syntax and type system. `elm make` produces an HTML file by default, or a JavaScript file exposing `Elm.Main.init()` when given `--output=main.js`; the host page loads that script and hands Elm a DOM node ([guide: JavaScript interop](https://guide.elm-lang.org/interop/)).

**Interop.** Elm has no traditional FFI. The only routes to JS are flags, ports (message passing) and custom elements ([guide: limits](https://guide.elm-lang.org/interop/limits.html)). The guide gives the reasons: direct calls would reintroduce runtime exceptions, mutation and hidden side effects; they would flood the package set with JS wrappers; pure-Elm packages stay portable to other targets; packages cannot carry JS supply-chain attacks; and the compiler stays free to change its calling convention and assume purity ([same page](https://guide.elm-lang.org/interop/limits.html)).

In 0.19 this was tightened: only the `elm` and `elm-explorations` organizations may publish kernel (JS-backed) code. The author's announcement cites reliability, portability to WebAssembly, security and freedom to change generated code ([Evan Czaplicki, "Native code in 0.19"](https://discourse.elm-lang.org/t/native-code-in-0-19/826)).

**TypeScript.** The official interop guide does not mention TypeScript ([guide](https://guide.elm-lang.org/interop/)). No first-party `.d.ts` input or output was found.

**Compiler.** Haskell ([repo](https://github.com/elm/compiler)).

**Reported cost.**
- The guide itself states the price: Elm cannot use the JS ecosystem to gain libraries quickly, calls it a longer and harder path, and says people who want a traditional FFI or the large JS ecosystem may be better served elsewhere ([limits](https://guide.elm-lang.org/interop/limits.html)).
- The 0.19 announcement concedes that code using native or effect modules could not be auto-upgraded and had to be migrated by hand to ports or web components, and that some users considered the decision terrible ([announcement](https://discourse.elm-lang.org/t/native-code-in-0-19/826)).
- The roadmap says development follows one author's exploratory work with no fixed schedule, that long releases contributed to burnout, and that teams needing more certainty should look at other languages ([roadmap.md](https://github.com/elm/compiler/blob/master/roadmap.md)).

## PureScript

**Relationship.** A separate, Haskell-inspired language that compiles to JavaScript; the repo describes itself as written in and inspired by Haskell ([repo README](https://github.com/purescript/purescript)).

**Design shaped by the target.** Unlike Haskell, PureScript is strictly evaluated, which the docs tie to simple FFI, no runtime system and exported functions that behave like ordinary JS functions. Records are JS objects typed with rows, `Array` is the native JS array, `Number` is an IEEE 754 float, `Int` is 32-bit (enforced with `|0`), and `String` is UTF-16 code units ([Differences from Haskell](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)).

**Interop.** A foreign module is a `.js` file named after its PureScript module; each export is declared with `foreign import name :: Type`. The compiler trusts the declared type; the FFI guide warns this can void the typechecker's guarantees. All functions compile to single-argument JS functions, so JS callers apply arguments one at a time and pass type class dictionaries explicitly; `Fn2`-style helpers exist for multi-argument JS functions ([FFI guide](https://github.com/purescript/documentation/blob/master/guides/FFI.md)). Output and foreign modules are ES modules since 0.15 ([v0.15.0 release notes](https://github.com/purescript/purescript/releases/tag/v0.15.0)).

**TypeScript.** No first-party support. A 2013 request to generate `.d.ts` files was closed without discussion ([purescript/purescript#14](https://github.com/purescript/purescript/issues/14)). The FFI guide does not mention TypeScript.

**Compiler.** Haskell ([repo](https://github.com/purescript/purescript)).

**Reported cost.**
- Curried, dictionary-passing output is awkward to call from JS and is described by a separate optimizing backend as leaving a lot on the table: the built-in optimizer does only naive syntactic rewrites ([purescript-backend-optimizer README](https://github.com/aristanetworks/purescript-backend-optimizer)). That backend is not incremental and is recommended only for production builds ([same README](https://github.com/aristanetworks/purescript-backend-optimizer)).
- Tracking the JS module system forced a breaking change: 0.15 required every CommonJS foreign file to be rewritten as ESM, removed `purs bundle` in favor of external bundlers, and noted that the compiler's own JS parser can fail on valid JavaScript ([v0.15.0 release notes](https://github.com/purescript/purescript/releases/tag/v0.15.0)).
- No explicit maintainer statement of regret was found; the above are documented limits.

## Gleam

**Relationship.** A separate language with two backends: Erlang (the original) and JavaScript source ([FAQ](https://gleam.run/frequently-asked-questions/)). The JS backend arrived in v0.16 (2021) to let teams share code between backend and frontend; it emits readable JS with no added runtime, and uses plain promises rather than reproducing Erlang's actor model ([v0.16 announcement, Louis Pilfold](https://gleam.run/news/v0.16-gleam-compiles-to-javascript/)).

**Interop.** A body-less function with `@external(javascript, "./module.mjs", "name")` and mandatory type annotations. The compiler checks call sites against the annotation but cannot check that the foreign function exists or returns that type. External types are opaque. A function can carry one `@external` per target plus a Gleam fallback body ([Externals guide](https://gleam.run/documentation/externals/)).

**TypeScript.** Emits only: `typescript_declarations = true` under `[javascript]` in `gleam.toml` generates `.d.ts` files for compiled modules; it is off by default ([gleam.toml reference](https://gleam.run/documentation/gleam-toml-reference)). Nothing in the externals guide describes reading TS declarations ([Externals guide](https://gleam.run/documentation/externals/)).

**Compiler.** Rust. Earlier Erlang prototypes were replaced because the lack of static types made refactoring slow and error-prone; a rewrite in Gleam is judged not worthwhile ([FAQ](https://gleam.run/frequently-asked-questions/)).

**Reported cost.**
- Externals are unchecked, get little language-server help, and can make a package work on only one target; the docs advise using them sparingly with extra tests ([Externals guide](https://gleam.run/documentation/externals/)).
- The two targets differ semantically: `Int` is unbounded on the Erlang VM but a 64-bit float on JS ([language tour: Ints](https://tour.gleam.run/basics/ints/)); concurrency lives in libraries because the two runtimes' models are incompatible ([FAQ](https://gleam.run/frequently-asked-questions/)).
- Type classes are deliberately excluded, with reasons including harder use from other languages and compile or runtime cost ([FAQ](https://gleam.run/frequently-asked-questions/)).
- No explicit maintainer statement of regret about the JS relationship was found.

## ReScript

**Relationship.** A separate language, not a JS or TS superset: it has its own syntax and a sound type system with inference, and calls itself a curated simple subset in its own design sense. It compiles each source file to one readable JS file and works with existing package managers and bundlers ([Introduction](https://rescript-lang.org/docs/manual/introduction)). It is the renamed BuckleScript, an OCaml-to-JS compiler ([rebranding post](https://rescript-lang.org/blog/bucklescript-is-rebranding)).

**Interop.** `external` declarations bind a JS value to a mandatory, trusted type; they are inlined and leave no wrapper in the output ([External](https://rescript-lang.org/docs/manual/external)).

**TypeScript.** Emits: `@genType` on a value, type or module writes a `.gen.tsx` file beside the module (direct `.d.ts` output is described as planned). Built-in mappings include `option<'a>` to `a | undefined`. Constraints: in-source builds, a `.js`-ending suffix, limited namespace support. `@genType.import` and other runtime-generating features are deprecated since v11, and the page does not document reading `.d.ts` files ([TypeScript integration](https://rescript-lang.org/docs/manual/typescript-integration)).

**Compiler.** OCaml ([repo](https://github.com/rescript-lang/rescript)).

**Reported cost.**
- Reusing OCaml's toolchain and the Reason syntax fragmented the experience. The team's rebranding post says newcomers dropped out because they had to learn OCaml, Reason and BuckleScript concepts across several doc sites, and that the shared-infrastructure compromise served neither the JS nor the native community ([rebranding post](https://rescript-lang.org/blog/bucklescript-is-rebranding)).
- Curried-by-default functions, inherited from OCaml, were reversed in v11. The team lists the problems: silent partial application hid errors and discarded calls, the compiler emitted extra `Curry.` wrappers in JS, and the standard library needed two versions of each function ([Uncurried mode post](https://rescript-lang.org/blog/uncurried-mode)).

## Roc

**Relationship.** A separate language that is not part of the JS ecosystem. It compiles to machine code or WebAssembly ([homepage](https://www.roc-lang.org/)), and the FAQ says it will not target JavaScript or other high-level runtimes: a JS backend would turn the common 64-bit integer into a heap-allocated BigInt and clash with Roc's UTF-8 strings ([FAQ](https://www.roc-lang.org/faq)).

**Interop.** Through platforms. Every application runs on exactly one platform, which supplies all I/O primitives; the standard library has none. A platform pairs a Roc API with a host written in another language. A platform can be an entire existing codebase with Roc embedded in it, and the docs cite a company calling Roc functions from a Node.js backend through an esbuild plugin ([langref: Platforms](https://github.com/roc-lang/roc/blob/main/docs/langref/platforms.md)). Platforms do not compose: one application, one platform ([FAQ](https://www.roc-lang.org/faq)).

**TypeScript.** Nothing found in the sources read about consuming or generating TypeScript declarations.

**Compiler.** Zig, after a from-scratch rewrite from Rust (in Rust since 2019). The stated reasons: slow Rust compile times, memory safety mattering less for this compiler's allocation patterns, and Zig features and dependencies the team wanted ([Richard Feldman, rewrite announcement](https://gist.github.com/rtfeldman/77fb430ee57b42f5f2ca973a3992532f)). The compiler will never be self-hosted ([FAQ](https://www.roc-lang.org/faq)).

**Reported cost.**
- By design it gives up JS as a target, so it offers a model of effect isolation (platform owns I/O) rather than a model of TS coexistence ([FAQ](https://www.roc-lang.org/faq)).
- Higher-kinded polymorphism is permanently excluded, for technical and community reasons ([FAQ](https://www.roc-lang.org/faq)).
- The compiler rewrite is itself the reported regret about the implementation language ([rewrite announcement](https://gist.github.com/rtfeldman/77fb430ee57b42f5f2ca973a3992532f)).

## Effect

**Relationship.** A library, not a language: an ecosystem of standard library, runtime and frameworks for TypeScript ([repo README](https://github.com/Effect-TS/effect/blob/main/README.md)). Programs are ordinary TS, so all npm packages and `.d.ts` files work unchanged. It requires `strict: true` and, per the v3 docs, TypeScript 5.4 or newer ([Installation](https://effect.website/docs/getting-started/installation/)).

**How it models effects.** Effects are values; `Effect.gen` with `yield*` gives async/await-like syntax on top of JS generators ([Using generators](https://effect.website/docs/getting-started/using-generators/)). Errors and dependencies are tracked in type parameters ([Myths](https://effect.website/docs/additional-resources/myths/)).

**Compiler.** None of its own. Effect-specific checks come from a TypeScript language service plugin with diagnostics such as floating (unrun) effects and `try/catch` inside generators. Plugins load only in editors, so build-time enforcement needs a command that patches the TypeScript install in `node_modules` ([Effect language service README](https://github.com/Effect-TS/language-service)).

**Reported cost.**
- The team answers "Effect should be a language" directly: it argues a new or different language does not solve the problem and that TypeScript's tooling, ecosystem and generators are what make Effect workable ([Myths](https://effect.website/docs/additional-resources/myths/)).
- Runtime overhead is acknowledged: wrapping trivial operations is far slower than plain JS, memory use is slightly higher, and the library is positioned for app-level coordination, not hot loops. The v3 minimum bundle cost was about 25 kB gzipped ([Myths](https://effect.website/docs/additional-resources/myths/)).
- Version 4 was a ground-up rebuild whose headline numbers are a smaller bundle, less memory per fiber and merged, lockstep-versioned packages, which indicates where v3 hurt ([Effect 4.0 post](https://effect.website/blog/releases/effect/40)).
- TypeScript's control-flow analysis does not understand effect failure: after a yielded failure, narrowing needs the `return yield*` idiom ([Using generators](https://effect.website/docs/getting-started/using-generators/)).
- The API surface is large; the team's answer is that 10 to 20 functions suffice to start ([Myths](https://effect.website/docs/additional-resources/myths/)).

## Implications for Pynkie

These are trade-offs, not a recommendation.

**Option A: a new language that compiles to JS (Elm, PureScript, Gleam, ReScript).**
- Gain: purity and soundness can be real compiler guarantees. Syntax, inference and error messages are fully under the project's control.
- Pay: every JS/TS library needs hand-written bindings, and the compiler trusts them. None of the four surveyed languages reads `.d.ts`, so "works with TypeScript" in practice means "emits `.d.ts`".
- Pay: a decision on how wide the FFI door is. Elm's closed door preserves guarantees and costs ecosystem reach; open FFI (PureScript, Gleam, ReScript) keeps reach and moves the risk into unchecked declarations.
- Pay: a whole toolchain (compiler, build tool, editor support, package story) and exposure to JS-ecosystem shifts, as PureScript's ESM migration shows.
- Watch: semantics borrowed from another lineage can clash with JS. ReScript removed OCaml's currying after years; PureScript's curried output still shapes how JS calls it.

**Option B: a strict subset of TypeScript.**
- Gain: every Pynkie file is valid TS, so `.d.ts` consumption, editors, bundlers and npm come free. This is closest to Effect's position, which its team defends on exactly those grounds.
- Pay: the guarantee is only as strong as the checker that enforces the subset. Effect's experience is that the stock `tsc` cannot express the extra rules, so they live in a plugin plus a patched compiler.
- Pay: TS's type system is not sound and has no effect tracking, so purity must be encoded (as Effect does with type parameters) or enforced by a separate analysis. Imported TS code is outside the subset and can do anything.
- Open question not answered by this survey: none of the six is literally a restricted-TS language with its own checker, so there is no direct prior art here for how well that works.

**Option C: a superset of TypeScript.**
- Gain: existing TS is valid Pynkie, so adoption can be incremental and `.d.ts` consumption is inherent.
- Pay: all of TS's impure, unsound surface is in the language by definition; purity can only apply to opted-in regions, and the boundary between pure and ordinary code becomes the design problem (the same boundary the FFI is in Option A).
- Pay: new syntax means a real parser and emitter that must track every TS release.
- Open question: no surveyed project is a TS superset, so this option has no direct prior art in this document either.

**Cross-cutting observations.**
- Effect isolation has two proven shapes: effects as values in the type (PureScript's `Effect`, the Effect library) and effects owned by the host (Elm's runtime and ports, Roc's platforms). Both are compatible with any of the three options.
- Emitting `.d.ts` is established and low-risk (Gleam flag, ReScript genType). Consuming `.d.ts` soundly is where a new project would be breaking new ground among this group.
- Compiler implementation language: nobody surveyed self-hosts, two projects rewrote for iteration speed or refactoring safety, and Gleam explicitly rejects self-hosting as not worth it.
- A second compile target multiplies semantics to specify (Gleam's `Int`), while a single JS target lets the language adopt JS representations directly (PureScript records and arrays).

## Not verified

- **Elm and TypeScript.** No primary source was found stating a policy on TypeScript; the claim rests on the official guide not mentioning it. Community tools exist but were excluded as non-primary.
- **PureScript maintainer regrets.** No first-person maintainer statement was found. The backend-optimizer README is from a separate repo (aristanetworks); its authors' status as core maintainers was not verified.
- **Gleam maintainer regrets.** None found; only documented limits are reported.
- **ReScript reading `.d.ts`.** The docs neither confirm nor deny it; the import side of genType is deprecated and undocumented on the page read.
- **Roc and TypeScript, and a general FFI.** No statement found either way. The Node embedding example is cited from Roc's docs; the third-party plugin itself was not inspected.
- **Effect's TypeScript minimum.** The 5.4 figure comes from a docs page that may describe v3; the v4 requirement was not confirmed.
- **Compiler languages** come from GitHub's byte-count language statistics, not from maintainer statements, except Gleam (FAQ), PureScript (README) and Roc (rewrite announcement).
