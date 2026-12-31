# Built-in numbers, text and bytes mean the same on every output target

The built-in types are defined by the language, not by JavaScript: an `Int` is a checked 53-bit integer, `String` is a sequence of Unicode scalar values, and arithmetic that cannot give the right answer stops instead of giving a wrong one. We chose this because ADR 0005 forbids anything that assumes JavaScript, and because a default integer that is exactly a JavaScript `number` keeps exports, JSON and `.d.ts` plain while still behaving identically on a native target.

## Decisions

**Integers**

- `Int` is a checked 53-bit integer, the range ±(2^53 − 1). On JavaScript it is a `number`.
- The sized types are `Int8`, `Int16`, `Int32`, `Int64`, `UInt8`, `UInt16`, `UInt32` and `UInt64`, known to the compiler.
- `+`, `-` and `*` crash when the result does not fit, on `Int` and on every sized type. Wrapping, checked (returning `Option`) and saturating versions are named functions.
- Division and remainder floor, so a remainder takes the divisor's sign (`-7 % 2` is `1`). The truncating pair is named functions.
- Division or remainder by zero crashes. A named `divide` returns `Option`.
- Shifts and bit operations exist on sized types only. A shift at or past the width gives 0, or all sign bits for a negative value shifted right. Masking the count is a named function.

**Floats**

- `Float` is binary64 and `Float32` is binary32. A decimal type is a first-party library, not built in.
- Equality and ordering on floats are total and lawful: NaN equals itself and sorts after every number, and `-0.0` equals `0.0`. IEEE comparison is a named function.
- Converting a float to an integer returns `Option`; the rounding mode is in the function's name. Saturating versions are named functions. Nothing converts implicitly.

**Literals and operators**

- A numeric literal is polymorphic through a type class, defaulting to `Int` and `Float`, so a library's number type takes literals like a built-in.
- The arithmetic operators belong to a ladder of algebraic type classes, and a type joins at the level it satisfies.

**Text and bytes**

- The text type is `String`: a sequence of Unicode scalar values, always well formed. Storage is the target's choice and cannot be observed: a JavaScript string on JavaScript, UTF-8 natively.
- `Char` is one Unicode scalar value. Graphemes come from a named function.
- There is no function called `length`. Each count is named for what it counts (scalars, graphemes, UTF-8 bytes). There is no integer index: positions are slices, and a lookup by number is linear and returns `Option`.
- A line is what splitting on `\n` gives after dropping one `\r` before it; a final terminator does not start a line. `"a\nb\n"` has 2 lines and `""` has 0.
- `Bytes` is an opaque immutable type over the platform's byte buffer. Bit-level patterns may be added later without changing it.

**Boundaries and crashes**

- In an exported `.d.ts`, parameters are plain types (`number`, `string`, `Uint8Array`, `bigint` for 64-bit) checked at the boundary (ADR 0005), and results are branded types that are still usable as the plain type.
- The closed list of built-in operations that can crash: stack or memory exhaustion, exceeding a target's size limit, an explicit crash, a hole in a development build (ADR 0007), integer overflow, and integer division or remainder by zero. The list is the same in every build mode.

## Considered Options

- **64-bit default integer:** the native word, but a `bigint` in every export that counts something, not JSON-safe, and 52 ns per operation on Bun in the option sheet's loop.
- **32-bit default:** fastest on JavaScript, but timestamps, large files and many database keys do not fit.
- **Arbitrary precision default (Koka, Haskell `Integer`):** never overflows, but `.d.ts` needs `number | bigint` and a native target needs a big-integer library and a tag test on every operation.
- **Wrapping, or `Option`-returning operators:** wrapping has no cheap form at 53 bits and continues with a wrong number; `Option` makes `a + b * c` need sequencing.
- **Division by zero returns 0 (Elm, Gleam), or a `NonZero` divisor type:** a hidden bug, or ceremony on everyday division.
- **IEEE `Eq` and `Ord` on floats (Haskell), or none (Rust):** unlawful instances, or records with a float cannot derive equality.
- **Literals fixed by spelling, or polymorphic over built-in types only (Elm):** a library's number type cannot take a literal.
- **One `Num` type class (Haskell), one per operator (Rust), separate operators (Gleam):** all or nothing, weaker inference, or no sharing.
- **A JavaScript string as the text type, or UTF-8 everywhere (Rust):** ties the language to UTF-16, or copies at every JavaScript boundary.
- **`length` counting scalars, graphemes or code units:** each is the wrong count for some caller.
- **Branded or plain types everywhere in `.d.ts`:** callers must convert before every call, or `Int` and `Float` look the same.
- **Crash checks off in release builds (Rust):** contradicts ADR 0005, where a behaviour difference between build modes is a compiler bug.

## Consequences

- A checked `Int` costs a range test per operation that can overflow: 1.1 to 2.9 ns against 0.5 to 0.9 ns unchecked in the option sheet's loop (one machine, one loop shape). The compiler must remove the test where it knows the range. No surveyed language ships exactly this integer, so there is no prior implementation to copy.
- Values past 2^53 use `Int64` or `UInt64`, which carry the `BigInt` cost on JavaScript.
- A foreign string is scanned once for well-formedness when it enters, with no copy; a trust marker skips the scan (ADR 0005).
- A JavaScript caller can mutate a shared `Uint8Array`, so `Bytes` crossing the boundary is copied, trusted, or backed by an immutable buffer once engines ship one.
- `x == x` no longer detects NaN; `Float.isNaN` does.
- Errors about literals and operators must not name a type class the user did not write (ADR 0003's error-message requirement).
- Functions such as `sin` and `pow` need Pynkie's own implementations, or a stated exception, to be identical on every target. Not decided here.
- Not decided here: the names and levels of the algebraic ladder (since decided by ADR 0029), what a crash is at run time and whether the `Effect` runtime can observe it, whether a failed boundary check is a crash or a typed failure (since decided by ADRs 0014 and 0023), and 128-bit integers.

Decided in [Numbers and the other built-in types on every output target](https://github.com/dfadler/pynkie/issues/36). Options: [numbers option sheet](https://github.com/dfadler/pynkie/blob/prototype/numbers-options/docs/prototypes/numbers-options/README.md).
