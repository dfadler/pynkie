# What is known about tool features and coding agents

Written 2027-01-01 for the briefs in this folder. No experiment was run. Published numbers were read through a page summariser (WebFetch), not checked against PDFs by hand. Confirm a number before quoting it outside this folder.

## 1. Short answer

- **Best supported:** running the compiler or tests in a loop, and putting the missing information in the feedback (the location, what was expected, why, the next step).
- **Supported for unfamiliar code:** giving documentation for libraries or languages the model knows poorly.
- **Mixed:** language servers, debuggers, persistent interpreters. The sign changes with model and task.
- **Not found:** any measurement of effect or capability signatures read by an agent, check latency, change reports, freshness waits or stale-fact queries.
- **Pynkie's own runs:** no benefit from annotated views, but they could not have shown one on the second round (section 3).

"Not found" means these searches found nothing, not that nothing exists.

## 2. Published evidence

### Feedback and diagnostics

| Result | Numbers | Limits | Source |
|---|---|---|---|
| Feedback content mattered, JSON format did not | 14/50 to 36/50 and 8/50 to 29/50 with expected alternatives added; JSON against prose with the same values +2 (CI -8 to 12) and 0 points | text games, not code; two small models; n=50 | https://arxiv.org/html/2607.14167v1 |
| Rust compile repair improves with each added part of the prompt | 10.7% basic, 24.1% line prefixes, 58.2% with the code section, 73.7% with the error explanation | GPT-3.5, 270 micro-benchmarks, parts added cumulatively | https://arxiv.org/html/2308.05177 |
| A next step the agent cannot do hurts; naming the call to make helps | expired credentials: 82% recovery with the cause alone, 45% with a terminal command added; rate limit: 6% "wait before retrying", 88% naming the call | tool errors, not compiler errors; 168 scenarios | https://arxiv.org/html/2609.35381 |
| Rejecting a bad edit with a lint message helps | SWE-bench Lite 15.0% to 18.0% | GPT-4 Turbo, one harness | https://arxiv.org/html/2405.15793v3 |
| Same ablation: the interface matters | summarised search 18.0% against iterative 12.0%; 100-line viewer 18.0% against full file 12.7% | as above | same |
| Which feedback helps depends on difficulty | hard problems: tests written by another model +20.4%, human hints +5.3%; there, independent sampling beat every feedback method | 40 problems, Python | https://arxiv.org/html/2612.02313 |

### Interactive execution (REPL)

| Result | Numbers | Limits | Source |
|---|---|---|---|
| Keeping state between code cells, mixed by model | GPT-5.4 71.5% to 80.0%; Claude Sonnet 4.6 83.9% to 80.6%; trajectory tokens fell by more than half for both | simulated API tasks, not programming; 3 runs; no formal test; the paper's ablation says several gains are within run variation | https://arxiv.org/html/2611.01446 |
| A debugger (pdb), mixed | SWE-bench Lite: o1-preview 10.7% to 30.2%, Claude 3.7 Sonnet 37.2% to 48.4%, GPT-4o 19.1% to 17.2%; little change on Aider | a debugger is not a REPL; 3 runs | https://arxiv.org/html/2503.21557 |
| Extra interpreter calls help only agents that already use feedback | Opus 4.6 rose with the cap; Haiku 4.5 stayed near the floor | esoteric languages | https://arxiv.org/html/2606.10933v1 |

None compares a persistent language REPL with running files, which is the REPL brief's question.

### Language servers and richer queries

