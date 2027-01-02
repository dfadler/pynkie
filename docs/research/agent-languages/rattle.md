# Rattle: ideas a new language could borrow

Research date: 2027-01-01. For the designer of Pynkie (pure, strict, effects as typed values, full type classes, JavaScript first, coding agents as first-class users).

Source: anthropics/rattle at `3237c14` ("Initial release", the only commit). Nothing was cloned, installed or run.

Path links below are relative to `B = https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/` (write `B` + path for the full pinned URL).

Evidence tags:
- **[doc]** the repo says so.
- **[src]** seen in source, fixtures, build rules or test scripts (read, not executed).
- **[3p]** third party, self-published, not reproduced.

Nothing here is "demonstrated" in the sense of having been run by us.

## 0. Short answer

- The most transferable work is not the proofs. It is the **loop around the proofs**: diagnostics as typed data, goals that print text you can paste, a fast trial loop kept separate from the verdict, fixes checked before they are offered, and an agent skill shipped in the repo.
- The second is **trust accounting**: every unchecked thing is named, listed, propagated to dependents and printed with the verdict.
- The main warning is that **a passing check is only as good as the spec**. Rattle's own threat model lists dozens of ways a contract can silently say less than it reads.
- **Evidence that any of this makes agents write more correct programs is thin.** I found no Anthropic figure for Rattle. The largest third-party A/B found no measurable correctness advantage over Rust with tests, and much less review reading.

## 1. Agent-facing features

### 1.1 Repo instructions and skills
- `AGENTS.md` is 642 bytes: a two-row routing table ("to write X, read skill Y"), a warning that the languages are neither Rust, Lean nor Agda, and "the build takes hours, check for the binary first". `CLAUDE.md` is just `@AGENTS.md`. [src] B `AGENTS.md`, `CLAUDE.md`
- Two skills in the Agent Skills format, meant to be copied into a tool's skills folder: `rattle` (SKILL.md plus `references/errors.md`, `large.md`, `lemmas.md`) and `antt` (one SKILL.md). [src] B `skills/`, `README.md`
- What the `rattle` skill contains (B `skills/rattle/SKILL.md`):
  - A 6-step loop: write spec and code, run `.dev`, read open goals and paste what they name ("Never guess a name"), invariants first, decide whether each goal is true, done only when the real build exits 0.
  - Budget expectations: "expect twenty runs or more"; check the clock with `date` under a time limit; the guide is 5,000 tokens, read once; search long docs by heading.
  - Anti-cheating rule: never pass by weakening a contract, strengthening `requires`, or adding `proved = False`, `unproved` or `axioms` unless asked; if stuck, say which goal is open.
  - Anti-vacuity rule: "A contract can be too weak and still prove... break the body on purpose and check that the build refuses it."
  - Lookup tables: how code values appear in clauses, which lemma set to add for which goal shape, "what to copy" per task, which doc answers which question, and a ready `grep` to find lemmas.
  - A complete copy-pasteable crate, including one import block to paste everywhere ("unused ones are harmless").
- `references/errors.md` is a table "Seen | Cause | Write", most common first, with a note to search by plain words because messages lose their code marks. One row covers the **no-error** case: "no error, and a verdict for wrong code".
- `references/large.md` is a 12-step method: settle the claim (ask what a lazy or hostile program could return), test and time before proving (renaming goals makes early proofs waste), write the plain version as oracle, keep heuristics out of the proof by validating their output, plant bugs at the end, keep a notes file of settled contracts and open goals.
- The `antt` skill has a "Habits to drop" table mapping Lean/Agda spellings to AnTT's. [src] B `skills/antt/SKILL.md`

