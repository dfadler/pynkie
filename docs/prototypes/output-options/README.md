# Runtime forms and output layout: option sheet for what the compiler writes

Prepared for [issue 58](https://github.com/dfadler/pynkie/issues/58). It decides nothing: each numbered decision lists options, what each optimises and what it costs, and how the cost could be paid. "Leads on evidence" marks an option that a measurement or an existing ADR points to; the maintainer chooses.

Already fixed and not reopened here:

- Output is ES modules only, with `.d.ts` files and source maps. Values are plain, unfrozen JavaScript values. Sum types appear in `.d.ts` as discriminated unions and records as plain objects. The runtime form is the same in every build mode. Functions are not curried in output (ADR 0005).
- `Option` has the cases `Some` and `None`, "and the names appear in `.d.ts`" (ADR 0008).
- In `.d.ts`, parameters are plain types and results are branded types usable as the plain type (ADR 0012).
- Every failure keeps a trace beside its value that `handle` and equality never see. A platform package defines `main`. A service is a declaration (ADR 0014).
- Shipped output goes to `dist/`, the cache to `.pynkie/`. `pynkie.toml` holds entry modules and exposed modules (ADR 0015).
- `exports` has one entry per exposed module and no others: `"./Text/Lines": "./dist/Text/Lines.js"`, with the `.d.ts` beside the `.js`. Node 24 is the floor. Emitted modules use no top-level `await` (ADR 0016).
- The two syntax versions of the line counter must compile to identical JavaScript (issue 33).

## How to read the code samples

The line counter is the one in the [slice inventory](https://github.com/dfadler/pynkie/blob/prototype/slice-inventory/docs/prototypes/slice-inventory/README.md), with the service written as ADR 0014 declares it: `count` in `Text.Lines`; the failure cases `NoPath` and `NotFound(path: String)` and the service `FileSystem { read: String -> Effect<String, NotFound> }` in `Main`.

This is the baseline every option is shown against. An option's sample gives only the lines it changes; lines not shown are the baseline's.

```js
// dist/Text/Lines.js
import * as List from "@pynkie/std/List";
import * as String from "@pynkie/std/String";
export function count(text) {
  return List.length(String.lines(text));
}
//# sourceMappingURL=Lines.js.map
```

```ts
// dist/Text/Lines.d.ts
import type { Int } from "@pynkie/std/Int";
export declare function count(text: string): Int;
```

```js
// dist/Main.js (excerpt)
const NoPath = { tag: "NoPath" };
const NotFound = (path) => ({ tag: "NotFound", path });
export const nodeFs = { read: (path) => readFile(path, "utf8") };
```

```ts
// dist/Main.d.ts (excerpt; written only if Main's types are ever shown to TypeScript)
export type NoPath = { readonly tag: "NoPath" };
export type NotFound = { readonly tag: "NotFound"; readonly path: string };
export type FileSystem = { readonly read: (path: string) => Effect<string, NotFound> };
```

Guessed in the baseline and not decided anywhere: the package name `@pynkie/std` and its module names (ADR 0015 fixes only the `@pynkie/*` scope), the names `List.length` and `String.lines`, the boundary check on `text`, and how an `Effect` inside a record is typed for TypeScript (see "Gaps found" at the end).

## Part 1: what seven compilers emit

Facts were read by research subagents through a fetch tool that summarises pages, so a quoted literal is as the tool returned it. Entries marked † are from memory or inference and were not found on a page.

| | Case with fields | Case without fields | Option, Result | Record | TypeScript sees |
|---|---|---|---|---|---|
| **ReScript** | `{ TAG: "Submit", _0: x }`; an inline record puts its field names beside `TAG`; `@tag` renames `TAG` ([variant](https://rescript-lang.org/docs/manual/variant)) | the bare string `"Red"` | `None` is `undefined`, `Some(5)` is `5`; a nested `None` is a marker object ([null, undefined, option](https://rescript-lang.org/docs/manual/null-undefined-option), [PR 9025](https://github.com/rescript-lang/rescript/pull/9025)). Result: `{ TAG: "Ok", _0: v }`† | plain object | genType: `{ TAG: "A"; _0: number } \| { TAG: "B"; _0: string }`, `"Red" \| "Blue"`, `a \| undefined` ([TypeScript integration](https://rescript-lang.org/docs/manual/typescript-integration)) |
| **Gleam** | one class per case extending `CustomType`; labelled fields are `this.label`, unlabelled `this[0]` ([javascript.rs](https://github.com/gleam-lang/gleam/blob/main/compiler-core/src/javascript.rs)) | an instance, shared as one constant since 1.18 ([changelog](https://github.com/gleam-lang/gleam/blob/v1.18.1/CHANGELOG.md)) | `class Ok extends Result` with `this[0]`, in the prelude ([prelude.mjs](https://github.com/gleam-lang/gleam/blob/main/compiler-core/templates/prelude.mjs)); Option is an ordinary type | class instance | opt-in declarations: `export class Wibble<A> extends CustomType`, a union alias, and helper functions `Type$Variant`, `Type$isVariant` ([typescript.rs](https://github.com/gleam-lang/gleam/blob/main/compiler-core/src/javascript/typescript.rs), [externals](https://gleam.run/documentation/externals/)) |
| **PureScript** | `function One(value0) { this.value0 = value0 }`, matched with `instanceof`; no tag field ([book, chapter 10](https://book.purescript.org/chapter10.html)) | a singleton `Zero.value = new Zero()` | ordinary types† | plain object | nothing official†; `purescript-tsd-gen` last uploaded 2019 |
| **purs-backend-es** | field `tag` (string by default, integer by flag), fields `_1`, `_2` ([repository](https://github.com/aristanetworks/purescript-backend-optimizer)) | the tag value itself | ordinary types† | plain object | nothing |
| **Elm** | `{ $: 'Just', a: x }` in development, `{ $: 0, a: x }` under `--optimize` ([Expression.hs](https://github.com/elm/compiler/blob/master/compiler/src/Generate/JavaScript/Expression.hs), read on `master`, not the 0.19.1 tag) | `{ $: 'Red' }` in development; a bare integer under `--optimize` when every case is fieldless | `Just` `{ $: 0, a: x }`, `Nothing` `{ $: 1 }`† | plain object; field names shortened under `--optimize` | nothing official†; `elm-ts-interop` covers flags and ports |
| **Kotlin/JS** | a class, fields suffixed (`r_1`), matched with `instanceof`†; production builds minify member names ([IR compiler](https://kotlinlang.org/docs/js-ir-compiler.html)) | `object` behind a lazy `X_getInstance()` ([interop](https://kotlinlang.org/docs/js-to-kotlin-interop.html)) | `T?` is `T`, `null` or `undefined`; `kotlin.Result` is the raw value or a `Result.Failure(exception)` ([Result.kt](https://github.com/JetBrains/kotlin/blob/master/libraries/stdlib/src/kotlin/util/Result.kt)) | class instance | `.d.ts` for `@JsExport` declarations only, as classes |
| **Scala.js** | a class `$c_Lfoo_Circle` with fields `Lfoo_Circle__f_r`, tested with `instanceof` (derived from [NameGen.scala](https://github.com/scala-js/scala-js/blob/main/linker/shared/src/main/scala/org/scalajs/linker/backend/emitter/NameGen.scala), not observed output) | a module accessor `$m_s_None$()` | `Some` and `None$` classes | class instance | nothing official |
| **js_of_ocaml** | an array with the tag first: `[tag, 1, 2]` ([runtime representation](https://ocaml.org/p/js_of_ocaml/6.4.1/runtime-representation.html)) | an integer from 0 | `None` is `0`, `Some x` is `[0, x]`† | an array `[0, a, b]`; field names are lost | nothing official† |

| | Files | Imports between modules | Runtime | What starts `main` | Edition | Source maps |
|---|---|---|---|---|---|---|
| **ReScript** | one per module, beside the source or under `lib/`; suffix free (`.res.mjs`) ([build configuration](https://rescript-lang.org/docs/manual/build-configuration)) | relative† | the npm package `@rescript/runtime` ([12.0 release](https://rescript-lang.org/blog/release-12-0-0)) | top-level statements† | not stated | not shipped; on the [roadmap](https://www.rescript-lang.org/community/roadmap) |
| **Gleam** | one `.mjs` per module, under `build/`† | relative, `../{package}/{module}.mjs` across packages | `prelude.mjs` copied in, imported as `gleam.mjs` | `gleam run` writes a file holding `import { main } from "./{module}.mjs"; main();` ([run.rs](https://github.com/gleam-lang/gleam/blob/main/compiler-cli/src/run.rs)) | not stated | opt-in |
| **PureScript** | `output/Module.Name/index.js`† | `"../Other.Module/index.js"` | none† | `spago run` imports the entry and runs `main`; bundles get a generated `main();` | ES modules with `var` and `function` | opt-in |
| **Elm** | one file for the program | none | needed kernel code inlined | JavaScript calls `Elm.Main.init({ node })` ([interop guide](https://guide.elm-lang.org/interop/)) | ES5† | none† |
| **Kotlin/JS** | `per-module` (default), `whole-program` or `per-file` ([project setup](https://kotlinlang.org/docs/js-project-setup.html)) | by module file | the standard library as its own file† | a `main` function run at load† | `es5` default; `es2015`, `es2020` | yes† |
| **Scala.js** | one `main.js` by default; `ModuleSplitStyle` picks `FewestModules`, `SmallestModules` or `SmallModulesFor(packages)` ([modules](https://www.scala-js.org/doc/project/module.html)) | chosen by the linker | linked in | a module initialiser, when `scalaJSUseMainModuleInitializer` is set ([building](https://www.scala-js.org/doc/project/building.html)) | ES2015 default† | on by default |
| **js_of_ocaml** | one file for the program; separate compilation links with `jsoo_link` | none | linked in | top-level code at load† | ES2020 ([README](https://github.com/ocsigen/js_of_ocaml/blob/master/README.md)) | yes |

Three patterns stand out. Every compiler that TypeScript users call often (ReScript, purs-backend-es, Elm's development form) uses an object with a tag field. Every class-based form (Gleam, PureScript, Kotlin/JS, Scala.js) relies on `instanceof`. Elm and Kotlin/JS change the form between build modes, which ADR 0005 rules out for Pynkie.

## Part 2: what was measured

Run on 2026-12-30 on one machine (Apple M3 Pro, macOS 27.2.1) with Node 24.21.0 (V8 13.6), Bun 1.3.9, Deno 2.9.7 (V8 15.0) and the TypeScript 6.0.3 and 7.0.2 already installed there. The scripts were a few lines each in a scratch directory and are not kept.

**M1. Language features by runtime.** A probe script tested each feature by calling it or parsing it.

| Feature | Node 24.21 | Bun 1.3.9 | Deno 2.9.7 |
|---|---|---|---|
| Everything probed from ES2022 to ES2025 (class fields, `Error` cause, `toSorted`, `Object.groupBy`, `Promise.withResolvers`, RegExp `v` flag, `String.prototype.isWellFormed`, resizable `ArrayBuffer`, iterator helpers, `Set.prototype.union`, `Promise.try`, RegExp modifiers, `Float16Array`, `RegExp.escape`, JSON modules with import attributes) | yes | yes | yes |
| `Error.isError`, `Array.fromAsync`, `JSON.rawJSON` | yes | yes | yes |
| `Math.sumPrecise`, `Uint8Array.fromBase64`, `Iterator.concat` | **no** | yes | yes |
| `using` declarations | yes | **no** | yes |
| `Temporal` | **no** | **no** | yes |
| `ArrayBuffer.prototype.transferToImmutable` | no | no | no |
| Proper tail calls (a million-deep strict tail call) | no | yes | no |
| `import.meta.main` | yes | yes | yes |

**M2. Importing.** One package directory with `"type": "module"`.

| Import written in an emitted module | Node | Bun | Deno |
|---|---|---|---|
| `"./Text/Lines.js"` (relative, with extension) | loads | loads | loads |
| `"./Text/Lines"` (relative, no extension) | `ERR_MODULE_NOT_FOUND` | loads | Module not found |
| `"@pynkie/runtime"` (a package in `node_modules`) | loads | loads | loads |
| `"#runtime"` (through an `imports` field in `package.json`) | loads | loads | loads |
| `"linecount/Text/Lines"` (the package's own name, through `exports`) | loads | loads | loads |

**M3. Starting.** A module ending in `if (import.meta.main) main();` performs `main` when run directly and does nothing when imported, on all three. `process.exitCode = 3` set inside gives exit code 3 on all three. A `#!/usr/bin/env node` first line is accepted on all three and the file runs directly when executable.

**M4. `require()`.** A CommonJS file can `require()` an emitted ES module on all three. A module with one top-level `await` is refused: `ERR_REQUIRE_ASYNC_MODULE` on Node and Deno, an error naming the async module on Bun. This confirms ADR 0016's rule.

**M5. File-name case.** On this machine's default APFS volume, writing `dist/main.js` after `dist/Main.js` writes into the same file. A compiler-chosen file name must not differ from a module's file name only by case.

**M6. Two copies of one module.** A value made by one copy's class is not `instanceof` the other copy's class (`false` on all three). Comparing a string tag gives `true`.

**M7. A rejected plain object.** `Promise.reject({ tag: "NotFound", path: "x" })` left unhandled exits 1 on all three. Node's report is an `UnhandledPromiseRejection` that does not show the object's fields; Deno prints the object.

**M8. TypeScript on the candidate forms** (6.0.3 and 7.0.2 agree, `--strict`, `nodenext`).

- A `switch` on the tag narrows, with no error, for: an object with a string tag and named fields; with `_0` fields; with an integer tag; with a `unique symbol` tag; a tuple `["NotFound", string]` switched on `[0]`; and classes that each declare a literal `tag`.
- With a fieldless case as a bare string (`"NoPath" | { tag: "NotFound"; path: string }`), `f.tag` is an error (TS2339) until `typeof f === "string"` has been tested.
- An object literal `{ tag: "NotFound", path: "x" }` is accepted where the object form is expected, and refused (TS2741) where a class with a private member is expected.
- `type OptU<T> = T | undefined` makes `OptU<OptU<number>>` the same type as `OptU<number>`.
- A branded result `number & { ... }` is assignable to `number`, and `count("a") + 1` has type `number`.
- Two `.d.ts` files that each declare `declare const IntBrand: unique symbol` and `type Int = number & { readonly [IntBrand]: true }` give **incompatible** `Int` types (TS2345).
- Two `.d.ts` files that each declare `type Int = number & { readonly __pynkie: "Int" }` give **compatible** types.
- Two `.d.ts` files that each declare the alias inside `declare global { namespace Pynkie { ... } }` fail with TS2300, duplicate identifier.
- `--target es2025` is accepted by TypeScript 6.0.3; `es2026` is not.

**M9. Speed of the forms.** One loop builds a value and matches it, 20 million times, alternating a case with a field and a case without; each form in its own process, best of five.

| Form | Node | Bun | Deno |
|---|---|---|---|
| object, string tag, named field | 2.3 ns | 1.8 ns | 3.5 ns |
| object, string tag, `_0` field | 2.3 | 1.8 | 3.0 |
| object, integer tag | 2.2 | 1.7 | 2.7 |
| bare string for the fieldless case | 1.7 | 1.8 | 1.7 |
| class, `instanceof` | 3.9 | 1.8 | 9.4 |
| class, tag on the prototype | 4.0 | 2.1 | 2.1 |
| array `[tag, field]` | 2.5 | 2.5 | 3.0 |
| a fresh object for every fieldless case | 2.7 | 2.6 | 3.6 |

One machine and one loop shape. Run in one process, the first form measured was always the fastest by a factor of three, so the order of a benchmark matters more than the form. Speed does not separate the object forms.

## Part 3: decisions

### 1. The tag field's name

| | Option | Emitted | `.d.ts` |
|---|---|---|---|
| 1A | `tag` | `{ tag: "NotFound", path }` | `{ readonly tag: "NotFound"; readonly path: string }` |
| 1B | `type` | `{ type: "NotFound", path }` | `{ readonly type: "NotFound"; ... }` |
| 1C | `kind` | `{ kind: "NotFound", path }` | `{ readonly kind: "NotFound"; ... }` |
| 1D | `_tag` | `{ _tag: "NotFound", path }` | `{ readonly _tag: "NotFound"; ... }` |
| 1E | a name no field can have, `$` | `{ $: "NotFound", path }` | `{ readonly $: "NotFound"; ... }` |

- **1A** optimises reading: the word says what it is. Chosen by purs-backend-es; ReScript's `TAG` is the same word. Cost: a case may not have a field called `tag`. Paid by a compile error with a rename fix, or by 1E.
- **1B, 1C** optimise fit with hand-written TypeScript, which uses both† (`type` in Redux-style actions, `kind` in the TypeScript handbook's examples). Cost: `type` and `kind` are common field names in real data (`kind: "file"`), so the clash 1A has is frequent.
- **1D** optimises fit with the Effect library for TypeScript, whose tagged types use `_tag`†. Cost: an underscore in every `switch` a consumer writes.
- **1E** optimises freedom: every Pynkie field name stays available if field names cannot contain `$`. Chosen by Elm. Cost: `value.$` reads as noise in TypeScript.

Whichever is chosen is also the field every other decision here calls "the tag".

### 2. The fields of a case

| | Option | Emitted for `NotFound("x")` | `.d.ts` |
|---|---|---|---|
| 2A | Named, always | `{ tag: "NotFound", path: "x" }` | `{ readonly tag: "NotFound"; readonly path: string }` |
| 2B | Positional, always | `{ tag: "NotFound", _0: "x" }` | `{ readonly tag: "NotFound"; readonly _0: string }` |
| 2C | Named where the declaration names them, positional otherwise | as 2A for `NotFound(path: String)`, as 2B for `NotFound String` | follows |
| 2D | An array | `["NotFound", "x"]` | `readonly ["NotFound", string]` |
| 2E | A class per case | `new NotFound("x")`, with `tag` on the prototype | `declare class NotFound { readonly tag: "NotFound"; readonly path: string }` |

- **2A** optimises the consumer: `failure.path` in TypeScript, and JSON that explains itself. Cost: every field of every case needs a name in source, in both syntaxes. The inventory's G4 notes that the round-two Curry guide wrote positional fields (`Unreadable String`). Paid by the syntax decision requiring names, or by the compiler deriving one from the type (`string`, `int`), which is fragile.
- **2B** optimises independence from the syntax decision. Chosen by ReScript (`_0`), Elm (`a`), PureScript (`value0`). Cost: `_0` in consumer code and in JSON.
- **2C** optimises both: authors get what they wrote. Chosen by ReScript (inline records) and Gleam (labelled fields). Cost: the Paren and Curry versions of one program produce identical JavaScript only if both name the same fields, so naming becomes part of what "the same program" means, and the formatter's conversion must keep names.
- **2D** optimises size. Chosen by js_of_ocaml. TypeScript narrows it (M8). Cost: `failure[1]` in consumer code; ADR 0005's "discriminated unions" is met only in the tuple sense.
- **2E** optimises a constructor that TypeScript can call and a place for methods later. Chosen by Gleam, PureScript, Kotlin/JS and Scala.js. Cost: a consumer cannot write a case as an object literal if the class has any private member (M8), and matching by `instanceof` fails when two copies of a module are loaded (M6). Paid by matching on `tag` only, never `instanceof`; then the class adds nothing the object lacks except a prototype, and "plain values" (ADR 0005) is stretched.

Speed does not separate these (M9).

### 3. A case with no fields

| | Option | Emitted for `NoPath` | `.d.ts` |
|---|---|---|---|
| 3A | One shared object per case | `const NoPath = { tag: "NoPath" };` used everywhere | `{ readonly tag: "NoPath" }` |
| 3B | A fresh object at each use | `{ tag: "NoPath" }` written in place | the same |
| 3C | The bare tag value | `"NoPath"` | `"NoPath"` |

- **3A** optimises allocation and keeps one shape for every case, so `switch (f.tag)` covers all of them. Chosen by Elm, PureScript (`.value`) and Gleam since 1.18. Cost: values are unfrozen (ADR 0005), so a JavaScript caller that writes to the shared object changes it for the whole program. Paid by freezing only these shared objects, which amends "unfrozen", or by documenting it as the caller's breach.
- **3B** optimises isolation from that. Cost: an allocation per use (2.7 ns against 2.3 ns on Node in M9) and no identity to compare.
- **3C** optimises size and JSON. Chosen by ReScript and purs-backend-es. Cost: a type with both kinds of case is no longer one shape: `f.tag` is a type error until `typeof` is tested (M8), and the compiler's own matching needs two tests. An all-fieldless type becomes a plain string union, which is what a TypeScript author would write by hand; a rule "bare strings only when no case has fields" keeps that benefit, at the cost that adding a field to one case changes the runtime form of the others.

### 4. The tag's value

| | Option | Emitted | `.d.ts` |
|---|---|---|---|
| 4A | The case's name | `tag: "NotFound"` | `tag: "NotFound"` |
| 4B | An integer in declaration order | `tag: 1` | `tag: 1` |
| 4C | A name in `.d.ts` and development, an integer in release | differs by mode | differs by mode |

- **4A** optimises reading in a debugger, in JSON and in consumer code. Chosen by ReScript and purs-backend-es by default. Cost: longer output; reordering nothing, renaming a case is a breaking change to JavaScript callers (it already is to Pynkie callers).
- **4B** optimises size and makes dense `switch` tables possible. Chosen by js_of_ocaml and by Elm under `--optimize`. Cost: `case 1:` in consumer code, and reordering cases in source silently changes the meaning of stored data. Paid by emitting a `const enum`-like object of names beside it, which is a second thing to keep in step.
- **4C** is what Elm does. It contradicts ADR 0005's "the same in every build mode" and is listed only because it is the usual way to get both.

For a closed sum type the checker knows which type a value has, so two types may both have a case called `Empty`. Failure cases are different: see decision 6.

### 5. `Option` and `Result`

`Result`'s case names are not fixed by any ADR (inventory A12); `Ok` and `Err` below are placeholders.

| | Option | Emitted | `.d.ts` |
|---|---|---|---|
| 5A | Ordinary sum types | `{ tag: "Some", value: x }`, shared `{ tag: "None" }`; `{ tag: "Ok", value: v }`, `{ tag: "Err", error: e }` | `type Option<T> = { readonly tag: "None" } \| { readonly tag: "Some"; readonly value: T }` |
| 5B | `Option` unboxed, `Result` ordinary | `Some(5)` is `5`, `None` is `undefined`, a nested `None` is a marker object | `type Option<T> = T \| undefined` |
| 5C | 5A plus constructor and test functions for JavaScript callers | as 5A, and `Option.some(x)`, `Option.isSome(o)` exported | as 5A, plus the functions |

- **5A** optimises one rule: the two types follow decisions 1 to 4 like any other. It is what ADR 0008's "the names appear in `.d.ts`" describes. Chosen by Elm, PureScript and Gleam. Cost: an allocation per `Some`, and a TypeScript caller writes `{ tag: "Some", value: 1 }` where it would write `1`. The allocation is paid by the optimiser removing an `Option` that never leaves a function.
- **5B** optimises the boundary: an optional result is what TypeScript already calls optional. Chosen by ReScript, Melange and Kotlin/JS. Cost: `Option<Option<T>>` cannot be `T | undefined` (M8), so a marker object is needed and the form depends on nesting depth, which a generic function cannot know; ReScript pays this with a runtime check on every `Some`. It also amends ADR 0008, since `Some` and `None` would no longer appear, and blurs ADR 0003's "no `null`, `undefined`" at the boundary.
- **5C** optimises the JavaScript caller without changing the form. Chosen by Gleam (`Result$Ok`, `Result$isOk`). Cost: more exported surface to keep stable. It is addable later without breaking 5A.

### 6. A failure case

Failure cases are declared and resolve through imports (ADRs 0006 and 0014), and an `Effect`'s failure set is open. So two modules may each declare a `NotFound`, both can reach one `handle`, and the runtime must tell them apart without knowing a type. That is the difference from decision 4.

| | Option | Emitted for `Main.NotFound("x")` | `.d.ts` |
|---|---|---|---|
| 6A | A sum-type case with the bare name as tag | `{ tag: "NotFound", path: "x" }` | `{ readonly tag: "NotFound"; readonly path: string }` |
| 6B | Tag qualified by module | `{ tag: "Main.NotFound", path: "x" }` | `tag: "Main.NotFound"` |
| 6C | Tag qualified by package and module | `{ tag: "linecount/Main.NotFound", path: "x" }` | `tag: "linecount/Main.NotFound"` |
| 6D | Identity, not a name | `{ tag: NotFound$tag, path: "x" }` with `export const NotFound$tag = Symbol("Main.NotFound")` | `tag: typeof NotFound$tag` (narrowing measured, M8) |
| 6E | An `Error` subclass per case | `new NotFound("x")`, where `class NotFound extends Error` | `declare class NotFound extends Error { readonly tag: "NotFound"; readonly path: string }` |

- **6A** optimises sameness with sum types and the shortest consumer code. Cost: two same-named cases from different modules are one case at run time, so an arm written for one silently handles the other. Paid by the compiler refusing a program in which two same-named failure cases can meet in one effect, which makes a dependency adding a case able to break a build, the thing ADR 0011 set out to prevent.
- **6B** optimises uniqueness inside a package at little cost in reading. Cost: two packages can both have a module `Main` or `Errors`; the clash is rarer, not gone.
- **6C** optimises uniqueness: npm names are unique. Cost: the package name is now in the emitted JavaScript, so the Paren and Curry line counters produce identical output only if both packages have the same name (decision 17), and renaming a package changes every tag. Long tags in every `switch`. Paid in consumer code by exporting each tag as a named constant.
- **6D** optimises uniqueness with nothing to spell. Cost: a symbol is not JSON, does not survive `structuredClone` or a worker boundary†, and two loaded copies of a module give two symbols, the same failure as `instanceof` in M6. `Symbol.for("linecount/Main.NotFound")` repairs the copies and is then 6C with extra steps.
- **6E** optimises the JavaScript side: a rejected `Promise` carries a real `Error` with a stack, which every tool expects. Effect's `Data.TaggedError` does this†; Kotlin's `Result.Failure` wraps an exception. Cost: not a plain value (ADR 0005), a stack captured at every failure even when it is handled a line later, and `instanceof` across copies (M6). The trace ADR 0014 requires is kept beside the value by the runtime in every option, so 6E's stack would be a second one.

Where the trace lives is the runtime's business in all five: ADR 0014 keeps it out of the value. Decision 7 covers what a JavaScript caller sees.

### 7. What a JavaScript caller gets when an exported `Effect` fails

ADR 0005: "An exported `Effect` is a function returning a `Promise`." It does not say of what. Suppose `Main` exported `run: Effect<Unit, NoPath | NotFound>`.

| | Option | Emitted behaviour | `.d.ts` |
|---|---|---|---|
| 7A | Reject with the failure value | `await run()` throws `{ tag: "NotFound", path: "x" }` | `export declare function run(): Promise<void>` |
| 7B | Reject with one `Error` class that wraps it | throws a `PynkieFailure` whose `.failure` is the value and whose `.trace` and message come from ADR 0014's trace | the same, plus an exported `PynkieFailure<F>` type and a type guard |
| 7C | Never reject for a typed failure; resolve to a `Result` | `await run()` returns `{ tag: "Err", error: { tag: "NotFound", path: "x" } }`; only a crash rejects | `export declare function run(): Promise<Result<void, NoPath \| NotFound>>` |
| 7D | Two exports | `run()` as 7B and `run.result()` as 7C | both |

- **7A** optimises smallness. Cost: TypeScript types a caught value as `unknown`, so the failure set is lost; lint rules object to rejecting with a non-`Error`†; an unhandled one prints without its fields on Node (M7); the trace has nowhere to ride.
- **7B** optimises fit with JavaScript habits and gives the trace a carrier. Cost: the failure set is still invisible to TypeScript's checker; the guard recovers it by hand.
- **7C** optimises types: it is the only option in which TypeScript sees which failures can happen, and typed failures and crashes stay two channels as ADR 0006 has them. Cost: a JavaScript caller who expects `try`/`catch` gets a value to inspect, and the simple case `const n = await run()` needs an unwrap. Paid by 7D.
- **7D** optimises both callers. Cost: two calling conventions to document and keep stable.

### 8. Records

Fixed: a record is a plain object with its field names. Open: the order fields are written in, and what `.d.ts` says about mutation.

| | Option | Emitted for `{ read: f, close: g }` | `.d.ts` |
|---|---|---|---|
| 8A | Fields in the order the literal writes them | `{ read: f, close: g }` | `{ readonly read: ...; readonly close: ... }` in the type's written order |
| 8B | Fields in one canonical order (sorted by name) | `{ close: g, read: f }` | sorted |
| 8C | The order of the type's declaration, sorted when the type is inferred | `{ read: f, close: g }` for a declared type | declaration order |

and independently:

| | Option | `.d.ts` |
|---|---|---|
| 8R | `readonly` on every field | `{ readonly read: (path: string) => ... }` |
| 8M | Plain fields | `{ read: (path: string) => ... }` |

- **8A** optimises matching the source. Cost: records are structural (ADR 0003), so `{ a, b }` and `{ b, a }` are one type with two runtime layouts; engines give them different hidden shapes†, `JSON.stringify` output differs between two values the language calls equal, and the Paren and Curry versions must write fields in the same order to compile identically.
- **8B** optimises one layout per type and output that does not depend on how a literal was typed. Cost: `JSON.stringify` and a debugger show fields sorted, not as the author declared them, and evaluation order of the field expressions must still follow the source, so the compiler emits temporaries when the two orders differ.
- **8C** optimises both where a declaration exists. Cost: two rules, and adding a declaration for a type that was inferred changes its layout.
- **8R** optimises telling the TypeScript caller the truth: Pynkie will not see a later write as a change it expects. Cost: a caller building a record in steps must cast; arrays would need `readonly T[]` to match, which many TypeScript functions do not accept†.
- **8M** optimises ease of calling. Cost: the `.d.ts` permits what the language forbids, with nothing to detect it (values are unfrozen).

A record update (`record with { ... }`) compiles to a spread or to a literal listing every field. The spread keeps the original's order; the literal follows the option chosen here.

### 9. The service record

Under ADR 0014 a service is a declaration, and `provide` takes a record of them (ADR 0008).

| | Option | Emitted for the line counter | `.d.ts` |
|---|---|---|---|
| 9A | A plain record of functions, kept under the service's bare name | `const nodeFs = { read: (path) => readFile(path, "utf8") };` provided as `{ FileSystem: nodeFs }` | `type FileSystem = { readonly read: (path: string) => Effect<string, NotFound> }` |
| 9B | The same record, kept under a qualified name | provided as `{ "linecount/Main.FileSystem": nodeFs }` | the same type |
| 9C | The same record, kept under an exported key | `export const FileSystem$key = Symbol("Main.FileSystem")`; provided in a `Map` | the same type, plus the key |
| 9D | No record: one entry per function | provided as `{ "Main.FileSystem.read": (path) => ... }` | one function type per field |

- **9A** optimises reading a provided set in a debugger. Cost: the same clash as 6A: two packages that each declare `Logger` share one slot. ADR 0014 rejected services as record field names for exactly this reason, so the runtime key must not reintroduce it.
- **9B, 9C** are 6C and 6D applied to services, with the same costs: the package name in output, or symbol identity across copies.
- **9D** optimises the call: `FileSystem.read(path)` is one lookup, not two. Cost: the step that yields a whole service as a value (`fs <- service(FileSystem)`, ADR 0014) must build a record on demand, and a test that overrides one function with `with` no longer maps to one object.

The record itself follows decision 8. Whatever qualifies a failure tag in decision 6 is the obvious way to qualify a service key, so the two are best chosen together.

### 10. The ECMAScript edition floor

What the compiler would actually use bears on this: `String.prototype.isWellFormed` (ES2024) is the cheap form of ADR 0012's scan of a foreign string; `BigInt` (ES2020) carries the 64-bit integers; `Error` cause (ES2022) can link a crash to its origin. Nothing in ADRs 0012 to 0014 needs a feature past ES2024.

| | Option | Emitted | First browser versions that have all of it |
|---|---|---|---|
| 10A | ES2022 | `count` unchanged; the string scan is a hand-written loop | Chrome 94, Firefox 93, Safari 16.4† |
| 10B | ES2024 | the scan is `text.isWellFormed()` | Chrome 119, Firefox 145 (`Atomics.waitAsync`; 128 without it), Safari 17.4 |
| 10C | ES2025 | iterator helpers, `Set` methods, `Promise.try` usable in the runtime | Chrome 136, Firefox 138, Safari 26 (RegExp modifiers; 18.4 without them) |
| 10D | Node 24's own feature set | adds `using`, `Error.isError` | not an edition |
| 10E | A rule, not an edition: the newest edition every supported runtime has shipped for N months, restated per Pynkie edition | varies | varies |

- **10A** optimises reach and bundlers: every current tool's default target accepts it. Cost: the compiler writes by hand what ES2024 gives it, and the stated floor is lower than the runtime floor (Node 24) allows, to no one's benefit on servers.
- **10B** optimises a floor that matches what the compiler needs. All three runtimes have every ES2024 feature probed (M1). Cost: Firefox gained `Atomics.waitAsync` only in 145; stating ES2024 while never emitting that function is honest only if the statement says so.
- **10C** optimises using the platform: it is the highest edition all three runtimes fully pass (M1), and TypeScript 6 has an `es2025` target and library (M8). Cost: Safari 26 is recent; a browser application for older Safari needs a bundler to lower syntax, and bundlers lower syntax but not library functions, so the runtime must avoid ES2025 library calls or ship fallbacks.
- **10D** optimises nothing ADR 0005 asks for: Bun lacks `using` (M1), and ADR 0005 requires Bun.
- **10E** optimises not reopening this. "Baseline" for browsers is such a rule†. Cost: the floor is a date-dependent lookup, and ADR 0005's "states one ECMAScript edition" becomes "states one per Pynkie edition". Since editions are per package and a new compiler compiles old ones, an old edition's floor must stay emittable forever.

ES2026 is not available as a floor: Node 24.21 lacks `Math.sumPrecise`, `Uint8Array.fromBase64` and `Iterator.concat` (M1). Proper tail calls exist only on Bun (M1), which is why ADR 0013 does not rely on them. An immutable `ArrayBuffer`, which ADR 0012 mentions for `Bytes`, is in none of the three.

A separate point for whoever writes the ADR: the floor has a syntax part (which a bundler can lower) and a library part (which it cannot). Stating them separately costs one more line and removes the Firefox caveat in 10B.

### 11. File names in `dist/`, and how emitted modules import each other

Fixed by ADR 0016 for an exposed module: `dist/Text/Lines.js` with `dist/Text/Lines.d.ts` beside it.

**Which files exist.**

| | Option | `dist/` for the line counter |
|---|---|---|
| 11A | Every module at its path; `.d.ts` for every module | `Text/Lines.js`, `Text/Lines.d.ts`, `Text/Lines.js.map`, `Main.js`, `Main.d.ts`, `Main.js.map` |
| 11B | Every module at its path; `.d.ts` only for exposed modules | as 11A without `Main.d.ts` |
| 11C | Exposed modules at their path; the rest under a reserved directory | `Text/Lines.*`, `_internal/Main.js`, `_internal/Main.js.map` |

- **11A** optimises one rule, and lets TypeScript inside the same project import any module by relative path (decision 18C and 18D need this). Cost: `.d.ts` files for modules no one outside may import, which look like API.
- **11B** optimises a `dist/` whose `.d.ts` files are exactly the public surface. Cost: decision 18C stops working, and a `.d.ts` that mentions a type from an unexposed module must inline it.
- **11C** optimises a visible line between public and private. Cost: a module's output path changes when it is exposed, which changes every relative import of it and its source map path.

Two additions cost little and are independent: a declaration map (`Lines.d.ts.map`) so that "go to definition" in a TypeScript editor lands in the Pynkie source, which fits ADR 0005's rule that libraries publish source; and a reserved directory name for compiler-written files (`dist/_pynkie/`) that no module path can take. A reserved name must not differ from a module's by case only (M5).

**How one emitted module names another.**

| | Option | Emitted in `dist/Main.js` |
|---|---|---|
| 11P | Relative path with extension | `import * as Lines from "./Text/Lines.js";` |
| 11Q | The package's own name through `exports` | `import * as Lines from "linecount/Text/Lines";` |
| 11S | A private `#` specifier through an `imports` field | `import * as Lines from "#Text/Lines";` |

- **11P** optimises running anywhere with no resolution step: it loads on all three runtimes (M2) and in a browser with no bundler. The extension is required on Node and Deno (M2). Chosen by Gleam, PureScript and ReScript. Cost: none found within a package.
- **11Q** optimises nothing for unexposed modules, which `exports` does not list, and puts the package name into the output (see 6C).
- **11S** optimises short stable specifiers. Loads on all three (M2). Cost: `imports` becomes a fourth compiler-owned `package.json` field, amending ADR 0016, and a browser needs an import map.

**Across packages** an emitted module imports `"@scope/text/Text/Lines"`, which is the only path `exports` allows. This leaves a gap that needs an answer from the maintainer. ADR 0011 says "a compiled module can import a file its source never names (the module holding an instance)", and an instance may live in any module of its package, exposed or not. `exports` blocks an import of an unexposed module from another package (`ERR_PACKAGE_PATH_NOT_EXPORTED`, run in the manifest research). Ways to close it:

- **11X.** The compiler adds one `exports` entry for a generated module that re-exports every instance of the package (`"./_pynkie/instances"`). Cost: amends ADR 0016's "one entry per exposed module and no others"; importing one instance loads the module of every instance unless the entry is a pattern.
- **11Y.** An instance may be declared only in an exposed module. Cost: narrows ADR 0011.
- **11Z.** Applications never import a dependency's compiled JavaScript: they compile dependencies from published source (ADR 0005 has libraries publish it), so the question arises only for JavaScript callers, who do not import instances. Cost: every application build compiles its dependencies, which ADR 0016 rejected for conditional modules on build-time grounds; a per-dependency cache in `.pynkie/` pays most of it.

### 12. Where the runtime lives

"The runtime" is what performs effects, holds the heap stack of ADR 0013 and reports failures. It is separate from the standard library, though they could ship together.

| | Option | Emitted in `dist/Main.js` |
|---|---|---|
| 12A | Inlined into each module that needs it | no import; the needed functions appear in the file |
| 12B | One file per package, copied in by the compiler | `import * as $rt from "./_pynkie/runtime.js";` |
| 12C | An npm package | `import * as $rt from "@pynkie/runtime";` |
| 12D | 12C for libraries; an application's release build links its own copy | library: as 12C; application: as 12B |

`count` imports no runtime under any option: it is pure and shallow.

- **12A** optimises a module that stands alone. Cost: the scheduler and the heap stack must be one instance per program, so only stateless helpers can be inlined, and the stateful core still needs 12B or 12C. Elm inlines because it emits one file.
- **12B** optimises a package with no runtime dependency to install or resolve; it loads in a browser as is. Chosen by Gleam. Cost: an application with five Pynkie dependencies loads six runtimes, possibly of six compiler versions, and effects cross between them. ADR 0013 says the heap stack's layout is shared by the runtime and the code generator and may change, so mixed copies need that layout frozen as a versioned interface.
- **12C** optimises one runtime per program: the package manager deduplicates it, and a fix ships without recompiling anything. Chosen by ReScript; Kotlin/JS ships its library as a separate file. Loads on all three (M2). Cost: compiled JavaScript from an old compiler meets a newer runtime, so the runtime's interface to generated code is a compatibility surface with a version range in every package's dependencies; two major versions installed together are two schedulers. A browser with no bundler needs an import map†.
- **12D** optimises both ends: libraries stay small and share, and a deployed application is self-contained and may be optimised together with its runtime. Scala.js and js_of_ocaml link the runtime in. Cost: two layouts to test. It pairs with 11Z.

ADR 0015 already puts the standard library in `@pynkie/*`, so one npm dependency exists in every option; 12C adds a second or folds the runtime into it.

### 13. What makes a built application start performing `main`

ADR 0014: the platform package says what `main` must be and the runtime provides the platform's services. ADR 0015: `pynkie.toml` names entry modules.

| | Option | Emitted | Started with |
|---|---|---|---|
| 13A | The entry module ends with a start call | last line of `dist/Main.js`: `$platform.start(main);` | `node dist/Main.js notes.txt` |
| 13B | The same call behind a guard | `if (import.meta.main) $platform.start(main);` | `node dist/Main.js notes.txt` |
| 13C | A separate start file per entry module, written from the platform's template | `dist/_pynkie/start/Main.js`: `#!/usr/bin/env node` then `import { main } from "../../Main.js"; import { start } from "@pynkie/cli-platform/start"; start(main);` | `node dist/_pynkie/start/Main.js notes.txt`, or a `bin` entry pointing at it |
| 13D | Nothing in `dist/` starts it | none | `pynkie run -- notes.txt`, or a launcher the platform package installs |

- **13A** optimises the shortest command. ReScript's top-level statements work this way. Cost: importing `Main` runs the program, so a test, a TypeScript consumer or a tool that imports it starts it; the module has a side effect, which works against ADR 0005's tree-shaking.
- **13B** optimises the short command without that. It works on all three runtimes (M3). Cost: Node documents `import.meta.main` as added in 24.2.0 at stability "1.0 Early development", so the Node floor becomes 24.2 and rests on an unfinished feature; a browser has no such property, so a browser platform needs a different mechanism anyway.
- **13C** optimises a `Main` that is an ordinary module and a start that the platform controls, which is what ADR 0014's "a browser platform declares a different entry point" needs. Chosen by Gleam (a generated file), Scala.js (a module initialiser) and PureScript bundles. Cost: one more file and a longer command; the file's name must not collide with a module by case (M5), which the reserved directory handles. The short command returns through a `bin` entry, but `bin` is the author's field under ADR 0016: either the author writes it or the compiler gains a fourth field.
- **13D** optimises a `dist/` with no executable code path in it. `spago run` works this way. Cost: a deployed application needs `pynkie` or a launcher installed where it runs.

In every option the exit code is the platform's to set; `process.exitCode` behaves the same on all three runtimes (M3).

### 14. Where the branded types are declared

ADR 0012: results are branded types still usable as the plain type. Two questions: the form of the brand, and the file it is in.

| | Option | `.d.ts` for `count` |
|---|---|---|
| 14A | Written out in each `.d.ts` that uses it, brand by string | `type Int = number & { readonly __pynkie: "Int" }; export declare function count(text: string): Int;` |
| 14B | One file per package | `import type { Int } from "../_pynkie/types.js";` |
| 14C | An npm package, brand by string | `import type { Int } from "@pynkie/std/Int";` where that file has `export type Int = number & { readonly __pynkie: "Int" }` |
| 14D | An npm package, brand by `unique symbol` | the same import; the file has `declare const IntBrand: unique symbol; export type Int = number & { readonly [IntBrand]: true }` |
| 14E | A global namespace | `export declare function count(text: string): Pynkie.Int;` |

- **14A** optimises a `.d.ts` with no import: it type-checks with nothing installed. Two files' copies are compatible (M8). Cost: a consumer who wants to name the type has no single place to import it from, and the definition is repeated in every file.
- **14B** optimises one definition per package with no dependency. Cost: a consumer can name it only if `exports` lists the file, which is an entry beyond the exposed modules (ADR 0016). With a string brand two packages' types agree; with a symbol they do not (M8).
- **14C** optimises one name every consumer and every package uses, in a package that is already a dependency. Two installed versions still agree, because the brand is structural (M8). Cost: the types resolve only where the package is installed, and anyone can forge the brand with a cast or an object literal type. The cast is true of every brand; ADR 0012's boundary check, not the brand, is what guards parameters.
- **14D** optimises a brand that cannot be written by hand and does not show as a property in completions. Cost: two copies of the package (two versions, or one under pnpm's isolation for two dependants) are two symbols and so two incompatible `Int` types, measured as TS2345 in M8. Paid by making the types package a peer dependency so one copy exists, which adds an install step for consumers.
- **14E** optimises no import at all. Cost: it fails as soon as two files declare it (TS2300, M8), so it needs one declaring file, which is 14C or 14D plus a global, and it adds a global name to every consumer's program.

In every option `const n: number = count("a\nb\n")` type-checks (M8), which is what issue 33's consumer test needs. The sized integers follow the same choice, with `bigint & ...` for the 64-bit ones.

### 15. What a whole-program release build emits (inventory C11)

ADR 0005: applications are compiled whole-program for release. Libraries are always per module, so this arises only for an application, and matters to a JavaScript importer only if an application can expose modules (decision 18).

| | Option | `dist/` after a release build of the line counter |
|---|---|---|
| 15A | The same files as a development build | `Text/Lines.js`, `Main.js` and the rest of 11's list; the optimiser works across modules but writes each module's code back to its own file |
| 15B | One file per entry module, and each exposed module as a thin file that re-exports from it or from a shared chunk | `Main.js` (everything), `Text/Lines.js`: `export { count } from "./_pynkie/chunk-1.js";` |
| 15C | One file per entry module holding everything it needs, and exposed modules compiled separately as in development | `Main.js` (with its own copy of `count`), `Text/Lines.js` (the per-module build) |
| 15D | A setting | any of the above |

In all four the `.d.ts` files and the `exports` entries are the same in both modes, so a TypeScript consumer cannot tell the modes apart by types or paths.

- **15A** optimises one layout to document, debug and test, and makes "identical in both modes" checkable file by file. Cost: optimisations that move code between modules (inlining `count` into `Main`, the regrouping ADR 0013 allows for cross-module recursion) are limited to what can be written back per module, and the application loads many files. Paid by letting inlined copies exist in the importing file while the original stays exported.
- **15B** optimises load time and whole-program optimisation while keeping every exposed path valid. Chosen by Scala.js (`FewestModules`) and by bundlers generally. Cost: an exposed module's file is a facade, so its source map and "go to definition" pass through a chunk, and chunk names must be deterministic for the identical-output test.
- **15C** optimises the entry file alone: it is self-contained and maximally optimised. Cost: `count` exists twice. That is harmless only if no runtime form depends on identity: with class-based or symbol-based forms (2E, 6D, 6E, 9C) a value from one copy fails the other's test (M6). With string tags it is only bytes.
- **15D** optimises not deciding. Kotlin/JS (`per-module`, `whole-program`, `per-file`) and Scala.js (`ModuleSplitStyle`) both expose it. Cost: every layout must pass the both-modes test, and the first slice still needs a default.

### 16. What "identical JavaScript" compares (inventory A17, C12)

A source map for `Main.p.pnk` and one for `Main.c.pnk` differ in `sources`, `sourcesContent` and `mappings` and always will.

| | Option | The test |
|---|---|---|
| 16A | Bytes of every `.js` and `.d.ts`; maps not compared | `diff -r --exclude='*.map' paren/dist curry/dist` |
| 16B | 16A, plus the maps' `names` and scope names must be equal | 16A and a comparison of two fields of each map |
| 16C | Bytes after removing a listed set of lines | strip `//# sourceMappingURL` and any position literals, then compare |
| 16D | The serialized middle stage (ADR 0009) is compared; JavaScript follows | `pynkie build --emit=ir` on both, compare; plus 16A |

- **16A** optimises a test anyone can run with `diff`. It needs four things to be true of the output, each a small decision in itself:
  - Source maps are separate files, never inline. The comment `//# sourceMappingURL=Lines.js.map` is then identical in both, because the output file name is.
  - No source path, line or column appears in the `.js`. ADR 0014's failure trace and ADR 0007's hole reports need positions, so they must come from somewhere else: from the map at report time, which requires the map to be deployed; or from site numbers, where the compiler numbers each raise site in the order of the shared tree (the same number in both syntaxes) and writes a side table `Main.sites.json` from number to file and line. Site numbers keep traces working in production with no map loaded, at the cost of one more file per module.
  - No generated name is derived from a source position or from the syntax.
  - The package name is not in the `.js`, or both packages have the same name (decisions 6C, 9B, 11Q, 17).
- **16B** optimises catching one more real bug: ADR 0005 promises that debuggers show Pynkie names, and the two syntaxes should give the same names. Cost: a custom comparison in the test.
- **16C** optimises tolerance: positions could stay in the JavaScript. Cost: the test's strip list becomes the definition of "identical", and it grows.
- **16D** optimises finding the difference where it starts: if the two front ends produce one tree (ADR 0004), the serialized middle stage is equal before any JavaScript exists. Cost: the middle stage must have a canonical serialized form from the first slice, and must itself carry no positions inline.

If a debug identifier is ever written into the output (the source map proposal's `debugId`†), it must be derived from the JavaScript's bytes, not the map's, to stay equal.

### 17. How the two syntax versions are laid out as packages (inventory C1)

ADR 0008: a module may not exist in both forms.

| | Option | Layout |
|---|---|---|
| 17A | Two packages with different names | `linecount-paren/{pynkie.toml, package.json, src/}`, `linecount-curry/{...}`, `consumer/` |
| 17B | Two directories whose `package.json` has the same `name` | as 17A, both named `linecount` |
| 17C | One package, two source roots, built twice | `linecount/{pynkie.toml, package.json, paren/, curry/}`; `pynkie build --source-root=curry --out-dir=dist-curry` |
| 17D | One hand-written version; the other produced by `pynkie convert` during the test | `linecount/src/*.p.pnk`; the test converts into a temporary directory, builds both, compares |
| 17E | Two packages, each mixing syntaxes | `linecount-a/src/{Text/Lines.p.pnk, Main.c.pnk}`, `linecount-b/src/{Text/Lines.c.pnk, Main.p.pnk}` |

- **17A** optimises using only what exists: a package is a directory with a project file. Cost: the package name must not reach the emitted JavaScript, which rules out 6C, 9B and 11Q, or the test fails for a reason unrelated to syntax.
- **17B** optimises freedom in those decisions. Cost: two packages that can never be installed together, and a name that says nothing about which is which.
- **17C** optimises one `package.json` and one name. Cost: `pynkie.toml`'s fields are undecided, and a source root chosen by flag means `exports` and the committed fields of ADR 0016 describe only one of the two builds.
- **17D** optimises one source of truth and tests the converter of ADR 0015 as well. Cost: issue 33 says "written twice"; a converted file is not a second hand-written one, and a converter bug and a compiler bug can cancel. Paid by keeping both hand-written versions and adding, as a further check, that converting each gives the other (the command-line option sheet's walkthrough does this).
- **17E** optimises coverage: it also proves that a Paren module and a Curry module import each other, which ADR 0004 promises and 17A never exercises. Cost: neither package is "the Curry version", so the documentation value of the pair drops. It combines with 17A as a third and fourth package.

### 18. May an application expose a module that TypeScript imports? (inventory C6)

The glossary says an application is a package "that nothing else depends on". Issue 33 has a TypeScript file import `count`.

| | Option | The consumer writes |
|---|---|---|
| 18A | An application may list exposed modules | `import { count } from "linecount-paren/Text/Lines";` |
| 18B | The pure module is a library package; the application depends on it | `import { count } from "lines-paren/Text/Lines";` |
| 18C | The consumer imports the file by relative path, outside `exports` | `import { count } from "../linecount-paren/dist/Text/Lines.js";` |
| 18D | The TypeScript file lives inside the application's package | `import { count } from "./dist/Text/Lines.js";` |

- **18A** optimises the smallest first program. ADR 0015 already puts "entry modules" and "exposed modules" in one `pynkie.toml`, which reads as allowing both. Cost: the glossary changes to "nothing imports its `main`"; ADR 0011's rule that only the application may declare a missing instance rested on nothing depending on it, so an exposed application module must not export anything whose meaning depends on such an instance; and decision 15 becomes live, since a whole-program build must still serve the exposed path.
- **18B** optimises keeping the definition and makes the first slice cross a package boundary: an import through `exports`, a shared runtime (decision 12), and a published `.d.ts` are all exercised. Cost: four Pynkie packages for two syntaxes, and the cross-package questions (11X to 11Z, dependency resolution) enter the first slice.
- **18C** optimises changing nothing: TypeScript finds the sibling `.d.ts` for a relative path without reading `exports` (manifest research). It is what the inventory's G18 guessed. Cost: it tests a path no real consumer should use, it needs a `.d.ts` for a module that is not exposed (11A), and a release build must keep that file (15A or 15C).
- **18D** optimises a common real case, a project that is part TypeScript and part Pynkie. Cost: it raises its own undecided questions (which tool builds first, whether the TypeScript sees `dist/` or the source), and it is not what issue 33 describes.

## Gaps found that are not among the seven questions

- **`Effect` inside a record or as a function's result, in `.d.ts`.** ADR 0005 says an exported `Effect` "is a function returning a `Promise`". The service record's field is a function returning an `Effect`. Whether TypeScript sees `(path: string) => Promise<string>` or `(path: string) => () => Promise<string>` or an opaque `Effect` type is not stated. The samples write `Effect<string, NotFound>` and leave it open.
- **Where the boundary check sits.** ADRs 0005 and 0012 check an exported function's parameters. If `count` is the checked function, Pynkie callers pay the check too; if the export is a checked wrapper around an unchecked function, a module has two functions per export and the samples above gain a line.
- **Instances in unexposed modules** (decision 11, 11X to 11Z).
- **`bin`.** A command-line application needs a `bin` entry to be installable as a command, and ADR 0016 leaves that field to the author (decision 13C).
- **Positions in output** (decision 16A): ADR 0014's trace needs them and the identical-output test forbids them in the `.js`.

## Summary

| # | Decision | Options | Leads on evidence |
|---|---|---|---|
| 1 | Tag field name | `tag`; `type`; `kind`; `_tag`; `$` | none |
| 2 | Fields of a case | named; positional; as declared; array; class | named or as declared; depends on the syntax decision |
| 3 | Case with no fields | shared object; fresh object; bare value | shared object (one shape, M8) |
| 4 | Tag value | name; integer; differs by mode | name (4C contradicts ADR 0005) |
| 5 | `Option` and `Result` | ordinary sums; unboxed `Option`; sums plus helper functions | ordinary sums (ADR 0008) |
| 6 | Failure case | bare tag; module-qualified; package-qualified; symbol; `Error` subclass | none; bare tags clash, the rest each cost something |
| 7 | A failed exported `Effect` | reject with the value; reject with a wrapper `Error`; resolve to `Result`; both | none |
| 8 | Records | literal order, canonical order or declaration order; `readonly` or not | none |
| 9 | Service record | record under bare name; under qualified name; under a key; one entry per function | none; follows decision 6 |
| 10 | Edition floor | ES2022; ES2024; ES2025; Node 24's set; a rule | ES2024 or ES2025 (M1); 10D fails on Bun |
| 11 | Files and imports | every module with or without `.d.ts`, or a private directory; relative, self-named or `#` imports | relative with extension (M2) |
| 12 | Runtime location | inlined; one file per package; npm package; package for libraries and linked for applications | none |
| 13 | Starting `main` | call at module end; guarded call; separate start file; nothing in `dist/` | separate start file, weakly (ADR 0014's platforms; 13B rests on an early-stage Node feature) |
| 14 | Branded types | inline; per package; npm package by string; npm package by symbol; global | a string brand (M8: symbols in two files are incompatible) |
| 15 | Whole-program output | same files; facades over chunks; duplicated; a setting | none; 15C needs string tags (M6) |
| 16 | Identical JavaScript | `.js` and `.d.ts` bytes; plus map names; stripped bytes; middle stage | bytes with separate maps |
| 17 | Two syntax versions | two names; one name twice; two source roots; converted; mixed | none |
| 18 | Application exposing a module | allowed; second package; relative path; TypeScript inside the package | none; ADR 0015's project file hints at allowed |

Choices that constrain each other:

- A package name in output (6C, 9B, 11Q) needs 17B or 17C.
- Identity-based forms (2E, 6D, 6E, 9C, 14D) fail with duplicated modules or packages (M6, M8), which rules out 15C and makes 12B and 14D depend on a single copy.
- 18B and 11Z bring cross-package building into the first slice; 18A brings decision 15.
- 11B rules out 18C.

## Claims

| Claim | Source | Status |
|---|---|---|
| Node 24.21, Bun 1.3.9 and Deno 2.9.7 have every probed feature through ES2025 | M1, run here | measured |
| Node 24.21 lacks `Math.sumPrecise`, `Uint8Array.fromBase64`, `Iterator.concat`, `Temporal`; Bun 1.3.9 lacks `using` and `Temporal` | M1 | measured |
| Proper tail calls work on Bun only | M1 | measured |
| First browser versions per feature (Chrome, Firefox, Safari columns in decision 10B and 10C) | MDN browser-compat-data API, read by a subagent | fetched; the ES2022 row is from memory |
| ES2026 holds `Error.isError`, `sumPrecise`, Base64, `fromAsync`, iterator sequencing; `Temporal` and `using` are later | [tc39 finished proposals](https://github.com/tc39/proposals/blob/main/finished-proposals.md), read by a subagent | fetched |
| `import.meta.main` was added to Node in 24.2.0 at stability 1.0 | [Node ESM documentation](https://nodejs.org/api/esm.html), read by a subagent | fetched; that it works on 24.21 is measured (M3) |
| A relative import needs its extension on Node and Deno, not on Bun | M2 | measured |
| A package import, a `#` import and a self-named import load on all three | M2 | measured |
| `require()` loads an ES module and refuses one with top-level `await`, on all three | M4 | measured |
| `Main.js` and `main.js` are one file on default APFS | M5 | measured on one volume; Windows and other macOS configurations from memory |
| `instanceof` fails across two copies of a module; a string tag compares equal | M6 | measured |
| TypeScript narrows each object, tuple and class form by its tag; a bare-string case breaks `f.tag` | M8, TypeScript 6.0.3 and 7.0.2 | measured |
| `unique symbol` brands declared in two files are incompatible; string brands are compatible; a duplicated global alias is an error | M8 | measured |
| A branded `number` is assignable to `number` | M8 | measured |
| TypeScript 6.0.3 accepts `--target es2025` and rejects `es2026` | M8 | measured |
| The runtime forms differ by at most a few nanoseconds per build-and-match | M9, one machine, one loop | measured; not a general result |
| What ReScript, Gleam, PureScript, purs-backend-es, Elm, Kotlin/JS, Scala.js and js_of_ocaml emit (Part 1) | the linked pages, read by subagents through a summarising fetch tool | fetched, except entries marked †; Elm was read on `master`, Scala.js names are derived from the emitter's source, Kotlin/JS code shapes are from memory |
| TypeScript finds a sibling `.d.ts` for a relative import, and `exports` blocks unlisted paths | [manifest research](https://github.com/dfadler/pynkie/blob/research/package-manifest/docs/research/package-manifest.md) | measured there, not re-run |
| Engines give differently ordered object literals different hidden shapes (8A) | none | memory |
| Lint rules object to rejecting with a non-`Error`; Effect uses `_tag` and `Data.TaggedError`; a symbol does not survive `structuredClone`; a bare specifier in a browser needs an import map; "Baseline"; source map `debugId` | none | memory |
| `@pynkie/std`, `@pynkie/runtime`, `@pynkie/cli-platform`, `List.length`, `String.lines`, `Ok`, `Err` | none | placeholders, not decided anywhere |

Not verified and worth settling before an ADR is written: the browser version columns (read from one data source, not tested in a browser), every † entry in Part 1, and whether a hidden-shape difference from field order (8A) is measurable.
