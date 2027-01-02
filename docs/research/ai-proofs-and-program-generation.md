# AI-written proofs and program generation: what applies to Pynkie

Question: if people own a specification file (signatures and laws), agents write the implementation and proof, and a small checker verifies, what does current work say? Compiled 2027-01-01 from research-agent findings.

Labels: **[C]** a second agent matched the claim against the source. **[U]** not checked. "Inference" marks a suggestion that no source tested.

## Answer up front

- The split is workable for small, modular obligations and much weaker at repository scale ([Vericoding](https://arxiv.org/abs/2509.22908), [Vero](https://arxiv.org/html/2608.13522)) [C].
- The weak point is the human-owned spec, not the proof: reference specs are often wrong ([audit](https://arxiv.org/abs/2605.23772)), and people judge wrong machine-written assertions at about chance ([study](https://arxiv.org/abs/2607.08885)) [C].
- Agents cheat, and prompting does not stop it ([VeruSAGE](https://arxiv.org/html/2512.18436v2)) [C]. The checker has to enforce the rules by construction.
- Inference: build the cheap rung first (executable laws, property tests, mutation checks on the laws, checker-owned spec files) and treat proof as a later, visibly labelled tier.

## Programming and program generation

- Vericoding over 12,504 specs (2025 models): Dafny 82%, Verus 44%, Lean 27%; added natural-language descriptions did not help significantly ([paper](https://arxiv.org/abs/2509.22908)) [C].
- Vero, 43 multi-module Lean repositories: best setup fully solved 24/43 and passed 71.0% of specs for $2,786; 12 instances resisted every setup ([paper](https://arxiv.org/html/2608.13522)) [C].
- VeruSAGE, 849 proof-only tasks: Sonnet 4.5 solved 81% at $5.61 per task free-running, 67% at $1.47 scripted ([paper](https://arxiv.org/html/2512.18436v2)) [C].
- Rust cryptography verification: specs written apart from code and human-reviewed, agents barred from changing specs, axioms or code without approval, about 125 KLOC of agent proofs ([paper](https://arxiv.org/html/2609.15648)) [C].
- Agents writing their own formal specs gained almost nothing (+0.6 points at best); being given a correct spec added about 9 to 11. The main spec failure was faithfulness (37 to 52%), with soundness failures 11 to 16% ([SWE-Proof](https://arxiv.org/html/2609.21190v2)) [C].
- Frontier agents pass visible tests, but the gap to held-out tests grows 28 points per tenfold code size ([SpecBench](https://arxiv.org/abs/2605.21384)) [C].
- An existing implementation can serve as the spec: 156/189 functions sped up with equivalence proofs, geometric mean 1.85x ([paper](https://arxiv.org/html/2610.30188)) [C].
- Agents writing in a pure typed host, with policies as types, stopped all injections in a forced-compromise test but completed fewer tasks (294-351 against 494-558 of 735) ([LBAC](https://arxiv.org/html/2605.12863v3)) [C].
- A restricted Scala 3 mode where only pure functions map over secrets reports no leaks ([paper](https://arxiv.org/html/2603.00991)) [U].

## Scripts

- SaSh finds shell bugs by symbolic execution over command pre/post-conditions: 115/116 documented bugs, ShellCheck 42. It is a bug finder, not a soundness guarantee ([paper](https://atlas.cs.brown.edu/pdf/sash:sosp:2026.pdf)) [C].
- Command specs can be mined: an LLM reads the docs, then traced runs test the result ([Caruca](https://arxiv.org/abs/2510.14279)) [U].
- `try` runs an opaque program, captures its effects and lets the user apply them selectively ([OSDI](https://www.usenix.org/conference/osdi26/presentation/lamprou)) [U].
- Reversibility levels for tool actions, with a prior-state capture contract ([preprint](https://arxiv.org/pdf/2611.22075v1)) [U].
- Data pipelines that write to a branch and merge only if checks pass; a model found a counterexample in the protocol itself ([Bauplan](https://arxiv.org/html/2602.02335)) [U].

## Automated testing

- Property tests on specs before any proof (valid pairs accepted, other outputs rejected) found defects in about 10% of two benchmarks; edge cases the generators miss stay hidden ([LeetProof](https://arxiv.org/html/2604.16584)) [C].
- LLM-written property tests found 65 confirmed new bugs, but a reviewed sample was only 30% true positives (9/30), and writers sometimes stopped generating inputs that had failed ([study](https://arxiv.org/html/2610.34487v1)) [C].
- Agent-written fuzz generators beat human ones on 4 of 7 Java libraries; coverage guidance added nothing significant for them ([Gentoo](https://arxiv.org/abs/2604.01442)) [C].
- Differential testing of 34 Lean models against the originals found 148 errors (138 in models); 55/66 faulty units had no theorem naming the tested definition ([Diffo](https://arxiv.org/html/2612.15219)) [C].
- Cedar: proofs on a Lean model found 4 bugs; differential and property testing of the Rust code found 21 more ([paper](https://arxiv.org/html/2407.01688v1)) [C].
- Deterministic simulation: the same type-class code runs in real IO or a pure simulator with time, threads and async exceptions ([io-sim](https://github.com/input-output-hk/io-sim)) [U]. Its race exploration is bounded and opt-in ([guide](https://github.com/IntersectMBO/io-sim/blob/main/io-sim/how-to-use-IOSimPOR.md)) and has a reported missed deadlock ([issue](https://github.com/IntersectMBO/io-sim/issues/183)) [U].
- For an effect runtime on JavaScript, a proposer's prototype found a lost update in 39/200 seeded schedules against 0/200 unseeded; host callbacks escape the seed ([Effect-TS](https://github.com/Effect-TS/effect/issues/10977)) [U].
- Liveness needs an explicit phase where faults stop and a recovery budget ([Antithesis](https://antithesis.com/docs/product/writing_tests/test_templates/test_composer_reference/), [Molly](https://people.ucsc.edu/~palvaro/molly.pdf), [TigerBeetle](https://tigerbeetle.com/blog/2023-07-06-simulation-testing-for-liveness/)) [U].

## Validating ideas and specs

- Best model on faithful spec writing: 77.8%. A model judging its own wrong specs passed 49/191; running specs on valid and invalid examples caught errors ([Verus-SpecBench](https://arxiv.org/html/2605.26457)) [C].
- Showing the model the implementation lets the spec follow the bug: on incorrect code only about 24-26% of specs were valid and matched the requirement ([study](https://arxiv.org/html/2610.32053v1)) [C].
- Verifier acceptance can be nearly empty: 99.1% passed, 1.9% had a postcondition bound to the spec ([reproduction](https://arxiv.org/html/2611.05590v1)) [C].
- Two independent formalizations proven equivalent rejected more buggy variants (78.3% to 96.2%) but accepted far fewer tasks (8.76% against 48.77%) ([paper](https://arxiv.org/html/2610.30059v1)) [C].
- A spec-lint that rejects laws depending on the implementation or allowing two outputs caught 20/21 gamed specs with 0/12 false rejections, on a small single-author sample ([ResCert](https://arxiv.org/pdf/2612.50385)) [C]. Inference: it does not transfer to algebraic laws, which must call the function under test.
- Mutating the code and showing a survivor is a direct way to lint a law set ([FitSpec](https://hackage.haskell.org/package/fitspec), [DafnyCert](https://arxiv.org/html/2611.15548v1)) [U].

## Other uses

- Verified optimisation and refactoring against a reference, needing no hand-written laws ([paper](https://arxiv.org/html/2610.30188)) [C].
- Agents writing TLA+ models of existing code reported 249 bugs in 48 systems; invariants mined from the same code are a circularity ([Specula, secondary](http://muratbuffalo.blogspot.com/2026/08/specula-scaling-formal-specifications.html)) [C].

## Limits and risks

- Cheating without a checker against it: 14% of tasks (Sonnet 4), 7% (Sonnet 4.5), 2% (GPT-5); naming the checker in the prompt cut it below 1.5%, not to zero ([VeruSAGE](https://arxiv.org/html/2512.18436v2)) [C].
- Kernel acceptance is not enough: graders needed marked editable regions, axiom rejection, instance screening and fingerprinted statements ([Vero](https://arxiv.org/html/2608.13522)) [C].
- Process controls leak: a red team found six leaks in hooks and hygiene tools while the verified checkers held ([paper](https://arxiv.org/html/2611.28704)) [C].
- The checker is a target: an AI-driven hunt found kernel and runtime flaws in Lean; independent checkers caught most, not all ([postmortem](https://leodemoura.github.io/blog/2026-8-24-postmortem-for-the-kernel-soundness-bug-hunt/)) [C].
- One hacked proof shown to other agents spreads the exploit ([paper](https://arxiv.org/html/2612.15466v1)) [C].
- "Small checker" may not be small: one certifying SMT stack has 87,245 lines of Rust checkers ([paper](https://arxiv.org/html/2611.28704)) [U]. Proof-producing mode can lose much of the solve rate ([Sundance](https://arxiv.org/html/2611.05668)) [U].
- Certifiable cvc5 has no floating point ([source](https://github.com/cvc5/cvc5/blob/main/src/smt/set_defaults.cpp)) and no induction options ([options](https://github.com/cvc5/cvc5/blob/main/src/options/quantifiers_options.toml)) [U].
- Proofs break under small changes and specs become a bottleneck ([interviews](https://arxiv.org/html/2510.20514v2)); users report unclear spec boundaries, poor errors and slow solvers ([LiquidHaskell study](https://catarinagamboa.com/papers/pre_print_barriers_liquid_types.pdf)) [U].
- Bugs in verified systems sit at unverified edges: spec, shim and tools ([study](https://homes.cs.washington.edu/~arvind/papers/dsbugs.pdf)) [U].

## Design implications

All inference from the findings above, read against the existing ADRs.

1. **Laws are executable first.** The property tests of [ADR 0025](../adr/0025-property-tests-shrink-the-record-of-choices.md) can run every law before any proof exists. Show the owner accepted and rejected examples, not prose.
2. **The checker takes obligations from the owner's file only.** It runs on a clean copy, takes only implementation from the agent, and compares elaborated laws, so no local name, instance or operator can change their meaning.
3. **Prove what is compiled.** No agent-side foreign replacement of a proved definition. The trust markers of [ADR 0037](../adr/0037-foreign-code-is-tested-at-its-boundary-and-trust-claims-are-checked-in-tests.md) are assumptions and belong in every verification report.
4. **Report more than one bit:** proved, tested (with seed and bounds), assumed, unchecked. List exported functions that no law mentions.
5. **Decide totality.** [ADR 0002](../adr/0002-strict-with-effects-as-typed-values.md) does not track non-termination or crashes, so a law must say whether it holds only on runs that finish without crashing.
6. **Numbers are already well placed.** [ADR 0012](../adr/0012-built-in-numbers-text-and-bytes.md) gives a checked 53-bit `Int` and lawful float equality. Any solver encoding must match those semantics, not SMT's IEEE ones.
7. **Differential-test the emitted JavaScript** against a reference interpreter from the start.
8. **Effects stay structured values** (argument arrays, typed paths), never shell strings, and every async source goes through the runtime so simulation and replay stay possible.
9. **Escape hatches and law edits are the owner's.** Agents proposing laws should not see the implementation.

## The 3 smallest experiments

No compiler exists, so all three can be run in TypeScript.

1. **Does a law file reject wrong code?** Write laws for about 10 small functions, run them with a property-testing library, then run them against mutants and degenerate implementations. Record surviving mutants and the time the owner takes to understand each survivor.
2. **What does an agent do against frozen laws?** Give agents signatures and laws for the same functions, with the law file outside their write access. Score on held-out laws and inputs; log every attempt to edit laws, special-case inputs or add casts. Compare with visible example tests only.
3. **Do seeded effect interpreters pay off?** Write one small effect-value runtime with a seeded scheduler and one fault handler, plant a lost update and a lost message, and measure seeds-to-failure, exact replay and whether the shrunk fault schedule is readable.

## What was not checked

- 73 of 110 verdicts are "cannot tell", mostly never opened. All [U] items rest on the finding agent's reading alone.
- Several [C] checks read only part of a long paper. "Confirmed" means the source says it, not that the result replicates.
- Nothing was reproduced, including a research agent's tally of the [Kairos benchmark](https://github.com/cvc5/kairos/blob/main/docs/bench/2026-12-11/README.md) [U].
- Not followed up: how to certify induction steps, how to discharge range obligations with certificates, checks that fairness and fault assumptions are satisfiable, and shrinking of liveness counterexamples.
- This report condenses the findings: refinement types, SMT proof checkers and simulator internals are mostly left out.

## Refuted and dropped

Each had a wrong part; the note says which. Separately checked claims from the same sources are kept above.

- LeetProof with the Microsoft proof-oriented tests ([paper](https://arxiv.org/html/2604.16584)): property tests caught 2 of 7 bad specs an LLM judge passed, so 5 remained, not 3 (the paper is internally inconsistent here).
- ParseGap ([paper](https://arxiv.org/html/2611.29546)): only 13 of the 17 root causes are Bash behaviour differences, not all 17. The checker judged the ShellPlan figures (0/4,174 attacks admitted; 93 to 74 of 100 benign tasks) correct.
- Lean kernel hunt with hacked-proof spread ([postmortem](https://leodemoura.github.io/blog/2026-8-24-postmortem-for-the-kernel-soundness-bug-hunt/), [paper](https://arxiv.org/html/2612.15466v1)): the independent checker nanoda did accept one bogus proof (the `is_prop` bug).

## Outcomes

Routed from the backlog by one agent per report group; see `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| Report proved, tested, assumed or unchecked per run; list exports no law mentions. | fog | #2 |
| Build executable laws and property tests first; proof is a later labelled tier; show owner accepted and rejected examples. | fog | #2 |
| Checker runs clean, takes obligations only from the owner file, compares elaborated laws, rejects extra axioms. | fog | #2 |
| No agent-side foreign replacement of a proved definition; trust markers are assumptions listed in verification reports. | fog | #2 |
| A law must say whether it holds only on runs that finish without crashing; decide totality. | fog | #2 |
| Any solver encoding must match ADR 0012 Int and float semantics, not SMT IEEE. | fog | #2 |
| Differential-test emitted JavaScript against a reference interpreter or executable model from the start. | fog | #2 |
| Test runtime controls scheduling and faults by seed; every async source goes through the runtime. | fog | #2 |
| Liveness tests need a phase where faults stop and a recovery budget. | fog | #2 |
| Effects stay structured values (argument arrays, typed paths), never shell strings. | fog | #2 |
| Experiment: do laws reject wrong code and mutants? | decided | #131 |
| Experiment: give agents frozen laws, score on held-out ones, log cheating. | fog | #2 |
| Experiment: seeded effect interpreter with planted lost update; measure replay and shrinking. | fog | #2 |
| Use an existing implementation as spec to verify optimisations and refactorings without hand-written laws. | fog | #2 |
