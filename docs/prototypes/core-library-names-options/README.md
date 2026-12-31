# Option sheet: the core's operations and the first library's names (issue 82)

ADR 0021 decided the shape of the core and the first standard library and left the contents: the core module's name and operations, what is in scope with no import, the classes and the numeric ladder, the function names, and which layer holds the types a `.d.ts` imports. This sheet lays out the options with concrete lists. It recommends nothing; the grilling does that.

Nothing here was run or fetched. JavaScript's method names and other languages' choices are from memory.

## Fixed already

- The core holds only what Pynkie cannot express, as one reserved module with no source that any package may import (ADR 0021).
- A core operation that can fail "returns a core-level form" that the standard library wraps in one line; the compiler does not know `Option` by name (ADR 0021).
- `List` is an immutable array; `Unit` and `Bool` are compiler-known; `Option` and `Result` (`Ok`, `Err`) are plain library source (ADR 0021).
- The first program calls `String.lines`, `List.length`, `List.drop`, `List.first`, `Option.toResult` and `Int.toString`. The library is about 120 functions over `List`, `String`, `Int`, `Float`, `Bool`, `Char`, `Option`, `Result`, `Tuple`, `Bytes` and `Function` (ADR 0021).
- Two layers: a base with the compiler's version holding the core, the shared types and the central classes; `@pynkie/std` above it (ADR 0021). ADR 0019 wrote `import type { Int } from "@pynkie/std/Int"` with the package name as a placeholder.
- `+`, `-`, `*` crash on overflow; wrapping, checked and saturating versions are named functions; division floors; a named `divide` returns `Option`. `String` has no `length`. The arithmetic operators belong to a ladder of algebraic type classes, and a numeric literal is polymorphic (ADR 0012).
- ADR 0010 calls the sequencing class `Seq` and names `Functor` and `MapFailure` in passing. Equality, ordering, printing and mapping are derivable (ADR 0003). The library offers concrete names such as `List.map` beside the general ones (ADR 0003).
- `class`, `instance`, `extends`; an operator is `operator <> = append like +` (ADR 0027). `Effect.fromResult` exists (ADR 0022).
- A TypeScript writer's first guess is the default spelling; never justify a form by Haskell habit (ADR 0017 and the maintainer's working rule). Library functions take the data last (ADR 0008).

## Claims this sheet rests on

| Claim | Source | Status |
|---|---|---|
| ADR 0021's "Not decided here" lists every item below | ADR 0021 | read on `main`, 2026-12-31 |
| JavaScript arrays have `map`, `filter`, `reduce`, `reduceRight`, `flatMap`, `find`, `includes`, `some`, `every`, `slice`, `concat`, `join`, `at`, `reverse`, `sort`; strings have `split`, `trim`, `trimStart`, `trimEnd`, `startsWith`, `endsWith`, `includes`, `replaceAll`, `repeat` | memory | unverified |
| Rust splits printing into `Display` and `Debug`; Elm writes `++` for append; Haskell's numeric class is one `Num` | memory | unverified |
| ADR 0012 rejected one class per operator and one `Num` class | ADR 0012, considered options | read on `main` |

## Decisions

### 1. The core module's name and the names in it

| | Option | Example |
|---|---|---|
| 1A | `Core`, with flat names prefixed by type | `Core.intAdd(a, b)`, `Core.stringSlice(s, from, to)` |
| 1B | `Core`, with one record of functions per type | `Core.Int.add(a, b)` |
| 1C | `Primitive` or `Pynkie.Core` | `Primitive.intAdd` |

- **1A** optimises "one reserved module" as ADR 0021 says it, and a name that is the glossary's term. Every operation is one searchable word.
- **1B** optimises reading like the library above it. Cost: `Core.Int` is then a module or a record, which is a second concept for a thing with no source.
- **1C** optimises a name that cannot be mistaken for a user's `Core` module. Cost: a second word for what the glossary calls the core.

