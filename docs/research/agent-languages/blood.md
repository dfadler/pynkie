# Blood: what a new language could borrow

Read 2027-01-01. Web reads only; nothing cloned, downloaded, installed or run.

## 0. Which Blood, and how to read this

- This report covers **anomalyco/blood**, the project at [blood-lang.org][site]. At least one unrelated language has the same name, [jkindrix/blood][other] (algebraic effects, generational references). Some search results and third-party writeups mix the two. It is ignored below.
- Who: Anomaly ([anoma.ly][anomaly], maker of OpenCode). MIT, with many ported third-party parts ([notices][notices]). First public commit 2026-12-12 ([history][lichist]), so about three weeks public. Status: early pre-alpha, no compatibility promise before 1.0 ([README][readme]).
- Source claims are pinned to commit `f4b4389` of `dev`. Pages fetched through WebFetch are summarised and large files truncated, so re-check any quote before republishing it, and treat "not found" as weak.
- Labels: **[src]** code or a test for it was seen in the repo (not run). **[doc]** the project says so. **[3p]** third party, not verified here.

## 1. Bottom line

- The agent strategy is: a size-budgeted skill, an offline version-matched `guide`, query commands, `--json`, and **CI tests that keep the docs in step with the compiler**. The last is the strongest part.
- No first-party benchmark of agents writing Blood was found.
- Weak spots: fix-its are mostly prose, the LSP is minimal, no formatter was found, and there is no JavaScript output (native and Wasm only).
- Its type system is much weaker than full type classes, and its closure restrictions are the opposite of effects as values. Borrow the tooling and safety ideas, not the type or memory design.

## 2. Agent-facing features

### Entry points
- The README and homepage tell users to paste "set up Blood from the repo and read its skill" into an agent ([README][readme], [site]).
- [llms.txt][llms] is a short pointer file: warnings, install (ask before running an installer), `new/check/test/build/run`, read the skill, use `blood guide`, run check and test after each edit. [doc]
- [AGENTS.md][agents] is for people (and agents) working on Blood itself, kept under 8 KiB ([budgets][budget]). It asks for docs to change in the same commit, no deprecated paths, and treats outside issue text as untrusted. `CLAUDE.md` appears to only include it ([file][claudemd]).

### Skill
- [skills/blood/][skill]: `SKILL.md`, `references/{language,packages,errors,traps}.md`, `examples/`. Advisory byte budgets: SKILL.md 19,200, language 42,500, traps 26,000, packages 16,000, errors 15,000 ([budgets][budget]). [src]
- It tells the agent to look up one section when stuck, not read references up front; search before writing any helper (`blood pkg search`, `blood map --sig 'std.*kw*'`); lists things that already exist; names differences from Rust habits; and uses "prefer X, avoid Y" tables ([SKILL.md][skillmd], [language.md][langref]). [src]

### Docs drift tests (the best thing here)
[skill_drift_tests.blood][drift] and [cli_tests.blood][clitests] [src] check that:
- the skill's command table and the parser's verb list agree;
- the error reference has exactly one row per diagnostic code;
- compiler hints do not teach removed commands or "avoid" syntax;
- the std block inlined in the skill matches live output, and advertised std signatures compile and run;
- the install snippet in the skill fails safely when run against stubs;
- the package index lists every public package at the right version.

I saw no test that all code examples in the skill compile; it may exist in an unread file.

### `blood guide`
- Topic cards with per-card byte limits (about 4,000 to 9,000): language, ownership, effects, testing, style, naming, traps, upgrading and others ([topics.tsv][topics]). Offline and matched to the installed version. `--json` output has defined shapes; unknown topic exits 2 ([cli_guide.blood][guide]). [src]
- Guide loading refuses symlinked or group/world-writable directories (tested), because that text is effectively agent input ([tests][guidetests]). [src]

