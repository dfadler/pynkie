# Agent view experiment, round 2

**Throwaway experiment** for [issue 70](https://github.com/dfadler/pynkie/issues/70). Prepared, not yet run.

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

Filled in after the runs.