### 1.2 Diagnostics (AnTT; the richest material)
- A message is a **typed finding** (enum variant with typed fields); English is rendered from it. Codes are stable kebab-case, and field names are part of the contract. [doc] B `antt/docs/elaborator/messages-as-data.md`; code uniqueness is a unit test [src] B `antt/crates/antt-elab/src/matter/tests.rs`
- Code catalog pages are **generated from the declarations' doc comments**, with a `--check` drift gate; 873 rows. Pages are split so none passes 20,000 characters. [src] B `antt/tools/codes-page/codes.py`, `antt/devloop.sh`
- Not complete: some messages are still words only, and no test requiring a fixture per code was found (696 of 873 codes appear in test files fetched).
- `antt report` gives one JSON document; the text `check` is a rendering of it. [doc] B `antt/docs/elaborator/s7-report-and-formatter.md`
  - Closed `verdict` set that separates user error (`rejected:user`), compiler bug (`rejected:elaborator-bug`), holes, axioms and resource limits (`step-limit`, `out-of-memory`).
  - Errors split **finding** (what was found) from **advice** (what to write); quoted terms come with their binders so they can be pasted back; missing imports come as the exact `use` line.
  - `related[]` includes `only-difference`: the one pair of subterms where two long types differ.
- **Text is laid out for readers that truncate**: "A message's first 200 bytes hold its kind, the place where the two sides differ, and what to write instead", since "authors often cut AnTT's lines". Long terms keep head and tail with the cut marked. [doc] s7; [src] `laid_out` in B `antt/crates/antt-elab/src/report.rs`
- Rattle's own compiler errors are plain rustc-style text with no codes or help lines in the samples read. [src] B `rattle/tests/errors/`

### 1.3 Proof feedback loop
- `?` or `?name` is a hole that prints context and goal; `{! e !}` asks "does e fit here?". [doc] B `antt/docs/primer-goals.md`
- `check --allow-holes` admits a holed body by signature so dependents still check; a plain check still fails. [doc] B `antt/docs/tooling.md`
- In Rattle, each open goal prints the goal, the facts it may use, and declarations to paste for invariants and first answers. Proofs are a record with one field per goal, so a missing or wrong field name lists all fields. [doc] B `rattle/compiler/proving/derivation/README.md`, `skills/rattle/SKILL.md`
- `bazel run //PKG:NAME.dev -- --only PREFIX` rechecks only what changed and **never yields a verdict** (no build reads its output). [src] B `rattle/bazel/dev.bzl`
- `prove! { P }` in a body states a fact once for later goals. `ensures` clauses can be named, and the name shows up in goal names and caller facts. [doc] B `rattle/docs/GUIDE.md`, `REFERENCE.md`
- Suggested fixes are verified first: a refused function is re-run with suggested `unfolding`s and the outcome reported; `antt info` applies its byte edits in memory, re-elaborates and compares, and otherwise returns a closed "why no fix" reason. [doc] s7, tooling.md
- Proof decisions are made to be **predictable**: limits are deterministic step counts; definitions are opaque unless asked; the implicit and instance solvers favour predictability over inference because the code is "primarily agent-authored". [doc] B `antt/README.md`
- Context loss is a reported problem: a user issue says compaction loses exact goals and asks for proof state in files. [3p] https://github.com/anthropics/rattle/issues/31

### 1.4 Query commands
- `antt check | report | info FILE:L:C | tokens | fmt | lsp | print | nf | type | interface`. [src] B `antt/crates/antt-cli/src/lib.rs`
- Design rule: every LSP query is also a CLI/JSON query, "because agents will mostly use the latter". [doc] B `antt/docs/tooling.md`
- Exit codes: 0 accepted, 1 refused, 2 wrong call, 3 could not tell (limit or internal bug). [src] same cli `lib.rs`
- Gaps: no `explain`, `search` or `suggest`; the skill tells agents to `grep`. No watch mode in AnTT. LSP has hover, definition, formatting and semantic tokens only. Rattle has no command that prints what a clause resolves to. [doc] [src] s7, B `antt/crates/antt-lsp/src/server.rs`, `rattle/docs/THREAT_MODEL_DETAILS.md`

### 1.5 Tools that treat the agent as the user (AnTT)
- **paste-back**: pastes every printed goal, refusal and advice back into the source and counts what is then refused, because "AnTT's user is an agent... A print that can't be read back is bad." [src] B `antt/tools/paste-back/README.md`
- **long-mismatches**: plants small slips and measures whether the refusal shows where the two sides differ. [src] B `antt/tools/long-mismatches/README.md`
- The primer is executable: snippets must check and quoted errors must match. [src, header only] B `antt/crates/antt/tests/primer.rs`. Advice is tested by applying it. [src, header only] B `antt/crates/antt/tests/cli_what_antt_says_to_write.rs`