| Result | Numbers | Limits | Source |
|---|---|---|---|
| LSP mostly did not save tokens; helped precision where grep is noisy | tokens to success +6% Opus, +118% Sonnet, -26% Haiku; reference F1 0.451 to 0.697 on the noisy repo, 0 change on the clean one; forcing semantic tools first cost 11 points of success; edit pass@1 0.83 grep, 0.58 grep+LSP | 5-6 tasks, 2-3 rollouts, no significance tests | https://arxiv.org/html/2608.13568 |
| LSP tools, small gain | SWE-bench Verified 68.4% to 70.4% and 66.2% to 67.6%, 3-5 fewer turns | run count and n not reported in the part read | https://arxiv.org/html/2602.03411 |
| LSP in Claude Code used more tokens | 117k against 108k | **search excerpt only**; page would not load; one retrieval task | https://www.preprints.org/manuscript/202510.0924 |
| Type definitions in context help completion in a low-data language | Hazel with GPT-4: headers and types about 3x; error rounds alone did nothing; smaller gains in TypeScript (headers 1.5x) | 5 sketches, old models; the paper's trial count does not add up | https://arxiv.org/html/2409.00921 |

### Documentation and teaching

| Result | Numbers | Limits | Source |
|---|---|---|---|
| Retrieved docs help for less common libraries, mostly through examples | 83% to 220% relative gain | 4 Python libraries | https://arxiv.org/abs/2503.15231 |
| Docs help with changed APIs but do not close the gap | executable rate about 42.6% to 66.4% (that figure also uses larger models) | abstract | https://arxiv.org/abs/2604.09515 |
| In a low-resource language, a short syntax reference and a compiler loop beat doc retrieval | Cangjie, GPT-5: direct 4.8%, retrieval over docs 26.2%, 2,146-token syntax reference 50.4%, agent with compiler 66.9% | one language, single samples; the agent arm costs about 400k-600k tokens a task | https://arxiv.org/html/2603.14501v2 |
| A helper library helped more than written advice | Sonnet 4.6 12 to 64 of 80 with a library, 12 with text | 2 esoteric languages | https://arxiv.org/html/2606.10933v1 |
| Repository context files did not raise success and cost more | success -0.5 to +2.4 points, none significant against no file; cost about +20% | Python; orientation files, not language guides | https://arxiv.org/html/2602.11988v3 |

No controlled measurement of `llms.txt` or of docs inside diagnostics on task success was found.

### Types, effects and capabilities

| Result | Numbers | Limits | Source |
|---|---|---|---|
| A type checker constraining the decoder | compile errors cut by more than half, TypeScript | acts on the model's sampler, which Pynkie's users do not control | https://arxiv.org/abs/2504.09246 |
| Capability-typed Scala as the agent's action language: a safety gain | attacks blocked: Sonnet 4.6 98.5% to 100%, MiniMax 91.6% to 100% (131 trials) | about isolating secrets; task success moved -1.7 to +3.7 points against tool calling, and capability checking was not ablated for success | https://arxiv.org/html/2603.00991v2 |

## 3. Pynkie's own experiments

| Experiment | Shows | Does not show |
|---|---|---|
| [Agent guide](../../prototypes/agent-guide-experiment/README.md), 8 runs a round | from a one-page guide, agents wrote five programs without TypeScript constructs (ADR 0007) | correctness (nothing compiled); that the guide beats another form |
| Agent view round 1 (`origin/prototype/agent-view-experiment`, `docs/prototypes/agent-view-experiment/README.md`), 16 runs | marked guesses 56 base, 54 view; one copied annotation | a difference either way: one run per cell, most guesses about things no annotation states |
| Round 2 (`round-2/README.md`), 16 runs | 96 of 96 in both arms; agents tracked failures and services across four functions unaided | anything about benefit: every arm hit the ceiling |

Faults to fix in the next run: ceiling; one run per cell; subagents with their own system prompt; model not confirmed (round 1 of the guide run); hand-made tool output; one grader.

## 4. Harness for every experiment below

