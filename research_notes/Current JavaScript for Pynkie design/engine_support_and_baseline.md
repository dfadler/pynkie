# Engine support for ES2025-ES2027 features and the output baseline for a compile-to-JS language (state as of 2026-12-29)

Data provenance used throughout:

- **BCD** = `@mdn/browser-compat-data` v8.1.14, built 2026-12-17, read from <https://unpkg.com/@mdn/browser-compat-data/data.json> (source repo: <https://github.com/mdn/browser-compat-data>). This is what MDN's compatibility tables render.
- **WF** = `web-features` `data.json` (latest on 2026-12-29) from <https://unpkg.com/web-features/data.json> (source repo: <https://github.com/web-platform-dx/web-features>). This is the dataset behind web.dev/MDN "Baseline" badges, and it carries browser release dates.
- **TC39** = <https://github.com/tc39/proposals/blob/main/finished-proposals.md> (fetched 2026-12-29).
- Not consulted directly (budget): chromestatus.com, caniuse.com, webkit.org feature status, Firefox/Deno/Bun release notes, node.green. Every version below is BCD's, not cross-checked against the engines' own release notes unless a second source is cited.

## 1. Support matrix: TC39 edition and first shipping version per engine/runtime

### Takeaway
Every feature on the list is now Stage 4: ES2025 (iterator helpers, Set methods, Promise.try, Float16Array, RegExp modifiers, import attributes/JSON modules), ES2026 (Array.fromAsync, Error.isError, Math.sumPrecise, Uint8Array base64, JSON.parse source text, Iterator.concat, upsert) and ES2027 (explicit resource management, Temporal, Iterator.zip, chunking, includes, join) are all finished proposals. The laggards are Safari (ERM, Temporal, zip only arrived in Safari 27.3 on 2026-12-14) and Node (no Node release has Iterator.zip/includes/join/chunks or Math.sumPrecise; Temporal, upsert and Iterator.concat need Node 26; Uint8Array base64 needs Node 25+, i.e. effectively 26).

### Cited Findings

