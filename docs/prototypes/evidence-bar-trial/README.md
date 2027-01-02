# Evidence bar trial: issue 143

**Throwaway experiment.** A first trial of [the evidence bar](../../research/evidence-bar.md) on [issue 143](https://github.com/dfadler/pynkie/issues/143): named arguments, named case fields, and `?.` and `??`. Run on 2027-01-01.

## Result: no verdict

The pilot on the current design (positional case fields, ADR 0017) had no field-position mistakes, so the trial stopped before the second design. 4 of the planned 32 runs were made.

| Question | Prediction | Pilot, 4 answers |
|---|---|---|
| Positional case fields cause mistakes | At least 10% of answers | 0 of 4: no verdict |
| `?.` or `??` written unprompted | At least 50% | 0 of 4: against the prediction so far |
| Named or default arguments written unprompted | Under 10% | 0 of 4: each used a settings record |

Four answers is a very small sample, in Paren only.

## An objection that needs no sample

```text
type Box { Box(left: Int, top: Int, right: Int, bottom: Int) }
let b = Box(0, 0, 80, 24)
```

Reorder the declaration to `left, right, top, bottom` and `b` still typechecks and means something else. Optional names protect only the places where someone chose to write them. This is an argument from the rules; no compiler exists to show it.

## Grades

One grader, not told which model wrote which answer, read the four answers against `key.md`.

| Run | Field errors, tasks 1-3 | Task 4 | Task 5 |
|---|---|---|---|
| a-haiku-1 | 0 | wrong when `config` is `None` | correct |
| a-haiku-2 | 0 | correct | correct |
| a-sonnet-1 | 0 | correct | asked-for values correct; the function also puts the unit on the sum |
| a-sonnet-2 | 0 | correct | correct |

## Guide gaps the answers ran into

- Whether a string literal may sit inside `${ }`.
- Whether a multi-line `do { }` inside an open `(` still separates its statements.
- Whether a list may end in a trailing comma.

The task writer also could not confirm the signature of `Env.get` from the decisions on `main`.

## Files

- `predictions.md`: written before the materials and runs.
- `guide-a.md` (current design), `guide-b.md` (adds optional field names, never run).
- `tasks.md`, `key.md`: written by a separate agent that did not see the predictions.
- `out/`: the four raw answers, `a-<model>-<n>.md`. The model is the one requested; it was not confirmed.

## Limits

- The participants were coding-agent subagents, not bare model calls, and may have carried the maintainer's instructions and project memory. A bare command-line call could not log in.
- One model family. A model graded, with no compiler.
- The task writer and grader were started without a model override.
- Cost: about 510,000 subagent tokens for the task writer, four answers and grader.