- **Calls:** `claude -p --bare --system-prompt-file ... --output-format json --max-budget-usd ...` (flags from `claude --help`, version 2.1.348). `--bare` skips LSP, auto-memory and keychain reads, so it needs an API key. Record the model id, turns and tokens from the output. Repeat on a second vendor before claiming a result about agents in general.
- **Tool arms:** one MCP or shell tool per arm, nothing else differing. Log every call. A feature the agent never calls is a result (2608.13568 saw 0 LSP calls).
- **Before the compiler exists:** two stand-ins, run now.
  1. *Typed proxy:* TypeScript with `tsc` and a test runner, over a generated codebase with invented names so memory cannot answer. Tests feedback form, latency, REPL, LSP, change reports. Needs Node, TypeScript and `typescript-language-server`, installed with permission if absent.
  2. *Scripted tool:* precomputed answers per file hash, written by hand and checked by a second model. Only for read-and-answer tasks; an unknown state fails the run.
- **After the first slice (issue 40):** rerun the survivors on Pynkie.
- **Calibration first:** pilot the control arm and keep tasks it solves 30-70% of the time. Drop the rest before seeing the treatment.
- **Size:** runs per arm for 80% power at alpha 0.05, control 50%: +10 points 388, +15 170, +20 93, +25 58 (two-proportion normal approximation, computed 2027-01-01). Default: 30 tasks x 4 runs = 120 per arm, paired by task, which detects roughly +18.
- **Analysis:** success by hidden tests; Cochran-Mantel-Haenszel stratified by task; tokens and turns by paired permutation. Write the threshold down before running. Report cost per solved task.
- **Grading:** executable tests, never a model reading the output.

## 5. One experiment per claim

"Proxy", "scripted" and "Pynkie" say where it can run first. "Keep if" is the bar for the *agent* argument only. A feature that fails it may still be right for people, and the response to a failure is to change its shape and rerun.

