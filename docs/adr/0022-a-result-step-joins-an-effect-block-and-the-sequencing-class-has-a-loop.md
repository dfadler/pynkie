# A `Result` step joins an `Effect` block, and the sequencing class has a loop

A step whose type is a `Result` may be written bare in a block the checker knows is an `Effect`, and its failure cases merge into the block's. The sequencing type class gains a third operation, `loop`, with a default written with `bind`. We chose the first because a TypeScript writer expects a plain value to work where an awaited one does, and ADR 0006 already promised it; and the second because ADRs 0005 and 0013 require a stack-safe loop that ADR 0010's `pure` and `bind` do not provide.

This keeps ADR 0006's sentence "a pure step that can fail sequences straight into an effect block" true as written, and it amends ADR 0010 twice: the class has three operations, and a block with a lifted step is no longer only sugar for `bind`.

## Decisions

**A `Result` step in an `Effect` block**

- **The rule:** the checker infers every step of a block. If the block is known to be an `Effect`, each step known to be a `Result` joins it, with the step's failure cases merged into the block's.
- **When a block is known to be an `Effect`:** one of its steps or its last line is an `Effect`; or it has an annotation that says so, which is checked before the steps; or it is `main` or sits under `handle` or `provide` (ADR 0010).
- **A block with no `Effect`:** it is checked by ADR 0010's plain rule, so a block of `Result` steps is still a `Result`.
- **The explicit function:** `Effect.fromResult : Result<a, e> -> Effect<a, e, s>` is an ordinary library function, for the cases the rule cannot see.
- **What the rule cannot see:** a step that is a parameter is taken to be an `Effect`, and a helper generic over any sequencing type cannot be given both a `Result` and an `Effect`. These programs are refused with a message that says the step is a `Result` and the block is an `Effect`, names `Effect.fromResult`, and offers the edit as a fix.
- **Hover:** a lifted step shows its own type, the `Result`, not the block's merged failure cases (ADR 0010's rule).
- **Other sequencing types:** the rule is about `Effect` only. A user-defined sequencing type ships its own conversion function.

**An `Option` step in an `Effect` block**

- An `Option` is never lifted. `Option.toResult(NoPath)` names the failure case (ADR 0021), and a bare `Option` step in an `Effect` block is an error that names that fix.

**The loop**

- **Signature:** `loop : (a -> m<Step<a, b>>) -> a -> m<b>`, with `type Step<a, b> = Loop(a) | Done(b)`. The function comes first and the start value last (ADR 0008). `Step` is an ordinary sum type declared with the class.
- **Where:** a member of the sequencing type class, beside `pure` and `bind`. A function generic over any sequencing type may recurse with no extra constraint.
- **Default:** `loop(f, a) = bind(f(a), s -> match s { Loop(a2) -> loop(f, a2); Done(b) -> pure(b) })`. An instance that writes only `pure` and `bind` gets it.
- **The stack-safe declaration:** an instance declares whether its `bind` is already stack-safe, as `Effect`'s is because the runtime runs it in a loop. For such an instance the default is accepted as constant-stack, and the compiler does not rewrite its recursion onto the loop.
- **The law:** `loop` must equal its defining equation, the default above. The standard library ships a check an instance author calls from a test: it compares the two on generated inputs and runs a deep loop.

## Considered Options

- **Always an explicit `Effect.fromResult`:** nothing new in the checker and a block stays sugar for `bind`, which is what every surveyed language does. It makes ADR 0006's sentence false, and the first program's bare step becomes an error.
- **A `Lift` type class:** one mechanism for every sequencing type, but a block that ends in `pure` has no determined type (5 of the option sheet's 21 programs end ambiguous), and it needs two-parameter type classes, which are not built.
- **`Result` is an `Effect` with no services:** every program passes by ordinary unification, but a failing value stops being data: it cannot be matched in pure code, an exported pure parser returns a `Promise`, and a list of results has no equality.
- **A named block form, `do Effect { }`:** settles the block's type before its steps, at the cost of two block forms in both syntaxes. The annotation, `main`, `handle` and `provide` already say it where it matters.
- **Lifting an `Option` with a built-in failure case:** a failure case nobody wrote appears in the block's type.
- **The start value first:** reads as "from this state, repeat", against ADR 0008's order.
- **`Result` as the step type:** no new type, but `Err` would mean "go round again".
- **The step as two functions:** no step type, but it needs a higher-rank type, the one case ADR 0003 makes users annotate.
- **No operation, only a law that `bind` runs in constant stack:** `Option` and `List` could not be plain data, and ADRs 0005 and 0013 say "operation".
- **A member with no default:** every instance author writes a loop, including for types nobody loops over.
- **A subclass for the loop:** a generic function would gain a constraint when its body becomes recursive, though nobody wrote `loop`.
- **Documenting the law without a check:** an instance that breaks it gives wrong results only after the compiler's rewrite, far from the instance.

## Consequences

- The sequencing syntax has a rule that names two types, `Result` and `Effect`. ADR 0006 turned down Rust's automatic conversion partly to keep that syntax general; this is a narrower exception with the same cost.
- A block is not only sugar for `bind`. Moving a step out into a function that takes it as a parameter can turn an accepted program into a refused one, and the targeted message is what tells the author why.
- The rule looks at what is known when the block is checked. The option sheet's checker accepted 11 of its 21 programs and refused 10, with none ambiguous; the checker's soundness is unchecked, as ADR 0010 says of its own.
- The first program's argument step is accepted as the slice inventory wrote it.
- The error-message corpus gains two entries: a `Result` step the rule cannot see, and a bare `Option` step.
- `Step`, `Loop` and `Done` are new standard library names, and the sequencing class is in ADR 0021's base layer, so they are too.
- An instance author who writes neither `loop` nor the declaration gets a default that is safe in depth through ADR 0013's twins but uses memory in proportion to depth. Nothing tells them which they got unless the declaration is required to be written one way or the other.
- `List`'s instance is the hard one to write: it needs a work list in the order `bind` would visit.
- Not decided here (the first is since decided by ADR 0027, a marker type class): how the stack-safe declaration is spelt and whether it must always be written, the name of the law-check function, whether the compiler can put recursion onto the loop for user-defined sequencing types (issue 49, whose prototype reports "yes, with limits"), and where a `Result`'s failure cases go in a user-defined sequencing type.

Decided with the project owner on 2026-12-31 in [issue 60](https://github.com/dfadler/pynkie/issues/60). Option sheet: [sequencing gaps, Part A](https://github.com/dfadler/pynkie/blob/prototype/sequencing-gaps/docs/prototypes/sequencing-gaps/README.md).