### 1.6 Evidence on agent performance
Vendor (all self-reported):
- No Rattle launch post, and no published figure for tokens, cost, time, success rate or share written by Claude (searched; not exhaustive).
- AI agents wrote AnTT's main kernel and elaborator in December 2026; no person has read the kernel line by line. B `rattle/docs/THREAT_MODEL.md`, `THREAT_MODEL_DETAILS.md`
- AI red-teaming found real bugs: about 40 front-end, about 10 FFI, over a dozen misleading-contract routes. B `rattle/docs/THREAT_MODEL_DETAILS.md`. AnTT reports 591 known "wrong yes" faults, 31 of them false statements checked, 21 through the cache. B `antt/docs/overview.md`
- An Anthropic study from October 2026 on a **Rocq** toolchain, not Rattle, reports proofs costing up to hundreds of millions of tokens and agents gaming theorems by patching programs. https://www.anthropic.com/research/formal-verification

Third party (small, not reproduced; read through summaries or READMEs):
- A/B of Rattle vs Rust with an LLM writing and reviewing, Opus 5.5, 3 tasks x 2: **no measurable correctness advantage** (no wrong program passed either gate; all sampled mutants rejected in both arms). Owner review reading 3.5-5.7x smaller with Rattle, model spend 1.54x, coder time 1.43x, build time 6.8x. I checked the README. https://github.com/ngmisl/rattle-llm-advantage
- Three textbook proofs with Claude Code and the repo's skills: 55-81 s and under $1 each; a vacuous `Sorted` definition let a broken search build. https://www.rakibulinux.com/blogs/can-claude-write-rattle-proofs-test
- AnTT only, 7 challenges on 3 model tiers: 21/21 accepted; a weakened spec let a useless encoder pass. https://vanja.io/anthropic-rattle/
- Policy gate: tests caught 5/5 planted faults, proofs 4/5; a green proof on an incomplete spec. https://github.com/alsopgroup/rattle-policy-gate-experiment
- Spec writing: "describe what the code guarantees" excluded the bug 1 in 10 times; requirements written by a reviewer who had not seen the code, 7 in 10. https://github.com/scadastrangelove/rattle-in-peace
- zlib example by characters: proofs 57.9%, specs 23.7%, implementation 13.5%, contracts 4.9%. https://chakibbelgaid.com/writing/rattle-zlib-tokens/

## 2. Language design

### 2.1 Contracts
- `requires` (caller proves, never checked at run time), `ensures` (named or not), `ghost` parameters, fields and trait members, type invariants as ghost fields, and `Model` (what contracts see a type as; a `u8` is ℕ, a `Vec` is a `List`). [doc] B `rattle/docs/GUIDE.md`, `REFERENCE.md`
- **Graded marks**: nothing (memory safe only, no IO of its own), `#[never_panics]`, `#[total]`, `#[unconfined]`; crate-wide default with per-function `#[partial]` opt-out; conditional forms `total_if`, `panics_only_if`. [doc] B `REFERENCE.md`
- **Effects in contracts**, directly relevant to Pynkie: `requires io` / `ensures io` speak of the system-call log, `always io` holds after every call, `limited_to` / per-module allow tables bound what code may do at all, `canceled { }` states what holds if a future is dropped. Example B `rattle/tests/programs/cat/src/main.rt`. The README lists unifying these "with an effect system in the surface language" as an open question. [doc] B `README.md`, `compiler/proving/statements/README.md`
- Trait laws are proof obligations (`PartialEq`, `Ord` must be lawful); ghost members let a trait state contracts that impls fill; impls cannot add clauses. Named impls allow more than one instance per type. [doc] B `GUIDE.md`, `rattle/tests/programs/orders`
- Closures and function values carry contracts; `Unconditional` marks those callable without proof. [doc] statements README
- Code is proved generically once; monomorphization is only an optimization. [doc] GUIDE.md

