# PureScript pain points: tooling, compiler, build pipeline and performance

Research date: 2026-12-29. Scope: toolchain and compiled output only (not language design, libraries or community).

Reading notes for the report writer:

- Items marked **[snippet]** come from a search-result summary of the linked page; the page itself was not opened in full. Treat wording as paraphrase and re-check before quoting.
- Items without that mark were read from the linked page via a fetch-and-summarise tool. Verbatim quotes are in quotation marks.
- The GitHub release pages for `purescript/purescript` and `purescript/spago` show day and month but **no year**, and the 0.14.x/0.15.x entries in the compiler CHANGELOG are undated. Where a year is not stated below, it was not established.

## 1. Compile times, incremental builds, memory use, and the Haskell-implemented compiler (install, binaries, ARM, Nix)

### Takeaway
Slow full builds and slow IDE feedback on large codebases are the most consistently documented toolchain complaint (minutes for 100K-320K LOC in 2022), and the compiler changelog shows a long series of performance and memory fixes rather than a single resolution; the latest notable ones are in 0.15.14 and 0.15.16. Because `purs` is a Haskell program, platforms without an official prebuilt binary (ARM until 0.15.9, Nix, FreeBSD arm64) had to build it from source, which users described as taking hours to a day.

### Cited Findings

Large-project build and IDE times
- June 2022, user roryc89: ~320K LOC including libraries, PureScript 0.14.5, MacBook Pro M1 (8 cores, 16 GB). A fresh full rebuild takes about 10 minutes. IDE operations "can occasionally take up to a minute to load and severely impact DX." Automatic imports take 15-20 s and type-hole suggestions 5-10 s (4 July 2022); "On an empty module an import takes around 2-3 seconds" (6 July 2022). The slow module was a 1,180-line Halogen component. — [Discourse: How to improve IDE incremental compilation and suggestion times in a large project](https://discourse.purescript.org/t/how-to-improve-ide-incremental-compilation-and-suggestion-times-in-a-large-project/3061)
- Same thread, June 2022, user fsoikin: ~100K LOC, full builds "also take minutes"; he observed that "until suggestion lookup is finished, incremental compilation doesn't start". Workaround: set `purescript.autocompleteLimit` to 50 in VS Code, after which autocomplete became near-instant. The thread ends without identifying a root cause. — [Discourse thread 3061](https://discourse.purescript.org/t/how-to-improve-ide-incremental-compilation-and-suggestion-times-in-a-large-project/3061)
- March 2019, user kevinbarabash (cross-posted from compiler issue #3557): a two-source-file React project with 456 output folders took 10.47 s for a full build, 2.93 s for a no-change rebuild and 3.18 s after a trivial edit; `pulp --watch build` took about 3 s per change. He concluded that the many build setups he tried were all slow. Maintainers pointed to content-hash rebuilds (#3145), precompiled dependencies (#2477) and the new CST parser (#3555). — [Discourse: Incremental builds are slow](https://discourse.purescript.org/t/incremental-builds-are-slow/685)
- Maintainer natefaubion's advice in that 2019 thread was to use `purs ide` fast rebuilds (compile only the edited module), with the stated trade-off of occasional inconsistency and possible runtime errors until a full build. — [Discourse: Incremental builds are slow](https://discourse.purescript.org/t/incremental-builds-are-slow/685)
- **[snippet]** May 2020, Justin Woo backported compiler changes onto 0.13.6 because the IDE server was "painful" for his team; externs files were JSON of 100+ KB to 10+ MB per module, and project load went from 30+ s to 3+ s after the change. — [Justin Woo, "Some backported PureScript changes for my own uses" (2020-05-22)](https://www.github.com/justinwoo/my-blog-posts/blob/master/posts/2020-05-22-some-backported-purescript-changes-for-my-own-uses.md)
- **[snippet]** SlamData reported that modifying a core module could take up to 2.5 minutes to recompile their application; profiling found a single lambda in type-class instance handling dominating runtime. Date not captured (early compiler era). — [Brian McKenna, "Optimising the PureScript compiler"](https://brianmckenna.org/blog/optimising_the_purescript_compiler)
- **[snippet]** Separate Discourse threads complain about compile times for type-class-heavy code and `RowList` iteration. — [Compilation and recompilation speed for typeclass-heavy workloads](https://discourse.purescript.org/t/compilation-and-recompilation-speed-for-typeclass-heavy-workloads/2473); [RowList iteration seems to be relatively slow](https://discourse.purescript.org/t/rowlist-iteration-seems-to-be-relatively-slow/1492); [Reducing incremental rebuild time with large file dependency](https://discourse.purescript.org/t/reducing-incremental-rebuild-time-with-large-file-dependency/1432)

What the compiler changelog says was fixed (all from one source)
- 0.13.0: new parser; the author reported a no-op `purs compile` on one codebase dropping from ~10 s to ~3 s. 0.13.4: rebuild decisions use content hashes. 0.13.6: import desugaring optimised, full builds roughly 30-40% faster. 0.13.8 (2020-05-23): binary-encoded externs sped up IDE load and incremental builds; IDE rebuilds update `cache-db.json`. 0.14.0: improved incremental rebuild times for modules with large dependencies (#3899). 0.14.1: fixed incorrect incremental builds when `--codegen` options differ. 0.15.7: IDE rebuilds can typecheck without writing to disk. 0.15.14: fixed a memory regression on very large files (>12K lines, CSE pass) and two space leaks when compiling many modules. 0.15.16: "Speed up IDE performance on large projects" (#4546) and ~30% faster large builds from `-fspecialize-aggressively` (#4584). — [purescript/purescript CHANGELOG.md](https://raw.githubusercontent.com/purescript/purescript/master/CHANGELOG.md)

Haskell implementation, binaries, ARM, Nix
- November 2021, user toastal asked for official ARM precompiled binaries; a Raspberry Pi build of the compiler "took a whole day" and had to be restarted after a missed flag, and a fanless ARM Chromebook was too slow to build it at all. User mohaalak wanted an M1/Termux build. No maintainer replied in the thread. Workaround reported by Swordlash: the npm `purescript` package on an M1 "Works like a charm" (x86 binary under Rosetta is the likely reason, but the thread does not say). — [Discourse: ARM precompiled binaries?](https://discourse.purescript.org/t/arm-precompiled-binaries/2679)
- Same thread: `easy-purescript-nix` only fetched prebuilt binaries because Nix could not build PureScript; cdepillabout submitted Nixpkgs PR #145310 (Nov 2021) to get `haskellPackages.purescript` building again. — [Discourse: ARM precompiled binaries?](https://discourse.purescript.org/t/arm-precompiled-binaries/2679)
- Fixed: official ARM64 release artifacts for Linux and macOS first shipped in 0.15.9 (changelog entry is undated). — [purescript/purescript CHANGELOG.md](https://raw.githubusercontent.com/purescript/purescript/master/CHANGELOG.md)
- **[snippet]** Before that, the community maintained ARM64 Docker images and build-it-yourself gists for M1 and Raspberry Pi. — [Discourse: PureScript builds in Docker for ARM64](https://discourse.purescript.org/t/purescript-builds-in-docker-for-arm64-for-running-on-apple-m1/2773); [Raspberry Pi build gist](https://gist.github.com/bbarker/7f6b831518e53dacb669febe223d0eae)
- **[snippet]** January 2017, nix-dev mailing list thread titled "purescript takes 4+ hours to build a hello world app on nixos"; another poster in the same thread said their builds stayed under a minute. — [nix-dev, January 2017](https://releases.nixos.org/nix-dev/2017-January/022632.html)
- **[snippet]** FreeBSD's package builders logged repeated arm64 build failures for `hs-purescript` 0.15.3 and 0.15.4 (July-October 2022). — [freebsd-haskell, July 2022](https://lists.freebsd.org/archives/freebsd-haskell/2022-July/000381.html); [freebsd-haskell, October 2022](https://lists.freebsd.org/archives/freebsd-haskell/2022-October/000493.html)
- **[snippet]** Install confusion: a user installed the wrong npm package (`purs` instead of `purescript`). — [Discourse: Installed purs globally and purs.bin runs, but not link to bin directory](https://discourse.purescript.org/t/installed-purs-globally-and-purs-bin-runs-but-not-link-to-bin-directory/2737)

### Inferences
- The complaint has moved rather than disappeared: 2019 complaints were about seconds on tiny projects (largely addressed by 0.13.x-0.14.0), 2022 complaints are about minutes and multi-second IDE latency on 100K+ LOC projects. The 0.15.16 changelog entries target exactly that case, but I found no user report measuring the effect.
- The ARM binary gap lasted from Apple Silicon's launch until 0.15.9; it is fixed, so it should be reported as historical.
- "Compiler is in Haskell" shows up in sources as a practical problem (building from source is slow and fragile on unsupported platforms) more than as a stated contributor-barrier complaint; I found no primary source making the contributor-barrier argument.

### Gaps
- No memory-use numbers for `purs` or `purs ide` (RSS figures) were found; only the changelog's qualitative leak fixes.
- No source found for Windows-specific install or performance complaints.
- No post-0.15.16 user benchmarks of build or IDE times; current (2026) large-project experience is unverified.
- The contributor-barrier criticism (Haskell codebase limits who can work on the compiler) is commonly asserted but I found no citable primary source for it in this pass.
- The SlamData and Justin Woo items were not read in full.

## 2. Package management: Bower, Pulp, psc-package, package sets, Spago legacy vs new Spago and the Registry

### Takeaway
PureScript users have lived through several package-manager generations, and the latest transition (Dhall-based `spago.dhall` to `spago.yaml` plus the Registry) required keeping a separate `spago-legacy` binary just to migrate. The rewritten Spago has reached a 1.0.x line (1.0.6 marked Latest), so the long "alpha/next" period appears to be over, but I found little primary material documenting concrete migration failures.

### Cited Findings
- The Spago README says migrating `spago.dhall` to `spago.yaml` requires the old tool: only the legacy release (0.21.0) contains the `migrate` command, and the rewritten codebase's releases start at 0.93.0. The recipe is: run `spago-legacy migrate`, delete the Dhall files, install the new Spago. A legacy package-set URL is rewritten to a registry `packageSet` entry. **[snippet]** — [purescript/spago README](https://raw.githubusercontent.com/purescript/spago/master/README.md)
- The "spago@next" announcement states that an earlier attempt to bolt Registry support onto the old Haskell codebase gave poor results, so Spago was rewritten (in PureScript) around the Registry; the old Spago supported only package-set workflows, the new one adds a version solver. **[snippet]** — [Discourse: Announcing Spago@next](https://discourse.purescript.org/t/announcing-spago-next-a-purescript-rewrite-registry-support-and-more/3737)
- Spago's release page lists 1.0.2 and 1.0.3 (01 Feb), 1.0.4 (30 Mar), 1.0.5 (13 Oct) and 1.0.6 (29 Nov, marked "Latest"), none labelled pre-release; the last legacy releases are 0.20.x and 0.21.0. Years are not shown on the page. Release notes are terse and list no breaking changes or known issues. — [purescript/spago releases](https://github.com/purescript/spago/releases)
- December 2021, Justin Woo (author of psc-package and an early package-sets maintainer): "the usage of Dhall in Package Sets is largely meaningless." — [Justin Woo, "Problems with updating PureScript libraries" (2021-12-14)](https://github.com/justinwoo/my-blog-posts/blob/master/posts/2021-12-14-problems-with-updating-purescript-libraries.md)
- Bower-era friction, March 2019: the editor plugin did not notice newly installed Bower dependencies and a full rebuild was needed after each install; the user found this confusing. — [Discourse: Incremental builds are slow](https://discourse.purescript.org/t/incremental-builds-are-slow/685)
- Tooling coupling: `spago bundle-app` cannot be used with the optimizing backend; users must switch to `purs-backend-es bundle-app`. — [purescript-backend-optimizer README](https://github.com/aristanetworks/purescript-backend-optimizer/blob/main/README.md)
- **[snippet]** Homebrew still carries a separate `psc-package` formula alongside `purescript`, a visible remnant of the older generation. — [Homebrew: psc-package](https://formulae.brew.sh/formula/psc-package)

### Inferences
- The generations in order are Bower + Pulp, psc-package + package sets, Spago (Haskell, Dhall), then Spago (PureScript, YAML, Registry). A project started around 2018 and kept current would have changed package manager and config format about three times. This sequence is assembled from the sources above plus general knowledge; the Bower/Pulp-to-Spago dates are not individually sourced here.
- Version numbering itself signals the disruption: the rewrite jumped from 0.21.0 to 0.93.0 and the two tools had to coexist under different binary names.
- With 1.0.x out and no pre-release label, "Spago is perpetually alpha" should be reported as a criticism that applied during the rewrite period and has since been addressed, subject to the year caveat.

### Gaps
- Years for the Spago 1.0.x releases were not established.
- No first-hand accounts of failed or painful `spago.dhall` to `spago.yaml` migrations were retrieved; `purescript/spago` and `purescript/registry` issue trackers were not searched directly.
- Bower's removal as the default (and Pursuit's dependence on Bower for publishing) is widely remembered as painful, but no source for it was collected here.
- Registry reliability, solver performance and lockfile complaints: not researched.

## 3. Generated JavaScript: currying, dictionary passing, core-compiler optimisation, DCE and bundle size, ESM and the loss of `purs bundle`

### Takeaway
The core compiler does little optimisation, a point made by the optimizer's own authors, and performance-sensitive users are pushed to a separate, non-incremental tool (`purs-backend-es`) plus an external bundler. The published numbers are vendor-reported ranges and forum anecdotes; I found no independent benchmark suite comparing PureScript output with JS, TS or Elm.

### Cited Findings

Optimisation and currying
- The Arista optimizer README states that the built-in optimizer "leaves a lot on the table by only performing naive syntactic rewrites in the JavaScript specific backend." — [purescript-backend-optimizer README](https://github.com/aristanetworks/purescript-backend-optimizer/blob/main/README.md)
- The same README reports "generally observed" improvements of 25-35% in runtime, 20-25% in minified bundle size and 15-20% in minified+gzip size, with the caveat that results vary by use case. — [purescript-backend-optimizer README](https://github.com/aristanetworks/purescript-backend-optimizer/blob/main/README.md)
- Its listed limitations are criticisms in their own right: optimisation and codegen are not incremental, so it is recommended only for production builds; it needs inlining directives to get the most out of it; exported directives must go in the module header because of an upstream compiler limitation; and it treats non-totality and reliance on evaluation order as undefined behaviour. Requires PureScript 0.15.4+. — [purescript-backend-optimizer README](https://github.com/aristanetworks/purescript-backend-optimizer/blob/main/README.md)
- June 2019, user Escapingbug: PureScript emits a function per argument, which may "quite slow down the overall performance", unlike BuckleScript, which compiles saturated curried calls to plain multi-argument calls. Replies: gonz said the gap reflects "optimization not having been a priority" and that not every community has people working on such things full-time; JordanMartinez said some optimisations are hard and efforts stall, and that contributors are wary of breaking changes. No benchmark numbers in the thread. — [Discourse: Why is the currying suffer so much on performance](https://discourse.purescript.org/t/why-is-the-currying-suffer-so-much-on-performance-rather-than-take-the-method-used-by-bucklescript/802)
- **[snippet]** Mixed results from early optimizer testers (2022): one found some files came out larger so the final bundle was about the same size; a Halogen user said it trims the bundle considerably. A user benchmarking `purescript-parsing` saw a speed-up so large they suspected the benchmark body was being optimised away. — [Discourse: Announcing purescript-backend-optimizer](https://discourse.purescript.org/t/announcing-purescript-backend-optimizer/3126); [Discourse: benchWith purescript-backend-optimizer](https://discourse.purescript.org/t/benchwith-purescript-backend-optimizer/3160)

Dead-code elimination and bundle size
- July 2022, user ursi, PureScript 0.14 output: `purs bundle` 292 KB; esbuild 1.3 MB; esbuild `--minify` 581 KB; with Zephyr first, esbuild 296 KB and esbuild `--minify` 121 KB. In other words, without Zephyr esbuild produced a bundle over four times larger than `purs bundle` on 0.14 output. — [Discourse: Is there a way to get esbuild to do more DCE?](https://discourse.purescript.org/t/is-there-a-way-to-get-esbuild-to-do-more-dce/3078)
- Causes given in that thread: 0.14 emitted CommonJS, which esbuild cannot tree-shake (JordanMartinez); without purity annotations esbuild keeps top-level FFI declarations that `purs bundle` assumed pure (thomashoneyman); modules imported from hand-written JS must be kept whole, limiting DCE (natefaubion). — [Discourse thread 3078](https://discourse.purescript.org/t/is-there-a-way-to-get-esbuild-to-do-more-dce/3078)
- Counterpoint from the same thread: on 0.15 (ES modules plus purity annotations) thomashoneyman's team saw a bundle about 30% smaller than Zephyr + webpack on 0.14. ursi later reported Zephyr 0.5 made "no/negligible difference" on purescript-language-server. — [Discourse thread 3078](https://discourse.purescript.org/t/is-there-a-way-to-get-esbuild-to-do-more-dce/3078)
- **[snippet]** The 0.15.0 release notes claim esbuild produces a bundle roughly 25% smaller than `purs bundle`; a commenter stressed the claim holds only for 0.15 output. — [Discourse: PureScript v0.15.0 Released](https://discourse.purescript.org/t/purescript-v0-15-0-released/2989)

ES modules and removal of `purs bundle`
- 0.15.0 changed the FFI from CommonJS to ES modules (#4232). — [purescript/purescript CHANGELOG.md](https://raw.githubusercontent.com/purescript/purescript/master/CHANGELOG.md)
- **[snippet]** `purs bundle` was dropped in 0.15.0 and users were directed to external bundlers such as esbuild; the release notes say most code that compiles with 0.14 does not compile with 0.15 (FFI files must be converted, e.g. with `lebab`). Maintainers' rationale in the RFC was maintenance cost and bugs in the old bundler. — [Discourse: PureScript v0.15.0 Released](https://discourse.purescript.org/t/purescript-v0-15-0-released/2989); [Discourse: RFC: The Future of the PureScript Bundler](https://discourse.purescript.org/t/rfc-the-future-of-the-purescript-bundler/2844)
- **[snippet]** Fallout reported by users: the global `PS` object that `purs bundle` exposed disappeared, breaking JS code that called into PureScript; and a user upgrading an embedded PureScript module in a React/TypeScript project to 0.15.15 hit module-format errors years after the release. — [Discourse: In PureScript 0.15 + esbuild, how do I call a PS function from a JS function?](https://discourse.purescript.org/t/in-purescript-0-15-esbuild-how-do-i-call-a-ps-function-from-a-js-function/3032); [Discourse: Facing module issue while doing purescript migration to v0.15.15](https://discourse.purescript.org/t/facing-module-issue-while-doing-purescript-migration-to-v0-15-15/4767)

### Inferences
- The toolchain for a production build is at least three separately maintained tools (`purs`, `purs-backend-es`, a JS bundler), and the optimised path differs from the dev path because the optimizer is not incremental. That means dev and production run materially different generated code.
- Dictionary-passing overhead is addressed by the optimizer (it advertises inlining and dictionary-related directives), which implies stock `purs` output pays that cost; no source I read states the overhead as a measured number.
- The ESM move fixed the DCE problem it was partly blamed for: the 4x bundle blow-up was specific to feeding 0.14 CommonJS output to esbuild.

### Gaps
- No independent, reproducible benchmark of PureScript output versus hand-written JS, TypeScript or Elm was found. The 25-35% figure is the optimizer project's own number.
- No measured figures for curried-call or dictionary-passing overhead specifically.
- Typical "hello world" or Halogen/React baseline bundle sizes for 2024-2026 were not found.
- The thread "What if PureScript emits smaller code than TypeScript?" (https://discourse.purescript.org/t/what-if-purescript-emits-smaller-code-than-typescript/3603) appeared in search results but was not read.
- The optimizer's latest release date and maintenance status in 2026 were not established.

## 4. Editor/IDE support, formatter, linter, REPL, source maps and debugging, test tooling

### Takeaway
The documented editor complaint is latency on large projects, not missing features: the language server is a wrapper around `purs ide`, which needs a successful build before it works and was slow enough at 100K+ LOC to need workarounds. This pass found almost no primary criticism of purs-tidy, linting, psci, source maps or test tooling, so those remain gaps rather than confirmed pain points.

### Cited Findings
- Language-server latency on a 320K LOC project in mid-2022: imports 15-20 s, type-hole suggestions 5-10 s, occasional loads up to a minute; partly mitigated by capping `purescript.autocompleteLimit` at 50. — [Discourse thread 3061](https://discourse.purescript.org/t/how-to-improve-ide-incremental-compilation-and-suggestion-times-in-a-large-project/3061)
- `purs ide` fast rebuilds compile only the edited module, so downstream modules can be stale and runtime errors can appear until a full build (maintainer natefaubion, March 2019). — [Discourse: Incremental builds are slow](https://discourse.purescript.org/t/incremental-builds-are-slow/685)
- Addressed in part: 0.13.8 binary externs (faster IDE load), 0.15.7 typecheck-only IDE rebuilds, 0.15.16 "Speed up IDE performance on large projects" (#4546). — [purescript/purescript CHANGELOG.md](https://raw.githubusercontent.com/purescript/purescript/master/CHANGELOG.md)
- **[snippet]** The language server starts its own `purs ide` server for the project directory, and IDE features do not work until the project has been built. — [purescript-language-server](https://github.com/natefaubion/purescript-language-server)
- **[snippet]** The VS Code extension warns that watching `.spago` and `output` can be slow and occasionally cause issues, and recommends excluding them via `files.watcherExclude`. — [vscode-ide-purescript](https://github.com/nwolverson/vscode-ide-purescript)
- **[snippet]** Source maps: an issue on `purs-loader` reported that source maps were only generated when not using `psc-ide` fast rebuilds; a comment there says the compiler gained source maps for IDE rebuilds in 0.12.1. Second-hand; not verified against the changelog. — [purs-loader issue mirror](https://lightrun.com/answers/ethul-purs-loader-source-maps-are-only-generated-when-not-using-psc-ide-fast-rebuilds)
- December 2021, Justin Woo on refactoring/migration tooling: "There is no provided tooling to automatically update libraries" and "there is no tooling to make AST changes easy." — [Justin Woo, "Problems with updating PureScript libraries" (2021-12-14)](https://github.com/justinwoo/my-blog-posts/blob/master/posts/2021-12-14-problems-with-updating-purescript-libraries.md)
- Counter-evidence: **[snippet]** a Haskell-vs-PureScript comparison discussed on the Haskell Discourse praised Spago and called the PureScript language server excellent and easy to install; the community also publishes an annual "Recommended Tooling" post. — [Haskell Discourse: "Haskell vs. PureScript"](https://discourse.haskell.org/t/haskell-vs-purescript-mmmm-just-bad-tech-journalism/7093); [Discourse: Recommended Tooling for PureScript in 2022](https://discourse.purescript.org/t/recommended-tooling-for-purescript-in-2022/3206)

### Inferences
- Editor support depends on a small number of individually maintained projects (the language server and VS Code extension are in personal GitHub accounts, natefaubion and nwolverson), which is a bus-factor concern even where the tools work well. This is inferred from repository ownership, not from a stated complaint.
- Since the IDE needs compiled output, editor experience inherits every compile-time problem in section 1.

### Gaps
- No sourced criticism found for: purs-tidy (formatter), absence of an official linter, psci/REPL limitations (for example browser or bundling support), or test tooling (spec, test-unit, `spago test`).
- No primary source on debugging compiled output (readability of generated JS, stepping through curried code, source-map quality in browsers).
- Vim/Emacs plugin state not researched.
- Nothing dated 2025-2026 on editor experience was found.

## 5. Breaking compiler releases, release cadence, and alternative backends

### Takeaway
The compiler has stayed on 0.15.x since the ESM release and has never reached 1.0; the 0.15 break (CommonJS to ESM, `purs bundle` removed) is the one most documented as disruptive, and earlier releases drew criticism that breaking changes offered users little in return. Alternative backends are numerous but uneven: the official list marks eleven as stale, and two of the six "actively maintained" ones are pinned to PureScript 0.14.x.

### Cited Findings

Breaking releases
- 0.13.0: parser rewrite with grammar breaks (for example `\` and `@` no longer valid operators). 0.14.0: `Coercible`-based `Newtype` (hand-written instances lose `wrap`/`unwrap` members) and removal of the separate `Kind` namespace in favour of `Type :: Type`. 0.15.0: FFI moved from CommonJS to ES modules, among other breaks. — [purescript/purescript CHANGELOG.md](https://raw.githubusercontent.com/purescript/purescript/master/CHANGELOG.md)
- **[snippet]** The 0.15.0 release notes say most code that compiles with 0.14 does not compile with 0.15. — [Discourse: PureScript v0.15.0 Released](https://discourse.purescript.org/t/purescript-v0-15-0-released/2989)
- December 2021, Justin Woo: he paused updating his libraries during 0.14.x; "Many compiler changes either cater to some crowd that want esoteric changes" (he cites polykinds) with "little being offered to users to update to newer versions of PureScript." He also says library authors "change libraries in backwards-incompatible ways for no useful reason", citing `fromLeft` changing signature and producing a hard-to-diagnose type error. He adds that his own decision to step back was "not because of the technical problems, but because of the social ones." — [Justin Woo, "Problems with updating PureScript libraries" (2021-12-14)](https://github.com/justinwoo/my-blog-posts/blob/master/posts/2021-12-14-problems-with-updating-purescript-libraries.md)
- June 2019, JordanMartinez: the community has been hurt by breaking changes before, so contributors are cautious about features that would need them. — [Discourse thread 802](https://discourse.purescript.org/t/why-is-the-currying-suffer-so-much-on-performance-rather-than-take-the-method-used-by-bucklescript/802)

Cadence
- The releases page shows v0.15.17 as "Latest" (13 Nov) and pre-releases v0.15.18-0 through v0.15.18-4 (13 Nov to 29 Dec); years are not displayed. v0.15.17 adds attached `derive` clauses and changes the behaviour of `Data.Int.Bits.zshr` ("Code relying on `zshr x 0` as an unsigned conversion will change behavior"), i.e. a behaviour change in a patch-level release. — [purescript/purescript releases](https://github.com/purescript/purescript/releases)
- The changelog's most recent dated entry is 0.13.8 (2020-05-23); 0.14.x and 0.15.x entries carry no dates. — [purescript/purescript CHANGELOG.md](https://raw.githubusercontent.com/purescript/purescript/master/CHANGELOG.md)

Alternative backends
- Official documentation, "Actively Maintained": purescript-native (C++11 or Go; PureScript 0.14.x), purescm (Chez Scheme; version not stated), purerl (Erlang; 0.15.14), purec (C; version not stated), purenix (Nix; 0.14.4), purescript-lua (Lua; 0.15.14, "Alpha usability"). — [purescript/documentation: Alternate backends](https://raw.githubusercontent.com/purescript/documentation/master/ecosystem/Alternate-backends.md)
- Same page, "Stale/Inactive": eleven projects, including Lua (three), Python (three), Truffle/Graal, Haskell, Clojure, Kotlin, Swift and Datalog targets, on compiler versions from 0.5.x to 0.13.x. — [purescript/documentation: Alternate backends](https://raw.githubusercontent.com/purescript/documentation/master/ecosystem/Alternate-backends.md)
- **[snippet]** Recent Discourse activity shows continued interest and new attempts: threads on the Chez Scheme backend's implications and benchmarks, a WebAssembly backend revival, and a PHP backend. — [ELI5: ramifications of the new Chez Scheme back-end](https://discourse.purescript.org/t/eli5-what-are-the-ramifications-of-the-new-chez-scheme-back-end/4689); [Chez Scheme backend](https://discourse.purescript.org/t/chez-scheme-backend/4968); [WebAssembly backend redux](https://discourse.purescript.org/t/webassembly-backend-redux/5068); [A PHP backend for PureScript](https://discourse.purescript.org/t/leveraging-70-of-the-web-a-php-backend-for-purescript/5340)

### Inferences
- The compiler has been on the 0.15 series for the whole period since the ESM release, so the old complaint about frequent breaking minors has given way to the opposite profile: slow, patch-level releases and still no 1.0. Given that 0.15.0 came out in 2022 (per the dated Discourse threads above) and 0.15.17 is the latest stable, that is roughly four years on one minor series.
- The "actively maintained" label in the official backend list is generous: purescript-native and purenix target 0.14.x, a series superseded in 2022. A reader choosing a non-JS backend effectively has purerl and purescm as current options.
- Backends work from CoreFn and each needs its own FFI implementations of core libraries, so library coverage per backend is a likely pain point; this is inferred, not sourced.

### Gaps
- Years of the 0.15.17 and 0.15.18-x releases were not established, so I cannot say whether 0.15.17 dates from 2025 or 2026.
- No sourced accounts of the 0.12 `Eff` to `Effect` migration; the second half of the changelog (0.12 and earlier) was not read.
- No direct user criticism calling backends "fragmented" was found; the staleness evidence is the official list itself.
- purerl production reports (for example id3as) and purescm maintenance status were not researched.
- No production postmortems (Lumi, Arista/Awake, CitizenNet, Restaumatic, Hasura, Juspay, IOHK/Plutus/Marlowe) were retrieved in this pass.

## 6. Perception versus Elm, TypeScript, ReScript and Gleam

### Takeaway
Comparative material found is thin and mostly informal: Elm is repeatedly cited as the benchmark for error messages and compile speed, ReScript's predecessor BuckleScript as the benchmark for generated-code quality, and opinions on PureScript tooling conflict. Nothing usable on Gleam was found.

### Cited Findings
- Generated code versus BuckleScript/ReScript (June 2019): a user contrasted PureScript's one-function-per-argument output with BuckleScript's uncurried calls; a community member replied that optimisation had not been a priority. — [Discourse thread 802](https://discourse.purescript.org/t/why-is-the-currying-suffer-so-much-on-performance-rather-than-take-the-method-used-by-bucklescript/802)
- **[snippet]** dev.to commenters describe Elm's compiler errors as better than PureScript's and Elm's compiler as fast; these are individual opinions, some several years old, and one commenter had not tried a large project. — [dev.to: "Haskell for the Front-End": Elm vs. PureScript](https://dev.to/awwsmm/haskell-for-the-front-end-elm-vs-purescript-2pkp)
- **[snippet]** Aggregator comparison pages disagree with each other, one listing a lack of good IDE/tooling support for PureScript and another crediting it with editor support and instant rebuilds. Low-quality sources. — [Slant: Elm vs PureScript](https://www.slant.co/versus/380/389/~elm_vs_purescript); [StackShare: Elm vs PureScript](https://stackshare.io/stackups/elm-vs-purescript)
- **[snippet]** A PureScript Discourse thread discussing a Haskeller's critique ranks PureScript low on mindshare among compile-to-JS languages, with TypeScript far ahead, while also asserting the tooling is good. — [Discourse: What are the community's thoughts on a Haskeller's critique of PureScript?](https://discourse.purescript.org/t/what-are-the-communitys-thoughts-on-a-haskellers-critique-of-purescript/1600)
- **[snippet]** A favourable outside view: a Haskell-vs-PureScript article says PureScript has far better tooling than Haskell. — [Haskell Discourse: "Haskell vs. PureScript"](https://discourse.haskell.org/t/haskell-vs-purescript-mmmm-just-bad-tech-journalism/7093)

### Inferences
- PureScript tooling is judged favourably against Haskell's and unfavourably against Elm's (single binary, fast compiler, friendly errors) and TypeScript's (editor latency). That framing fits the evidence but rests on few, informal sources.
- The structural contrast with Elm and Gleam is that those ship one tool covering build, package management and formatting, whereas PureScript splits these across `purs`, Spago, purs-tidy, the language server, an optimizer and a JS bundler. The split is evident from sections 2-4; the comparison to Elm/Gleam's single binary is general knowledge, not sourced here.

### Gaps
- No Hacker News, Lobsters or Reddit threads were retrieved; searches surfaced none with usable content, and those sites were not queried directly.
- Nothing found on Gleam versus PureScript tooling.
- No head-to-head compile-speed or bundle-size comparison with Elm, TypeScript or ReScript.
- A September 2026 article comparing Elm, PureScript and ReScript appeared in search results (https://www.pistack.xyz/posts/2026-09-12-elm-vs-purescript-vs-rescript-2026-comparison/) but was not read and its reliability is unknown.
