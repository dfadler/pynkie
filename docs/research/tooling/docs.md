# Grilling brief: documentation generation (issue 127)

Issue: https://github.com/dfadler/pynkie/issues/127. Written 2027-01-01 from sources. Nothing was installed or built. Experiments run afterwards (2027-01-01, one Mac: macOS 27.2, arm64; hand-written stand-in code, no compiler) are in [experiments.md](experiments.md). This brief includes their results; each holds for that input and those versions only.

A second pass on 2027-01-01 checked the remaining tool facts against the linked pages. Status words: "unverified" is memory or inference; "proposal" is a design idea, not a tool fact. Claim statuses are in section 8. ADRs were read from `origin/main`.

## 1. Short answer

1. A `pynkie doc` command that turns the compiler's own queries into one versioned docs model; HTML, Markdown/`llms.txt`, `query`, MCP and editor hover are views of it.
2. Packages ship source, as ADR 0005 already requires, so a central site, an agent or a local cache derives docs itself. No build sandbox runs package code, and no HTML is uploaded.
3. One search index for name, habit ("`String.length`"), type, effect and examples, shared by the CLI, diagnostics and the site.
4. `.d.ts` comments carry what types cannot, with a tested JavaScript form of each example for TypeScript callers.
5. Lifecycle the compiler understands: deprecation with an applicable fix, computed `since`, renames and tombstones, and a committed API report.

## 2. What exists

| Tool | Reads | Output | Search | Examples | Source |
|---|---|---|---|---|---|
| rustdoc | compiler internals | HTML; JSON with changing `format_version` | client-side names and types | compiled and run, hidden lines, `compile_fail` | https://rustc-dev-guide.rust-lang.org/rustdoc-internals.html, https://doc.rust-lang.org/rustdoc/read-documentation/search.html |
| DocC | symbol graphs and Markdown | Render JSON, Vue app | - | - | https://github.com/swiftlang/swift-docc/blob/main/CONTRIBUTING.md, https://github.com/swiftlang/swift-docc-render |
| Gleam | compiler | `package-interface.json`, HexDocs | - | - | https://gleam-package-interface.hexdocs.pm/ |
| Elm | compiler | `docs.json` (`elm make --docs`); `diff` and `bump` from the API | - | - | https://github.com/elm/compiler/blob/master/docs/elm.json/package.md, https://github.com/elm/compiler/blob/master/terminal/src/Main.hs |
| TypeDoc | TypeScript model | HTML or JSON | - | - | https://typedoc.org/documents/Overview.html |
| Deno | source | `doc --json`, `--html`, `--lint` | - | run by `deno test --doc` | https://docs.deno.com/runtime/reference/cli/doc/, https://docs.deno.com/runtime/reference/cli/test/ |
| JSR | source comments | package pages | - | - | https://jsr.io/docs/writing-docs |
| Zig | source, in the browser | WASM plus `sources.tar` | - | - | https://github.com/ziglang/zig/pull/19208 |
| Elixir / ExDoc / Hex | EEP 48 chunks in compiled files | HTML, EPUB, Markdown, `llms.txt` | full text; `mix hex.search` over your dependencies | doctests | https://elixir.hexdocs.pm/writing-documentation.html, https://github.com/elixir-lang/ex_doc/blob/main/README.md, https://hex.hexdocs.pm/Mix.Tasks.Hex.Search.html, https://elixir.hexdocs.pm/Code.html |
| Unison | docs are language values | Unison Share | by type (Postgres GIN) | evaluated in place | https://www.unison-lang.org/docs/usage-topics/documentation/, https://www.unison-lang.org/blog/type-based-search/ |
| Haddock + Hoogle | compiler | HTML, interface files | by type (fingerprints) | - | https://haskell-haddock.readthedocs.io/latest/invoking.html, https://neilmitchell.blogspot.com/2020/06/hoogle-searching-overview.html |
| pkg.go.dev | module proxy | HTML and JSON API | names and symbols | run as tests against `// Output:`, shown on pages | https://pkg.go.dev/about, https://pkg.go.dev/api, https://go.dev/blog/examples |

A "-" means the research did not look, not that the tool lacks it.

### What to learn

