# Experiments run against the briefs

Run 2027-01-01 on macOS 27.2, arm64, Node 26.15.1, Bun 1.3.9, Deno 2.9.7, rustc 1.99.0, Docker 29.8.0. No Pynkie compiler exists, so every input is hand-written JavaScript or TypeScript standing in for its output. Each result holds for that input and those versions only. The first run left the briefs unchanged; the [second run](#second-run-salsa-wasm-typescript-71) updated them.

Scripts are in `/private/tmp/claude-501/pynkie-exp.vJFY9R` (`W` below), one folder per experiment. They load packages already installed in other projects on this machine. macOS may purge the folder.

**One unintended install.** Running `xcrun simctl list` with `DEVELOPER_DIR` set to Xcode started Xcode's first-launch install. It installed CoreSimulator, CoreDevice and related frameworks under `/Library/Developer` (`/var/log/install.log`, 10:24). No simulator runtime was present, so nothing else was done with it, and it was not undone.

## Findings that change a brief

| # | claim | command (in `W`) | result | what it changes |
|---|---|---|---|---|
| 1 | All-roots output tree-shakes well (bundlers 7.2, row 76) | `shake/run.mjs`: esbuild 0.28.2, Rollup 4.65.0, Rolldown 1.6.0, webpack 5.109.2 | Without annotations every bundler kept some unused top-level calls or `.map` results. With `/* @__PURE__ */` all four kept only the used export. Unused functions, literals and a class with a static field were dropped either way. | True only if the compiler emits pure annotations on every top-level call. |
| 2 | Pure annotations survive re-bundling and minification (bundlers 7.3) | `shake/re.mjs` | They survive esbuild, Rollup and Rolldown without minification. **esbuild `minify` and terser 5.51.2 remove `__PURE__` and `__NO_SIDE_EFFECTS__`**, and the next bundler then keeps unused code. | A published library must not be minified, or Pynkie must not rely on annotations after minifying. |
| 3 | Source-map scopes survive re-bundling (bundlers 7.3) | `shake/re.mjs`, a map with a placeholder `scopes` field | esbuild, Rollup, Rolldown and terser all dropped `scopes`. terser kept `ignoreList`; the other three outputs had none. | Debugging through a bundler cannot depend on scopes today. |
| 4 | Facade swap keeps held references working (bundlers 7.1) | `hmr/run.mjs`: Vite 8.3.4, plugin-react 6.0.1, headless Chromium | A function held by a running loop returned the new value with no reload. A value copied out at facade load stayed old. A React component did not re-render until its own file changed. | The facade needs live getters for values and an explicit refresh signal for React. |
| 5 | Fast Refresh on a widened `include` (row 77) | same | With `.pnk` in `include`, a component edit kept state (`n=2`). With the default `include`, state reset (`n=0`). | Settled for this setup. The plugin or docs must set `include`. |
| 6 | Loader output under Next (bundlers 7.5, row 68) | `next/dev.mjs`, `next build`: Next 16.2.2 | Turbopack with `as: '*.js'`: state kept, no reload, build passes, **when a `.js` file holds the `'use client'` boundary**. A server file importing a `'use client'` `.pnk` fails to resolve `./Counter.pnk.js`; without `as`, "Unknown module type". webpack with `[defaultLoaders.babel, loader]`: `useState` of null in dev and build; the same component as `.js` builds. Adding `.pnk` to 10 of Next's extension rules did not fix it. | Row 68 holds for Turbopack only, with a wrapper. The webpack path needs more design. |
| 7 | Linked runtime under Vite SSR (bundlers 7.6, row 73) | `ssr/run.mjs` | A linked package imported by the app and by an externalised dependency loaded **twice**. `ssr.noExternal` for both, or `ssr.external` for the runtime, gave one instance. Imports inside an externalised dependency never reached `resolveId`. | The D10 layout needs explicit SSR config. Row 73 is verified. Making the runtime `external` is the smaller fix. |
| 8 | TypeScript finds `X.d.pnk.ts` with no `X.pnk` file; `rootDirs` joins a generated folder (rows 74, 75) | `ts/`, `tsc -p .` with 5.9.3 and 7.0.2 | Both imports resolved and the declared types applied. | Both verified for relative imports. |
| 9 | Rename through a declaration map (editor row 164) | `ren/drive.mjs` (tsserver 5.9.3, 6.0.3), `ren/lsp.mjs` (`tsc --lsp`, 7.0.2) | 5.9.3 and 6.0.3: definition reaches `X.pnk`; rename edits `use.ts` and the generated `.d.pnk.ts`, never `X.pnk`. **7.0.2: references include `X.pnk`, rename edits only `use.ts`.** | The 7.0.2 half is wrong, see [28](#second-run-salsa-wasm-typescript-71): it was TypeScript's local alias. |
| 10 | A `blob:` worker runs in an opaque sandboxed frame (playground 7.1, row 224) | `pg/run.mjs`, `pg/c2.mjs`, `pg/wk.mjs` | **A module `blob:` worker fails in Chromium 156 and Chrome 159** in an opaque origin, and works in a normal origin. Classic `blob:` and `data:` module workers work: module cycle, import from a second server, crash trace with file and line, `terminate()` on a busy loop. An offscreen WKWebView (macOS 27.2) ran all three kinds. | Contradicted for the primary design. Use the classic `blob:` or `data:` fallback. |
| 11 | Blob URLs cannot express module cycles (row 225) | same | A `blob:` or `data:` worker imported a two-module cycle from HTTP URLs. Cycles between blob modules themselves were not tried. | Serving modules by URL avoids the question. |
| 12 | A busy DOM loop freezes the editor (playground 7.2, row 226) | same, 1 s window, 50 ms timer | Same-origin frame: host froze (3 ticks). With site isolation (`--site-per-process`, installed Chrome), a sandboxed frame did not (20 ticks), **same-site too**. The default headless shell froze for all three. Not measured in WebKit. | In desktop Chrome the `sandbox` attribute is enough; a second site is not needed for this. Mobile and Safari are open. |
| 13 | A sandboxed script can leak by navigating its frame (row 227) | same, `/leak` | Under `sandbox allow-scripts; default-src 'none'` the frame navigated and the query string reached the server (Chromium, Chrome). | Verified. CSP does not close this. |
| 14 | A page CSP blocks script entries (repl 7.3) | same, `/csp` | `script-src 'nonce-a'` blocked an un-nonced injected script and `eval`, and ran a nonced one (Chromium, WebKit). | The REPL needs a nonce option or a stated CSP requirement. |
| 15 | Stopping runaway code (repl 7.1, rows 259, 260) | `term/w.mjs`, `term/drive.mjs`, `term/insp.mjs` | `worker.terminate()`: Node and Deno stopped sync, microtask, timer and `Atomics.wait`; **Bun stopped only the timer case**. `vm` `breakOnSigint` with an external SIGINT: Node stops sync, and microtask only with `afterEvaluate`; Bun stops sync only; Deno exits the process. Inspector `terminateExecution` inside a timer callback crashed Node. | Use a worker on Node and Deno, a child process on Bun. Row 260 differs: Deno exited rather than hung. |
| 16 | Socket hand-off to a child (watch 7) | `daemon/srv.mjs` | Node parent passing an accepted socket: Node and Deno children served it; **Bun threw `TODO case net.Socket`**. | Hand-off cannot be the only path on Bun. |
| 17 | Node IPC works from a Rust parent (row 306) | `daemon/ipc.rs` | A `socketpair` on fd 3 plus `NODE_CHANNEL_FD` round-tripped JSON with Node, Bun and Deno. | Verified on macOS. |
| 18 | Daemon file watching in Docker (watch 7) | `ino/w.rs`, raw inotify over a bind mount, Docker Desktop | Host create and modify arrived. **Host rename arrived as a create, delete did not arrive, and no close-write arrived.** The same steps on the container's own disk reported all of them. | A watcher on a bind mount must rescan or poll; events alone miss deletions. |

## Measurements

| claim | command | result | what it changes |
|---|---|---|---|
| Fuel check cost (repl 7.2, playground 7.6) | `mem/call.mjs`, Node, median of 5, 3e8 calls | Bare call 0.33 ns; fuel in a local or object field 0.57 ns; **module-level `let` 4.0 ns** (5.5 under Bun and Deno); `Atomics.load` 6.6 ns. | Keep fuel in a local or an object field. |
| Cost of cells and facades (watch 7, bundlers 7.1) | same | 0.33 ns, no measurable difference from a bare call in a monomorphic loop. | Indirection cost is not a reason against cells. Polymorphic call sites were not tried. |
| Re-imported modules are never freed (row 319); scripts retain less (row 258) | `node --expose-gc mem/leak.mjs query\|data\|script`, 2,000 reloads | 7.9 KB per reload by query string, 8.2 by `data:` URL, 2.2 by `vm.Script`. | Direction verified. |
| 10,000 files: stat and hash (row 314) | `mem/fs.mjs`, 3.5 KB files, warm cache | stat 15 ms; read and SHA-256 173 ms. | Verified, warm only. Cold, CI and network disks are open. |
| `node -e 0` time (row 313) | `time -p`, 3 runs | 0.02 s. | Consistent with 27 ms. |

## Smaller checks

| claim | command | result |
|---|---|---|
| A daemon's Unix socket fails under a network-denying sandbox (row 308) | `sandbox-exec -f deny.sb node daemon/sb.mjs` | Unix and loopback TCP listen gave `EPERM`; `fs.watch` worked. This is our own Seatbelt profile, not Claude Code's sandbox. |
| macOS can confine an evaluator (repl 7.7) | `sandbox-exec -f sbx/p.sb node sbx/t.mjs`; `deno run sbx/t.mjs` | Secret read, outside write, spawn and connect were all refused by both. `sandbox-exec` is marked deprecated in its man page. |
| js-debug does not step by scopes (row 170) | `grep -rl originalScopes` in VS Code's js-debug 1.151.0 | No match. Absence only. |
| Closure output needs four step presses (row 167) | `step/drive.mjs` over CDP | **Not reproduced**: one step-over reached the next line on our guessed shape. The original script is not in the repo. `console.createTask` changed the async frame label. |
| A custom merge driver can merge in view form (editor 7.6) | `git/drv.sh` with a toy view | Two edits on one stored line merged cleanly (no control run without the driver). Editor gutter and merge editor not tried. |
| Shiki's Twoslash accepts a Pynkie `twoslasher` (docs 7.5, row 132) | `tw/t.mjs` with the installed `@shikijs/twoslash` | A synchronous stand-in's hover rendered on a `haskell` block. A Pynkie grammar was not written. |
| Hover on a hand-written `.d.ts` (docs 7.4, editor half) | `ren/drive.mjs`, TS 5.9.3 | The signature shows failure and service types as written. Doc text, instances and TypeDoc were not checked. |

## Not run

### Needs downloads

Versions are the latest reported by `npm view`, `cargo search` or the GitHub API on 2027-01-01.

| for | download | source |
|---|---|---|
| `typescript/wasm` in a browser (playground 7.5); `typescript@7.1.2` itself is downloaded and used in [25 to 29](#second-run-salsa-wasm-typescript-71) | a browser run, not attempted | |
| Salsa persistence (watch 7). The rest ran in [19 to 22](#second-run-salsa-wasm-typescript-71) | `serde_json` or another serde format crate, plus the `serde` and `erased-serde` that the `persistence` feature adds | crates.io |
| A `wasm32-wasip1` build. `wasm32-unknown-unknown` ran in [23 and 24](#second-run-salsa-wasm-typescript-71) | `rust-std` for `wasip1`; with the Homebrew `rustc`, `-Zbuild-std` works instead | none or static.rust-lang.org |
| TypeDoc on a hand-written `.d.ts` (docs 7.4, row 133) | `typedoc@0.28.20`; the brief says this needs the maintainer's permission | registry.npmjs.org |
| Source maps through Metro (bundlers 7.8) | `metro@0.88.2` and dependencies | registry.npmjs.org |
| Sandboxed frame in Firefox (playground 7.1) | A current Firefox; the installed one is 79.0 and does not start on this macOS | mozilla.org |
| iOS Safari (playground 7.1) | An iOS simulator runtime, current version not looked up | Xcode, Apple |
| Android Chrome (playground 7.1) | Android SDK emulator and a system image, versions not looked up | developer.android.com |
| File endings and grammars outside VS Code (editor 7.5) | Neovim v0.13.0, Helix 25.07.1, Zed v1.33.0, WebStorm (version not looked up) | GitHub releases, jetbrains.com |
| Linux evaluator confinement (repl 7.7) | `@anthropic-ai/sandbox-runtime@0.0.84` or Debian `bubblewrap`, and a `node:26` image | npm, Debian, Docker Hub |
| Parallel `elm make` cache corruption (bundlers row 62) | `elm@0.19.3-0` (installed: 0.17.1) | registry.npmjs.org |

Windows and WSL2 need a Windows machine.

### Needs no download, not run

| item | why |
|---|---|
| VS Code with a `.p.pnk` ending, and an F10 keybinding's precedence (editor 7.5, rows 173, 185) | Needs a VS Code window, which takes focus. |
| Parser recovery (editor 7.1, gating) | Needs a parser prototype first. |
| Evaluate a Pynkie expression in frame scope through a debug proxy (editor 7.7) | Needs a proxy prototype. |
| Vite bundled dev (bundlers 7.6) | Not attempted. |
| Turbopack invalidation of whole-program slices (bundlers 7.5) | Needs a model of the slices. |
| Memory under many entries with real Vite HMR in a browser (repl 7.3) | Not attempted; measured in Node only. |

### Needs the compiler or a maintainer

Bundlers 7.7; docs 7.1 to 7.3 and 7.6 to 7.8; editor 7.2 (full matrix), 7.3; playground 7.3; repl 7.4 to 7.6, 7.8, 7.9; watch: memory and cache size at 500 modules, restart time of a real app, stable call-site identity.

## Second run: Salsa, Wasm, TypeScript 7.1

Run 2027-01-01 on an Apple M3 Pro. Downloads: `typescript@7.1.2` with its darwin-arm64 package (`npm install --ignore-scripts`), `salsa` 0.29.0 with default features and its dependencies, and the `rust-std` 1.99.0 `wasm32-unknown-unknown` archive (SHA-256 matched). Scripts are in `/private/tmp/claude-501/pynkie-exp2.8TFfCw` (`V` below).

**The model says nothing about real type-checking cost.** `V/salsa/src/lib.rs` is 500 modules of 10 definitions (170 KB), each module importing up to 3 earlier ones, with no recursion. A "failure set" is a union over callees. Queries: parse, definition, definition hash, failures, module check, whole check.

**Build notes.** Native `rustc` is the Homebrew x86_64 build, so native times are under Rosetta; the Wasm times are arm64 Node 26.15.1. Homebrew's `rustc` refuses the official `rust-std` (its version string ends in `(Homebrew)`), so that archive went unused. Both Wasm builds used `RUSTC_BOOTSTRAP=1 cargo build -Zbuild-std` over the standard library source Homebrew ships, with vendored crates and `wasm-ld` 23.1.3. Homebrew was not changed.

| # | claim | command (in `V`) | result | what it changes |
|---|---|---|---|---|
| 19 | Salsa stops early and recomputes little (watch 7) | `salsa/target/release/native`, times are one run unless a median is given | Cold 14.9 ms, 4.2 MB live heap; no change 0 ms, nothing runs. A literal edit: 2.4 ms median of 21, reruns 1 parse, 10 definition reads, 1 hash, 1 failure set, 1 module. A comment edit reruns only the parse. A new failure in a widely imported module: 8.8 ms median, 5,000 failure sets and 500 modules. 2,000 further edits did not grow the heap. | Per-definition cutoff works. The 2.4 ms for 13 reruns is mostly checking what is still valid (inference). |
| 20 | Revert restores results cheaply | same | **Revert reruns exactly what the edit did** (2.3 ms, and 8.8 ms for the failure case). There is no history. | "Apply, query, revert" costs two edits. |
| 21 | Salsa cancels a running check (watch 7) | same, 21 runs each, cancel 8 ms into a cold check | A write from the owner and `cancellation_token().cancel()` both cancelled 21 of 21; median 0.2 ms, maximum 1.2 ms; the next result equalled a fresh database every time. | Holds natively. |
| 22 | A database can be forked per candidate | same; `storage.rs` read | A clone costs 24 bytes but shares inputs: a write waited 205 ms for a clone held 200 ms. A second database: 15.1 ms and 4.2 MB, the cold cost again. Persistence is behind a feature and **was not run**: saving needs a serializer crate. | No fork. A database per candidate pays a cold check each, unless a persisted cache helps. |
| 23 | The model builds and runs on `wasm32` (playground 7.4) | `node run-wasm.mjs salsa/target-abort/wasm32-unknown-unknown/release/toy.wasm` | Default features, no imports. 506 KB, 132 KB gzipped. Cold 14.9 ms, literal edit 2.8 ms, new failure 5.9 ms (medians), memory 4.9 MB rising to 6.2 MB. | Salsa is usable in a browser build, on this evidence in Node only. |
| 24 | Cancellation on `wasm32` (playground section 5) | same; `d.mjs`; `target-unwind/` built with `-Cpanic=unwind -Zbuild-std=std,panic_unwind` | `panic=abort`: a cancelled query traps (`unreachable`) and that instance stayed unusable in this harness; a new instance worked. **With unwinding (nightly-only features): cancel was caught, the same instance then matched a fresh result.** 593 KB, 150 KB gzipped. | Stable builds cannot cancel. Unwinding works in Node 26.15.1 at about 18 KB more gzipped. |
| 25 | Content mapper against a generated `.d.pnk.ts` (bundlers 7.4) | `ts/all.mjs`, `tsc` 7.1.2, hand-written mapper, distinct types to show which won | **The mapper wins** whenever `X.pnk` exists, beside the declaration or through `rootDirs`. Without `--runExternalCode`: error TS18068. Without `X.pnk`, the declaration is used. The mapper docs state no precedence. | The two cannot disagree silently only if one emitter writes both. |
| 26 | A syntax-free `./X.pnk` resolves (bundlers 7.4) | same | With `X.p.pnk` on disk and no declaration, **`./X.pnk` fails even with the mapper** (TS2307); `./X.p.pnk` works. With `X.d.pnk.ts` it resolves and the mapper never runs. Package specifiers `pkg/x.pnk` resolved to a declaration with no `exports`, with `"./*"`, and with a `types` condition. | The mapper cannot serve the `./X.pnk` spelling. |
| 27 | Rename and references through a mapper (editor 7.4) | `ts/lsp.mjs`, `ts/lsp2.mjs`, `tsc --lsp`, `initializationOptions.runExternalCode` | With verbatim name spans, definition, references and rename reach `X.pnk` from both sides; an unsaved change in `X.pnk` updates `use.ts` diagnostics. From `use.ts`, rename reaches `X.pnk` only with the `useAliasesForRename` preference off, as for a `.ts` file. **With atom or alias spans, rename from `use.ts` edits only `use.ts`, which breaks the program**, and rename from `X.pnk` returns nothing. VS Code was not run. | The mapper carries rename if every exported name is a verbatim span. |
| 28 | Correction to 9: TypeScript 7 never renames into `X.pnk` | `ts/ren/lsp2.mjs` on the experiment 9 fixture, 7.0.2 and 7.1.2 | **Wrong.** With `useAliasesForRename` off, rename edited `X.pnk` and `use.ts` through the declaration map on both. With the default, it makes a local alias, which a plain `.ts` control does too. 5.9.3 and 6.0.3 were not rerun. | Declaration maps carry rename on 7.0.2 and 7.1.2 when the rename is not an alias. |
| 29 | TypeScript 7.1 runs language service plugins | `ts/plug`, a plugin that writes a file when loaded, under `tsc --lsp` | The file was not written. Marker only, no TypeScript 6 control. | Plan no plugin for 7.x. |
