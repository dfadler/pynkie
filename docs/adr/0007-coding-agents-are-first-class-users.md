# Coding agents are first-class users of the toolchain

Pynkie treats a coding agent, a program that writes Pynkie by running commands and reading their output with no editor, as a user on the same footing as a person at an editor. Everything the editor can show is also a command with structured output, and the compiler teaches the language of its own version. We chose this because a new language has no training data, so an agent knows only what the toolchain tells it, and because an agent's loop is write, check, read the result, which makes the checker's output the interface.

The language itself is not changed for agents. Purity, one instance per type and substitutable services (ADRs 0002, 0003, 0006) already give them deterministic code to check.

## Considered Options

- **Editor first, agents through the language server:** one surface to build, but agents mostly work through a shell, and what is only on hover is invisible to them.
- **A syntax designed for agents:** ADR 0004 fixes the set at two, and none of the three projects surveyed (Blood, Zero, Rattle) changes syntax for agents. They ship a guide and a checker.
- **Guide and agent skill maintained outside the compiler:** cheaper, but it drifts from the compiler an agent is actually running.

## Consequences

**Teaching**

- The compiler prints a language guide and a standard-library reference for its own version and the package's edition, in either syntax. The agent skill shipped in the npm package is generated from the same source.
- The guide's coverage is tested. What agents mark as a guess when writing from the guide alone is tracked, and each guess is answered by the guide or by a query command below.
- The error-message corpus (ADR 0003) has a section for TypeScript constructs Pynkie lacks: `throw`, `null`, `class`, loops, reassignment and `|` between types. The error names the Pynkie form, from the same translation table as the TypeScript converter (ADR 0005). It is there for people arriving from TypeScript; the evidence below found no agent writing one.

**Diagnostics**

- Every diagnostic has a stable code, a structured form with the same content as the text, and a longer explanation available by code.
- A fix is offered as an edit that a command can apply, not only as prose.
- One run reports every independent error, and an error caused by another is not reported.
- Codes and the structured form are a compatibility surface. The structured form carries a format version.

**Asking the compiler**

- The type at a position, the expanded form of a long inferred `Effect` (ADR 0006), the instances in scope and the list of trust markers (ADR 0005) are each a command.
- A hole is a placeholder expression. The compiler checks the rest of the program and reports, for each hole, the expected type, the services and failure cases allowed there, and the values in scope that fit. A release build refuses a program with a hole.
- The formatter can write inferred annotations onto exported definitions, which is how the convention in ADR 0003 is met without typing them.

**Running**

- One expression, or one file with no project around it, can be evaluated by a single command that exits. Nothing needs an interactive session.
- The test runner is part of the compiler and runs property tests that shrink a failing input. Generators join the instances the compiler derives on request (ADR 0003). A failing run prints the seed that reproduces it.
- A development build can record each effect the runtime performs and its result, and a recorded run can be replayed with the recording standing in for the services.

**Shape**

- One binary carries checking, building, testing, formatting, the guide, the language server and a Model Context Protocol server. The language server and the commands are views over the same queries, so neither can do what the other cannot.
- Command names are not decided here.

**Evidence**

- Eight agent runs wrote five of the syntax prototype's programs from a one-page guide: two syntaxes, the guide with and without a list of absent TypeScript constructs, two models, one run each. No compiler exists, so the results were read by hand.
- No run used a TypeScript construct, with or without the list. The expectation that a TypeScript-flavoured syntax pulls agents into TypeScript was not borne out.
- In the starter syntax all four runs made a card a record and then derived and wrote instances for it, which the syntax prototype's program (i) leaves undecided. No Haskell-leaning run did.
- One starter run wrapped the last expression of a `Maybe` block in `Just`, where the block already wraps it. Haskell-leaning writes the wrapping out and had no such error.
- Every run marked as a guess whether `List` has a `Show` instance, and six of eight whether a step that cannot fail fits in a block that can (ADR 0006 says it does).

Surveyed: [Blood](https://blood-lang.org/), [Zero](https://zerolang.ai/docs), [Rattle](https://github.com/anthropics/rattle).

Experiment: [guides, tasks and outputs](../prototypes/agent-guide-experiment/README.md).
