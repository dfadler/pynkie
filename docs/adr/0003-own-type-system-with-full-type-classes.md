# Own type system, fully inferred, with Haskell-style type classes

Pynkie has its own type system, designed for inference and only resembling TypeScript in how annotations are written. Every type can be inferred, with one exception below. It has declared sum types, structural records, no `null`, `undefined` or `any`, and type classes with higher-kinded types. We chose the full type-class design over a smaller one because the maintainer wants the Haskell style of programming (one `map`, generic sequencing, abstraction over effects) from the start, and because ordinary type classes are the same system restricted to plain types, so there is nothing to stage.

## Considered Options

- **TypeScript's type system:** subtyping, untagged unions and `any` do not combine with full inference anywhere we found. This also rules out one grammar that accepts both pure TypeScript and Pynkie.
- **No type classes (Elm):** simplest, but equality and ordering become compiler magic and nothing is generic over containers.
- **Type classes over ordinary types only (Rust traits without higher-kinded types):** readable as interfaces with generics, but every container needs its own `map` and the sequencing syntax is tied to `Effect`.

## Consequences

- Types are inferred everywhere; annotations are optional. The exception is higher-rank types (a function taking a generic function), which need an annotation. Exported definitions must be annotated when a package is published; this was first recorded as a convention and amended by ADR 0011. (ADR 0046 adds a second exception, polymorphic recursion, and says what a type variable means.)
- Sum types are declared and named, and matching on them must be exhaustive. There are no untagged unions such as `string | number`. Inferred sets of declared failure cases exist in failure positions only (ADR 0006).
- Records are structural and inferable as "any record with these fields".
- Absence is an explicit optional type. Its name is decided in [Syntax feel: the same programs in candidate syntaxes](https://github.com/dfadler/pynkie/issues/10).
- A type has one instance per type class across the whole program, declared in the package that defines the type or the type class, or in the application (first recorded as "beside the type or the class"; amended by ADR 0011). Different behaviour needs a wrapper type.
- Type classes may take several type parameters, with functional dependencies to keep inference working.
- Deriving is a mechanism, not a fixed list: the compiler exposes a generic description of any type, and a library can derive instances of its own type class from it. Equality, ordering, printing and mapping are built in; JSON encoding and decoding, matching fields by name, is the first use outside them (amended with ADR 0005).
- The sequencing syntax works for any type with the right type class, not only `Effect`.
- The costs of this design are answered by requirements, not by removing features:
  - Error messages are a design requirement with their own test corpus, and never mention kinds the user did not write.
  - The standard library offers concrete names such as `List.map` alongside the general ones, so the general vocabulary is opt-in.
  - The compiler must remove type-class overhead wherever the type is known. See [Runtime cost of type classes in compiled JavaScript](https://github.com/dfadler/pynkie/issues/16).
  - The standard library's class hierarchy can change through language editions and shipped codemods.

Decided in [Type system: inference, data types and type classes](https://github.com/dfadler/pynkie/issues/7). Research: [pure TypeScript as Pynkie](https://github.com/dfadler/pynkie/blob/research/pure-typescript/docs/research/pure-typescript-as-pynkie.md).
