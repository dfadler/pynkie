# The core's operations and the first library's names

The compiler-known core is a module called `Core` with about 45 flat-named operations, the central classes have names a TypeScript writer can read cold, and a library function takes JavaScript's method name wherever JavaScript has one for the same operation. We chose these so that a person or a coding agent (ADR 0007) finds a function by guessing, and so that the core stays small enough to reimplement for another target.

ADR 0021 decided the shape of the core and the first standard library and left the contents open. This fills them in. It amends ADR 0019, whose example imported branded types from the standard library's package.

## Decisions

**The core**

- **Name:** the reserved module is `Core`. Its operations have flat names prefixed by type: `Core.intAdd(a, b)`, `Core.stringSlice(s, from, to)`.
- **Operations:** the list in the [option sheet](https://github.com/dfadler/pynkie/blob/prototype/core-library-names-options/docs/prototypes/core-library-names-options/README.md), decision 1: arithmetic, comparison and conversion per integer and float type; bit operations on sized integers; the next scalar, slice, build, equality and ordering on `String`; count, byte-at, slice and build on `Bytes`; count, element-at and a builder on `List`; and `crash`. Everything else is library source over these.
- **Partial operations** return a core sum type with two cases, `Core.Found(x)` and `Core.Missing`. The library matches it into `Option`. The core has no unchecked operations.

**In scope with no import (completes ADR 0021)**

- Twelve modules, qualified: `List`, `String`, `Int`, `Float`, `Bool`, `Char`, `Option`, `Result`, `Tuple`, `Bytes`, `Function` and `Effect`.
- The library's operators: `+`, `-`, `*`, `/`, `%`, `==`, `!=`, `<`, `<=`, `>`, `>=`, `&&`, `||`, `!` and `|>`.
- The sized integer modules are imported by name.

**Layers and packages**

- The base layer is published as its own npm package, `@pynkie/base`. It holds the branded types and the `Effect` type a `.d.ts` names: `import type { Int } from "@pynkie/base/Int"`. This amends ADR 0019.

**The central classes**

| Class | Members |
|---|---|
| `Eq` | `equals`; `==`, `!=` |
| `Ord extends Eq` | `compare`; `<`, `<=`, `>`, `>=`, `min`, `max` |
| `Mappable` | `map` |
| `Seq extends Mappable` | `pure`, `bind`, `loop` (ADR 0022) |
| `MapFailure` | `mapFailure` (ADR 0010) |
| `StackSafe extends Seq` | none; the marker of ADR 0027 |
| `ToString` | `toString`; what `${ }` uses |
| `Debug` | `debug`; derivable, shows structure, quotes strings |

- **Printing is two classes.** `ToString` is for people: a `String`'s instance adds no quotes, and `Int.toString` is its function at `Int`. `Debug` is for inspection, and `dbg` (ADR 0014) and test output use it.
- **The law check** of ADRs 0022 and 0013 is `Seq.checkLaws`.

**The numeric ladder (completes ADR 0012)**

| Level | Adds |
|---|---|
| `Additive` | `+`, `zero` |
| `Subtractive extends Additive` | `-`, `negate` |
| `Numeric extends Subtractive` | `*`, `one`, integer literals |
| `Divisible extends Numeric` | `/`, `%` |
| `Fractional extends Divisible` | literals with a point or an exponent |

- Every integer and float type joins through `Divisible`; `Float` and `Float32` join `Fractional`. An integer literal is therefore also a valid `Float`.
- **`String` and `List` join `Additive`,** with `""` and `[]` as `zero`, so `"a" + "b"` concatenates. There is no separate append class or operator. Nothing converts: `1 + "a"` is an error.

**Function names**

- **The rule:** where JavaScript has a method for the same operation, the function takes that name; otherwise a plain word. An earlier Pynkie decision wins where one exists. Data comes last (ADR 0008).
- **The names** are the table in the [option sheet](https://github.com/dfadler/pynkie/blob/prototype/core-library-names-options/docs/prototypes/core-library-names-options/README.md), decision 8: for `List`, `map`, `filter`, `reduce`, `flatMap`, `find`, `includes`, `some`, `every`, `at`, `first`, `last`, `rest`, `take`, `drop`, `slice`, `concat`, `reverse`, `sort`, `join`, `length` and the rest; `flatMap` and `withDefault` on `Option` and `Result`; `Effect.map`, `Effect.flatMap`, `Effect.fromResult` and `Effect.fromOption`.

**After the sufficiency check (amended on 2026-12-31)**

A [paper check](https://github.com/dfadler/pynkie/blob/prototype/core-sufficiency/docs/prototypes/core-sufficiency/README.md) wrote out all 120 library functions over `Core`. Ten things did not work as first listed. Each is fixed here:

- **`&&` and `||` skip their right side.** An operator is an alias of a function (ADR 0008) and evaluation is strict (ADR 0002), so as first listed `a && b` would always run `b`. An operator definition may carry a second property clause, `skipsRight`, beside `fillsLastArgument` (ADR 0027): the right operand is passed unevaluated and runs only if the function asks for it. `&&` and `||` declare it, and any program's operator may.
- **Comparison** operations (`intCompare`, `floatCompare`, `floatIeeeCompare`, `stringCompare`) return a core type with three cases, `Core.Less`, `Core.Equal` and `Core.Greater`. The library matches it into its own `Ordering`.
- **`Core.floatRemainder`** is added, so floats can join `Divisible`.
- **`Core.floatParse`** is added, the inverse of `floatToString`. Correct rounding needs big integers, which the library does not have.
- **`Effect`'s primitives have names in `Core`:** `effectPure`, `effectBind`, `effectFail`, `effectMapFailure` and `effectLoop`. The `Effect` module's functions and its `Seq` instance are library source over them. `handle` and `provide` stay language forms (ADR 0010).
- **Wrapping on `Int`** is modulo 2^54 − 1, the number of values an `Int` has, so a result wraps to the other end of the range. `Core.intMultiplyWrapping` is added, because building it from the checked operations costs 53 rounds.
- **The list builder is `Core.listBuild(count, index -> element)` only.** `listBuilder` with `push` and `finish` is removed: no library function needed it, and using one builder twice had no defined meaning.
- **`Core.Position`** names a position in a `String`. `stringSlice` crashes when its first position is after its second or a position came from another string.
- **Signed division at the edge:** the smallest value of a signed sized integer divided by −1 crashes, as overflow does, and the named `divide` gives `None`.
- **`Core.floatToFloat32` and `Core.float32ToFloat`** are added. Nothing converted between the two float types.

The check found no library function that needs `sqrt`, `pi`, a Unicode table, or a comparison of string positions. It also lists signatures the ADRs do not determine, such as argument order for subtraction under a pipe, what `Float.toString` prints for NaN, and whether `List.sortBy` takes a comparator or a key. The check assumed one answer for each, and the spec confirms or changes them.

## Considered Options

- **`Core.Int.add`, or another module name:** a second concept for a thing with no source, or a second word for what the glossary calls the core.
- **Two functions passed in, or a test and an unchecked operation, for partial operations:** calls that read backwards; or an operation any package may import that can break a type's invariant.
- **The sized integer modules in scope, or no operators in scope:** eight more names in every file, or an import line before `+` works.
- **Brands and `Effect` in `@pynkie/std` or the runtime package:** a standard library major bump would move the brands; a release build links its own copy of the runtime, so the types would come from a package the application does not load.
- **`Functor`, `Equal` and `Ordered`:** `Functor` is a word a TypeScript writer has no guess for; `Eq` and `Ord` are short and widely known, so the longer words buy little.
- **One printing class:** either interpolating a string adds quotes, or debugging output cannot tell a string from a number.
- **A separate `Append` class with `++`:** `+` would always mean arithmetic, but the first line many TypeScript writers type would be an error.
- **The earlier sheet's names (`foldl`, `head`, `any`, `all`, `andThen`):** names from another language's habit.
- **`any` and `all` in place of `some` and `every`:** keeps `List.some` apart from the case `Some`, at the price of the one place the rule would be broken.

## Consequences

- `Additive` promises associativity and an identity, not that `a + b` equals `b + a`. Code generic over `Additive` may not reorder.
- `"a" + 1` is an error where JavaScript converts. The message must say that nothing converts and name interpolation.
- Several functions share a JavaScript name and differ in a way only the type shows: `List.sort` returns a new list, `List.at` returns an `Option` and takes no negative index, and `includes` compares by `Eq`, not identity. `List.some` sits beside the case `Some`.
- A record has `Debug` by deriving and no `ToString` until someone writes one, so `"${user}"` is an error that names both ways out.
- ADR 0010's `Functor` is `Mappable`.
- `Core.Found` is an allocation the optimiser must remove on every partial operation.
- There are three first-party packages a program may meet: `@pynkie/base`, `@pynkie/std` and the runtime. The names are still subject to who holds the `@pynkie` scope (ADR 0015).
- The lists live in the option sheet, on a prototype branch that is never merged. The spec must copy them in.
- The bit operations and every `Float32` operation are in the core and unused by the first library, whose table has no sized-integer or `Float32` functions.
- `skipsRight` gives operators a way to delay an operand that functions do not have. It is the second property the pipe's precedent has had to carry.
- Not decided here: each function's signature, how the base is versioned for an older edition, where the embedded standard library release is recorded, anything needing Unicode tables, maps, sets and JSON, and deriving syntax.

Decided on 2026-12-31 in [issue 82](https://github.com/dfadler/pynkie/issues/82). The project owner asked for the recommendations to be taken without a round of questions; each is the recommended option of the [option sheet](https://github.com/dfadler/pynkie/blob/prototype/core-library-names-options/docs/prototypes/core-library-names-options/README.md).
