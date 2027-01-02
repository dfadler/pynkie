# The evidence bar: a proposal

**Status:** proposed, not adopted. Tried once, on [issue 143](https://github.com/dfadler/pynkie/issues/143) ([trial](../prototypes/evidence-bar-trial/README.md)).

It is meant for a standards body made of people, organizations and models: something for model members to do from the first proposal, before any membership rules exist.

**A claim about how Pynkie reads or gets written needs a test that could have shown it was wrong.** Taste and design arguments still count, but they are not presented as evidence.

## How much a proposal needs

| Proposal changes | Evidence required |
|---|---|
| Wording or tooling, with no change to the language | None |
| Spelling or library names | Newcomer test |
| Meaning or types | Newcomer test, two independent implementations from the spec text, and an objector round |
| Breaks existing code | All of that, plus a migration of every Pynkie program there is |

A newcomer test gives fresh models only the guide and tasks, before and after the change.

## Rules

1. **Predict first.** Before any run, the author writes what should improve, by how much, and what result would sink the proposal.
2. **Compare like with like.** Old and new use the same tasks, models, prompts and run count, both rerun fresh.
3. **Prove the test can fail.** Pilot the old design first. If it makes none of the mistakes the proposal is about, stop: the result is "no verdict", not "no difference".
4. **Separate the parts.** The author does not write the tasks or grade them, and the grader does not know which answer is which.
5. **More than one model family, and repeated runs.** Start at 8 runs per arm per model. That is a guess to tune, not a calculated sample size.
6. **Machines grade where they can.** Once there is a compiler, "does it typecheck and pass" replaces a model's opinion.
7. **Publish everything:** prompts, model names, raw answers, grades and cost.

## What comes out

Each test reports **supports**, **against** or **no verdict**. It informs the decision and does not make it: something may be adopted against the evidence if the record says why.

An objection meets the bar with one program and what goes wrong with it. One real counterexample needs no sample size.

## What it cannot tell you

A fresh model is not a fresh person. It already knows TypeScript and Haskell, and it cannot say how a design feels after a year of use. The results are evidence about first contact and about agents; people's reports outweigh them elsewhere.

## Open

- How to run a model with no project instructions or memory (the trial could not).
- Who holds a model seat, how it is configured, and when it earns a vote.
- The run count in rule 5.

## Outcomes

See `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| Adopt the evidence bar: tiers by change kind, predict first, pilot, independent grading, publish everything. | fog | #2 |
| Find a way to run a model with no project instructions or memory. | fog | #2 |
| Decide who holds a model seat, its configuration and when it votes. | decided | #183 |
| Tune the starting run count of 8 per arm per model. | fog | #2 |
