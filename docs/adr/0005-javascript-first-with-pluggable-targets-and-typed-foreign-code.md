# JavaScript first, pluggable output targets, and typed foreign declarations

The Pynkie compiler emits standard JavaScript modules with `.d.ts` type definitions and source maps, through a target-neutral middle stage that other output targets plug into. Pynkie reaches JavaScript through typed foreign declarations that return an `Effect` by default, and any package may contain them. We chose JavaScript first because that is where the libraries and runtimes are, and typed declarations over Elm-style ports because ports can be built on declarations as a library while the reverse is not true.

Nothing in the language or the standard library may assume JavaScript. A native target that produces one self-contained, cross-compiled artifact is a stated later goal, and a TypeScript output target is intended as a later add-on.

## Considered Options

- **Emit TypeScript source:** puts TypeScript's checker and release schedule in every build.
- **WebAssembly first:** every language surveyed with both backends steers interop-heavy code to its JavaScript one.
- **Ports only (Elm):** the strongest guarantee, but every call is asynchronous and users cannot bind a missing API themselves, which is Elm's most lasting grievance.
- **Accept pure TypeScript files as Pynkie:** ADR 0003 ruled out one grammar for both; checking TypeScript for purity inside the compiler would tie Pynkie to TypeScript's grammar.
- **Pynkie's own package registry:** rebuilds what npm already provides.

## Consequences

**Output**

- Output is modules only, states one ECMAScript edition as its floor, is tree-shakeable by existing bundlers, and carries source-map scopes so debuggers show Pynkie names.
- Values are plain, unfrozen JavaScript values, except that a sum type's case with no fields is one shared frozen object (amended by ADR 0019). Immutability is the compiler's guarantee. The runtime form of every sum type and record is specified (in ADR 0019) and is the same in every build mode.
- Sequencing compiles to nested closures, not generators.
- Functions are not curried in the output. A function has a declared number of parameters and compiles to one JavaScript function taking all of them, and a call that supplies all of them is a direct call, whichever syntax wrote it. A partial application compiles to a closure at the place it is written. A function that returns a function is a different type and compiles to exactly that. PureScript's one function per argument costs both call speed and interop.
- Output runs wherever standard modules run: Node, browsers, Deno and Bun. The runtime core uses no platform-specific API.
- Code splitting at dynamic import points is a configurable feature of the JavaScript target, with its own tooling.

**Building**

- Applications are compiled whole-program for release. Development builds compile per module with caching. The optimiser is part of the compiler, tests run in both modes, and any difference in behaviour between them is a compiler bug.
- Libraries publish Pynkie source alongside compiled JavaScript. Editions are per package and a new compiler compiles every older edition, so upgrading the compiler never forces a dependency to change.
- The compiler removes tail calls itself, including mutual recursion, and a stack-safe loop is a required operation of the sequencing type class.

**Calling JavaScript**

- A foreign function returns an `Effect` unless it carries an explicit trust marker declaring it pure. The compiler can list every trust marker in a program. This is the one place purity rests on trust, and it amends ADR 0002.
- A foreign declaration says whether a JavaScript `throw` becomes a typed failure or a crash.
- Foreign values are checked against their declared type at the boundary, including for `null` and `undefined`, and a mismatch names the binding. Skipping the check needs the trust marker. Whether the check is kept is a project setting that applies to both build modes alike (first recorded as "whether release builds keep the check"; amended by ADR 0023).
- Foreign declarations are per output target.
- The standard library uses no capability a user package lacks, apart from a small, documented compiler-known core.
- A binding generator ships with Pynkie. It reads a package's `.d.ts` through the TypeScript compiler, as a tool dependency only, and writes foreign declarations that all return `Effect`. It has a written translation for each TypeScript construct Pynkie lacks, a measured coverage target against a fixed list of npm packages, and keeps hand refinements in a separate file that survives regeneration.
- A one-way converter translates pure TypeScript into Pynkie source and reports what it could not translate. Its purity analysis is also offered as tooling for TypeScript code, to find impure code and guide isolating it.

**Being called from JavaScript**

- Exports are ordinary functions with accurate `.d.ts` types: all arguments at once, sum types as discriminated unions, records as plain objects.
- An exported `Effect` is a function returning a `Promise`. An export may be marked synchronous, and the compiler rejects the marker unless it can prove the effect never waits. Users still see one `Effect` type.

**Packages**

- The compiler installs from npm as a prebuilt binary per platform, and Pynkie packages are npm packages under an org scope.
- At publish, the compiler compares a package's exported types with its last release and refuses a version number that understates the change.

Decided in [Compile target and JavaScript interop](https://github.com/dfadler/pynkie/issues/8). Research: [TypeScript interop levels](https://github.com/dfadler/pynkie/blob/research/ts-interop/docs/research/typescript-interop-levels.md), [pure TypeScript as Pynkie](https://github.com/dfadler/pynkie/blob/research/pure-typescript/docs/research/pure-typescript-as-pynkie.md), [runtime cost of type classes](https://github.com/dfadler/pynkie/blob/research/type-class-cost/docs/research/type-class-runtime-cost.md).
