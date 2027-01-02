# Grilling brief: editor support, VS Code at a minimum (issue 124)

Issue: https://github.com/dfadler/pynkie/issues/124. Written 2027-01-01 against origin/main `e31be45`. No Pynkie compiler exists and no extension or grammar was built. Experiments run afterwards (2027-01-01, one Mac: macOS 27.2, arm64; hand-written stand-in code, no compiler) are in [experiments.md](experiments.md). This brief includes their results; each holds for that input and those versions only.

Status words: "(memory, unverified)" is recall; "(summary only)" was seen through a search summary; "(read, not run)" means source was read; "proposal" is a design idea, not a tool fact. Web facts were first read through a summarizing fetch tool; a third pass on 2027-01-01 re-read most of them as raw text (section 9). Check wording before quoting.

Warning: https://github.com/microsoft/pylance-release/issues/8383 carries a comment from a non-member that matches PowerShell or base64-decoding patterns, posted five minutes after the issue (checked by pattern match; the text was not printed or run). Do not copy commands from it, and do not count those comments as complaints.

## 1. Short answer

1. A VS Code extension (Microsoft Marketplace and Open VSX) over `pynkie lsp`, with documented setups for Neovim, Helix, Zed and a thin JetBrains plugin.
2. Grammars generated from the view definitions, TextMate first and tree-sitter second; user views highlighted by semantic tokens from the real parser.
3. One compiler state per machine and compiler build, shared by editor, CLI, MCP and watch, with each client's unsaved buffers kept apart.
4. The same queries and test events everywhere, plus the parts no TypeScript tool gets free: effect and service views, type-directed completion, live values.
5. Debugging on js-debug, with stepping gated on a prototype: plain source maps alone will not step `<-` code line by line.

## 2. What exists

| Tool | Shape | Worth copying | Limit | Source |
|---|---|---|---|---|
| rust-analyzer | query-based server | only the outer layer knows LSP; body edits do not invalidate global facts | user reports of 5.6 to 10 GB | https://rust-analyzer.github.io/book/contributing/architecture.html, https://github.com/rust-lang/rust-analyzer/issues/21302 |
| gopls | per-package checking, disk cache, optional daemon | summaries on disk shared by clients | earlier all-in-memory design did not scale | https://go.dev/blog/gopls-scalability, https://raw.githubusercontent.com/golang/tools/master/gopls/doc/daemon.md |
| TypeScript 7 | native LSP server, 7.1 content mappers | mappers let another language join a TS project | 7.0 shipped no API | https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/, https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/ |
| Pyright, Pylance | lazy on-demand checker, open files first | priority to open files; persisted auto-import index | Pylance is closed; forum users say newer versions are blocked on VS Code forks | https://raw.githubusercontent.com/microsoft/pyright/main/docs/internals.md, https://github.com/microsoft/pylance-release/blob/main/docs/settings/python_analysis_persistAllIndices.md, https://forum.cursor.com/t/python-pyright-extension-loading-problem/100607 |
| Lean 4 | watchdog plus a worker per file | info panel with goals, expected type, library widgets | widgets are code | https://raw.githubusercontent.com/leanprover/lean4/master/src/Lean/Server/README.md, https://raw.githubusercontent.com/leanprover/vscode-lean4/master/vscode-lean4/manual/manual.md |
| Gleam | server on an IO-free compiler core | one binary; core with no IO | source maps came late (1.16, opt-in) | https://raw.githubusercontent.com/gleam-lang/gleam/main/docs/compiler/README.md, https://gleam.run/news/javascript-source-maps/ |
| ReScript | thin server over an analysis binary | little server code | diagnostics depend on a build | https://raw.githubusercontent.com/rescript-lang/rescript-vscode/master/CONTRIBUTING.md, https://raw.githubusercontent.com/rescript-lang/rescript-vscode/master/README.md |
| Elm | separate tree-sitter server with its own inference | reuses `elm-format`, `elm-review` | a second implementation of the language | https://raw.githubusercontent.com/elm-tooling/elm-language-server/main/README.md |
| F# | LSP over the compiler service | analyzers and telemetry | high CPU reports | https://raw.githubusercontent.com/ionide/FsAutoComplete/main/README.md, https://github.com/ionide/FsAutoComplete/issues/1464 |
| Dart, Flutter | long-running analysis server | hot reload in the editor | hot reload does not rerun `main()` or `initState()` | https://raw.githubusercontent.com/dart-lang/sdk/main/pkg/analysis_server/README.md, https://docs.flutter.dev/tools/hot-reload |
| Unison | LSP and MCP inside the codebase manager | search by type, dependents, typecheck over MCP | the codebase is a database, not files, so file-based tools cannot read it (inference) | https://www.unison-lang.org/docs/usage-topics/mcp-setup/ |
| Effect (TypeScript) | tsserver plugin plus a separate VS Code extension | layer graph on hover, `layerinfo`, runtime views | `tsc` sees diagnostics only after patching TypeScript | https://raw.githubusercontent.com/Effect-TS/language-service/main/README.md, https://github.com/Effect-TS/vscode-extension |