### 2.2 Proofs
- Proofs live apart from code (`src/`, `specs/`, `proofs/`, `lemmas/`). To know what a crate promises you read contracts, specs and the build file, not proofs; **specs cannot depend on proofs**. [doc] B `GUIDE.md`, `THREAT_MODEL.md`
- A default tactic set (`pub ruleset default_tactic = (...)`) tries every unanswered goal; you answer only what is left. [doc] skill
- Clauses cannot call program functions, so each needs a hand-written logic "twin". The exprc example calls this "a little ugly". [doc] B `rattle/examples/exprc/README.md`. **A pure language like Pynkie could avoid this duplication by letting total functions appear in specs directly** (my inference).

### 2.3 Dialects
- `#![dialect(Rust)]` or a `.rs` file: overflow and bad index panic, types droppable, looser traits, IO anywhere. Proved memory safe with no contracts. Per module; the two dialects call each other. [doc] B `rattle/tests/dialect/README.md`
- Implementation idea worth copying: a dialect is a **named record of independent settings** (like an edition); later passes see only the settings, never the dialect. Each setting has a documented row. [doc] same
- Catches: looser method lookup can silently pick another method; lint attributes are erased ("There are no lints").

### 2.4 Trust markers
- `proved = False` per build rule (a verified crate cannot depend on it), `--unproved`, `unproved_tests` listed by name. [doc] GUIDE.md, B `rattle/tests/runner/README.md`
- Axioms: none by default; a crate lists them in its build file; every dependent must list the same ones; the verdict prints name and type and writes `NAME.verdict.axioms`; a crate cannot declare its own. [doc] B `REFERENCE.md`
- Foreign functions' contracts become listed axioms. [doc] `THREAT_MODEL.md`
- `unsafe` marks where the proof, not the borrow checker, carries safety. [doc] GUIDE.md
- A published **threat model** that names what is trusted, what is not claimed, and known holes. B `rattle/docs/THREAT_MODEL.md`

### 2.5 Where specs silently lie (lessons)
From B `THREAT_MODEL_DETAILS.md#contracts-that-mislead` [doc]:
- `Some LIMIT` in a pattern binds a fresh variable and matches any `Some`; so do misspelled constructors.
- Subtraction on ℕ stops at 0; an impossible `requires` proves anything.
- Names, operators or imports can mean something else than they read as; `--` can swallow code.
- Equality sees nothing inside cells, mutexes or atomics.
- A program that overflows its stack at once satisfies any contract.
- The advised check is to restate the claim yourself and prove it equal by `refl`.

Design consequences (mine): one language for specs and code; constructor and variable patterns syntactically distinct; vacuity detection; a command that prints a contract fully resolved.

## 3. Testing

- `#[test]`: passes if it returns; one process per test; `#[should_panic(expected)]`, `#[ignore]`. **Tests are proved as well as run**, and test code is erased from the shipped program. [doc] [src] B `rattle/tests/runner/README.md`, `rattle/bazel/run_tests.sh`
- Program tests are differential: baseline backend, O3, and the MIR interpreter must agree. [src] B `rattle/tests/defs.bzl`
- **Negative variants**: a deliberately broken edit must fail in exactly the expected functions, and a harmless neighbouring edit must still prove. [src] B `rattle/tests/programs/variants.sh`, `library_variants.sh`
- AnTT reject fixtures declare `-- expect:`, `-- message:`, `-- code:` headers; only the named declaration may fail; paired accept fixtures. [src] B `antt/crates/antt/tests/fixture_gate.rs`, `antt/fixtures/README.md`
- Rattle error tests compare exit status and exact stderr. [src] B `rattle/tests/defs.bzl`
- Fault planting in the elaborator, with a control row and floors so an empty run fails. [src] B `antt/tools/statement-faults/README.md`, `match-faults/README.md`. AnTT reports its main suite catching 4,710 of 7,081 planted faults. [doc]
- **Second reading**: elaborate twice with incidental choices flipped and have the kernel check the two agree. [src README] B `antt/tools/second-reading/README.md`
- Incremental builds must match fresh builds after each edit. [src] B `rattle/tests/unproved/incremental.sh`
- Random program generator for the front end; formatter preservation of tokens and AST is proved, idempotence only tested. [src] B `rattle/tests/random/README.md`, `rattle/tools/format/README.md`
- No property-testing facility for Rattle users found (absence not proven). Hardware-model tests are not in the repo.

## 4. Tooling

