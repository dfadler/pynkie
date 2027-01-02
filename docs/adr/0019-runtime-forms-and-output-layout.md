# Sum types are tagged objects, and `dist/` holds one JavaScript module per Pynkie module

A sum type's value is a plain object with a `tag` field holding the case's name and the case's fields beside it by name. Every module is written to `dist/` at its own path as an ES module with its `.d.ts` and both maps, and imports its neighbours by relative path. We chose these forms because they are what a TypeScript writer would guess and can narrow on, and because string tags and plain paths keep working when a module or a package is loaded twice, which every form based on identity does not.

This specifies what ADR 0005 promised ("the runtime form of every sum type and record is specified") and settles the output questions that ADRs 0011, 0012, 0014 and 0016 left open. It amends ADR 0005 (a case with no fields is frozen), ADR 0016 (a fourth compiler-owned field, `bin`) and the glossary's definition of an application.

## Decisions

**Runtime forms**

- **Sum types:** a value is an object whose `tag` field is the case's name as a string, with the case's fields beside it under their declared names (ADR 0017). `Found(path, size)` declared with fields `path` and `size` is `{ tag: "Found", path, size }`.
- **A field named `tag`:** a case field named `tag` is a compile error that names the fix, which is to rename the field.
- **A case with no fields:** one shared frozen object per case, `const NoPath = Object.freeze({ tag: "NoPath" })`. This amends ADR 0005's "unfrozen" for these values only.
- **`Option` and `Result`:** ordinary sum types with no special form. Their modules also export constructor and test functions for JavaScript callers, such as `Option.some(x)` and `Option.isSome(o)`.
- **Failure cases:** a failure's tag is qualified by package and module, `"linecount/Main.NotFound"`, so two packages' failures never clash. Each tag is also exported as a named constant.
- **Records:** a plain object. Fields are written sorted by name, so every value of a record type has one layout; the field expressions still run in source order.
- **Services:** a provided service is a plain record of functions, kept under its package-and-module name, `"linecount/Main.FileSystem"`.

**What a JavaScript or TypeScript caller sees**

- **The `Effect` type:** one named type, `Effect<A, E>`, declared in the standard library's npm package. It is a function returning a `Promise<A>` (ADR 0005) that also carries a `result()` method. It is used wherever an `Effect` appears in a `.d.ts`: as an export, as a function's result, and as a record field, so a service field reads `(path: string) => Effect<string, NotFound>`.
- **A failed `Effect`:** calling it, `run()`, rejects with a `PynkieFailure`, an `Error` that carries the failure value and its trace (ADR 0014). `run.result()` never rejects for a typed failure: it resolves to a `Result` whose failure cases TypeScript sees.
- **Readonly:** in a `.d.ts`, every field and every list in a result is `readonly`. Parameters accept plain mutable values.
- **Branded types:** the brands of ADR 0012 are declared once, in the standard library's npm package, with a string brand: `import type { Int } from "@pynkie/std/Int"`. ADR 0029 moves them to the base layer's package, `@pynkie/base/Int`.
- **The boundary check:** an exported function is a checked wrapper around an unchecked function. JavaScript callers reach the wrapper; Pynkie callers call the unchecked function directly, because the compiler has already checked their arguments.

**Edition floor**

- Output targets ES2025. The floor is stated in two parts, the syntax the output may use and the library it may call, and it is restated for each Pynkie edition.

**Files in `dist/`**

- **Per module:** every module, exposed or not, is written at its path as `Text/Lines.js`, `Text/Lines.d.ts`, `Text/Lines.js.map` and `Text/Lines.d.ts.map`. Source maps are separate files, never inline. (ADR 0048 adds a shared file for top-level values that need each other across modules.)
- **Compiler files:** anything the compiler writes that is not a module lives under `dist/_pynkie/`. No module path may take that name, or a name that differs from it only by case.
- **Imports within a package:** a relative path with its extension, `import * as Lines from "./Text/Lines.js"`.
- **Imports across packages:** the exposed path that `exports` lists, `"@scope/text/Text/Lines"`.
- **Dependencies of an application:** an application compiles its Pynkie dependencies from their published source (ADR 0005) and caches the result per dependency in `.pynkie/`. It never imports a dependency's compiled JavaScript, so an instance in an unexposed module (ADR 0011) is reached without an `exports` entry. A dependency's compiled JavaScript is for JavaScript callers, who do not import instances.