- **rustdoc.** Type search ignores parameter order and lets items be omitted; its newer index takes more disk, and a reviewer measured more files and bytes (https://github.com/rust-lang/rust/pull/144476). JSON output is still experimental (https://doc.rust-lang.org/rustdoc/unstable-features.html), and a consumer that pinned one `format_version` could not read most crates until it shimmed older ones (https://github.com/syphar/docs-rs-mcp/issues/3, fixed). Ship a stable versioned format from the start. docs.rs builds run with no network, 6.4 GB and 15 minutes (https://docs.rs/about/builds).
- **Zig.** The old autodoc worked from a lowered form with its own JavaScript tokenizer and produced 47M; the replacement reuses the compiler front end in WASM at 12M (https://github.com/ziglang/zig/pull/19208). Generate before lowering, and reuse the parser.
- **Elm.** Versions are enforced from the API diff, but an open issue points out that the diff cannot see behaviour changes (https://github.com/elm/elm-lang.org/issues/868). Say "API-compatible", never "safe".
- **Gleam, TypeDoc.** Users asked Gleam for clickable types across packages (https://github.com/gleam-lang/gleam/issues/3461, closed as completed). TypeDoc leaves a referenced, unexported type undocumented by choice, warns with `notExported`, and a third-party plugin adds it (https://github.com/TypeStrong/typedoc/issues/1657, https://github.com/TypeStrong/typedoc/blob/master/site/options/validation.md). Every type in a public signature must link somewhere, under the name the author wrote.
- **Elixir.** Its creator credits one central home, search over your exact dependency versions and an MCP server for the same search (vendor view, https://dashbit.co/blog/why-elixir-best-language-for-ai). A forum thread notes that docs baked at publish look and behave differently per ExDoc version and proposes rendering from the stored chunks (https://forum.elixirforum.com/t/uniform-elixir-documentation-experience-exdoc-as-a-server/59695). Render centrally. Version-exact search and MCP are already the bar to beat.
- **Unison.** Hoogle-style search with type variables numbered by how often they occur; a higher-kinded application or an ability is one concrete mention (https://www.unison-lang.org/blog/type-based-search/). Pynkie should also search services and failure cases.
- **Hoogle.** A small fingerprint per signature, a linear scan, then re-ranking; about 2.5 MB of fingerprints for 150K signatures (https://neilmitchell.blogspot.com/2020/06/hoogle-searching-overview.html). Open issues ask for matches that differ only in constraints (https://github.com/ndmitchell/hoogle/issues/213) and report that `String` and `[Char]` give different results (https://github.com/ndmitchell/hoogle/issues/294): expand aliases before indexing, and rank near-constraint matches.
- **Roogle.** Type search for Rust, last pushed in 2021, with bounded generics listed as unsupported (https://github.com/hkmatsumoto/roogle).
- **Julia.** Filters for unstable output and a mode that rewrites stale output (https://documenter.juliadocs.org/stable/man/doctests/).
- **Go.** No publish step (https://pkg.go.dev/about); a JSON API with an OpenAPI file, limited to 45 queries per second per IP block (https://pkg.go.dev/api). The most-reacted `x/pkgsite` issue seen in a title search is an open request for static docs on disk (https://github.com/golang/go/issues/2381).

No end-to-end search latency was found for any tool; these were not searched exhaustively.

### What readers complain about (anecdote)

| Complaint | Source | Answer |
|---|---|---|
| Blanket and inherited impls drown the useful methods, yet are also hard to discover | https://lobste.rs/s/xhssly/thoughts_about_rustdoc, https://users.rust-lang.org/t/documentation-of-types-discoverability-problem/53274 | collapse by default, plus "what can I do with this value" search |
| Guides missing | https://users.rust-lang.org/t/functions-on-docs-rs/136971 | guides in the same site, tested |
| Published docs absent after a failed server build | https://discourse.haskell.org/t/on-onboarding-hackage-missing-documentation/4684 | render from source centrally |
| HTML in doc comments is tedious to write and read (a proposal's motivation, not a user report) | https://openjdk.org/jeps/467 | Markdown plus TSDoc tags |
| Hosting chores, huge `gh-pages` branches | https://documenter.juliadocs.org/stable/man/hosting/ | central site; static output stays optional |
| Agent users paste docs by hand | https://elixirforum.com/t/ever-improving-llm-models-still-have-to-copy-and-paste-documentation-from-hexdocs-can-we-do-better/70155 | `pynkie query` on installed versions |

## 3. Beyond current standards

All proposals. The whole set was not found in one tool; parts exist (ExDoc and Hex give version-exact search and an MCP server). The search was not exhaustive.

### 3.1 One docs model, many views

Versioned records keyed by stable symbol id: signature as a tree, effects, failure cases, services, instances, examples with test status, source span. The id is `package / module . name [.member] + kind`, without a version; a resolved reference is `(id, version)`. The canonical module is the defining one if exposed, else the first exposed re-export.

- **Needs:** a serialisable typed public interface (ADR 0011's API diff needs it already) and stable ids.
- **Risk:** the schema freezes early. Design: a format version under ADR 0007's rule; readers accept older ones.

### 3.2 Docs at the point of failure

A diagnostic's structured form carries the signature and one checked example of the symbol involved.

- **Needs:** symbol ids on diagnostics and a symbol-to-example index.
- **Risk:** noise, and injected text from dependencies. Design: inline only compiler-derived facts and compiled code; prose on request.

### 3.3 One search: name, habit, type, effect, example, hole

One index of `alias -> target, kind, note`: package aliases (`@searchAlias`), a shipped table of foreign habits and recipes (`String.length` to `countScalars` / `countUtf8Bytes`; `forEach`, `groupBy`), and removed names. Aliases never resolve in code. Ranking is deterministic: exact name, habit or removed entry, package alias, prefix or typo, type match, prose. Type queries accept TypeScript shapes such as `(string) => number`, filter on services and failures ("needs no network"), and can take examples: `pynkie query find 'List(a), (a -> Bool) -> List(a)' --given 'f([1,2,3], isOdd) // => [1,3]'`. `?name` holes report the same results, including dependency functions with the import as an applicable edit. Synthesis of compositions, as in Hoogle+ (30 participants solved 50% more tasks than with their usual search and interpreter workflow, https://cseweb.ucsd.edu/~npolikarpova/publications/oopsla20-hplus.pdf), comes later.

- **Needs:** fingerprints plus the real unifier on the top candidates; an evaluator with counted steps (ADR 0036).
- **Risk:** evaluating dependency code runs foreign code. Design: skip or sandbox anything reaching foreign code. Risk: index size and latency are unmeasured (section 7).

### 3.4 Examples that show refusals, laws and effects

- `// @expect-error <code>` inside `@example`: the wrong call, its code and the fix (reuses ADR 0039). rustdoc can check the code of a `compile_fail` block only on nightly, and does not expect to stabilise it (https://doc.rust-lang.org/rustdoc/unstable-features.html).
- `@law` holds a property (ADR 0033), rendered and run per instance, labelled "tested with N draws", not proven.
- `Effect` examples run once no service remains after `provide`, against ADR 0038's fakes, and show the call transcript. `// =>` on a `<-` line asserts the bound value.
- Hidden setup as an ordinary module beside the code, `Lines.example.p.pnk`, shown behind "Show setup". No new line syntax; `fmt`, `convert`, views and the editor work unchanged.
- **Needs:** law inheritance per instance, generator derivation, a transcript recorder.
- **Risk:** a transcript proves behaviour against a fake only; label it. The setup file must not count as an application for instances (unlike tests, ADR 0024), or an example works only with an instance no user has. Custom tags can be declared in `tsdoc.json` (https://tsdoc.org/pages/packages/tsdoc-config/), which TypeDoc reads (https://typedoc.org/documents/Tags.html); editor handling is unverified.

### 3.5 Examples harvested from tests and call sites

At publish, label the shortest self-contained ones "from tests".

- **Needs:** a symbol-to-call-site index and the slice that makes a snippet compile alone. rustdoc's scraped examples are unstable (https://doc.rust-lang.org/nightly/rustdoc/scraped-examples.html).
- **Risk:** test data leaks into docs. Design: an opt-out per file and a preview in `pynkie doc` before publish.

### 3.6 Lifecycle the compiler acts on

- `@deprecated` (the TypeScript guess) becomes a warning with its own code. `@replaceWith` holds a Pynkie expression over the old parameters, type-checked at publish, applied as a fix (ADR 0007).
- `@formerly` records renames; a removed name keeps a tombstone, so "unknown name" offers the replacement. This fixes stale agent memory.
- `@experimental` is exempt from the breaking-change check and visible at the use site.
- `since` is computed from the previous version's report.
- **Needs:** rules for warnings (6.9) and the API report (6.10).
- **Risk:** an unrecorded rename breaks links. Design: a published id that vanishes with neither `@formerly` nor tombstone is a breaking change.

### 3.7 Semantic documentation diff

`pynkie query api-diff 1.2.0 1.3.0` reports signature, effect, failure and service changes, plus old examples that no longer compile or give another value. The second part finds behaviour changes a type diff misses.

- **Needs:** running old examples against the new version; stable `Debug` rendering (ADR 0040 already treats it as a compatibility surface).
- **Risk:** only covered behaviour is seen. Say so in the output.

### 3.8 Prose that cannot rot quietly

Backticked names and `{@link}` must resolve; quoted signatures are generated. A hash of the definition and its dependencies lets `pynkie query stale-docs` list comments to review.

- **Needs:** content hashes over typed trees.
- **Risk:** false alarms. Design: warn, never fail.

### 3.9 Safe markup

A stated grammar: a listed set of TSDoc tags, CommonMark plus tables and strikethrough, raw HTML refused with a fix that backticks it (also catches a bare `Effect<A, E>`), and links limited to `http`, `https`, `mailto`, relative and `{@link}`.

- **Why:** CommonMark passes HTML blocks through unescaped (https://spec.commonmark.org/0.31.2/), and TSDoc's spec is still under development (https://tsdoc.org/pages/spec/overview/).
- **Risk, a real conflict:** this accepts less than TSDoc tooling may, and a VS Code extension can opt a `MarkdownString` into a safe HTML subset with `supportHtml`, off by default (https://github.com/microsoft/vscode/blob/main/src/vscode-dts/vscode.d.ts). The central renderer must still never emit raw HTML, because anyone can upload to npm without `pynkie publish`; add a CSP and separate origin, strip control characters in terminal output, escape `*/` in `.d.ts`.

### 3.10 Docs for bound npm libraries

The binder translates `.d.ts` comments into valid Pynkie TSDoc (HTML converted, unknown links turned into a link to the TypeScript declaration), keeps `ts` examples labelled "TypeScript, from `<package>@<version>`, not run", and merges hand prose from the refinement file ahead of upstream prose.

- **Needs:** the TypeScript compiler API for comments (https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API; the page covers 6.0 and earlier and says 7.1's API differs).
- **Risk:** copied comments are copied text. DefinitelyTyped is MIT and its notice must travel (https://github.com/DefinitelyTyped/DefinitelyTyped/blob/master/LICENSE); the generated header carries the notice.

## 4. The agent angle

- **Local, version-exact, offline.** `pynkie query` reads the installed dependencies' source and caches the model in `.pynkie/`. No website lookup, no version mismatch.
- **Retrieval matters for rare libraries.** One preprint found retrieved documentation helped a lot for less common libraries, mostly through sample code (https://arxiv.org/abs/2503.15231, abstract). Others: in a preliminary test on one assembler module, replacing every comment with a wrong one hurt comprehension while 20% wrong had negligible effect (https://arxiv.org/pdf/2506.11007), and models often keep old API patterns despite supplied docs (https://arxiv.org/abs/2604.09515). So checked examples, and docs inside diagnostics.
- **Instruction files are what agents read.** An observational study of 557 sessions found instruction files and working notes were 60.5% of documentation interactions and API reference 1.3% (https://arxiv.org/abs/2608.20195). A controlled study found repository context files did not generally improve task success and cost over 20% more, while agents did follow their instructions (https://arxiv.org/abs/2602.11988, v3). So (proposal) `pynkie init` writes only a short instruction-file entry naming `pynkie query` and the guide command, never an overview, and ADR 0007's experiment measures it.
- **Third-party docs are an injection path** (agents ran unverified install commands found in `llms.txt` files, https://oecd.ai/en/incidents/2026-08-27-c2c4, an automated incident summary). Label every doc string with package, version and author-written or compiler-derived; escape invisible characters. This reduces the risk and does not remove it.
- **`llms.txt`.** Emit it for tools that expect it (ExDoc does, https://github.com/elixir-lang/ex_doc/blob/main/README.md). No study measuring whether `llms.txt` improves task success was found in one search. Emit install or run commands only from the manifest, not from prose.
- **Measured documentation (proposal).** Extend ADR 0007's guide experiment to packages: agents use a package from docs alone, guesses and errors are recorded per symbol. A maintainer tool, never a publish gate.

## 5. Fit with the ADRs

### Already settled

| ADR | Settles |
|---|---|
| 0005 | libraries publish Pynkie source beside JavaScript; bound functions return `Effect`; binder refinements live in a separate file |
| 0007 | everything is a command with structured output; MCP and LSP are views of the same queries; diagnostics have codes and an explanation by code; compiler-printed guide |
| 0011 | exposed modules are the surface; exports annotated at publish; publish-time API diff |
| 0014, 0021 | a warning level exists (unused `provide`, list copying) |
| 0015 | `query`, `--format=json`, exit codes; publish hands off to the package manager in the first slice |
| 0017 | `/** */` in TSDoc form, module doc at top, copied into `.d.ts` |
| 0019 | `Effect<A, E>` in `.d.ts`; `.d.ts` bytes equal across build modes; applications compile dependencies from source |
| 0020 | published source is official syntax; documentation is shown in the reader's view |
| 0038 | fakes, `Cli.simulate`, JavaScript consumer tests |
| 0040 | every Pynkie `@example` compiled and run with `// =>`; `Effect` ones only type-checked; `README.md` checked |

Not settled: generator, command, output, signature display, hosted site, hidden setup, JavaScript form of examples.

### What they block or need amending

| Proposal | Conflict |
|---|---|
| `pynkie doc` | not in ADR 0015's list; a small addition beside `convert` and `show`, not a sixth everyday verb |
| run provided `Effect` examples | ADR 0040 says type-checked only |
| `@expect-error` in `@example` | ADR 0039: only in a test file |
| a `pynkie.toml` field for guides (6.3) or denied warnings (6.9) | ADR 0024: nine fields, an unknown key is an error; amend |
| `// @allow` for warnings | ADR 0039's rationale that shipped code holds no suppressed diagnostics; amend to "no suppressed errors" |
| unrun `ts` examples in bound files | ADR 0040 speaks of Pynkie blocks and `text`; say what `ts` and untagged fences mean |
| "never show an untested JavaScript form" | cannot hold at `build`, which runs no examples; move the gate to `publish` (6.6) |

Other facts to design around: a doc tree cannot pre-render user views, so render on demand (ADR 0020); a fence and its `// =>` lines must be parsed and reprinted per syntax; ADR 0023 says `.d.ts` types cannot express the boundary `TypeError`, but a comment can say it.

## 6. Decisions to grill

### 6.1 Is there a generator, and what is its command?

- Options: `pynkie doc`; a flag on `build`; only `query`; third-party tools.
- **Recommend:** `pynkie doc`, as Deno (`deno doc`) and Gleam (`gleam docs build`) have a command.
- **Would change it:** a wish to keep the top level fixed, in which case `pynkie build --docs`.

### 6.2 What is the product, and does the package carry it?

- Options: HTML is the product; a docs model is the product, derived from source; a prebuilt model inside the npm tarball.
- **Recommend:** the model is the product, derived from published source. No model in the tarball: every consumer either has the compiler, is an indexer that can run it, or reads `.d.ts`. `// =>` results are in the source already.
- **Would change it:** a real consumer that cannot run the compiler and cannot use the registry index. Note the indexer needs dependencies' types and a compiler at least as new as the package's edition.

### 6.3 Own the whole site, or supply others?

- Options: own HTML everywhere; only Markdown for VitePress, Starlight, Docusaurus; both by role.
- **Recommend:** both by role. Supply Markdown and checked code blocks to the author's site (Starlight ships Pagefind search, https://starlight.astro.build/guides/site-search/), and ship `pynkie doc --html` static output from the start, with the renderer the central site will use: private and offline packages cannot use a central site, and Go users have long asked for static output (https://github.com/golang/go/issues/2381). Guides stay Markdown in the repo, listed in `pynkie.toml` so none silently goes unchecked (needs an ADR 0024 amendment: no such field, and unknown keys are errors). Hover types come from a query over a Markdown file that a Shiki plugin calls; Shiki's Twoslash transformer takes a `twoslasher` option that replaces the TypeScript engine (https://raw.githubusercontent.com/shikijs/shiki/main/packages/twoslash/src/core.ts); a synchronous stand-in `twoslasher`'s hover rendered on a `haskell` block with the installed `@shikijs/twoslash` ([smaller checks](experiments.md)); other integrations and a Pynkie grammar are untried.
- **Would change it:** authors proving to use only the central site and their own site generator, which would make `--html` a thin wrapper over the site build.

### 6.4 When is the central site, and what must be fixed now?

- Options: now; later with the format fixed now; never.
- **Recommend:** later work that shapes the format now: npm tarballs as input, path URLs, type search in the browser, example links to the playground (issue 126).
- **Would change it:** a decision not to host anything, which leaves static output and `query` only.

### 6.5 How are signatures shown across syntaxes?

- Options: the author's syntax only; Paren and Curry pre-rendered; store trees and render on demand.
- **Recommend:** store trees or official source; render Paren and Curry, plus a TypeScript tab; the printer in WASM handles switching and user views (views are data, so no third-party code runs). Keep pre-rendered text for clients without WASM.
- **Would change it:** printer WASM size or speed being unacceptable.

### 6.6 What do TypeScript callers see?

- Options: comments as written; a TypeDoc-only path; compiler-written comments with generated JavaScript examples.
- **Recommend:** the compiler writes into `.d.ts` comments `@throws` for the boundary `TypeError`, each failure case, instance and service notes, the import path, and a JavaScript form of each example (`await x.run()`, package path). Hover and TypeDoc then benefit with no Pynkie renderer. On TypeScript 5.9.3, hover on a hand-written `.d.ts` showed failure and service types as written ([smaller checks](experiments.md)); doc text, instances and TypeDoc were not checked. `build` generates the form from source alone, so ADR 0019's equality holds; `publish` type-checks and runs it with ADR 0038's consumer machinery and refuses on failure; `test` can run the same in CI. Values are rewritten to their JavaScript shape, not copied from `Debug`. `Effect` forms are shown without `// =>`, labelled "type-checked". Where no faithful form exists (setup values, application instances, custom `Eq`), keep the Pynkie example with a one-line reason, or let the author write a tested `ts` block.
- **Gaps:** a direct `npm publish` skips the gate, so route the hand-off through it and add a `prepublishOnly` script, which npm runs only on `npm publish` (https://docs.npmjs.com/cli/v11/using-npm/scripts; other package managers unverified, and skipped scripts skip the gate). ADR 0019 types a JavaScript-visible effect as `Effect<A, E>`, with no service parameter, and does not say how an export with unmet services or a constrained (type class) export appears; decide that first.
- **Would change it:** a measurement on the standard library showing few examples translate.

### 6.7 What markup is a documentation comment?

- Options: whatever TSDoc tools accept; CommonMark with HTML; the closed grammar of 3.9.
- **Recommend:** the closed grammar, as a diagnostic with fixes.
- **Would change it:** translated npm comments or real authors needing HTML that Markdown cannot express.

### 6.8 A public signature mentions an unexported type

- Options: refuse at publish; document it anyway; plain text.
- **Recommend:** document it anyway and lint it. Never unlinked text.
- **Would change it:** a later rule refusing it. ADR 0011 has none.

### 6.9 How do warnings and deprecation behave?

- Options: new rules for deprecation only; rules for all warnings.
- **Recommend:** for all warnings: exit 0; `--deny=<code|all>` and a `pynkie.toml` field make them exit 1; warnings inside a dependency are hidden (your use of its deprecated item is not), with `pynkie query warnings --dependencies`; `// @allow <code>: reason`, which warns once stale; `// @expect-warning <code>` in tests. Cargo also caps dependency lints (https://doc.rust-lang.org/rustc/lints/levels.html). Conflict: ADR 0024 fixes nine `pynkie.toml` fields and makes an unknown key an error, so the field needs an amendment.
- **Would change it:** refusing all suppression, which keeps ADR 0039 intact and leaves authors no way to keep one deprecated call.

### 6.10 Committed API report and history

- Options: none (compute at publish); committed report; history computed only on the site.
- **Recommend:** `pynkie api --update` writes `api.pnk.txt` in Paren, sorted by id (signatures, services, failures, instances, release tag, deprecation, aliases, tombstones, major versions of dependencies whose types appear); `check` fails when stale. At publish, merge with the report in the highest published version below, taken from the registry, so hand edits cannot forge history. A stable signature mentioning an `@experimental` item is an error. Precedents: https://api-extractor.com/pages/setup/configure_api_report/, https://github.com/Kotlin/binary-compatibility-validator, https://github.com/golang/go/blob/master/api/README (the Kotlin validator is in maintenance mode, its successor being experimental support in the Kotlin Gradle plugin; Go keeps per-release feature files). Backports ("also in 1.9.0") can only be shown by the site.
- **Would change it:** committed-file churn being too high; then compute at publish and ship the report in the tarball only.

### 6.11 Is type search in the first design?

- Options: names only; names plus habit table; full search of 3.3.
- **Recommend:** one index from the start, delivered as names and habits, then types (both syntaxes and TypeScript shapes), then examples, then synthesis. `pynkie query search`, the diagnostic and the site use the same ranking tests. Open sub-question: should `groupBy` join the library instead of staying a recipe?
- **Would change it:** a prototype showing type search is cheap enough to ship with names.

### 6.12 Do diagnostics, guide and API share one document model?

- Options: separate formats; one model `id, kind, title, aliases, body, examples, links`.
- **Recommend:** one model. Each diagnostic code has one Markdown source with a wrong example (`// @expect-error`) and a passing fix, enforced by the compiler's tests; codes are never reused. Command: `pynkie query explain <code>`, not a top-level `explain` (which matches rustc habit, https://doc.rust-lang.org/rustc/command-line-arguments.html, but needs an ADR 0015 amendment).
- **Would change it:** the guide command needing structure this model cannot hold.

### 6.13 Merged compilation of examples

- Options: one program per example; merged from the start.
- **Recommend:** merged from the start, with each fallback to a separate build reported, never silent. rustdoc had to add this in edition 2024 (https://doc.rust-lang.org/edition-guide/rust-2024/rustdoc-doctests.html). Effectful examples use seeded or faked services.
- **Would change it:** Pynkie's per-example compile cost proving negligible.

## 7. Only a prototype can answer

1. Type-search latency, index size and result quality over the standard library, in the CLI and in browser WASM.
2. Size and speed of the printer (and compiler front end) in WASM.
3. The share of standard-library examples that have a faithful JavaScript form.
4. What TypeDoc and editor hover show for a hand-written `.d.ts` with a failure case, a service and an instance. Installing and running TypeDoc needs the maintainer's permission. *Run in part:* the hover signature (TS 5.9.3); TypeDoc needs a download.
5. Whether a Pynkie `twoslasher` works with Shiki's Twoslash integrations (it is called synchronously in the transformer's `preprocess`), and a Shiki grammar for both syntaxes. *Run in part:* a stand-in `twoslasher` rendered in Shiki's Twoslash; grammar and other integrations open.
6. Time to run merged examples, and time for an indexer to derive docs for a package with its dependencies.
7. Whether agents guess less with docs in diagnostics, habit entries and `llms.txt` (extend ADR 0007's experiment).
8. Whether the habit-table ranking puts the right answer first on the recorded guesses.

The spellings `@allow`, `@formerly`, `@replaceWith`, `@law`, `@searchAlias`, `.example.` and `api.pnk.txt` are proposals; none was parsed.

## 8. Claims the recommendations rest on

"Verified" means checked on 2027-01-01 against the ADR or page named, or shown by the run named in [experiments.md](experiments.md). "Unverified" means memory or inference.

| Claim | Source | Status |
|---|---|---|
| Doc comments are TSDoc `/** */` and go into `.d.ts` | ADR 0017 | verified |
| Pynkie examples are compiled and run; `Effect` ones only type-checked; JavaScript form and hidden setup are open | ADR 0040 | verified |
| `@expect-error` is test files only, so shipped code has no suppressed diagnostics | ADR 0039 | verified |
| Fakes, `Cli.simulate` and consumer tests are decided | ADR 0038 | verified |
| A warning level exists | ADRs 0014, 0021 | verified |
| `.d.ts` cannot express the boundary `TypeError` | ADR 0023 | verified |
| Exports are annotated at publish; publish-time API diff | ADR 0011 | verified |
| Libraries publish Pynkie source | ADR 0005 | verified |
| First slice hands publish to the package manager | ADR 0015 | verified |
| `String` has no `length`; `List` has no `forEach` or `groupBy` in the adopted names | ADR 0029 and its option sheet (`prototype/core-library-names-options`) | verified |
| `build` runs no examples | inference from ADRs 0036, 0040 | unverified |
| JSR generates docs from source comments | https://jsr.io/docs/writing-docs | verified |
| docs.rs: no network, 6.4 GB, 15 minutes | https://docs.rs/about/builds | verified |
| pkg.go.dev builds from the module proxy; API at 45 QPS per IP block | https://pkg.go.dev/about, https://pkg.go.dev/api | verified |
| rustdoc type search ignores order and allows omission | https://doc.rust-lang.org/rustdoc/read-documentation/search.html | verified |
| rustdoc has `compile_fail` | https://doc.rust-lang.org/rustdoc/write-documentation/documentation-tests.html | verified |
| rustdoc can merge doctests from edition 2024, with `standalone_crate` as the opt-out | https://doc.rust-lang.org/edition-guide/rust-2024/rustdoc-doctests.html | verified |
| rustdoc checks `compile_fail` error codes only on nightly | https://doc.rust-lang.org/rustdoc/unstable-features.html | verified |
| rustdoc builds some unmergeable doctests separately; no timings are given | https://doc.rust-lang.org/edition-guide/rust-2024/rustdoc-doctests.html | verified |
| `pynkie.toml` rejects unknown keys | ADR 0024 | verified |
| `deno doc` has `--json`, `--html`, `--lint`; `gleam docs build` exists | https://docs.deno.com/runtime/reference/cli/doc/, https://gleam-package-interface.hexdocs.pm/ | verified |
| ExDoc emits `llms.txt` | https://github.com/elixir-lang/ex_doc/blob/main/README.md | verified |
| TypeScript compiler API reads doc comments; 7.1's API will differ | https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API | verified |
| DefinitelyTyped is MIT and the notice travels with copies | its LICENSE | verified |
| Cargo caps lints in dependencies | https://doc.rust-lang.org/rustc/lints/levels.html | verified |
| Zig: 47M to 12M by reusing the front end in WASM | https://github.com/ziglang/zig/pull/19208 | verified |
| Hoogle fingerprints, about 2.5 MB for 150K signatures | https://neilmitchell.blogspot.com/2020/06/hoogle-searching-overview.html | verified |
| Unison Share indexes types with Postgres GIN | https://www.unison-lang.org/blog/type-based-search/ | verified |
| Julia can filter unstable doctest output | https://documenter.juliadocs.org/stable/man/doctests/ | verified |
| CommonMark passes HTML blocks through unescaped | https://spec.commonmark.org/0.31.2/ | verified |
| TSDoc's spec is still under development | https://tsdoc.org/pages/spec/overview/ | verified |
| Starlight's default search is Pagefind | https://starlight.astro.build/guides/site-search/ | verified |
| Hex searches your dependencies' docs; an MCP server exposes the search | https://hex.hexdocs.pm/Mix.Tasks.Hex.Search.html, https://dashbit.co/blog/why-elixir-best-language-for-ai (MCP: vendor statement only) | verified |
| Go static docs is an open request | https://github.com/golang/go/issues/2381 | verified |
| `prepublishOnly` runs only on `npm publish` | https://docs.npmjs.com/cli/v11/using-npm/scripts | verified |
| TSDoc custom tags are declared in `tsdoc.json`; TypeDoc reads it | tsdoc.org, typedoc.org | verified |
| `pynkie doc` is not among ADR 0015's commands | ADR 0015 | verified |
| ADR 0011 does not refuse an unexported type in a public signature | ADR 0011 | verified |
| Agents mostly read instruction files, rarely API reference | https://arxiv.org/abs/2608.20195 (observational) | verified |
| Context files did not generally raise task success | https://arxiv.org/abs/2602.11988 (abstract, v3) | verified |
| Shiki's Twoslash transformer accepts a replacement `twoslasher` | https://raw.githubusercontent.com/shikijs/shiki/main/packages/twoslash/src/core.ts; run, smaller checks | verified (synchronous stand-in) |
| Hover on a hand-written `.d.ts` shows failure and service types | run, smaller checks | verified on TS 5.9.3; doc text and instances not checked |
| TypeDoc renders comments usefully from `.d.ts` entry points (6.6) | https://github.com/TypeStrong/typedoc/issues/1860 shows a `.d.ts` entry-point setup; rendering needs experiment 4 | unverified |
| Retrieved docs help with less common libraries, examples most | https://arxiv.org/abs/2503.15231 (abstract) | verified |
| Wholly wrong comments hurt comprehension (one assembler module, preliminary) | https://arxiv.org/pdf/2506.11007 | verified |
| Models often keep old API patterns despite new docs | https://arxiv.org/abs/2604.09515 (abstract) | verified |
| User complaints say what section 2 reports; how common they are | links in section 2 | pages checked; frequency unverified |

## Unresolved gaps

- The gap loop hit its round cap; the second pass checked sources but did not re-criticise the designs.
- Unison Share user feedback was not gathered (the GitHub API rate limit stopped the issue search). Hoogle and pkg.go.dev feedback comes from a few issues, not a survey.
- No study of `llms.txt` and agent task success, and no type-search latency figures, were found.
- "-" cells in section 2 are still unresearched.
