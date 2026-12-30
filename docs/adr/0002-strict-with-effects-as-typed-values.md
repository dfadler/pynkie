# Strict evaluation, with effects as typed values

Pynkie is strict, has no mutation in source, and expresses effects as values of one `Effect` type that pure code builds and sequences and only the runtime performs, starting from `main`. We chose this over an Elm-style managed runtime because Pynkie is general-purpose (CLIs, servers and libraries as well as UIs), and a typed-value model can host an Elm-style architecture as a library while the reverse is not true.

## Considered Options

- **Managed effects and ports (Elm):** the strongest guarantee and no effect typing, but every program must fit one architecture and JavaScript is reachable only by messages.
- **Two effect types for sync and async (PureScript's `Effect` and `Aff`):** mirrors JavaScript's split, but forces explicit lifting between two worlds. Pynkie has one type and a runtime that handles async.
- **Effect rows and handlers (Koka):** types would say which effects, but it is the largest compiler investment and research-grade on JavaScript.
- **Lazy evaluation (Haskell):** needs a runtime, adds overhead on JavaScript and makes memory use hard to predict.

## Consequences

- Failure is part of an Effect's type, and pure code has no `throw`.
- An Effect's type also carries the services it needs, and its failure cases are inferred and merged (amended by ADR 0006).
- There is no way to run an Effect from pure code: nothing like `unsafePerformIO`.
- The one place purity rests on trust is a foreign function declared pure with an explicit trust marker, which the compiler can list (amended by ADR 0005).
- Compiled output carries a small runtime to schedule async effects.
- Effect code gets sequencing sugar; its form is decided in [Syntax feel: the same programs in candidate syntaxes](https://github.com/dfadler/pynkie/issues/10).
- Non-termination and crashes are not tracked by the type system.

Decided in [Purity, effects and evaluation order](https://github.com/dfadler/pynkie/issues/6). Research: [effect models](https://github.com/dfadler/pynkie/blob/research/effect-models/docs/research/effect-models.md).