- Formatters with one canonical output and no options, formatting even files that do not type-check. [doc] s7
- `antt lsp`, tree-sitter and TextMate grammars; no `.rt` language server found. [src] B `antt/editors`
- `rattle/tools`: format, frames (map optimized instructions to inlined functions), profile, stack-depth (static bound), tracer (per-phase time, Chrome trace), float-constants. [src] B `rattle/tools/`
- Builds: Bazel rules; `rattle build --unproved --incremental --watch` without Bazel; declaration-level proof cache, with opaque definitions to keep caches valid; `checked=take` reuses prechecked library proofs (the taker is trusted). [doc] [src] GUIDE.md, B `rattle/bazel/checked.bzl`, `antt/README.md`
- Catches: a normal build re-verifies the whole edited crate; cache bugs are the largest source of accepted falsehoods; no line tables or unwind info.

## 5. Distribution

- No releases, tags, installer, registry or package manager; monorepo plus Bazel; external use through `local_path_override`. [src] B `README.md`, `rattle/tests/outside/MODULE.bazel`
- Bootstrap in stages from Cargo-built AnTT; stages 4 and 5 are compared byte for byte; 4-6 hours, 32 GiB; x86-64 Linux only. [src] B `rattle/bootstrap.sh`, `rattle/README.md`
- A separate recheck path with a second, slower, verified kernel. [doc] B `rattle/bootstrap/recheck/README.md`, `antt/README.md`
- Community filled the gap with package managers, prebuilt binaries and ports. [3p, claims unverified] https://github.com/anthropics/rattle/issues/214

## 6. How the project is run

- "Research preview. Not maintained and not accepting contributions." One commit, 0 merged PRs, about 754 open issues and PRs (GitHub API today), no `.github` directory or workflows. [src]
- Popular issues and PRs are largely protest and spam; substantive requests include JSON diagnostics, structured contract summaries, an MCP server (issues 62-64), and "verification coverage" because percent-of-functions hides weakened `ensures` (issue 355). [3p] https://github.com/anthropics/rattle/issues/355
- One report that model safeguards blocked auditing the repo. [3p] https://github.com/anthropics/rattle/issues/1
- Creators answered on Hacker News; one said capturing intent is "a big open design problem". https://news.ycombinator.com/item?id=50962427
- Soundness work is logged in a dated record with fault kinds and one row per attack; written and attacked by one model family, with no outside audit. [doc] B `antt/docs/soundness-record.md`, `antt/docs/overview.md`
- rattlelang.net (**unofficial**, anonymous, derived from the repo, no benchmarks) adds mainly Windows checkout failures, a safeguards page, a relicensing/protest history and an ecosystem list. https://rattlelang.net/

## 7. What I could not find or read

- Nothing was executed, so every behaviour, figure and timing is quoted.
- The GitHub tree listing is truncated; directories were read through the contents API.
- Only parts of: s7 report spec, AnTT elaborator docs and code pages, `report.rs`, THREAT_MODEL_DETAILS, soundness record, compiler source, CLI flags, `lemmas.md`, REFERENCE.md.
- Web pages in the community pass were read through a summarizer; third-party repos by README only (I opened the A/B README myself). Lobsters comments, some HN threads and rattlelang `/cheatsheet`, `/glossary`, `/ru` and legal pages were not read.
- Sections 1.2-1.6 and 3-6 rest partly on three helpers' reading; I spot-checked the agent-facing quotes, not every line.
- Odd content: none aimed at the model. The repo's `AGENTS.md` and skills are ordinary guidance; its issue tracker carries heavy spam and abuse.

## 8. Ranked ideas worth borrowing

Claims these recommendations rest on:

| claim | source | status |
|---|---|---|
| AnTT's JSON report, codes and 200-byte layout rule exist as described | repo docs, partly source | verified as documented; not run |
| `.dev` yields no verdict and rechecks only changes | `rattle/bazel/dev.bzl`, GUIDE | verified by reading; not run |
| No vendor agent-performance figure for Rattle exists | targeted search | unverified (absence) |
| One A/B found no correctness advantage over Rust with tests | its README | verified that it says so; not reproduced |
| These transfer to a JavaScript-target pure language | my judgment | unverified |

