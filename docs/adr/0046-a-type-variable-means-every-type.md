# A type variable in an annotation means every type

A lowercase type name in an annotation is a promise that the definition works for every type, and a definition with a complete annotation may call itself at a different type. We chose this because it is what a TypeScript writer means by a generic parameter, and because an annotation that silently narrows to one type would say something false about the function.

## Decisions

- **For all.** In `fn first(xs: List<a>): Option<a>`, `a` stands for any type. A body that needs `a` to be one type is an error that names that type, with a fix that writes it. `_` still leaves a part to inference (ADR 0017).
- **Scope.** A variable named in a definition's signature is in scope in its body: an annotation inside that uses the same name means the same type. A local annotation may introduce new names.
- **Constraints.** An annotated definition lists its constraints in `where` (ADR 0027). A missing one is an error whose fix adds it. Without an annotation they are inferred.
- **An unknown uppercase name** is an error. Where it looks meant as a type variable, as `T` does, the error names the lowercase form.
- **Polymorphic recursion** is allowed when the definition's annotation is complete, with no `_`. Without one, every recursive use has one type, and a mismatch says to add the annotation. In a mutually recursive group, each member used at another type needs its annotation.

## Considered Options

- **A variable as something the checker may narrow:** the annotation stops being documentation.
- **Variables local to the signature only:** a local helper could not name its parent's type.
- **No polymorphic recursion:** nested data types could not be traversed.
- **Polymorphic recursion inferred:** inference for it is undecidable.

## Consequences

- This adds a second case where an annotation is required, beside higher-rank types (ADR 0003).
- Polymorphic recursion can build a new instance at each depth, so the compiler cannot remove every type-class dictionary (ADR 0003), and any specialiser needs a limit.
- Nothing was built or run. The sequencing-class checker has not been tried with rigid variables.
- Not decided here: when a `let` binding is generalised, and how failure and service sets written with variables behave.

Decided on 2027-01-02. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issues: [172](https://github.com/dfadler/pynkie/issues/172), [179](https://github.com/dfadler/pynkie/issues/179).