### Diagnostics
- `--format=tty|compact|json` ([cli_parse.blood][cliparse]). Stable snake_case codes derived from enum variants ([errors.md][errors]). [src]
- A structured schema exists: `FaultJson`, `DiagJson{code, site, fix, args}`, `SiteJson{file,line,col,lo,hi,text,...}`, `suggestions`. Its header comment says it is for agents and that every command's `--json` embeds it ([json.blood][jsonb]). [src]
- **`check --json` prints rendered strings**, as [errors.md][errors] says: its report holds `diagnostics: Vec<str>` with no `code`, `span` or `fix` fields ([evidence.blood](https://github.com/anomalyco/blood/blob/f4b438922ba8/compiler/drive/qv2/evidence.blood)). The structured schema above is not what `check` uses, despite its header comment. Read, not run. [src]
- Hints are deterministic per-code functions; some target habits from other languages (`while true`, field access inside interpolation) ([hints.blood][hints]). [src]
- `lint --fix` fixes 4 of 86 rules per its test ([fixable_tests.blood][fixable]); other "fixes" are advice text. Did-you-mean offers up to three names ([not_found.blood][notfound]). [src]

### Query commands
- `blood map`: by name glob or path, `--sig`, `--docs`, `--deps`, `--hotspots`, `--outline`, `--kind`, `--limit`. Reports caller counts, complexity, module fan-in/out and cycles; truncated lists say which flag gets the rest ([map.blood][map]). [src]
- `blood show [--sig|--docs|--callers|--expanded] SYM` with a JSON form; ambiguous names return candidates ([commands.blood][commands]). `blood pkg search|why|info|graph` ([SKILL.md][skillmd]). [src/doc]
- No type-directed (Hoogle-style) search seen. Structural rewrite exists (`blood rewrite RULES.blood`) ([upgrading][upgrade]).

### Code store
- You still edit ordinary `.blood` files. A store in the user cache is synced from disk and backs queries, incremental checks and test selection ([workflow][workflow]). [doc/src]
- Definition identity is `DefId{writer, counter}`, separate from names; bodies are hashed blobs; edits are validated batches ([model.blood][model]). So rename keeps identity. It is **not** Unison-style content-hash identity, whatever some writeups say. [src]
- Catch for agents: hidden state, one store per worktree.

### LSP, MCP, editors
- LSP: diagnostics, hover, definition, symbols, folding. No completion, rename, references or code actions ([server.blood][lsp], [editors][editors]). VS Code, Zed, Neovim, Sublime support; none published to marketplaces. [src/doc]
- `pkg/mcp` is a library for writing MCP servers ([pkg][pkg]); no first-party toolchain MCP server seen. Community ones exist ([example][mcpcomm]). [3p]

### Opt-in call log
`BLOOD_CALLS=1` writes local JSONL with redacted argv, verb, exit code, timing, failed tests, fault codes, cache counters and an agent session id ([telemetry.blood][telemetry]). The README says no usage data is sent ([README][readme]). Source read; tests not read.

### Evidence about agent performance
- First party: none found. The project's stated policy is to test "formatting, diagnostic, or syntax/DX changes on agent evals" and choose reject vs. warn-and-normalize by measured friction ([AGENTS.md][agents]). No eval set or results found. [doc]
- [3p] [Sulat][sulat]: six models, one attempt each, porting a Rust B-tree with the skill. All six ran; two ports beat the original (mostly design, by the author's own back-translation); two passed checks with a wrong comparison. The author calls it a smoke test.
- [3p] [community harness][harness]: single runs on small tasks; large gains from its "checked" mode and repair turns over raw one-shot. "Checked" is not clearly defined, so do not attribute the gain.
- [3p] A porting team reported a faster edit-test loop and that the version-matched guide helped, and listed missing guardrails (formatter, complexity limit, visibility check) ([writeup][porting]).

## 3. Language design

| Area | What Blood does | Transfers to a pure, JS-first FP language? |
|---|---|---|
| Traits | Generics, traits, `@derive`; no `dyn`, associated types or generic trait methods; only `Eq`/`Ord` drive operators ([traps][gtraps]). Traits and impls are pure ([test][captests]) | Little. Keep: methods are pure unless the type says otherwise |
| Refinements | `u64 where self <= 100`; literals and path guards proven, otherwise error; constructor traps, `.check` returns Option ([langref][langref], [test][iftests]). `requires`/`ensures` are runtime checks, not proofs | Yes, as a cheap solver-free tier. Offer only the Option path. Bugs reported in this area ([#2647][i2647], titles only) |
| Effects | `fn f(x: T) -> U needs {S} fails {E}`: two separate rows. `layer`s implement services, `provide` wires them, roots are `main` and tests ([effects][effects]). Not resumable algebraic effects (my inference) | Yes: two rows, and diagnostics naming the clause to edit ([tests][failstests]) |
| Errors | `fail .X`, `?`, `??`, `try`/`catch` exhaustive, `_ => ?` forwards; no unwrap; lints on swallowed errors ([effects][effects]) | Yes |
| Closures | Closure types carry no `needs`; stored `fn` values cannot capture, need or fail ([traps][gtraps]) | **No.** This is what effects as values exists to do |
| Host capability | Only `main` or a test may provide the real `std.sys.Host`; library code cannot ([test][captests]) [src] | Yes, directly |
| Dependency capabilities | Fetched packages get none by default; manifest grants `.Fs .Net .Process .Env .Clock .Random ...`; transitive grants explicit; tool prints the lines to add ([packages][packages]). Documented holes: `perf.now_ns`, `dbg`; FFI flag is not a sandbox | Yes, but on JS foreign code must be a capability too |
| Memory | No GC, no lifetime syntax; borrow/`mut`/`move` modes, `view T` ([ownership][ownership]). Costs: many cloning accessors, quadratic deep-clone trap ([traps][gtraps]). Linear/affine types | Not relevant under a JS GC. Maybe linear resource handles. [3p] reports real soundness holes ([broikos][broikos]) |
| Concurrency | `all`, `race`, `race_ok`, `scope(max_concurrency=N)` with linear `Task`, timeouts, cancel tokens ([concurrency][conc], [tests][conctests]). Gaps: some waits ignore cancel; Wasm runs tasks inline; native and VM time differ | Yes, the surface. Keep one scheduler semantics everywhere |
| Syntax | No imports, full qualification; no semicolons; `.Some(x)`; no `as`; no `+` on strings; `$name` interpolation; explicit `loop(state){continue(next)}` ([langref][langref]) | `loop/continue` suits stack safety on JS. Full qualification is self-locating but verbose. Little stated rationale |
| Modules | `namespace`, folder package with `package.blood`, workspaces; `pub`/`priv` (unmarked is public "for now"); `@sealed` ([language][glang]) | `@sealed`: maybe. Avoid public by default |
| Metaprogramming | `@deriver(f)`: pure, budgeted `Schema -> DerivePlan` run on the compiler VM; typed AST data out, structured refusal, then type-checked ([meta.blood][meta]). Open bug: some constructs pass `check` but fail at expansion ([#7564][i7564]) | Yes, as a deriving mechanism. Avoid a second, divergent evaluator |
| Safe defaults | Checked arithmetic by default ([traps][traps]); exhaustive match; no unwrap or `as`; unseeded deterministic map hash with `SecureMap` for untrusted keys ([defaults][defaults]). But int conversions wrap, float-to-int saturates ([traps][gtraps]) | Mostly yes |

## 4. Testing and verification

- `test "name" {...}` beside code; tags, skip, timeout, target. Selection by file, sibling tests plus one-hop callers, `--all-reaching`, `-k`, `--failed`, `--slowest`; widening past 500 tests needs the flag. Exit 0/1/**2 when nothing matches** ([testing][testing], [SKILL.md][skillmd], [stage2 gate][stage2]). [src]
- **Verdict cache:** only passes stored, keyed by compiler, std, dependency-cone digest, limits, engine, seed and env; off switch exists ([verdicts.blood][verdicts]). The [verify README][verify] describes a narrower set of cacheable tests than the source seems to key; I could not read the deciding function. Known edges: [#11892][i11892]. [src]
- **Fakes by effect:** `MemFs`, fixed/test clock, env, stdio capture and failure modes, random, simulated network and disk with injected faults; no mocking library. `sim_fs_cut_sweep()` simulates power loss around every mutating fs operation ([testing][testing]). [doc]
- **Time and scheduling:** virtual time on the VM only; native skips sleeps, so a race can resolve differently per engine ([concurrency][conc]). Seeded interleavings ([sim tests][simtests]). [src]
- **Property tests:** `test "..." (seed: u64)` with a draw tape; failures shrink and print a replay token; shrinking is on the tape, so no per-type shrinkers, and not guaranteed minimal ([testing][testing], [verify][verify]). `--fuzz` mutates tapes; I did not see the claimed coverage feedback ([fuzz.blood][fuzz]). Bug: `--trials` ignored for seeded tests ([#9090][i9090]). [src]
- **Inline snapshots:** `expect(got, "literal")`, `--update` rewrites source, with many refusal cases (crash, ambiguous site, file changed) ([expect.blood][expect]). [src]
- **Model checker (a library):** pure `init/actions/step/check`; breadth-first explore, liveness with fairness, conformance of real code against the model, linearizability. Verdicts are `Proved`, `Bounded`, `Sampled`, `Violated{witness}`, `Unknown`; zero accepted trials is `Unknown`, not a pass. `breaks(mutant)` demands that a planted bug be caught ([verify][verify], [tests][verifytests]). The homepage airlock example's source file was not found. [src]
- **Prover:** a certificate checker for bounds, overflow and ownership over the IR; no SMT; unproved guards stay as runtime checks ([prove][prove]).
- **Benchmarks:** `blood bench [--compare REF] [--save]` ([bench.blood][bench]). **Coverage: none** ([#4158][i4158]).
- **Testing the compiler:** tests written in Blood; bootstrap from a pinned seed, and the commit's compiler must build itself and then an app ([ci.yml][ci], [stage2][stage2]); nightly differential fuzz across backends and curated mutants ([nightly][nightly], [mutants][mutants]); warm-incremental vs. cold comparison ([diff-fuzz][difffuzz]). No byte-identical bootstrap fixed-point check found.

## 5. Tooling, distribution, project

- **One binary:** new, guide, show, map, check, lint, rewrite, test, build, run, bench, profile, pkg, toolchain, update, lsp ([SKILL.md][skillmd]). No formatter found; a third-party list and a porting team say there is none ([list][awesome], [porting][porting]).
- **Migrations:** each release ships rewrite rules (`.Rename/.Replace/.Note/.Pass`, written in Blood), `UPGRADE.md` and an API diff. `blood rewrite --to X` previews; `--apply` needs a clean git tree; the toolchain pin is held if anything is unresolved; method-call renames are skipped ([upgrading][upgrade], [releases][releases]). Coverage is partial: many entries are notes, and the 0.0.30 rules file is empty ([0.0.29][mig29], [0.0.30][mig30]). Every breaking change needs a `Breaking:` line and rules ([AGENTS.md][agents], [releasing][releasing]).
- **Incremental:** `check` reuses results; `test` skips unaffected tests ([README][readme]). The headline "0.2 s on a 3.6M-line codebase" was not reproduced here. [3p] one tester saw 0.51 to 0.61 s on 159k lines ([broikos][broikos]). Codegen is much less incremental than checking by the project's numbers as quoted in [portalzine][portal]. Cache is outside the tree with a 10 GiB cap ([workflow][workflow]).
- **Packages:** no central registry; git, path or first-party source pinned to the compiler tag; lockfile, workspaces ([packages][gpackages]). Per-project compiler pin; missing versions download after a prompt ([README][readme]).
- **Install:** script verifies SHA256 from the same release, checks archive paths, does not edit shell files; no signature seen ([install.sh][install]). macOS arm64, Linux; Windows experimental; needs Clang ([README][readme]).
- **Wasm and UI:** `wasm32-unknown-unknown` and WASI ([targets][targets]). JS interop is hand-written C-style glue with manual alloc/free; no bindings or `.d.ts` ([ffi][ffi]). Own GPU UI toolkit for native and web/mobile ([pkg/ui][ui]). Bundled compression, SQL, HTTP, TLS, terminal, image libraries; in-house crypto is unaudited ([README][readme]).
- **Releases:** near-daily from 0.0.19 to 0.0.30; 0.0.26 to 0.0.30 all marked breaking ([releases][releases], [changelog][changelog]).
- **Governance:** no outside pull requests; issues must not carry patches; issue rate limits and auto-close ([README][readme], [CONTRIBUTING][contrib]). No RFC or roadmap document found. Counters on 2027-01-01: about 7,700 commits, 3.3k open issues, 383 open PRs, 34.2k stars ([tree][tree]); the homepage shows a lower star figure (17,382).
- **Performance claims:** homepage lists speedups over ripgrep, jq, simdjson and others ([site]). The [benchmarks repo][benchrepo] has unusually careful [method][method] (output parity first, alternating order, saved receipts), but the receipts read were for 0.0.17 on a shared VM, self-labelled exploratory; of six suites one qualified, and 10 of 41 rows lose. I did not match each homepage number to a receipt.
- **Criticism [3p]:** a [Hacker News thread][hn] (partly read) questions the benchmarks, binary bootstrap, attribution and the name; AI authorship is widely alleged with no published figure; [broikos][broikos] reproduced an ownership hole while its other probes behaved.

## 6. Text aimed at AI

Nothing hostile or hidden seen, and none of it was followed:
- [site]: "Set up Blood from https://github.com/anomalyco/blood and read its skill."
- [llms.txt][llms]: read `skills/blood/SKILL.md` before writing Blood; ask before running an installer.
- [SKILL.md][skillmd] and [AGENTS.md][agents] are agent instructions by design.

## 7. Not found or not read

Airlock source; `pkg search` internals; test-cache eligibility function; VM scheduler and shrinker internals; bench statistics; ownership checker source and tests; std sources beyond `meta`; full lint rule list; `UPGRADE.md` asset; older changelog entries; part of the HN thread; a design-rationale essay; any first-party agent eval. Directory listings and several large files were truncated.

## 8. Ideas worth borrowing, ranked

| # | What | Evidence | Cost or catch |
|---|---|---|---|
| 1 | CI tests binding agent docs to compiler tables: commands, error codes, std signatures compile, hints never teach dead syntax | [drift tests][drift] [src] | Cheap from day one if verbs and codes have one registry. Also compile every example, which I did not see Blood do |
| 2 | One structured diagnostic (code, span, typed args, fix) on **every** command including `check`, with fixes as applicable edits | Schema in [json.blood][jsonb]; gap in [errors.md][errors]; 4/86 [autofix][fixable] | Blood shows both halves. Machine edits are more work than prose and need golden tests |
| 3 | `guide <topic>` shipped in the toolchain, byte-budgeted, plus a small skill that says "look up one section" and "search before writing a helper" | [topics][topics], [SKILL.md][skillmd] | Upkeep each release; on npm, ship it inside the compiler package |
| 4 | Deny-by-default capabilities per dependency, and only `main`/tests can supply the real host | [packages][packages], [cap tests][captests] [src] | Natural with effect types. Foreign JS is the escape hatch and must be gated |
| 5 | Skip tests that cannot have changed, keyed by dependency hash; pure tests portable; exit 2 when nothing selected | [verdicts][verdicts] [src] | Purity makes this far sounder than in Blood. Show `cached` and give an off switch |
| 6 | Hints for wrong habits: recognise what a TypeScript or Haskell writer would type and name the local spelling | [hints][hints] [src] | Hand-curated; feed it from logged error codes |
| 7 | Decide syntax and diagnostics by agent evals (reject vs. warn-and-normalize), and publish the eval | [AGENTS.md][agents] [doc]; Blood publishes none | Model cost, repeated runs, model-version bias |
| 8 | Effect providers as the only test seam, with std fakes and fault injection | [testing][testing], [effects][effects] | Every effect needs a maintained fake; fakes drift from real hosts |
| 9 | Breaking releases ship codemods written as language data, plus an API diff | [upgrading][upgrade], [rules][mig29] | Needs a type-aware rewriter and per-change discipline; partial in practice; models still write old syntax |
| 10 | Queries that answer in one call: signature listing, callers, outline, hotspots; truncated output names the flag for the rest | [map][map], [commands][commands] | A pure typed language can go further with search by type, which Blood lacks |
| 11 | Honest verdicts: Proved / Bounded / Sampled / Violated / Unknown, vacuous runs never pass, planted-bug check | [verify][verify] | Five outcomes to learn; hand-written mutants go stale |
| 12 | Tape-based generators: shrinking and replay tokens without per-type shrinkers; model checker as a library over pure `step` | [testing][testing], [verify][verify] | Tokens break when draw order changes; state explosion |
| 13 | Deriver as a pure, budgeted `Schema -> Plan or Refused{field, reason}` | [meta][meta] [src] | Run it with the same evaluator as ordinary code ([#7564][i7564]) |
| 14 | Opt-in local call log with agent session id, as the corpus for improving diagnostics | [telemetry][telemetry] [src] | Privacy and redaction; no published use |
| 15 | Structured concurrency surface: `all`, `race`, `race_ok`, bounded scopes | [concurrency][conc] | Define cancellation and test-time semantics once for all backends |
| 16 | Inline `expect` snapshots that refuse to rewrite when unsure | [expect][expect] [src] | An agent can bless wrong output with `--update` |
| 17 | Stable definition ids separate from names and body hashes | [model][model] [src] | Large subsystem; start with an in-memory query cache |
| 18 | Literal and path-guard refinements plus `.check` returning Option | [langref][langref] | Narrow; users will expect arithmetic reasoning |

**Avoid:** string-only diagnostics on the main loop command; time semantics that differ by engine; silently ignored flags; no formatter; public by default; headline benchmarks from stale, shared-VM receipts; daily breaking releases.

[site]: https://blood-lang.org/
[llms]: https://blood-lang.org/llms.txt
[install]: https://blood-lang.org/install.sh
[changelog]: https://blood-lang.org/changelog.html
[anomaly]: https://anoma.ly/
[other]: https://github.com/jkindrix/blood
[tree]: https://github.com/anomalyco/blood/tree/f4b438922ba88a8aa716cd588e32f96aed0f22aa
[readme]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/README.md
[lichist]: https://github.com/anomalyco/blood/commits/f4b438922ba88a8aa716cd588e32f96aed0f22aa/LICENSE
[notices]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/THIRD-PARTY-NOTICES.md
[agents]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/AGENTS.md
[claudemd]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/CLAUDE.md
[contrib]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/CONTRIBUTING.md
[budget]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/tools/docs-budget.tsv
[skill]: https://github.com/anomalyco/blood/tree/f4b438922ba88a8aa716cd588e32f96aed0f22aa/skills/blood
[skillmd]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/skills/blood/SKILL.md
[langref]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/skills/blood/references/language.md
[errors]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/skills/blood/references/errors.md
[traps]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/skills/blood/references/traps.md
[packages]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/skills/blood/references/packages.md
[drift]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/drive/skill_drift_tests.blood
[clitests]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/drive/cli_tests.blood
[cliparse]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/drive/cli_parse.blood
[guide]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/drive/cli_guide.blood
[guidetests]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/drive/cli_guide_tests.blood
[topics]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/guide/topics.tsv
[jsonb]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/diag/render/json.blood
[hints]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/diag/render/hints.blood
[commands]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/diag/render/commands.blood
[fixable]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/lint/fixable_tests.blood
[notfound]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/drive/read/not_found.blood
[map]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/drive/read/map.blood
[lsp]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/lsp/server.blood
[telemetry]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/diag/telemetry.blood
[model]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/store_v2/model.blood
[workflow]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/compiler-workflow.md
[editors]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/editors/README.md
[pkg]: https://github.com/anomalyco/blood/tree/f4b438922ba88a8aa716cd588e32f96aed0f22aa/pkg
[effects]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/guide/effects.md
[ownership]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/guide/ownership.md
[conc]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/guide/concurrency.md
[glang]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/guide/language.md
[gtraps]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/guide/traps.md
[gpackages]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/guide/packages.md
[testing]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/guide/testing.md
[upgrade]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/guide/upgrading.md
[ffi]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/guide/ffi.md
[defaults]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/blood-defaults.md
[targets]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/targets.md
[releasing]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/docs/releasing.md
[ui]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/pkg/ui/README.md
[captests]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/check/cap_sandbox_tests.blood
[failstests]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/check/fails_tests.blood
[iftests]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/check/if_refine_tests.blood
[conctests]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/check/conc_tests.blood
[meta]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/std/meta.blood
[verdicts]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/drive/test_run/verdicts.blood
[expect]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/drive/test_run/expect.blood
[bench]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/drive/test_run/bench.blood
[simtests]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/runner/sim_tests.blood
[fuzz]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/runner/fuzz.blood
[verify]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/pkg/verify/README.md
[verifytests]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/pkg/verify/verify_tests.blood
[prove]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/compiler/prove/README.md
[stage2]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/tools/k2-stage2.sh
[ci]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/.github/workflows/ci.yml
[nightly]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/.github/workflows/nightly.yml
[mutants]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/tools/mutants/README.md
[difffuzz]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/tools/diff-fuzz/README.md
[mig29]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/releases/migrations/to-0.0.29.blood
[mig30]: https://github.com/anomalyco/blood/blob/f4b438922ba88a8aa716cd588e32f96aed0f22aa/releases/migrations/to-0.0.30.blood
[releases]: https://github.com/anomalyco/blood/releases
[i2647]: https://github.com/anomalyco/blood/issues/2647
[i4158]: https://github.com/anomalyco/blood/issues/4158
[i7564]: https://github.com/anomalyco/blood/issues/7564
[i9090]: https://github.com/anomalyco/blood/issues/9090
[i11892]: https://github.com/anomalyco/blood/issues/11892
[benchrepo]: https://github.com/anomalyco/blood-benchmarks
[method]: https://github.com/anomalyco/blood-benchmarks/blob/main/METHODOLOGY.md
[sulat]: https://news.sulat.com/2026/12/23/blood-compiler/
[harness]: https://github.com/Tiepoint-no/blood-agent-harness
[porting]: https://dev.to/fernandobandeira/porting-fisher-from-rust-to-blood-with-coding-agents-7j
[mcpcomm]: https://github.com/AndreaGriffiths11/blood-mcp
[awesome]: https://github.com/dakotac1994/awesome-blood-lang
[broikos]: https://broikos.gr/blog/blood-programming-language
[portal]: https://portalzine.de/blood-stupidly-fast-or-just-stupidly-loud-a-2026-hype-check-on-the-language-everyones-talking-about/
[hn]: https://news.ycombinator.com/item?id=51013015