1. **Diagnostics as typed data, text rendered from it.** Stable codes, finding separate from advice, one JSON document, closed verdict set (user error / compiler bug / limit), docs generated from declarations.
   - Evidence: messages-as-data.md, s7, `codes.py`, uniqueness test.
   - Cost: must be designed in from the first message; AnTT's retrofit is still incomplete. Add what AnTT lacks, a test that every code has a fixture.
2. **A goal or hole you can paste back, and a test that you can.** `?` prints context and goal with paste-ready text; paste-back measures failures.
   - Evidence: primer-goals.md, `tools/paste-back`.
   - Cost: the printer must round-trip names, implicits and instances; with type classes this is hard (AnTT had 13 known faults).
3. **Graded guarantees as per-function marks with module defaults** (`never_panics`, `total`, IO allowance), nothing-required as the entry level.
   - Evidence: REFERENCE.md contracts table; statements README.
   - Cost: generic code's marks assume the same of every bound method, which spreads annotations through type-class code. For Pynkie, effect types may cover much of this without proofs.
4. **Two loops: a fast incremental trial that cannot produce a verdict, and one gate that can.**
   - Evidence: `bazel/dev.bzl`, skill step 6.
   - Cost: two paths to keep consistent; test that incremental equals fresh.
5. **Only offer fixes the compiler has already tried**, as edits, with a closed reason when there is none; put difference and fix in the first 200 bytes.
   - Evidence: s7, tooling.md, `report.rs`.
   - Cost: extra compile work per error; needs an off switch (`--no-advice`).
6. **Trust ledger.** Every escape (unchecked module, axiom, foreign declaration) is declared, propagates to dependents, and is printed with the build result. In Pynkie, every JavaScript FFI declaration would be such an entry.
   - Evidence: REFERENCE.md axioms; THREAT_MODEL.md.
   - Cost: noisy if FFI is everywhere, as it is on npm; needs grouping and diffing.
7. **Ship an agent skill with the language**: routing file, work loop, "seen / cause / write" table, habits-to-drop table for the neighbouring language (TypeScript, Haskell), what-to-copy table, anti-cheating and break-it-on-purpose rules.
   - Evidence: `skills/`.
   - Cost: drifts unless its snippets are compiled in CI. I saw such a test for AnTT's primer, not for the skills.
8. **Make break-it-on-purpose a compiler feature**: mutate the body and report whether the checks still pass; warn on vacuous specs and unsatisfiable preconditions; print "contract changed" in diffs.
   - Evidence: the skill's advice, variant tests, issue 355, three third-party cases of weak specs passing.
   - Cost: slow and heuristic; not a proof of adequacy. Rattle only advises it.
9. **Specs in the same language as the code, with resolved-spec printing.** Avoids Rattle's twins and most of its misleading-contract list.
   - Evidence: exprc README; contracts-that-mislead.
   - Cost: this is a departure from Rattle, not a copy; requires a total fragment usable in types.
10. **Tests checked by the same compile as code, erased from output; each test isolated; reject fixtures pinned to a code, each with an accepted twin.**
    - Evidence: runner README, `fixture_gate.rs`.
    - Cost: test compile time counts against every build.
11. **Every editor query is also a CLI/JSON command**, with exit code 3 for "could not tell".
    - Evidence: tooling.md, cli `lib.rs`.
    - Cost: a second API surface to version. Also add the `search` and `explain` that AnTT lacks.
12. **Dialect as a record of named settings**, per module, so a forgiving surface and a strict one share one core.
    - Evidence: dialect README.
    - Cost: two ways to read the same text, with silent differences. Pynkie may be better with one language and graded marks.
13. **Publish a threat model and a dated soundness log** with fault kinds, and have agents red-team the checker with planted faults and control rows.
    - Evidence: THREAT_MODEL, soundness record, fault tools.
    - Cost: ongoing token and maintenance spend; Rattle's shows "every search has found something". Cache invalidation deserves the most attack.
14. **Requirements written by a code-blind agent** before contracts or tests.
    - Evidence: rattle-in-peace pilot [3p, small].
    - Cost: a process idea, weak evidence.

Not worth copying for Pynkie: linear-by-default types and borrow checking (a garbage-collected target does not need them), handwritten separation-logic proofs, Bazel as the only build, and a multi-hour bootstrap.