Editions (all Stage 4), per TC39 finished-proposals — [TC39](https://github.com/tc39/proposals/blob/main/finished-proposals.md):

| Feature | Expected edition | Stage-4 meeting (as extracted) |
|---|---|---|
| New Set methods | ES2025 | 2024-04 |
| RegExp modifiers | ES2025 | 2024-10 |
| Import attributes; JSON modules | ES2025 | 2024-10 |
| Sync iterator helpers | ES2025 | 2024-12 |
| `Promise.try` | ES2025 | extracted as "2026-07", which cannot be right for an ES2025 feature; treat the date as unverified |
| Float16Array / `Math.f16round` | ES2025 | 2025-02 |
| `RegExp.escape` | ES2025 | 2025-02 |
| `Array.fromAsync` | ES2026 | 2025-05 |
| `Error.isError` | ES2026 | 2025-05 |
| `Math.sumPrecise` | ES2026 | 2025-07 |
| Uint8Array to/from base64 (and hex) | ES2026 | 2025-07 |
| Iterator sequencing (`Iterator.concat`) | ES2026 | 2025-11 |
| JSON.parse source text access | ES2026 | 2025-11 |
| Upsert (`getOrInsert`, `getOrInsertComputed`) | ES2026 | 2026-01 |
| Import Text | ES2026 (as listed; meeting 2026-11) | 2026-11 |
| Explicit resource management | ES2027 | 2026-05 |
| Temporal | ES2027 | 2026-05 |
| Joint iteration (`Iterator.zip`, `zipKeyed`) | ES2027 | 2026-05 |
| `Atomics.pause` | ES2027 (as listed) | 2026-05 |
| Iterator chunking (`chunks`, `windows`) | ES2027 | 2026-09 |
| `Iterator.prototype.includes` | ES2027 | 2026-09 |
| `Iterator.prototype.join` | ES2027 | 2026-09 |

- Not finished and still pre-Stage-4 as of the same fetch: Decorators (Stage 2.7), Import Bytes (Stage 2.7), Error Stack Accessor (Stage 3), Deferring Module Evaluation (Stage 3), Source Phase Imports (Stage 3) — [tc39/proposals README](https://github.com/tc39/proposals/blob/main/README.md)

First shipping version (BCD v8.1.14; "no" = `false` in BCD, "?" = BCD has no data for that runtime). Chrome/Firefox/Safari release dates from WF — [BCD](https://github.com/mdn/browser-compat-data/tree/main/javascript); [WF](https://github.com/web-platform-dx/web-features):

| Feature | Chrome (V8) | Firefox | Safari (JSC) | Node.js | Deno | Bun |
|---|---|---|---|---|---|---|
| `using` | 134 (2025-03-04) | 141 (2025-07-22) | 27.3 (2026-12-14) | 24.0.0 | 1.37 | 1.0.23 |
| `await using` | 134 | 141 | 27.3 | 24.0.0 | 2.2.10 | 1.0.23 |
| `DisposableStack`, `AsyncDisposableStack` | 134 | 141 | 27.3 | 24.0.0 | 2.2.10 | 1.3.0 |
| `SuppressedError` | 134 | 141 | 27.3 | 24.0.0 | 2.2.10 | 1.0.23 |
| `Symbol.dispose` / `Symbol.asyncDispose` | 125 / 127 | 141 | 27.3 | 24.0.0 (partial in 18.18 and 20.4: fs/stream only) | 1.37 | 1.0.23 |
| Temporal | 144 (2026-01-13) | 139 (2025-05-27) | 27.3 (2026-12-14) | 26.0.0 | 2.7 | 1.4.0 |
| Sync iterator helpers (`Iterator.prototype.map` etc.) | 122 (2024-02-20) | 131 (2024-10-01) | 18.4 (2025-03-31) | 22.0.0 | 1.39 | 1.1.31 |
| `Iterator.concat` | 146 (2026-03-10) | 147 (2026-01-13) | 26.4 (2026-03-24) | 26.0.0 | 2.7.2 | 1.3.7 |
| `Iterator.zip` / `zipKeyed` | 153 (2026-09-08) | 148 (2026-02-24) | 27.3 | no | no | 1.4.0 |
| `Iterator.prototype.chunks` / `windows` | no | 154 (2026-08-18) | 27.3 | ? | ? | 1.4.0 |
| `Iterator.prototype.includes` | 154 (2026-09-22) | 154 | 27.3 | no | no | 1.4.0 |
| `Iterator.prototype.join` | 153 | 154 | 27.3 | ? | ? | 1.4.0 |
| `Promise.try` | 128 (2024-08-20) | 134 (2025-01-07) | 18.2 (2024-12-11) | 23.0.0 | 1.46 | 1.1.22 |
| `Error.isError` | 134 | 138 (2025-04-29) | 18.4 partial; full only in "preview" | 24.3.0 (24.0.0 partial) | 2.2 | 1.1.39 partial |
| `Array.fromAsync` | 121 (2024-01-23) | 115 (2023-07-04) | 16.4 (2023-03-27) | 22.0.0 | 1.38 | 1.0.0 |
| Set methods (`union` etc.) | 122 | 127 (2024-06-11) | 17 (2023-09-18) | 22.0.0 | 1.42 | 1.0.0 |
| `Map`/`WeakMap` `getOrInsert[Computed]` | 145 (2026-02-10) | 144 (2025-10-14) | 26.2 (2025-12-12) | 26.0.0 | 2.6.7 | 1.2.20 |
| `Math.sumPrecise` | 147 (2026-04-07) | 137 (2025-04-01) | 26.2 | no | 2.7.8 | 1.2.18 |
| `Uint8Array.fromBase64` / `toBase64` | 140 (2025-09-02) | 133 (2024-11-26) | 18.2 | 25.0.0 | 2.5.0 | 1.1.22 |
| JSON.parse source text (`context` arg, `JSON.rawJSON`, `isRawJSON`) | 114 | 135 (2025-02-04) | 18.4 | 21.0.0 | 1.33 | 1.1.43 |
| Import attributes (`with`) | 123 (2024-03-19) | 138 | 17.2 (2023-12-11) | 20.10.0 (also 18.20.0) | 1.37 | 1.0.0 |
| JSON modules (`with {type:'json'}`) | 123 | 138 | 17.2 | 20.10.0 (also 18.20.0) | 1.37 | 1.0.0 |
| RegExp modifiers `(?i:…)` | 125 (2024-05-14) | 132 (2024-10-29) | 26 (2025-09-15) | 23.0.0 | 1.44 | 1.2.3 |
| Float16Array / `Math.f16round` | 135 (2025-04-01) | 129 (2024-08-06) | 18.2 | 24.0.0 | 1.43 | 1.1.23 |
| `RegExp.escape` (ES2025, not asked but adjacent) | 136 | 134 | 18.2 | 24.0.0 | 2.3.2 | 1.1.22 |

- `Error.isError` partial-implementation note, verbatim substance: Safari 18.4, Node 24.0-24.2 and Bun 1.1.39 return `false` for `DOMException` instances; BCD links WebKit bug 292727, nodejs/node issue 56497 and oven-sh/bun issue 15821 — [BCD Error.json](https://github.com/mdn/browser-compat-data/blob/main/javascript/builtins/Error.json)
- The deprecated `assert` import syntax shipped in Chrome 91 and was removed in Chrome 126; Node had it from 16.14.0 and removed it in 22.0.0 — [BCD statements](https://github.com/mdn/browser-compat-data/blob/main/javascript/statements/import.json)
- V8's own article (published 2025-05-09) says explicit resource management shipped "in Chromium 134 and V8 v13.8"; the V8 number does not match Chrome 134 (which would be V8 13.4) and Node 24 with V8 13.6 has the feature per BCD, so treat "13.8" as suspect — [v8.dev](https://v8.dev/features/explicit-resource-management)
- Node 26.0.0 release post confirms Temporal "is now enabled by default in Node.js 26", V8 "14.6.202.33, which is part of Chromium 146", and lists `Iterator.concat()` and `[Weak]Map.prototype.getOrInsert[Computed]()` as new — [Node.js v26.0.0](https://nodejs.org/en/blog/release/v26.0.0)
- Latest browser versions in the WF dataset: Chrome 159 (2026-12-08), Firefox 162 (2026-12-08), Safari 27.3 (2026-12-14) — [WF](https://github.com/web-platform-dx/web-features)

### Inferences
- Node lacks `Math.sumPrecise`, `Iterator.zip`, `includes`, `join` because its newest V8 is 14.6 (Chromium 146) and those shipped in Chrome 147, 153 and 154. They cannot reach an LTS line before Node 28 unless backported; Node 27 (April 2027, V8 15.6 in current alphas) will have them but never becomes LTS-relevant for long (odd releases are short-lived, see section 3).
- Deno and Bun 1.0.x entries for `using` (Deno 1.37, Bun 1.0.23) predate V8/JSC native support, so they reflect those runtimes transpiling TypeScript/JS `using` themselves, with native `DisposableStack` arriving later (Deno 2.2.10, Bun 1.3.0). Not confirmed from release notes.
- The proposal list is fully Stage 4, so "stage" no longer discriminates; the discriminators are Safari 27.3 and Node 26.

### Gaps
- No dates were collected for Node, Deno or Bun point releases other than Node majors (section 3).
- Chromestatus, WebKit feature status and Firefox release notes were not read; BCD is the single source for the version numbers. BCD marks Safari full `Error.isError` only as "preview".
- BCD has no Node/Deno data for `Iterator.prototype.chunks`/`windows`/`join` ("?"), and says Chrome has no `chunks`/`windows` at all; I did not verify against chromestatus.
- The `Promise.try` Stage-4 meeting date extracted from finished-proposals.md looks wrong; the edition (ES2025) is consistent with everything else.
- The explicit-resource-management proposal README still labels itself "Stage 3" and lists only core-js as an implementation; it is stale relative to finished-proposals.md, which lists it as finished (2026-05, ES2027) — [proposal README](https://github.com/tc39/proposal-explicit-resource-management); [TC39](https://github.com/tc39/proposals/blob/main/finished-proposals.md)

## 2. Baseline status (web.dev / MDN) as of December 2026

### Takeaway
Only `Array.fromAsync` and the Set methods are Baseline **widely available**. Almost everything else is **newly available**, and the ES2027 group (explicit resource management, Temporal, `Iterator.zip`, `includes`, `join`) became newly available only on 2026-12-14 when Safari 27.3 shipped; they will not be widely available until mid-2029. `Error.isError` is not Baseline at all.

### Cited Findings
All rows from the web-features dataset — [WF](https://github.com/web-platform-dx/web-features) (the dataset rendered by [web.dev Baseline](https://web.dev/baseline)):

| web-features id | Baseline | Newly available since | Widely available since |
|---|---|---|---|
| `array-fromasync` | widely | 2024-01-25 | 2026-07-25 |
| `set-methods` | widely | 2024-06-11 | 2026-12-11 |
| `promise-try` | newly | 2025-01-07 | (expected 2027-07) |
| `iterator-methods` (sync iterator helpers) | newly | 2025-03-31 | (expected 2027-09) |
| `json-raw` (JSON.parse source text) | newly | 2025-03-31 | — |
| `atomics-pause` | newly | 2025-04-01 | — |
| `float16array` | newly | 2025-04-04 | — |
| `json-modules` | newly | 2025-04-29 | — |
| `regexp-escape` | newly | 2025-05-01 | — |
| `uint8array-base64-hex` | newly | 2025-09-05 | — |
| `getorinsert` (upsert) | newly | 2026-02-14 | — |
| `iterator-concat` | newly | 2026-03-24 | — |
| `math-sum-precise` | newly | 2026-04-10 | — |
| `explicit-resource-management` | newly | 2026-12-14 | — |
| `temporal` | newly | 2026-12-14 | — |
| `iterator-zip-zipkeyed` | newly | 2026-12-14 | — |
| `iterator-includes` | newly | 2026-12-14 | — |
| `iterator-join` | newly | 2026-12-14 | — |
| `is-error` | **not Baseline** (no Safari entry; Safari 18.4 is partial) | — | — |

- No web-features entry exists for iterator chunking (`chunks`/`windows`); BCD shows no Chrome support — [WF](https://github.com/web-platform-dx/web-features); [BCD Iterator.json](https://github.com/mdn/browser-compat-data/blob/main/javascript/builtins/Iterator.json)
- Import attributes syntax and RegExp modifiers have no dedicated web-features id; BCD tags them into the broad `js-modules` and `regexp` features — [BCD](https://github.com/mdn/browser-compat-data/tree/main/javascript)

### Inferences
- "Widely available" is defined as 30 months after the newly-available date (the two widely-available rows above are exactly +30 months). On that rule: Promise.try 2027-07, iterator helpers and JSON source text 2027-09, Float16Array 2027-10, Uint8Array base64 2028-03, upsert 2028-08, Iterator.concat 2028-09, Math.sumPrecise 2028-10, ERM/Temporal/zip/includes/join 2029-06.
- From BCD versions, import attributes would compute as newly available 2025-04-29 (Firefox 138 was last) and RegExp modifiers 2025-09-15 (Safari 26 was last). These are my calculations, not a published Baseline badge.
- Baseline covers browsers only (Chrome, Edge, Firefox, Safari incl. mobile). It says nothing about Node/Deno/Bun, where the ordering differs (e.g. `using` is in Node 24 LTS but only two weeks old in Safari; `Math.sumPrecise` is Baseline but absent from every Node).

### Gaps
- I did not open the web.dev Baseline pages themselves; statuses are from the underlying dataset.

## 3. Node.js release lines in December 2026 and their V8 versions

### Takeaway
In December 2026 there is no "Current" line: Node 26 "Lithium" became Active LTS on 2026-10-28, Node 24 "Krypton" and Node 22 "Jod" are Maintenance LTS, Node 20 and 25 are end-of-life, and Node 27 exists only as alphas (release scheduled 2027-04-22). V8 versions: Node 22 = 12.4, Node 24 = 13.6, Node 26 = 14.6.

### Cited Findings
Schedule from — [nodejs/Release schedule.json](https://github.com/nodejs/Release/blob/main/schedule.json); versions/V8 from — [nodejs.org/dist/index.json](https://nodejs.org/dist/index.json):

| Line | Codename | Released | Active LTS from | Maintenance from | End of life | Status Dec 2026 | Latest release (date) | V8 |
|---|---|---|---|---|---|---|---|---|
| 20 | Iron | 2023-04-18 | 2023-10-24 | 2024-10-22 | 2026-04-30 | EOL | — | — |
| 22 | Jod | 2024-04-24 | 2024-10-29 | 2025-10-21 | 2027-04-30 | Maintenance LTS | 22.24.0 (2026-12-07) | 12.4.254.21 |
| 24 | Krypton | 2025-05-06 | 2025-10-28 | 2026-10-20 | 2028-04-30 | Maintenance LTS | 24.24.0 (2026-12-07) | 13.6.233.17 |
| 25 | — | 2025-10-15 | never | 2026-04-01 | 2026-06-01 | EOL | 25.9.0 (2026-03-31) | 14.1.146.11 |
| 26 | Lithium | 2026-05-05 | 2026-10-28 | 2027-10-20 | 2029-04-30 | **Active LTS** | 26.15.1 (2026-12-17) | 14.6.202.34 |
| 27 | — | 2027-04-22 (scheduled) | 2027-10-20 (as listed in schedule.json) | — | 2030-04-30 | alpha only | 27.0.0-alpha.0.5.0 (2026-12-23) | 15.6.75.60 |

- Node 26.0.0 shipped V8 14.6.202.33, "part of Chromium 146" — [Node.js v26.0.0](https://nodejs.org/en/blog/release/v26.0.0)

What each supported Node line has, from the section 1 matrix — [BCD](https://github.com/mdn/browser-compat-data/tree/main/javascript):

| Feature | Node 22 (EOL 2027-04) | Node 24 (EOL 2028-04) | Node 26 (EOL 2029-04) |
|---|---|---|---|
| Iterator helpers, Set methods, `Array.fromAsync`, import attributes, JSON source text | yes | yes | yes |
| `Promise.try`, RegExp modifiers (Node 23+) | no | yes | yes |
| `using`/`await using`, `DisposableStack`, Float16Array, `RegExp.escape` | no | yes | yes |
| `Error.isError` | no | 24.3.0+ | yes |
| Uint8Array base64 (Node 25+) | no | no | yes |
| Temporal, `Iterator.concat`, upsert | no | no | yes |
| `Math.sumPrecise`, `Iterator.zip`/`includes`/`join`/`chunks` | no | no | no |

### Inferences
- The schedule.json entry for v27 carries an `lts` date and a 2030 end date, which is unusual for an odd-numbered line; either Node's release policy changed (annual majors that all become LTS) or the extraction misread it. Verify against <https://github.com/nodejs/Release> before relying on "Node 27 is LTS".
- A baseline of "all supported Node LTS lines" in December 2026 means Node 22, i.e. ES2025 minus Promise.try/RegExp modifiers/Float16Array. After 2027-04-30 it becomes Node 24: full ES2025 plus `using`, but no Temporal, upsert, `Iterator.concat` or base64.

### Gaps
- Deno and Bun do not publish an LTS schedule comparable to Node's that I checked; their V8/JSC versions per release were not collected.

## 4. Output baselines of other compile-to-JS compilers

### Takeaway
Two camps. Older functional compilers (Elm, ReScript, Kotlin/JS default, ClojureScript's default input level) still sit at ES5-era syntax; newer or recently revised ones pick a fixed modern floor and tell users to down-level with a bundler: Gleam states "ECMAScript 2022 or higher", Scala.js defaults to ES2015 with a linker `esVersion` knob, and TypeScript 7 removed ES5 and defaults `target` to the latest stable edition (`es2026` in 7.1). None of the ones verified ship their own polyfills; down-levelling below the floor is delegated to esbuild/Babel/Closure/a bundler.

### Cited Findings
- **Gleam**: "Gleam's JavaScript target supports ECMAScript 2022 or higher." Future versions "may upgrade the required ECMAScript version"; for older runtimes a bundler or similar tool can compile the output down. No compiler flag for the ES level is documented on that page — [Gleam compatibility reference](https://gleam.run/documentation/compatibility-reference/)
- **TypeScript (current docs, 7.1)**: "By default, TypeScript targets the latest stable ECMAScript version (`es2026` in TypeScript 7.1)." "As of TypeScript 7.0, `ES3` and `ES5` targets are no longer supported (`ES2015`/`ES6` is the lowest supported target)." `ESNext` "should be used with caution, since it doesn't mean the same thing between different TypeScript versions". `target` also sets the default `lib` — [TSConfig target](https://www.typescriptlang.org/tsconfig/target.html)
- **TypeScript 7.0 announcement (2026-07-08)**: "`target` defaults to the current stable ECMAScript version immediately preceding `esnext`"; "`target: es5` is no longer supported"; "`downlevelIteration` is no longer supported"; "`module` defaults to `esnext`"; "`module: amd, umd, systemjs, none` are no longer supported" — [Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)
- **TypeScript 7 down-level reach**: a December 2025 progress post said down-level emit then only went back to `es2021` with no decorator down-levelling, with `es2015` planned; and that users needing ES5 should use a post-processor such as Babel or esbuild. Search-snippet only, not re-read; the current tsconfig page says ES2015 is the floor — [Progress on TypeScript 7, December 2025](https://devblogs.microsoft.com/typescript/progress-on-typescript-7-december-2025); [TSConfig target](https://www.typescriptlang.org/tsconfig/target.html)
- **Scala.js**: linker `ESFeatures.esVersion` defaults to ES2015 (the default since 1.0.0); set with `scalaJSLinkerConfig ~= (_.withESFeatures(_.withESVersion(ESVersion.ES2018)))`; values ES5_1 and ES2015-ES2020 as of 1.6.0; `withUseECMAScript2015` deprecated since 1.6.0 — [ESFeatures API 1.15.0](https://scala-js.org/api/scalajs-linker-interface-js/1.15.0/org/scalajs/linker/interface/ESFeatures.html); [Scala.js 1.6.0 announcement](https://www.scala-js.org/news/2021/06/09/announcing-scalajs-1.6.0) (older sources: 2021-2023, search-snippet only)
- **Scala.js ES5.1**: a February 2025 RFC proposed deprecating ES5.1 support in the next release; outcome not verified — [RFC thread](https://users.scala-lang.org/t/rfc-deprecating-support-for-ecmascript-5-1-in-scala-js/10567) (forum post)
- **Kotlin/JS**: "Kotlin/JS can generate JavaScript for the ES5, ES2015, and ES2020 versions of the ECMAScript standard." "`es5` provides compatibility with older JavaScript environments and is the default target." `es2015` enables ES modules, classes and generators (used to compile `suspend` functions); `es2020` compiles `Long` to `BigInt`. Changed via `compilerOptions { target = "es2020" }` in Gradle. Browser targets bundle with webpack — [Kotlin/JS project setup](https://kotlinlang.org/docs/js-project-setup.html)
- **ClojureScript**: output goes through Google Closure Compiler; "`:language-in` defaults to `:ecmascript5`" and "`:language-out` defaults to `:no-transpile`"; both accept `:ecmascript3` through `:ecmascript-next`; `:rewrite-polyfills` lets Closure inject polyfills and requires `:language-in` of `:es6` or higher; `:target` is `:nodejs`, `:webworker`, `:bundle` or `:none` (default implies browser) — [ClojureScript compiler options](https://clojurescript.org/reference/compiler-options)
- **ReScript**: the v12 docs' polyfill page says ReScript compiles to ES5, except that it can optionally emit ES module `import`/`export`. ReScript 12 (2025-11-25) made the `rescript` npm package itself ESM and ships `@rescript/runtime` in both ESM and CommonJS — [ReScript browser support and polyfills (v12)](https://rescript-lang.org/docs/manual/v12.0.0/browser-support-polyfills); [ReScript 12 release](https://rescript-lang.org/blog/release-12-0-0) (search-snippet only; the build-configuration page I tried returned 404)
- **PureScript**: since 0.15.0 the compiler emits ES modules only, and the FFI is ES modules with CommonJS no longer supported; `purs bundle` was replaced by external bundlers (esbuild is the common choice). The separate `purs-backend-es` (purescript-backend-optimizer) emits "modern ECMAScript" with extra optimisations and needs PureScript 0.15.4+ — [PureScript v0.15.0 released](https://discourse.purescript.org/t/purescript-v0-15-0-released/2989); [purescript-backend-optimizer README](https://github.com/aristanetworks/purescript-backend-optimizer/blob/main/README.md) (search-snippet only)
- **Fable (F#)**: homepage states output is compatible with ES2015 and common tooling; since Fable 3 the compiler writes JS files directly (Babel is no longer an external step, though the compiler still builds a Babel-shaped AST internally) — [fable.io](https://fable.io/); [rollup-plugin-fable](https://github.com/fable-compiler/rollup-plugin-fable) (search-snippet only)
- **Elm**: the official guide's production recipe is `elm make --optimize` followed by an external minifier (uglifyjs in the guide); output is a single IIFE-wrapped script. There is no target flag — [Elm guide: asset size](https://guide.elm-lang.org/optimization/asset_size); IIFE detail from a community gist — [lydell gist](https://gist.github.com/lydell/b92ec8b6c7ae91945da10c814e565d5e) (blog-tier)

### Inferences
- The pattern that has won among actively developed compilers: pick one stated floor (an ES edition), emit ESM, expose at most a coarse "ES version" knob, and delegate anything lower to esbuild/swc/oxc/Babel. Gleam is the cleanest precedent for a small functional language: one sentence of policy, no knob.
- TypeScript's choice to make the default track "latest stable edition" while warning against `ESNext` is the precedent for separating "syntax level emitted" (`target`) from "built-ins assumed" (`lib`). A compiler with its own runtime needs both statements: which syntax it emits and which globals its runtime calls.
- Kotlin/JS shows the cost of an ES5 default: features (generators for coroutines, BigInt for Long) are gated behind opt-in targets, producing two code-generation paths.
- No compiler surveyed states its baseline in terms of Baseline/browser versions or Node LTS; all state an ECMAScript edition.

### Gaps
- Elm's emitted syntax level (commonly described as ES5) is not stated in any primary source I found.
- PureScript's exact ES syntax level in default `purs` output was not found in a primary source; only "ES modules".
- ReScript's and Fable's current configuration docs were not read directly (one 404, otherwise snippets); the Fable ES2015 statement may be dated.
- Whether any of these support `using` or Temporal in output or stdlib was not investigated.
- swc/oxc/esbuild support for down-levelling `using` was not checked. TypeScript has down-levelled `using` since 5.2 from memory; unverified this session.

## 5. Temporal: real availability, polyfills, usability as a stdlib basis

### Takeaway
Temporal is Stage 4 (ES2027) and native in every current engine, but only just: Safari 27.3 shipped it on 2026-12-14, Node needs 26 (Active LTS since October 2026), and Node 22/24, which are supported until April 2027 and April 2028, do not have it. A standard library can be designed on Temporal's data model today, but shipping it means bundling a roughly 19-52 kB (min+gzip) polyfill for Node 22/24 and any Safari older than two weeks.

### Cited Findings
- Stage 4, expected ES2027, finished at the 2026-05 meeting — [TC39](https://github.com/tc39/proposals/blob/main/finished-proposals.md)
- Native: Firefox 139 (2025-05-27), Chrome/Edge 144 (2026-01-13), Safari and iOS Safari 27.3 (2026-12-14), Node 26.0.0, Deno 2.7, Bun 1.4.0; BCD lists no flags and `experimental: false` — [BCD Temporal.json](https://github.com/mdn/browser-compat-data/blob/main/javascript/builtins/Temporal.json)
- Baseline newly available since 2026-12-14 — [WF](https://github.com/web-platform-dx/web-features)
- "The Temporal API is now enabled by default in Node.js 26." — [Node.js v26.0.0](https://nodejs.org/en/blog/release/v26.0.0)
- `temporal-polyfill` (FullCalendar) v1.0.9: 19.1 kB min+gzip (23.1 kB for the `/full/` build) versus 52.1 kB for `@js-temporal/polyfill`; claims "near-perfect" compliance against the November 2026 spec with 2 intentional deviations, and says `@js-temporal/polyfill` targets the March 2025 spec. Requires Chrome 80 / Firefox 74 / Safari 14 / Node 16+; published as ES2020, ESM-only; its global entry point defers to native Temporal when present; a codemod exists to move from its function API to standard `Temporal.*` — [temporal-polyfill README](https://unpkg.com/temporal-polyfill/README.md) (self-reported by the package, including the comparison with its competitor)
- `@js-temporal/polyfill` 0.5.0 reflects proposal changes adopted between May 2023 and March 2025, and uses JSBI internally — [@js-temporal/polyfill changelog](https://raw.githubusercontent.com/js-temporal/temporal-polyfill/HEAD/CHANGELOG.md) (search-snippet only)
- A third package, `temporal-polyfill-lite`, claims other polyfills track an outdated spec (as of February 2026) and that it is about 10% smaller than `temporal-polyfill` for Gregorian-only use; competitor's own claim — [temporal-polyfill-lite README](https://cdn.jsdelivr.net/npm/temporal-polyfill-lite@0.4.2/README.md) (search-snippet only)

### Inferences
- "Usable as the basis of a stdlib date/time module today": yes for the type model (Instant, PlainDate, PlainTime, PlainDateTime, ZonedDateTime, Duration are immutable value types, which suits a pure language), and yes natively on Node 26+, Deno 2.7+, Bun 1.4+, Chrome 144+, Firefox 139+, Safari 27.3+. Not yet without a polyfill for servers on Node 24 (supported to 2028-04) or for iOS users who have not updated in the last two weeks.
- The polyfill cost lands on the runtime's distribution, not the compiler: an optional import that only loads when `globalThis.Temporal` is missing keeps it off modern targets.
- Engines implement Temporal with differing calendar/time-zone data (ICU versions); cross-engine behavioural differences for non-ISO calendars are plausible but I found no source this session.

### Gaps
- No test262 pass rates per engine for Temporal were collected; I cannot say which engines have known conformance gaps.
- No independent (non-author) comparison of the polyfills' size or compliance was found.
- Safari share on 27.3 two weeks after release: not researched.

## 6. Explicit resource management: semantics and caveats

### Takeaway
Disposal runs in reverse declaration order at scope exit, every resource is disposed even if an earlier disposal throws, and errors are chained (not aggregated flat) through `SuppressedError`, whose `.error` is the newer error and `.suppressed` the older one. It is native in Chrome 134+, Firefox 141+, Node 24+, and only since 2026-12-14 in Safari. I found no confirmed engine bug affecting correctness; the performance evidence is thin (one blog-tier report and one open Firefox optimisation bug).

### Cited Findings
- Reverse order: "`[Symbol.dispose]()` is invoked in the reverse order of their declaration"; `DisposableStack` disposes in reverse order of addition — [proposal README](https://github.com/tc39/proposal-explicit-resource-management)
- If disposal throws while the block completed normally, that error propagates; remaining resources are still disposed. "If exceptions are thrown both in the block following the `using` declaration and in the call to `[Symbol.dispose]()`, all exceptions are reported." — [proposal README](https://github.com/tc39/proposal-explicit-resource-management)
- `SuppressedError(error, suppressed, message, options)`: `error` is the most recent exception, `suppressed` the earlier one it replaced; multiple failures nest, so `e.suppressed.suppressed.suppressed` is possible. The proposal chose this over `AggregateError` because a suppressed error is directly tied to the error that suppressed it — [proposal README](https://github.com/tc39/proposal-explicit-resource-management)
- `null` and `undefined` initialisers are ignored by `using` and `await using`; any other value lacking the dispose method throws `TypeError` immediately at the declaration, not at scope exit — [proposal README](https://github.com/tc39/proposal-explicit-resource-management)
- `await using` looks up `Symbol.asyncDispose` first and falls back to `Symbol.dispose`; each disposal is awaited, and the declaration "introduces an implicit async interleaving point" at scope exit. Allowed in async function bodies, blocks and at module top level — [proposal README](https://github.com/tc39/proposal-explicit-resource-management)
- Placement limits: `using` is not allowed at the top level of a Script; not in the head of `for-in`; `await using` is not allowed directly inside a `case`/`default` clause — [proposal README](https://github.com/tc39/proposal-explicit-resource-management)
- `DisposableStack`: `use(value)` (ignores null/undefined, returns the value), `adopt(value, onDispose)`, `defer(onDispose)`, `move()` (transfers all resources to a new stack, leaving the old one disposed), `disposed` getter, `dispose()`; `AsyncDisposableStack` is the async counterpart — [proposal README](https://github.com/tc39/proposal-explicit-resource-management)
- V8 shipped it in Chromium 134; V8's article describes the same reverse-order and `SuppressedError` behaviour and gives no benchmarks — [v8.dev](https://v8.dev/features/explicit-resource-management)
- Firefox: bug 1899502 "optimise scope object creation for explicit resource management" was still open at the time the search snapshot was taken (opened about a year earlier, updated five months earlier), with the reporter wanting it done before shipping; bug 1943434 removed a non-syntactic try-finally from the implementation — [Bugzilla 1899502](https://bugzilla.mozilla.org/show_bug.cgi?id=1899502); [Bugzilla 1943434](https://bugzilla.mozilla.org/show_bug.cgi?id=1943434) (search-snippet only)
- A v8-dev thread titled "[13.5] Bug in explicit resource management?" exists; content not read — [v8-dev](https://groups.google.com/g/v8-dev/c/8tMZru3K3CU/m/DlVXUPtGDgAJ)
- One blog reports about a 10x slowdown in V8 when a disposable is built as an object literal with a computed `[Symbol.dispose]()` key and an inline function inside a factory, fixed by using a class. The author attributes it to the object-literal shape, not to `using` itself — [Zenn article](https://zenn.dev/kawaz/articles/js-object-literal-computed-inline-function-slow-en) (**blog only**, unverified)
- WebKit tracked the feature in bug 248707; BCD lists Safari 27.3 as first support — [WebKit bug 248707](https://bugs.webkit.org/show_bug.cgi?id=248707); [BCD](https://github.com/mdn/browser-compat-data/blob/main/javascript/statements/using.json)

### Inferences
- For a runtime that performs `Effect` values with typed failure, the `SuppressedError` chain is a linked list (newest error outermost), so a typed "finalizer failures" value has to be reconstructed by walking `.suppressed`; it is not an array like `AggregateError.errors`.
- The implicit await at `await using` scope exit means every scope with an async resource yields to the microtask queue once even if disposal is synchronous via the `Symbol.dispose` fallback; the proposal README does not say explicitly whether a `null` initialiser still awaits (the final spec text should be checked).
- A compiler does not need `using` syntax to get these semantics: a runtime-owned `DisposableStack`/`AsyncDisposableStack` in a `try/finally` gives the same ordering and error chaining with only library support, and that library part is polyfillable (core-js) where syntax is not.
- If the generated disposables are created as object literals with a computed `Symbol.dispose` key, the blog-reported V8 slow path could apply; emitting a class or a shared prototype sidesteps it. Worth a benchmark before deciding, since the evidence is a single blog.

### Gaps
- The proposal README contradicts itself on whether `await using` is allowed in a `for-of` head (grammar section says yes, semantics section says no); the ECMA-262 text was not read to settle it.
- No authoritative benchmark of `using` versus hand-written `try/finally` in V8, SpiderMonkey or JSC was found.
- No confirmed correctness bug in any engine was found; the v8-dev thread and the Firefox bugs were not opened. Absence of evidence here reflects a shallow search.
- JSC's implementation is two weeks old in release; no caveats found, and none searched for specifically.