**The runtime**

- The runtime that performs effects and holds the heap stack of ADR 0013 is an npm package. Libraries and development builds import it. An application's release build links its own copy.

**Starting `main`**

- The compiler writes one start file per entry module from the platform's template (ADR 0014), under `dist/_pynkie/start/`. It imports `main` and the platform's start function and calls it. The entry module itself has no start call, so importing it runs nothing.
- The compiler writes `bin` into `package.json` to point at the start files. This is a fourth compiler-owned field and amends ADR 0016's three.

**Release builds**

- A whole-program release build writes one file per entry module, plus shared chunks under `dist/_pynkie/` whose names are deterministic. Each exposed module stays at its path as a thin file that re-exports from them. The `.d.ts` files and the `exports` entries are the same as in a development build.

**Identical output from both syntaxes**

- **The test:** the bytes of every `.js` and `.d.ts` are equal, and the `names` and scope names of each pair of source maps are equal. The rest of a map is not compared.
- **Positions:** no source path, line or column appears in a `.js`. The compiler numbers each raise site in the order of the shared tree, the same number in both syntaxes, and writes a side table per module, `Main.sites.json`, from number to file and line. Traces and reports read the table, so they work with no map deployed.
- **Names:** no generated name is derived from a source position or from the syntax.
- **The two versions of the first program:** two directories, one per syntax, whose `package.json` files have the same `name`, both written by hand. The test also checks that `pynkie convert` on each gives the other, and builds a further pair of packages that each mix the two syntaxes, so that a Paren module and a Curry module import each other.

**Applications**

- An application may list exposed modules, and JavaScript and TypeScript import them by package path like a library's. An exposed module of an application must not export anything whose meaning depends on an instance that only the application may declare (ADR 0011). The glossary's "nothing else depends on" becomes "nothing imports its `main`".

## Considered Options

