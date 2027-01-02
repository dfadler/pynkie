# Declaring type classes, instances and operators

A type class is declared with `class` and an instance with `instance`, their parameters go in angle brackets like every other type application, and their members are written as each syntax writes a definition. An operator is defined by naming the function it stands for and an existing operator it groups like. We chose these forms so that the first standard library can be written in source with no rule that exists only for it, and so that a reader meets as little new syntax as possible: the body of a class is definitions, `extends` means what it means in TypeScript, and an operator's grouping is one the reader already knows.

Earlier ADRs wrote `class` and `instance` in examples without deciding the form. This decides it, and it amends ADR 0010's examples, which juxtapose parameters as ADR 0018 later made an error.

## Decisions

**Type classes and instances**

- **Keywords:** `class` declares a type class and `instance` declares an instance. A TypeScript-style class, with a constructor or fields, is an error that names the fix.
- **Parameters and heads use angle brackets:** `class Seq<m>`, `instance Seq<Result<_, e>>`, `class MapFailure<p>`. The juxtaposed form, `class Seq m`, is an error that names the fix. A constraint is written as a head is: `Ord<a>`.
- **Members:** a member is a definition with no body, in each syntax's own form: `fn show(value: a): String` in Paren, `show : a -> String` in Curry.
- **Defaults:** a default is a member with a body. An instance may leave out a member that has one.
- **Instance bodies:** ordinary definitions in the syntax's own form, one per member.
- **A superclass** is written with `extends`: `class Ord<a> extends Eq<a> { ... }`.
- **A constraint** is a trailing `where`: `fn sort(xs: List<a>): List<a> where Ord<a>`, and `instance Show<List<a>> where Show<a> { ... }`. In Curry the clause follows the signature line. Constraints are inferred, so `where` is written only where an annotation is (ADR 0011).

```text
class Ord<a> extends Eq<a> {
  fn compare(left: a, right: a): Ordering
  fn max(left: a, right: a): a = if (compare(left, right) == Less) right else left
}

instance Show<List<a>> where Show<a> {
  fn show(items) = "[${String.join(", ", List.map(show, items))}]"
}
```

**The stack-safe declaration (ADR 0022)**

- An instance says its `bind` is stack-safe by having an instance of a marker type class: one with no members that extends the sequencing class. It is optional, and absent means not stack-safe, so the compiler rewrites that instance's recursion onto `loop` and twins cover the rest (ADR 0013).

**Operators**

- **Definition:** `operator <> = append like +`. It names the function the operator stands for (ADR 0008) and an existing operator whose precedence and associativity it takes.
- **The ladder is fixed.** The built-in operators form it, in JavaScript's order. A new operator cannot create a level between two of them.
- **Properties** are clauses in braces after the definition, as a foreign declaration's are (ADR 0017). The pipe's is `fillsLastArgument`: `operator |> = Function.pipe like || { fillsLastArgument }`.
- **An operator may stand for a type class member,** which is how `+` reaches the numeric classes of ADR 0012.
- **Spelling:** symbol characters only. `->`, `<-`, `=`, `=>`, `:`, `.`, `...`, `?`, `_`, `//` and `/*` are not available. (`??` is available; ADR 0043.)
- **Scope:** an operator is in scope only when the import lists it, `import Parser exposing ((<|>))`, or when it is in the default scope (ADR 0021). Two operators with one spelling in scope is an error.

## Considered Options

- **`typeclass`, `interface` and `implements`, or `trait` and `impl`:** `typeclass` means nothing else in TypeScript, but the glossary's term is "type class" and lists all three alternatives to avoid. An `interface` is satisfied by shape in TypeScript, which an instance is not.
- **Juxtaposed parameters, as ADR 0010 wrote:** the only juxtaposition left in the type language.
- **Signature lines for members in both syntaxes:** Paren has no signature line anywhere else, and a default would need one.
- **`where` for a superclass too:** "every instance must also have this" and "this holds only when" would read the same.
- **Bounds on declared type parameters, `<a extends Ord>`:** the TypeScript guess for a bounded generic, but it cannot state a constraint on a partly applied type (ADR 0010) or over two variables, so a second form would be needed anyway.
- **A clause or an annotation for the stack-safe declaration:** a clause that exists for one class, or a feature Pynkie does not have.
- **A number and a direction for precedence:** the proven form, with numbers nobody remembers and levels two libraries can choose at odds.
- **Precedence from the operator's first character:** nothing to write, but the spelling fixes the grouping.
- **New levels above or below an existing operator:** more control, and a ladder no reader can hold in their head.
- **A keyword for the pipe's property:** a second keyword for one clause.
- **Operators that arrive with their module, or one definition per spelling in a program:** a dependency that adds an operator could break an importer; or two libraries could not both define `<>`.

## Consequences

- To a TypeScript writer `class` means a constructor with methods. They have to learn that it does not here, and the error for a constructor or a field is where they learn it.
- ADR 0010's examples are rewritten: `class MapFailure<p>`, `instance Seq<Effect<_, failures, services>>`, `instance Seq<Result<_, e>>`. Its inferred constraint `Seq m<_, Text>` is written `Seq<m<_, Text>>`.
- Instance heads nest brackets: `instance Seq<Result<_, e>>`.
- The marker class is a claim nothing checks but the law check of ADR 0022. A wrong claim removes the rewrite and leaves that instance's deep recursion to twins.
- Giving precedence by naming an existing operator has no precedent that was found, and none was searched for. If it proves too coarse, numbers can be added as a second form without changing a definition already written.
- An expression that mixes unfamiliar operators needs brackets where the fixed ladder groups them unhelpfully.
- Every module whose operators a file uses needs them listed in its import. The standard library's own operators are in the default scope.
- `class`, `instance`, `extends`, `where`, `operator` and `like` are reserved in both syntaxes.
- Nothing here was parsed. That these forms do not collide with ADRs 0008, 0017, 0018 and 0026 is argued, not tested.
- Not decided here: the names of the classes, of the marker class and of the built-in ladder's levels (issue 82); deriving syntax, unnamed instances and deriving through a wrapper; functional dependencies' syntax; and how an operator is shown in a user's view when it clashes (ADR 0020).

Decided with the project owner on 2026-12-31 in [issue 80](https://github.com/dfadler/pynkie/issues/80). Option sheet: [type class and operator options](https://github.com/dfadler/pynkie/blob/prototype/typeclass-operator-options/docs/prototypes/typeclass-operator-options/README.md).
