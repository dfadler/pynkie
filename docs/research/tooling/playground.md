# Grilling brief: web playground (issue 126)

Issue: https://github.com/dfadler/pynkie/issues/126. Written 2027-01-01. No ADR covers a playground. No compiler exists, and nothing was benchmarked. Experiments run afterwards (2027-01-01, one Mac: macOS 27.2, arm64; hand-written stand-in code, no compiler) are in [experiments.md](experiments.md). This brief includes their results; each holds for that input and those versions only.

Status words: "(memory, unverified)" is recall; "(excerpt)" was seen only as a search excerpt; "proposal" is a design idea, not a tool fact. Links are to what research read; section 8 says which claims were rechecked. A third pass on 2027-01-01 checked the tool facts in sections 2 to 4 against sources.

## 1. Short answer

1. A static site that compiles and runs entirely in the browser: the Rust compiler as Wasm in a worker, user code in a sandboxed frame on a separate domain.
2. The real `pynkie lsp` core (ADR 0015) behind CodeMirror; services shown as panels, faked or swapped without touching source.
3. A share link that is a reproducible bug report: files, pinned compiler and dependencies, optional claims and recording, in the URL fragment.
4. One bundle format and one embed for the playground, docs examples and a tour, also runnable by `pynkie run`.
5. Set the `wasm32` and host-interface rules on the compiler now; ship the site after the first working compiler.

## 2. What exists

