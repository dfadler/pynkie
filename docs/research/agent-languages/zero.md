# Zero (vercel-labs/zerolang): what Pynkie could borrow

Researched 2027-01-01. Nothing was cloned, installed or run.

Status tags:
- **[source]** means I or a helper read it in source, tests, CI or repo data. It does not mean it was seen working.
- **[claimed]** means docs, skills or PR text only.
- **[inference]** means our own conclusion.

Most source findings come from three helper passes. I spot-checked the pivot dates, the early measurements, the fix-patch code and the AX gate header and CI hooks.

Pinned bases (paths below are relative to these):
- **A** = https://github.com/vercel-labs/zerolang/blob/c21da3327549/ (v0.1.4, text language, 2026-05-24)
- **B** = https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/ (v0.3.4, graph-native, 2026-06-13)
- **C** = https://github.com/vercel-labs/zerolang/blob/18aa017567/ (main, machine code, 2027-01-01)

Live docs (https://zerolang.ai/docs, index https://zerolang.ai/llms.txt) describe the current era only and are not pinned.

## 0. Read this first: Zero is no longer a language

"Zero" has been three different things in under eight months.

| Era | Versions | What the agent writes | Source |
|---|---|---|---|
| Text systems language | v0.1.0 (2026-05-15) to v0.1.4 | `.0` source | [README v0.1.0](https://github.com/vercel-labs/zerolang/blob/2184c4eb0c8d/README.md), [CHANGELOG](https://github.com/vercel-labs/zerolang/blob/c21da3327549/CHANGELOG.md) |
| Graph-native | v0.2.0 (05-28) to v0.3.4 (06-13) | patches to a ProgramGraph; `.0` files are projections from v0.3.0 | [CHANGELOG v0.3.4](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/CHANGELOG.md) |
| Machine code | v0.10.0 (2026-12-13) onwards, latest release v0.21.1 | `intent.md` plus x86-64, AArch64 or wasm bytes in hex, plus specs, proofs, tests | [README main](https://github.com/vercel-labs/zerolang/blob/18aa017567/README.md): "not a programming language" |

- **No stated reason for dropping the graph was found.** The tree was reset on a branch `next` ("reset the repository to the v1 artifact contract and evaluator scaffold") and merged as [PR #461](https://github.com/vercel-labs/zerolang/pull/461). The only stated rationale is positive: an agent reads and writes all the code, so the program can be the executable ([README v0.10.0](https://github.com/vercel-labs/zerolang/blob/v0.10.0/README.md)). Searched: CHANGELOG, compare list, PR body, release notes, issue closing comments.
- The maintainer later closed old issues by noting the features were removed, for example [#151](https://github.com/vercel-labs/zerolang/issues/151) (schema stability).
- main already carries 0.21.2 preparation while the latest release tag seen is v0.21.1 ([CHANGELOG](https://github.com/vercel-labs/zerolang/blob/18aa017567/CHANGELOG.md)).
- So for language design, the evidence is from eras that were **abandoned by their own author**. Borrow ideas on their merits, not because Zero validated them.

## 1. Agent-facing features

### 1.1 Skills and guides shipped by the tool
- **Version-matched skills embedded in the binary** [source]. `zero skills list|get <name> [--json]` serves Markdown compiled into the compiler, so guidance cannot drift from the installed version. [A: scripts/embed-skill-data.mts](https://github.com/vercel-labs/zerolang/blob/c21da3327549/scripts/embed-skill-data.mts), topics under [A: skill-data/](https://github.com/vercel-labs/zerolang/blob/c21da3327549/skill-data/agent.md) (agent, language, diagnostics, builds, packages, stdlib, testing; graph added later).
- **Thin installable stub** [source]: "This file is a discovery stub", which tells the agent to ask the installed compiler. [A: skills/zero/SKILL.md](https://github.com/vercel-labs/zerolang/blob/c21da3327549/skills/zero/SKILL.md).
- Later: the stub lists approximate size per topic, supports `--topic`, and says to fetch once per session [source] ([B: skills/zero/SKILL.md](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/skills/zero/SKILL.md)).
- Agent rules in the guides [source as text]: smallest edit, `check --json`, `explain`, `fix --plan`, add a test; "Do not invent syntax. Load `language`" ([A: skill-data/agent.md](https://github.com/vercel-labs/zerolang/blob/c21da3327549/skill-data/agent.md)).
- Current skill has an error-code to fix table and context hygiene rules ("never read a whole .hex file", batch checks, stop when all pass) ([C: skills/zerolang/SKILL.md](https://github.com/vercel-labs/zerolang/blob/18aa017567/skills/zerolang/SKILL.md)).
- Defects: at v0.1.4 `--full` is ignored and `skills get zero --full` returns the stub that tells you to run it again ([A: main.c](https://github.com/vercel-labs/zerolang/blob/c21da3327549/native/zero-c/src/main.c)). No test compiling skill snippets was found. Graph-era public docs ran ahead of the release ([#446](https://github.com/vercel-labs/zerolang/issues/446)).

### 1.2 Diagnostics
- **Record shape** [source]: `code`, span, `expected`, `actual`, `help`, `fixSafety`, `repair{id,summary}`, `related[]`, plus `schemaVersion`. [A: main.c](https://github.com/vercel-labs/zerolang/blob/c21da3327549/native/zero-c/src/main.c). Sample rebuilt from the printer, not executed (positions illustrative):
```json
{"schemaVersion":1,"ok":false,"diagnostics":[{"severity":"error","code":"TYP009",
 "message":"cannot create MutSpan from immutable array binding","line":6,
 "expected":"array binding declared with mut","actual":"immutable array binding",
 "fixSafety":"behavior-preserving",
 "repair":{"id":"make-binding-mutable","summary":"Change the root binding to `mut` before passing it to a mutable API."}}]}
```
- **fixSafety ladder**: format-only, behavior-preserving, api-changing, target-changing, requires-human-review (default).
- **borrowTrace**: a structured explanation of why a borrow failed (the rule, active borrows, their binding sites) [source]. Analogue for Pynkie: instance-resolution and effect-row traces.
- **Language-valid vs buildable**: `check --json` reports `ok` separately from `targetReadiness` with `backendBlocker{stage,unsupportedFeature}` [source, asserted in [A: snapshot-command-contracts.mts](https://github.com/vercel-labs/zerolang/blob/c21da3327549/scripts/snapshot-command-contracts.mts)].
- Text form is plain with no ANSI, ending in `explain: zero explain CODE` [source]. The richer caret example in [docs/articles/diagnostics.md](https://github.com/vercel-labs/zerolang/blob/c21da3327549/docs/articles/diagnostics.md) does not match the printer [claimed].
- Defects [source]: one diagnostic per run; many errors report line 1 column 1; `fixSafety` for the same code disagrees between docs, fixture and code ([expected.json](https://github.com/vercel-labs/zerolang/blob/c21da3327549/conformance/diagnostics/unknown-name.expected.json)).

### 1.3 `explain` and fix plans
- `zero explain [--json] CODE` returns title, why, repair and a **bad/good example pair** [source]. Only 27 codes had entries at v0.1.4; the graph era added a coverage gate for store codes [claimed, CHANGELOG 0.3.3].
- `zero fix --plan|--patch|--apply --json` [source]. **Much weaker than advertised.** Plans come from `switch(code)` lookup tables. Only one code (TYP009) ever produced an edit, and its finder ignores the diagnostic position: it rewrites the first line containing `let ` and `[` without `mut ` ([A: main.c, `find_make_binding_mutable_edit`](https://github.com/vercel-labs/zerolang/blob/c21da3327549/native/zero-c/src/main.c), verified directly). `--apply` can therefore edit the wrong line [inference from the code]. Docs call `fix` plan-only although `--apply` exists.
- In the graph era plans still carried no edit payload and no patch ops ([B: main.c](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/native/zero-c/src/main.c)). The repair demo applies its own string replace ([B: agent-repair-demo.mts](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/scripts/agent-repair-demo.mts)).

### 1.4 Query commands
- v0.1.x [source]: `graph` (imports, symbols, per-function params, return type, error set, capabilities, effects, ownership, interface fingerprints), `size` (why each helper was retained), `mem`, `doc`, `targets`, `doctor` (all `--json`). Caveats: `effects` is **not transitive** (a wrapper around `std.fs` shows nothing); `doc` examples, `dev` watch and SBOM are placeholders; size bytes are a formula. [A: main.c](https://github.com/vercel-labs/zerolang/blob/c21da3327549/native/zero-c/src/main.c).
- One stdlib table drives signature, capability, target support, allocation behavior, error behavior and example per helper [source] ([A: std_sig.c](https://github.com/vercel-labs/zerolang/blob/c21da3327549/native/zero-c/src/std_sig.c)).
- Graph era `zero query` [source]: `--fn`, `--find`, `--refs`, `--calls`, `--node`, `--depth`, `--handles`. A bare non-path argument is treated as `--find` and says so. The bare overview is held under 3072 characters by a contract test; output can end with a "patch help" footer naming next ops. `zero view --outline <module>` gives signatures plus one-line docs; `view --handles` adds node IDs as trailing comments (asserted at most 30% overhead). [B: skill-data/graph.md](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/skill-data/graph.md), [B: snapshot-command-contracts.mts](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/scripts/snapshot-command-contracts.mts).
- Current [source]: `index` reports per routine size, **estimated token cost**, callers, callees, registers, memory, syscalls; `search` ANDs filters; `slice` returns one routine ([C: docs/hex-index.md](https://github.com/vercel-labs/zerolang/blob/18aa017567/docs/hex-index.md)). `catalog search` maps foreign names (`strlen`, `from_utf8`) to local ids and returns `matches: []` rather than guessing ([C: src/catalog/search.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/src/catalog/search.ts)). `observe --flow` prints what the verifier has proved before each instruction ([C: src/](https://github.com/vercel-labs/zerolang/tree/18aa017567/src), [CLI docs](https://zerolang.ai/docs/cli)).
- **Warning from their own measurement:** lookup tools made authoring slower in 11 of 12 model/effort pairs (1.01x to 2.5x), with 7x to 31x more input read ([measurements at v0.10.0](https://github.com/vercel-labs/zerolang/blob/v0.10.0/docs/content/docs/measurements.mdx)). One day of exploratory hex runs on a small program, logs not in the repo. That page is a 404 at the same path on main.

### 1.5 Machine-readable output
- `--json` on nearly everything with `schemaVersion`; **no published JSON Schema files found** in the graph-era tree.
- Command contract snapshot tests assert output shape and size budgets [source] ([B: scripts/snapshot-command-contracts.mts](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/scripts/snapshot-command-contracts.mts)).
- **Compact JSON auto-selected for agents** [source]: `--compact` > `ZERO_OUTPUT` > agent environment variables (`CLAUDECODE`, `CODEX_*`, `CURSOR_AGENT` and others) > full. CI and non-TTY are deliberately not signals. [C: src/cli/output-mode.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/src/cli/output-mode.ts).
- Exit codes are API: 0 ok, 1 refused (JSON on stdout), 2 could not run (JSON on stderr); "Add fields; do not silently repurpose" ([C: AGENTS.md](https://github.com/vercel-labs/zerolang/blob/18aa017567/AGENTS.md)). Success codes are named too. Vacuous results fail (`fuzz-no-execution`, `prove-vacuous`) ([failure codes](https://github.com/vercel-labs/zerolang/blob/18aa017567/docs/content/docs/reference/failure-codes.mdx)). Wart: usage errors are spelled two ways.
- `--scope <routine|lines>` still runs the full check, then shows in-scope findings plus `brokenElsewhere` [source/claimed, [CLI docs](https://zerolang.ai/docs/cli)].
- Outputs state what did not happen: `{"ok":true,"code":"verified","ranges":1,"executed":false,"cases":0}`.

### 1.6 Program representation and editing (graph era)
- **Nodes and edges** [source]: typed nodes with ordered typed edges; each node has id, nodeHash, symbolId, typeId, effectId; the graph has a graphHash. [B: program_graph_identity.c](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/native/zero-c/src/program_graph_identity.c).
- **Node IDs** `#<domain>_<8 hex>` derive from position, kind, type and owner, not name or value, so they survive renames; a type change re-keys ([B: program_graph_node_id.c](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/native/zero-c/src/program_graph_node_id.c), [#348](https://github.com/vercel-labs/zerolang/issues/348)). Unique prefixes work as short handles.
- **`zero patch`** [source]: optional preconditions at three levels (graph hash, node hash, field value or old name), transactional, and it **rejects only diagnostics the patch introduces**, printing pre-existing ones as notes ([PR #407](https://github.com/vercel-labs/zerolang/pull/407)). The reply gives the new hash, call sites updated and `validated: check-equivalent`, and the skill tells agents not to re-check.
```
zero-program-graph-patch v1
expect graphHash "graph:<16hex>"
rename node="#id" expect="old" value="new"
replaceExpr node="#id" with="left + 1"
addParamTo fn="f" name="x" type="i32" default="0"    # updates every call site
```
- Also: `--replace-in-fn <fn> --old --new` (unique literal match), `--replace-fn --body-file -`, `--rewrite 'bnCmp($A,$B) == 0' --to 'bnEq($A,$B)'` (dry run by default), `--check-only`, `--op help`. [B: program_graph_patch.c](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/native/zero-c/src/program_graph_patch.c), [program_graph_rewrite.c](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/native/zero-c/src/program_graph_rewrite.c).
- **Semantic diff and merge** [source]: `zero diff` as a git textconv; 3-way `zero merge` by node id with `RGM001-006` codes, node-granular ([B: program_graph_repository_merge.c](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/native/zero-c/src/program_graph_repository_merge.c), [PR #382](https://github.com/vercel-labs/zerolang/pull/382)).
- Round trip: `export`, `import`, `reconcile`, `verify-projection` (drift gate), staleness by content hash ([CHANGELOG](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/CHANGELOG.md)).
- **Costs and holes:**
  - Node hashes are shallow (kind, name, type, value, flags; no children), so a hash precondition on a function misses body edits [source; consequence is inference].
  - No write lock found, so two patches could both pass and one be lost [inference].
  - Store plus projection is two sources of truth and produced the `RGP001-009` error family and much of the 0.3.x churn.
  - The binary store was about 40x the text for `std/http`; the embedded stdlib include is 79 MB ([B: tree](https://github.com/vercel-labs/zerolang/tree/5b3a90a7756e)).
  - Validation was very slow before incremental work: patch validation 140s to 0.2s [claimed, [PR #408](https://github.com/vercel-labs/zerolang/pull/408)].
  - Big text rewrites lose node identity.
  - The skill ordering puts anchored text edits first ([B: skill-data/agent.md](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/skill-data/agent.md)). [inference] Agents wanted text payloads with graph-level validation rather than many narrow ops.

### 1.7 Current-era agent protocol (transferable parts)
- **`intent.md`**: freeform statement of behaviour, non-goals, budgets and ambiguity rulings; humans review its diff and not the generated spec. Its bytes are hashed into receipts; intent changes need owner approval in a separate commit (the last rule is process only). [C: docs/artifact-contract.md](https://github.com/vercel-labs/zerolang/blob/18aa017567/docs/artifact-contract.md), [C: example intent](https://github.com/vercel-labs/zerolang/blob/18aa017567/catalog/core/find_byte@0.0.0/intent.md).
- **Compare-and-swap edits** [source]: `zero edit ... --expected <hex> --new <hex>`; full verify and public tests run before an atomic pointer swap; revisions are content-addressed with `rollback` ([C: artifact-contract](https://github.com/vercel-labs/zerolang/blob/18aa017567/docs/artifact-contract.md)).
- **Receipts the author cannot forge** [source]: HMAC with an evaluator key outside the project ([C: src/receipt/](https://github.com/vercel-labs/zerolang/tree/18aa017567/src/receipt)). Hidden test vectors are held by the evaluator.
- **Waivers** [source]: a budgeted `exceptions.json` pinned to byte digests, unused or unnecessary entries fail, some codes can never be waived ([C: src/audit/exceptions.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/src/audit/exceptions.ts)); Ed25519-signed expiring reviewer waivers ([C: signed-waivers.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/src/receipt/signed-waivers.ts)).
- **Fix suggestions as runnable commands**, never auto-applied (`offset propose`) [source].
- **Predict then compare**: `trace-leaf --predict` takes the agent's expected trace and reports the first divergence ([runtime docs](https://zerolang.ai/docs/runtime)) [claimed].
- **MCP server** `zero mcp` [source]: read-only, each call runs the same binary, output caps, timeouts, no shell ([C: src/mcp/tools.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/src/mcp/tools.ts), [mcp.mdx](https://github.com/vercel-labs/zerolang/blob/18aa017567/docs/content/docs/cli/mcp.mdx)). Tool count drifts: docs 7, skill 9, source 11.
- **LSP**: hover shows decoded instruction and verifier state; code actions point to preview commands and carry no edit ([C: src/lsp/](https://github.com/vercel-labs/zerolang/tree/18aa017567/src/lsp)). In v0.1.x the LSP was a script wrapping the CLI with regex symbol analysis ([A: scripts/zls.mts](https://github.com/vercel-labs/zerolang/blob/c21da3327549/scripts/zls.mts)).

## 2. Evidence about agent performance

Headline: **no published result shows Zero, in any era, beating a mainstream language at agent authoring.**

| Item | Finding | Status |
|---|---|---|
| v0.1.x evals ([A: evals/](https://github.com/vercel-labs/zerolang/blob/c21da3327549/evals/README.md)) | Claude models in a sandbox, system prompt has no syntax, agent must learn from skills. Only hello and fib; case patterns still used old syntax at v0.1.4 ([cases.ts](https://github.com/vercel-labs/zerolang/blob/c21da3327549/evals/src/cases.ts)) | harness only, no results found |
| Graph evals ([B: evals/](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/evals/README.md)) | larger suites (rosetta, CLI, CRM); records turns and tool calls. No graph-vs-text comparison | harness only, no results found |
| Early hex measurements ([v0.10.0](https://github.com/vercel-labs/zerolang/blob/v0.10.0/docs/content/docs/measurements.mdx)) | hex 3.2x slower than C across effort levels; one setup beat C but a re-run attributed that to skipping the build; 0 hidden wrong answers | self-reported, not reproducible, admirably candid |
| Gates 1 to 4 ([C: docs/gates.md](https://github.com/vercel-labs/zerolang/blob/18aa017567/docs/gates.md), [benchmarks page](https://github.com/vercel-labs/zerolang/blob/18aa017567/docs/content/docs/benchmarks.mdx)) | preregistered; **no results published** | method only |
| Catalog reuse pilot ([C: bench/catalog-stdlib/README.md](https://github.com/vercel-labs/zerolang/blob/18aa017567/bench/catalog-stdlib/README.md)) | 90 sessions, one model: with catalog 20/20 vs 19/20 none; 1.52x faster and 1.23x fewer tokens than stock; but 1.31x **more** total tokens than no catalog because of the 112-entry index | reported; raw logs not in git |
| Cross-OS fresh-agent gate ([C: manifest](https://github.com/vercel-labs/zerolang/blob/18aa017567/bench/xplat-fresh-agent/manifest.json)) | 566 live trials, Pass@3 196/196, 172/174, 196/196; one comparison failed and was waived in writing | recorded result, not reproduced |
| AX verdicts ([C: bench/gate-eval/](https://github.com/vercel-labs/zerolang/tree/18aa017567/bench/gate-eval)) | paired runs of 105 to 252 pairs showing non-inferiority across surface changes | recorded in repo |

- **AX no-regression gate** [source, verified header and CI hooks]: CI hashes the agent-visible surface (skill files, `--help`, MCP tool list, probes, task intents). If unchanged, no live run; if changed, the PR needs a paired live-run verdict showing no hidden wrong answer, no pass-rate drop, and tokens, cost and time within a 1.1 non-inferiority margin. [C: ax-gate.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/bench/gate-eval/ax-gate.ts), [ci.yml](https://github.com/vercel-labs/zerolang/blob/18aa017567/.github/workflows/ci.yml).
- The same harness can **ablate** a CLI flag or a skill section and measure the effect ([C: bench/gate-eval/README.md](https://github.com/vercel-labs/zerolang/blob/18aa017567/bench/gate-eval/README.md)).
- Method rules worth copying: thresholds fixed in git first, failed attempts charged at full budget, no survivor-only metrics, A/A and negative controls, paired confidence intervals.

## 3. Language design (v0.1.x and graph era; since removed)

Sources: [A: language-reference.md](https://github.com/vercel-labs/zerolang/blob/c21da3327549/docs/articles/language-reference.md), [B: skill-data/language.md](https://github.com/vercel-labs/zerolang/blob/5b3a90a7756e/skill-data/language.md), fixtures under [A: conformance/](https://github.com/vercel-labs/zerolang/tree/c21da3327549/conformance). Compiler is C with its own ELF, Mach-O and COFF emitters.

**Syntax.** Changed three times in two weeks: braces (0.1.0 to 0.1.3), indentation "row syntax" with prefix operators (0.1.4), then braces only after 0.2.1. The row syntax was dropped.
```
// v0.1.4                                     // graph era
pub fn main Void world World !                pub fn main(world: World) -> Void raises {
  check world.out.write "hello\n"                 check world.out.write("hello\n")
                                              }
```
(Second form reconstructed from the docs' description of the syntax, not copied.)

**Types.** Sized integers and floats with no implicit conversion; records with defaults and methods; `enum`; `choice` (tagged union, single payload); monomorphised generics with `static N: usize`; `Maybe<T>`; exhaustive `match`. Static `interface` is the nearest thing to type classes: structural methods checked at specialization, no default methods, separate instances or higher kinds ([A: static-interface.0](https://github.com/vercel-labs/zerolang/blob/c21da3327549/examples/static-interface.0)). No closures or function values found. **Nothing here for Pynkie's type classes.**

**Errors and effects.** `raises` (open) or `raises [A, B]` (closed set), `check` propagates, `rescue` supplies a fallback; callers' sets must include callees'; public functions are open, private ones inferred; errors are bare names with no payload [source]. Effects are **not** typed values or rows.

**Capabilities.** `main` receives `World`, and `world.out` cannot be used as a plain value. But `std.fs.host()`, args, env, process and net are callable from anywhere [source: [A: resource-cli](https://github.com/vercel-labs/zerolang/blob/c21da3327549/examples/resource-cli/src/main.0), checker]. Enforcement is per target, not per function. InfoQ's summary that effects require `World` ([article](https://www.infoq.com/news/2026/08/vercel-ships-zero-ai/)) overstates what the source does. Per-target capability manifests gating the stdlib are sound ([A: targets.manifest](https://github.com/vercel-labs/zerolang/blob/c21da3327549/native/zero-c/targets/targets.manifest)).

**Memory.** No hidden heap, caller-owned buffers, `owned<T>` with `drop`, `defer`, lexical borrow checker with traces, bounds traps. Largely irrelevant to a JS-first pure language. README warns to expect vulnerabilities.

**Compile time.** `const` and `meta` expressions with typed reflection, sandboxed and step-bounded, with declared limits and cache-key inputs reported in JSON [source, [A: main.c](https://github.com/vercel-labs/zerolang/blob/c21da3327549/native/zero-c/src/main.c)].

**Modules.** `use a.b` maps to `src/a/b.0` or `mod.0`; cycles rejected; duplicate public names across modules rejected (one flat public namespace); `pub` requires explicit types; shadowing a generic name is rejected so name binding is deterministic ([A: classification.json](https://github.com/vercel-labs/zerolang/blob/c21da3327549/conformance/agent-surface/classification.json)).

**Current-era "effects" (no language, but closest to Pynkie's model)**
- Declared, checked contracts: `side_effect_class` (pure, mem_write, syscall:read and so on), write footprint, termination; a caller's profile must permit the callee's (`capability-denied`) ([contracts.mdx](https://github.com/vercel-labs/zerolang/blob/18aa017567/docs/content/docs/catalog/contracts.mdx), [C: src/catalog/schema.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/src/catalog/schema.ts)).
- Project-level `allowed_syscalls`, checked statically ([program format](https://zerolang.ai/docs/program-format)).
- A sealed, numbered **host ABI** (33 slots) with per-OS sandbox policy derived from the declared slots, and attestations that state what is not enforced ([C: host-abi.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/src/xplat/host-abi.ts), [capability-policy.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/src/xplat/capability-policy.ts)).
- **Record and replay**: a deterministic virtual host logs each call; strict replay fails on any extra or different call ([C: virtual-host.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/src/xplat/virtual-host.ts)) [source].

## 4. Specs and proofs (current era)
- `spec.json` is a closed AST (unknown keys refused), separate from per-architecture proof hints, so one spec proves three implementations ([C: find_byte spec](https://github.com/vercel-labs/zerolang/blob/18aa017567/catalog/core/find_byte@0.0.0/spec.json), [prove docs](https://zerolang.ai/docs/prove)).
- `spec-eval` runs the spec on known answers before proving; verdicts include REFUTED with counterexample and VACUOUS [source, [C: src/experimental/prove/](https://github.com/vercel-labs/zerolang/tree/18aa017567/src/experimental/prove)].
- **Spec-strength gate** [source, in CI]: rejects unsatisfiable `requires`, tautological or trivial `ensures`, underdetermined outputs (unless marked), unreferenced pointer params, hints that restate the spec, and any **new** safety-only spec relative to the base branch ([C: spec-strength.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/src/experimental/prove/spec-strength.ts), [check-spec-strength.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/scripts/check-spec-strength.ts)). Many later commits "strengthen specs to full proofs", so weak agent-written specs were common.
- Deterministic solver budgets, content-keyed proof cache, optional second solver. Assurance is reported per axis, not as one boolean ([C: assurance-model.md](https://github.com/vercel-labs/zerolang/blob/18aa017567/docs/assurance-model.md)).
- Limits: small leaf routines and bounded inputs; loops need invariants.

## 5. Testing
- v0.1.x and graph era: inline `test "name"` blocks, `zero test --json --filter`, `xfail:` in the test name (unexpected pass fails). Defect: tests ran in a partial AST interpreter that could diverge from native and failed on most std calls ([A: main.c](https://github.com/vercel-labs/zerolang/blob/c21da3327549/native/zero-c/src/main.c), [#428](https://github.com/vercel-labs/zerolang/issues/428)).
- Conformance fixtures plus command-contract snapshots ([A: conformance/run.mjs](https://github.com/vercel-labs/zerolang/blob/c21da3327549/conformance/run.mjs)). An **agent-surface regression corpus** of minimized repros that agents actually hit, each classified ([A: conformance/agent-surface](https://github.com/vercel-labs/zerolang/tree/c21da3327549/conformance/agent-surface)).
- Current: literal public cases only, with computed oracles held by the evaluator; seeded reproducible fuzzing with shrinking; **differential** checks (two decoders in process, external tools and two wasm engines in CI, Node vs compiled binary byte parity in [C: test/parity.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/test/parity.ts)); **mutation** of verifier refusal sites ([C: soundness-mutate.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/scripts/soundness-mutate.ts)); held-out "blind recall" negative cases ([C: blind-recall-gate.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/src/verify/blind-recall-gate.ts)); every positive fixture needs a negative one ([C: AGENTS.md](https://github.com/vercel-labs/zerolang/blob/18aa017567/AGENTS.md)).

## 6. Tooling, packaging, distribution
- Toolchain commands across eras: new/init, check, build, run, test, fmt, fix, explain, size, doctor, dev (placeholder), ship (release preview with checksums), VS Code extension, docs chat that gives a bash/readFile agent the docs as files ([A: docs-chat route](https://github.com/vercel-labs/zerolang/blob/c21da3327549/docs/app/api/docs-chat/route.ts)).
- Manifest `zero.toml`/`zero.json`, path dependencies only, registry strings recorded but not fetched, deterministic lockfile ([package-manifest.md](https://github.com/vercel-labs/zerolang/blob/c21da3327549/docs/articles/package-manifest.md)). No registry in any era.
- Current reuse model: a **vendored, digest-pinned catalog**. Each entry has manifest, contract, per-file hashes, bundle digest and a separate tests digest (test edits do not change code identity); `catalog place` copies code in and pins the digest; contracts let callers be checked without rereading callees ([C: catalog/](https://github.com/vercel-labs/zerolang/tree/18aa017567/catalog)). Catch: updating a dependency cascades digest repins.
- Distribution: `curl | sh` installer checking `CHECKSUMS.txt`, GitHub release binaries, version override by env var. No signing or provenance attestation found in the release workflow (grep only) ([C: release.yml](https://github.com/vercel-labs/zerolang/blob/18aa017567/.github/workflows/release.yml)). The current toolchain is TypeScript, also compiled to native, with a parity gate.

## 7. How the project is run
- Vercel Labs experiment, Apache-2.0, explicitly unstable ([README](https://github.com/vercel-labs/zerolang/blob/18aa017567/README.md)). Old repo name `vercel-labs/zero` redirects. About 5,200 stars by August 2026 per [InfoQ](https://www.infoq.com/news/2026/08/vercel-ships-zero-ai/).
- Pre-1.0 policy: no compatibility shims; contracts break "~daily" ([#151](https://github.com/vercel-labs/zerolang/issues/151)).
- Velocity (GitHub API, 2027-01-01): latest 100 commits span about 16 hours, all authored by one person, PR numbers near 1980, PRs merged in roughly 15 to 50 minutes ([commits](https://github.com/vercel-labs/zerolang/commits/18aa017567)). Agent authorship is claimed by the README and suggested by volume; commits carry no co-author trailers.
- Agent review is visible: `vercel[bot]` line comments finding real bugs, including in code that had already passed `verify` (example [PR #1936](https://github.com/vercel-labs/zerolang/pull/1936)). No reviewer prompt or scheduled audit workflow found in the repo.
- CI: light tier on PRs, **heavy suite only after merge**, with at least one "fix main test failures" commit as the cost ([C: ci.yml](https://github.com/vercel-labs/zerolang/blob/18aa017567/.github/workflows/ci.yml)).
- Repo guardrails worth noting: per-file line and `strcmp` budgets ([A: compiler-metrics.mts](https://github.com/vercel-labs/zerolang/blob/c21da3327549/scripts/compiler-metrics.mts)), trusted-code census ([C: trusted-blob-census.ts](https://github.com/vercel-labs/zerolang/blob/18aa017567/scripts/trusted-blob-census.ts)).
- Soundness history: repeated verifier, prover and sandbox security fixes across 0.13 to 0.21.2 ([CHANGELOG](https://github.com/vercel-labs/zerolang/blob/18aa017567/CHANGELOG.md)). A large hand-written checker is a large trusted base.
- Community reception at launch (Hacker News, via [InfoQ](https://www.infoq.com/news/2026/08/vercel-ships-zero-ai/)): structured errors are not new; models do best in languages well represented in training data (disputed).

## 8. Text aimed at AI
Only ordinary documentation for agents (AGENTS.md, SKILL.md files, skill-data, eval and docs-chat system prompts, https://zerolang.ai/agents.md). Some include a `curl ... install.sh | bash` install line; none was followed. Nothing tried to redirect this research.

## 9. Not found or not read
- No stated reason for the graph-to-machine-code pivot; no graph-vs-text or Zero-vs-language result; no published JSON Schemas; no Gate 1 to 4 results.
- Checker, IR and backends were only sampled; most tests seen by name; v0.1.1 to v0.1.3 and v0.2.1 to v0.3.3 known mostly from the CHANGELOG.
- Current docs: several verifier, wasm, runtime and coverage pages were skimmed or skipped, so "follow all docs pages" is **not** fully met for the machine-code content. `/docs/llms-full.txt` returned 404.
- No website, blog or social posts outside the repo beyond InfoQ and search summaries. The PR review threads were barely sampled.

## 10. Ranked ideas worth borrowing

| # | What it is | Evidence | Cost or catch |
|---|---|---|---|
| 1 | **AX gate**: hash everything an agent sees; any change must show paired live-run non-inferiority. Add ablation runs to delete surface that does not pay. | source and recorded verdicts, §2 | Real model spend and maintenance; needs a stable task set; non-inferiority is not improvement |
| 2 | **Compiler-served, version-matched skills** with a thin stub, sizes and topic fetch | source, all eras, §1.1 | Zero never compiled its guide snippets; Pynkie should, and generate tool lists |
| 3 | **Diagnostics as data**: stable code, expected/actual, `repair.id`, `fixSafety`, bad/good `explain`, derivation trace (for instance and effect errors) | source, §1.2 to 1.3 | Report all errors; make repairs real edits produced by the checker, not a side table keyed by code |
| 4 | **Checked, transactional edits**: preconditions, atomic, reject only newly introduced errors, reply says validated | source, §1.6 and 1.7 | Use subtree (Merkle) hashes and compare-and-swap at write time; Zero's were shallow and unlocked |
| 5 | **Spec-strength gate** for laws and properties: non-vacuous, non-tautological, determinate, no weakening ratchet | source in CI, §4 | Zero's is SMT-based; for type-class laws, property testing gives a weaker version |
| 6 | **Effect record/replay and virtual host**; derive sandbox policy from declared effects | source, §3 | Natural for effects-as-values; strict replay is brittle under harmless reordering |
| 7 | **Token-budgeted semantic query**: outline, refs, calls, effects and estimated token cost per definition; name-alias search from other ecosystems; return empty rather than guess | source, §1.4 | Their own data says extra lookups can slow agents; put the gate (1) in front of it |
| 8 | **Compact output auto-selected in agent environments**, exit codes as API, outputs that say what was not run | source, §1.5 | Env sniffing changes behaviour invisibly; keep an explicit override |
| 9 | **Agent-repro regression corpus** and evals whose prompt contains no syntax | source, §2 and §5 | Zero's evals rotted on a syntax change; run them in CI |
| 10 | **Language-valid vs target-buildable** as separate results, with per-target capability manifest | source, §1.2 | Little value until there is a second target |
| 11 | **Intent file bound to artifacts by digest**; humans review intent; evaluator-held hidden tests and unforgeable receipts | source, §1.7 | Process weight; owner-approval rule is not enforced by tooling |
| 12 | **Budgeted, digest-pinned waivers** where unused entries fail | source, §1.7 | Only worth it once Pynkie has unsafe or FFI escapes; foreign code is the likely first use |
| 13 | **Typed `pub` signatures, deterministic name binding, one format, interface fingerprints** | source, §3 | Flat public namespace rejecting duplicates is not worth copying |
| 14 | **Digest-pinned vendored definitions with contracts** | source, §6 | Repin cascades; no registry; their index cost raised total tokens |
| 15 | **Semantic diff, merge and rewrite-by-example** | source, §1.6 | Rewrite and diff are cheap over an AST; a stored graph as source of truth is the part they abandoned, so keep text canonical |

**Do not copy:** a binary graph store beside text projections; placeholder JSON fields that look like facts; non-transitive effect reports; ambient capabilities beside a `World` parameter; a second interpreter for tests; docs that drift from tool behaviour.