The operations, under 1A's spelling. Each is total unless marked:

| Group | Operations |
|---|---|
| `Int` and each sized integer (`int` below stands for each prefix) | `intAdd`, `intSubtract`, `intMultiply` (crash on overflow); `intAddChecked`, `intSubtractChecked`, `intMultiplyChecked` (partial); `intDivide`, `intRemainder` (floor; partial on zero); `intEquals`, `intCompare`; `intToFloat`; conversions between widths (partial) |
| Sized integers only | `and`, `or`, `xor`, `not`, `shiftLeft`, `shiftRight` per width |
| `Float`, `Float32` | `floatAdd`, `floatSubtract`, `floatMultiply`, `floatDivide`; `floatEquals`, `floatCompare` (total, ADR 0012); `floatIeeeCompare`; `floatIsNaN`; `floatToInt` per rounding mode (partial); `floatToString` (specified text, the same on every target) |
| `String`, `Char` | `stringNext(s, position)` (partial at the end); `stringSlice(s, from, to)`; `stringStart`, `stringEnd` (positions); `stringConcat(list)`; `stringFromChars(list)`; `stringEquals`, `stringCompare` (by scalar value); `charToCode`, `charFromCode` (partial) |
| `Bytes` | `bytesCount`, `bytesAt` (partial), `bytesSlice`, `bytesFromList`, `bytesConcat` |
| `List` | `listCount`, `listAt` (partial), `listBuild(count, index -> element)`, `listBuilder` with `push` and `finish` |
| Crashes | `crash(message)`; the hole `?name` is syntax (ADR 0017) |

Wrapping and saturating arithmetic, `min`, `max`, `abs`, `Int.toString`, parsing, `lines`, `split`, `trim`, `join`, UTF-8 encoding and decoding are library source over these.

### 2. What a partial core operation returns

| | Option | The library's wrapper |
|---|---|---|
| 2A | A core sum type with two cases | `fn at(i, xs) = match Core.listAt(xs, i) { Core.Found(x) -> Some(x), Core.Missing -> None }` |
| 2B | Two functions passed in | `fn at(i, xs) = Core.listAt(None, Some, xs, i)` |
| 2C | A test and an unchecked operation | `fn at(i, xs) = if (Core.listHas(xs, i)) Some(Core.listAtUnchecked(xs, i)) else None` |

- **2A** optimises a core that is safe to call from any package and reads plainly. The compiler knows its own type, not the library's. Cost: an allocation the optimiser must remove, and one more type.
- **2B** optimises no new type and no allocation by construction. Cost: every partial operation has two extra parameters, and the call reads backwards.
- **2C** optimises the smallest runtime cost with no optimiser at all. Cost: the unchecked half breaks a type's invariant when misused, and ADR 0021 lets any package import the core.

### 3. What is in scope with no import

| | Option |
|---|---|
| 3A | The eleven modules of ADR 0021 plus `Effect`, qualified; ADR 0021's unqualified types and cases; and the operators the library defines |
| 3B | 3A without the operators, each listed in an import |
| 3C | 3A plus the sized integer modules (`Int32` and the rest) |

- **3A** optimises a first program with no import line: `Effect.fromResult` (ADR 0022) is reachable, and `+`, `==`, `<`, `&&`, `||`, `!` and `|>` work. ADR 0027 already puts the library's own operators in the default scope.
- **3B** optimises ADR 0027's import rule with no exception. Cost: `import Int exposing ((+))` at the top of nearly every file.
- **3C** optimises bit-level code. Cost: eight more names in every file for modules most programs never use; they stay one import away under 3A.

The type names of the sized integers, `Float32`, `Char`, `Bytes`, `String`, `Int`, `Float` and `Effect` are in scope in every option, as built-in types are.

### 4. The base layer's npm name, and where a `.d.ts` finds its types

