# What Blood, Zero and Rattle offer that Pynkie could borrow

Read on 2027-01-01. Nothing was cloned, installed or run, so every behaviour and figure here is the project's own, or a third party's, unless it says otherwise. Detail and citations: [Blood](agent-languages/blood.md), [Zero](agent-languages/zero.md), [Rattle](agent-languages/rattle.md).

## What they are today

| Project | What it is | State |
|---|---|---|
| [Blood](https://blood-lang.org/) (anomalyco) | A native and Wasm language with effect and failure rows, capabilities and a borrow checker | Public about three weeks, pre-alpha, near-daily breaking releases |
| [Zero](https://github.com/vercel-labs/zerolang) (Vercel Labs) | Was a text language, then a graph the agent patched; now agents write machine code with specs and proofs | Dropped its language in December 2026; no reason for dropping the graph was found |
| [Rattle](https://github.com/anthropics/rattle) (Anthropic) | A Rust-like language with contracts and machine-checked proofs | One commit, research preview, not maintained |

ADR 0007 says none of the three changes syntax for agents and that they ship a guide and a checker. That is out of date for Zero: its graph period changed what an agent edits, and it no longer has a language.

## How good is the evidence

I found no result showing that any of the three makes agents write more correct programs than a mainstream language.

- **Rattle:** one small third-party A/B (3 tasks, 2 runs each) found no correctness gain over Rust with tests, with much less code to review and 1.54 times the model cost. Both sides caught every planted fault, so the tasks were too easy to separate them.
- **Zero:** its own early runs had agents slower at writing machine code with lookup tools than without in 11 of 12 model and effort pairs.
- **Blood:** states that syntax and diagnostic changes are tested on agent evals; publishes neither the evals nor results.

Treat each idea below as plausible, not proven.

## Ideas to borrow, in order

### 1. Tests that keep the agent's documents true

Blood's CI checks the skill against the compiler: the command table against the parser, one error-reference row per diagnostic code, no hint that teaches removed syntax, and advertised standard-library signatures that compile. Zero shows what happens without it: its documents ran ahead of and disagreed with its tool.

- **Pynkie has:** a guide and skill generated from one source, tested guide coverage (ADR 0007), and documentation examples that run as tests (ADR 0040).
- **Add:** make sure that covers every example in the guide and skill; check command and diagnostic-code lists against the binary; give each guide topic a size budget.
- **Cost:** small if commands and codes each have one registry from the start.

### 2. A gate on the agent's experience

Zero's CI hashes everything an agent sees (skills, `--help`, tool list). A change to that surface fails CI unless the pull request commits a passing verdict from paired live agent runs: no new wrong answers, no lower pass rate, cost within a margin. CI checks the verdict file and does not run the agents. The same harness removes a flag or a skill section to see whether it earns its place.

- **Pynkie has:** one-off experiments (ADR 0007, issue 70).
- **Add:** a fixed task set run as a gate, with tasks whose prompts contain no syntax.
- **Cost:** model spend on each surface change, and upkeep of the tasks. It shows that nothing got worse, not that something got better.

### 3. Stricter rules for diagnostics

- **Pynkie has:** stable codes, a structured form, applyable fixes, explanations by code, all independent errors in one run (ADR 0007).
- **Add from Rattle:** keep the finding separate from the advice; put the error kind, the point of difference and the fix in the first 200 bytes, because agents truncate output (a rule for message writers there; no check enforcing it was seen); offer only fixes the compiler has already tried, and say why when there is none; test that printed holes, types and fixes paste back and parse.
- **Add from Zero:** mark how safe each fix is (keeps behaviour, changes an API, needs a person); show the derivation for an instance or effect error.
- **Add from Blood:** hints that recognise what a TypeScript or Haskell writer would type (partly in ADR 0007 already).
- **Warning from Blood:** it defines a structured diagnostic, but `check --json`, the command agents run most, still prints rendered strings. Test the structured form on every command.
- **Cost:** trying fixes adds compile work per error. Paste-back is hard with type classes.

### 4. A trust ledger and per-dependency capabilities

- **Pynkie has:** a list of trust markers (ADR 0005) and a `foreign` allowlist for dependencies (ADR 0024).
- **Add from Blood:** a dependency gets no services until the manifest grants them by name, transitive grants included, and the tool prints the lines to add.
- **Add from Rattle:** every unchecked declaration passes to dependents and is printed with the build result.
- **Cost:** noisy on npm, where foreign code is everywhere. Foreign JavaScript can do anything, so a grant describes declared types and is not a sandbox.

### 5. Catch tests and laws that check nothing

The common failure across all three: a check passes because the specification is weak. Rattle documents many ways this happens and only advises breaking the code by hand. Zero's CI rejects impossible preconditions and trivial postconditions.

- **Pynkie has:** law checks (`Seq.checkLaws`), property tests with `cover` and `Test.pre`, whose discards count against a bound (ADR 0033).
- **Add:** a command that mutates a definition and reports whether any test notices; report what a run did not check.
- **Cost:** mutation runs are slow and heuristic.

### 6. Skip tests that cannot have changed

Blood caches passing tests, keyed by compiler, dependencies, seed and limits, and exits 2 when a selection matches nothing. Purity should make this much sounder in Pynkie than in Blood.

- **Add:** cached verdicts shown as cached, with an off switch.
- **Cost:** a wrong cache key accepts broken code; cache bugs are Rattle's largest source of accepted falsehoods.

### 7. Queries sized for a context window

`pynkie query` has no agreed list yet (issue 2).

- **Candidates:** module outline, callers and references, search by name and by type, what a foreign name is called here. Bound the output, name the flag that gets the rest, and return nothing instead of guessing.
- **Search by type** is not in Blood; a pure typed language can do it well. This is my suggestion, not a finding.
- **Cost:** Zero's measurement says lookups can slow agents. Put these behind the gate in idea 2.

### Smaller ones

| Idea | From | Note |
|---|---|---|
| Skill content: work loop, "seen / cause / write" table, habits to drop, never weaken a check to pass | Rattle, Blood | Goes into the generated skill |
| Checked edits: state what you expect to replace, reject only newly introduced errors | Zero | Keep text canonical; Zero abandoned the stored graph |
| Fast trial loop that can never report success, beside one real gate | Rattle | Only needed once a full check is slow |
| Opt-in local log of commands and error codes, to decide which hints to write | Blood | Needs redaction |
| Publish a threat model and a dated soundness log; have agents attack the checker | Rattle | For when there is a compiler |

## An open question this raises

Pynkie has neither decided nor rejected contracts, totality or proofs. Rattle suggests an entry level that costs nothing, with per-function marks such as "total" above it. Effect types already cover part of what Rattle uses marks for. Because Pynkie is pure, specifications could call ordinary total functions, which would avoid the hand-written logic copies Rattle needs. That deserves its own decision record.

## Do not copy

- A stored program graph beside text files (Zero).
- Fixes that are only prose, or edits chosen by a lookup that ignores the error's position (Blood, Zero).
- Effect reports that stop at the first call (Zero).
- Test time or scheduling that differs between engines (Blood).
- Borrow checking, linear types and hand-written proofs (Rattle): a garbage-collected target does not need the first two.

## Outcomes

Routed from the backlog by one agent per report group; see `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| ADR 0007 says Zero changes no syntax and ships guide plus checker; Zero has since dropped its language. | defect | #167 |
| Every example in the guide and skill should be compiled and run. | decided | ADR 0040 |
| Check guide command and diagnostic-code lists against the binary; give each guide topic a size budget. | fog | #2 |
| Gate changes to the agent-visible surface on a committed verdict from paired agent runs. | fog | #2 |
| Separate finding from advice; put error kind, point of difference and fix in the first 200 bytes. | fog | #2 |
| Offer only fixes the compiler has already applied successfully, and say why when there is none. | fog | #2 |
| Test that printed holes, types and fixes paste back and parse. | fog | #2 |
| Mark how safe each fix is. | decided | ADR 0045 |
| Show the derivation for an instance or effect error. | fog | #2 |
| Hints recognising what a Haskell writer would type, beside the TypeScript ones. | fog | #2 |
| Test the structured diagnostic form on every command. | decided | ADR 0007 |
| A dependency gets no services until the manifest grants them by name, transitive grants included. | fog | #2 |
| Every unchecked declaration passes to dependents and is printed with the build result. | fog | #2 |
| A command mutates a definition and reports whether any test notices. | fog | #2 |
| Cache passing tests keyed on compiler, dependencies, seed and limits; show cached; allow off. | fog | #2 |
| A test selection that matches nothing exits 2. | decided | ADR 0036 |
| pynkie query: module outline, callers, search by name and type, foreign-name lookup; bounded output. | fog | #2 |
| Skill carries work loop, seen/cause/write table, habits to drop, never weaken a check. | fog | #2 |
| Edit command states what it expects to replace and rejects only newly introduced errors. | fog | #2 |
| Fast loop that can never report success, beside one real gate. | fog | #2 |
| Opt-in redacted local log of commands and error codes to choose hints. | fog | #2 |
| Publish a threat model and dated soundness log; have agents attack the checker. | fog | #2 |
| Contracts, totality and proofs are neither decided nor rejected; they need their own decision record. | fog | #2 |
| Do not store a program graph beside text files. | decided | ADR 0020 |
| Test time and scheduling must not differ between engines. | decided | ADR 0036 |
| Do not copy borrow checking or linear types. | decided | ADR 0002 |
