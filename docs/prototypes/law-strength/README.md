# Do laws reject wrong code?

Experiment 1 from [the research report](../../research/ai-proofs-and-program-generation.md), run 2027-01-01. Throwaway code: ten small list, number and parsing functions, with property laws run on 2,000 random inputs each.

## Run

Node 26, no dependencies. `WIDE=1` adds long lists, long runs, large numbers and odd strings to the law inputs.

```bash
WIDE=1 node run.ts ./laws2.ts ./holdout.ts
```

## Wrong implementations that passed every law

| Laws | Inputs | First batch (`mutants.ts`) | Harder batch (`holdout.ts`) |
|---|---|---|---|
| First draft (`laws.ts`) | narrow | 16 of 60 | 41 of 54 |
| First draft | wide | 16 of 60 | 19 of 54 |
| Tightened (`laws2.ts`) | narrow | 0 of 60 | 35 of 54 |
| Tightened | wide | 0 of 60 | 2 of 54 |

Both batches were written by agents that saw only the signatures and one-line descriptions. A wrong implementation counts only if it differed from a reference implementation within 20,000 wide inputs; six in the harder batch never did, and are left out.

## What it shows

- **Weak laws pass obvious cheats.** A search that always returns -1 passed the first draft, which checked only the indexes it claimed to find.
- **Strong laws are not enough with weak inputs.** With narrow inputs the tightened laws still passed 35 of 54. Bugs that appear only past some length or size were never exercised.
- **A survivor can be a hole in the spec.** The two left are in `parseInt10`: one rejects leading zeros, which no law requires it to accept; one rejects numbers beyond the safe integer range, which the description never settles.

## Limits

- `laws2.ts` was written after reading the first batch's survivors, and the wide inputs after seeing the harder batch misbehave too rarely. Neither score is from unseen cases.
- The harder batch was asked to favour large and unusual inputs, which is what wide inputs target.
- The functions are tiny and pure, and the same model family wrote the laws and both batches.
- Several tightened laws nearly restate the implementation (`clamp`, the `parseInt10` pattern). That will not scale to larger programs.
- The time a person needs to understand a survivor was not measured.

## For Pynkie

The checker's report should say what inputs were tried, not only that the laws passed. Mutation testing of the laws is cheap and found real gaps, so it is a candidate built-in.