| | Option | A consumer's `.d.ts` |
|---|---|---|
| 4A | The base is published as its own package and holds the brands and the `Effect` type | `import type { Int } from "@pynkie/base/Int"` |
| 4B | The brands and `Effect` live in `@pynkie/std`, as ADR 0019 wrote | `import type { Int } from "@pynkie/std/Int"` |
| 4C | They live in the runtime package | `import type { Int } from "@pynkie/runtime/Int"` |

- **4A** optimises types that cannot exist in two versions: the base has the compiler's version (ADR 0021), so two `@pynkie/std` majors in one program still share one `Int` and one `Effect`. Amends ADR 0019's example. Cost: a third first-party package beside std and the runtime.
- **4B** optimises one package to install. Cost: `Option` and `Int` would be in different layers, and a std major bump moves the brands.
- **4C** optimises pairing the `Effect` type with the code that runs it. Cost: a release build links its own copy of the runtime (ADR 0019), so the types would be imported from a package the application does not otherwise load.

### 5. The central classes

Names for what ADR 0003 calls equality, ordering, printing and mapping, and ADR 0010's sequencing.

| Class | 5A: short names | 5B: words | Members |
|---|---|---|---|
| equality | `Eq` | `Equal` | `equals`; `==`, `!=` |
| ordering | `Ord extends Eq` | `Ordered` | `compare`; `<`, `<=`, `>`, `>=`, `min`, `max` |
| mapping | `Functor` | `Mappable` | `map` |
| sequencing | `Seq extends` mapping | `Seq` | `pure`, `bind`, `loop` (ADR 0022) |
| second position | `MapFailure` | `MapFailure` | `mapFailure` (ADR 0010) |
| stack-safe marker (ADR 0027) | `StackSafe extends Seq` | the same | none |

- **5A** optimises names ADRs 0010 and 0022 already use and that Rust and Haskell readers know. Cost: `Functor` is a word a TypeScript writer has no guess for, and the working rule says not to choose by Haskell habit.
- **5B** optimises names a TypeScript writer can read cold. `Seq` stays, since six ADRs use it and it abbreviates the glossary's own word. Cost: longer names in every published constraint.
- A mix is possible: `Eq` and `Ord` are short and widely known, and only `Functor` is opaque, so 5A with `Mappable` is a third choice.

The law check ADR 0022 ships is a function in the `Seq` module; `Seq.checkLaws` is the obvious name.

### 6. Printing: one class or two

| | Option |
|---|---|
| 6A | Two classes: `ToString` for people, which `${ }` uses and whose `String` instance has no quotes; and `Debug`, derivable, which shows structure and quotes strings, used by `dbg` (ADR 0014) and test output |
| 6B | One derivable class used for both |

- **6A** optimises `"count: ${n}"` and `"name: ${name}"` reading as a TypeScript writer expects, while `dbg` still tells `"1"` from `1`. `Int.toString` is `ToString`'s function at `Int`. Rust splits the same way. Cost: two classes, and a record has `Debug` by deriving but no `ToString` until someone writes one.
- **6B** optimises one thing to derive. Cost: either interpolating a string adds quotes, or debugging output cannot tell a string from a number.

### 7. The numeric ladder, and `+` on text

ADR 0012 rejected one class and one class per operator.

| Level | Adds | Built-in members |
|---|---|---|
| `Additive` | `+`, `zero` | every integer and float |
| `Subtractive extends Additive` | `-`, `negate` | every integer and float |
| `Numeric extends Subtractive` | `*`, `one`, and integer literals | every integer and float |
| `Divisible extends Numeric` | `/`, `%` | every integer and float |
| `Fractional extends Divisible` | literals with a point or exponent | `Float`, `Float32` |

A library's vector joins at `Subtractive`, a matrix at `Numeric`, a decimal at `Fractional`. Under this ladder an integer literal is also a valid `Float` (`let x: Float = 1`), which settles the question ADR 0026 left to this ticket.

The sub-choice a TypeScript writer meets on day one:

