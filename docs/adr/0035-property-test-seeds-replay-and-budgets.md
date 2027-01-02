# A property test's seed is random, replay is by flag, and budgets count runs

A property test draws a fresh random seed on every run and reports it; `pynkie test --seed` and `--record` replay a failure; and every budget is a count of runs, never a length of time. We chose a random seed because a fixed one tests the same hundred inputs forever, and counted budgets because a budget in seconds makes the same test pass on one machine and fail on another, against ADR 0005.

ADR 0025 decided that a failure reports a seed and a shrunk record and that `pynkie test` accepts either. It left the flags, the default seed and the budgets open. This is the part of issue 107 the first slice needs; the rest of that ticket stays open.

## Decisions

- **The default seed** is random per run of `pynkie test`. One seed is drawn for the run and each property derives its own from it and the test's name, so adding a test does not change the inputs of another.
- **The seed is always reported,** in the run's first event of structured output (ADR 0015) and in the text summary, not only on failure.
- **Replaying:** `pynkie test --seed=<seed>` repeats the run's search. `pynkie test --record=<record> <test name>` runs one shrunk case directly (ADR 0025).
- **The record's text form** is an opaque string that begins with a version. It is for copying, not for editing by hand.
- **No file of past failures is kept.** The durable form of a failure is the counterexample pinned in source as an explicit example (ADR 0025).
- **Budgets,** each a count:
  - 100 cases for each property;
  - at most 10 discarded runs for each case asked for, after which the property is reported as discarding too much (ADR 0025's diagnostic);
  - at most 2,000 runs of the property while shrinking one failure.
- **Where a budget is set:** `--cases=<n>` on the command line for a run, and per property in source. The per-property form belongs to the `Test` module.
- **Both build modes** use the same seed in one run, so a case that fails in one mode is the same case in the other (ADR 0005).

## Considered Options

- **A seed derived from the test's name alone:** every run is reproducible with no flag, and the same inputs are tried forever.
- **A fixed seed in continuous integration and a random one locally:** a failure found locally may not appear in the run that guards the branch; a project that wants it writes `--seed` in its own script.
- **A file of failing records, committed:** ADR 0025 found that a stored record stops reading or stops failing when a generator changes.
- **A time limit on shrinking:** the shrunk counterexample would differ between machines.
- **Budgets set in `pynkie.toml`:** a project-wide knob for something that varies by property. It can be added later without changing a test.

## Consequences

- A test run can fail on one run and pass on the next. The report carries what is needed to repeat it, and a flaky-looking failure is a real counterexample.
- A continuous integration log must keep the seed line, or a failure there cannot be repeated.
- The three numbers are first guesses with no measurement behind them. They are defaults, not limits, and changing a default changes which inputs a project's tests see.
- 2,000 shrink runs of a slow property is slow. The count bounds it but nothing reports progress.
- Not decided here, and left on issue 107: selecting tests by name, file or module; shared set-up; a time limit per test; running in parallel; watch mode; and coverage.

Decided on 2026-12-31. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [107](https://github.com/dfadler/pynkie/issues/107), in part.
