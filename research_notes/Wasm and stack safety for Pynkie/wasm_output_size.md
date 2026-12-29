# Wasm output size for GC and functional languages (state as of December 2026)

Reading notes for the writer:

- "Vendor" means the number comes from the language's own team. "Snippet only" means I saw the figure in a search-result summary and did not open the page; treat those as leads, not facts.
- Almost no source publishes raw + gzip + brotli for the same artefact. Where a column is missing, it was not published.
- Items dated before 2024 are marked "possibly stale".

## 1. Measured sizes by language

### Takeaway
Published like-for-like numbers are scarce, and most are vendor or community anecdotes. The pattern that does hold: languages that ship their own runtime or GC in linear memory (Go, Blazor, default Rust std) are 10x to 1000x larger on tiny programs than Wasm GC languages that lean on the host (MoonBit, Hoot, dart2wasm), and the size on small programs is set by runtime and standard library, not by user code.

### Cited Findings

Wasm GC languages

- Scala.js (vendor, current docs): "The generated code size of the Wasm backend is currently about twice as big as the JS backend in `fullLink` mode"; they "hope to significantly improve code size in the future by using `wasm-opt`". So the 2x figure is measured before any Binaryen pass. — [Scala.js WebAssembly backend docs](https://www.scala-js.org/doc/project/webassembly.html)
- Scala.js requires a Wasm 3.0 engine and an ES2022 host; supported engines listed are Node.js 25, Firefox 134, Chrome 137, Safari 26. The backend emits a single module only (no module splitting). — [Scala.js WebAssembly backend docs](https://www.scala-js.org/doc/project/webassembly.html)
- Scala.js test suite, from a 2025 talk by a Scala.js Wasm backend engineer: 14.5 MB JS, 4.1 MB JS after Closure, 6.5 MB Wasm. Snippet only, slide is in Japanese; if right, Wasm is about 1.6x the Closure-minified JS and less than half the unminified JS. — [Scala meets WebAssembly (Speaker Deck)](https://speakerdeck.com/tanishiking/scala-meets-webassembly)
- Kotlin/Wasm hello world (community Slack, undated, likely 2023, possibly stale; snippet only): about 1.5 MB Wasm (342 KB gzip) before Binaryen, 460 KB (134 KB gzip) after enabling Binaryen and more aggressive settings; the same hello world on the JS target was a 427 KB bundle. — [Kotlin Slack archive](https://slack-chats.kotlinlang.org/t/13871366/to-follow-up-with-my-previous-wasm-vs-js-findings-it-s-nice-)
- Kotlin, Kilua framework hello world (community; snippet only): Kotlin/JS 422 KB; Kotlin/Wasm 497 KB `.wasm` plus 17 KB `.js`. — [Kotlin Slack archive](https://slack-chats.kotlinlang.org/t/15996748/introducing-a-new-project-i-m-working-on-for-a-few-weeks-kil)
- Kotlin, another community thread (snippet only, undated): JS-IR 122 KB versus Wasm release 436 KB, Wasm debug 3 MB. — [Kotlin Slack archive](https://slack-chats.kotlinlang.org/t/504220/hi-everybody-i-just-wanted-to-clarify-the-current-situation-)
- Kotlin/Wasm with Compose Multiplatform: a tutorial project had `skiko.wasm` 8 MB and `composeApp.wasm` 5.7 MB (community; snippet only). The UI toolkit, not the language, dominates. — [Kotlin Slack archive](https://slack-chats.kotlinlang.org/t/16938722/hi-all-i-am-new-to-kotlin-wasm-and-tried-to-follow-the-tutor)
- Kotlin 2.4.20 lists "reduced binary size for functional interfaces" for Wasm with no percentage; a secondary write-up claims 5 to 10% (unverified). Kotlin/Wasm became Stable in Kotlin 2.5.0 (December 2026). — [Kotlin 2.4.20 what's new](https://kotlinlang.org/docs/_llms/whatsnew2420.txt), [Kotlin 2.5 what's new](https://kotlinlang.org/docs/whatsnew25.html)
- Dart/Flutter (vendor, August 2026): "Total application bundle size is no more than 5% larger compressed over the wire" for Wasm versus JS builds. This is the closest any Wasm GC language gets to a published parity claim, and it is for whole Flutter apps where the renderer is shared. — [Flutter blog](https://flutter.dev/blog/try-flutter-web-with-webassembly-week)
- Flutter: keeping function names (`--no-strip-wasm`) costs roughly a 47% increase in Wasm binary size (vendor docs; snippet only). — [Flutter Wasm docs](https://docs.flutter.dev/platform-integration/web/wasm)
- dart2wasm: a `--minify` flag that replaces class names with `minified:Class<cid>` cut optimised hello world by 20% (vendor commit; snippet only). — [Dart SDK commit](https://dart.googlesource.com/sdk/+/7f668b63c358248e6bb64bf4d7f1b802a44fa5cf)
- Guile Hoot (vendor README, via search snippet): minimal compiled module is "some tens of kilobytes, uncompressed"; the JS interop helper is about 4 KB uncompressed. — [Hoot on Codeberg](https://codeberg.org/spritely/hoot)
- Guile Hoot, Wireworld demo (vendor blog; snippet only): 28 KiB gzipped download. — [Spritely blog](https://spritely.institute/news/scheme-wireworld-in-browser.html)
- Guile Hoot, an FFI hello world reported at 280.30 kB by a community user in February 2025 (unverified, unclear whether compressed). — [Spritely IRC log](https://logs.guix.gnu.org/spritely/2025-02-07.log)
- wasm_of_ocaml: no size figures are published in the April 2026 status post. It requires Binaryen 119 or later as part of the build, and Jane Street reports 2x to 8x speedups over js_of_ocaml. — [OCaml backstage, April 2026](https://ocaml.org/backstage/2026-04-16-wasm-of-ocaml-what-changed-since-6-1)
- MoonBit `print_and_concat` (vendor, November 2024): 182 bytes, 117 bytes after `wasm-opt -Oz`; Rust via `wasm-pack` 20,727 bytes; Rust with LTO, `opt-level='z'`, nightly `build-std` and `panic_immediate_abort` 12,534 bytes (12,706 after `wasm-opt -Oz`, that is, slightly larger). — [MoonBit JS string builtins post](https://www.moonbitlang.com/blog/js-string-builtins)
- MoonBit fib (vendor, August 2023, possibly stale): 253 bytes versus Rust 498 bytes and Go 1,447,712 bytes. — [MoonBit first announcement](https://www.moonbitlang.com/blog/first-announce)
- MoonBit HTTP hello world component (vendor; snippet only): 27 KB versus Rust 100 KB and TypeScript 8.7 MB. — [MoonBit component model post](https://www.moonbitlang.com/blog/component-model)
- V8 team: on the `fannkuch` benchmark, Wasm GC output was 2.3 KB versus 6.1 to 9.6 KB for C and Rust, because no allocator is shipped; `dlmalloc` alone is about 6 KB and `emmalloc` over 1 KB. — [V8 blog, Wasm GC porting](https://v8.dev/blog/wasm-gc-porting)

Linear-memory languages

- Rust `wasm32-wasip1` hello world, release: about 64 KB; a no-std direct-WASI `_start` build: 703 bytes on Rust 1.82; default builds can exceed 1.8 MB (community; snippet only). — [Bytecode Alliance Zulip archive](https://bytecodealliance.github.io/zulip-archive/stream/206238-general/topic/Languages.20generating.20smallest.20wasm.20binaries.html)
- Zig hello world for `wasm32-wasi`: about 601 KB default, about 12 KB `-OReleaseFast`, about 199 bytes with `-OReleaseSmall` and direct WASI calls (community gist; snippet only). — [Gist](https://gist.github.com/EmNudge/f6c94d84c68cd678d3c6f06474441b80)
- C via Emscripten hello world: about 15 KB debug, about 2.0 KB `-O3` (same gist; snippet only). — [Gist](https://gist.github.com/EmNudge/f6c94d84c68cd678d3c6f06474441b80)
- TinyGo hello world with `fmt`: about 446 to 470 KB; about 17 KB without `fmt` and with `-no-debug` (same gist; snippet only). — [Gist](https://gist.github.com/EmNudge/f6c94d84c68cd678d3c6f06474441b80)
- Go: about 2 MB minimum, 10 MB or more with libraries (InfoQ, 2020, possibly stale; snippet only). — [InfoQ](https://www.infoq.com/news/2020/04/tinygo-go-iot-microcontrollers/)
- Blazor (cautionary case): Microsoft's own size guidance is a list of mitigations rather than numbers: runtime relinking, IL trimming, lazy-loaded assemblies, publish-time static Brotli/gzip compression, and switching off globalisation and timezone data. — [Microsoft Learn, Blazor app download size](https://learn.microsoft.com/en-us/aspnet/core/blazor/performance/app-download-size)
- In the wild (HTTP Archive, July 2025 crawl): median Wasm response is 14 KB, 90th percentile 381 KB desktop; .NET/Mono is 36.8% of identified modules, Scala 3.6%, AssemblyScript 2.4%, Rust 1.5%, Go/TinyGo about 0.1%. — [Web Almanac 2025, WebAssembly](https://almanac.httparchive.org/en/2025/webassembly)

Why MoonBit is small

- Vendor's stated reasons: the language is designed for dead code elimination and omits features that hinder it; the standard library is structured so unused parts fall away; whole-program optimisation; multi-level IRs that remove high-level redundancy before lowering. — [MoonBit first announcement](https://www.moonbitlang.com/blog/first-announce)
- For the 182-byte figure specifically: string concatenation and printing are imported from the host through JS string builtins (`use-js-builtin-string: true`, module loaded with `builtins: ["js-string"]`), and Wasm GC means no allocator or collector is in the binary. — [MoonBit JS string builtins post](https://www.moonbitlang.com/blog/js-string-builtins)

### Inferences
- MoonBit's headline numbers are benchmarks chosen so that the module contains almost nothing: no formatting machinery, no allocator, strings from the host. The technique generalises (import, do not bundle); the 60x ratio does not generalise to real applications.
- `wasm-opt -Oz` took MoonBit from 182 to 117 bytes (36% off) but made the already-LTO'd Rust build slightly larger. Binaryen pays off most on output that has not been through an LLVM-grade optimiser, which is the situation of any new compiler.
- Kotlin's 1.5 MB to 460 KB after Binaryen (about 70% off raw, 61% off gzip) and Scala.js's 2x-without-Binaryen suggest Binaryen is worth roughly a 2x to 3x raw reduction for a class-based Wasm GC language. This rests on one old community data point.
- A Kotlin or Scala hello world lands in the hundreds of kilobytes because their standard libraries (collections, string formatting, reflection metadata, class names) are pulled in by ordinary programs, not because Wasm GC is inherently large; Hoot and MoonBit show tens of kilobytes or less on the same platform.

### Gaps
- No published sizes found for Grain, Roc, GHC's Wasm backend, or AssemblyScript hello world; no primary-source number for Blazor's minimum download.
- No brotli figures for any Wasm GC language, and gzip only for Kotlin (old) and Hoot (one demo).
- No todo-app-scale comparison across languages exists that I could find. The only way to get one is to build it.
- Kotlin Slack pages returned HTTP 429 on fetch, so those figures could not be opened and checked.
- wasm_of_ocaml versus js_of_ocaml size: nothing published in the sources reached.

## 2. Where the bytes go in Wasm GC output

### Takeaway
No source publishes a section-by-section breakdown for a Wasm GC module. The evidence is indirect: names and metadata are worth 20 to 47%, bundled libraries that duplicate host features (strings, regex, allocator) are the largest avoidable cost, and the type section is significant enough that Binaryen has four separate passes just for it.

### Cited Findings
- Names: stripping function names saves about a third of a Flutter Wasm binary (keeping them is a 47% increase). — [Flutter Wasm docs](https://docs.flutter.dev/platform-integration/web/wasm)
- Class-name strings: minifying them saved 20% on dart2wasm hello world. — [Dart SDK commit](https://dart.googlesource.com/sdk/+/7f668b63c358248e6bb64bf4d7f1b802a44fa5cf)
- Kotlin/Wasm leaves fully qualified class names out by default because storing them increases application size (snippet only). — [Kotlin Wasm configuration docs](https://kotlinlang.org/docs/wasm-configuration.html)
- Memory management: `dlmalloc` about 6 KB, `emmalloc` over 1 KB, all avoided by Wasm GC. — [V8 blog, Wasm GC porting](https://v8.dev/blog/wasm-gc-porting)
- Type section: Binaryen ships `--type-merging` ("reducing binary size"), `--reorder-types` (orders private types to shrink LEB-encoded type indices), `--minimize-rec-groups`, and `--type-finalizing`. — [Binaryen GC Optimization Guidebook](https://github.com/WebAssembly/binaryen/wiki/GC-Optimization-Guidebook)
- Casts: `--strip-refining-casts` removes casts not needed for validation; `--type-generalizing` and `--relax-nullability` let locals merge, which "can sometimes help significantly". — [Binaryen GC Optimization Guidebook](https://github.com/WebAssembly/binaryen/wiki/GC-Optimization-Guidebook)
- Closures: wasm_of_ocaml drops the code-pointer field from closures never called indirectly (6.2) and uses precise struct types for closure environments instead of generic arrays (6.1). — [OCaml backstage, April 2026](https://ocaml.org/backstage/2026-04-16-wasm-of-ocaml-what-changed-since-6-1)
- Boxed numbers: wasm_of_ocaml 6.3 added number and reference unboxing, keeping values in locals and turning non-escaping `ref` cells into locals. — [OCaml backstage, April 2026](https://ocaml.org/backstage/2026-04-16-wasm-of-ocaml-what-changed-since-6-1)
- Lambdas/functional interfaces: Kotlin 2.4.20 reduced Wasm binary size for functional interfaces. — [Kotlin 2.4.20 what's new](https://kotlinlang.org/docs/_llms/whatsnew2420.txt)
- Bundled libraries versus host: Google Sheets replaced a Wasm-compiled regex library (re2j) with the browser's `RegExp` and got a nearly 100x speedup; the team's lesson is to use browser APIs over bundled libraries, and that native string implementations are hard to beat. — [web.dev, Google Sheets Wasm GC case study](https://web.dev/case-studies/google-sheets-wasmgc)
- Inlining: switching dart2wasm from `-O3` to `-Os` cut code size 10% and compile time 10% on the flute benchmark, with mixed speed results. — [Dart SDK commit, February 2024](https://dart.googlesource.com/sdk/+/af1b5b804405226f0d5beaa1e71678b1ae5ead6c)

### Inferences
- For a language like Pynkie (closures, algebraic data types, no classes), the likely top costs in order are: standard library pulled in by reachability, per-closure struct and function types, generic code duplication if monomorphised, cast instructions around a uniform representation, and names. This ordering is my inference from the mitigations above, not a measurement.
- Monomorphisation versus uniform representation: no source gave numbers. The trade is structural: monomorphising multiplies function bodies and types but removes casts and boxes; uniform representation (`eqref`/`anyref` plus casts, as OCaml and Scheme do) keeps one copy of each function but pays a cast and sometimes a box at each use. OCaml and Hoot use the uniform approach and are among the smaller outputs.

### Gaps
- No published breakdown (type section versus code versus data) for any Wasm GC toolchain. `wasm-opt --metrics` or `wasm-tools objdump` on a real module is the way to get it.
- Exception-table and vtable/itable byte costs: nothing found.

## 3. Size techniques, ranked

### Takeaway
The ranking below is ordered by evidence of payoff. The top three (do not ship what the host has, whole-program dead code elimination in the source compiler, run Binaryen in closed-world mode) are each worth tens of percent or more; everything below is single-digit to low-double-digit percent.

### Cited Findings

Ranked list (who uses it, measured saving, cost)

1. Import host functionality instead of bundling it (strings via JS string builtins, `RegExp`, `Math`, collections where semantics allow).
   - Who: MoonBit, Scala.js, Kotlin, dart2wasm, Google Sheets (J2Wasm).
   - Saved: MoonBit's whole module is 182 bytes when strings come from the host; Sheets got about 100x speed on regex by not bundling it. — [MoonBit](https://www.moonbitlang.com/blog/js-string-builtins), [web.dev](https://web.dev/case-studies/google-sheets-wasmgc)
   - Cost: low compiler complexity; ties the output to a JS host (Scala.js's standalone `WasmModule` mode loses `System.out`, regex, some `Math`). — [Scala.js docs](https://www.scala-js.org/doc/project/webassembly.html)
2. Whole-program dead code elimination in the source compiler, with a standard library designed to be eliminated.
   - Who: MoonBit (stated design goal), Scala.js linker, Kotlin, Dart tree shaker, Elm.
   - Saved: no isolated number; it is the stated reason for MoonBit's sizes. — [MoonBit first announcement](https://www.moonbitlang.com/blog/first-announce)
   - Cost: requires whole-program compilation at link time; a pure language with no reflection makes this easy.
3. Binaryen `wasm-opt` with `--closed-world`, run more than once.
   - Who: Kotlin, dart2wasm, wasm_of_ocaml (requires Binaryen 119+), J2Wasm ("6 or so" optimisation rounds); Scala.js plans to.
   - Saved: Kotlin hello world about 1.5 MB to 460 KB (community, old). Guidebook pipelines: `-O3 -O3`; `-O3 --gufa -O3`; `--type-ssa -O3 -O3 --type-merging -O3`. — [GC Optimization Guidebook](https://github.com/WebAssembly/binaryen/wiki/GC-Optimization-Guidebook), [Kotlin Slack](https://slack-chats.kotlinlang.org/t/13871366/to-follow-up-with-my-previous-wasm-vs-js-findings-it-s-nice-)
   - Cost: build time (each `-O3` is a full pipeline; GUFA is "heavyweight"); closed world means types at the module boundary are locked, so the boundary should use `anyref`/`externref`.
   - Recent increment: adding `dae2-optimizing` to the closed-world defaults gave a further 0.59% raw, 0.85% gzip-9 on already-optimised modules (snippet only). — [Binaryen commit #9493](https://chromium.googlesource.com/external/github.com/WebAssembly/binaryen/+/d4d68e0a6fc6a8dc9a7eb6fbfdf3f8a3bc565b82)
4. Strip names and debug info; minify any names kept for runtime use.
   - Who: Flutter (default in release), Kotlin (class names off by default), dart2wasm `--minify`.
   - Saved: about 32% of the binary (Flutter), 20% of hello world (Dart minify). — [Flutter docs](https://docs.flutter.dev/platform-integration/web/wasm), [Dart commit](https://dart.googlesource.com/sdk/+/7f668b63c358248e6bb64bf4d7f1b802a44fa5cf)
   - Cost: none in the compiler; stack traces need a separate symbol map.
5. Optimise for size, not speed, in the inliner (`-Os`/`-Oz`).
   - Who: dart2wasm. Saved: 10% size and 10% compile time, mixed speed. — [Dart commit](https://dart.googlesource.com/sdk/+/af1b5b804405226f0d5beaa1e71678b1ae5ead6c)
6. Type-section passes: `--type-merging`, `--reorder-types` (single module) or `--minimize-rec-groups` (split modules), `--type-finalizing` last, optionally `--type-generalizing`, `--relax-nullability`, `--strip-refining-casts`.
   - Saved: no numbers published. Cost: `--strip-refining-casts` is only safe if traps never happen. — [GC Optimization Guidebook](https://github.com/WebAssembly/binaryen/wiki/GC-Optimization-Guidebook)
7. String constant handling: `--string-lifting -O3 --string-lowering-magic-imports-assert -O3` lets Binaryen fold and deduplicate string operations, then lowers constants to imported globals rather than data segments plus decoding code. — [GC Optimization Guidebook](https://github.com/WebAssembly/binaryen/wiki/GC-Optimization-Guidebook), [Binaryen changelog](https://github.com/WebAssembly/binaryen/blob/main/CHANGELOG.md)
8. Representation choices in the source compiler: unboxing, dropping unused closure fields, shared base types for lambdas.
   - Who: wasm_of_ocaml 6.1 to 6.3, Kotlin 2.4.20. Saved: no size numbers. — [OCaml backstage](https://ocaml.org/backstage/2026-04-16-wasm-of-ocaml-what-changed-since-6-1), [Kotlin 2.4.20](https://kotlinlang.org/docs/_llms/whatsnew2420.txt)
9. Code splitting and lazy loading: `wasm-split` has a multi-split mode, a `--strip-debug` option, and now exports/imports "only necessary elements, avoiding bloat"; `wasm-merge` plus `wasm-metadce` do the reverse (link modules, then prune across the JS/Wasm boundary). — [Binaryen changelog](https://github.com/WebAssembly/binaryen/blob/main/CHANGELOG.md), [Binaryen README](https://github.com/WebAssembly/binaryen/blob/main/README.md)
   - Counter-example: Scala.js Wasm cannot split modules yet. — [Scala.js docs](https://www.scala-js.org/doc/project/webassembly.html)
   - Blazor uses lazy-loaded assemblies per route. — [Microsoft Learn](https://learn.microsoft.com/en-us/aspnet/core/blazor/performance/app-download-size)
10. Delta updates via shared-dictionary compression (see section 4): 97% smaller than gzip on a version-to-version update of a JS bundle. — [Cloudflare](https://blog.cloudflare.com/shared-dictionaries)

### Inferences
- A compiler that emits Wasm GC and shells out to `wasm-opt` gets items 3 to 7 for the price of a build dependency. Items 1, 2 and 8 have to be designed into the language's compiler and standard library, and they are where the order-of-magnitude differences come from.
- A shared, separately cached runtime module only helps when the runtime is large and stable across apps. With whole-program dead code elimination the "runtime" is different per program, so the two techniques pull against each other. Shared-dictionary compression gets most of the caching benefit without giving up dead code elimination.
- Because the type-section passes need a closed world, and a closed world needs opaque types at the boundary, the interop design (what crosses between Pynkie-Wasm and JS) directly sets how much Binaryen can shrink.

### Gaps
- No published numbers for `--gufa`, `--type-ssa`, `--type-merging`, `--minimize-rec-groups`, signature pruning/refining, `--converge` or `--strip-producers` individually. The Guidebook gives pipelines and no measurements.
- No evidence found of any toolchain using outlining, a custom compact encoding with `DecompressionStream`, or a shared cacheable runtime module in production for Wasm GC.
- `wasm-split` is not described in the Binaryen README; only changelog entries were found. Its profile-guided mode was not confirmed from a primary source this session.

## 4. Compression and what the user actually downloads

### Takeaway
I found no public head-to-head measurement of gzip versus brotli versus zstd on Wasm versus minified JS, so "Wasm compresses worse/better" is unsettled by sources. What is solid: brotli is what Wasm is served with in practice (about 78%), plain zstd is now in all three engines, and dictionary transport is Chromium-only but gives 97%+ savings on updates.

### Cited Findings
- Wasm responses in the wild (July 2025 crawl): brotli 78.1%, gzip 17.9%, zstd 3.9% on desktop. — [Web Almanac 2025](https://almanac.httparchive.org/en/2025/webassembly)
- In 2021 (possibly stale) about 40% of Wasm responses on mobile were served uncompressed; recompressing with brotli level 9 moved the median from almost 290 KB to almost 240 KB (about 17%). — [Web Almanac 2021](https://almanac.httparchive.org/en/2021/webassembly)
- JS for comparison: brotli is about 14 to 15% smaller than gzip (225 KB bundle to 53.1 KB brotli versus 61.6 KB gzip). — [web.dev brotli codelab](https://web.dev/articles/codelab-text-compression-brotli)
- Kotlin/Wasm data points give gzip ratios of 23% (1.5 MB to 342 KB, unoptimised) and 29% (460 KB to 134 KB, after Binaryen): optimised Wasm compresses less well than unoptimised. — [Kotlin Slack](https://slack-chats.kotlinlang.org/t/13871366/to-follow-up-with-my-previous-wasm-vs-js-findings-it-s-nice-)
- Elm TodoMVC JS: 24,123 bytes minified to 9,148 gzip (38%). — [Elm guide](https://guide.elm-lang.org/optimization/asset_size)
- `Content-Encoding: zstd`: Chrome 123 (March 2024), Firefox 126 (May 2024), Safari 26.3 with the caveat that it does not work on Safari 26.3 running on older macOS versions. — [caniuse zstd](https://caniuse.com/zstd)
- Compression Dictionary Transport (RFC 9842, `dcb`/`dcz`): Chrome and Edge 130+; not in Firefox (work in progress) or Safari. MDN marks it limited availability. — [caniuse](https://caniuse.com/wf-compression-dictionary-transport), [MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Compression_dictionary_transport)
- Cloudflare (April 2026): three-phase rollout; phase 1 passes dictionary headers and encodings through, later phases manage and then auto-generate dictionaries. Lab test: 272 KB JS bundle, 92.2 KB gzip, 2.6 KB with the previous version as dictionary. — [Cloudflare blog](https://blog.cloudflare.com/shared-dictionaries)
- Blazor pre-compresses at publish time and relies on the server to negotiate `br` or `gz`. — [Microsoft Learn](https://learn.microsoft.com/en-us/aspnet/core/blazor/performance/app-download-size)

### Inferences
- From the scattered ratios, gzip takes optimised Wasm to roughly 25 to 30% of raw and minified JS to roughly 27 to 38% of raw, so they compress about equally; a 2x raw gap stays close to a 2x gap on the wire. This is an inference from unrelated programs, not a controlled comparison.
- Flutter's "no more than 5% larger compressed" is the only vendor statement expressed in on-the-wire terms, which is the number that matters to a user.
- Dictionary transport changes the question for repeat visits: with the previous build as dictionary, the download is the size of the diff. Deterministic, stable compiler output (same input gives nearly the same bytes, stable function and type ordering) then matters more than absolute size. Binaryen states its tools are deterministic.

### Gaps
- No controlled gzip/brotli/zstd comparison of a Wasm module against the same program's minified JS. Cheap to run locally on any Scala.js or Kotlin dual-target build.
- Whether npm registries or bundlers pre-compress Wasm: not researched. (npm tarballs are gzip; nothing found on brotli pre-compression in bundlers.)
- `DecompressionStream` for custom formats: nothing found on anyone using it for Wasm delivery.
- Dictionary transport measurements on Wasm specifically: none found; Cloudflare's numbers are for JS.

## 5. Startup cost

### Takeaway
V8 compiles Wasm lazily per function with a fast one-pass baseline compiler, and only caches optimised code for large modules loaded through the streaming API, so small modules are cheap to start and never cached. No published time-to-interactive comparison between a language's Wasm and JS outputs was found.

### Cited Findings
- V8: "Initially, V8 does not compile any functions in a WebAssembly module"; functions are compiled lazily with Liftoff on first call, and hot functions are recompiled with TurboFan in the background, with no on-stack replacement. — [V8 Wasm compilation pipeline](https://v8.dev/docs/wasm-compilation-pipeline)
- Code caching: only modules compiled with `WebAssembly.compileStreaming` (and `instantiateStreaming`) are cached; only TurboFan code is cached, once the amount passes a threshold; Liftoff code is never cached because recompiling is nearly as fast as loading from cache. — [V8 Wasm compilation pipeline](https://v8.dev/docs/wasm-compilation-pipeline), [V8 code caching for Wasm](https://v8.dev/blog/wasm-code-caching)
- Speculative inlining and devirtualisation in V8 cut Sheets calculation time about 40%; Binaryen made Java benchmarks about 1.9x faster. — [web.dev](https://web.dev/case-studies/google-sheets-wasmgc), [V8 blog](https://v8.dev/blog/wasm-gc-porting)
- Runtime comparisons after startup: Scala.js Wasm is geomean 30% lower run time on compute, but "(significantly) slower" when the workload is JS interop; Flutter reports 2x faster frames; Sheets 2x faster than JS after starting 2x slower. — [Scala.js docs](https://www.scala-js.org/doc/project/webassembly.html), [Flutter blog](https://flutter.dev/blog/try-flutter-web-with-webassembly-week), [web.dev](https://web.dev/case-studies/google-sheets-wasmgc)

### Inferences
- Because compilation is lazy and per function, startup cost tracks the code that runs at startup plus validation of the whole module, not total module size. Download bytes are the main size-dependent startup cost.
- To be cacheable in Chrome a module must be loaded with the streaming API and served with the `application/wasm` MIME type; a compiler's JS loader should always emit `instantiateStreaming`.

### Gaps
- No published Wasm-compile versus JS-parse time for equivalent programs from a single language, and no time-to-interactive comparison.
- The V8 pipeline page does not mention Turboshaft or current tiering thresholds; Firefox and Safari pipelines were not researched.

## 6. JS-side comparison

### Takeaway
The smallest functional-language JS outputs are in the single-digit to low-tens of kilobytes gzipped for a small app, reached by whole-program dead code elimination plus a standard minifier. That is the bar a Wasm backend has to meet.

### Cited Findings
- Elm TodoMVC (vendor guide): 122,297 bytes compiled, 24,123 minified, 9,148 gzip. Recipe: `elm make --optimize`, then `uglifyjs --compress` with `pure_funcs=[F2..F9,A2..A9],pure_getters,keep_fargs=false,unsafe_comps,unsafe`, then `uglifyjs --mangle`. `--optimize` shortens record field names. — [Elm guide](https://guide.elm-lang.org/optimization/asset_size)
- Elm elm-spa-example (community, possibly stale): UglifyJS 96,879 minified / 30,597 gzip; Closure Compiler 97,254 / 31,100, so Closure gave no gain on a realistic app. — [Elm Discourse](https://discourse.elm-lang.org/t/comparing-uglifyjs-and-google-closure-compiler/2883)
- Elm minifier lesson: the compiler marks curried-call helpers so the minifier can treat them as pure; without a purity annotation Uglify could not drop unused code. — [elm-dev thread](https://groups.google.com/g/elm-dev/c/wVp0J2NFjEk)
- PureScript `purs-backend-es` (vendor announcement): 20 to 25% smaller minified bundles and 25 to 35% faster; one Halogen project went 595.3 KB (0.14 + zephyr) to 502.9 KB (0.15) to 400.3 KB (0.15 + `purs-backend-es`). — [PureScript Discourse](https://discourse.purescript.org/t/announcing-purescript-backend-optimizer/3126)
- Scala.js: Closure took the test suite from 14.5 MB to 4.1 MB (snippet only). Scala.js 1.22.0 (June 2026) is still adding JS-side size optimisations. — [Speaker Deck](https://speakerdeck.com/tanishiking/scala-meets-webassembly), [Scala.js 1.22.0](https://www.scala-js.org/news/2026/06/20/announcing-scalajs-1.22.0/)
- Kotlin/JS hello world: 122 KB (JS-IR) to 427 KB depending on thread (community; snippet only). — [Kotlin Slack](https://slack-chats.kotlinlang.org/t/504220/hi-everybody-i-just-wanted-to-clarify-the-current-situation-)
- js_of_ocaml: enabling effect handlers (CPS transform) makes code about 20% larger (snippet only). — [js_of_ocaml performance docs](https://ocaml.org/p/js_of_ocaml/6.4.1/doc/performances.html)

### Inferences
- The JS target gets its small sizes from tools the compiler does not have to write: a minifier does renaming, and tree-shaking bundlers do module-level elimination. The compiler's job is to emit minifier-friendly code: pure annotations, no dynamic property access, ES modules with no top-level side effects.
- The js_of_ocaml effects figure is relevant to stack safety: a CPS or trampolining transform for stack safety on JS should be expected to cost on the order of 20% in size.

### Gaps
- No size numbers found for ReScript or Gleam output.
- Uncurrying and constructor-unboxing savings are not quantified separately anywhere I found.

## 7. Has any Wasm GC language reached size parity with its own JS backend?

### Takeaway
One vendor claims near-parity (Dart/Flutter: within 5% compressed); none claims to beat its JS backend. Scala.js is at about 2x before using Binaryen at all, and Kotlin community numbers range from near-parity to 3.5x.

### Cited Findings
- Flutter: Wasm bundle "no more than 5% larger compressed over the wire". — [Flutter blog, August 2026](https://flutter.dev/blog/try-flutter-web-with-webassembly-week)
- Scala.js: about 2x in `fullLink`, with `wasm-opt` not yet applied. — [Scala.js docs](https://www.scala-js.org/doc/project/webassembly.html)
- Kotlin: 460 KB Wasm versus 427 KB JS in one thread, 436 KB versus 122 KB in another (community; snippet only). — [Kotlin Slack](https://slack-chats.kotlinlang.org/t/13871366/to-follow-up-with-my-previous-wasm-vs-js-findings-it-s-nice-), [Kotlin Slack](https://slack-chats.kotlinlang.org/t/504220/hi-everybody-i-just-wanted-to-clarify-the-current-situation-)
- Dart SDK docs state dart2wasm output is smaller than equivalent JavaScript, without numbers (snippet only, third-party mirror; treat as unverified). — [dart2wasm docs mirror](https://www.mintlify.com/dart-lang/sdk/compilers/dart2wasm)

### Inferences
- What parity took for Dart, as far as the sources show: Binaryen at `-Os`, stripped names, minified class names, and a mature whole-program tree shaker shared with the JS backend. All of these are available to a new compiler.
- What parity would take for a new language: (1) strings and standard collections from the host, (2) whole-program dead code elimination before emitting Wasm, (3) Binaryen closed-world pipeline with the type passes, (4) no names in release builds. The JS backend's remaining structural advantage is that the JS engine already contains the runtime for closures, dynamic dispatch and strings, so each use costs a few characters, where Wasm must declare types and often emit casts.
- Scala.js's 2x is an upper bound for a toolchain that has done none of step 3.

### Gaps
- Flutter's claim is unaudited and includes the shared rendering engine, which dilutes the compiler-output difference. No independent measurement found.

## 8. Tooling a small compiler project could adopt

### Takeaway
Binaryen is the one dependency that matters: Apache-2.0, actively released, usable as a CLI, a C library or an npm package, and already the standard back end for Kotlin, Dart and OCaml Wasm GC output. `twiggy` is archived.

### Cited Findings
- Binaryen: Apache-2.0; latest release `version_134.a` on 2026-12-03 (`version_133` 2026-09-21, `version_132` 2026-08-12); repository pushed to on the day of this research. — [Binaryen on GitHub](https://github.com/WebAssembly/binaryen) (licence and dates read with `gh api` this session)
- Binaryen has "a simple C API in a single header", and `binaryen.js`, "a standalone JavaScript library" published on npm as `binaryen`; all tools are deterministic. Tools include `wasm-opt`, `wasm-merge`, `wasm-metadce`, `wasm-ctor-eval` (runs functions at compile time), `wasm-reduce`. — [Binaryen README](https://github.com/WebAssembly/binaryen/blob/main/README.md)
- `wasm-opt --metrics` reports instruction counts before and after a pass, which serves as a basic size profiler. — [GC Optimization Guidebook](https://github.com/WebAssembly/binaryen/wiki/GC-Optimization-Guidebook)
- `binaryen.js` wrapper repository: Apache-2.0, active (pushed 2026-12-29). — [AssemblyScript/binaryen.js](https://github.com/AssemblyScript/binaryen.js)
- `wasm-tools` (Bytecode Alliance): Apache-2.0 per GitHub's licence detection, active (pushed 2026-12-29). — [bytecodealliance/wasm-tools](https://github.com/bytecodealliance/wasm-tools)
- WABT: Apache-2.0, active (pushed 2026-12-15). — [WebAssembly/wabt](https://github.com/WebAssembly/wabt)
- `twiggy` size profiler: repository has moved to `AlexEne/twiggy` and is archived (last push 2026-02-18); Apache-2.0. — [twiggy on GitHub](https://github.com/AlexEne/twiggy)
- wasm_of_ocaml sets a floor of Binaryen 119 for its users, a precedent for requiring Binaryen as an external build dependency. — [OCaml backstage](https://ocaml.org/backstage/2026-04-16-wasm-of-ocaml-what-changed-since-6-1)

### Inferences
- For a compiler written in or targeting the JS ecosystem, `binaryen` from npm gives in-process optimisation with no native build step, at the cost of a large dependency and slower passes than the native binary.
- Emitting Wasm text or binary and running `wasm-opt` in CI is the lowest-commitment route and matches what Kotlin, Dart and OCaml do.

### Gaps
- GitHub reports only the primary licence; `wasm-tools` and `twiggy` may be dual-licensed (Apache-2.0 with LLVM exception, or MIT). Check each repository's licence files before depending on them.
- Whether `twiggy` understands Wasm GC modules was not checked; given it is archived, assume not.
- `binaryen.js` performance versus native `wasm-opt` on GC modules: no numbers found.