| | Option | `"a" + "b"` |
|---|---|---|
| 7A | `String` and `List` join `Additive`, with `""` and `[]` as `zero` | concatenates |
| 7B | A separate `Append` class with its own operator `++` | an error that names `++` and interpolation |

- **7A** optimises the guess: `+` joins strings in JavaScript. One class fewer. Cost: `Additive` then promises only associativity and an identity, not that `a + b` equals `b + a`; and `1 + "a"` is still an error, with no conversion, which must be said plainly in the message.
- **7B** optimises a `+` that always means arithmetic. Elm and Haskell do this. Cost: the first line many TypeScript writers type is an error.

### 8. Function names

**The rule.**

| | Option |
|---|---|
| 8A | Where JavaScript has a method for the same operation, the function takes that name; otherwise a plain word. An earlier Pynkie decision wins where one exists. |
| 8B | The earlier sheet's names, from Elm: `foldl`, `head`, `any`, `all`, `andThen`, `indexedMap` |

Under **8A**, with data last:

| Module | Functions |
|---|---|
| `List` | `map`, `mapWithIndex`, `filter`, `reduce`, `reduceRight`, `flatMap`, `find`, `includes`, `some`, `every`, `at`, `first`, `last`, `rest`, `take`, `drop`, `slice`, `concat`, `append`, `reverse`, `sort`, `sortBy`, `zip`, `join`, `length`, `isEmpty`, `range`, `repeat`, `sum` |
| `String` | `lines`, `split`, `join`, `concat`, `trim`, `trimStart`, `trimEnd`, `startsWith`, `endsWith`, `includes`, `replaceAll`, `repeat`, `isEmpty`, `toChars`, `fromChars`, `countScalars`, `countUtf8Bytes`, `toUtf8`, `fromUtf8`, `fromUtf8Lossy`, `stripByteOrderMark` |
| `Int`, `Float` | `toString`, `parse`, `min`, `max`, `abs`, `clamp`, `compare`, `toFloat`; `addWrapping`, `addChecked`, `addSaturating` and the same for subtract and multiply; `divide`, `divideTruncating`, `remainderTruncating`; `Float.isNaN`, `Float.round`, `Float.floor`, `Float.ceil`, `Float.truncate` (each returning `Option<Int>`), `Float.compareIeee` |
| `Bool` | `not` |
| `Char` | `toCode`, `fromCode`, `isDigit`, `isWhitespace` |
| `Option` | `map`, `flatMap`, `withDefault`, `toResult`, `isSome`, `isNone` |
| `Result` | `map`, `mapFailure`, `flatMap`, `withDefault`, `fromOption`, `toOption`, `isOk`, `isErr` |
| `Effect` | `map`, `flatMap`, `fromResult`, `fromOption` |
| `Tuple` | `first`, `second`, `mapFirst`, `mapSecond` |
| `Bytes` | `countBytes`, `slice`, `concat` |
| `Function` | `identity`, `compose`, `always`, `flip`, `pipe` |

- **8A** optimises a function a TypeScript writer or a coding agent finds by guessing: `reduce`, `includes`, `some`, `every`, `flatMap`, `at`. ADR 0013 already says `reduce`. Costs: `List.some` sits beside the case `Some`; `List.sort` returns a new list where JavaScript's sorts in place; `List.at` returns an `Option` and takes no negative index; `String.includes` and `List.includes` need equality, which JavaScript's do by identity. Each differs from JavaScript in a way the type shows.
- **8B** optimises names a functional programmer knows. Cost: the working rule.

Both `Option.toResult` (ADR 0021) and `Result.fromOption` are listed; ADR 0021 chose the first for the line counter and did not rule on the second.

## Not laid out

- The individual signatures. Each follows from the name, data-last order and ADR 0021's types.
- Anything needing Unicode tables, maps, sets and JSON, which ADR 0021 leaves out on purpose.
- How the base is versioned for an older edition, and where the embedded std release is recorded: ADR 0021 lists both and the spec can pick them.
