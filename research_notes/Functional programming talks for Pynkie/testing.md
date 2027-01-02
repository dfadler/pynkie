# Testing talks: what they mean for Pynkie

Source: auto-captions of eight talks, so names and numbers may be mis-heard. Link keys are at the end.

ADRs 0033, 0035, 0036 and 0040 are not in this worktree's `docs/adr/`. They were read with `git show` from commits 7316f41, b98d7aa, b7340c5 and d957cda.

## Ideas

### Fix before building (these touch decisions already written)

1. **Do not spend half of every property's budget on enumeration.** ADR 0036 gives the first 50 of 100 cases to shortest-record-first enumeration. Hughes measured that short tests mostly cannot fail: for a five-step bug, the best yield per command was at 20 to 40 commands, and all runs up to five steps passed ([DWT]). Keep exhaustive checking, but enumerate only when the generator is proved finite (from its shape, or a bounded probe). Otherwise interleave a few small cases and ramp sizes. Touches 0033, 0036.
2. **`Test.cover` will be flaky as written.** It fails the run when a share is missed, in 100 cases (0035) with a random seed. Hughes built the fix: a plain coverage check only warns; the failing form runs as many cases as it needs to be statistically sure, with a false-alarm rate of 1e-9 ([INT]). Use a sequential test (the 1943 paper he cites is probably Wald's, my inference). It stays a count-based budget. Touches 0033, 0035.
3. **`modelRun` cannot express nondeterminism.** `next: (cmd, model) -> model` never sees what the real system did, so "write succeeded or timed out" has no model. Lamport's specs are next-state relations that allow several successors, and that freedom is what lets a recursive and a work-set quicksort share one spec ([LAM]). Pass the observed result to `next`, or let it return the allowed models. Also add an optional `invariant: model -> Bool` field ([HSI], [LAM]). Touches 0033.
4. **Specify long command sequences.** 0025's continue-or-stop choice per element tends to give short lists unless weighted. Hughes runs lengths from 0 to over 200, average above 15, and shrinks down, because a long run embeds the failing subsequence in exponentially many ways ([DWT]). Give `modelRun` and collection generators a size ramp with a long tail. Touches 0025, 0033.
5. **Specify number distributions, including collisions and boundaries.** No ADR read says how `Gen.int` or `Gen.intBetween` spend choices. A uniform 0 to 1,000,000 generator produced no boundary case in 10,000 runs; mixing small, near-maximum and uniform found the off-by-one at once ([INT]). Two independent keys are rarely equal, so "same key" paths go untested ([HSI]). Bias to range ends, and sometimes reuse a value drawn earlier in the same case. Touches 0025, 0033.
6. **Shrink flaky failures by repetition instead of giving up.** 0033 reports a record that passes on a second run as not reproducible and does not shrink it. Hughes runs each shrink candidate up to 1,000 times for races, and says it beats debugging the unshrunk case ([DWT]). Add `--shrink-repeat=<n>` (a count, so 0035 holds), useful for integration and later concurrency tests. Touches 0033, 0036.

### New capabilities

7. **Labeled examples.** For each `Test.cover` label, print one shrunk input that earns it (`pynkie test --examples <test>`). Hughes found his "insert at start" label was true of the empty map, then of an update rather than an insert; only seeing the minimal example exposed it ([INT]). This is cheap: shrink against the label. Agents need it most, since a wrong label looks green. Touches 0033.
8. **Say which draws matter.** After shrinking, re-vary each draw; report those where any value still fails. Moura's point is that random fill for unimportant fields states the real rule, here a dosage threshold ([MOU]). The failure report then reads "only `dose` matters". Counts against the shrink budget. Touches 0025, 0033.
9. **Find where a failure became inevitable.** Keep a prefix of the failing record, randomize the rest many times, and bisect on the prefix length for the jump in failure rate. Antithesis does this with its hypervisor and says it often reaches the root cause ([ANT]). Pynkie's choice record gets it almost free. Report the draw or command at the jump. Touches 0025.
10. **Coverage-guided exploration over the record (`--explore=<n>`).** The compiler already counts branches (0036). Keep records that reach a new or rare branch and mutate from there. Locking in event A turns a one-in-a-million A-then-B into about two one-in-a-thousand searches ([ANT]). Rare `else` arms and "should never happen" messages are good signals ([ANT]). Touches 0025, 0036.
11. **Put scheduling decisions in the choice record.** When tasks get an API, the test runtime should be a single-threaded scheduler that draws each interleaving with `Test.draw`. Failures then replay and shrink like data. test.check's prototype does this by swapping out Clojure's concurrency functions ([REID]); FoundationDB had to invent a C++ dialect for it ([SIM]). Pynkie owns the runtime, so it is far cheaper. Touches 0014, 0025, 0033.
12. **Fault-injecting fakes.** 0038's fakes behave well. Add a `fakeWithFaults` (or a wrapper) that draws from `Test.Draw`: declared failure cases, short reads, reordered delivery, delays. FoundationDB varies behaviour inside the contract ("buggify") so callers cannot rely on an accident ([SIM]). Also offer correlated failures, since real faults cluster ([SIM]), asymmetric partitions and long-tailed pause lengths ([ANT]). Touches 0031, 0037, 0038.
13. **A test clock that jumps when all tasks are idle.** Both simulators run faster than real time this way ([SIM], [ANT]). State it for `Clock.fake`. Touches 0038.
14. **Determinism self-check.** FoundationDB reruns about 1% of simulations and compares the next random number ([SIM]). Rerun a sample of passing cases and compare the effect trace. This finds leaks through `trust pure` or foreign code before they make a failure unrepeatable. Touches 0033, 0037.
15. **Free properties for pure exports (`pynkie test --smoke`).** Draw arguments from `Arbitrary` for every `pub` pure function and check: no crash, within the step budget, development equals release. Wilson's customers find serious bugs with "never crash" alone ([ANT]). 0037 rightly refuses this for effectful foreign code; purity makes it safe here. Opt-in. Touches 0033, 0036.
16. **Built-in mutation testing (`pynkie test --mutate`).** Hughes planted eight bugs to score property kinds ([HSI]); FoundationDB wishes it had staff whose job is planting bugs ([SIM]). The compiler has the syntax tree, and the step budget already kills looping mutants. Report surviving mutants as positions. It is also a check on tests an agent wrote. Touches 0036.

## Pain points

| Pain | Where | Pynkie today |
|---|---|---|
| Shrinker produces values the generator cannot, giving useless reports | [HSI] | Avoided (0025) |
| Hand-written generators can make invalid data; needs its own test | [HSI], [INT] | Partly. Record shrinking keeps generator invariants, not type invariants. Add a guide pattern, or `Gen.check(gen, predicate)` |
| Properties that copy the implementation | [HSI], [MOU] | Not addressed by the language. Guide and diagnostics could push the kinds in [HSI] |
| Preconditions discard many runs; custom generator per case duplicates code | [INT] | Discard is reported (0025). One property with labels is the remedy ([INT]) |
| People cannot think of properties | [HSI], [MOU], [REID] | Not addressed |
| You do not see the generated tests, so trivial inputs give false confidence | [DWT], [INT] | Partly (`Test.cover`). See ideas 2, 5, 7 |
| Someone later changes a shared generator and silently weakens old tests | [INT] | Only for properties that declare `Test.cover` |
| Saved examples stand in for random testing and miss bugs, since shrunk values collapse to equal zeros | [INT] | Risk: 0025 pins counterexamples as the durable form. Docs should say pins never replace the property |
| Step-by-step end-to-end tests break on incidental changes | [ANT] | Risk in `Test.replay` (first differing call fails, 0038) and inline snapshots |
| Cannot reproduce or verify a fix for timing bugs | [SIM], [REID] | Open until the task scheduler is designed (idea 11) |
| Test dependencies on time, disk space and randomness slip in | [SIM] | Largely avoided: services are typed (0006, 0014). Foreign code is the hole (idea 14) |
| Deep debugging through callbacks is hopeless; printing is what works | [SIM] | Good fit: `dbg` works in pure code (0014) and `--record` replays (0035) |
| Caching random numbers at startup defeats guided search | [ANT] | Avoided if draws stay on demand; say so for `Gen` |
| Whole-system determinism by patching the OS was abandoned (Facebook's Hermit) | [ANT] | Avoided: determinism at the service boundary. Foreign code and real services stay outside |
| Crashing whole database from a short, odd, parallel call sequence nobody would write | [DWT] | Sequential only: concurrent model tests wait for tasks (0033) |
| Missing fsync in someone else's software; bugs in dependencies not under simulation | [SIM] | Open. Only integration tests reach them |

## Opportunities

- **Deterministic simulation as a library feature, not a company or a C++ dialect** ([SIM], [ANT]). Typed services plus an owned scheduler plus the choice record give it to any Pynkie program, including its foreign edges through fakes. Nothing in the JavaScript world these talks mention does this (their silence, not a survey).
- **Property testing that is honest about its own strength:** statistical coverage, labeled examples, mutation score, all in the structured output agents read ([INT], [HSI]).
- **Model-checking small scopes from the same `modelRun` machine.** Explore the model alone, breadth first over small command domains, and check `invariant` before any real code exists. Lamport's advice is to check the design first, and safety matters most ([LAM]). TLA+ is a separate language; this would not be.
- **Porting oracle for TypeScript users:** run the old JavaScript function and the new Pynkie one on the same draws (0037 already has the shape). Moura's characterization testing of unknown legacy code is the same need ([MOU]). `pynkie ts bind` could scaffold the comparison test.
- **A property-kind scaffold.** `pynkie test --suggest <module>` emits invariant, postcondition, metamorphic and model-based skeletons from signatures. Hughes found 5, 16 and 5 candidates for one small tree API, so much of it is systematic ([HSI]). Include round-trip pairs (print and parse) and reference-implementation checks ([REID]).
- **Keep passing-run traces so a new invariant can be asked of past runs** without rerunning ([ANT]). The development build already records effects (0007).
- **Spec contradictions.** Executable models of a car software standard found over 200 problems, more than 100 of them in the standard itself ([DWT]). 0040's runnable doc examples are a start; `modelRun` machines as documentation go further.

## Numbers worth keeping (captions; check the papers before quoting)

- Bug-finding effectiveness on a search tree: invariants 38%, postconditions about 80%, metamorphic about 90%, model-based 100% ([HSI]).
- Mean tests to find a bug: postconditions 68, metamorphic about 60, model-based about 6 ([HSI]). So the guide should teach model-based first, then metamorphic when the model would copy the code, and always the invariant.
- AUTOSAR: about 20,000 lines of model for 1,000,000 lines of C; tests nine times shorter than existing ones ([DWT]).

## Disagreements

- **Examples.** Lamport calls specification by example a way to avoid thinking about hard cases ([LAM]). Moura says keep drawing examples from domain experts, then merge them into properties ([MOU]). Hughes keeps the intuition as labels, not as separate tests ([INT]). Pynkie's position (all three fit one `test` form) is sound.
- **Think first or run first.** Hughes: "do not think", let the tool find whether the property holds ([HSI]). Lamport: write before coding ([LAM]). Hughes also puts cheap testing before proof, because first specs are usually wrong ([DWT]).
- **How strong must properties be.** Hughes favours complete, model-based ones ([HSI]). Moura accepts weak properties beside examples ([MOU]). Wilson starts with "never crash" and no timeouts ([ANT]). These are stages, which idea 15 and `--suggest` can follow.
- **Simulation or the real thing.** Wilson's hardware power-cycling cluster found no bugs in their database, only in others' software ([SIM]); he still wants more of it, and a second, different simulator, fearing developers learn to write bugs one simulator misses ([SIM]). Antithesis bans the outside network altogether ([ANT]).

## Talks read

- [HSI]: John Hughes, "How to specify it!": five ways to find properties, with measurements.
- [LAM]: Leslie Lamport, "Thinking Above the Code": specs as initial state and next-state relation; TLA+.
- [SIM]: Will Wilson, deterministic simulation testing at FoundationDB.
- [DWT]: John Hughes, "Don't Write Tests": generation, shrinking, state-machine models, AUTOSAR and dets bugs.
- [MOU]: Romeu Moura, property-based testing for business rules in Java.
- [ANT]: Will Wilson on Antithesis: deterministic hypervisor and guided search.
- [REID]: Reid Draper, test.check: generators, shrink trees, a controlled scheduler prototype.
- [INT]: John Hughes, "Building on developers' intuitions": labels, labeled examples, statistical coverage.

[HSI]: https://youtu.be/G0NUOst-53U
[LAM]: https://youtu.be/-4Yp3j_jk8Q
[SIM]: https://youtu.be/4fFDFbi3toc
[DWT]: https://youtu.be/hXnS_Xjwk2Y
[MOU]: https://youtu.be/5pwv3cuo3Qk
[ANT]: https://youtu.be/_xJ4maWhSNU
[REID]: https://youtu.be/JMhNINPo__g
[INT]: https://youtu.be/NcJOiQlzlXQ