- **Another tag field name (`type`, `kind`, `_tag`, `$`):** nothing measured separates them. `tag` is the plain word and is not a name TypeScript users already give a field of their own.
- **Positional fields, an array, or a class per case:** positions hide the names ADR 0017 gives fields, and a class is tested by identity, which fails across two copies of a module.
- **An integer tag, or a tag that differs by build mode:** unreadable in a debugger, and the second contradicts ADR 0005's one form in every mode.
- **An unboxed `Option`:** `Some(None)` and `None` become the same value.
- **A bare failure tag, a symbol, or an `Error` subclass:** bare tags clash between packages; a symbol and a subclass are identity and fail across copies.
- **Only rejecting, or only resolving to a `Result`:** the first hides the failure cases from TypeScript; the second surprises a caller who writes `try` and `await`.
- **Fields in literal or declaration order:** the same record type would have several layouts.
- **ES2022 or ES2024, or "whatever Node 24 has":** the sheet measured every probed ES2025 feature on Node 24, Bun and Deno, and Node's own set fails on Bun.
- **`.d.ts` only for exposed modules, or unexposed modules in a private directory:** the first forces a `.d.ts` to inline types from unexposed modules; the second moves a module's files when it is exposed.
- **Importing by the package's own name or a `#` specifier:** the first cannot name an unexposed module; the second adds an `imports` field and needs an import map in a browser.
- **A generated `exports` entry for instances, or instances only in exposed modules:** the first breaks ADR 0016's "one entry per exposed module and no others"; the second narrows ADR 0011.
- **The runtime inlined, or one copy per package:** the scheduler and the heap stack must be one per program, and an application with five dependencies would load six.
- **The runtime as a package in every build:** a deployed application could not be optimised together with its runtime.
- **A start call at the end of the entry module, guarded or not:** unguarded, importing `Main` runs the program; the guard rests on `import.meta.main`, which Node documents as early development and a browser lacks.
- **Nothing in `dist/` starts the program:** a deployed application would need `pynkie` installed where it runs.
- **`bin` left to the author:** a field that must match the entry modules, written by hand.
- **A brand by `unique symbol`, per file, per package, or global:** two copies of a symbol are two incompatible types; a global fails when two files declare it.
- **Release output as the same files, as duplicated code, or as a setting:** the first limits optimisation across modules; the second has two copies of every shared definition; the third still needs a default and tests of every layout.
- **Comparing bytes only, stripped bytes, or the middle stage:** bytes alone miss a difference in debugger names; a strip list becomes the definition of "identical"; the middle stage needs a canonical serialized form in the first slice.
- **Positions read from the source map at report time:** traces would work only where the map is deployed.
- **Two package names, one package with two source roots, or one version converted:** a different name reaches the output through the qualified tags; a source root needs a flag that nothing else uses; a converted file is not written twice, and a converter bug and a compiler bug can cancel.
- **The pure module as its own library, a relative import from outside, or TypeScript inside the package:** four packages for the first program; a path no real consumer should use; and questions about build order that nothing has decided.
- **An `Effect` written out structurally, flattened into its function, or opaque:** the first cannot carry `result()` under one name; the second makes a function that returns an `Effect` start it when called; the third stops a JavaScript caller from running it without the runtime.
- **The check inside the exported function:** every Pynkie caller pays for a check the compiler has already made.

## Consequences

- A value is not an instance of anything. Code tests `value.tag === "Found"`, and TypeScript narrows on it.
- The package name is in the output, in failure tags and service names. Renaming a package changes its tags, and the two syntax versions of the first program can never be installed together.
- A no-field case is frozen and every other value is not. Immutability is still the compiler's guarantee (ADR 0005); a JavaScript caller can mutate anything else it is handed.
- `dist/` holds a `.d.ts` for modules no one outside may import. They look like API and `exports` is what says they are not.
- Every module has five files in `dist/`: the four above and its sites table.
- An application build compiles its dependencies. ADR 0016 rejected this for conditional modules on build-time grounds; the cache in `.pynkie/` is what pays for it, and its key and invalidation are not decided here.
- A library's published JavaScript and the JavaScript an application runs for that library are two builds of one source. ADR 0005 already makes any difference in behaviour a compiler bug.
- The runtime's interface to generated code is a compatibility surface: a library compiled by an older compiler imports whichever runtime version is installed.
- There are two layouts to test, development and release, and an exposed module's file in a release build is a facade, so "go to definition" and its source map pass through a chunk.
- `package.json` now holds four fields a person should not edit by hand, and `pynkie check` covers `bin` as it does the other three.
- Each exported function is two functions in the output.
- The types resolve only where the standard library's package is installed, and anyone can forge a string brand with a cast. The boundary check, not the brand, guards parameters (ADR 0012).
- The standard library package, the runtime package and the platform package are named `@pynkie/std`, `@pynkie/runtime` and `@pynkie/cli-platform` in the examples. Those names are placeholders. ADR 0031 names the platform package `@pynkie/cli`.
- Not decided here: the layout of the `.pynkie/` cache, the version range a package states for the runtime, the format of the sites table, how chunks are named, and the remaining fields of `pynkie.toml`. What a failed boundary check does, and how the setting for it works, were first listed here and are decided by ADRs 0014 and 0023.

Decided with the project owner on 2026-12-31 in [issue 58](https://github.com/dfadler/pynkie/issues/58). Option sheet: [runtime forms and output layout](https://github.com/dfadler/pynkie/blob/prototype/output-options/docs/prototypes/output-options/README.md).
