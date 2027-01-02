# Grilling brief: Vite and other bundlers (issue 122)

Issue: https://github.com/dfadler/pynkie/issues/122. Written 2027-01-01 from sources. Experiments run afterwards (2027-01-01, one Mac: macOS 27.2, arm64; hand-written stand-in code, no compiler) are in [experiments.md](experiments.md). This brief includes their results; each holds for that input and those versions only.

Status words: "(unverified)" means no source settles it; "proposal" is a design idea, not a tool fact. Tool facts were re-read against their sources on 2027-01-01 (section 8).

## 1. Short answer

1. One compiler library with its own content-addressed cache, and thin adapters: Vite, Rollup and Rolldown first, then webpack and Turbopack, esbuild, Bun, Parcel, Metro, and test and Node hooks.
2. `import` of Pynkie source works with no separate `pynkie build`; release hands the host bundler whole-program output.
3. TypeScript gets generated declaration files by default and a TypeScript 7.1 content mapper as an opt-in, both from one emitter.
4. HMR that derives `accept` and `dispose` from purity and task scopes, and says what it kept, reset or reloaded, to a person or an agent.
5. Proved tree shaking, capability budgets per chunk and service-aware client/server errors, all derived from types. Each has prior art built another way (section 3); what Pynkie adds is the compiler proof.

## 2. What exists

| Tool | Plugin surface | HMR | Limit that matters for Pynkie | Source |
|---|---|---|---|---|
| Rollup | `resolveId`, `load`, `transform`, `emitFile` | none of its own | `moduleSideEffects` is per module, not per export | https://rollupjs.org/plugin-development/ |
| Rolldown | Rollup-shaped, plus hook filters run in Rust | none of its own | unfiltered JS hooks cost time: 2,792 ms unfiltered vs 747 ms filtered with 10 plugins on its benchmark | https://rolldown.rs/in-depth/why-plugin-hook-filter |
| Vite dev | per-request `resolveId`, `load`, `transform` | `accept`, `dispose`, `data`, `prune`, `invalidate` | no `moduleParsed`, and no output hooks except `closeBundle`; slow transforms cause waterfalls | https://vite.dev/guide/api-plugin, https://vite.dev/guide/api-hmr, https://vite.dev/guide/performance |
| Vite bundled dev | experimental | HMR refactor pending, to unblock plugin support | an adapter has to be tested in both bundled and unbundled dev | https://github.com/rolldown/rolldown/issues/9030 |
| esbuild | `onResolve`, `onLoad` with Go-side filters | live reload only | no AST access | https://esbuild.github.io/plugins/, https://esbuild.github.io/api/#live-reload |
| webpack | loaders returning `(source, map, meta)`, `addDependency` | `import.meta.webpackHot` | loaders are per file | https://webpack.js.org/api/loaders/, https://webpack.js.org/api/hot-module-replacement/ |
| Rspack | most webpack loaders, Rust builtins, parallel loaders | webpack-like | parallel loader options must survive structured clone; worker mode drops most `_compilation`, `_compiler` and `_module` methods | https://rspack.rs/guide/features/loader |
| Turbopack | part of the webpack loader API | `module.hot` (read in canary source, not run) | no `emitFile` or `loadModule`, partial `fs` and `importModule`, plain-data options; open reports of `importModule` hangs and option memory per matched module | https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopack, https://github.com/vercel/next.js/issues/104060, https://github.com/vercel/next.js/issues/102105 |
| Bun | `onResolve`, `onLoad` (may be async), native `onBeforeParse` | Vite-like | `onLoad` returns no map field and an inline map is ignored, so positions point at the emitted code; no `invalidate` or `send`; `prune` never fires | https://github.com/oven-sh/bun/issues/6173, https://bun.com/docs/bundler/plugins, https://bun.com/docs/bundler/hot-reloading |
| Parcel | transformer with maps, file and env invalidation | built in; full reload by default, HMR in some cases | none found for this design | https://parceljs.org/plugin-system/transformer/, https://parceljs.org/features/development/ |
| Metro | Babel transformer returning an AST | React Native Fast Refresh | virtual modules experimental, with no source maps for them | https://metrobundler.dev/docs/concepts/, https://metrobundler.dev/docs/configuration/ |

### What to learn from each language plugin

