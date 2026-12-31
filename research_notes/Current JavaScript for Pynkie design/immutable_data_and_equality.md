# Immutable data, structural equality and algebraic data types on JavaScript (state as of December 2026)

Reading notes for the writer:

- Research date 2026-12-29. Every URL was fetched in this session unless marked otherwise. Fetches were summarised by a small model, so short "quotes" are as that model returned them; re-open the source before quoting verbatim in a published document.
- In `tc39/proposals`, several "last presented" dates for late 2026 (2026-09, 2026-10, 2026-12) appear **without a link to meeting notes**. They are reported below as "2026-09 (unlinked)". They may be real meetings whose notes are not yet published; they are not verified against notes.
- "Secondary" marks blogs, forum posts and search-result summaries. "Stale" marks sources older than about 2022 that describe engine behaviour.

## 1. TC39 status: Records and Tuples, Composites, shallowEqual, Immutable ArrayBuffers, Structs, JSON.parse options, collection normalization, deep path properties, Upsert, Object.freeze

### Takeaway
Records and Tuples is dead (withdrawn April 2025, "Subsumed by Composites"); its successor, Composites, is Stage 2 and by its October 2026 draft is an **interned, frozen, null-prototype object** so that `===`, `Object.is`, `Map` and `Set` work with no change to the equality operators or collections. Nothing here is shippable as a compile target today: the only finished items in this group are Upsert (ES2026), change-array-by-copy (ES2023) and well-formed strings (ES2024); Immutable ArrayBuffers and JSON.parse options sit at Stage 2.7, Structs at Stage 2 with no presentation since October 2024.

### Cited Findings

