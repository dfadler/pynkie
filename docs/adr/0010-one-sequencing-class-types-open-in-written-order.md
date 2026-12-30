# One sequencing type class, and a type's parameters open in written order

Sequencing with `<-` is one ordinary type class with `pure` and `bind`, and `Option`, `List`, `Result` and `Effect` are all instances of it. `Effect` needs no special case: every library effect is open in its failures and services (ADR 0006), so the steps of a block merge by row unification underneath one instance. Two prototype checkers infer every test program this way with no annotations.

Because `Effect` is written value first (ADR 0008), a type class over type constructors cannot take a type's last parameter as Haskell does. Instead every type opens its parameters in the order they are written: `instance Seq Effect<_, failures, services>`, `instance Seq Result<_, e>`. This is the type-class feature ADR 0003 did not record.

## Decisions

- A type's parameters open in written order, first parameter first. This is one rule for all types; nothing is declared per type or per instance.
- An instance at a position the type does not open is refused where it is declared, so a type has at most one instance of a given type class.
- A second position is reached through a type class over the type with two open parameters: `class MapFailure p { mapFailure : (e -> x) -> p<v, e> -> p<v, x> }`, `instance MapFailure Result<_, _>`.
- `handle` and `provide` remain language forms on `Effect` (ADR 0006). A function that uses one is inferred as an `Effect` function, not a generic one.
- Hover and error messages show a step's own declared type, not the merged type of the block it sits in. This is a rule for the error-message corpus.

## Considered Options

- **Each instance names its open position:** any one-parameter type class can sit on any position, and this was the first decision here. Built; 61 of 61 programs pass. It refuses a generic function that uses two type classes over different positions of one value until that value is annotated, makes unification wait on instances, and needs a rule tying a subclass instance to its superclass's position. Replaced once the per-type design was built and removed all three.
- **An opening order declared per type:** what the second prototype built. A type variable's parameters are then listed in opening order, so `p<x, y>` can mean `Pair<y, x>`. The fixed written-order rule removes that cost.
- **A graded or indexed class, or rows as an associated type:** each step would keep its own rows and closed rows could be sequenced, but `Option` and `List` would need dummy indices or a second class, so `<-` would stop being one type class. Compared on paper only.
- **The last parameter is always the open one, as in Haskell:** needs nothing new, but breaks value-first `Effect`. Forcing it broke 39 of the 61 test programs.

## Consequences

- Unification is the ordinary one for higher-kinded types: `m<a> = f<b>` always means `m = f` and `a = b`.
- A function generic over two positions is inferred with a constraint on a partly applied variable, such as `Seq m<_, Text>`. It appears only in such functions.
- The order of a type's parameters is part of its API: reordering them breaks its instances. A type whose "interesting" parameter is not first needs a wrapper type to get an instance there.
- Mapping over `Effect`'s failures or services needs a type class over rows, which is not built. A third position needs a three-parameter type class or a wrapper.
- A closed annotation cannot be sequenced with a step that adds a failure case. This is why annotations are open by default (ADR 0006).
- A helper or effect passed as a parameter is not generic; bound to a name with `let`, it is (ADR 0006's existing limit, confirmed under the type class).
- Tested: the second prototype passes 66 of 66 programs with the order declared per type, and supports declaring every type in written order. Not tested: the written-order rule as a fixed language rule with no declaration.
- Not proven: soundness of rows together with type classes, and of generalising let-bound effects. Not built: instances with their own constraints, multi-parameter type classes with functional dependencies, and higher-rank annotations combined with type classes.

Decided in [Sequencing type class over an Effect with inferred services and failures](https://github.com/dfadler/pynkie/issues/25). Prototype: [one sequencing class over Option and a row-carrying Effect](https://github.com/dfadler/pynkie/blob/prototype/sequencing-class/docs/prototypes/sequencing-class/README.md).