| Tool | Compile | Run | Share | Source |
|---|---|---|---|---|
| Go | server | server, gVisor | salted SHA-256 content ID, 64 KiB cap | https://github.com/golang/playground/blob/master/sandbox/sandbox.go, https://github.com/golang/playground/blob/master/share.go, https://github.com/golang/playground/blob/master/internal/snippet/snippet.go |
| Rust | server, Docker | server, Docker | GitHub gists | https://github.com/rust-lang/rust-playground |
| TypeScript | browser | browser | lz-string code in `#code/` | https://github.com/microsoft/TypeScript-Website/blob/v2/packages/playground-handbook/copy/en/URL%20Structure.md |
| Gleam | browser, Wasm worker | same worker | compressed URL hash | https://github.com/gleam-lang/playground |
| Elm (Ellie) | browser, Wasm | browser | saved on a server | https://github.com/ellie-app/ellie |
| PureScript | server | browser | `?code=` or gist | https://github.com/purescript/trypurescript |
| ReScript | browser (OCaml to JS) | browser | lz-string code in `?code=` | https://github.com/rescript-lang/rescript-lang.org/pull/1506, https://github.com/rescript-lang/rescript-lang.org/blob/master/packages/playground/src/CompilerManagerHook.res |
| Svelte | browser, Rollup in workers | sandboxed iframe | saved apps | https://github.com/sveltejs/svelte.dev/blob/main/packages/repl/src/lib/workers/bundler/index.ts |
| Kotlin | server | JVM on server, 10 s timeout and `-Xmx` cap; JS target not checked in source (third party says iframe: https://deepwiki.com/JetBrains/kotlin-playground) | embed-first | https://github.com/JetBrains/kotlin-playground, https://github.com/JetBrains/kotlin-compiler-server/blob/master/src/main/kotlin/com/compiler/server/executor/JavaExecutor.kt |
| DartPad | browser worker | sandboxed iframe | sample, gist, package, URL | https://github.com/dart-lang/dart-pad |
| Swift (SwiftFiddle) | server | server (runners on Azure Container Apps) | saved in Firestore, or gist | https://github.com/SwiftFiddle/swiftfiddle-web/blob/master/Public/js/runner.js, https://github.com/SwiftFiddle/swiftfiddle-web/blob/master/Sources/App/routes.swift |
| Zig (zigtools, community) | browser, compiler and language server as Wasm | browser, WASI shim | none found in `editor.ts` | https://github.com/zigtools/playground |
| Lean (lean4web) | server, a `lake serve` per WebSocket connection | server, bubblewrap | code or source URL in the hash | https://github.com/leanprover-community/lean4web/blob/main/server/index.mjs, https://github.com/leanprover-community/lean4web/blob/main/client/src/store/url-types.ts |
| Scastie (Scala) | server | server | versioned snippets, script embed | https://github.com/scalacenter/scastie |

No official Unison playground was found in a short search (`play.unison-lang.org`, listed by a third-party wiki, did not resolve on 2027-01-01).

### What to learn from each

- **Go:** timed output events and a fake clock make sleeps instant; results are cached by version and source hash (https://go.dev/blog/playground, 2013 and partly outdated). Third-party imports were its top request (https://github.com/golang/go/issues/31944) and then caused build timeouts (https://github.com/golang/go/issues/56977). The playground service once refused shares by GeoIP and misfired on real users (https://github.com/golang/go/issues/45525, still open); `share.go` dropped the check in 2024 because the website in front blocks the one affected domain (`gh api repos/golang/playground/commits?path=share.go`, "share: remove the allowShare guard").
- **Rust:** showing intermediate output is wanted (macro expansion, https://github.com/rust-lang/rust-playground/issues/158). Users have reported random server build timeouts, in an issue open since 2021 (https://github.com/rust-lang/rust-playground/issues/712). A curated crate set means refusing requests (https://github.com/integer32llc/rust-playground/blob/master/CRATE_POLICY.md). Docs embedding has been open since 2017 (https://github.com/rust-lang/rust-playground/issues/199).
- **TypeScript:** version and flags in the URL, and types fetched for imports. URL-borne code got too long for chat (https://github.com/microsoft/TypeScript-Website/issues/541). A silent Run button confuses (https://github.com/microsoft/TypeScript-Website/issues/3155).
- **Gleam:** the closest shape to Pynkie, a Rust compiler to Wasm with swappable I/O, static hosting (https://gleam.run/news/gleams-new-interactive-language-tour/). It runs output as a `data:` module and has no run timeout or `terminate`, so an infinite loop blocks the worker (https://raw.githubusercontent.com/gleam-lang/playground/main/static/worker.js). Offline mode is requested (https://github.com/gleam-lang/playground/issues/21).
- **Ellie:** a persistent in-memory file system keeps compiler caches warm; a zero mtime in its WASI shim broke incremental builds until patched (https://github.com/ellie-app/ellie/blob/HEAD/assets/src/Ellie/Compiler/worker.js).
- **PureScript:** one package set, and unclear version reporting (https://github.com/purescript/trypurescript/issues/149).
- **ReScript:** compiled interfaces per library on a CDN. Version list and hosted files can drift; keep one manifest per deployment (https://github.com/rescript-lang/rescript-lang.org/pull/1509).
- **Svelte:** npm resolved in the browser (https://github.com/sveltejs/svelte.dev/blob/main/packages/repl/src/lib/workers/npm.ts). Users lost work and asked for an unsaved-work warning, autosave and deletion (https://github.com/sveltejs/svelte-repl/issues/117, https://github.com/sveltejs/svelte/issues/6248, https://github.com/sveltejs/svelte/issues/3457). It stops runaway `for` and `while` loops by rewriting them with a 100 ms time check (https://github.com/sveltejs/svelte.dev/blob/main/packages/repl/src/lib/workers/bundler/plugins/loop-protect.ts).
- **Kotlin:** the best embed seen: one script tag, `//sampleStart` regions, hidden dependency files (https://github.com/JetBrains/kotlin-playground).
- **DartPad:** browser-side package resolution with no allowlist, `file`/`root`/`entrypoint` parameters, Run-gated embeds with at most two running at once (https://github.com/dart-lang/dart-pad/blob/main/doc/package-support.md, https://github.com/dart-lang/dart-pad/blob/main/doc/embedding-guide.md).
- **Lean:** server execution is a standing security job; a missing `--unshare-ipc` let sessions read each other's message queues (https://blog.trailofbits.com/2026/12/22/escaping-the-lean-web-editors-sandbox/; the flag is in `server/bubblewrap.sh` now).
- **Compiler Explorer** (the server-side cost reference): about 92 million compiles a year (https://xania.org/202506/how-compiler-explorer-works), about $3,100 a month as of April 2025 (https://github.com/compiler-explorer/infra/blob/main/cost-reports/CostReportJune2025.md).

**Sizes** (research measurement, 2027-01-01, gzip on the wire): Gleam's compiler Wasm 1.74 MB (https://playground.gleam.run); ReScript `compiler.js` 0.58 MB plus stdlib 0.61 MB (https://cdn.rescript-lang.org/v12.0.0/compiler.js, https://cdn.rescript-lang.org/v12.0.0/compiler-builtins/cmij.js). No compile latency was measured anywhere.

## 3. Beyond current standards

All proposals. "Not seen elsewhere" is not claimed; the search was not exhaustive.

| # | Idea | Needs from the compiler | Risk | Design that handles it |
|---|---|---|---|---|
| P1 | Services panel: list what `main` needs from its type; pick a fake, a recording or a real browser implementation. Fake clock for sleeps | a "services of `main`" query; `provide` built at run time; the fakes of ADR 0038 | browser platform's `main` is undecided | run command-line programs through the platform's run-against-fakes function (ADR 0038); decide the browser platform separately (D3) |
| P2 | Trace view of every service call, argument, result and failure (as Effect's playground shows spans, https://effect.website/blog/releases/playground) | nothing new for a first version: wrap service records (ADR 0019) and supply a recording tracer (ADR 0014) | records the program provides itself are missed | start with platform services; accept spans when the tracer's signature is decided |
| P3 | Share link as a bug report: replay recorded effects without calling anything | ADR 0007 record/replay with a versioned, serializable format | recordings carry secrets | off by default, show contents before sharing, redaction, a divergence diagnostic; property failures carry the seed and choice record (ADR 0025) |
| P4 | Links that state claims: `// => value`, refused lines, tests, with a verified/broken badge | ADR 0039 and 0040 checks in Wasm | claim passes on one version only | badge names the compiler build |
| P5 | Run one share across releases and bisect where behaviour or a diagnostic changed | an immutable Wasm build per release; stable codes (ADR 0007) | archive grows; old versions missed forever | archive from the first release; compressed objects in cheap storage |
| P6 | Playground link as a compiler output: one self-contained script per entry | link development-mode per-module output, carry sites tables | a third layout beside ADR 0019's two; a second set of bugs | the compiler, not the page, does it; run the corpus through it; behaviour difference is a compiler bug (ADR 0005) |
| P7 | Counted, not timed, limits: a loop stops with the same diagnostic everywhere | a counting mode for `run`, not only `test` (ADR 0036) | loops without calls, foreign code and memory are not counted (Svelte's time-based loop rewrite, section 2, is the non-deterministic alternative) | keep `terminate()` as the backstop; add an allocation or depth cap for ADR 0013's unbounded heap stack |
| P8 | Emitted JS and `.d.ts` tabs, plus a TypeScript consumer tab that type-checks against them | binding to TypeScript 7.1's experimental Wasm build (https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/) | large download | load on demand with a size prompt; never preload |
| P9 | Docs, guide and error explanations as live cells; a tour whose lessons are ordinary packages (`start/`, `solution/`, `hidden/`, a `_test` file) | documentation extractor in Wasm; a multi-file bundle format | ten blocks on a phone | static highlighted HTML and precomputed output; nothing loads before a click; one shared compiler worker |
| P10 | Forkable share with a structural diff of definitions and types | tree diff and the publish-time API diff (ADR 0005) | storage and abuse | fragment links carry the parent; short links optional |

Tour precedents: https://github.com/gleam-lang/language-tour, https://github.com/golang/website/tree/master/_content/tour, https://github.com/sveltejs/svelte.dev/tree/main/apps/svelte.dev/content/tutorial.

## 4. The agent angle

- **One protocol, three hosts** (proposal): native `pynkie mcp`, the Wasm worker in the page and an optional hosted endpoint answer the same queries with the same JSON (ADRs 0007, 0015). Agents with a shell use the local binary.
- **A link is the hand-off.** Svelte's MCP server has a `playground-link` tool with the code held only in the URL (https://svelte.dev/docs/ai/tools). Pynkie's link can carry claims (P4): "this should be 2 and is 3", checkable on open.
- **Hole session** (proposal): the human writes signatures, examples and holes; the user's own agent reads each hole's expected type, services, failure cases and fitting values (ADR 0007), proposes an edit, and the examples judge it. The site hosts no model.
- **WebMCP** would let the page expose `check`, `run` and `query` to a browser agent; it is an origin trial and still a proposal (https://developer.chrome.com/docs/ai/webmcp).
- **Later research:** a `query continuations` command for constrained decoding, which its authors report cuts compile errors by more than half on HumanEval and MBPP, with a TypeScript implementation (https://arxiv.org/abs/2504.09246). Unproven for type classes and row-like effects. Typed-hole context also helps completion (https://arxiv.org/abs/2409.00921).
- **Chat-only agents** would need a hosted run endpoint, in an isolate or microVM with blocked or allow-listed network (for example isolates, https://developers.cloudflare.com/dynamic-workers/, or microVMs, https://docs.deno.com/sandbox/; pricing not checked).

## 5. Fit with the ADRs

### Already settled

- Output is ES modules that run in browsers, with no platform API in the runtime core (ADR 0005).
- Libraries publish Pynkie source, so packages can be compiled in the page from npm (ADR 0005, 0019).
- A platform is an ordinary package that declares `main` and provides services, so a playground platform needs no special capability (ADR 0014).
- Fakes ship with their services, and a platform ships a function running `main` against them (ADR 0038).
- Queries, structured diagnostics, holes, record and replay (ADR 0007). Incremental queries from the first slice (ADR 0009).
- A single file may declare its dependencies (ADR 0015). Source is committed in an official syntax and viewed in any (ADR 0020).
- Documentation examples are tests; an `Effect` example is type-checked and not run (ADR 0040).

### Blocks or needs amending

- **Nothing forbids a playground.** These are gaps or tensions.
- **Third output layout (ADR 0019).** "There are two layouts to test". P6 adds one, because import maps do not apply in workers (https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script/type/importmap) and module cycles within a package (ADR 0011; packages themselves form no cycle) rule out naive `blob:` URL rewriting: each blob URL gets a new UUID when created (https://w3c.github.io/FileAPI/), so two modules cannot name each other in their source (reasoning from the spec; cycles between blob modules were not tried). A `blob:` or `data:` worker did import a two-module cycle from HTTP URLs ([experiment 11](experiments.md)), but code compiled in the page has no such URL.
- **TypeScript as a separate process (ADR 0009).** A browser has no processes. A second worker running TypeScript's Wasm build meets the intent; amend the wording.
- **Step budget is for `test` only (ADR 0036).** P7 extends it to `run`.
- **Memory is the only recursion bound (ADR 0013)** and exhaustion is fatal (ADR 0014). A browser tab needs an explicit cap, which makes the playground stop earlier than a local run. State that in the diagnostic.
- **Undecided elsewhere:** browser platform `main` (ADR 0014; ADR 0031 in open PR 104 also leaves it out), hidden example setup (ADR 0040).
- **An edition does not pin a build.** ADR 0005 makes editions per package and says nothing of std, runtime or platform versions, so a share must pin those too.
- **Purity is not a sandbox.** Foreign code and trust markers run arbitrary JavaScript (ADR 0005).

### Rules for the compiler now (cheap now, expensive later)

1. File, package, clock and process access only through host interfaces; library crates build for `wasm32` in CI from the first slice, query library included.
2. No dependence on threads or unwinding. `wasm32-unknown-unknown` defaults to `panic=abort` and cannot spawn threads (https://github.com/rust-lang/rust/blob/main/src/doc/rustc/src/platform-support/wasm32-unknown-unknown.md).
3. Every query is a serializable request and response; one instance handles many independent in-memory projects.
4. Bounded stack use on deep input.

**Real conflict:** the research reports that Salsa cancels queries by unwinding (https://raw.githubusercontent.com/salsa-rs/salsa/master/src/cancelled.rs), which would trap a default Wasm build. Design: do not cancel in the browser; coalesce edits between requests; a second light instance parses, highlights and formats; restart a trapped worker and replay the files. If stale checks hurt, move to a nightly unwinding or threaded, cross-origin-isolated build; threads cost embeddability. Run on a toy model ([23, 24](experiments.md)): abort trapped on cancel, and an unwinding build cancelled and carried on in Node, so unwinding alone needs no isolation.

## 6. Decisions to grill

### D1. Is there a playground, and when?

- Options: (a) compiler rules now, site after the first working compiler; (b) site in the first slice; (c) later, no constraints.
- **Recommend (a).** Change if a public demo is needed to attract the first users: then a minimal compile-and-run page joins the slice.

### D2. Where does compilation run?

- Options: browser; server; browser plus an optional agent endpoint.
- **Recommend browser**, with the endpoint later. It removes the server timeout and container-escape classes. Change if the compiler Wasm or first check is too slow on a mid-range phone.

### D3. Do we decide the browser platform before the preview?

- Options: (a) command-line programs on fakes first, DOM preview after the browser platform ADR; (b) decide the platform now; (c) a playground-only entry type.
- **Recommend (a)**, and open the browser-platform issue now. (c) would teach a shape no real program has. Change if the first audience is UI writers.

### D4. How is user code isolated?

- Options: (a) sandboxed frame without `allow-same-origin`, on a separate registrable domain, program in a worker (kind below), no service worker; (b) separate run origin with `allow-same-origin` and a service worker serving `dist/` unmodified; (c) same origin as the editor (no).
- **Recommend (a), with a classic `blob:` worker or a `data:` module worker, not a module `blob:` worker.** That one fails in an opaque origin in Chromium 156 and Chrome 159 (it works in a normal origin); classic `blob:` and `data:` module workers ran a module cycle and an import from a second server, gave a crash trace with file and line for the imported module, and `terminate()` stopped a busy loop. An offscreen WKWebView (macOS 27.2) ran all three kinds ([experiment 10](experiments.md); stand-in modules, Firefox, iOS and Android not run). Send `Content-Security-Policy: sandbox allow-scripts` so direct navigation is sandboxed too (https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/sandbox). Opaque clients get no service worker (https://w3c.github.io/ServiceWorker/), and third-party storage and service workers are partitioned in Chrome 115+ (https://developer.chrome.com/docs/privacy-security/storage-partitioning), Safari (https://webkit.org/tracking-prevention/) and Firefox (section 8), which makes (b) fragile in embeds. DOM programs run in the frame itself; Stop removes it. Desktop Chromium 127+ puts such a frame in its own process; Android does so only in some cases (https://chromium.googlesource.com/chromium/src/+/main/docs/process_model_and_site_isolation.md); Safari and Firefox were not checked. In a run with site isolation (installed Chrome, and the headless shell with `--site-per-process`), a busy DOM loop in a sandboxed frame did not freeze the host, same-site included; the default headless shell froze for same-origin, same-site and other-site alike ([experiment 12](experiments.md)). So in desktop Chrome the `sandbox` attribute is enough for this; mobile and Safari are open. Keep the separate domain for D6, which does not depend on this.
- The research proposed all of (a), (b) and an import-map variant of (a); they were not reconciled by experiment. Change to (b) if neither fallback works in a target browser.

### D5. How do multi-module programs load?

- Options: compiler playground link (P6); release build per entry; runtime module linker in the page; service worker (needs D4b).
- **Recommend P6,** emitted as a script a classic worker can run: no static `import` between compiled modules (inference from [experiment 10](experiments.md)). The release output has shared chunks and paths to load; a page linker reimplements ES semantics. Change if link-from-development-output proves a large compiler task: use a release build and accept slower edits.

### D6. Who takes the abuse hit, and what runs unprompted?

- The project does, and a flag on one subdomain can take the whole registrable domain with it (https://github.com/publicsuffix/list/pull/3509, https://github.com/publicsuffix/list/pull/3276). A Public Suffix List entry is not to be counted on at launch (https://github.com/publicsuffix/list/wiki/Guidelines).
- **Recommend:** three domains (docs and downloads, playground, run frame); code from a URL never runs without a click, embeds included, behind a "written by a stranger" bar; no `allow-forms`, `allow-popups` or `allow-top-navigation`; restricted `connect-src`, and a wrapper page on the run domain whose `frame-src` lists only the runner (Svelte's preview, by contrast, allows popups and forms: https://github.com/sveltejs/svelte.dev/blob/main/packages/repl/src/lib/Output/Viewer.svelte).
- Stated conflict: after the click a script can still draw a fake login. The sandbox also does not stop a frame navigating itself, which can carry data out in the URL; only top-level navigation is blocked (https://html.spec.whatwg.org/multipage/iframe-embed-object.html). `frame-src` restricts what loads in a child frame (https://www.w3.org/TR/CSP3/), so the wrapper page is the candidate fix; whether each browser applies it to a self-navigation needs a test (section 7). A run confirmed the leak: under `sandbox allow-scripts; default-src 'none'` on the frame itself, the frame navigated and the query string reached the server (Chromium, Chrome; [experiment 13](experiments.md)). The wrapper's `frame-src` was not tried. Sandboxing reduces this and does not end it. Change the click rule only for the project's own bundled, text-only doc examples.

### D7. How are shares stored?

- Options: URL fragment only; fragment first, content-hash short links second; gists.
- **Recommend fragment first, short links second**, with deletion, a report address and a hash blocklist. No third-party store (GitHub ended anonymous gists over spam: https://blog.github.com/2018-02-18-deprecation-notice-removing-anonymous-gist-creation/). Change if bundles are routinely too long for chat: ship short links at launch.

### D8. Which compiler does an old link run?

- Options: always the recorded build; always latest; latest with the pinned edition, recorded build opt-in.
- **Recommend:** before 1.0 the recorded build, with a banner and "Try on latest"; from 1.0 latest with pinned edition and dependencies, so security and soundness fixes reach old links. Change if reproducibility matters more than fixes (bug reports then default to recorded).
- The share unit: format version, edition, compiler, std, runtime, platform, exact dependency versions with integrity hashes, files as written, entry.

### D9. Which packages can a program import?

- Options: curated set; any published version, compiled in the page with precompiled files as a cache; none.
- **Recommend any version.** Pynkie packages compile from source; foreign npm imports resolve to pinned ESM URLs or are prebundled by a bundler in a build worker (Svelte runs Rollup with a CommonJS plugin this way); packages that cannot run in a browser are marked from their foreign declarations; install scripts never run. Change if CommonJS conversion costs too much: start with Pynkie packages and ESM-only npm.

### D10. Bindings in the browser

- Options: precomputed for a fixed list; TypeScript Wasm on demand; both.
- **Recommend both.** The Wasm package is 57.6 MB unpacked (https://registry.npmjs.org/@typescript%2ftypescript-wasip1-wasm/latest; about 13.6 MB gzipped for a 54 MB build, reported by a third party: https://github.com/typeshade/vscode-typeshade/issues/76). Change to precomputed only if the experimental API fails in a browser.

### D11. Which editor?

- **Recommend CodeMirror 6 with the real language server in a worker.** Monaco does not support mobile browsers (https://github.com/microsoft/monaco-editor). CodeMirror: https://codemirror.net/; its LSP client moved to code.haverbeke.berlin (https://code.haverbeke.berlin/codemirror/lsp-client). It exports completion, hover, pushed diagnostics, signature help, rename, format, go-to-definition family and references, and no semantic tokens, code actions or inlay hints (`src/index.ts`, read 2027-01-01). Its `request` method is public, so build those three and the Pynkie queries as extensions on it. Change if push-only diagnostics or that request path proves too narrow: write our own client.

### D12. One tier or two?

- Options: in-page only; plus "Open in StackBlitz" for a full project with npm and a dev server.
- **Recommend two, after asking StackBlitz about the licence.** For-profit production use of the API needs one (https://webcontainers.io/enterprise), and it needs cross-origin isolation (https://webcontainers.io/guides/configuring-headers) and Wasm, not native addons (https://developer.stackblitz.com/platform/webcontainers/troubleshooting-webcontainers). Never in embeds. Change to one tier if the licence does not fit.

### D13. Hosting

- **Recommend** static assets for editor and runner on two separate sites, and object storage for per-release Wasm, package caches and short links: Cloudflare Workers static assets (https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) and R2 (https://developers.cloudflare.com/r2/pricing/). Files cap at 25 MiB on Pages and Workers assets (https://developers.cloudflare.com/workers/platform/limits/, https://developers.cloudflare.com/pages/platform/limits/), so the TypeScript Wasm goes in R2. Static assets are cached automatically (https://developers.cloudflare.com/workers/static-assets/); `.wasm` served from R2 through a custom domain needs a cache rule, as the extension is not cached by default (https://developers.cloudflare.com/cache/concepts/default-cache-behavior/). GitHub Pages' 1 GB cannot hold an archive (https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). Who pays and a billing alert are the owner's call. Change if the project gets a sponsor with other hosting.

## 7. Only a prototype can answer

1. In an opaque sandboxed frame on Chrome, Firefox, Safari, iOS Safari and Android: does a `blob:` worker run a three-module program with an intra-package cycle and one foreign npm import, does `terminate()` stop a busy loop, does a crash trace resolve to file and line? Each also in private mode and inside a third-party page with and without an outer sandbox. Fallbacks: classic blob worker; `data:` worker; worker created by the run page without the sandbox attribute. *Run in part ([10, 11](experiments.md)):* Chromium, Chrome and offscreen WKWebView; see D4. Firefox, Safari, iOS, Android, private mode, third-party embedding of the fallbacks, and a real npm import are open.
2. Does a busy loop in a DOM preview freeze the editor, on Android, Safari and Firefox in particular? *Run in part ([12](experiments.md)):* desktop Chrome with site isolation does not freeze; not measured in WebKit.
3. Size, cold first run and later-run latency of the compiler Wasm on a mid-range phone. Proposed targets, not data: nothing loads before a click, first run under 2 s, later runs under 200 ms.
4. Does the chosen query library build and stay responsive on `wasm32` without cancellation? *Run in part ([23, 24](experiments.md)):* Salsa 0.29.0 builds and runs in Node, 132 KB gzipped with a toy model. Real responsiveness and browsers are open.
5. Does TypeScript's `typescript/wasm` entry work in a browser?
6. The cost of counting mode and of linking development output. *Run in part:* a fuel counter on Node cost 0.57 ns per call in a local or object field, 4.0 ns as a module `let` ([measurements](experiments.md)). Linking cost open.
7. Does `frame-src` on a wrapper page stop the program's frame navigating itself to another origin in each browser, and does it still let the runner load? *Open:* only the frame's own CSP was run, and it does not stop navigation ([13](experiments.md)).

## 8. Claims the recommendations rest on

"Verified" means the cited source was read and supports the claim, in the writing session or in a second pass on 2027-01-01 that tried to refute it, or that the run named in [experiments.md](experiments.md) showed it, for its versions only. "Unverified" means neither. Tool facts in sections 2 to 4 were checked in a third pass against the linked sources; research-paper results are the authors' own, from the abstracts.

| Claim | Source | Status |
|---|---|---|
| Import maps do not apply to modules in workers | MDN, section 5 | verified |
| Opaque-origin windows and workers get no service worker | SW spec, D4 | verified |
| CSP `sandbox allow-scripts` gives an opaque origin, `Origin: null` | MDN, D4 | verified |
| TypeScript 7.1 has an experimental Wasm build (`wasip1`) and a `typescript/wasm` entry | TypeScript blog, P8 | verified (the blog says it runs in browsers; not tried) |
| `wasm32-unknown-unknown` defaults to `panic=abort`; unwinding needs nightly `-Zbuild-std`; `thread::spawn` panics | rustc docs, section 5 | verified |
| Gleam's playground has no run timeout or `terminate` | `static/worker.js` and `static/index.js` | verified |
| ADR statements in section 5 | `git show origin/main:docs/adr/...` at e31be45 | verified by keyword excerpts (0005, 0007, 0009, 0011, 0013, 0014, 0015, 0019, 0020, 0025, 0036, 0038, 0039, 0040) |
| ADR 0031 leaves the browser platform undecided | `gh pr diff 104` | verified; PR open |
| Salsa cancels by unwinding | salsa `cancelled.rs`; run, experiments 21 and 24 | verified: traps with `panic=abort`, works with unwinding in Node; whether Pynkie uses Salsa is not settled by ADR 0009 |
| A flag on one subdomain can flag the whole registrable domain | PSL pull requests 3509 and 3276, D6 | verified as two submitters' own reports of Safe Browsing |
| A new project is unlikely to get a PSL entry | PSL Guidelines, D6 (under thousands of users: "quite likely" declined) | verified |
| Chrome, Safari and Firefox partition third-party storage, service workers included | Chrome, WebKit and MDN pages, D4; https://developer.mozilla.org/en-US/docs/Web/Privacy/Guides/State_Partitioning | verified |
| Monaco does not support mobile browsers | Monaco README, D11 | verified |
| CodeMirror's LSP client moved; no semantic tokens, code actions or inlay hints | GitHub README and `src/index.ts`, D11 | verified |
| GitHub ended anonymous gists because of spam | GitHub blog, D7 | verified |
| TypeScript Wasm is 57.6 MB unpacked (7.1.2) | npm registry, D10 | verified |
| About 13.6 MB gzipped | third party, D10 | verified that it is reported; not measured |
| WebContainers: licence for for-profit production use; COOP and COEP headers; no native addons | D12 | verified |
| 25 MiB file cap; static asset requests free; R2 egress free; `.wasm` not cached by default; Pages site cap 1 GB | D13 | verified |
| Gleam compiler Wasm 1.74 MB and ReScript `compiler.js` 0.58 MB gzipped | section 2 | verified (measured again) |
| ReScript stdlib 0.61 MB | `curl` of `compiler-builtins/cmij.js`, gzip, 612,152 bytes | verified (measured again) |
| A module `blob:` worker runs in an opaque frame in all target browsers | run, experiment 10 | contradicted (fails in Chromium 156 and Chrome 159) |
| Classic `blob:` and `data:` module workers run in an opaque frame | run, experiment 10 | verified in Chromium 156, Chrome 159, offscreen WKWebView; Firefox and mobile not run |
| Blob URLs cannot express static module cycles without an import map | File API spec, section 5; experiment 11 | verified by reasoning from the spec; blob-to-blob cycles not run |
| A DOM loop in the run frame does not freeze the editor | Chromium process model doc, D4; run, experiment 12 | verified for desktop Chrome with site isolation; default headless shell froze; Android partial; others unverified |
| A sandboxed script can still navigate its own frame | HTML spec, D6; run, experiment 13 | verified; whether a wrapper's `frame-src` stops it is unverified |
| A browser-only playground costs near zero to host | memory; free static requests do not cover R2, domains or short links | unverified |
| Compile latency is acceptable on phones | nothing | unverified (unmeasured) |
| Community MCP servers for Compiler Explorer and the Go Playground exist (not relied on) | https://github.com/torshepherd/compiler-explorer-mcp, https://github.com/samber/go-playground-mcp | verified that the repositories exist |

## Unresolved gaps

- The gap loop hit its round cap; the last answers were not re-criticised.
- The isolation and loading designs (D4, D5) came from answers that disagreed. Runs settled the worker kind in Chromium and WebKit; (a) against (b), and D5, are still argument.
- Not found, in this pass either: published hosting costs for a browser playground, or a playground documented as shut down for abuse or cost. Server isolation for Kotlin's and SwiftFiddle's runners was not established. Rust's playground limits capabilities, memory and process count per container (https://github.com/rust-lang/rust-playground/blob/main/compiler/base/orchestrator/src/coordinator.rs); a code search for rate limiting found nothing, which does not show there is none.