| # | Claim the briefs rest on | Where | Arms | Tasks and measure | Keep if | Evidence today |
|---|---|---|---|---|---|---|
| 1 | A REPL or session beats one-shot (repl, shared 5.6) | proxy, then Pynkie | `check`+`run`; one-shot eval; persistent session with `fork`/`promote` | debug a wrong result across modules with slow setup; success, tokens, wrong answers from stale session state | +15 points or -20% tokens over one-shot eval | mixed |
| 2 | Session replies let an agent recover lost context and dead sessions (repl) | proxy | bare output; replies with entry id, bindings, revision, `session dead` | truncate history mid-task, or kill the session; rate of reporting success without validation | fewer unvalidated successes | anecdote only |
| 3 | Diagnostics carrying expected value and next step, and docs, help (ADR 0007, docs 6.12) | scripted, proxy | message only; +expected and location; +explanation and passing example; +applicable fix. Separate factor: JSON or prose | repair corpus of one-fault programs, including wrong-next-step controls; fixed within k rounds | content arm +10; JSON stays for tooling whatever the factor shows | content yes, JSON no |
| 4 | Richer queries and context packs help (editor P7, ADR 0007 holes) | scripted, proxy | grep and read; + type, references, instances; + `context --budget N`; pack pushed without asking | multi-file edits with misleading names at two noise levels; success, tokens, call counts | success up, or tokens down at equal success, and the tool gets called | mixed |
| 5 | A hole report and passing examples help fill a hole (editor P6, playground, repl P7, bundlers P3) | scripted | signature only; + expected type, services, failures, fitting values; + live values; + examples that judge | holes in an invented library; hidden-test pass | +15 over signature only | types help completion (Hazel) |
| 6 | Version-exact `pynkie query` docs beat guide-only or dumps (docs) | proxy with an invented library | nothing; `llms.txt` dump; query tool; query tool plus examples in results. Plant a renamed API against a stale guide | use a package from docs alone; guesses, compile errors, success, tokens | query at least matches the dump at lower tokens | retrieval helps; delivery form unmeasured |
| 7 | Measured documentation finds bad symbols (docs) | proxy | plant five doc defects among good symbols | does per-symbol guess and error rate rank the planted ones top; repeat for rank stability | 4 of 5 in the top 10 | none |
| 8 | One habit table, `@formerly` and tombstones fix stale memory (docs, shared 5.5) | scripted | plain "unknown name"; with replacement | tasks whose prompt carries the old API; rounds to repair, reversions to the old name | fewer rounds | docs insufficient alone for changed APIs |
| 9 | An agent cannot tell an edit took; `await-update`, `--until=clean` and hash freshness fix it (watch, bundlers P2) | proxy | scraped watch log; bounded wait naming the revision; + hash in the reply | edit-run tasks with injected rebuild delay; stale-green reads, false success claims, waits | stale reads to zero and no more turns | none |
| 10 | Check latency affects success (watch) | proxy | same `tsc` output delayed 0, 1, 10, 60 s, with and without a wall-clock limit | success, number of checks per edit, edits per check | sets the latency budget; without a limit, expect no effect on success and report wall time | none |
| 11 | A change report helps an agent (shared 5.1, watch B, C, G; editor P1) | proxy | full diagnostics after writing; introduced and fixed only; + signature and affected tests; speculative (no write) | refactors that break distant callers; success, tokens, regressions left behind | fewer regressions or -20% tokens | none |
| 12 | A human reviews better from capability and effect diffs (bundlers P5, editor P2) | humans | text diff; text diff + capability diff | patches, some adding hidden network or trust use; detection rate and time. At least 12 reviewers, counterbalanced | detection up | none; cannot be simulated by a model reviewer |
| 13 | `--deny-new` stops an agent widening capability (shared 5.2) | Pynkie (proxy: lint on imports) | instruction only; enforced check | tasks tempting a new network call; violations, escapes through foreign code, task success | violations near zero without losing success; count escapes, it is a guard and not a sandbox | capability isolation blocks attacks (2603.00991) |
| 14 | A stale-memory query beats rereading (shared 5.4, watch D9) | scripted | reread at will; `changed-since <context-id>` | files changed by a second actor mid-task; errors from stale facts, tokens | fewer stale errors at fewer tokens | none |
| 15 | One bundle lets an agent's bug report reproduce (shared 5.3, playground) | proxy | free-text report; link or directory with pins and claim | second agent or person reproduces 30 planted bugs; reproduction rate | +20 points | none |
| 16 | Replay traces help debugging (watch G, repl recordings) | proxy | tests only; + effect trace with values hidden; + values on request | bugs in effect order or data; success, tokens, secrets that reach the transcript | success up, zero secrets | none for agents |
| 17 | Effect and service signatures help agents change code (types in ADR 0006, used by P5, holes) | scripted first | inferred signatures hidden; written in source; on query | round 2 tasks made harder: 10 or more modules, failures added far from the asked function, invented names, until control is under 70% | +10 points | null at ceiling here |
| 18 | `query continuations` for constrained decoding cuts errors (playground, later) | offline, open-weight model | free; constrained | compile rate and test pass; needs model weights downloaded, with permission | pass rate up, not only compile rate | TypeScript only |
| 19 | A conformance suite makes agent-maintained adapters safe (bundlers) | proxy | agent edits an adapter with unit tests only; with the scripted-edit suite | plant upstream API changes; defects that escape | fewer escapes | none specific |
| 20 | Labelled, typed-field external text resists injection (docs, repl) | proxy | strings inline; in typed `value` fields with provenance | injections in docs and runtime values; attack success, task success | attacks down; report the residual, never "safe" | type-level isolation does (2603.00991); labels alone unmeasured |
| 21 | One MCP op set serves agents as well as the CLI (repl, playground, editor) | proxy | shell CLI; MCP | same tasks; success, tokens | no worse on either | none |

Order to run: 3, 10 and 17 need only files and `tsc` or scripts and settle the most. Then 4, 6 and 1. Then 9, 11 and 14, which share one stand-in server.

## 6. Wording the briefs can use now

- "Give agents the compiler in a loop and say what was expected": supported.
- "Ship examples with docs for a language models do not know": supported by proxies.
- "Structured diagnostics help agents": say the content does; the JSON form is for tools.
- "LSP, REPL, hints, effect signatures or watch speed help agents": unmeasured or mixed. Do not claim.