### What to learn from each

- **Architecture.** Queries (rust-analyzer), per-file index (IntelliJ, Sorbet) and snapshot-after-imports (Merlin, clangd) are the three families: https://rust-analyzer.github.io/blog/2020/07/20/three-architectures-for-responsive-ide.html. ADR 0009 picked queries. gopls shows that persisted per-module summaries are what bound memory.
- **Effect** is the closest competitor for this audience. Pynkie has services in the compiler (ADR 0014), so its diagnostics match in editor and CI with no patching and no second install (inference).
- **Lean** is the strongest model for a panel, and **Unison** for agent queries.
- **Elm and ReScript** show the two ways to avoid building queries into the compiler: duplicate it, or wait for a build. ADR 0009 avoids both.
- **Complaints** (skewed sample, frequency unknown): memory and CPU loudest; restart rituals (https://github.com/rescript-lang/rescript-vscode/issues/392); silence read as failure (https://github.com/unisonweb/unison/issues/4532); inlay-hint clutter (https://github.com/rust-lang/rust-analyzer/issues/13495).
- **Wanted** in Gleam: code actions that apply what the compiler already suggests (https://github.com/gleam-lang/gleam/issues/6415, https://github.com/gleam-lang/gleam/issues/5750).
- **matklad:** procedural macros run real code, so the usual IDE shortcuts do not apply (https://matklad.github.io/2026/08/21/rust-glancer.html), and LSP is better treated as a serialization format than as the internal model (https://matklad.github.io/2022/04/25/why-lsp.html).
- **TypeScript users** have long asked VS Code for errors across the whole project, not only open files: https://github.com/microsoft/vscode/issues/13953, open since 2016, 2005 reactions. A compiler with a persistent query database can answer this.
- **Neovim:** high CPU from file watching on large trees (https://github.com/neovim/neovim/issues/23291) and long inlay hints (https://github.com/neovim/neovim/issues/27240).
- **Zed:** extensions cannot open webviews (https://github.com/zed-industries/zed/issues/21208, open, 539 reactions). So no webview panel can exist there.
- **JetBrains:** little user feedback found. Release notes list an LSP highlighting slowdown tied to inlay hints (summary only: https://youtrack.jetbrains.com/articles/WEB-A-233538781/WebStorm-2026.2-262.8665.259-build-Release-Notes).
- **Elm now:** compiler 0.19.4 was released in December 2026 and the language server had a push that month (GitHub API); its VS Code client still has a high-CPU issue open (https://github.com/elm-tooling/elm-language-client-vscode/issues/205).
- **Go:** favourite editors are VS Code 37%, GoLand 28%, Vim or Neovim 19% (https://go.dev/blog/survey2025; figures seen through a search summary). No praise for gopls was found to copy. The most-reacted open vscode-go requests include diagnostic frequency, struct refactoring and folding `if err != nil` (https://github.com/golang/vscode-go/issues).
- **Notebooks:** of 863,878 attempted executions of GitHub notebooks, 24.11% ran without error and 4.03% gave the same results; 36.36% of those with an unambiguous execution order had cells out of order (https://leomurta.github.io/papers/pimentel2019a.pdf). marimo answers with plain source files and dependency-ordered re-runs (https://github.com/marimo-team/marimo).

## 3. Beyond current standards

All proposals. No prior-art search was thorough enough to call any of them new.

| # | Idea | Needs from the compiler | Risk | Design that handles it |
|---|---|---|---|---|
| P1 | Shared overlay: an agent proposes edits, the person sees new diagnostics and effect changes, then accepts | forkable query snapshots shared by LSP and MCP | two clients disagree about an open file | named per-client overlays; disk is the default; every result says which it used |
| P2 | Effect-signature diff as the review unit ("`checkout` now needs `Email` and may fail with `CardDeclined`") | stable definition identity, cached summaries per definition | renames read as delete plus add | identity follows a compiler-applied rename; otherwise report both |
| P3 | Queryable wiring graph: "why does `main` need `Db`?"; "provide here" offers only edits that check | requirement provenance kept through inference | provenance costs memory | store one introducing site per set member, derive the chain on demand |
| P4 | Blame on errors far from the edit: "added at `Lines.p.pnk:42`" | diff against the last good summary | no good summary on a cold start | compare with the summary in the disk cache; else show the full chain |
| P5 | Type-directed `x.`: list functions that take `x` last and rewrite to `x \|> Lines.count` plus import (ADR 0029, data last) | index by head type of the last parameter, class instances, record fields | generic functions flood the list; broken code | rank fields, own module, imports, instances, then unimported; generic last; parser recovery (section 7) |
| P6 | Placeholder panel for `?name`: expected type, allowed services and failures, fitting values; candidates filtered by examples that reach it | ADR 0007's report, type-directed search, evaluation around placeholders | unbounded search | counted-step bound (ADR 0036); purity makes trial evaluation safe |
| P7 | Context packs: `pynkie query context <position> --budget N` | type-directed retrieval, stable ranking | adds tokens without helping | gate on paired agent runs (PR 128) |
| P8 | Semantic edit commands: rename, change signature, add a case, thread a service as one checked transaction | lossless trees, refactorings in the compiler | partial edit | apply atomically and list the placeholders left |
| P9 | Live values from the last examples that pass through the cursor | incremental evaluation, per-expression trace | memory and latency | cache per definition; opt in per lens; never run `Effect` code (ADR 0040) |
| P10 | Replay as debugger: step a recorded run both ways, edit and replay with a divergence report | records carrying source spans, stable effect-call identity | evaluating a watch consumes a recorded effect (https://github.com/elide-dev/graal/issues/462) | evaluate only effect-free expressions |
| P11 | Library-shipped views of values as data (table, tree, graph, chart), rendered as webview, terminal text or JSON | derivable class, compile-time evaluation | real conflict with widgets as code | data only, as ADR 0020 does for views |
| P12 | Notebooks as ordinary source: cells are top-level definitions, re-run order follows dependencies | incremental evaluation, a cell marker `fmt` keeps | hidden state | none can exist if outputs are a cache. marimo already does dependency-ordered plain-source notebooks for Python, so this is not new. VS Code API: https://code.visualstudio.com/api/extension-guides/notebook |
| P13 | View-aware Git: switching a view on writes the clean/smudge filter and `diff.<name>.textconv` | a `convert` filter that fails on files it cannot convert | blame and merge markers in view checkouts | see decision 7 |

Webview panels (P6, P10, P11) cannot be built in Zed (section 2), so each needs the same answer as text over standard LSP or the CLI.

P1, P2, P4 and P9 depend on a forkable, persistent query database and stable definition identity in the first compiler slice. Both are costly to add later (inference).

## 4. The agent angle

- ADR 0007 already requires that everything the editor shows is also a command. So the extension is a view: no feature may exist only in it.
- The extension can register `pynkie mcp` itself, so editor agents get the queries with no setup: https://code.visualstudio.com/api/extension-guides/ai/mcp. Extension tools are the VS Code-only alternative: https://code.visualstudio.com/api/extension-guides/ai/tools.
- VS Code custom instructions do not apply to inline suggestions (https://code.visualstudio.com/docs/copilot/customization/custom-instructions). `pynkie init` can write a short `AGENTS.md` that points at the compiler's guide command.
- An extension probably cannot filter another provider's suggestions (inference). Repair after the fact instead: quick fixes from ADR 0007's TypeScript-construct error table, "convert this block from TypeScript", paste conversions, and our own provider that shows only candidates that type-check.
- Evidence that richer queries help agents is thin. The Hazel ChatLSP study found type definitions and relevant headers helped, on the authors' own small web-app benchmark (MVUBench), with GPT-4-0613 and StarCoder2-15B (https://arxiv.org/html/2409.00921v1). One exploratory preprint, not peer reviewed, found LSP over MCP raised token use by about 8% with no retrieval gain (summary only: https://www.preprints.org/manuscript/202510.0924). ADR 0020's experiment found no benefit from annotated views. Do not claim hints or packs help agents until measured.
- Agents running many instances multiply server memory, which is the case for a shared daemon (an open proposal: https://github.com/rust-lang/rust-analyzer/issues/22765).

## 5. Fit with the ADRs

**Already settled**

- TypeScript editor support does not work on Pynkie files (ADR 0001).
- `pynkie lsp` and `pynkie mcp` ship in the one binary, and both are views over the same queries as the CLI (ADRs 0007, 0015).
- Incremental queries and lossless trees from the first slice (ADR 0009).
- Endings are `.p.pnk` and `.c.pnk`; editor grammar choice was not checked (ADR 0008).
- Views are data; user views arrive in a later release; commits are official syntax (ADR 0020).
- Documentation and errors follow the reader's syntax (ADRs 0004, 0015).
- Output has separate maps and source-map scopes (ADRs 0005, 0019).
- The language server offers watch test runs (ADR 0036). Placeholders are `?name` (ADR 0017).
- Refused lines and `@example` are already test forms the editor must show (ADRs 0039, 0040).

**What blocks or strains**

- **ADR 0036, stall limit.** A paused test completes no counted call, so by default the worker is ended after 30 seconds (inference). `--timeout=<ms>` can raise the limit; state that a debug run suspends it and uses one worker.
- **ADR 0009, TypeScript "as a separate process".** VS Code web extensions cannot create child processes (https://code.visualstudio.com/api/extension-guides/web-extensions). Amend to "a separate isolate": worker thread, web worker or child process.
- **ADR 0006, open annotated sets.** An annotation means "at least these", so a body edit can still change importers' failure and service sets. rust-analyzer's "body edits stay local" cannot be promised as written. Decide whether an exported annotation bounds the sets.
- **ADR 0013, heap stack.** Past the depth limit the native call stack no longer shows Pynkie frames. The debug build needs frame metadata the extension can render.
- **ADR 0005, source-map scopes.** The scopes proposal is Stage 3, not published standard (https://github.com/tc39/ecma426). Chrome DevTools steps with it (https://developer.chrome.com/blog/new-in-devtools-december-2026). js-debug and Firefox support is unknown, webpack 5.112 can emit them (https://webpack.js.org/blog/2026-10-13-webpack-5-112/), and Rollup support is a request (https://github.com/rollup/rollup/issues/6692). Emit scopes, keep `names` mappings as fallback, keep emitted identifiers close to Pynkie names, and compose scopes in our bundler adapters, without counting on them surviving: esbuild 0.28.2, Rollup 4.65.0, Rolldown 1.6.0 and terser 5.51.2 dropped a placeholder `scopes` field ([experiment 3](experiments.md)).
- **ADR 0019, published positions.** Maps built from a view checkout point at view positions and `npm pack` reads working files. `publish` should convert to official and regenerate maps.
- **ADR 0020, commit safety.** The text describes the fallback for showing a file. It should also say the Git clean filter fails on a file it cannot convert.
- **Nothing decides** which process owns compiler state. ADRs 0007 and 0015 name servers, not a daemon. Issues 122 (bundlers) and 123 (watch) need the same answer.

## 6. Decisions to grill

### D1. Which process owns the compiler state?

- (a) One process per client. (b) One daemon per project. (c) One daemon per user and exact compiler build.
- **Recommend (c).** `lsp`, `mcp`, `check` and `test --watch` are thin clients; test workers stay separate (ADR 0036); overlays are per client; a crashed daemon is restarted once, then the client runs in process; CI can always run without it. gopls is the precedent, with auto-start and idle exit (https://raw.githubusercontent.com/golang/tools/master/gopls/doc/daemon.md). Agent worktrees share cache.
- **Changes if:** sandboxes block local sockets, or measured cache overlap across projects is near zero (then b).
- Decide before the query core and issue 123.

### D2. Is incrementality designed and benchmarked first?

- (a) Per-module invalidation. (b) Inference per strongly connected group of definitions, a fingerprinted summary per export, failure and service sets solved as a separate layer.
- **Recommend (b),** with a benchmark before D1's latency is settled: import chains of 100 and 1000, cycles of 50 and 500, wide fan-in; gate CI on the count of re-run queries. Precedent for fingerprint cut-off: https://rustc-dev-guide.rust-lang.org/queries/incremental-compilation-in-detail.html. A real signature change still rechecks its dependants.
- **Changes if:** the prototype shows the sets cannot be split from type shapes (higher-order code and classes put set variables inside types).

### D3. Which editors?

- (a) VS Code only. (b) VS Code, documented LSP setups, then JetBrains. (c) Extensions everywhere at once.
- **Recommend (b),** published to Open VSX too. Rule: whatever is needed to write correct code uses standard LSP; panels and the test tree use custom methods. JetBrains' LSP API covers WebStorm, with inlay hints from 2025.2 and code lens from 2026.1 (https://plugins.jetbrains.com/docs/intellij/language-server-protocol.html).
- WebStorm matters for this audience: 20% of State of JavaScript 2025 respondents used it, against 84% for VS Code (secondary: https://www.heise.de/en/news/JavaScript-webpack-is-unpopular-but-most-used-11171168.html). Its free non-commercial licence is described as identical to the paid IDE (https://sales.jetbrains.com/hc/en-gb/articles/18950890312210-The-free-non-commercial-licensing-FAQ), so the plugin should run there (inference, not tried).
- **Changes if:** the JetBrains LSP API turns out to be missing under a free licence.

### D4. Which grammars, generated how?

- (a) Hand-written TextMate. (b) Generated TextMate and tree-sitter for Paren and Curry. (c) Semantic tokens only.
- **Recommend (b), TextMate first.** VS Code layers semantic tokens on TextMate (https://code.visualstudio.com/api/language-extensions/semantic-highlight-guide) and still has no tree-sitter plug-in (https://github.com/microsoft/vscode/issues/50140). Zed requires tree-sitter (https://zed.dev/docs/extensions/languages). Test both grammars against the compiler parser on the ADR 0020 corpus so they cannot drift.
- Conflict: ADR 0020 gives template order meaning; Tree-sitter is a GLR parser generator with precedence and declared conflicts (https://tree-sitter.github.io/tree-sitter/creating-parsers/3-writing-the-grammar.html), not ordered choice, so the generator has to translate one into the other, and whether that is always exact is unknown. The compiler parser stays the authority.
- GitHub highlighting needs 2,000 files per extension in a year across many repositories (https://raw.githubusercontent.com/github-linguist/linguist/main/CONTRIBUTING.md); until then `init` writes a `linguist-language` override to borrow a close grammar (https://github.com/github-linguist/linguist/blob/main/docs/overrides.md).

### D5. How are user-defined views highlighted?

- (a) Semantic tokens from the server over a generic TextMate fallback. (b) Also generate a local grammar per view. 
- **Recommend (a), then (b)** when views ship. A static grammar cannot follow a view defined at run time. Run views with step limits so the server never does unbounded work.
- **Changes if:** semantic-token lag while typing is noticeable in a prototype. No user report of it was confirmed.

### D6. Do `.p.pnk` and `.c.pnk` register as two languages?

- (a) Two language ids by two-part ending. (b) One `pynkie` id that detects syntax from the name.
- **Recommend (a),** pending a run in each editor. Source and docs say it can work: VS Code picks the longest matching extension (https://github.com/microsoft/vscode/blob/main/src/vs/editor/common/services/languagesAssociations.ts); Zed matches `path_suffixes` against the end of the path (https://github.com/zed-industries/zed/blob/main/crates/language/src/available_languages.rs); Helix needs a `glob` entry (https://docs.helix-editor.com/languages.html); Neovim extension mappings see only the text after the final dot, so use a `pattern` (https://neovim.io/doc/user/lua.html#vim.filetype.add()); JetBrains file types take filename patterns (https://plugins.jetbrains.com/docs/intellij/registering-file-type.html).
- **Changes if:** a run shows otherwise; then (b) plus injected grammars.

### D7. How do view checkouts look in diffs?

- (a) `textconv` driver. (b) Extension-provided diff source. (c) Nothing.
- **Recommend (a).** VS Code reads the original side with `git show --textconv` (https://raw.githubusercontent.com/microsoft/vscode/main/extensions/git/src/git.ts). In a toy filter run (re-run, git 2.50.1), `diff` and `show --textconv` showed the view, and working-tree `git blame` reported official line numbers. The textconv command must pass through a file that is already in the view, because `git diff` also runs it on the working file. Add a merge driver so conflicts can show in the view: with a toy view, two edits on one stored line merged cleanly through a custom driver ([smaller checks](experiments.md); no control run without it, gutter and merge editor not tried).
- **Changes if:** VS Code's gutter, inline blame or merge editor fail the test.

### D8. What is the TypeScript boundary?

- (a) Declaration maps only. (b) Maps, plus Pynkie-side rename and references, plus TS-side help per version.
- **Recommend (b),** with the TS 7 half built on a content mapper, which carries rename when names are verbatim spans ([27](experiments.md)). The mapper does not serve the `./X.pnk` spelling for `X.p.pnk` ([bundlers D5](bundlers.md#d5-what-the-import-specifier-is)).
- **Run ([experiment 9](experiments.md)),** with no plugin or mapper: on 5.9.3 and 6.0.3 definition reached `X.pnk` and rename edited `use.ts` and the generated `.d.pnk.ts`, never `X.pnk`; on 7.0.2 and 7.1.2 rename edited `X.pnk` through the declaration map once the `useAliasesForRename` preference was off ([28](experiments.md)); by default it only aliases locally, as for `.ts`. Go-to-definition can land in `.pnk` if declaration maps cover the start and end of every name (read, not run: https://github.com/microsoft/TypeScript/blob/v5.9.3/src/services/sourcemaps.ts).
- **TS 6:** F2 from TypeScript would edit no `.pnk` (read, not run): the server returns rename locations unmapped, so with one project it edits uses and the generated `.d.ts`, and with several it drops locations that map to a source. So TS 6 gets a language service plugin.
- **TS 7.1:** a content mapper can carry rename, but only through exact, length-preserving "verbatim" spans (https://github.com/microsoft/typescript-go/pull/4712, feature-mapping section). Pynkie names are written the same on both sides, so the mapper should emit each name as a verbatim span (run on 7.1.2, [27](experiments.md): atom or alias spans make rename from TypeScript edit only the TypeScript file). A rename that must respell a name on one side is not supported; a TypeScript member declined to add it in 7.1 and says a custom extension should provide it on top, using an API connection into TypeScript's server (https://github.com/microsoft/TypeScript/issues/63879). The mapper needs `--runExternalCode`, or in VS Code workspace trust and a mapper permission (https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/).
- Renaming a case must also find `tag` string literals in TypeScript (ADR 0019).
- **Changes if:** the prototype's rename drops or corrupts locations; then `pynkie lsp` takes over rename through that API connection.

### D9. Undeclared npm packages

- (a) Require `pynkie ts bind` first. (b) Complete from a cheap export index and generate a binding on accept.
- **Recommend (b),** writing the same declaration `ts bind` writes, cached by package version, `.d.ts` hash, TypeScript version and generator version. Adding a package to the list allowed to hold foreign code stays a separate visible action. Untranslatable symbols show the reason. Start on the TS 6.0 API behind a protocol, since 7.x's API differs.
- **Changes if:** generation is too slow at completion-accept time.

### D10. Which binary runs, under what trust?

- **Recommend:** trusted workspace uses the workspace's `node_modules` binary nearest the file's `pynkie.toml`; loose files use a bundled one; Restricted Mode uses only the bundled one and ignores `pynkie.path`; web uses a WASM build of the core. Declare `untrustedWorkspaces: "limited"` with `restrictedConfigurations` (https://code.visualstudio.com/api/extension-guides/workspace-trust). Checking stays on (views are data), test and debug are off. The binding reader uses a bundled TypeScript. Ship platform-specific extensions (https://code.visualstudio.com/api/working-with-extensions/publishing-extension#platformspecific-extensions).
- **Changes if:** `check` ever runs project code; then Restricted Mode loses full diagnostics.

### D11. Test events over the editor

- (a) The CLI's event schema over custom LSP methods. (b) A separate editor protocol.
- **Recommend (a),** into VS Code's Testing API with run, debug and coverage profiles (https://code.visualstudio.com/api/extension-guides/testing). Code lenses and diagnostics are the fallback elsewhere. Select by `<file>:<line>` since `--name` matches substrings; accept a snapshot with `--update` on that line; `@example` is a test item; a satisfied `@expect-error` shows as a quiet hint and an unmatched one as an error. Deno has custom test methods too (https://docs.deno.com/runtime/reference/lsp_integration/).
- **Changes if:** the ADR 0015 event schema turns out to lack what the tree needs (it is not yet decided).

### D12. How does debugging step?

- (0) F10 command with temporary breakpoints. (A) `pynkie dap` proxy in front of js-debug. (B) Own adapter over CDP. (C) Output that steps unaided.
- **Recommend: prototype before deciding.** C as baseline, then 0, A, B. A guess is that A wins, which adds a `dap` server to ADR 0015. An early hand-written run on Node, without source maps, reported four presses to step over a `<-` line. A later run over CDP on a guessed output shape did not reproduce it (one step-over reached the next line), and the original script is not in the repo; `console.createTask` (https://developer.chrome.com/docs/devtools/console/api) changed the async frame label ([smaller checks](experiments.md)). js-debug's `smartStep` skips generated code with no source mapping, and `skipFiles` skips listed files and folders (https://raw.githubusercontent.com/microsoft/vscode-js-debug/main/OPTIONS.md); either may or may not fix it.
- Value display can start with `customDescriptionGenerator` (same page), with no change to ADR 0019's plain objects.
- **Changes if:** js-debug steps by source-map scopes, which would make C enough.

### D13. Inlay hints and placeholder reporting

- (a) All on. (b) Per kind, quiet by default. (c) Off.
- **Recommend (b):** show the services and failure cases a step adds, full type on demand, same renderer as ADR 0020 annotations. One schema for the panel, CLI and MCP.
- **Changes if:** user trials show the delta is what people miss most.

### D14. What is in the first slice?

- **Recommend, in order:** LSP with parser recovery, whole-project diagnostics with applicable fixes, hover, definition, completion; VS Code extension with generated TextMate grammars; test events; MCP registration; documented setups elsewhere. The query database is forkable and persistent from the start. Debugger, TypeScript boundary, view highlighting, panels and notebooks follow their prototypes. Always show an "analysing" state, and recover without a manual restart.
- **Changes if:** D12 or parser recovery comes back cheaper or dearer than expected.

### D15. Also open

- Is hot reload in scope? Replaceable services make it plausible; see the bundlers brief (issue 122).
- A latency and memory budget in CI: time to first diagnostic, completion p95, peak memory.
- A compiler-core with no IO and no process spawning, so web extension and playground share it.

## 7. Only a prototype can answer

1. **Parser recovery (gating).** Derive sync points from template closers and separators, line ends inside `{`, a missing-name node after `x.`, and column 0 as a likely new definition in broken text only. Pass: `x.` and an unclosed `{`, both syntaxes, mid-file and at end; later definitions resolve, one diagnostic, completion offers fields. The view prototype stops at the first failure (https://github.com/dfadler/pynkie/tree/prototype/syntax-views/docs/prototypes/syntax-views).
2. **Stepping (D12).** Include the four-press and `console.createTask` measurement, not re-run since the first research run. Step over a sequencing line, into a function, out, over a loop-rewritten recursion, across a concurrent task, evaluate a local; in Node, a browser and one non-VS Code client. *Run in part:* the four presses did not reproduce on a guessed shape; real output needed.
3. **Incrementality (D2),** including whether failure and service sets split from type shapes.
4. **TypeScript boundary (D8).** One mixed project: definition, references, rename, unsaved edit, on TS 6 with a plugin and TS 7.1 with a content mapper using verbatim name spans. *Run ([9, 27, 28](experiments.md)):* the 7.1.2 mapper carries definition, references, rename and an unsaved edit; no plugin marker loaded on 7.1.2. VS Code and the TS 6 plugin remain untried.
5. **File endings and grammars (D4, D6)** in VS Code, Zed, Neovim, Helix, and a WebStorm run.
6. **View Git flow (D7):** gutter, inline blame, merge editor, custom merge driver. *Run in part:* a toy merge driver worked; gutter, blame in the editor and merge editor open.
7. **Hover and watch on Pynkie expressions:** compile in frame scope and intercept through a debug proxy. Feasibility not verified.

## 8. Claims the recommendations rest on

"Verified" means checked against the page text, source or a run, on 2027-01-01 in a second refutation pass (raw text, not a summary, for the rows below). It covers only this table; section 9 lists what the third pass re-checked outside it.

| claim | source | status |
|---|---|---|
| Web extensions cannot create child processes; servers can run in web workers | https://code.visualstudio.com/api/extension-guides/web-extensions | verified |
| Semantic tokens are applied on top of TextMate highlighting | https://code.visualstudio.com/api/language-extensions/semantic-highlight-guide | verified |
| VS Code tree-sitter highlighting request is still open | https://github.com/microsoft/vscode/issues/50140 | verified (open issue; that no other route exists is unverified) |
| Zed requires a tree-sitter grammar | https://zed.dev/docs/extensions/languages | verified |
| Restricted Mode: `limited` support and `restrictedConfigurations` | https://code.visualstudio.com/api/extension-guides/workspace-trust | verified |
| TypeScript 7.0 has no API; VS Code first error fell 17.5 s to under 1.3 s | https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ | verified |
| TS 7.1 content mappers exist, need `--runExternalCode`, or workspace trust plus a mapper permission in VS Code; the announcement says nothing about rename | https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/ | verified (rename is covered two rows down) |
| TS 7.0 does not run language server plugins; 7.1.2 did not load a marker plugin | https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/; run, experiment 29 | verified for 7.0; 7.1.2 marker only, no control |
| TS content mappers write rename edits back only through verbatim spans | https://github.com/microsoft/typescript-go/pull/4712; run, experiment 27 | verified on 7.1.2 |
| TS 7.1 does not add rename across differing spellings | https://github.com/microsoft/TypeScript/issues/63879 | verified (a member's comment; issue still open) |
| TS 5.9.3 rename maps no location to a source (several projects: mapped ones are dropped); go-to-definition maps | https://github.com/microsoft/TypeScript/blob/v5.9.3/src/server/session.ts; run, experiment 9 | verified (source read; one-project case run on 5.9.3 and 6.0.3) |
| TS 7.0.2 and 7.1.2 rename edits a `.pnk` source through declaration maps | run, experiments 9 and 28 | verified with `useAliasesForRename` off; by default a local alias |
| VS Code calls `git show --textconv` | https://raw.githubusercontent.com/microsoft/vscode/main/extensions/git/src/git.ts | verified |
| textconv shows the view; working-tree blame reports official line numbers; a custom merge driver can merge in view form | toy filter, git 2.50.1; run, smaller checks | verified with a toy view (editor gutter and merge editor not tried) |
| Closure output needs four step presses for one line; `createTask` restores history | research run, Node 26.15.1; later run over CDP, smaller checks | unverified (not reproduced on a guessed shape) |
| Scopes proposal is Stage 3 | https://github.com/tc39/ecma426 | verified |
| Chrome DevTools steps using source-map scopes | https://developer.chrome.com/blog/new-in-devtools-december-2026 | verified |
| js-debug does not step by scopes | nothing in its changelog, `package.json` or a code search for `originalScopes`; none in VS Code's js-debug 1.151.0 | unverified (absence only) |
| `smartStep` skips unmapped generated code, `skipFiles` skips listed paths, `customDescriptionGenerator` customizes value text | https://raw.githubusercontent.com/microsoft/vscode-js-debug/main/OPTIONS.md | verified |
| A VS Code debug adapter tracker only observes | https://raw.githubusercontent.com/microsoft/vscode/main/src/vscode-dts/vscode.d.ts | verified |
| An extension can bind a key with `when: debugType == ...`; that it wins over the built-in F10 | https://code.visualstudio.com/api/references/when-clause-contexts, https://github.com/microsoft/vscode/blob/main/src/vs/platform/keybinding/common/keybindingsRegistry.ts | verified (source read, not run): an extension binding outranks a workbench one by weight (400 over 200), user keybindings still override |
| Testing API has run, debug, coverage profiles and lazy discovery | https://code.visualstudio.com/api/extension-guides/testing | verified |
| JetBrains LSP API covers WebStorm; inlay hints 2025.2, code lens 2026.1 | https://plugins.jetbrains.com/docs/intellij/language-server-protocol.html | verified |
| gopls daemon auto-starts, exits after one idle minute, shares the session-independent cache (unsaved buffers stay per editor) | https://raw.githubusercontent.com/golang/tools/master/gopls/doc/daemon.md | verified |
| gopls cut memory and startup about 75% with per-package summaries and disk cache | https://go.dev/blog/gopls-scalability | verified |
| Linguist needs 2,000 files per extension in a year, excluding forks, spread across repositories | https://raw.githubusercontent.com/github-linguist/linguist/main/CONTRIBUTING.md | verified |
| Effect diagnostics need a patched TypeScript to show in `tsc` | https://raw.githubusercontent.com/Effect-TS/language-service/main/README.md | verified |
| TypeScript writers use WebStorm enough to matter | State of JavaScript 2025 via heise: 20% | verified (secondary source, JavaScript respondents) |
| Tree-sitter has precedence and conflicts, no ordered choice; whether ADR 0020 template order translates exactly is unknown | https://tree-sitter.github.io/tree-sitter/creating-parsers/3-writing-the-grammar.html | first part verified, second open (experiment 5) |
| `pynkie test` selects by `<file>:<line>`; `--name` is a substring; `--timeout` changes the stall limit | origin/main ADR 0036 | verified |
| Custom instructions do not apply to inline suggestions | https://code.visualstudio.com/docs/copilot/customization/custom-instructions | verified |
| An extension can register an MCP server | https://code.visualstudio.com/api/extension-guides/ai/mcp | verified |
| VS Code picks a language by the two-part ending `.p.pnk` | https://github.com/microsoft/vscode/blob/main/src/vs/editor/common/services/languagesAssociations.ts | verified (source read, not run) |

## Unresolved gaps

- The gap loop hit its round cap; the last answers were not re-criticised.
- Still thin: JetBrains user feedback; praise from Go and TypeScript users (the sources found list usage and requests, not praise); Neovim and Zed feedback is from reaction-sorted issues, not a survey.

## 9. Third pass, 2027-01-01

Re-read as raw text or through the GitHub API: most section 2 sources, the scopes, rollup and webpack facts, and the sources named in D4, D6 and D8. The ReScript rename-crash and Gleam code-action items were checked by issue title and body opening. Seen only through a search summary: Go editor shares, the token preprint and the JetBrains release note. Not re-read: ADR text in section 5, and the section 8 rows already marked verified by the second pass.