**Records and Tuples (inactive)**
- Listed under inactive proposals with champions Robin Ricard and Richard Button, rationale "Subsumed by Composites"; last meeting notes 2025-04 (earlier: 2025-02, 2024-04, 2022-11, ... back to 2019-10) — [tc39/proposals inactive-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/inactive-proposals.md)
- Reason for withdrawal, per Igalia's plenary summary (secondary, but written by committee participants): the proposal "got stuck due to significant performance concerns from browsers"; changing `===` "would risk making every existing `===` usage a little bit slower"; deep equality would have needed "either a full traversal of the two records/tuples or complex interning mechanisms" — [Igalia, Summary of the April 2025 TC39 plenary](https://blogs.igalia.com/compilers/2025/05/20/summary-of-the-april-2025-tc39-plenary/)
- Records in that proposal were new primitives with a custom `typeof`, could contain only primitives (deeply immutable), and used `#{ ... }` syntax — [proposal-composites README](https://github.com/tc39/proposal-composites)

**Composites (Stage 2)**
- Stage 2; author and champion Ashley Claymore; reviewers Jordan Harband, Michael Ficarra, Ross Kirsling; last presented 2026-09 (unlinked) — [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md)
- Entered Stage 1 at the April 2025 plenary, the same meeting that withdrew Records and Tuples; at that point described as "some objects that `Map` and `Set` would handle specially" — [Igalia, April 2025 plenary summary](https://blogs.igalia.com/compilers/2025/05/20/summary-of-the-april-2025-tc39-plenary/)
- Current spec draft is labelled "Stage 2 Draft, October 10, 2026". Specified API: `Composite(arg [, options])` (not a constructor; `new` is not allowed; throws `TypeError` if `arg` is not an Object; ends with "Return FindOrCreateComposite(entries)") and `Composite.isComposite(arg)`. **No `Composite.equal`. No changes to `Map`, `Set`, `SameValueZero`, `Array.prototype.includes` or `indexOf`**: composites work as Map keys and Set values "without any change to Map, Set, or the equality operators" — [tc39.es/proposal-composites](https://tc39.es/proposal-composites)
- Equality is by interning: "Two composites with the same set of named values will be the same object (commonly known as interning)"; `Composite({a:1,b:2}) === Composite({a:1,b:2})` is `true` and so is `Object.is` — [proposal-composites README](https://github.com/tc39/proposal-composites)
- `typeof Composite({})` is `"object"`; composites are frozen, prototype is `null`; only own enumerable string keys are taken (symbol keys throw `TypeError`); keys are stored sorted (integer keys ascending, then other strings), so key order of the input does not matter — [proposal-composites README](https://raw.githubusercontent.com/tc39/proposal-composites/main/README.md)
- Shallowly immutable only: composites "can contain any value"; a nested mutable object is compared by reference, so `Composite({ v: {} }) !== Composite({ v: {} })`; nested composites compare by identity (which, being interned, is structural) — [proposal-composites README](https://github.com/tc39/proposal-composites)
- Values are matched with SameValueZero: `NaN` equals `NaN`; `-0` is normalised to `0` unless `preserveNegativeZero: true` — [proposal-composites README](https://raw.githubusercontent.com/tc39/proposal-composites/main/README.md)
- Interning is per realm (a "Composite Registry", "a List of Objects, initially empty"; membership does not keep a composite alive); composites from two realms are different objects — [tc39.es/proposal-composites](https://tc39.es/proposal-composites)
- Composites cannot be held weakly: `WeakMap`, `WeakSet`, `WeakRef` and `FinalizationRegistry` reject them with `TypeError` — [tc39.es/proposal-composites](https://tc39.es/proposal-composites)
- Stated costs: "The cost of creating a composite increases the more keys it contains"; "Once created, the cost of comparing two composites is constant time"; "There will also be a non-zero cost for the garbage collector (GC) to reclaim space for no longer in-use composites" — [proposal-composites README](https://github.com/tc39/proposal-composites)
- No tuples: a `Composite.of("a","b","c")` convenience is floated but questioned; `#{ x: 1 }` syntax would be a separate follow-on proposal; hash values are not exposed to the language — [proposal-composites README](https://raw.githubusercontent.com/tc39/proposal-composites/main/README.md)
- README warns: "Expect changes. The design below is a starting point to evolve from as discussion continues." A polyfill exists in the repo, but two copies of it do not recognise each other's composites — [proposal-composites README](https://github.com/tc39/proposal-composites)

**Object.shallowEqual (inactive)**
- Champion Sebastian Markbage; "Withdrawn: browser implementers raised concerns that the API would constrain or expose implementation details"; only meeting notes 2016-07 — [tc39/proposals inactive-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/inactive-proposals.md)
- Related equality proposals: "Generic Comparison" was subsumed by "Array Equality" (Stage 1, Hemanth HM and Jordan Harband, last presented 2020-06); "Comparisons" (Stage 1, Jacob Smith, last presented 2026-05) — [inactive-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/inactive-proposals.md); [stage-1-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/stage-1-proposals.md)

**Immutable ArrayBuffers (Stage 2.7)**
- Stage 2.7; authors and champions Mark Miller, Peter Hoddie, Richard Gibson, Jack Works; last linked notes 2025-07 — [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md)
- History: Stage 1 October 2024, Stage 2 December 2024, Stage 2.7 February 2025, "stage 3, take 1" April 2025 (did not advance; committee chose to "defer that to the next meeting") — [proposal-immutable-arraybuffer README](https://raw.githubusercontent.com/tc39/proposal-immutable-arraybuffer/main/README.md); [Igalia, April 2025](https://blogs.igalia.com/compilers/2025/05/20/summary-of-the-april-2025-tc39-plenary/)
- API: `immutable` getter, `transferToImmutable(newByteLength?)`, `sliceToImmutable(start?, end?)`. An immutable buffer cannot be detached, resized or transferred; a TypedArray or DataView over one can be frozen. Implemented in XS; JavaScriptCore, SpiderMonkey and V8 have tracking issues that are not checked off — [proposal-immutable-arraybuffer README](https://raw.githubusercontent.com/tc39/proposal-immutable-arraybuffer/main/README.md)

**Structs: fixed layout objects (Stage 2)**
- Stage 2; author Shu-yu Guo; reviewers Mark Miller, Waldemar Horwat, Yulia Startsev, Nicolò Ribaudo; **last presented 2024-10** — [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md)
- Repo lists champions Shu-yu Guo and Ron Buckton. `struct Box { constructor(x){ this.x = x; } x; }` declares a sealed, fixed-layout object: no new properties, prototype cannot change, fields are writable/enumerable/non-configurable, one-shot initialisation (all fields `undefined` before the instance is visible; no return override). `shared struct` adds: null prototype, no instance methods, fields hold only primitives or other shared structs, shareable across agents, **cannot be frozen**. Value semantics and immutability are explicitly out of scope — [proposal-structs README](https://raw.githubusercontent.com/tc39/proposal-structs/main/README.md)

**JSON.parse options (formerly JSON.parseImmutable) (Stage 2.7)**
- Listed at Stage 2.7 as "JSON.parse options"; authors Robin Ricard, Richard Button, Nicolò Ribaudo, Ashley Claymore; champions Nicolò Ribaudo, Ashley Claymore, Peter Klecha; last presented 2026-09 (unlinked) — [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md)
- Spec draft labelled "Stage 2.7 Draft / December 1, 2026". Two options on the second argument of `JSON.parse` (either a reviver function or an options object, not both): `freeze` (default false; "Whether objects (including arrays) should be frozen upon creation") and `nullPrototypeObjects` (default equals `freeze`; arrays stay ordinary Arrays). It does not produce composites — [tc39.es/proposal-json-parseimmutable](https://tc39.es/proposal-json-parseimmutable)
- Conflict: a search summary reported the GitHub repo README still saying Stage 2, and that in January 2026 the proposal was waiting on its relationship with Composites — [tc39/proposal-json-parseimmutable](https://github.com/tc39/proposal-json-parseimmutable) (search-result summary, not fetched directly); the `tc39/proposals` list and the spec draft both say 2.7.
- Separately finished: "JSON.parse source text access" (Richard Gibson; ES2026; last notes 2025-11) — [finished-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/finished-proposals.md)

**Collection normalization (Stage 2)**
- Stage 2; author Bradley Farias; **no champion listed**; reviewers Michael Ficarra, Ashley Claymore, Jordan Harband; last presented 2026-09 (unlinked) — [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md)
- Related Stage 1 items: Richer Keys (Bradley Farias, 2019-01), Readonly Collections (Mark Miller and Peter Hoddie, 2019-10), Map get and delete (Devin Rousso, 2026-07) — [stage-1-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/stage-1-proposals.md)

**Deep path properties in record literals (Stage 1, dormant)**
- Stage 1; author and champion Rick Button; last presented 2020-06 — [stage-1-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/stage-1-proposals.md)

**Upsert (finished)**
- Finished, expected publication ES2026; champion Daniel Minor; authors Daniel Minor, Lauritz Thoresen Angeltveit, Jonas Haukenes, Sune Lianes, Vetle Larsen, Mathias Hop Ness; last notes 2026-01 — [finished-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/finished-proposals.md)
- `Map.prototype.getOrInsert(key, default)` and `getOrInsertComputed(key, callback)`; MDN labels it "Baseline 2026, Newly available", working across latest browsers since February 2026. Keys are still compared by reference for objects — [MDN Map.prototype.getOrInsert](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/getOrInsert)

**Other relevant finished items**
- Change Array by Copy (`toSorted`, `toSpliced`, `with`, `toReversed`): ES2023, Ashley Claymore and Robin Ricard. Well-Formed Unicode Strings: ES2024. Sync Iterator helpers, New Set methods, Float16Array: ES2025. `Math.sumPrecise`, Iterator Sequencing, `Array.fromAsync`: ES2026. Iterator chunking, Iterator Includes, Iterator Join, Joint Iteration, Temporal, Explicit Resource Management: ES2027 — [finished-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/finished-proposals.md)
- Pattern Matching is still Stage 1 (last presented 2023-09); Extractors Stage 2 (last presented 2024-10) — [stage-1-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/stage-1-proposals.md); [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md)
- "Non-extensible Applies to Private" is Stage 3 (2026-09, unlinked): makes adding a private field to a non-extensible object throw — [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md); [Igalia, April 2025](https://blogs.igalia.com/compilers/2025/05/20/summary-of-the-april-2025-tc39-plenary/)

### Inferences
- The Composites design changed between April 2025 (Map/Set special-case objects, per Igalia) and October 2026 (interned objects, `===` true, no collection changes). A design that depended on `Composite.equal` or on Map/Set changes is out of date.
- Composites cover "record as Map key" but not the rest of what a functional language needs: no tuples or arrays, no user-defined equality, no exposed hash, per-realm identity, creation cost proportional to key count plus a registry lookup, and interned values cannot be weak keys. A compiler cannot use them for every record without paying an interning cost on every construction; they fit better as an opt-in key representation.
- Since the committee withdrew Records and Tuples specifically because engines would not change `===`, no proposal on the table gives structural `===` to ordinary compiler-emitted objects. Pynkie must supply its own equality and hashing for the foreseeable future.
- `JSON.parse(text, { freeze: true })` is the only upcoming native way to get deeply frozen plain data in one step; at Stage 2.7 it is not yet usable.
- Structs would give emitted records a guaranteed fixed shape, but the proposal has not been presented in over two years and its fields are writable, so it is not something to design around.

### Gaps
- TC39 meeting notes themselves were not opened; dates come from the `tc39/proposals` tables. All "unlinked" 2026-09/10/12 dates are unverified.
- The meeting at which Composites reached Stage 2 was not found.
- Content of the collection normalization proposal was not fetched (only its table row).
- `Object.freeze` cost and semantics: see section 2. No TC39 "freeze syntax" progress (the Stage 1 "Object.freeze + Object.seal syntax" was last presented 2017-11) — [stage-1-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/stage-1-proposals.md)
- Engine shipping status of Immutable ArrayBuffers beyond XS was not confirmed for late 2026.

## 2. Engine object optimisation and what it implies for emitted records and variants; Object.freeze cost

### Takeaway
Engines key property access on an object's shape (V8 Map, JSC Structure, SpiderMonkey Shape), which is determined by the property keys and the order they were added, so a compiler should construct every record type and every variant constructor through one code path with a fixed field order. I found **no current (2024-2026) measurement** of `Object.freeze` cost in V8: the evidence is a 2019 V8 design doc describing real costs and old benchmarks that disagree.

### Cited Findings
- Every V8 object has a HiddenClass (Map) holding property count, prototype and a descriptor array; adding a named property transitions to another HiddenClass along a transition tree; objects that receive the same properties in the same order share a final HiddenClass — [V8 blog, Fast properties in V8 (30 Aug 2017, stale but foundational)](https://v8.dev/blog/fast-properties)
- In-object properties are fastest (no indirection), their count is fixed by the object's initial size; overflow goes to a separate properties store; heavy add/delete switches an object to dictionary ("slow") mode where inline caches do not work — [V8 blog, Fast properties](https://v8.dev/blog/fast-properties)
- `{ x: 4, y: 5 }` and `{ y: 5, x: 4 }` have different shapes; an inline cache records shape and offset at an access site; the advice is to initialise objects the same way. V8 calls shapes Maps, JavaScriptCore Structures, SpiderMonkey Shapes — [Mathias Bynens and Benedikt Meurer, JavaScript engine fundamentals: Shapes and Inline Caches (14 June 2018, stale but foundational)](https://mathiasbynens.be/notes/shapes-ics)
- Array elements are stored separately from named properties; `Object.defineProperty` on array indices forces a slow dictionary backing store — [Shapes and Inline Caches](https://mathiasbynens.be/notes/shapes-ics)
- V8 tracks a per-field representation that widens monotonically None → Smi → Double → HeapObject → Tagged; Smi → Double needs instance migration; fields also carry constness (`kConst`/`kMutable`) and a field type, and generalising either deoptimises dependent code; layout or attribute changes deprecate maps and migrate instances lazily — [V8 docs, Field Representations and Elements Kinds (main branch)](https://chromium.googlesource.com/v8/v8.git/+/main/docs/objects/fields-and-elements.md)
- Elements kinds only generalise (packed → holey, Smi → double → tagged) and never go back — [V8 docs, fields-and-elements](https://chromium.googlesource.com/v8/v8.git/+/main/docs/objects/fields-and-elements.md)
- `Object.freeze` in V8, per a 2019 design doc (stale): "Currently, the use of these builtins incurs a performance cost in V8" because they changed array storage to slower element representations; a related issue for regular objects (shape change on freeze/seal, tracked as v8:8538) mentions a slowdown of more than 100x — [V8 design doc, fast frozen and sealed elements (2019), via search summary](https://docs.google.com/document/d/1X6zO5F_Zojizn2dmo_ftaOWsY8NltPHUhudBbUzMxnc/export?format=pdf)
- Old measurements disagree: a 2014 v8-dev reply measured no read difference between frozen and unfrozen objects (1054 ms vs 1061 ms); a Stack Overflow answer updated in 2019 reported no difference on Chrome 78; a 2013 es-discuss thread said the `freeze` call itself shows up as a bottleneck in profiles (all stale, all secondary) — [v8-dev thread](https://groups.google.com/g/v8-dev/c/NBn7xwusqDI); [es-discuss, Performance of frozen vs non-frozen objects](https://esdiscuss.org/topic/performance-of-frozen-vs-non-frozen-objects)
- ReScript's nested-option marker is a frozen cached object, i.e. at least one production compiler runtime uses `Object.freeze` only for singletons — [ReScript runtime Primitive_option.res](https://raw.githubusercontent.com/rescript-lang/rescript/master/packages/@rescript/runtime/Primitive_option.res)
- No language surveyed in section 3 freezes ordinary records or variants in its emitted code (Elm, Gleam, PureScript, ReScript sources and docs cited there show plain objects or class instances with no freeze call).

### Inferences
- Emit each record type and each variant constructor from a single constructor function or class so every instance gets the same Map; keep the discriminant as the first field with the same name on every variant of a type so that the tag read is at one offset.
- Keep field value types stable per field (do not put an integer in a field in one place and a double or an object in another) since V8 field representation generalisation costs migrations and deopts. This matters for a language with distinct `Int` and `Float`: an `Int` field that stays Smi-ranged is cheaper than one that sometimes holds doubles.
- A variant type with many constructors of different shapes makes any access site that reads payload fields polymorphic. Reading only the tag and then branching into per-constructor code keeps payload accesses monomorphic.
- Nullary constructors can be primitives (ReScript strings, Elm prod integers for unit) or shared singletons (PureScript `.value`, Gleam `Empty` const); both avoid allocation. Mixing primitives and objects in one type makes the tag test a `typeof` check rather than a field read.
- Freezing every value is a cost with no reliable current benchmark behind it. The surveyed compilers rely on the type system for immutability and do not freeze. If Pynkie values must be safe when handed to JS, freezing at the export boundary (or a debug-mode freeze) is the choice with precedent; measure before making it the default.

### Gaps
- No V8 blog post or benchmark from 2023-2026 on frozen-object or frozen-class cost was found. The status of v8:8538 and v8:6831 was not checked. This needs a local benchmark on the target Node/Chrome version.
- Nothing fetched on JavaScriptCore- or SpiderMonkey-specific freeze costs.
- Classes versus object literals: no primary source comparing them was fetched. The shape model above implies they are equivalent once the constructor path is fixed, but that is inference.
- Monomorphic/polymorphic/megamorphic thresholds were not sourced (the Bynens article does not use those terms in the fetched summary).

## 3. What other functional-to-JS compilers emit, and the interop consequences

### Takeaway
There are two families: languages that emit **plain JS data** (ReScript records/tuples/options, Fable records/tuples/options, PureScript records/arrays) which TypeScript can consume directly, and languages that emit **private representations** (Elm everything, PureScript ADT classes, Gleam custom-type classes, ClojureScript and Kotlin collections) that require conversion or generated bindings. ReScript's configurable tagged/untagged variants are the closest existing design to TypeScript discriminated unions.

### Cited Findings

**Elm**
- Lists: production `_List_Nil = { $: 0 }`, cons `{ $: 1, a: hd, b: tl }`; debug build uses string tags `'[]'` and `'::'` — [elm/core List.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/List.js)
- Tuples: production `{ a: a, b: b }`, debug `{ $: '#2', a: a, b: b }`; unit is `0` in production, `{ $: '#0' }` in debug; `Char` is a raw one-character string in production and a `new String(c)` wrapper in debug — [elm/core Utils.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/Utils.js)
- Record update copies every key of the old record into a new object, then overwrites the updated fields — [elm/core Utils.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/Utils.js)
- `--optimize` "does things like shortening record field names and unboxing values" — [elm/compiler hints/optimize.md](https://raw.githubusercontent.com/elm/compiler/master/hints/optimize.md)
- Custom types use the same `$` tag convention as lists: `Dict` is `RBNode_elm_builtin`/`RBEmpty_elm_builtin` and equality in production tests `x.$ < 0`, i.e. production tags are numbers — [elm/core Utils.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/Utils.js); [elm/core Dict.elm](https://raw.githubusercontent.com/elm/core/master/src/Dict.elm)

**PureScript**
- For `data ZeroOrOne a = Zero | One a` the compiler emits `function One(value0) { this.value0 = value0; }; One.create = function (value0) { return new One(value0); }; function Zero() { }; Zero.value = new Zero();`. Nullary constructors are shared `.value` singletons; payloads are `value0`, `value1`, ...; `create` is curried — [PureScript by Example, ch. 10 (FFI)](https://book.purescript.org/chapter10.html)
- Warning from the same chapter: "create and value are not public APIs"; foreign code should take `Just`/`Nothing` as arguments rather than import `Data.Maybe` internals — [PureScript by Example, ch. 10](https://book.purescript.org/chapter10.html)
- Records are JS objects, arrays are JS arrays, newtypes are erased, `Effect a` is a zero-argument function, type-class constraints become dictionary arguments passed first, all functions are curried (`gcd(15)(20)`), with `Fn2`/`mkFn2`/`runFn2` for uncurried interop — [PureScript by Example, ch. 10](https://book.purescript.org/chapter10.html); [purescript/documentation FFI guide](https://raw.githubusercontent.com/purescript/documentation/master/guides/FFI.md)

**Gleam**
- Custom types are classes extending `CustomType`; record update `withFields` relies on `Object.keys(this)` order matching constructor argument order and calls `new this.constructor(...)` — [gleam prelude.mjs](https://raw.githubusercontent.com/gleam-lang/gleam/main/compiler-core/templates/prelude.mjs)
- Lists are a linked list of classes: `Empty extends List` (a shared singleton const) and `NonEmpty` with `head`/`tail`, with `Symbol.iterator`, `toArray`, `List.fromArray` — [gleam prelude.mjs](https://raw.githubusercontent.com/gleam-lang/gleam/main/compiler-core/templates/prelude.mjs)
- `Result` is `Ok`/`Error` classes with the payload at property `0` and `isOk()`; the prelude also exports helper functions such as `Result$Ok`, `Result$isOk`, `Result$Ok$0` for JS callers; `BitArray` wraps a `Uint8Array` — [gleam prelude.mjs](https://raw.githubusercontent.com/gleam-lang/gleam/main/compiler-core/templates/prelude.mjs)
- `Nil` compiles to `undefined` — [Gleam v0.16 announcement (2021, stale)](https://gleam.run/news/v0.16-gleam-compiles-to-javascript/)
- "`Nil` is Gleam's unit type"; it is not a value of any other type, so nothing is nullable; absence uses `Option` — [Gleam language tour](https://tour.gleam.run/everything/)

**ReScript (docs v12)**
- Shared with JS as-is: string, float, bigint, array, tuple (fixed-size array), boolean, record (JS object), object, function, polymorphic variants, unit (`undefined`). Shared with caveats: int (32-bit only), option, exception, variant ("Check the compiled JS output"), list (a regular variant). Not shared: char, lazy values — [ReScript manual, Shared Data Types](https://rescript-lang.org/docs/manual/shared-data-types)
- Variants: payload-less constructors compile to a string of the constructor name; constructors with payload compile to an object with a `TAG` field and `_0`, `_1`, ...; inline-record payloads use their label names; `@tag("kind")` renames the discriminator; `@as(...)` sets each case's runtime value (string, int, float, bool, `null`, `undefined`) — [ReScript manual, Variant](https://rescript-lang.org/docs/manual/variant)
- `@unboxed` (untagged) variants drop the wrapper and discriminate with `typeof`/`instanceof`; constructors must not overlap at runtime (`String1(string) | String2(string)` is rejected; only one of int/float); a catch-all string case gives a runtime type like `"Dog" | "Cat" | "Bird" | string` — [ReScript manual, Variant](https://rescript-lang.org/docs/manual/variant)
- Option: `Some(5)` "simply compiles down to `5`"; `None` "compiles to `undefined`"; `null` is not treated as `None` and needs `Nullable.t` — [ReScript manual, Null, Undefined and Option](https://rescript-lang.org/docs/manual/null-undefined-option)
- Nested options are boxed: `Some(None)` becomes a cached frozen marker object `{ BS_PRIVATE_NESTED_SOME_NONE: depth }`; each extra `Some` adds one to `depth`; `some` and `valFromOption` therefore do a runtime check on every wrap/unwrap in polymorphic code — [ReScript runtime Primitive_option.res](https://raw.githubusercontent.com/rescript-lang/rescript/master/packages/@rescript/runtime/Primitive_option.res)

**Fable (F#)**
- Records: fields are properties on JS objects (members are not attached); anonymous records are POJOs; tuples are JS arrays; chars are "JS strings of length 1"; arrays and `ResizeArray` are JS arrays, numeric arrays usually typed arrays — [Fable docs, .NET and F# compatibility](https://fable.io/docs/javascript/compatibility.html); [Fable docs, Features](https://fable.io/docs/javascript/features.html)
- Options are erased: `Some 5` becomes `5`, `None` becomes `null`; "Nested options have an actual runtime representation" — [Fable compatibility](https://fable.io/docs/javascript/compatibility.html)
- F# list, `Map` and `Set` map to Fable library types; mutable `Dictionary`/`HashSet` map to ES2015 `Map`/`Set`, except that when custom or structural equality is needed a custom type is generated instead — [Fable compatibility](https://fable.io/docs/javascript/compatibility.html)
- Interop attributes: `[<Erase>]` unions are replaced by their underlying value and distinguished by `typeof`/`instanceof`/`Array.isArray` (indistinguishable cases are a compile error since v5.24.0 unless a `CaseTest` is given); `[<StringEnum>]` compiles field-less unions to strings; `[<JS.Pojo>]` (v5.0.0+) emits plain object literals; a `TypeScriptTaggedUnion` attribute exists — [Fable docs, Features](https://fable.io/docs/javascript/features.html)

**ClojureScript**
- No character type (single-character strings); `nil` is both JS `null` and `undefined`; vectors, maps and sets are persistent collections ported from Clojure, with transients for vectors, hash maps and hash sets; keywords are not guaranteed `identical?` (use `keyword-identical?`) — [ClojureScript, Differences from Clojure](https://clojurescript.org/about/differences)

**Kotlin/JS**
- `Byte`/`Short`/`Int`/`Float`/`Double` map to `Number`; `Char` maps to `Number` (the code); `Long` maps to `BigInt` only with an ES2020 target or `-Xes-long-as-bigint` (experimental); numeric types other than `Long` are indistinguishable at runtime — [Kotlin docs, Use Kotlin code from JavaScript (page dated 24 Nov 2026)](https://kotlinlang.org/docs/js-to-kotlin-interop.html)
- Collections are not native: `List` is `KtList` with `asJsReadonlyArrayView()`, `Map` is `KtMap` with `asJsReadonlyMapView()`, `Set` likewise; primitive arrays map to typed arrays (`IntArray` → `Int32Array`, `LongArray` → `BigInt64Array`); nullable `Type?` maps to `Type | null | undefined`; `Unit` is `undefined`; names are mangled unless `@JsName`/`@JsExport` — [Kotlin docs, js-to-kotlin-interop](https://kotlinlang.org/docs/js-to-kotlin-interop.html)

**Scala.js**
- Primitive types behave as on the JVM with listed exceptions (`1.0.toString` gives "1"; runtime type tests depend on the value, so 128 matches `Short`); several JVM exceptions are undefined behaviour, checked in `fastLinkJS` and unchecked in `fullLinkJS` — [Scala.js semantics](https://www.scala-js.org/doc/semantics.html)

### Inferences
- Directly usable from TypeScript without bindings: ReScript records, tuples, options, `@tag`/`@as` variants and unboxed variants; Fable records, anonymous records, tuples and erased/string-enum unions; PureScript records and arrays. Not directly usable: Elm values (minified field names and numeric tags in production, different shapes in debug), PureScript ADTs (explicitly private), Gleam custom types (class instances, though the prelude ships accessor helpers), ClojureScript and Kotlin collections.
- Elm's dual debug/production representation shows the cost of letting the optimiser choose representation: the same value has different shapes per build mode, which rules out a stable JS-facing ABI.
- ReScript's `{ TAG: "Name", _0: ... }` default versus `@tag("kind")` plus inline records shows that one compiler can offer both an efficient private shape and a TypeScript-shaped discriminated union. The object-with-string-tag form is what a TypeScript `switch (v.kind)` narrows on.
- ReScript's and Fable's erased options trade a simple common case (`T | undefined` or `T | null`) for a special nested-option representation and a runtime check in polymorphic code. ReScript picked `undefined` and Fable picked `null`; both therefore need a second type (`Nullable`) or attributes for the other one.
- Currying everything (PureScript, Elm via `F2`/`A2`) costs both call performance and interop; PureScript needs `Fn2`/`runFn2` wrappers to export a normal JS function.

### Gaps
- Fable's emitted shape for ordinary (non-erased) unions was not found in the fetched docs.
- Scala.js case-class emission, `Char`, and string representation were not covered by the fetched page.
- ClojureScript `defrecord`/`deftype` emission and the cost of `clj->js`/`js->clj` were not found.
- Elm `--optimize` turning custom-type tags into integers is supported indirectly (production list and Dict tags are numeric) but the optimise doc itself does not say so.
- No fetched source quantifies the performance cost of Elm's `$` tags or PureScript's constructor classes; the task's premise that these have "known costs" is not confirmed here.
- Kotlin `data class` export and `equals`/`hashCode` on JS were not covered by the fetched page.

## 4. Structural equality and hashing: implementations and pitfalls

### Takeaway
Every surveyed language implements structural equality in its own runtime as a generic deep walk (Elm, Gleam), as type-directed dictionaries (PureScript), or as protocols/interfaces on collection classes (ClojureScript, Immutable.js, Fable); none gets it from JS. Common pitfalls are function values (Elm crashes, Gleam compares by reference), no cycle detection, and the fact that native `Map`/`Set` cannot use any of these equalities, which forces each language to ship its own hash map.

### Cited Findings
- Elm `_Utils_eq`: returns true on `x === y`; false if either side is a non-object; **calls `__Debug_crash(5)` if a function is compared**; recursion past depth 100 is deferred to an explicit stack; `Dict` and `Set` are special-cased by converting to lists before comparison (production test is `x.$ < 0`); otherwise recurses over every key — [elm/core Utils.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/Utils.js)
- Elm `_Utils_cmp` (ordering for `comparable`): handles numbers/strings, tuples field by field (`a`, `b`, `c`) and lists element-wise; LT/EQ/GT are -1/0/1 — [elm/core Utils.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/Utils.js)
- Elm `Dict` is a red-black tree (`RBNode_elm_builtin NColor k v (Dict k v) (Dict k v) | RBEmpty_elm_builtin`); "The keys can be any comparable type" (Int, Float, Time, Char, String, tuples or lists of comparable); "Insert, remove, and query operations all take *O(log n)* time" — [elm/core Dict.elm](https://raw.githubusercontent.com/elm/core/master/src/Dict.elm)
- Gleam `isEqual`: iterative with an explicit stack; `a === b` short-circuits; requires `a.constructor === b.constructor`; rejects `Promise`, `WeakSet`, `WeakMap` and `Function` instances as structurally comparable; special cases for `Date`, `RegExp` (source and flags), `Map`, `Set`, typed arrays and arrays; if the prototype has an `equals` method it is called inside `try/catch`; otherwise compares `Object.keys`. **No visited set, so distinct cyclic structures are not detected** — [gleam prelude.mjs](https://raw.githubusercontent.com/gleam-lang/gleam/main/compiler-core/templates/prelude.mjs)
- Gleam says equality "works for any type" and is structural — [Gleam language tour](https://tour.gleam.run/everything/)
- Gleam stdlib `Dict` on JS is a CHAMP trie ("An implementation of the CHAMP data structure, an optimised HAMT", citing Steindorfer and Vinju 2015) with its own `getHash`: numbers hashed from their Float64 bits, strings with the Java-style `31 * hash + charCode` polynomial, BigInt via its string form, objects by a custom `hashCode` method if present or else by combining hashes of own keys and values, `Date` by `getTime()`, and **functions and symbols by reference using an incrementing id in a `WeakMap`**; all key comparisons use `isEqual` — [gleam-lang/stdlib dict.mjs](https://raw.githubusercontent.com/gleam-lang/stdlib/main/src/dict.mjs)
- PureScript: equality is a type class; a constrained function receives the dictionary as an extra first argument (`shout(dict)(a)`, `var inOrder = function (__dict_Ord_32) {`) — [PureScript by Example, ch. 10](https://book.purescript.org/chapter10.html); [purescript/documentation FFI guide](https://raw.githubusercontent.com/purescript/documentation/master/guides/FFI.md)
- Immutable.js: `is(first, second)` is a "value equality check with semantics similar to `Object.is`" but treats collections as values and treats `0` and `-0` as the same; it is used for `Map` key equality and `Set` membership; custom objects participate by implementing `ValueObject` (`equals()` and `hashCode()`) — [Immutable.js docs v5, is()](https://immutable-js.com/docs/v5/is()/)
- Immutable.js had hash-collision denial-of-service advisories in 2026, fixed by indexing large collision buckets (v5.1.8, backported to 4.3.9 and 3.8.4; CVE-2026-59879 and CVE-2026-59880, GHSA-xvcm-6775-5m9r) — [immutable-js releases](https://github.com/immutable-js/immutable-js/releases)
- ClojureScript: equality follows JS for numbers, so `(= 0.0 0)` is true — [ClojureScript, Differences from Clojure](https://clojurescript.org/about/differences)
- ClojureScript hashing pitfalls (secondary, forum): a JS `BigInt` used as a hash-map key needs `IHash` extended on `js/BigInt` by the user, and different libraries doing so can conflict; ClojureScript core has a `caching-hash` helper that stores a collection's computed hash in a field — [ask.clojure.org, BigInt as map key](https://ask.clojure.org/index.php/10938/can-js-bigint-be-used-as-a-map-key-in-clojurescript); [core.rrb-vector docs on collection hash calculation](https://cljdoc.org/d/org.clojure/core.rrb-vector/0.1.0/doc/background-on-clojure-collection-hash-calculation)
- Using collections as map keys or set members is reported to perform poorly in Clojure, with equality on persistent collections identified as improvable (secondary, mostly JVM) — [ask.clojure.org, persistent collections implement equiv more efficiently](https://ask.clojure.org/index.php/11124/persistent-collections-implement-equiv-more-efficiently)
- Fable: a `Dictionary` or `HashSet` that needs custom or structural equality is compiled to a generated custom type rather than a native `Map`/`Set` — [Fable compatibility](https://fable.io/docs/javascript/compatibility.html)
- Native JS: object keys in `Map` are compared by reference — [MDN Map.prototype.getOrInsert](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/getOrInsert)
- Immutable.js `hash()` (source read 2026-12-30, `main`): dispatches at run time on a `hashCode` method, then `valueOf`, then `typeof`; strings use the JVM 31-polynomial, with a 255-entry cache for strings longer than 16 characters; objects and functions get an incrementing id held in a `WeakMap` (identity, not structure); `NaN` and `Infinity` hash to 0 and an integral number to `n | 0`, so `-0` and `0` hash alike — [immutable-js src/Hash.ts](https://github.com/immutable-js/immutable-js/blob/main/src/Hash.ts)
- Immutable.js collision fix, from source: the public `hash()` stays deterministic; a second string hash with a per-process random odd base (`COLLISION_HASH_BASE`) indexes entries only inside a `HashCollisionNode`, once it holds 16 or more entries (`MIN_HASH_COLLISION_INDEX_SIZE`); `is()` still decides equality — [immutable-js src/Hash.ts](https://github.com/immutable-js/immutable-js/blob/main/src/Hash.ts); [src/Map.js](https://github.com/immutable-js/immutable-js/blob/main/src/Map.js)
- Immutable.js `is()`, from source: `===` or both `NaN`, then the same on `valueOf()` results, then `equals()` if both are value objects — [immutable-js src/is.ts](https://github.com/immutable-js/immutable-js/blob/main/src/is.ts)

### Inferences
- Immutable.js's number hash already agrees with an equality in which `NaN` equals itself and `-0.0` equals `0.0` (ADR 0012), so a hashing type class consistent with that equality has a working precedent.
- Seeding only the collision bucket keeps the primary hash, and so anything derived from it, the same in every run; whether iteration order inside a collision bucket can vary between runs was not checked and matters for ADR 0005's "same in every build mode".
- The design choice is between (a) one generic runtime `equals` that inspects values (Elm, Gleam), which needs every value to carry enough runtime structure and has to decide what to do with functions and foreign objects, and (b) type-directed equality (PureScript dictionaries), which lets the type checker reject equality on functions at compile time and avoids the generic walk but passes dictionaries at runtime.
- Elm's restriction of `Dict` keys to `comparable` and its tree-based Dict avoid hashing entirely, at O(log n) cost; Gleam and ClojureScript pay for a full hashing scheme and get near-constant-time maps. A language with records as keys needs one or the other.
- A generic hash over plain objects has to hash key names as well as values (Gleam does); a fixed-shape record known at compile time could hash only values, which is an advantage of type-directed hashing.
- Hash-collision attacks are a live concern for any user-keyed persistent map (see the 2026 Immutable.js advisories); string hashing with a fixed 31-polynomial is predictable.
- Structural equality on Elm's `Dict`/`Set` needs special-casing because two equal trees can have different shapes; any balanced-tree or trie collection needs a collection-specific `equals`, not a field-by-field walk.
- If Composites ship, they would give native Map/Set keying only for values built entirely from primitives and other composites, not for a language's own linked lists or tries.

### Gaps
- ClojureScript `IEquiv`/`IHash` protocol definitions were not read from source; those findings come from docs and forum threads. (Immutable.js hashing and `is()` were read from source on 2026-12-30.)
- No benchmarks comparing generic deep equality against type-directed equality were found.
- Documented behaviour of Elm `==` on values containing functions inside records, JSON values or `Regex` was not fetched beyond the crash call in the kernel.
- Whether Gleam's `isEqual` loops forever on two distinct cyclic JS objects was not tested; the source simply has no cycle tracking.

## 5. Persistent collections and built-in building blocks

### Takeaway
Persistent collections on JS are still library or runtime code: Immutable.js is actively maintained (5.2.1 current, 6.0 in beta), Gleam ships a CHAMP dict, Elm a 32-way radix tree array and a red-black dict, ClojureScript its ported Clojure structures with transients. The standard library now has non-mutating array methods (ES2023) and iterator helpers (ES2025 and later), which are copy-on-write helpers, not persistent structures. I found no current cross-library benchmarks.

### Cited Findings
- Immutable.js: v5.2.1 marked Latest (13 Nov, page footer 2026); v6.0.0-beta.1 pre-release (16 Aug); 4.x and 3.x still receive security backports (v4.3.9, v3.8.4); v5.1.9 fixed `List` losing `undefined` values when grown past 32 elements — [immutable-js releases](https://github.com/immutable-js/immutable-js/releases)
- Immutable.js `Map`, from source (read 2026-12-30, `main`): a hash trie with 5-bit steps and five node kinds: `ArrayMapNode` (a flat entry array scanned linearly, up to 8 entries, no hashing), `BitmapIndexedNode` (up to 16 children), `HashArrayMapNode` (full 32 slots, packed back down below 8), `HashCollisionNode` and `ValueNode`. It is the older HAMT layout, not CHAMP — [immutable-js src/Map.js](https://github.com/immutable-js/immutable-js/blob/main/src/Map.js); [src/TrieUtils.ts](https://github.com/immutable-js/immutable-js/blob/main/src/TrieUtils.ts)
- Immutable.js `Map` update, from source: an update that alters nothing returns the same map object (`didAlter`); the collection's own hash is cached in `__hash` and cleared on change; every node carries an `ownerID`, and a node whose owner matches the current `withMutations` owner is edited in place — [immutable-js src/Map.js](https://github.com/immutable-js/immutable-js/blob/main/src/Map.js)
- Immutable.js `List`, from source: a 32-way trie (`_root`, `_level`) with a separate `_tail` leaf and `_origin`/`_capacity` offsets, so both ends can grow or shrink without re-indexing; maximum size 2^30 — [immutable-js src/List.js](https://github.com/immutable-js/immutable-js/blob/main/src/List.js)
- Immutable.js `OrderedMap`, from source: a `Map` from key to index plus a `List` of entries; removal leaves a hole, and the list is compacted once it has at least 32 slots and twice as many slots as live keys — [immutable-js src/OrderedMap.js](https://github.com/immutable-js/immutable-js/blob/main/src/OrderedMap.js)
- Immutable.js 6.0 (beta changelog): build targets modern browsers only (minified file 67 KB to 57 KB); `Map()`, `List()` and the rest are factories, so `instanceof` no longer works; empty collections are no longer singletons. The 5.2 entries are mostly TypeScript typing repairs for key paths (`getIn`), and several entries fix lazy `Seq` of unknown size — [immutable-js CHANGELOG at v6.0.0-beta.1](https://github.com/immutable-js/immutable-js/blob/v6.0.0-beta.1/CHANGELOG.md); [CHANGELOG on main](https://github.com/immutable-js/immutable-js/blob/main/CHANGELOG.md)
- Elm `Array`: "implemented as a tree with a high branching factor"; "This makes writes slower (more to copy per level), but reads faster (fewer traversals)"; "In practice, 32 is a good compromise"; depth at most 7; a tail buffer "makes operations at the end (push, pop, read, write) fast"; type is `Array_elm_builtin Int Int (Tree a) (JsArray a)`. The source does not call it an RRB tree — [elm/core Array.elm](https://raw.githubusercontent.com/elm/core/master/src/Array.elm)
- Elm `Dict`: red-black tree, O(log n) insert/remove/query, comparable keys only — [elm/core Dict.elm](https://raw.githubusercontent.com/elm/core/master/src/Dict.elm)
- Gleam `Dict` (JS): CHAMP with a single `Node` class holding `datamap` and `nodemap` bitmaps and one data array; beyond 32 bits of hash an overflow node is scanned linearly; a `generation` field supports transient (single-use, in-place) updates; source comments: "Insert is the second-most performance-sensitive operation", "the fastest way to insert a pair is to always copy" — [gleam-lang/stdlib dict.mjs](https://raw.githubusercontent.com/gleam-lang/stdlib/main/src/dict.mjs)
- Gleam lists and Elm lists are singly linked cons cells; Elm's `sortBy`/`sortWith` convert the list to a JS array, sort, and convert back; Elm's `++` copies the left list and shares the right — [gleam prelude.mjs](https://raw.githubusercontent.com/gleam-lang/gleam/main/compiler-core/templates/prelude.mjs); [elm/core List.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/List.js); [elm/core Utils.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/Utils.js)
- ClojureScript: persistent vectors, maps and sets ported from Clojure, with transients for vectors, hash maps and hash sets — [ClojureScript, Differences from Clojure](https://clojurescript.org/about/differences)
- Fable: F# `list`, `Map` and `Set` are implemented in the Fable library, not native collections — [Fable compatibility](https://fable.io/docs/javascript/compatibility.html)
- Kotlin/JS: collections are `KtList`/`KtMap`/`KtSet` with read-only JS array/Map/Set *views* for interop — [Kotlin docs, js-to-kotlin-interop](https://kotlinlang.org/docs/js-to-kotlin-interop.html)
- Built-ins: Change Array by Copy is ES2023; sync Iterator helpers and new Set methods ES2025; Iterator Sequencing and `Array.fromAsync` ES2026; iterator chunking, includes, join and joint iteration expected ES2027; Async Iterator helpers and `Iterator.range` remain Stage 2 — [finished-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/finished-proposals.md); [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md)
- Record update by full copy is what Elm (`_Utils_update`) and Gleam (`withFields`) emit for records — [elm/core Utils.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/Utils.js); [gleam prelude.mjs](https://raw.githubusercontent.com/gleam-lang/gleam/main/compiler-core/templates/prelude.mjs)

### Inferences
- A JS array used as an immutable sequence gives the best interop and read speed but O(n) update (`with`, `toSpliced`); a persistent vector gives O(log32 n) update but is opaque to JS callers. Kotlin's "view" approach (expose a read-only native-looking view over the internal structure) is a middle path with precedent.
- The transient pattern (ClojureScript, Gleam's `generation`) matters for bulk construction: builders such as `fromList` mutate privately and freeze logically, which a pure language can do in its runtime without exposing mutation.
- Small-map specialisation (Immutable.js's flat array up to 8 entries) is independent of the trie layout and could sit in front of a CHAMP dict.
- Returning the same object from a no-op update, plus a cached collection hash, lets equality start with a reference check; this is what makes change detection cheap for UI code.
- A hash trie iterates in hash order, while native `Map` iterates in insertion order, which is what a TypeScript writer expects. Immutable.js's `OrderedMap` (key-to-index map plus entry list) is a cheap way to promise insertion order.
- Immutable.js's key-path typing repairs and lazy-`Seq` fixes are costs of a dynamically typed, lazy collection API; a typed, strict language (ADR 0002, ADR 0003) does not need either feature in that form.
- Linked lists as the default sequence (Elm, Gleam) need conversion for sorting and for any JS API; ReScript and PureScript default to JS arrays instead.

### Gaps
- Immer: not researched (no source fetched). Its status as of December 2026 is unknown from this research.
- No RRB-vector implementations were verified (Elm's source does not describe RRB; ClojureScript `core.rrb-vector` appeared only as a hash-calculation doc).
- Scala.js collection implementation on JS was not researched.
- `structuredClone` behaviour and cost as a building block was not researched.
- No benchmarks (Immutable.js vs native copy vs CHAMP) were found. Immutable.js ships `perf/` scripts for `List`, `Map` and `Record` that were not run.
- That CHAMP outperforms Immutable.js's HAMT layout on iteration and equality rests on memory of Steindorfer and Vinju 2015, not on a source fetched here.
- That boundary conversion (`toJS`/`fromJS`) was Immutable.js users' main complaint is from memory; no source was fetched.

## 6. Numbers: Int versus Float on a double-only platform

### Takeaway
There are three implemented strategies for `Int` on JS: 32-bit wrapping with `| 0` (PureScript, ReScript, Kotlin, Scala.js), unchecked doubles (Elm, Gleam, Fable int32 arithmetic) and BigInt for 64-bit (Fable int64, Kotlin `Long` behind a flag). Division by zero is where they diverge most: PureScript and Gleam define it as 0, Elm crashes only for `modBy`. Natively, `Math.sumPrecise` and Float16Array have shipped, Decimal is still Stage 1 and Amount Stage 2.

### Cited Findings
- PureScript: `intAdd` is `(x + y) | 0` and `intMul` is `(x * y) | 0` — [purescript-prelude Semiring.js](https://raw.githubusercontent.com/purescript/purescript-prelude/master/src/Data/Semiring.js)
- PureScript: `intDiv` and `intMod` return `0` when the divisor is `0`; `intDiv` is `(y > 0 ? Math.floor(x / y) : -Math.floor(x / -y)) | 0`; `intMod` is `((x % yy) + yy) % yy` — [purescript-prelude EuclideanRing.js](https://raw.githubusercontent.com/purescript/purescript-prelude/master/src/Data/EuclideanRing.js)
- PureScript `Int` and `Number` are both JS numbers; `typeof` cannot tell them apart — [PureScript by Example, ch. 10](https://book.purescript.org/chapter10.html)
- Elm: `idiv` is `(a / b) | 0`; `truncate` is `n | 0`; `toFloat` is the identity; `floor`/`ceiling`/`round` are `Math.floor`/`ceil`/`round`; `modBy 0` calls `__Debug_crash(11)`; `remainderBy` is `a % b` with no zero check; `fdiv` is `a / b` — [elm/core Basics.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/Basics.js)
- Gleam: "When running on JavaScript runtimes ints are represented using JavaScript's 64 bit floating point numbers" (unbounded on the Erlang VM); float overflow yields `Infinity` on JS but raises on the BEAM; "Division by zero will not overflow, but is instead defined to be zero" — [Gleam language tour](https://tour.gleam.run/everything/)
- Gleam prelude: `divideInt(a, b)` is `Math.trunc(divideFloat(a, b))`; `divideFloat` and `remainderInt` return `0` when `b === 0` — [gleam prelude.mjs](https://raw.githubusercontent.com/gleam-lang/gleam/main/compiler-core/templates/prelude.mjs)
- ReScript: `int` is "Only 32-bit. Treat large JS numbers as floats"; `bigint` is a JS BigInt; unboxed variants allow only one of int/float because JS has one `number` — [ReScript manual, Shared Data Types](https://rescript-lang.org/docs/manual/shared-data-types); [ReScript manual, Variant](https://rescript-lang.org/docs/manual/variant)
- Fable: most numeric types compile to JS `number`; since Fable 4.0.5 `int64`/`uint64` use native BigInt; 32-bit integers do not truncate on overflow (an explicit `>>> 0` may be needed) — [Fable compatibility](https://fable.io/docs/javascript/compatibility.html)
- Kotlin/JS: `Int` etc. map to `Number` with overflow semantics preserved; `Long` maps to `BigInt` only with ES2020 target or `-Xes-long-as-bigint`; numeric types other than `Long` cannot be distinguished at runtime (`y as Float` succeeds for an `Int`) — [Kotlin docs, js-to-kotlin-interop](https://kotlinlang.org/docs/js-to-kotlin-interop.html)
- Scala.js keeps its own `Long` implementation and is still optimising it: 1.20.1 (Sept 2025) "Long performance was significantly enhanced"; 1.20.2 (Jan 2026) gave division and remainder "a 3x speedup thanks to a new, state-of-the-art algorithm" (search-result summaries of the release posts) — [Scala.js 1.20.1](https://www.scala-js.org/news/2025/09/06/announcing-scalajs-1.20.1/); [Scala.js 1.20.2](https://www.scala-js.org/news/2026/01/05/announcing-scalajs-1.20.2/)
- BigInt as a 64-bit integer: an early Scala.js experiment reported very poor results against its custom Long (stale, early V8 BigInt); a Kotlin community discussion reported BigInt faster for simple addition but "the same perf as the current long implementation, or slightly worse" once bitwise wrapping is added (secondary) — [tc39/proposal-bigint issue 117](https://github.com/tc39/proposal-bigint/issues/117); [Kotlin Slack archive](https://slack-chats.kotlinlang.org/t/29386242/looks-like-the-bigint-adoption-in-place-of-a-custom-long-imp)
- ClojureScript: "Currently ClojureScript numbers are just JavaScript numbers"; `(= 0.0 0)` is true — [ClojureScript, Differences from Clojure](https://clojurescript.org/about/differences)
- `Math.sumPrecise(iterable)`: finished (ES2026, Kevin Gibbons); MDN "Baseline 2026, Newly available" since April 2026; sums as if exact and rounds once; returns `-0` for empty input; throws `TypeError` for non-number elements — [finished-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/finished-proposals.md); [MDN Math.sumPrecise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/sumPrecise)
- Float16 on TypedArrays, DataView and `Math.f16round`: finished, ES2025 — [finished-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/finished-proposals.md)
- Decimal: Stage 1, champions Philip Chimento, Andrew Paprocki, Jesse Alama, last presented 2026-07. Amount: Stage 2, author Ben Allen, champions Jesse Alama and Eemeli Aro, last presented 2026-09 (unlinked); an Amount is "a container for a number (a Decimal, a Number, a BigInt, a digit string) together with precision" — [stage-1-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/stage-1-proposals.md); [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md); [Igalia, April 2025](https://blogs.igalia.com/compilers/2025/05/20/summary-of-the-april-2025-tc39-plenary/)
- Other number items: Fused Multiply-Add Stage 2.7 (2026-12, unlinked); Math.clamp Stage 2 (2025-05); Bitwise Counting Stage 2 (2026-12, unlinked); "Modulus and Additional Integer Math" Stage 1 (2023-07); BigInt Math Stage 1 (2021-10) — [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md); [stage-1-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/stage-1-proposals.md)

### Inferences
- With unchecked doubles (Elm, Gleam on JS) an `Int` silently loses precision above 2^53 and `Int` and `Float` values are indistinguishable at runtime, so a generic runtime equality or hash cannot tell `1` from `1.0`. Gleam's hash of the Float64 bits and Composites' SameValueZero both treat them as the same value.
- `| 0` gives well-defined 32-bit wrapping and keeps values in V8's Smi/int32 fast paths, at the price of a 32-bit range. Elm applies `| 0` only in division and truncation, so Elm integer addition and multiplication do not wrap and can leave the integer range; PureScript applies it on every add and multiply.
- Both PureScript and Gleam chose "integer division by zero is 0" to keep division total; Elm's `(a / 0) | 0` also evaluates to 0 by JS semantics (inference from the code, not stated in the source), while `modBy 0` crashes. A pure language must pick one of: total with 0, a `Maybe`/`Result`-returning division, or a runtime trap.
- BigInt for a default `Int` has no supporting evidence of adequate performance: the only data points are an old negative one and a lukewarm secondary one, and Scala.js continues to invest in a non-BigInt Long. BigInt is a reasonable representation for an explicit arbitrary-precision or 64-bit type, as Fable and ReScript do.
- Decimal is too far from shipping (Stage 1) to be a target for a `Decimal` type.

### Gaps
- No current (2024-2026) BigInt versus Number benchmark from an engine or compiler team was found.
- ReScript's exact emitted code for int arithmetic (`| 0` on add/multiply, division by zero behaviour) was not fetched; only "32-bit" from the docs.
- Scala.js `Int` wrapping and division-by-zero semantics on JS were not in the fetched page.
- Exact browser/Node version numbers for `Math.sumPrecise` and Float16Array were not retrieved (MDN compatibility tables did not load).

## 7. Strings and characters

### Takeaway
All surveyed languages use the JS string (UTF-16 code units) as their string representation; they differ in what "length" and "char" mean. Gleam defines length as grapheme clusters (linear time) and offers a constant-time code-unit size; Elm and Fable expose a `Char` that is a JS string; ClojureScript and Fable have no real char type.

### Cited Findings
- Well-Formed Unicode Strings (`String.prototype.isWellFormed`/`toWellFormed`) finished in ES2024 (Guy Bedford, Bradley Farias, Michael Ficarra) — [finished-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/finished-proposals.md)
- "Compare Strings by Codepoint" is Stage 1 (Mathieu Hofman, Mark Miller, Christopher Hiller; last presented 2025-04): "there's no facility to compare strings by code points" — [stage-1-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/stage-1-proposals.md); [Igalia, April 2025](https://blogs.igalia.com/compilers/2025/05/20/summary-of-the-april-2025-tc39-plenary/)
- `String.prototype.codePoints` is Stage 1 and dormant (last presented 2018-05); `String.dedent` Stage 2 (2026-01); "Trim Specific Characters" Stage 1 (2026-12, unlinked) — [stage-1-proposals.md](https://raw.githubusercontent.com/tc39/proposals/main/stage-1-proposals.md); [tc39/proposals README](https://raw.githubusercontent.com/tc39/proposals/main/README.md)
- Gleam: `string.length` "Gets the number of grapheme clusters in a given `String`"; "This function has to iterate across the whole string to count the number of graphemes, so it runs in linear time. Avoid using this in a loop."; `byte_size` is deprecated in favour of the constant-time `code_unit_size`; "Erlang uses UTF8 and JavaScript uses UTF16, so the same string can have a" different size per target; `to_graphemes` "is slow"; `to_utf_codepoints` gives a list of `UtfCodepoint` — [gleam-lang/stdlib string.gleam](https://raw.githubusercontent.com/gleam-lang/stdlib/main/src/gleam/string.gleam)
- Gleam `stringBits` uses `TextEncoder` to get UTF-8 bytes for bit arrays on JS — [gleam prelude.mjs](https://raw.githubusercontent.com/gleam-lang/gleam/main/compiler-core/templates/prelude.mjs)
- Elm: "A `String` can represent any sequence of unicode characters"; `String.toList "🙈🙉🙊" == ['🙈','🙉','🙊']` (one `Char` per code point even outside the BMP); `Char` is a raw JS string in production and a `String` object in debug; `String.length` is documented only as "Get the length of a string" — [elm/core String.elm](https://raw.githubusercontent.com/elm/core/master/src/String.elm); [elm/core Utils.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/Utils.js)
- Fable: chars are "compiled as JS strings of length 1" — [Fable compatibility](https://fable.io/docs/javascript/compatibility.html)
- ClojureScript: no character type; characters are single-character strings — [ClojureScript, Differences from Clojure](https://clojurescript.org/about/differences)
- Kotlin/JS: `Char` maps to a `Number` holding the code; `CharArray` is a `Uint16Array` — [Kotlin docs, js-to-kotlin-interop](https://kotlinlang.org/docs/js-to-kotlin-interop.html)
- ReScript: string is the JS string; `char` is not a shared type — [ReScript manual, Shared Data Types](https://rescript-lang.org/docs/manual/shared-data-types)
- PureScript: `String` is a non-null JS string — [PureScript by Example, ch. 10](https://book.purescript.org/chapter10.html)

### Inferences
- Because every language keeps the JS string, lone surrogates can enter from JS. `isWellFormed`/`toWellFormed` (ES2024) are the native tools to validate or repair at the FFI boundary if Pynkie wants its `String` to mean "sequence of Unicode scalar values".
- A `Char` defined as a Unicode scalar value (Elm's model: a string holding one code point) has to be a JS string of length 1 or 2, or a number; Kotlin's number-as-code-unit `Char` cannot represent non-BMP characters in one value.
- Making `length` mean graphemes (Gleam) is correct for users but O(n) and locale/Unicode-version dependent; offering separate explicit functions for code units, code points and graphemes avoids one ambiguous `length`.
- Strings compare by UTF-16 code unit with `<`; there is no native code-point ordering yet (the proposal is Stage 1), so an `Ord String` instance that promises code-point order needs runtime code.

### Gaps
- `Intl.Segmenter` was not researched directly (no MDN or spec page fetched); whether Gleam's JS grapheme functions use it was not confirmed (the Gleam source fetched does not mention it).
- Elm `String.length` being UTF-16 code units is widely reported but was not confirmed from the fetched source (the docs are silent; the kernel `String.js` was not fetched).
- PureScript's `Char` representation and its `Data.String.CodePoints` versus `CodeUnits` split were not fetched.

## 8. null and undefined at the boundary: Option/Maybe mappings

### Takeaway
Languages either erase the option (ReScript: `None` is `undefined`; Fable: `None` is `null`), which gives `T | undefined` or `T | null` to TypeScript for free but needs special handling for nested options, or keep `Maybe` as a real tagged value (Elm, PureScript, Gleam), which is uniform but forces explicit conversion at every JS boundary.

### Cited Findings
- ReScript: `None` → `undefined`, `Some(x)` → `x`; "`option` only treats `undefined` as `None`, not `null`"; JS values that may be `null` or `undefined` must be typed `Nullable.t` and converted with `Nullable.toOption`/`fromOption` — [ReScript manual, Null, Undefined and Option](https://rescript-lang.org/docs/manual/null-undefined-option)
- ReScript nested options: `Some(None)` is a frozen cached marker `{ BS_PRIVATE_NESTED_SOME_NONE: 0 }`, `Some(Some(None))` has depth 1, and so on; `fromNullable` maps both `null` and `undefined` to `None` — [ReScript runtime Primitive_option.res](https://raw.githubusercontent.com/rescript-lang/rescript/master/packages/@rescript/runtime/Primitive_option.res)
- ReScript `@as(null)` and `@as(undefined)` are valid variant-case representations, so a variant can model `null | undefined | T` exactly; unit compiles to `undefined` — [ReScript manual, Variant](https://rescript-lang.org/docs/manual/variant); [ReScript manual, Shared Data Types](https://rescript-lang.org/docs/manual/shared-data-types)
- Fable: `Some 5` → `5`, `None` → `null`; "Nested options have an actual runtime representation"; `[<AllowNullLiteral>]` permits `null` for a type; erased unions `U2`..`U9` model TypeScript unions — [Fable compatibility](https://fable.io/docs/javascript/compatibility.html); [Fable docs, Features](https://fable.io/docs/javascript/features.html)
- PureScript: a typed value is never `null` or `undefined` ("a `Boolean` evaluates to a JavaScript `true` or `false`, never `null` or `undefined`"); `Maybe` is an ordinary ADT whose representation is private; foreign code should receive `Just` and `Nothing` as arguments; possibly-undefined values use a foreign type converted with `toMaybe`; the compiler cannot check what foreign code returns — [PureScript by Example, ch. 10](https://book.purescript.org/chapter10.html)
- Gleam: `Nil` is the unit type and compiles to `undefined`; "Gleam has no `null`"; absence is `Option` (a custom type, so a class instance on JS) — [Gleam language tour](https://tour.gleam.run/everything/); [Gleam v0.16 announcement (2021, stale)](https://gleam.run/news/v0.16-gleam-compiles-to-javascript/)
- ClojureScript: `nil` corresponds to both `null` and `undefined` — [ClojureScript, Differences from Clojure](https://clojurescript.org/about/differences)
- Kotlin/JS: nullable `Type?` is `Type | null | undefined`; `Unit` is `undefined` — [Kotlin docs, js-to-kotlin-interop](https://kotlinlang.org/docs/js-to-kotlin-interop.html)
- Elm: unit is `0` in production builds, not `undefined` — [elm/core Utils.js](https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/Utils.js)

### Inferences
- Erasing `Option` breaks parametricity unless nested options are boxed: `Option<Option<T>>` and `Option<T>` where `T` may itself be `undefined` need a marker, and generic code must run the check on every wrap and unwrap (ReScript's `some`/`valFromOption`). A language that monomorphises or knows statically that `T` is non-nullable can skip it.
- `undefined` versus `null` as `None` is a real fork: ReScript's choice matches optional properties and missing arguments in TypeScript, Fable's matches DOM/JSON conventions; each needs a second mechanism for the other. Accepting both on input and emitting one (as ClojureScript and Kotlin do for reads) is the most forgiving for imports.
- Keeping `Maybe` as a tagged value keeps the type system honest but means a Pynkie function returning `Maybe a` is awkward for TypeScript callers unless the compiler generates boundary conversions or a `.d.ts` with a discriminated union.
- Unit as `undefined` (ReScript, Gleam, Kotlin, PureScript's recommendation) makes `() => void` callbacks interoperate without wrappers.

### Gaps
- Elm's `Maybe` at ports/JSON boundaries (decoders, `Json.Decode.nullable`) was not researched.
- Scala.js `js.UndefOr` and `Option` mapping was not researched.
- How Gleam's generated TypeScript declarations type `Option` was not researched.
- Fable's exact nested-option wrapper representation was not fetched.
