# One sequencing type class, and each instance names its open position

Sequencing with `<-` is one ordinary type class with `pure` and `bind`, and `Option`, `List`, `Result` and `Effect` are all instances of it. `Effect` needs no special case: every library effect is open in its failures and services (ADR 0006), so the steps of a block merge by row unification underneath one instance. A prototype checker infers 61 of 61 test programs this way with no annotations.

Because `Effect` is written value first (ADR 0008), an instance says which parameter of its type is the open one: `instance Seq Effect<_, failures, services>`, `instance Seq Result<_, e>`. This is the type-class feature ADR 0003 did not record.

## Decisions

- An instance names its open position. A type class over type constructors is not limited to a type's last parameter.
- A type has at most one instance of a given type class, whichever position it opens. A second instance over another position of the same type is refused where it is declared.
- An instance of a type class opens the same parameter as the instance of its superclass on that type.
- `handle` and `provide` remain language forms on `Effect` (ADR 0006). A function that uses one is inferred as an `Effect` function, not a generic one.
- Hover and error messages show a step's own declared type, not the merged type of the block it sits in. This is a rule for the error-message corpus.

## Considered Options

- **A graded or indexed class, or rows as an associated type:** each step would keep its own rows and closed rows could be sequenced, but `Option` and `List` would need dummy indices or a second class, so `<-` would stop being one type class. Compared on paper only.
- **One open position fixed per type:** never needs the annotation below, and reaches a second position through a class over a two-parameter type. Not built or tested, and less flexible.
- **The last parameter is always the open one, as in Haskell:** needs nothing new, but breaks value-first `Effect`. Forcing it broke 39 of the 61 test programs.

## Consequences

- A generic function that uses two unrelated type classes over different positions of one value needs an annotation on that value.
- A closed annotation cannot be sequenced with a step that adds a failure case. This is why annotations are open by default (ADR 0006).
- A helper or effect passed as a parameter is not generic; bound to a name with `let`, it is (ADR 0006's existing limit, confirmed under the type class).
- Not proven: soundness of rows together with type classes, and of generalising let-bound effects. Not built: instances with their own constraints, multi-parameter type classes with functional dependencies, and higher-rank annotations combined with type classes.

Decided in [Sequencing type class over an Effect with inferred services and failures](https://github.com/dfadler/pynkie/issues/25). Prototype: [one sequencing class over Option and a row-carrying Effect](https://github.com/dfadler/pynkie/blob/prototype/sequencing-class/docs/prototypes/sequencing-class/README.md).
