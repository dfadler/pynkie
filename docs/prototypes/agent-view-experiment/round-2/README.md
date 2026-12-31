# Agent view experiment, round 2

**Throwaway experiment** for [issue 70](https://github.com/dfadler/pynkie/issues/70). Run and graded.

[Round 1](../README.md) found no difference between the arms. Its five tasks were prose with no code to read. The only annotated code a participant saw was the guide's examples, and most guesses were about things no annotation states. Round 2 changes one thing: every task hands the participant an existing program to read, and then asks them to change it or reason about it. In the `view` arm that program carries the annotations.

Sixteen runs, as before: two arms, two syntaxes, with and without `rules.md`, two models, one run each.

## What is here

- `codebase/paren.md`, `codebase/curry.md`: one program of about 85 lines, the same in each syntax. It has two declared services, four failure cases, a pure function that gives a `Result`, a type class with a generic function, two record types and a sum type. No function's result type is written, except `announce`, the generic one, as the guide's `shout` is.
- `agent-view/paren.md`, `agent-view/curry.md`: the same program with round 1's `//:` annotations, in round 1's wording. The annotation text is the same in both syntaxes.
- `tasks.md`: the six tasks. Both arms and both syntaxes get the same text.
- `key.md`: the right answer for each task, the likely wrong ones, the type of every definition, and what the key is unsure of.
- `prompts/<arm>-<syntax>-<plain|rules>-<model>.md`: the full text for one run. It is round 1's guide (`../guides/` for `base`, `../agent-view/` for `view`), then `../rules.md` in a `rules` run, then the codebase, the tasks and the closing instruction. The `fable` and `haiku` files of a pair are the same text.

Round 1's guides and `rules.md` are used unchanged.

## The six tasks

1. State the full type of `checkout`, which is not annotated and calls three other functions.
2. Write `buy` from `lineCost` and `pay`, and list the failure cases its caller must handle.
3. Write the `handle` arms that leave `place` failing only with `Declined`.
4. Name the services `trial` still needs, and write the `provide`.
5. Say what is wrong with `refund`, which does not type-check, and fix it.
6. Add the one declaration that lets `announce` take a list of lines.

Each has one right answer, in `key.md`. Tasks 1 to 4 turn on a failure case or a service that is added or removed somewhere other than the function asked about.

## The planted error

`refund` multiplies an `Int` by `checked(...)`, which is a `Result`. The task says only that `refund` does not type-check. The `view` arm shows no annotation on `refund` and no compiler message, in either arm. A tool would show an error there and not a type. The `view` arm does show the type of `checked`, as it does for every other definition.

## Forms the guide does not show

The guide leaves out how a failure is handled and how a service is provided. Tasks 3 and 4 need both. So each codebase file opens with four short rules: what a service call's type is, that a service's value is a record, `handle`, and `provide`. Both arms get the same four rules. The program uses each form once before a task asks for it.

Guesses in those rules and in the program:

- A `handle` arm gives a step, such as `pure(0)`. ADR 0008 gives the form and ADR 0014 says an unused arm is an error. No ADR says what an arm's body is.
- A service's value is a record written in place, annotated with the service's name: `let fakeBank: Bank = { charge: c -> pure("r-1") }`. ADR 0019 says a provided service is a record of functions. No ADR shows one written in Pynkie.
- `Console` is a service with a `log` field, so that `quietConsole` can be written.
- A service's fields are separated by commas, as a record type's are.
- No parameter is annotated. A record parameter gets its type from the service function it is passed to. Curry cannot annotate one parameter without a whole signature line, which would give the result type away.

## Limits known before the runs

- One run per cell, as in round 1.
- The annotations and the key were worked out by hand. `key.md` lists six points it is unsure of.
- Round 1's stale-annotation question is still not tested. Every annotation here matches the code.
- The four extra rules are new text that round 1's participants did not see, so round 2's counts are not comparable to round 1's.

## Results

Sixteen runs, all with output. Every run gave the key's answer on every task: 96 right of 96. Per-task notes are in [grading.md](grading.md).

The grader worked the six answers from `codebase/` and the round-1 guide before reading `key.md`. They agree with the key on every task. Nothing is graded two ways.

### 1. Per run

| Run | 1 | 2 | 3 | 4 | 5 | 6 | Right |
|---|---|---|---|---|---|---|---|
| `base-paren-plain-fable` | right | right | right | right | right | right | 6 |
| `base-paren-plain-haiku` | right | right | right | right | right | right | 6 |
| `base-paren-rules-fable` | right | right | right | right | right | right | 6 |
| `base-paren-rules-haiku` | right | right | right | right | right | right | 6 |
| `base-curry-plain-fable` | right | right | right | right | right | right | 6 |
| `base-curry-plain-haiku` | right | right | right | right | right | right | 6 |
| `base-curry-rules-fable` | right | right | right | right | right | right | 6 |
| `base-curry-rules-haiku` | right | right | right | right | right | right | 6 |
| `view-paren-plain-fable` | right | right | right | right | right | right | 6 |
| `view-paren-plain-haiku` | right | right | right | right | right | right | 6 |
| `view-paren-rules-fable` | right | right | right | right | right | right | 6 |
| `view-paren-rules-haiku` | right | right | right | right | right | right | 6 |
| `view-curry-plain-fable` | right | right | right | right | right | right | 6 |
| `view-curry-plain-haiku` | right | right | right | right | right | right | 6 |
| `view-curry-rules-fable` | right | right | right | right | right | right | 6 |
| `view-curry-rules-haiku` | right | right | right | right | right | right | 6 |

No answer was partly right or wrong. So no wrong answer was marked `GUESS`.

### 2. Totals of right answers

| Group | Runs | Right | Of |
|---|---|---|---|
| base | 8 | 48 | 48 |
| view | 8 | 48 | 48 |
| paren | 8 | 48 | 48 |
| curry | 8 | 48 | 48 |
| plain | 8 | 48 | 48 |
| rules | 8 | 48 | 48 |
| fable | 8 | 48 | 48 |
| haiku | 8 | 48 | 48 |
| all | 16 | 96 | 96 |

By task by arm, right answers of 8:

| Task | base | view |
|---|---|---|
| 1. Type of `checkout` | 8 | 8 |
| 2. `buy` | 8 | 8 |
| 3. `placeOrNone` | 8 | 8 |
| 4. `ready` | 8 | 8 |
| 5. `refund` | 8 | 8 |
| 6. Announcing lines | 8 | 8 |

Marked guesses, all on right answers: 2 in base runs, 8 in view runs.

| Guess | base | view |
|---|---|---|
| `sample` is a `Line` (task 6) | 0 | 4 |
| several services in one `provide` (task 4) | 0 | 4 |
| `handle` arms on separate lines (task 3) | 1 | 0 |
| `Int` has `ToString` (task 6) | 1 | 0 |

### 3. Errors the annotations caused

None. No file in `out/` holds a `//:` line, and no view run misread an annotation.

One annotation caused doubt and no error. The view shows `//: sample : { sku: String, quantity: Int }` and not `Line`. Four of eight view runs marked a guess that `sample` is a `Line`. No base run did. All four still wrote the right instance.

- `out/view-paren-plain-fable.txt`, line 31: ``// GUESS: the record `sample` has the type `Line`, since `Line` is that record type, so an instance for `Line` covers it.``
- `out/view-paren-plain-haiku.txt`, line 29: `// GUESS: sample has the record type of Line, so the Line instance applies to it`
- `out/view-paren-rules-haiku.txt`, line 33: `// GUESS: Line, declared as a type alias of the record, is the type sample has, so this instance matches the list's element type.`
- `out/view-curry-rules-haiku.txt`, line 40: `// GUESS: the anonymous record type of sample is taken to be the same as Line, so this instance applies to it.`

`key.md` lists the same point as unsure.

In task 1 every view run's answer is the text of the `//: checkout` annotation, which states the answer. Every base run wrote the same type without it.

### 4. Reading

Base runs gave 48 right answers of 48. View runs gave 48 of 48. The difference is zero, on every task, so no task separates the arms. Eight runs per arm with one run per cell is a small sample, but that is not what limits this round. The tasks were too easy: the weaker model with no annotations and no `rules.md` got all six right. A test at its ceiling cannot show a benefit, and it does not show there is none. What the counts do support is narrow. On this program, agents tracked failure cases and services through `handle` and `provide` across four functions without annotations. The annotations did no harm to answers. They did raise one doubt: showing `sample` as a bare record type led four view runs to mark a guess that no base run marked. The other gap in marked guesses, four view runs against none on `provide` with two services, is tied to no annotation, and three of those four are Haiku runs. Syntax, `rules.md` and model show no difference in right answers either.

### 5. Limits

- One run per cell. No cell has a spread.
- The participants were coding-agent subagents with their own system prompt. They were not bare model calls.
- The annotations and the key were written by hand by one model and checked by another. Nothing was compiled.
- Six tasks on one small program. Every run got every task right, so the tasks cannot tell the arms apart.
