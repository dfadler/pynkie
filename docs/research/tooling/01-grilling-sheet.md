# Grilling sheet: tooling

Bold recommendations are proposals. Links: B [bundlers](bundlers.md), W [watch](watch.md), E [editor](editor.md), R [REPL](repl.md), P [playground](playground.md), D [docs](docs.md), X [shared](00-shared.md).

Evidence per recommendation: **(R)** shaped by a run on one Mac with stand-in code; **(S)** sourced facts, argued choice; **(A)** argument only. "Changed": a run altered the brief.

## 1. Compiler as a library, and the query engine

- [X3](00-shared.md#3-needs-that-conflict) Can the query engine undo a trial edit, cancel, persist, and run in browsers? Salsa; a database per candidate; another engine. **Spike before query code; no cancel in the browser.** Changed: toy Salsa reruns on revert, cannot fork; `wasm32` cancel needs nightly. (R)
- [P1](playground.md#d1-is-there-a-playground-and-when) Playground, and when? First slice; after the compiler; later with no rules. **Rules now (library builds for `wasm32`, no IO), site later.** (S)
- [P2](playground.md#d2-where-does-compilation-run) Compile where? Browser; server; browser plus agent endpoint. **Browser.** (S)

## 2. What a change invalidates

- [E2](editor.md#d2-is-incrementality-designed-and-benchmarked-first) Benchmark incrementality first, and per what? Module; group of definitions with a fingerprint per export. **Per group, benchmark first.** (S)
- [W9](watch.md#d9-what-invalidates-a-dependent) What makes a dependent recheck? File imports; interface hash; each fact read. **Each fact read.** (S)
- [X3](00-shared.md#3-needs-that-conflict) Does an exported annotation cap the failures and services a function may add? Today annotations are open (ADR 0006). Keep open; annotation bounds. **Fingerprint inferred sets; bounding is yours to decide.** (A)

## 3. Who holds compiler state

W2 and E1 disagree.

- [B2](bundlers.md#d2-how-an-adapter-calls-the-compiler) How does a bundler call the compiler? Spawn per file; server only; in-process library, daemon optional. **Library.** (S)
- [W2](watch.md#d2-engine-and-daemon) Daemon? None; started by `--watch`, editor and MCP; autostarted by any command. **Middle, per project.** (S)
- [E1](editor.md#d1-which-process-owns-the-compiler-state) Shared how widely? Per client; per project; per user and compiler build. **Per user.** Compatible: state keyed by project, shared cache, in-process fallback. Claude Code's sandbox blocks Unix sockets. (S)

## 4. Revisions, IDs, answers, cache

- [X3](00-shared.md#3-needs-that-conflict) One ID or three? **Three: symbol name, content hash, call site.** (A)
- [W3](watch.md#d3-freshness-contract) How is "never stale" guaranteed? Trust file events; events plus stat; hash everything. **Events plus stat; hash for CI.** 10,000 warm files: 15 ms stat, 173 ms hash. (R)
- [W4](watch.md#d4-what-is-watched) Watch what? A glob; exactly what compiler and runner read. **Exactly what is read.** Changed: Docker mounts miss deletes; rescan. (R)
- [W5](watch.md#d5-build---watch-and-dist) When does watch write `dist/`? Per module; whole error-free revision, manifest last. **Whole revision.** (S)
- [W8](watch.md#d8-output-under---formatjson) JSON output? Diagnostic stream; whole runs with revision. **Whole runs.** (S)
- [E11](editor.md#d11-test-events-over-the-editor) Editor test events? CLI schema; separate protocol. **CLI schema.** (A)
- [R8](repl.md#d8-the-protocol) REPL protocol? Own; nREPL; Jupyter. **Own, shaped on nREPL.** (S)
- [D12](docs.md#612-do-diagnostics-guide-and-api-share-one-document-model) Diagnostics, guide and API docs: one model? **One.** (A)

## 5. Running code: stop, count, load, swap

- [X3](00-shared.md#3-needs-that-conflict) How is runaway code stopped? **Counted checks, then V8 terminate, then kill.** Changed: kill a worker (heap lost) on Node and Deno, a child process on Bun; keep the counter local (0.57 ns, module variable 4 ns). Resume user code from a microtask. ADR 0006 wording needs "unless killed". (R)
- [W6](watch.md#d6-run---watch-restart-or-swap) `run --watch`: restart or hot swap? **Restart by default, `--hot` later**; keep the old program on errors (your call). (S)
- [W7](watch.md#d7-how-the-old-program-stops-and-who-owns-the-port) Stop the old program and hold the port how? Kill; signal; control channel then kill the process tree. **Control channel.** Bun rejects a passed socket, so proxy there. Node's IPC channel did work from a Rust parent, undocumented. (R)
- [R5](repl.md#d5-where-state-lives) Session state? Live process; replayed log; heap only. **Live process, log for recovery.** (A)
- [R6](repl.md#d6-what-reload-does) Reload? Drop bindings; late binding; recompile dependents, mark stale; rerun all. **Recompile and mark.** (A)
- [R7](repl.md#d7-one-reload-owner-with-a-dev-server) Who loads modules beside a dev server? Session; dev server. **Dev server**; its page CSP needs a nonce for entries. (R)
- [B7](bundlers.md#d7-hot-module-replacement) Hot replacement? Full reload; facade; rerun importers; registry. **Reload first, then facade.** Changed: copied values go stale, React skips re-rendering; add live getters and refresh signal. (R)
- [P5](playground.md#d5-how-do-multi-module-programs-load) Load multi-module programs in the page? Compiler-linked script; release build; page linker; service worker. **Compiler-linked script**, shared with the REPL. (A)

## 6. Effects: secrets, permissions, unasked runs

- [X3](00-shared.md#3-needs-that-conflict) What may run unasked (examples, live values, replay)? Anything typed pure; only code reaching no foreign code. **No foreign code.** (A)
- [R3](repl.md#d3-does-a-bare-effect-run) Does a bare `Effect` at the prompt run? Yes under policy; need `<-`. **Yes.** (S)
- [R4](repl.md#d4-default-permissions-and-what-they-claim) Default permissions? All real; agents faked or denied; plus OS sandbox. **Plus sandbox for agents, and report what enforces it.** The macOS (deprecated tool) and Deno sandboxes both held in a test. (R)
- [R11](repl.md#d11-logs-secrets-and-version-control) REPL logs and secrets? Memory; uncommitted log, secrets by reference; committed. **Uncommitted.** (A)
- [P6](playground.md#d6-who-takes-the-abuse-hit-and-what-runs-unprompted) Playground abuse? **Three domains, click to run URL code, tight sandbox.** Scripts still leaked by navigating their frame; the fix is untested. (R)
- [E10](editor.md#d10-which-binary-runs-under-what-trust) Which binary does the editor run? **Workspace binary only when trusted.** (S)
- Secrets in recordings are open (ADR 0038).

## 7. Browser platform and server service

Ticket both; neither exists.

- Server service: must Pynkie declare one so watch can hand over its socket? **Yes, design it.** (A)
- [P3](playground.md#d3-do-we-decide-the-browser-platform-before-the-preview) Browser platform before the preview? Command-line on fakes first; decide now; playground-only entry. **Fakes first, ticket now.** (A)
- [B6](bundlers.md#d6-exports-that-need-services-called-from-typescript) TypeScript calling an export that needs services? Refuse; distinct type with `.provide`; runtime failure. **Distinct type.** (A)
- [B8](bundlers.md#d8-react-components-and-fast-refresh) React? Foreign declarations only; a `component` form with hooks. **Component form**, a language decision. Changed: Fast Refresh needs `.pnk` in `include`; Next worked under Turbopack with a `.js` `'use client'` wrapper, failed under webpack. (R)

## 8. Per tool

### Watch

- [W1](watch.md#d1-which-commands-take---watch) Which commands watch? `test`; build, check, run, test; a `watch` verb. **All four, opt-in.** (A)
- [W10](watch.md#d10-latency-budget) Latency budget? None; one number; per phase in CI. **Per phase, numbers from the prototype.** (A)
- [W11](watch.md#d11-first-slice) First slice? Nothing; foundations then `check --watch`; all. **Foundations.** (A)

### Editor

- [E3](editor.md#d3-which-editors) Editors? VS Code only; plus LSP setups then JetBrains; all at once. **Middle.** (S)
- [E4](editor.md#d4-which-grammars-generated-how) Grammars? Hand-written; generated; server only. **Generated, TextMate first.** (S)
- [E5](editor.md#d5-how-are-user-defined-views-highlighted) User-defined views? **Server highlighting, grammars later.** (S)
- [E6](editor.md#d6-do-ppnk-and-cpnk-register-as-two-languages) `.p.pnk` and `.c.pnk`: two languages? **Two**, not yet run in any editor. (S)
- [E7](editor.md#d7-how-do-view-checkouts-look-in-diffs) Diffs in a view? Git `textconv`; extension; nothing. **`textconv`**; a toy merge driver also worked. (R)
- [E8](editor.md#d8-what-is-the-typescript-boundary) TypeScript boundary? Maps only; maps plus rename help. **Plus help:** TS 6 plugin; 7.1 mapper. Changed: mapper and 7.x declaration maps carry rename. (R)
- [E9](editor.md#d9-undeclared-npm-packages) npm packages with no binding? Manual `ts bind`; generate on completion. **Generate.** (A)
- [E12](editor.md#d12-how-does-debugging-step) Debugger stepping? Keybinding; proxy; own adapter; output that steps unaided. **Prototype first.** Changed: four presses per line did not reproduce on guessed output. (R)
- [E13](editor.md#d13-inlay-hints-and-placeholder-reporting) Inlay hints? All; quiet by kind; off. **Quiet by kind.** (A)
- [E14](editor.md#d14-what-is-in-the-first-slice) First slice? **Server, VS Code extension, test events, MCP.** (A)
- [E15](editor.md#d15-also-open) Also: CI latency budget, IO-free core (hot reload is B7)? **Yes.** (A)

### Bundlers

- [B1](bundlers.md#d1-what-ships-and-for-which-bundlers) Which? Document `build`; Vite only; one protocol, many adapters. **Many, Vite first.** (S)
- [B3](bundlers.md#d3-release-builds-inside-a-host-bundler) Release inside a bundler? Scan TypeScript; all exports as roots; prebuild. **All roots.** Changed: needs pure marks on every top-level call, and libraries left unminified. (R)
- [B4](bundlers.md#d4-where-typescript-gets-types) TypeScript types? `any`; generated `.d.pnk.ts`; 7.1 mapper; own plugin. **Generated, mapper opt-in.** Changed: mapper beats the file; cannot serve B5's spelling. (R)
- [B5](bundlers.md#d5-what-the-import-specifier-is) Import spelling? Real file name; `./X.pnk`; none. **`./X.pnk`**, giving up the mapper; else real names. (R)
- [B9](bundlers.md#d9-es2025-floor-against-older-targets) Older browsers than ES2025? Raise target; other calls; fallbacks. **Fallbacks.** (S)
- [B10](bundlers.md#d10-one-copy-of-the-runtime-and-of-each-dependency) One runtime copy? Config; config plus guard. **Both.** Changed: Vite server rendering loaded it twice until the runtime was external. (R)
- [B11](bundlers.md#d11-pynkie-importing-the-apps-javascript) Pynkie importing app JavaScript? Virtual ids; real paths. **Real paths.** (S)
- [B12](bundlers.md#d12-is-any-of-this-in-the-first-slice) First slice? **No adapter; fix protocol, cache key, IDs now.** (A)

### Docs

- [D1](docs.md#61-is-there-a-generator-and-what-is-its-command) Generator command? **`pynkie doc`.** (S)
- [D2](docs.md#62-what-is-the-product-and-does-the-package-carry-it) Product? HTML; model derived from source; model in the tarball. **Derived model.** (A)
- [D3](docs.md#63-own-the-whole-site-or-supply-others) Own the site? **Own static HTML, and Markdown for others.** (S)
- [D4](docs.md#64-when-is-the-central-site-and-what-must-be-fixed-now) Central site? **Later; fix formats now.** (A)
- [D5](docs.md#65-how-are-signatures-shown-across-syntaxes) Signatures across syntaxes? **Store trees, render on demand.** (A)
- [D6](docs.md#66-what-do-typescript-callers-see) What do TypeScript callers see? **Compiler-written `.d.ts` comments, JavaScript examples tested at publish.** (S)
- [D7](docs.md#67-what-markup-is-a-documentation-comment) Comment markup? TSDoc; with HTML; closed grammar. **Closed grammar.** (S)
- [D8](docs.md#68-a-public-signature-mentions-an-unexported-type) Unexported type in a public signature? **Document and lint.** (A)
- [D9](docs.md#69-how-do-warnings-and-deprecation-behave) Warnings? **Rules for all: deny flag, hidden in dependencies, allow with reason.** (S)
- [D10](docs.md#610-committed-api-report-and-history) API report? None; committed file; site only. **Committed.** (S)
- [D11](docs.md#611-is-type-search-in-the-first-design) Type search? **One index: names and habits, then types.** (S)
- [D13](docs.md#613-merged-compilation-of-examples) Examples compiled separately or merged? **Merged, reporting fallbacks.** (S)

### REPL

- [R1](repl.md#d1-is-there-a-repl-at-all) REPL at all? None; one-off `eval`; sessions too. **Sessions plus `eval`.** (S)
- [R2](repl.md#d2-what-is-primary-prompt-or-editor) Main surface? Terminal; editor; scratch files. **Editor, prompt second.** (A)
- [R9](repl.md#d9-language-rules-at-the-prompt) Prompt rules? Same as a module; relaxed. **Same.** (A)
- [R10](repl.md#d10-syntax-of-a-prompt-with-no-project) Default syntax without a project? **Paren.** (A)
- [R12](repl.md#d12-first-slice) First slice? **No session; fix runtime rules and one-off `eval`.** (A)

### Playground

- [P4](playground.md#d4-how-is-user-code-isolated) Isolate user code? Sandboxed frame; service-worker origin; same origin. **Sandboxed frame.** Changed: module `blob:` workers fail in Chromium; use classic `blob:` or `data:` module workers. (R)
- [P7](playground.md#d7-how-are-shares-stored) Shares? **Link fragment, short links later.** (S)
- [P8](playground.md#d8-which-compiler-does-an-old-link-run) Old links run which compiler? **Recorded before 1.0, latest after.** (A)
- [P9](playground.md#d9-which-packages-can-a-program-import) Packages? Curated; any; none. **Any, compiled in page.** (S)
- [P10](playground.md#d10-bindings-in-the-browser) Bindings? **Precomputed list plus TypeScript Wasm on demand.** (S)
- [P11](playground.md#d11-which-editor) Editor? **CodeMirror with the real server.** (S)
- [P12](playground.md#d12-one-tier-or-two) Second tier? **StackBlitz, if the licence fits.** (S)
- [P13](playground.md#d13-hosting) Hosting? **Static files plus object storage**; who pays is yours. (S)

### Across tools

- [X5](00-shared.md#5-ideas-that-only-appear-when-topics-are-combined) Which combined ideas get tickets? Previews and effect gates exist elsewhere. **Change report first**, before capability fence, shared bundle, stale-fact query. (A)
- Run agent experiments now, with stand-ins? **Yes: diagnostic content, latency, effect signatures** ([designs](agent-evidence.md)). (S)
- Batch the ADR amendments in [X3](00-shared.md#3-needs-that-conflict).

No brief: issue 129 (browser engine).

## Still open, and what settles it

**Downloads (your yes):**
- TypeScript 7.1 Wasm in a browser (not run).
- Salsa persistence: a serde format crate.
- TypeDoc on a hand-written `.d.ts`.
- Firefox, iOS and Android runtimes: sandboxed worker, frozen editor, frame leak.
- Metro source maps; Linux sandbox; Elm cache corruption.
- Neovim, Helix, Zed, WebStorm: file endings, grammars (also tree-sitter CLI), JetBrains LSP under the free licence.
- webpack 5.112 and VS Code: stepping by scopes.
- VS Code, tsgo, Dune, Bazel: watch timing comparison.

**A prototype, no download:**
- Parser recovery (gates the editor); expression evaluation in a stack frame.
- Real Vite HMR in a browser: REPL memory and identity.
- Line-preserving output under Bun; package-name type resolution.
- Rust parent handing a listening socket to Node.
- Wrapper-page `frame-src`; a page stopping its own busy loop; `prepublishOnly` under other package managers.
- Next webpack failure; Turbopack invalidation and virtual modules; Vite bundled dev.
- Cold, CI and network-disk stat and hash; Windows and WSL2 (needs a machine).
- Approval typed through tmux; Git clean filter in VS Code's merge view.
- VS Code endings and F10 (needs you to open a window).

**The compiler:**
- 500-module cold and warm timings, memory, cache size, daemon test.
- Call-site identity across edits; restart time of a real app.
- Tail loops escaping the step budget; REPL latency targets; termination under real runtime shapes.
- Wasm size and phone latency; type-search speed; share of examples with a JavaScript form; four-press stepping on real output.

**An API key:** agent experiments (stand-ins need no compiler).

**Reading:** bundler complaints and prior art; JetBrains and Unison users; playground isolation; why Elm dropped replay; verify search summaries and agent-evidence numbers before quoting.

**Your decision:** keep old program on errors; are foreign `.js` files copied to `dist/`; do `build` runs check examples; how service-needing exports look from JavaScript; ship agent sessions with guard only; human-reviewer study; playground budget.
