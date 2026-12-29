# Numbers, text and bytes on every output target: option sheet

Prepared for [issue 36](https://github.com/dfadler/pynkie/issues/36). It decides nothing. Each numbered decision lists two to four options with what the option optimises, what it costs on the JavaScript target, what it costs on a later native target, and how a language that chose it answers the cost. Nothing here proposes dropping a feature: where an option has a cost, the last column says how to pay it.

Fixed inputs: output is JavaScript first through a target-neutral middle stage, with a native target later, and nothing in the language or standard library may assume JavaScript (ADR 0005). Types are fully inferred with Haskell-style type classes (ADR 0003). Exports carry accurate `.d.ts` types (ADR 0005). The two syntaxes are Paren and Curry (ADR 0008). The ground rules carried into this ticket are: one text type, one bytes type, integer versus float, no partial functions, and a closed list of what can crash.

## How to read the evidence

- A language or specification fact is **checked** against the linked page this session unless it carries **(memory)**, which means unverified. Quotes passed through a page-to-text converter, so re-read a page before quoting it.
- "Research" means the merged reports [Wasm and stack safety for Pynkie](../../../reports/Wasm%20and%20stack%20safety%20for%20Pynkie.md) and its [numbers notes](../../../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/numbers_and_hybrid_output.md). Their figures are one machine's results.
- "This session's loop" is a 30-line benchmark run for this sheet (not committed; a copy is in the sessions' shared notes folder as `numbers-options-intbench.mjs`). It does one multiply, one add and one compare per iteration, 50 million times, best of five. One machine, one loop shape; Deno ran as x64 under emulation.
- "Hardware probes" are two C files run for this sheet on an Apple M3 Pro (not committed; copies in the shared notes folder as `numbers-options-hw.c` and `numbers-options-ovf.c`). One executes the divide, shift and convert instructions themselves through inline assembly, natively for arm64 and under Rosetta 2 translation for x86-64. The other is compiled, not run, to read the instructions clang emits for checked arithmetic.

| Integer representation in JavaScript | Node 24.21 arm64 | Bun 1.3.9 arm64 | Deno 2.9.7 x64 |
|---|---|---|---|
| Unchecked double (what Gleam and Dart-on-web do) | 0.69 ns | 0.56 ns | 0.61 ns |
| 32-bit wrapping (`\| 0`, `Math.imul`) | 0.48 ns | 0.56 ns | 0.91 ns |
| 32-bit checked, overflow throws | 1.24 ns | 0.57 ns | 0.85 ns |
| 53-bit checked, overflow throws | 2.64 ns | 1.13 ns | 2.88 ns |
| 53-bit promoting to `BigInt` (Koka's shape; never promotes in this loop) | 3.47 ns | 1.11 ns | 3.69 ns |
| `BigInt.asIntN(64, a op b)` on every operation | 2.29 ns | 52.15 ns | 2.24 ns |

The research's own loop, which wrapped a multiply and an add in one `asIntN`, measured `BigInt` at 14.31 ns on Node and 40.09 ns on Bun against 0.82 ns for Wasm `i64` and 0.81 ns for 32-bit JavaScript. Both runs agree that `BigInt` is fast only on V8 and only in one exact code shape.

### Facts the options rest on

| Claim | Source | Status |
|---|---|---|
| JavaScript has one number type (binary64) plus `BigInt`; `\| 0` and shifts work modulo 2^32; safe integers end at 2^53 − 1 | [MDN][js-safe], [ECMA-262][es-abs] | verified |
| Wasm integer add, subtract and multiply wrap; signed divide traps on zero and on `MIN / -1`; shifts take the count modulo the width; `trunc` traps on NaN and out of range, `trunc_sat` saturates and maps NaN to 0 | [Wasm numerics][wasm-num] | verified |
| A JavaScript string is a sequence of UTF-16 code units that may hold lone surrogates; `isWellFormed` is in ES2024 | [MDN][js-string], [TC39 finished][tc39-fin] | verified |
| Languages whose targets agree on numbers define width and overflow in the language and make JavaScript pay; those that made `Int` free on JavaScript disagree across targets | Research, from [Scala.js][scalajs-sem], [Dart][dart-num], [Gleam][gleam-tour] | verified by the research |
| A checked 53-bit integer costs 1.1 to 2.9 ns against 0.5 to 0.9 ns unchecked | This session's loop | verified, one loop shape |
| Scala.js implements `Long` in user space as a pair of 32-bit words | [`RuntimeLong.scala`][scalajs-long]: every operation takes `lo` and `hi` `Int`s | verified |
| Swift traps on integer division by zero, on converting NaN, infinity or an out-of-range float to `Int`, and shifts past the width give 0 or −1 | Swift 6.3.3 probes compiled and run this session, each ending in a trap; [`Integers.swift`][swift-shift] | verified |
| Native hardware: x86-64 traps on integer divide by zero and on `MIN / -1`, arm64 returns 0 and `MIN`; both mask shift counts to the width; float to integer saturates on arm64 (NaN gives 0) and gives the minimum integer for every bad input on x86-64; a checked add is one flag branch | Hardware probes this session (below); x86-64 also in the [Intel manual mirror][x86-idiv] | verified; x86-64 ran under Rosetta 2, Arm's own pages were unreachable |
| No surveyed language ships a checked 53-bit default integer, an operator `+` that returns `Option`, or a float type that excludes NaN | absence in the pages read | unverified |

## 1. The default integer

The type an unannotated `1 + 2` gets, written `Int` below.

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer to the cost |
|---|---|---|---|---|
| **1A. 64-bit** | Counts, sizes, identifiers and timestamps never run out; equals the native word and Wasm `i64`. | No native form. `BigInt` with `asIntN`: 2.3 ns on V8, 52 ns on Bun here; `.d.ts` shows `bigint`; `JSON` cannot hold it. A two-word pair is steady on every engine but opaque to callers. A Wasm island runs it at 0.82 ns. | None. | Rust ([`i32` default, `i64` available][rust-lit]), Swift (`Int` is the word size, [checked][swift-basics]), Kotlin. Kotlin/JS maps `Long` to `BigInt`, [still experimental][kotlin-js]. Scala.js keeps a user-space `Long` of two 32-bit words ([source][scalajs-long]). Pynkie's answers: range analysis that keeps provably small values as `number`, and scalar Wasm islands with a JavaScript twin (research). |
| **1B. 32-bit** | Fastest on JavaScript (0.48 ns), always a plain `number`, Wasm `i32`, fits typed arrays. | None in speed. Range ends at 2,147,483,647: epoch milliseconds, files over 2 GiB and many database keys do not fit. | A second, wider type is needed constantly, with conversions between the two. | PureScript ([`\| 0`][ps-types]), Scala.js `Int`, Kotlin `Int`, Idris 2 on JavaScript ([moved from 64-bit `BigInt` to 32-bit `Number` for interop][idris-js]). ReScript tells users to hold timestamps in a float (research). |
| **1C. Arbitrary precision** | No overflow exists, so decision 3 disappears for `Int` and arithmetic laws hold. | Koka's scheme: a `number` inside ±(2^53 − 1), else a `BigInt` wrapper ([source][koka-js]). 3.5 ns on Node, 1.1 ns on Bun here when nothing promotes. The value is number-or-object: no typed arrays, and `.d.ts` needs `number \| bigint` or an opaque type. | The runtime ships a big-integer library; every operation branches on a tag; no fixed size for records or foreign calls. | Koka ([`int`][koka-types]), Haskell `Integer`, Lean `Nat` ([unboxed when small][lean-nat]), Gleam on Erlang. All add sized types for hot loops. |
| **1D. Checked 53-bit** | Every `Int` is exactly a JavaScript `number` on JavaScript and means the same on every target; `.d.ts` shows `number`; `JSON`-safe; `Int` to float is always exact. | A range check on each operation that can overflow: 2.6 ns Node, 1.1 ns Bun here, against 0.5 to 0.7 ns unchecked. The compiler removes the check where a range is known. | An odd width: held in 64 bits with no hardware flag at 2^53. clang folds the range test into one add, one compare and a branch on both architectures, against a single flag branch for a 64-bit check (hardware probes). 11 bits unused. | No surveyed language defines exactly this (unverified). Gleam and Dart-on-web use the same representation unchecked and so differ per target. Koka is this plus promotion. Hashing and bit work go to sized types (decision 2). |

Coupling: 1D rules out wrapping in decision 3 (wrapping at 2^53 has no cheap form). 1A puts `bigint` or a conversion into every export that counts something. Collection lengths fit all four.

## 2. The sized integer types

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **2A. Full ladder**: `Int8` to `Int64`, `UInt8` to `UInt64` | Binary formats, foreign calls and hashing all have an exact type. | Up to 32 bits: a `number` with a coercion after each operation (`<< 24 >> 24`, `& 0xFF`, `>>> 0`, `Math.imul`). 64 bits: the costs of 1A. | None. | Rust, Swift, Kotlin, [Roc][roc-num] (which adds 128-bit). Scala.js shows the JavaScript side can match the native one exactly ([semantics][scalajs-sem]). |
| **2B. Only what both targets hold natively**: `Int32`, `UInt32`, `Int64`, `UInt64`, `UInt8` | A short list; each maps to a Wasm type or a typed-array element. | As 2A for the same widths. | 16-bit fields in formats need masks written by hand. | [Idris 2][idris-js] treats the 32-bit-and-under set as `Number` and the 64-bit set as `BigInt`. |
| **2C. Library types over a small compiler-known core** | The core language knows one integer and one float; widths are ordinary packages (ADR 0005 allows a small compiler-known core). | The compiler must still recognise the library's operations to emit `\| 0` forms, or they run as calls. | The same recognition, to reach machine instructions. | Koka keeps `int32` and `int64` in `std/num` beside the default `int` ([types][koka-types]). |

Sub-question for any option: 128-bit types. On JavaScript they are `BigInt`; on Wasm the wide-arithmetic instructions are standardised to Phase 4 but still behind flags in browsers (research).

## 3. What overflow does

For every fixed-width type. Under 1C the default `Int` cannot overflow and this applies to sized types only.

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **3A. Wrap** | Speed and totality: no crash, no check. Matches Wasm ([adds modulo 2^N][wasm-num]) and `\| 0`. | None for 32 bits. Not available for a 53-bit `Int`. | None. | Kotlin ([wraps][kotlin-num]), Scala.js, Haskell under GHC ([unchecked][ghc-bugs]), Rust in release builds. Cost is a silently wrong number; they answer with named checked functions. |
| **3B. Crash** | A wrong number never continues. | A compare per operation: 32-bit checked ran 1.24 ns against 0.48 ns on Node and level on Bun here. | One branch on the overflow flag for add (`jno` on x86-64, `b.vc` on arm64); multiply is the same on x86-64 and needs a second multiply (`smulh`) and a compare on arm64 (hardware probes). On Wasm, a sign test today and `add128` once unflagged (research). | Swift ([trapped][swift-ops], `&+` to wrap), Roc ([crashes][roc-num], `plus_wrap` to wrap), Rust in debug builds ([profile setting][rust-overflow]). Compilers remove checks where ranges are known. |
| **3C. The operator returns `Option`** | The strictest reading of "no partial functions": `+` is total and cannot crash. | The check of 3B plus an `Option` unless the compiler unboxes it. | The same. | No surveyed language makes the operator itself do this (unverified). Rust `checked_add` ([returns `Option`][rust-i32]), Roc `plus_try` and Swift `addingReportingOverflow` are named alternatives. The cost is that `a + b * c` must be sequenced; the answer would be `<-` sequencing over `Option`, which ADR 0008 already has. |
| **3D. Widen** | No overflow; the result is always the mathematical one. | 1C's costs. | 1C's costs. | Koka, Lean. Only meaningful with 1C. |

Under every option the other behaviours exist as named functions (wrapping, checked, saturating), as in Rust and Roc. The decision is what the operator does.

## 4. Integer division and remainder: which way they round

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **4A. Truncate toward zero**; remainder takes the dividend's sign (`-7 % 2` is `-1`) | It is what the hardware, Wasm `div_s` and `rem_s`, and JavaScript `%` do. | None. | None. | Rust ([reference][rust-ops]), Kotlin, JavaScript ([MDN][js-rem]). The cost is the negative remainder (an "is odd" test or an index that goes negative). Rust adds `rem_euclid`. |
| **4B. Floor**; remainder takes the divisor's sign | Remainder by a positive number is never negative; matches clock and index arithmetic. | A fix-up of a few operations after the divide. | The same. | Haskell `div` and `mod` (beside truncating `quot` and `rem`, [Report][hs-ch6]). Elm splits it: `//` truncates, `modBy` floors ([kernel][elm-kernel]). |
| **4C. Euclidean**; remainder is always at least zero | The one definition with a non-negative remainder for every divisor. | The same fix-up. | The same. | Koka ([`int.kk`][koka-int]), PureScript's `Int` instance ([source][ps-euclid]). PureScript keeps truncating `quot` and `rem` in `Data.Int`. |

Operators are aliases of named functions (ADR 0008), so both pairs can exist; the decision is which pair the operators name.

## 5. Integer division and remainder by zero

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **5A. Crash** | A meaningless result never continues. One entry on the crash list. | An explicit test; `(a / b) \| 0` would give 0 and `BigInt` throws its own `RangeError` ([MDN][js-div]). | x86-64 traps by itself; arm64 returns 0 without trapping (hardware probes), so a portable crash needs an explicit test. Wasm traps natively. | Rust ([always panics][rust-ops]), Roc ([crashes; `div_try` returns an error][roc-num]), Kotlin and Scala.js ([reliably throws][scalajs-sem]). Swift traps: a probe run this session stopped with "Division by zero" ([docs][swift-div] say only that the divisor "must not be zero"). |
| **5B. Return a defined value** | Totality: division cannot crash. | None for 32 bits; a test for 53 or 64 bits. | A test before the divide on x86-64, where the instruction traps; arm64's divide already returns 0 (hardware probes). | Gleam ([defined to be zero][gleam-tour]), Elm `//` ([0][elm-kernel]), PureScript ([0][ps-euclid]), Koka (`D/0 == 0`, `D%0 == D`, [source][koka-int]). The cost is a hidden bug (the average of nothing is 0). Gleam also ships `int.divide` returning a `Result` ([stdlib][gleam-int]). |
| **5C. Rule it out by type** | Totality with no hidden value. | None beyond the check where the divisor is made. | None. | The divisor is a `NonZero` type, or the operator returns `Option`. A non-zero literal divisor is accepted as written. Rust has `NonZero` integer types (memory); no surveyed language requires them for `/` (unverified). |

Sub-question: the most negative value divided by −1. Wasm traps on it; Rust panics even with overflow checks off ([`i32`][rust-i32]). On hardware, x86-64 traps on it and arm64 returns the most negative value (hardware probes). It follows decision 3 unless stated otherwise, and cannot occur under 1D, whose range is symmetric.

## 6. Shifts and bit operations

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **6A. Mask the count to the width** (`1 << 32` is `1` on a 32-bit type) | Free on every target: JavaScript uses the low five bits ([MDN][js-shl]), Wasm the count modulo the width ([numerics][wasm-num]). | None for 32 bits. | None: x86-64 and arm64 shifts both gave `1 << 32 == 1` on a 32-bit value and `1 << 64 == 1` on a 64-bit one (hardware probes). | Kotlin, Java, Rust `wrapping_shl` ([`i32`][rust-i32]). The cost is the surprise at the width. |
| **6B. Shift as arithmetic**: a count at or past the width gives 0 (or all sign bits) | The result a reader computes by hand. | A compare and select. | The same. | Swift: `<<` is a "smart shift" where an overshift gives zero, or −1 for a negative value shifted right, and `&<<` masks ([source][swift-shift]; a probe gave `1 << 32 == 0` and `1 &<< 32 == 1` on `Int32`). |
| **6C. Crash on a count at or past the width** | The mistake surfaces. One more entry on the crash list. | A compare. | A compare. | Rust in debug builds ([listed as overflow][rust-ops]); `checked_shl` returns `Option`. |

Sub-question: bit operations on the default `Int`. They are natural under 1A and 1B. Under 1C and 1D they have no fixed width, and JavaScript's own operators truncate to 32 bits, so the usual answer is to offer them on sized types only.

## 7. Float types

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **7A. One type, binary64** | "Integer versus float" is two names. It is exactly a JavaScript `number` and Wasm `f64`. | None. | None. | Elm, PureScript (`Number`), Gleam, Koka. Graphics and audio buffers are then typed-array elements read as binary64. |
| **7B. `Float64` and `Float32`** | Exact results for binary formats, GPU and audio data, and native interop. | `Math.fround` after each 32-bit operation. Scala.js judged this affordable once `fround` existed and removed its non-strict mode (research). | None. | Rust, Swift, Kotlin, Roc, Scala.js. |
| **7C. A built-in decimal as well** | Money and "0.1 + 0.2" behave as written. | A library over `BigInt`; TC39 Decimal is Stage 1 (research). | A 128-bit fixed-point type. | Roc: `Dec` has 18 decimal places and is the type an unconstrained literal defaults to ([langref][roc-num]). |

Two notes for every option. Wasm picks NaN payload bits non-deterministically ([numerics][wasm-num]), so a bit-cast of a NaN must canonicalise it for targets to agree. Functions such as `sin` and `pow` are not bit-identical across engines and C libraries (memory), so "defined once for every target" needs either Pynkie's own implementations or a stated exception for them.

## 8. NaN, equality and ordering under the type classes

ADR 0003 gives each type one `Eq` and one `Ord` instance and derives them for records.

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **8A. IEEE instances**: `nan == nan` is false | `==` and `<` are the hardware comparison and what JavaScript, C and numeric code expect. | None. | None. | Haskell ([docs: the instance "does not satisfy reflexivity"][hs-eq]), PureScript ([`===`][ps-eq]), Elm. They accept instances that break the class laws: a NaN is never found in a list, set or map, and sorting with one is undefined. |
| **8B. `Float` has no `Eq` or `Ord`**; comparison is a weaker class or plain functions | The classes stay lawful and the gap is visible in types. | None. | None. | Rust: `f64` has `PartialEq` and `PartialOrd` only, with `total_cmp` for sorting ([`f64`][rust-f64]). The cost is that a record holding a float cannot derive `Eq`, and the hierarchy doubles; Rust answers with wrapper types from libraries. |
| **8C. Total, lawful instances**: NaN equals itself and sorts after every number; IEEE comparison is a named function | Lawful classes, and floats work as keys, in sets, in derived equality and in sorts. | Two extra compares where a NaN is possible. JavaScript's own `Map` and `Set` already compare this way ([SameValueZero][js-eq]). | The same compares. | Kotlin when a float is compared as a general value: NaN equals itself, is greater than everything, and `-0.0` is less than `0.0` ([numbers][kotlin-num]). Sub-choice: whether `-0.0` equals `0.0` (SameValueZero says yes; Kotlin's ordering and IEEE `totalOrder` say no). The cost is that `x == x` no longer detects NaN; `Float.isNaN` does. |
| **8D. No NaN value**: an operation that would make one crashes or returns `Option` | IEEE and lawful agree, because the awkward value does not exist. | A test after each division, square root and similar; foreign floats are tested at the boundary, which ADR 0005 already does for foreign values. | The same tests. | No surveyed language (unverified). It lengthens the crash list or changes the types of float operations. |

## 9. Converting between float and integer

No option converts implicitly; Elm, PureScript, Gleam and Rust all require a named function.

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **9A. Saturate**; NaN becomes 0 | Total, cheap, and identical to Wasm `trunc_sat`. | `Math.trunc` plus a clamp (`\| 0` wraps instead of saturating). | None on arm64, whose convert instruction saturates and gives 0 for NaN; an explicit clamp on x86-64, whose instruction returns the minimum integer for NaN, infinity and every out-of-range value (hardware probes; [mirror][x86-cvt]). | Rust `as` ([NaN returns 0][rust-ops]), Kotlin `toInt` ([docs][kotlin-toint]), PureScript `round`, `floor`, `ceil`, `trunc` ([clamped][ps-int]). The cost is that NaN quietly becomes 0. |
| **9B. Return `Option`** | Nothing is lost silently and nothing crashes. | The same test, plus an `Option`. | The same. | PureScript `fromNumber` ([`Maybe Int`][ps-int]), Swift `Int(exactly:)` ([returns `nil`][swift-exactly]), Rust `TryFrom` for lossy integer conversions ([docs][rust-from]). |
| **9C. Crash** on NaN or out of range | A lost value never continues. One more crash-list entry. | A test. | Wasm's plain `trunc` traps natively. | Swift `Int(x)`: "a runtime error may occur" out of bounds ([docs][swift-int]); a probe run this session trapped on NaN, on infinity and on a value above `Int.max`. |

The rounding mode is always in the function's name (`round`, `floor`, `ceiling`, `truncate`). Integer to float is exact for every `Int` under 1B and 1D; under 1A and 1C it rounds above 2^53, so it needs the same three-way choice.

## 10. Numeric literals under full inference

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **10A. The spelling fixes the type**: `1` is `Int`, `1.0` is `Float` | Inference needs no extra rule, and a literal never causes an ambiguous-type error. | None. | None. | PureScript ([syntax][ps-syntax]), Gleam. The cost is that `2 * 3.5` is an error and sized types need a suffix (`255u8`, as Rust allows) or a conversion the compiler evaluates. |
| **10B. Polymorphic over the built-in number types, with a default** | `let x: UInt8 = 255` and `2 * 3.5` both work; one extra inference rule; not open to user types. | None; resolved at compile time. | None. | Elm: a literal has the built-in constrained type `number`, which only `Int` and `Float` fill ([guide][elm-types]). Rust: an unconstrained literal becomes `i32`, a float literal `f64` ([reference][rust-lit]). |
| **10C. Polymorphic through a type class, with a default** | A user's `Decimal`, `Rational` or `Money` takes literals like a built-in. | A dictionary call wherever the type stays unknown; ADR 0003 already requires its removal where the type is known. | The same. | Haskell: `1` means `fromInteger 1` at `Num a => a`, and ambiguity is settled by `default (Integer, Double)` ([Report][hs-ch4]). Swift: literal protocols with `Int` and `Double` as the defaults ([docs][swift-lit]). Roc: inferred from use, default `Dec`, open to custom number types ([langref][roc-num]). The cost is errors that name a class the user never wrote, which ADR 0003's error-message requirement must then cover. |

What `double(x) = x * 2` infers: `Int -> Int` under 10A; `number -> number` in Elm's form of 10B; `Num a => a -> a` under 10C. Under every option the compiler rejects a literal that does not fit its type.

## 11. Arithmetic operators and the numeric classes

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **11A. Separate operators per type** | No classes are involved; every operator has one type. | None. | None. | Gleam: "numerical operators are not overloaded" (`+` and `+.`, [tour][gleam-tour]). With sized types this needs named functions such as `Int32.add`. |
| **11B. One class for numbers** | One name to learn; `+` works on every number. | Dictionary removal as in 10C. | The same. | Haskell's `Num` ([Report][hs-ch6]). It bundles `+`, `*`, `abs`, `signum` and `fromInteger`, so a vector type cannot join without inventing the rest. |
| **11C. A ladder of algebraic classes** | Each class has laws, and types join at the level they satisfy. | The same. | The same. | PureScript: `Semiring`, `Ring`, `EuclideanRing` and onward ([prelude][ps-euclid]). The cost is vocabulary; ADR 0003 answers it with concrete names beside the general ones. Floats satisfy the laws only approximately. |
| **11D. One class per operator** | Any type may define `+` alone; operands may differ in type. | The same. | The same. | Rust's `Add`, `Mul` and the rest (memory). Mixed operand types weaken inference; ADR 0003's functional dependencies are the tool for that. |

## 12. The text type: what it is and how it is stored

ADR 0008's examples write the type as `String`; whether it is named `String` or `Text` is a naming sub-question.

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **12A. Exactly a JavaScript string**: UTF-16 code units, lone surrogates allowed | No check and no copy at any boundary. | None. | Either UTF-16 storage (twice the memory for ASCII, and a transcode at every operating-system call) or different behaviour per target. It also sits badly with "nothing may assume JavaScript". | PureScript, Elm, Scala.js ([maps to `string`][scalajs-types]), Kotlin on the JVM. |
| **12B. A sequence of Unicode scalar values**, always well formed; storage is the target's choice and cannot be observed | One meaning on every target, with each target's native storage: a JavaScript string on JavaScript, UTF-8 natively. No copy on JavaScript. | One linear `isWellFormed` scan when a foreign string enters, with no copy; ADR 0005's boundary check already runs there, and its trust marker skips it. | None. | Swift changed native storage from UTF-16 to UTF-8 in Swift 5 without changing the API ([blog][swift-utf8]). Koka holds UTF-8 in C and a native string on JavaScript ([C][koka-string-h], [JS][koka-string-js]). The cost is that the API may not expose code units or promise constant-time offsets (decisions 13 and 14). |
| **12C. UTF-8 bytes on every target** | Byte offsets and sizes mean the same everywhere; native storage is free. | A `Uint8Array` with `TextEncoder` and `TextDecoder` at every boundary: a copy each way, and lone surrogates become U+FFFD ([Encoding standard][whatwg-enc]). The research cites 600 to 2,500 ns for a short string in wasm-bindgen (secondary). | None. | Rust ([book][rust-strings]), Roc ([`Str`][roc-str]). Rust on the web pays the copies. |

On Wasm, the JS String Builtins (finished, in Wasm 3.0) operate on a JavaScript string held as an `externref` ([overview][wasm-strings]); that they avoid a copy is not stated on the page read (unverified).

## 13. What a "character" is

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **13A. A Unicode scalar value** | A fixed definition that never changes with a Unicode release. | Iteration by code point is built in ([string iterator][js-iter]). | UTF-8 decoding. | Rust `char` ([book][rust-strings]), Koka, Lean. The cost is that a flag or an emoji with a skin tone is several characters; the answer is a named grapheme function. |
| **13B. A grapheme cluster** | What a reader sees as one character. | `Intl.Segmenter` does it ([MDN][js-seg]), but its tables belong to the engine, so results could differ per target (memory); shipping Pynkie's own tables fixes that at a size cost. | The tables ship in the runtime. | Swift's `Character` ([book][swift-strings]); Gleam's `string.length` counts graphemes in linear time ([stdlib][gleam-string]). Cluster rules change between Unicode versions ([UAX 29][uax29]), so a count is tied to a version. |
| **13C. A UTF-16 code unit** | Constant-time indexing on JavaScript. | None. | Only works with 12A. | PureScript's `Char` ([Prim][ps-prim]); Scala.js, whose runtime reads and builds a `Char` with `charCodeAt` and `fromCharCode` ([source][scalajs-corelib]). |
| **13D. No character type**: a "character" is a one-element text | One fewer type; pattern matching on text covers the uses. | None. | None. | Roc has no character type in the builtins read ([`Str`][roc-str]) (inference). |

## 14. Length and indexing

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **14A. No function called `length`**; each count is named for what it counts (scalars, graphemes, UTF-8 bytes) | Nobody gets the wrong count by accident; each cost is in the documentation. | Scalar and grapheme counts are linear; the UTF-8 size needs a pass. | Byte size is constant; the others are linear. | Roc: `Str.len` returns "guidance about string length instead of a number" and points to `count_utf8_bytes` ([`Str`][roc-str]). Rust's `len` is bytes ([book][rust-strings]). |
| **14B. `length` counts scalar values** | One obvious answer that is stable across Unicode versions. | Linear, unless the runtime caches it. | Linear, unless cached. | PureScript's `Data.String.length` ([linear][ps-codepoints]). Lean caches it and answers in constant time ([reference][lean-string]). |
| **14C. `length` counts graphemes** | Matches what is on screen. | Linear, with 13B's table question. | Linear. | Swift's `count` ([book][swift-strings]), Gleam ([stdlib][gleam-string]). |
| **14D. `length` counts code units** | Constant time on JavaScript. | None. | Only with 12A. | Elm: `String.length` is the JavaScript `length` ([kernel][elm-string]). |

Indexing sub-question, for every option: an integer index is either absent, with positions as slices or opaque indices (Rust, Swift's `String.Index`, Koka's `sslice`, [source][koka-sslice]), or a linear-time function returning `Option`. Constant-time integer indexing exists only under 12A with 14D.

## 15. The bytes type

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **15A. An opaque immutable `Bytes`** over a `Uint8Array` | One bytes type that is the platform's own; slices are views. | JavaScript can mutate a shared `Uint8Array`, so each crossing is a copy, a trust marker (ADR 0005), or an immutable buffer once engines ship one (TC39 Immutable ArrayBuffer is [Stage 2.7][tc39-iab]). | None. | Elm's `Bytes`, in its own package with `Encode` and `Decode` modules ([source][elm-bytes]). |
| **15B. The general array type at `UInt8`**, stored compactly by the compiler | No separate type to learn; every array function works on bytes. | The compiler must specialise arrays of `UInt8` to typed arrays, or a byte costs eight. The same boundary question as 15A. | A plain byte vector. | Rust's `Vec<u8>` (memory); Roc's `List U8` (memory). |
| **15C. `Bytes` plus bit-level patterns** | Binary formats are parsed by pattern matching. | Pattern compilation over a `Uint8Array`. | The same. | Gleam's `BitArray` holds bits, not only whole bytes, and wraps a `Uint8Array` on JavaScript ([prelude][gleam-prelude]). |

Reading one byte returns `Option<UInt8>` under the no-partial-functions rule. Base64 and hex are built into JavaScript from ES2026 ([finished proposals][tc39-fin]).

## 16. How these types appear in exported `.d.ts`

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **16A. Plain types**: `number`, `bigint`, `string`, `Uint8Array` | A TypeScript caller writes `add(1, 2)` with nothing to import. | TypeScript accepts `add(1.5, 2)`; the boundary must test integers at run time, or trust. | Not applicable. | Kotlin/JS exports `Int` as a number and cannot tell numeric types apart at run time ([docs][kotlin-js]). |
| **16B. Branded types**: `type Int = number & { readonly [brand]: "Int" }` | TypeScript rejects a float where an `Int` is wanted and keeps `Int32` apart from `Float`. | Callers convert through an exported helper (`Int.from(n)` returning an option). Results still work wherever a `number` does. | Not applicable. | Branding is a convention, not a TypeScript feature; the official playground shows it ([nominal typing][ts-brand]). |
| **16C. Plain parameters, branded results** | Calls stay unceremonious, and results document their exact type. | Parameters are tested at run time as in 16A. | Not applicable. | A combination; no surveyed language documents it (unverified). |

A 64-bit integer is `bigint` under every option; if stored as a two-word pair, each export converts. A promoting integer (1C) needs `number | bigint` or an opaque type with helpers.

## 17. The closed list of built-in operations allowed to crash

Each earlier decision adds to or leaves this list alone. Candidates:

| Candidate | On the list when |
|---|---|
| Stack or memory exhaustion | Always; no target can prevent it. |
| An explicit `crash` call, and a hole in a development build (ADR 0007) | Always, if the language has them. |
| Building a text, bytes or array past the target's size limit (V8 caps strings at 2^29 − 24 units, [MDN][js-string]) | Always, or the building functions return `Option`. |
| Integer overflow | 3B. |
| Integer division or remainder by zero | 5A. |
| Shift count out of range | 6C. |
| Float to integer out of range | 9C. |
| An operation producing NaN | 8D with crashing. |
| Index out of bounds | Never, if every lookup returns `Option`. |
| A foreign value failing its boundary check | ADR 0005 names the binding; whether that is a crash or a typed failure is its own question. |

| Option | Optimises | Cost on JavaScript | Cost on native | Who chose it, and their answer |
|---|---|---|---|---|
| **17A. Resources and explicit crashes only**; all arithmetic is total | The shortest list; a pure function cannot stop a program by arithmetic. | The totality choices above (wrap or checked, zero or `Option`). | The same. | Elm comes close; its integer `modBy 0` still crashes ([kernel][elm-kernel]). Gleam defines division by zero instead. |
| **17B. Add overflow and division by zero** | A wrong number is treated as worse than a stop. | The checks of 3B and 5A. | The same, cheaper. | Roc and Swift. Rust always panics on zero division and panics on overflow by profile. |
| **17C. The list depends on the build mode** | Checks in development, speed in release. | None in release. | None in release. | Rust's `overflow-checks` profile setting ([Cargo][rust-overflow]); Scala.js's configurable undefined behaviours (research). This conflicts with ADR 0005, which calls any behaviour difference between build modes a compiler bug, so choosing it means amending that ADR. |

What a crash is at run time (whether the `Effect` runtime can observe it) belongs to the effects ticket.

## 18. What a "line" is

[Issue 33](https://github.com/dfadler/pynkie/issues/33) left this here for the line counter.

| Option | Optimises | Cost | Who chose it |
|---|---|---|---|
| **18A. Split on `\n`, dropping one `\r` before it; a final terminator does not start a line** | Unix and Windows files give the same count; `"a\nb\n"` is 2 and `""` is 0. | One rule to state. | Rust's `str::lines` (memory). |
| **18B. Count `\n`** | Agrees with `wc -l`. | A last line without a terminator is not counted. | POSIX `wc` (memory). |
| **18C. Every Unicode line terminator** | Text from any source splits where a reader sees a break. | A larger terminator set to specify and test. | Python's `splitlines` (memory). |

## The line counter's count under the leading options

The pure module of the first slice, in both syntaxes (definition keywords are illustrative; ADR 0008 does not fix them):

```text
// Count.p.pnk
export fn countLines(text) = String.lines(text) |> List.length

-- Count.c.pnk
export countLines text = String.lines text |> List.length
```

| If decision 1 is | Inferred type | `.d.ts` under 16A | `.d.ts` under 16B | What the TypeScript consumer sees |
|---|---|---|---|---|
| 1A, 64-bit | `String -> Int` | `(text: string) => bigint` | the same | `countLines("a\nb") === 2n`; printing works, `JSON.stringify` does not. |
| 1B, 32-bit | `String -> Int` | `(text: string) => number` | `(text: string) => Int` | `=== 2`. The ceiling of 2,147,483,647 lines is above V8's string limit. |
| 1C, arbitrary precision | `String -> Int` | `(text: string) => number \| bigint`, or an opaque `Integer` | an opaque `Integer` | `=== 2` in practice; the type admits a `bigint` the program can never produce. |
| 1D, checked 53-bit | `String -> Int` | `(text: string) => number` | `(text: string) => Int` | `=== 2`. |

- **Literals.** `List.length` is a fold that adds `1` from `0`. Under 10A both are `Int`. Under 10B they default to `Int`. Under 10C `List.length` is either declared at `Int` or generalised to `Num a => List<b> -> a`, and the exported annotation (ADR 0003's convention) settles `countLines` at `Int`.
- **Overflow.** Under 3B or 1D each increment carries a check unless the compiler proves the count is bounded by the list's size, which it can.
- **The argument.** Under 12A `text` is used as given. Under 12B a call from TypeScript runs one `isWellFormed` scan and no copy. Under 12C it is encoded to UTF-8 first.
- **The message.** `"${path}: ${count} lines"` needs integer-to-text formatting, which is one function for every option; under 1A on `BigInt` it is the engine's `toString`.

## Summary

| # | Decision | Options | Main cost on JavaScript | Main cost on native | Tied to |
|---|---|---|---|---|---|
| 1 | Default integer | 64-bit; 32-bit; arbitrary; checked 53-bit | 64-bit has no fast portable form | 53-bit is an odd width; arbitrary needs a library | 3, 16 |
| 2 | Sized integers | full ladder; native-only set; library types | coercion per operation | none | 1, 15 |
| 3 | Overflow | wrap; crash; `Option`; widen | a compare per checked operation | a flag branch | 1, 17 |
| 4 | Division rounding | truncate; floor; Euclidean | a fix-up unless truncating | the same | — |
| 5 | Division by zero | crash; defined value; ruled out by type | an explicit test | an explicit test | 17 |
| 6 | Shifts | mask; arithmetic; crash | a compare unless masking | the same | 17 |
| 7 | Float types | one; two widths; plus decimal | `fround`; decimal is a library | none | 10 |
| 8 | NaN, `Eq`, `Ord` | IEEE; no instances; total; no NaN | two compares if total | the same | ADR 0003 |
| 9 | Float to integer | saturate; `Option`; crash | a clamp or test | the same | 17 |
| 10 | Literals | fixed by spelling; built-in polymorphism; type class | none once resolved | none | 11 |
| 11 | Operators and classes | per type; one class; ladder; per operator | dictionary removal | the same | 10 |
| 12 | Text storage | JavaScript string; scalar values; UTF-8 | a scan (scalar values) or copies (UTF-8) | UTF-16 if a JavaScript string | 13, 14 |
| 13 | Character | scalar; grapheme; code unit; none | grapheme tables | grapheme tables | 12 |
| 14 | Length and indexing | named counts; scalars; graphemes; code units | linear counts | linear counts | 12, 13 |
| 15 | Bytes | opaque `Bytes`; array of `UInt8`; with bit patterns | copy, trust or immutable buffer at the boundary | none | 2 |
| 16 | `.d.ts` | plain; branded; mixed | run-time tests if plain | not applicable | 1 |
| 17 | Crash list | resources only; plus arithmetic; by build mode | the checks chosen above | the same | 3, 5, 6, 9; ADR 0005 |
| 18 | A line | `\n` with `\r` dropped; count `\n`; all terminators | none | none | issue 33 |

## Not verified

- The Rust release in which saturating casts landed.
- Arm's own instruction pages (the links redirect to a 404), so the arm64 facts rest on the native run alone; the x86-64 run was under Rosetta 2, backed by an unofficial mirror of the Intel manual.
- Rust's `NonZero` types, `Add`-style operator traits and `str::lines`; Python's `splitlines`; POSIX `wc`; Rust and Roc byte vectors.
- That `sin`, `pow` and similar differ across engines and C libraries; that `Intl.Segmenter` results vary with the engine's Unicode tables.
- That JS String Builtins avoid copying; that Roc has no character type.
- Each "no surveyed language does this" (checked 53-bit default, `Option`-returning `+`, `NonZero` divisors by default, NaN-free floats, plain parameters with branded results).
- The benchmark figures beyond the one machine and one loop shape stated. No fetched page addressed AI agents.

[js-safe]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER
[es-abs]: https://tc39.es/ecma262/multipage/abstract-operations.html
[js-rem]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Remainder
[js-div]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Division
[js-shl]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Left_shift
[js-string]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/length
[js-eq]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness
[js-iter]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/Symbol.iterator
[js-seg]: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter/Segmenter
[tc39-fin]: https://github.com/tc39/proposals/blob/main/finished-proposals.md
[tc39-iab]: https://github.com/tc39/proposal-immutable-arraybuffer
[whatwg-enc]: https://encoding.spec.whatwg.org/
[ts-brand]: https://www.typescriptlang.org/play/typescript/language-extensions/nominal-typing.ts.html
[wasm-num]: https://webassembly.github.io/spec/core/exec/numerics.html
[wasm-strings]: https://github.com/WebAssembly/js-string-builtins/blob/main/proposals/js-string-builtins/Overview.md
[uax29]: https://unicode.org/reports/tr29/
[rust-lit]: https://doc.rust-lang.org/reference/expressions/literal-expr.html
[rust-ops]: https://doc.rust-lang.org/reference/expressions/operator-expr.html
[rust-i32]: https://doc.rust-lang.org/std/primitive.i32.html
[rust-f64]: https://doc.rust-lang.org/std/primitive.f64.html
[rust-overflow]: https://doc.rust-lang.org/cargo/reference/profiles.html
[rust-strings]: https://doc.rust-lang.org/book/ch08-02-strings.html
[rust-from]: https://doc.rust-lang.org/std/convert/trait.From.html
[swift-basics]: https://docs.swift.org/swift-book/documentation/the-swift-programming-language/thebasics/
[swift-ops]: https://docs.swift.org/swift-book/documentation/the-swift-programming-language/advancedoperators/
[swift-strings]: https://docs.swift.org/swift-book/documentation/the-swift-programming-language/stringsandcharacters/
[swift-utf8]: https://www.swift.org/blog/utf8-string/
[swift-div]: https://developer.apple.com/documentation/swift/binaryinteger
[swift-int]: https://developer.apple.com/documentation/swift/int
[swift-exactly]: https://developer.apple.com/documentation/swift/int
[swift-lit]: https://developer.apple.com/documentation/swift/integerliteraltype
[kotlin-num]: https://kotlinlang.org/docs/numbers.html
[kotlin-js]: https://kotlinlang.org/docs/js-to-kotlin-interop.html
[kotlin-toint]: https://kotlinlang.org/api/core/kotlin-stdlib/kotlin/-double/to-int.html
[scalajs-sem]: https://www.scala-js.org/doc/semantics.html
[x86-idiv]: https://www.felixcloutier.com/x86/idiv
[x86-cvt]: https://www.felixcloutier.com/x86/cvttsd2si
[scalajs-long]: https://github.com/scala-js/scala-js/blob/main/linker-private-library/src/main/scala/org/scalajs/linker/runtime/RuntimeLong.scala
[scalajs-corelib]: https://github.com/scala-js/scala-js/blob/main/linker/shared/src/main/scala/org/scalajs/linker/backend/emitter/CoreJSLib.scala
[swift-shift]: https://github.com/swiftlang/swift/blob/main/stdlib/public/core/Integers.swift
[scalajs-types]: https://www.scala-js.org/doc/interoperability/types.html
[hs-ch4]: https://www.haskell.org/onlinereport/haskell2010/haskellch4.html
[hs-ch6]: https://www.haskell.org/onlinereport/haskell2010/haskellch6.html
[hs-eq]: https://hackage-content.haskell.org/package/base-4.22.1.0/docs/Data-Eq.html
[ghc-bugs]: https://downloads.haskell.org/ghc/latest/docs/users_guide/bugs.html
[idris-js]: https://idris2.readthedocs.io/en/latest/backends/javascript.html
[lean-nat]: https://lean-lang.org/doc/reference/latest/Basic-Types/Natural-Numbers/
[lean-string]: https://lean-lang.org/doc/reference/latest/Basic-Types/Strings/
[dart-num]: https://dart.dev/resources/language/number-representation
[elm-kernel]: https://github.com/elm/core/blob/master/src/Elm/Kernel/Basics.js
[elm-string]: https://github.com/elm/core/blob/master/src/Elm/Kernel/String.js
[elm-types]: https://guide.elm-lang.org/types/reading_types.html
[elm-bytes]: https://github.com/elm/bytes/blob/master/src/Bytes.elm
[ps-types]: https://github.com/purescript/documentation/blob/master/language/Types.md
[ps-syntax]: https://github.com/purescript/documentation/blob/master/language/Syntax.md
[ps-euclid]: https://github.com/purescript/purescript-prelude/blob/master/src/Data/EuclideanRing.js
[ps-eq]: https://github.com/purescript/purescript-prelude/blob/master/src/Data/Eq.js
[ps-int]: https://github.com/purescript/purescript-integers/blob/master/src/Data/Int.purs
[ps-prim]: https://pursuit.purescript.org/builtins/docs/Prim
[ps-codepoints]: https://github.com/purescript/purescript-strings/blob/master/src/Data/String/CodePoints.purs
[gleam-tour]: https://tour.gleam.run/everything/
[gleam-int]: https://github.com/gleam-lang/stdlib/blob/main/src/gleam/int.gleam
[gleam-string]: https://github.com/gleam-lang/stdlib/blob/main/src/gleam/string.gleam
[gleam-prelude]: https://github.com/gleam-lang/gleam/blob/main/compiler-core/templates/prelude.mjs
[roc-num]: https://github.com/roc-lang/roc/blob/main/docs/langref/numbers.md
[roc-str]: https://www.roc-lang.org/builtins/Str
[koka-js]: https://github.com/koka-lang/koka/blob/HEAD/lib/std/core/inline/types.js
[koka-types]: https://github.com/koka-lang/koka/blob/master/lib/std/core/types.kk
[koka-int]: https://github.com/koka-lang/koka/blob/master/lib/std/core/int.kk
[koka-string-h]: https://github.com/koka-lang/koka/blob/master/kklib/include/kklib/string.h
[koka-string-js]: https://github.com/koka-lang/koka/blob/master/lib/std/core/inline/string.js
[koka-sslice]: https://github.com/koka-lang/koka/blob/master/lib/std/core/sslice.kk
