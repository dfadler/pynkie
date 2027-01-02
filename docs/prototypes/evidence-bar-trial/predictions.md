# Predictions for dfadler/pynkie#143, written before any material or run exists

## Question 2: naming case fields at a use (two arms, Paren only)
- A = ADR 0017 (positional). B = A plus optional names at construction and in patterns.
- Metric: answers with at least one field put in or read from the wrong position or name.
- Predict: A has such an error in at least 10% of answers; B has less than half of A's rate.
- Against: B's rate is not below A's, or the named form causes more errors than it prevents.
- No verdict: A has no such errors (ceiling).

## Questions 1 and 3: habits (what is written when the guide is silent; arm A)
- ?. or ?? appears in at least 50% of answers to a task that invites it. Under 10% would mean defining them is not urgent.
- Named or defaulted arguments appear in under 10% of answers.

## Runs
Bare `claude -p`, no tools, no customizations. Models claude-haiku-5-5 and claude-sonnet-5-6. 8 runs per arm per model, 32 total.
Known shortfall against the bar: one model family only; no compiler, so a model grades.