- **MDX:** a pure `transform` returning `{code, map}` is the simplest shape that works. https://github.com/mdx-js/mdx/blob/main/packages/rollup/lib/index.js
- **Vue and Svelte:** set the bar (one config line, HMR, and Vite's error overlay https://vite.dev/config/server-options). Vue diffs template, script and style; Svelte compares new output with cached output to narrow what updates. https://github.com/vitejs/vite-plugin-vue/blob/main/packages/plugin-vue/src/handleHotUpdate.ts, https://github.com/sveltejs/vite-plugin-svelte/blob/main/packages/vite-plugin-svelte/src/plugins/hot-update.js. Lost state is a live complaint: https://github.com/sveltejs/svelte/issues/14434 (open, 44 reactions), https://github.com/vitejs/vite-plugin-vue/issues/107 (open).
- **Elm:** wrapping an external compiler hurt. Parallel `elm make` runs corrupted the shared cache, and the plugin now serialises them. https://github.com/hmsk/vite-plugin-elm/issues/6, https://github.com/elm/compiler/issues/2187. State-keeping HMR rewrites compiler output with `eval`. https://github.com/hmsk/vite-plugin-elm/blob/main/src/hmrInjector.ts, https://github.com/klazuka/elm-hot. Lesson: the compiler emits the HMR hooks itself.
- **ReScript:** the community plugin runs `rescript watch` and waits for a log string. https://github.com/jihchi/vite-plugin-rescript. A 2022 user building a library ran `rescript build` by hand because the `.res` entry failed https://forum.rescript-lang.org/t/anyone-using-vite-plugin-rescript-to-build-a-library/3439. Source maps were merged in July 2026 https://github.com/rescript-lang/rescript/pull/8393, are listed under 13.0.0 alpha and came with later position fixes; the stable release is 12.3.1 (`npm view rescript version`).
- **Gleam:** the community plugin's `load` returns the built `.mjs` with `map: null`, and its fallback `transform` maps the whole output as one overwrite. https://github.com/gleam-br/vite-plugin-gleam/blob/HEAD/src/plugin.ts. `vite-gleam` offers `declare module "*.gleam"` (everything `any`) or a tsserver plugin that needs the dev server running. https://www.npmjs.com/package/vite-gleam
- **Civet:** one source for many bundlers (unplugin), with its own language server for types. Downstream esbuild or tsc maps replaced the Civet map, losing `.civet` positions; the fix is still an open PR. https://github.com/DanielXMoore/Civet/tree/main/source/unplugin, https://github.com/DanielXMoore/Civet/tree/main/lsp, https://github.com/DanielXMoore/Civet/pull/2282
- **Fable:** its plugin talks to a long-lived compiler daemon. https://fable.io/vite-plugin-fable/how.html
- **PureScript:** removed its own `purs bundle` as slow, buggy and hard to maintain. Do not write a bundler. https://github.com/purescript/purescript/issues/4226. The older webpack loader drives the compiler and offers rebuilds through an experimental `purs ide` server. https://github.com/ethul/purs-loader
- **Plugin breakage:** upgrades can surface failures; on Vite 8 a `vite-plugin-elm` user's bare specifier (`src/Main.elm`) failed to resolve before the plugin ran, and the maintainer said a relative path works and shipped Vite 8 support. https://github.com/hmsk/vite-plugin-elm/issues/862. Test every adapter against the current and next bundler major.

### Complaints about the hosts

A sample from issue searches, not a ranking. None was reproduced.

- **Rspack:** an open report of cold builds 2.3x slower after 2.0 on many JavaScript-loader modules https://github.com/web-infra-dev/rspack/issues/13996; an open tracker of HMR chunk-loading bugs, said to reproduce in webpack https://github.com/web-infra-dev/rspack/issues/16315.
- **Turbopack:** a loader using `this.importModule` can hang `next build` https://github.com/vercel/next.js/issues/104060; loader options cost memory for every matched module https://github.com/vercel/next.js/issues/102105.
- **Bun:** plugin source maps (table above), reproduced by users into December 2026.

For an adapter: keep loader options to a few fields, call the compiler library rather than `importModule`, and time a JavaScript loader against the many-module project.

## 3. Beyond current standards

All are proposals. No search for prior art was thorough enough to call any of them new.

| # | Idea | Needs from the compiler | Risk | Design that handles it |
|---|---|---|---|---|
| P1 | Derived HMR, no hand-written `accept` or `dispose`: re-evaluating pure definitions is safe, and scoped tasks (ADR 0006) give a derived `dispose` | per-definition hashes, type fingerprints of retained references, stable task and reference identities | closures already running keep old code | forwarding facade in the adapter for function exports; live getters for values and a refresh signal for React (a copied value stayed stale and a component did not re-render, [experiment 4](experiments.md)); restart only the tasks whose code changed; reset one reference and say why; `invalidate` when exported types or the export set change; work without `invalidate` on Bun by forcing reload |
| P2 | Update verdicts: `applied`, `kept`, `reset because`, `full-reload because`, `rejected` | revision-stamped queries, a runtime acknowledgement channel, the JSON events of ADR 0015 | silence read as success | report "no client connected" as its own verdict, per environment |
| P3 | Never push a broken update, but do push holes (ADR 0007) | hole lowering, typed value printers | a hole reaching release | ADR 0007 already refuses holes in release; keep the last good module on type errors |
| P4 | Proved tree shaking: `/*#__PURE__*/` per call, `__NO_SIDE_EFFECTS__` on pure functions, `moduleSideEffects: false` | purity per definition | a wrong trust marker deletes an effect; dropping a top-level constant that would crash differs between builds (ADR 0005) | annotate every pure top-level call, and do not minify published libraries (esbuild `minify` and terser strip the annotations, [experiments 1 and 2](experiments.md)); ADR 0037 tests trust claims; make a crashing constant a compile error or keep it; never annotate modules with foreign side effects at load |
| P5 | Capability manifest and budgets per chunk; `pynkie query why <export>` | provenance through chunking | host bundler reshuffles chunks | the adapter reads the final chunk graph |
| P6 | Service-aware boundaries: a client import reaching `FileSystem` is an error naming the path | services per export, per-environment platform | exports needing services have no JavaScript calling form yet | see decision 6 |
| P7 | Split points from `provide` sites | dynamic import points (ADR 0005) | lazy loading makes `provide` asynchronous, clashing with `sync` exports | only split where the effect already may wait; the compiler can prove this (ADR 0005 `sync` rule) |
| P8 | Build-time evaluation of closed, pure expressions, with counted step limits as in ADR 0036 | an evaluator matching JavaScript numerics | evaluator disagrees with runtime | explicit `static` form, differential tests against emitted code |
| P9 | Edit replay: re-run a recorded session (ADR 0007) headlessly and report the first differing effect call | stable effect-call identity across edits | recordings of browser services | start with server and CLI services; refuse to replay what was not serialised |
| P10 | Runtime guard: each copy registers at `globalThis[Symbol.for(...)]` and delegates to the first compatible one | a stable runtime interface (already a compatibility surface, ADR 0019) | incompatible majors | fail at load and name both |

Closest prior art found (a light search; none was looked for on P4):

- P1, P2: Flutter keeps state across reload, reports `Reloaded 1 of 448 libraries` and rejects a reload on a compile error https://docs.flutter.dev/tools/hot-reload. Elm plugins derive state-keeping HMR by rewriting output (section 2).
- P3: Hazel type-checks and runs programs with holes https://hazel.org/.
- P5: LavaMoat's webpack plugin generates and enforces per-package policies at run time https://github.com/LavaMoat/LavaMoat/tree/main/packages/webpack; webpack has size budgets https://webpack.js.org/configuration/performance/.
- P6: SvelteKit rejects a browser import of a server-only module and prints the import chain https://svelte.dev/docs/kit/server-only-modules; Next.js has `server-only` https://nextjs.org/docs/app/getting-started/server-and-client-components. Copy the chain in the error.
- P8: Bun and Parcel macros run JavaScript at build time https://bun.com/docs/bundler/macros, https://parceljs.org/features/macros/.
- P9: Replay records runs deterministically in an instrumented browser https://www.replay.io/.
- P7, P10: not searched.

Performance architecture to copy: Turbopack's function-level value cells with equality cut-off and a persistent cache (no figures published in the post) https://nextjs.org/blog/turbopack-incremental-computation; Rolldown lazy barrels (experimental, off by default, and the docs say the option is planned for removal), which take an antd `Button` import from 2,986 to 250 modules https://rolldown.rs/in-depth/lazy-barrel-optimization. ADR 0009 already commits to incremental queries.

## 4. The agent angle

- The main gap for an agent is knowing whether an edit took. P2 plus an `await-update <revision>` MCP tool or command closes it.
- Do not rebuild what exists: Vite already forwards browser console output when it detects an agent https://vite.dev/config/server-options, and Next.js has a dev-server MCP endpoint https://nextjs.org/docs/app/guides/mcp.
- P5 lets a reviewer approve an agent's change by capability ("the client gained no `Network`") instead of by diff.
- P3 and P9 let an agent fill a hole from live values, and check behaviour with no browser open.
- One conformance suite for all adapters (scripted edits, expected verdict, state kept, source positions, dead code absent) makes agent-maintained adapters safe. Pynkie is to be built largely by agents (ADR 0009), so this is worth having from the first adapter.

## 5. Fit with the ADRs

### Already settled

- ES modules, tree-shakeable, source-map scopes; per-module dev builds, whole-program release; no behaviour difference between them; split points are a JavaScript-target feature (ADR 0005).
- Applications compile Pynkie dependencies from source into `.pynkie/`; one runtime package, linked by the application's release build; string tags survive double loading (ADR 0019).
- ES2025 floor (ADR 0019). `.d.ts` beside each `.js` with declaration maps (ADR 0019).
- `.p.pnk` and `.c.pnk`; a bare `.pnk` file is an error; `convert` renames the file (ADR 0008, 0015).
- `pynkie.toml` fields, one platform per package (ADR 0024, 0014). Boundary checks (ADR 0023). Incremental queries (ADR 0009).

### Blocks or needs amending

- **No ADR decides direct import of Pynkie source.** This is the issue.
- **Source-map scopes (ADR 0005):** esbuild 0.28.2, Rollup 4.65.0, Rolldown 1.6.0 and terser 5.51.2 all dropped a placeholder `scopes` field, so debugging through a bundler cannot depend on scopes today ([experiment 3](experiments.md)).
- **Commands (ADR 0015):** verbs and servers include no compile protocol. A daemon needs a new command or method.
- **`sideEffects: false` (ADR 0016, 0019):** it would be a fifth compiler-owned `package.json` field.
- **Facade HMR against ADR 0005:** dev output stays unchanged if the facade lives in the adapter, but "behaviour equals restart apart from retained state" needs to be written down as the rule.
- **Runtime copy (ADR 0019):** in a plugin build the host bundler links the runtime. Record that this counts as "the application's release build links its own copy".
- **Two chunkers (ADR 0019):** `pynkie build` writes chunks; inside a host bundler the bundler should. Record which mode does what.
- **ES2025 floor against hosts:** Vite targets Chrome 111, Firefox 114, Safari 16.4 and adds no polyfills https://vite.dev/guide/build. ES2025 library calls such as `Set.prototype.union` need newer browsers https://github.com/mdn/browser-compat-data.
- **Specifiers against `convert`:** `import "./X.p.pnk"` in TypeScript breaks when the file becomes `X.c.pnk` (inference from ADR 0008 and 0015).
- **Browser platform** is not designed (ADR 0028 leaves its declaration open). Service-aware errors wait on it.
- **Components:** no ADR says what a Pynkie UI component or hook is. React is open on the map (issue 2). Fast Refresh waits on it.
- **Views (ADR 0020):** the bundler reads the working copy, which may be in a user's view. The compiler must read it and map positions to the text the person sees.

## 6. Decisions to grill

### D1. What ships, and for which bundlers

Options: (a) document `pynkie build` only; (b) Vite plugin only; (c) one protocol, many adapters, Vite first.
Recommendation: (c). Protocol: request in, `{code, map, dependencies, diagnostics, exports with kinds}` out, with no bundler ids or HMR code; adapters generate glue. Order: Vite/Rollup/Rolldown, webpack/Rspack/Turbopack loader, esbuild, Bun, Node and Jest hooks, Parcel, Metro. Bun ignores plugin source maps (section 2), so design its adapter around that: emit each statement on its source line in the Bun adapter (lines stay right, columns do not; to prototype), and offer Bun the fix upstream.
Changes it: if `unplugin` (https://github.com/unjs/unplugin) covers the first group cleanly, build on it; it lists Vite, Rollup, webpack, esbuild, Rspack, Rsbuild, Rolldown, Farm and Bun (https://unplugin.unjs.io/guide/); Turbopack support is still an open request https://github.com/unjs/unplugin/issues/302.

### D2. How an adapter calls the compiler

Options: (a) spawn the CLI per file; (b) long-lived process only; (c) in-process library (napi per platform, wasm elsewhere) with the daemon as optional accelerator.
Recommendation: (c). Synchronous hosts need a synchronous call: Node's `registerHooks` is synchronous (release candidate, and `module.register` is deprecated) https://nodejs.org/api/module.html, and Jest needs a synchronous `process` for `require` https://jestjs.io/docs/code-transformation. WebContainers cannot load native addons, hence wasm https://developer.stackblitz.com/platform/webcontainers/troubleshooting-webcontainers.
Design for the Elm hazard: immutable content-addressed cache entries at `.pynkie/cache/<compiler build id>/<key>`, write to a temp file then rename, verify a hash on read, treat a bad entry as a miss. Key on compiler build, target, mode, output-affecting `pynkie.toml` fields, source, dependency interface hashes and build-time config. Output must be deterministic. Plugins take `pynkie` as a peer dependency and never bundle a compiler.
The compiler compiles per module against cached interfaces (issue question 2), not as stateless one-file transpilation: effects, services and instances are inferred across modules. An interface change invalidates importers.
Changes it: measured cold compile of a 500-module project being too slow in-process.

### D3. Release builds inside a host bundler

Per-file hooks cannot see the whole program.
Options: (a) scan TypeScript sources for used exports; (b) compile the whole Pynkie program at build start and treat every export as a root; (c) run `pynkie build` first and re-export from `.pynkie/`.
Recommendation: (b), with (c) for hosts without virtual modules (Turbopack's loader docs describe none, so treat it as one until tried (unverified, experiment 5); via a `withPynkie()` wrapper). Record the reading: whole-program means the compiler sees all Pynkie source, closed on the Pynkie side and open at the JavaScript boundary; the host does the final link. Unused exports shake out only if the compiler puts `/* @__PURE__ */` on every top-level call: without it esbuild 0.28.2, Rollup 4.65.0, Rolldown 1.6.0 and webpack 5.109.2 each kept some unused call or `.map` result, with it all four kept only the used export. Annotations survived re-bundling but not esbuild `minify` or terser, so a published library is not minified ([experiments 1 and 2](experiments.md); hand-written input, checked wrappers not tried).
Cost: the optimiser treats unused exports as live. An optional name scan can narrow roots later with no change in meaning. (a) turns any missed name into a broken build.
Changes it: real compiler output shaking badly despite the annotations, or optimisation losses showing up in measurement. The bundlers may already shake well enough (ReScript dropped a switch from namespace to named imports because bundlers shook both, which says nothing about all-roots output https://github.com/rescript-lang/rescript/issues/4509), so measure against a plain baseline.

### D4. Where TypeScript gets types

Options: (a) ambient `any` declaration; (b) generated `.d.<ext>.ts` files (`allowArbitraryExtensions`, TypeScript 5.0+) https://www.typescriptlang.org/tsconfig/#allowArbitraryExtensions; (c) TypeScript 7.1 content mapper; (d) our own tsserver plugin.
Recommendation: (b) as the baseline, (c) as an opt-in over the same emitter. Put generated files under `.pynkie/types` joined with `rootDirs`, with declaration maps pointing at the `.pnk` source. CI compares the declaration text across generated, mapper and published `.d.ts`.
Mapper facts: 7.1 is stable; it needs `tsc --runExternalCode` and editor trust https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/. It supports declaration emit and declaration maps and emits no JavaScript https://www.typescriptlang.org/docs/handbook/content-mappers/implementation.html.
Cost of (b): a fresh clone needs a pynkie step before `tsc`.
Run: TypeScript 5.9.3 and 7.0.2 found a generated `X.d.pnk.ts` with no `X.pnk` file, and `rootDirs` joined the generated folder, for relative imports ([experiment 8](experiments.md)). The mapper was not run.
Run ([25 to 27](experiments.md)) on 7.1.2: the mapper wins over a generated declaration whenever `X.pnk` exists, and carries rename through verbatim name spans. It never serves the `./X.pnk` spelling for `X.p.pnk` (D5).
Changes it: a decision that TypeScript 7.1 is the floor, which makes (c) the default only if D5 moves to real file names.

### D5. What the import specifier is

Options: (a) the real file name, `./X.p.pnk`; (b) a syntax-free `./X.pnk` that the resolver maps to whichever exists; (c) extensionless.
Recommendation: (b). It survives `convert`, and a module cannot exist in both forms, so resolution is unambiguous. No `.pnk` file is created, so "a bare file is an error" still holds. Published packages already use exposed module paths (ADR 0016).
TypeScript 5.9.3 and 7.0.2 resolved it with no such file for relative imports ([experiment 8](experiments.md)); package specifiers `pkg/x.pnk` reached a declaration on 7.1.2 ([26](experiments.md)).
Conflict with D4: with only `X.p.pnk` on disk, the mapper does not resolve `./X.pnk`, so (b) needs generated declarations even for mapper users. Keep (b) if the baseline matters more than mapper rename; otherwise (a) with the mapper.
Changes it: either of those failing. Then (a), with `convert` rewriting TypeScript importers.

### D6. Exports that need services, called from TypeScript

Options: (a) refuse such exports; (b) give them a distinct type, `Needs<Effect<A, E>, {"app/Main.Logger": Logger}>`, with `.provide(record)` and no call signature; (c) fail at run time.
Recommendation: (b), with platform services supplied at the boundary per export condition (`browser`, `node`) by the platform package. ADR 0019 already makes services plain records with string keys. Check per environment and report a client import that needs a server-only service. This does not stop the app's own JavaScript leaking a secret.
Related: typed build config declared as a service; runtime binding by default, `build` binding opt-in and public only. Prior art: https://vite.dev/guide/env-and-mode, https://svelte.dev/docs/kit/environment-variables.
Changes it: the browser platform design choosing a different boundary.

### D7. Hot module replacement

Options: (a) full reload with a reason; (b) forwarding facade in the adapter, accepting the real module `?impl`; (c) re-run importers (propagation); (d) runtime definition registry.
Recommendation: ship (a) with the verdict protocol on day one, then (b), with live getters for values and an explicit React refresh signal. Run (Vite 8.3.4, plugin-react 6.0.1, headless Chromium, [experiment 4](experiments.md)): a function held by a running loop returned the new value with no reload, a value copied out at facade load stayed old, and a React component did not re-render until its own file changed. A self-accepting module's importers are not notified, a module can accept a direct dependency, and `hot.data` persists https://vite.dev/guide/api-hmr. Emit literal calls per host (`import.meta.hot.accept(`, `import.meta.webpackHot`, `module.hot`). Rebuild retained values that hold functions, and compare variants by tag, not identity: an Elm plugin sorted wrongly on `Order` values kept from old code https://github.com/hmsk/vite-plugin-elm/pull/909.
Limits to state: closures already made keep old bodies; a TypeScript `const x = f()` at top level stays stale; Vite also does a full reload when a handled update is inside a circular dependency https://vite.dev/guide/troubleshooting.
Changes it: stale closures mattering in the prototype, which pushes toward (d) and changes dev output. Keeping state after an initial value changes is a policy question to answer here.

### D8. React components and Fast Refresh

Options: (a) no component support, React imported through foreign declarations only; (b) a `component` form with hooks, emitted as plain named top-level functions with `useX` calls visible, instrumented by `@vitejs/plugin-react` through a widened `include` (version 6 does the refresh transform with Oxc, not Babel https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/CHANGELOG.md).
Recommendation: (b), with no facade for component exports and an internal split of mixed modules. State survives only when hook signatures match https://raw.githubusercontent.com/facebook/react/main/packages/react-refresh/src/ReactFreshRuntime.js; both the Babel and the Oxc transform find hooks by a `use` name https://raw.githubusercontent.com/facebook/react/main/packages/react-refresh/src/ReactFreshBabelPlugin.js, https://github.com/oxc-project/oxc/blob/main/crates/oxc_transformer/src/jsx/refresh.rs; `include` is documented for `.mdx` https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md. The boundary check must be inline in the component, not a wrapper (amends ADR 0019 for components). In Next.js, mark the output `as: '*.js'` under Turbopack and require a `.js` `'use client'` wrapper; leave webpack unsupported until designed. `@next/mdx` chains Next's Babel loader under webpack https://github.com/vercel/next.js/blob/canary/packages/next-mdx/index.js, which failed for Pynkie stand-in output (run below).
Run on stand-in output: with `.pnk` in `include` a component edit kept state, with the default `include` it reset, so the plugin or its docs set `include` ([experiment 5](experiments.md)). Next 16.2.2 ([experiment 6](experiments.md)): under Turbopack with `as: '*.js'` (the stand-in is JavaScript; `*.tsx` was not tried) state was kept and the build passed only with a `.js` file holding the `'use client'` boundary; a server file importing a `'use client'` `.pnk` failed to resolve. Under webpack, chaining `defaultLoaders.babel` gave `useState` of null in dev and build, and adding `.pnk` to Next's extension rules did not fix it. So the Next answer holds for Turbopack with a wrapper only; the webpack path needs more design.
Conflict: hooks are neither pure functions nor `Effect`s, so this is a language decision for the React item on the map, not a bundler detail.
Changes it: that decision choosing a Pynkie-native UI architecture.

### D9. ES2025 floor against older targets

Options: (a) raise the host target; (b) emit different calls per target; (c) runtime and std carry tree-shakeable fallbacks for a listed set of built-ins.
Recommendation: (c). One form in dev and release, and libraries publish once. Lint the compiler's own CI for unlisted library calls; warn on too low a `build.target`. Needs an ADR 0019 amendment.
Changes it: a decision that Pynkie's floor is also the app's floor.

### D10. One copy of the runtime and of each dependency

Options: (a) configuration only; (b) configuration plus the runtime guard (P10).
Recommendation: (b). The adapter resolves every import of a Pynkie package, from `.ts` or `.pnk`, to the source-compiled module, sets `optimizeDeps` so pre-bundling does not pre-empt it https://vite.dev/guide/dep-pre-bundling, and adds the Pynkie packages to `ssr.noExternal` so they go through the plugin, and marks the runtime `ssr.external` https://vite.dev/guide/ssr. Run ([experiment 7](experiments.md), Vite 8.3.4): a linked package imported by the app and by an externalised dependency loaded twice; `ssr.external` for the runtime, or `ssr.noExternal` for both importers, gave one instance, and imports inside an externalised dependency never reached `resolveId`. Making the runtime external is the smaller fix. `resolve.dedupe`, `optimizeDeps` and Vite bundled dev were not run. `resolve.dedupe` picks one package copy and is not expected to merge source and `dist/` builds (inference, unverified; experiment 6); it also does not apply to ESM SSR build output https://vite.dev/config/shared-options. Register the plugin in `worker.plugins` too: the top-level list reaches workers only in dev https://vite.dev/config/worker-options.
Changes it: a prototype showing configuration covers every duplicate.

### D11. Pynkie importing the app's JavaScript

Options: (a) virtual ids; (b) the real file path as module id, compiled in `load`.
Recommendation: (b), so relative paths, aliases and `?url` resolve as from a `.ts` file. Without a bundler, Node ignores tsconfig `paths` https://nodejs.org/api/typescript.html, so `build` warns when a published library has a specifier only a bundler resolves. `pynkie test` has a real conflict: a static foreign import loads even when a fake replaces the service; run through the host's module runner when a config exists, or register load hooks. Extend ADR 0037 to check local `.ts` foreign modules by generated assignability assertions.

### D12. Is any of this in the first slice

Recommendation: no adapter has to be, but decide now what is costly to retrofit: the adapter protocol, cache key and determinism, stable definition and reference identities, per-definition hashes, revision stamps, source-map scopes (dropped by the re-bundlers tried, D3 host or not), and the import specifier (D5).
Changes it: wanting the first program to be used from a TypeScript app, which pulls in a Vite adapter with full reload and generated types.

## 7. Only a prototype can answer

1. Facade swap with a React importer and a long-running task loop holding a reference: what survives, what goes stale, what the indirection costs. *Run in part ([4](experiments.md)):* held function current, copied value stale, no React re-render; indirection cost did not show in a monomorphic loop on Node (0.33 ns). Task restart and polymorphic call sites not tried.
2. Tree shaking of all-roots output through Rollup, Rolldown, esbuild and webpack. *Run ([1](experiments.md)) on hand-written input:* needs pure annotations. Real compiler output not tried.
3. Whether source-map scopes and pure annotations survive re-bundling and minification. Rollup has an open request for scopes https://github.com/rollup/rollup/issues/6692; webpack 5.112 emits them opt-in https://webpack.js.org/blog/2026-10-13-webpack-5-112/. *Run ([2, 3](experiments.md)):* annotations survive re-bundling, not minification; scopes are dropped. webpack 5.112 not run.
4. Content mapper and generated declaration present together: which wins. Resolution of a syntax-free `./X.pnk` with no such file, by relative path and by package specifier. *Run in part ([8](experiments.md)):* relative `./X.pnk` resolves with no file. Run on 7.1.2 ([25, 26](experiments.md)): the mapper wins over the declaration; it does not resolve a syntax-free spelling; package specifiers reach declarations.
5. A hand-written loader in Next.js under webpack and Turbopack: state survival, whether Next's refresh transform applies to its output, mixed module edit, release build, whether Turbopack invalidates whole-program slices, and whether it can serve a virtual module. *Run in part ([6](experiments.md)):* see D8. Turbopack invalidation, virtual modules and mixed module edits open.
6. A linked runtime under Vite SSR, and in Vite bundled dev: whether imports between externalised modules skip `resolveId`, and which duplicates `resolve.dedupe`, `optimizeDeps` and `ssr.noExternal` remove together. *Run in part ([7](experiments.md)):* Vite SSR dev answered in D10; bundled dev open.
7. Cold and warm timings on a generated 500-module project, per-file addon calls, parallel test workers on an empty cache.
8. Source-map composition through Metro.
9. Fast Refresh through `@vitejs/plugin-react` with `include` widened to Pynkie output. *Run ([5](experiments.md)):* state kept with `.pnk` in `include`.
10. Bun: whether line-preserving output gives usable stack traces in `Bun.build`, the dev server and `Bun.plugin`.

## 8. Claims the recommendations rest on

"verified" means checked against the named source on 2027-01-01, or by the run named ([experiments.md](experiments.md), its versions only). Apart from those runs, nothing was run against a bundler. A third pass the same day re-read the sources for the tool facts in sections 2 to 4 that had no row here; those it changed were edited in place, and the rest held as written. Where a fact is that a user reported something, the report was read, not reproduced. "unverified" and "unmeasured" rows name the experiment in section 7 that settles them.

| Claim | Source | Status |
|---|---|---|
| TypeScript 7.1 is stable and mappers need `--runExternalCode` and editor trust | https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/ | verified |
| npm `typescript` latest is 7.1.2 | `npm view typescript dist-tags` | verified |
| Content mappers support declaration emit and maps, and emit no JavaScript | https://www.typescriptlang.org/docs/handbook/content-mappers/implementation.html | verified |
| Self-accepting modules do not notify importers; dependencies can be accepted; `hot.data` persists | https://vite.dev/guide/api-hmr | verified |
| Turbopack lacks `emitFile` and `loadModule`; `importModule` and `fs` are partial; options must be plain data | https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopack | verified |
| Turbopack has no virtual modules | the loader docs describe none | unverified, experiment 5 |
| Vite default targets and no polyfills | https://vite.dev/guide/build | verified |
| `registerHooks` is synchronous, release candidate; `register` deprecated | https://nodejs.org/api/module.html | verified |
| Jest needs a synchronous `process` for `require` | https://jestjs.io/docs/code-transformation | verified |
| WebContainers run no native addons, only wasm | https://developer.stackblitz.com/platform/webcontainers/troubleshooting-webcontainers | verified |
| unplugin's Turbopack support is still an open request | https://github.com/unjs/unplugin/issues/302 | verified |
| Rollup `moduleSideEffects` is per module; `__NO_SIDE_EFFECTS__` marks all calls of a function | https://rollupjs.org/plugin-development/, Rollup `docs/configuration-options` | verified |
| Parallel `elm make` runs corrupt the shared cache | https://github.com/elm/compiler/issues/2187, https://github.com/hmsk/vite-plugin-elm/issues/6 | verified as reported in the issues; not reproduced |
| ADR contents cited in section 5 | `git show origin/main:docs/adr/...` | verified for 0005, 0006, 0007, 0008, 0009, 0015, 0016, 0019, 0020, 0023, 0024, 0028 (keyword excerpts for all but 0005 and 0019) |
| Vite dev does not call `moduleParsed` | https://vite.dev/guide/api-plugin | verified |
| Bun lacks `invalidate` and `send`; `prune` never fires | https://bun.com/docs/bundler/hot-reloading | verified |
| Turbopack's runtime accepts `module.hot.accept(deps, cb)` | Next.js canary source, section 2 table link | verified only that the runtime tracks accepted dependencies; not run |
| `@next/mdx` chains Next's Babel loader under webpack; under Turbopack it only sets `as: '*.tsx'` | https://github.com/vercel/next.js/blob/canary/packages/next-mdx/index.js | verified |
| Next's refresh transform applies to Pynkie loader output | run, experiment 6 (stand-in, Next 16.2.2) | Turbopack: state kept with a `.js` `'use client'` wrapper. webpack: failed |
| `Set.prototype.union` needs browsers newer than Vite's target (Chrome 122, Firefox 127, Safari 17) | https://github.com/mdn/browser-compat-data | verified |
| Vite pre-bundles `node_modules` dependencies in dev and externalises them in SSR; linked packages are exempt from both | https://vite.dev/guide/dep-pre-bundling, https://vite.dev/guide/ssr | verified; D10's SSR settings run in experiment 7, `optimizeDeps` and `resolve.dedupe` not |
| Node ignores tsconfig `paths` | https://nodejs.org/api/typescript.html | verified |
| Bun ignores source maps from plugins | https://github.com/oven-sh/bun/issues/6173, `OnLoadResultSourceCode` in `bun.d.ts` | verified as reported; not reproduced |
| Line-preserving output is enough for Bun | inference | unverified, experiment 10 |
| Oxc's refresh transform finds hooks by name | `oxc_transformer/src/jsx/refresh.rs` | verified in source |
| React keeps state only when hook signatures match | `ReactFreshRuntime.js`, D8 link | verified |
| Imports inside an externalised SSR dependency skip plugin `resolveId` | run, experiment 7 | verified for Vite 8.3.4 |
| TypeScript finds `X.d.pnk.ts` for `./X.pnk` with no `X.pnk` on disk | https://www.typescriptlang.org/tsconfig/#allowArbitraryExtensions; run, experiments 8 and 26 | verified on 5.9.3, 7.0.2 and 7.1.2 |
| A content mapper beats a generated declaration when the source exists | run, experiment 25 | verified on 7.1.2 |
| A content mapper resolves `./X.pnk` to `X.p.pnk` | run, experiment 26 | contradicted on 7.1.2 |
| `rootDirs` joins a generated types folder for relative imports | https://www.typescriptlang.org/tsconfig/#rootDirs; run, experiment 8 | verified on 5.9.3 and 7.0.2; not for package specifiers |
| All-roots output tree-shakes well | run, experiments 1 and 2 | contradicted without pure annotations; holds with them on hand-written input, unminified |
| Source-map `scopes` survive re-bundling | run, experiment 3 | contradicted (placeholder field dropped) |
| A facade swap keeps held references current | run, experiment 4 | holds for functions; copied values and React re-render do not |
| A linked runtime is one instance under Vite SSR by default | run, experiment 7 | contradicted; one with `ssr.external` for the runtime |
| Fast Refresh works on widened `include` with Pynkie output | run, experiment 5 | verified for stand-in output, Vite 8.3.4, plugin-react 6.0.1 |
| A library compile is fast enough cold | nothing | unmeasured, experiment 7 |

## Unresolved gaps

Still thin: the complaint sample is a few issue searches, with nothing useful found for MDX, webpack or Bun HMR; only one PureScript loader was read, and no Vite plugin for PureScript was found; plugins for wasm-targeting languages were not read; prior art was not searched for P4, P7 or P10. A thin result does not show there is nothing there.
