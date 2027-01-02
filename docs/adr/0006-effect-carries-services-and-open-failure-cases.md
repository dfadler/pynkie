# Effect carries its services and its failure cases, both inferred

An `Effect` says three things: what it produces, which failure cases it can end in, and which services it needs. The compiler infers the last two and merges them when effects are sequenced, so a step is written with no wrapping or conversion. We chose this over a declared failure type per module because that design makes every caller convert failures by hand and makes testing need the function under test to be rewritten to take its dependencies.

This amends ADR 0002, where `Effect` said what it produces and what it can fail with.

## Considered Options

- **One declared failure type, converted at each step (Elm):** nothing new in the type system, but every step is wrapped and a failure reaches callers nested inside each layer's type.
- **Automatic conversion through a type class (Rust):** steps read cleanly, but it needs a declared type and annotations in practice, and the sequencing syntax stops being general.
- **Inferred failure cases only:** removes the wrapping, but services are still passed by hand, so substituting one in a test means rewriting the function.

## Consequences

**Failures**

- Failure cases are declared before use, so a misspelt case is an error and one name cannot mean two things.
- Sets of failure cases appear only in failure positions: in `Effect` and in the plain result type. A pure step that can fail sequences straight into an effect block. Declared sum types (ADR 0003) remain the only general sum type.
- Handling a failure case removes it from the type. `main` is refused while any failure case is unhandled.
- A failure type written in an annotation is open: it means at least these cases. Closed is written explicitly, at `main` and on a parameter that must not fail in other ways. The same holds for services.
- Crashes are a second, untyped channel with a trace. Typed failures are for what a program expects and handles.
- An instance of a type class that adds failure cases or services to a class member writes them in its head. They are not inferred from the member's body (amended by ADR 0041).

**Services**

- A service is a named value an effect needs, such as a file system. Sequencing merges what each step needs, and `main` is refused while a service is unprovided.
- A service name has one type within an effect.
- Tests substitute a service by providing a different one. The function under test is unchanged.

**Language forms**

- Handling a failure case and providing a service are built-in forms, not library functions, because removing a case or a service from a type needs to know which one.
- An effect used both inside and outside one of those forms must be bound to a name first. As a function parameter it needs a higher-rank annotation, which ADR 0003 already makes the one annotated case.

**Tasks, cleanup and state**

- A child task is scoped to its parent and cannot outlive it. Cleanup always runs, and a task is stopped only between steps. (ADR 0042 adds the functions that start and combine tasks, and counts waiting on a foreign call as between steps.) (ADR 0051 says what a step is.)
- Cleanup cannot end in a typed failure; it must handle its own. A crash during cleanup is reported with its trace beside the original.
- Changing state is a reference created by an effect. The standard library has no state layer.

**Presentation**

- Hover shows a summary of long inferred types that expands on request.
- The error-message rules on the wayfinder map are part of this decision: every sourced complaint about this family of designs is about error messages.

**Evidence and what is unproven**

- A small checker infers the prototype's programs with no annotations, within the two limits above. Its soundness is unchecked.
- Untested: the sequencing type-class instance for an `Effect` with its services and failures filled in, annotations, and real error messages. The first is a prototype ticket.

Decided in [How failure types combine when effects are sequenced](https://github.com/dfadler/pynkie/issues/19). Prototype: [four rules for combining failure types](https://github.com/dfadler/pynkie/blob/prototype/effect-failures/docs/prototypes/effect-failures/README.md). Checker: [effect rows](https://github.com/dfadler/pynkie/tree/prototype/effect-rows-stack-safety/docs/prototypes/effect-rows).
