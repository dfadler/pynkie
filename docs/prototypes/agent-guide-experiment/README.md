# Agent guide experiment

**Throwaway experiment** behind the Evidence section of [ADR 0007](../../adr/0007-coding-agents-are-first-class-users.md). Eight agent runs wrote five of the [syntax prototype's](https://github.com/dfadler/pynkie/blob/prototype/syntax-feel/docs/prototypes/syntax-feel/README.md) programs from a one-page guide and nothing else. No compiler exists; the outputs were read by hand.

- `starter.md`, `haskell.md`: the guide for each syntax. They assume the undecided details of [issue 22](https://github.com/dfadler/pynkie/issues/22): `;` separators, postfix `?` sequencing in starter, `Maybe`, and each syntax's own `Effect` parameter order.
- `rules.md`: the "what Pynkie does not have" section, appended to the guide in the `rules` runs.
- `tasks.md`: programs (a) to (e) described in prose.
- `out/<syntax>-<plain|rules>-<model>.txt`: what each run wrote. `plain` runs had the guide alone. The model is the one requested; it was not confirmed.

Each agent was told to read only its guide and the tasks, and to mark anything the guide did not cover with a comment starting `GUESS`.

## Round two

`round-2/` repeats the experiment with guides rewritten to the syntax of ADR 0008 ([pull request 28](https://github.com/dfadler/pynkie/pull/28), not merged when this ran): `paren.md` and `curry.md`, with `<-` sequencing, `Option`, `with` for record update, line ends in place of `;`, value-first `Effect` and data-last library functions. `tasks.md` and `rules.md` are shared with round one. Services and the spelling of failure sets (ADR 0006) are left out of both guides: a failure is a declared sum type in `Effect`'s second position.
