# Core sufficiency: can the first library be written over `Core`?

ADR 0029 names about 45 `Core` operations and about 120 library functions meant to be Pynkie source over them. Both lists are in the [option sheet](https://github.com/dfadler/pynkie/blob/prototype/core-library-names-options/docs/prototypes/core-library-names-options/README.md), decisions 1 and 8. This checks every function against the operation list.

Result: 120 functions checked (the 118 of the table, plus `Effect.fail` and `crash` from ADR 0030), and the class members and operators on the built-in types. Two things need a new operation: `%` on floats and `Float.parse`. Two need a decision outside `Core`: `&&` and `||` cannot skip their right side as library operators, and the `Effect` functions have no runtime names to call. Six more are operations whose result the sheet does not state. All ten are in [Gaps](#gaps). Everything else can be written as listed.

## Claims this check rests on

| Claim | Source | Status |
|---|---|---|
| The operation list and the function table are the option sheet's decisions 1 and 8 | `origin/prototype/core-library-names-options`, read 2026-12-31 | verified |
| ADRs 0012, 0013, 0017, 0021, 0022, 0026, 0027, 0029 are as on `origin/main`; ADR 0030 as on `origin/adr-0030-raising-and-deriving` | `git show`, 2026-12-31 | verified |
| No ADR gives a `Char` literal, a lambda of two parameters, the cases of `Ordering` beyond `Less`, or says `&&` skips its right side | `git grep` over `docs/adr` on `origin/main` | verified (absence by search) |
| Unicode's `White_Space` property is 25 code points and has not changed since Unicode 6.3 | memory | unverified |
| The UTF-8 well-formed byte ranges used below are Unicode's Table 3-7 | memory | unverified |
| A product or quotient of two exactly held floats is correctly rounded by one IEEE operation | memory (IEEE 754) | unverified |

## Assumptions needed to write any body

The sheet names groups, not every operation. These spellings are assumed.

| Assumed | Why |
|---|---|
| `Core.stringNext(s, p)` returns `Core.Found((char, next))` | The sheet says "partial at the end" and nothing else |
| `Core.intCompare` and the other three compare operations return `-1`, `0` or `1` as an `Int` | See gap 2 |
| Conversions are named `Core.intToUInt8`, `Core.uint8ToInt` and so on | "conversions between widths (partial)" |
| `Core.floatToIntFloor`, `floatToIntCeil`, `floatToIntRound`, `floatToIntTruncate` | "`floatToInt` per rounding mode" |
| `Core.bytesAt` returns a `UInt8`; `Core.bytesFromList` takes a `List<UInt8>`; `Core.bytesConcat` takes a `List<Bytes>` | Not stated |
| `Ordering` is library source: `type Ordering { Less, Equal, Greater }` | ADR 0027 shows `Less` only |
| A lambda has one parameter (`x -> ...`); helpers with more are local `fn`s | No ADR shows a two-parameter lambda |
| Characters are written as code numbers (`10` for a line feed) | No ADR gives a `Char` literal |

Private helpers used in the tables:

```text
fn get(xs, i) = match Core.listAt(xs, i) { Core.Found(x) -> x, Core.Missing -> crash("index out of range") }
fn code(c) = Core.charToCode(c)
fn char(n) = match Core.charFromCode(n) { Core.Found(c) -> c, Core.Missing -> crash("not a scalar value") }
fn start(s) = Core.stringStart(s)
```

## Classes on the built-in types

| Class | Type | Built from |
|---|---|---|
| `Eq` | `Int`, each sized integer | `Core.intEquals` (per prefix) |
| `Eq` | `Float`, `Float32` | `Core.floatEquals` |
| `Eq` | `String` | `Core.stringEquals` |
| `Eq` | `Char` | `Core.intEquals(code(a), code(b))` |
| `Eq` | `Bool` | `if (a) b else !b` |
| `Eq` | `Unit` | `true` |
| `Eq` | `List<a>` | counts equal, then a walk by `Core.listAt` with `Eq<a>` |
| `Eq` | `Bytes` | counts equal, then a walk by `Core.bytesAt` with `UInt8`'s `Eq`. No `bytesEquals` is needed |
| `Eq` | tuples, `Option`, `Result`, `Ordering` | derived (ADR 0030) |
| `Ord` | numbers, `String` | `Core.intCompare`, `Core.floatCompare`, `Core.stringCompare`, mapped to `Ordering` (gap 2) |
| `Ord` | `Char` | `Core.intCompare` on the codes |
| `Ord` | `Bool`, `List<a>`, `Bytes`, tuples, `Option` | `false` before `true`; first difference, then the shorter first; derived |
| `Ord` | `<`, `<=`, `>`, `>=`, `min`, `max` | defaults over `compare` (ADR 0027's example) |
| `Mappable` | `List`, `Option`, `Result<_, e>` | `List.map`, `Option.map`, `Result.map` |
| `Mappable`, `Seq`, `MapFailure`, `StackSafe` | `Effect` | the runtime (see [Effect](#effect)) |
| `Seq` | `Option`, `Result<_, e>` | `pure = Some` or `Ok`; `bind` is a `match`; `loop` is the default |
| `Seq` | `List` | `pure(x) = [x]`; `bind(xs, f) = List.flatMap(f, xs)`; `loop` is the default |
| `MapFailure` | `Result` | `Result.mapFailure` |
| `ToString` | `Int`, sized integers | `Int.toString` (body below) |
| `ToString` | `Float`, `Float32` | `Core.floatToString` |
| `ToString` | `String`, `Char`, `Bool` | the string itself; `Core.stringFromChars([c])`; `if (b) "true" else "false"` |
| `Debug` | numbers, `Bool` | the same text as `ToString` |
| `Debug` | `String` | quotes and escapes (body below) |
| `Debug` | `List<a>`, tuples, `Option`, `Result` | `"[" + join + "]"` over `Debug<a>`; derived |
| `Debug` | `Char`, `Bytes`, `Unit` | expressible, but the text is not decided (see [unclear](#signatures-that-are-unclear)) |

The numeric ladder:

| Member | Integers | Floats | `String`, `List` |
|---|---|---|---|
| `+`, `zero` | `Core.intAdd`, `0` | `Core.floatAdd`, `0.0` | `Core.stringConcat([a, b])`, `""`; `[...a, ...b]`, `[]` |
| `-` | `Core.intSubtract` | `Core.floatSubtract` | |
| `negate` | `Core.intSubtract(0, x)` | `Core.floatMultiply(Core.floatSubtract(0.0, 1.0), x)` | |
| `*`, `one` | `Core.intMultiply`, `1` | `Core.floatMultiply`, `1.0` | |
| `/` | `Core.intDivide`, with `Core.Missing -> crash("division by zero")` | `Core.floatDivide` | |
| `%` | `Core.intRemainder`, the same way | **no operation** (gap 3) | |
| literals | the compiler | the compiler | |

Float `negate` is not `0.0 - x`: that gives `0.0` for `0.0`, and the right answer is `-0.0`. Multiplying by `-1.0` is right, and `-1.0` itself must be built as `0.0 - 1.0` because a negative literal is `negate` applied to a literal (ADR 0026).

The operators `==`, `!=`, `<` and the rest are aliases of class members (ADR 0027). `!` is `Bool.not`. `|>` is `Function.pipe`. `&&` and `||` are gap 1.

## Every function

Signatures are Curry-style types with the data last. "walk" means recursion with `Core.stringNext` or a list pattern.

### List

| Function | Signature | Built from |
|---|---|---|
| `map` | `(a -> b) -> List<a> -> List<b>` | `Core.listBuild(Core.listCount(xs), i -> f(get(xs, i)))` |
| `mapWithIndex` | `(Int -> a -> b) -> List<a> -> List<b>` | `Core.listBuild`, `get` |
| `filter` | `(a -> Bool) -> List<a> -> List<a>` | `[x, ...rest]` pattern; `[x, ...filter(f, rest)]` (ADR 0021's second rewrite), or `Core.listBuilder` |
| `reduce` | `(b -> a -> b) -> b -> List<a> -> b` | list pattern, tail call |
| `reduceRight` | `(a -> b -> b) -> b -> List<a> -> b` | list pattern, a non-tail call (twins, ADR 0013) |
| `flatMap` | `(a -> List<b>) -> List<a> -> List<b>` | `[...f(x), ...flatMap(f, rest)]` |
| `find` | `(a -> Bool) -> List<a> -> Option<a>` | list pattern |
| `includes` | `a -> List<a> -> Bool where Eq<a>` | `List.some(_ == x, xs)` |
| `some`, `every` | `(a -> Bool) -> List<a> -> Bool` | list pattern, `if` |
| `at` | `Int -> List<a> -> Option<a>` | `Core.listAt`, `Found -> Some`, `Missing -> None` |
| `first`, `last` | `List<a> -> Option<a>` | `List.at(0, xs)`; `List.at(List.length(xs) - 1, xs)` |
| `rest` | `List<a> -> Option<List<a>>` | `[_, ...rest] -> Some(rest)`, `[] -> None` |
| `take`, `drop` | `Int -> List<a> -> List<a>` | `List.slice` |
| `slice` | `Int -> Int -> List<a> -> List<a>` | clamp both ends with `Int.clamp`, then `Core.listBuild(to - from, i -> get(xs, from + i))` |
| `concat` | `List<List<a>> -> List<a>` | `List.flatMap(Function.identity, xss)` |
| `append` | `List<a> -> List<a> -> List<a>` | `[...a, ...b]` |
| `reverse` | `List<a> -> List<a>` | `Core.listBuild(n, i -> get(xs, n - 1 - i))` |
| `sort` | `List<a> -> List<a> where Ord<a>` | `List.sortBy(compare, xs)` |
| `sortBy` | `(a -> a -> Ordering) -> List<a> -> List<a>` | merge sort (body below) |
| `zip` | `List<a> -> List<b> -> List<(a, b)>` | `Core.listBuild(Int.min(na, nb), i -> (get(xs, i), get(ys, i)))` |
| `join` | `String -> List<String> -> String` | `String.join` |
| `length` | `List<a> -> Int` | `Core.listCount` |
| `isEmpty` | `List<a> -> Bool` | `Core.listCount(xs) == 0` |
| `range` | `Int -> Int -> List<Int>` | `Core.listBuild(Int.max(0, to - from), i -> from + i)` |
| `repeat` | `Int -> a -> List<a>` | `Core.listBuild(Int.max(0, n), _ -> x)` |
| `sum` | `List<a> -> a where Additive<a>` | `List.reduce(+, zero, xs)` |

```text
fn sortBy(order, xs) = do {
  let n = List.length(xs)
  if (n < 2) xs
  else merge(order, sortBy(order, List.take(n / 2, xs)), sortBy(order, List.drop(n / 2, xs)))
}

fn merge(order, left, right) = match (left, right) {
  ([], _) -> right
  (_, []) -> left
  ([a, ...moreLeft], [b, ...moreRight]) ->
    if (order(b, a) == Less) [b, ...merge(order, left, moreRight)]
    else [a, ...merge(order, moreLeft, right)]
}
```

The sort is stable, defined as: two elements the order calls `Equal` come out in their input order. `merge` takes from the left unless the right is strictly `Less`, which gives that. `sort` needs `Ord`. A faster replacement (ADR 0021) must also be stable, because this body is the specification.

### String

| Function | Signature | Built from |
|---|---|---|
| `lines` | `String -> List<String>` | walk, `Core.stringSlice` (body below) |
| `split` | `String -> String -> List<String>` | `matchAt`, `Core.stringSlice` (body below) |
| `join` | `String -> List<String> -> String` | `Core.stringConcat(Core.listBuild(2 * n - 1, i -> if (i % 2 == 0) get(xs, i / 2) else sep))`; `""` for `[]` |
| `concat` | `List<String> -> String` | `Core.stringConcat` |
| `trim`, `trimStart`, `trimEnd` | `String -> String` | walk, `Char.isWhitespace`, `Core.stringSlice`, `Core.stringEnd` (body below) |
| `startsWith` | `String -> String -> Bool` | `Option.isSome(matchAt(prefix, start(prefix), s, start(s)))` |
| `endsWith` | `String -> String -> Bool` | skip `countScalars(s) - countScalars(suffix)` scalars, then `Core.stringEquals` on the slice to `Core.stringEnd(s)` |
| `includes` | `String -> String -> Bool` | `matchAt` tried at each position |
| `replaceAll` | `String -> String -> String -> String` | `String.join(to, String.split(from, s))` |
| `repeat` | `Int -> String -> String` | `Core.stringConcat(List.repeat(n, s))` |
| `isEmpty` | `String -> Bool` | `Core.stringEquals(s, "")` |
| `toChars` | `String -> List<Char>` | walk: `Found((c, next)) -> [c, ...from(s, next)]` |
| `fromChars` | `List<Char> -> String` | `Core.stringFromChars` |
| `countScalars` | `String -> Int` | walk with a counter |
| `countUtf8Bytes` | `String -> Int` | walk, `utf8Width` (body below) |
| `toUtf8` | `String -> Bytes` | `encode`, `Core.intToUInt8`, `Core.bytesFromList` (body below) |
| `fromUtf8` | `Bytes -> Result<String, [InvalidUtf8]>` | `decodeAt`, `Core.stringFromChars` (body below) |
| `fromUtf8Lossy` | `Bytes -> String` | the same `decodeAt`, with U+FFFD for each `Bad` |
| `stripByteOrderMark` | `String -> String` | `Core.stringNext` at the start; if the code is `0xFEFF`, `Core.stringSlice(s, next, Core.stringEnd(s))` |

`lines`. No position is ever compared: flags carry what a comparison would have told.

```text
fn lines(s) = linesFrom(s, start(s), start(s), start(s), false, false)

// lineStart: where this line began. p: where we are. crAt: the position of the scalar before p.
// lastWasCr: that scalar was a carriage return. open: this line has at least one scalar.
fn linesFrom(s, lineStart, p, crAt, lastWasCr, open) =
  match Core.stringNext(s, p) {
    Core.Missing -> if (open) [Core.stringSlice(s, lineStart, p)] else []
    Core.Found((c, next)) ->
      if (code(c) == 10)
        [Core.stringSlice(s, lineStart, if (lastWasCr) crAt else p), ...linesFrom(s, next, next, next, false, false)]
      else linesFrom(s, lineStart, next, p, code(c) == 13, true)
  }
```

`"a\nb\n"` gives 2 lines, `""` gives 0, `"a\r\nb"` gives `"a"` and `"b"`, and a lone `\r` stays in its line, as ADR 0012 says.

`split`, and the search every other function shares:

```text
// The position in s just past needle, if needle occurs at p.
fn matchAt(needle, q, s, p) =
  match Core.stringNext(needle, q) {
    Core.Missing -> Some(p)
    Core.Found((n, q2)) -> match Core.stringNext(s, p) {
      Core.Missing -> None
      Core.Found((c, p2)) -> if (code(n) == code(c)) matchAt(needle, q2, s, p2) else None
    }
  }

fn split(sep, s) =
  if (String.isEmpty(sep)) List.map(c -> Core.stringFromChars([c]), String.toChars(s))
  else splitFrom(sep, s, start(s), start(s))

fn splitFrom(sep, s, pieceStart, p) =
  match matchAt(sep, start(sep), s, p) {
    Some(after) -> [Core.stringSlice(s, pieceStart, p), ...splitFrom(sep, s, after, after)]
    None -> match Core.stringNext(s, p) {
      Core.Missing -> [Core.stringSlice(s, pieceStart, p)]
      Core.Found((_, next)) -> splitFrom(sep, s, pieceStart, next)
    }
  }
```

`trim`. There is no step backwards in `Core`, so `trimEnd` walks forwards and remembers the position after the last scalar that is not whitespace.

```text
fn trimStart(s) = Core.stringSlice(s, skipSpace(s, start(s)), Core.stringEnd(s))
fn skipSpace(s, p) = match Core.stringNext(s, p) {
  Core.Found((c, next)) if Char.isWhitespace(c) -> skipSpace(s, next)
  _ -> p
}
fn trimEnd(s) = Core.stringSlice(s, start(s), lastInk(s, start(s), start(s)))
fn lastInk(s, p, keep) = match Core.stringNext(s, p) {
  Core.Missing -> keep
  Core.Found((c, next)) -> lastInk(s, next, if (Char.isWhitespace(c)) keep else next)
}
fn trim(s) = trimEnd(trimStart(s))
```

UTF-8 out. `Int` has no bit operations, and floor division by 64 does the same job.

```text
fn utf8Width(c) = do {
  let n = code(c)
  if (n < 128) 1 else if (n < 2048) 2 else if (n < 65536) 3 else 4
}
fn encode(c) = do {
  let n = code(c)
  if (n < 128) [n]
  else if (n < 2048) [192 + n / 64, 128 + n % 64]
  else if (n < 65536) [224 + n / 4096, 128 + n / 64 % 64, 128 + n % 64]
  else [240 + n / 262144, 128 + n / 4096 % 64, 128 + n / 64 % 64, 128 + n % 64]
}
fn byte(n) = match Core.intToUInt8(n) { Core.Found(b) -> b, Core.Missing -> crash("not a byte") }
fn toUtf8(s) = Core.bytesFromList(List.map(byte, List.flatMap(encode, String.toChars(s))))
```

UTF-8 in. The offset is the `Int` index the loop already holds, so the failure can carry it.

```text
type Decoded { Scalar(char: Char, width: Int), Bad(width: Int), End }

fn byteAt(b, i) = match Core.bytesAt(b, i) { Core.Found(x) -> Some(Core.uint8ToInt(x)), Core.Missing -> None }

fn decodeAt(b, i) = match byteAt(b, i) {
  None -> End
  Some(x) ->
    if (x < 128) scalar(x, 1)
    else if (x >= 194 && x < 224) tail(b, i, 1, 1, x - 192, 128, 192)
    else if (x >= 224 && x < 240) tail(b, i, 1, 2, x - 224, if (x == 224) 160 else 128, if (x == 237) 160 else 192)
    else if (x >= 240 && x < 245) tail(b, i, 1, 3, x - 240, if (x == 240) 144 else 128, if (x == 244) 144 else 192)
    else Bad(1)
}

// Reads continuation byte k of `need`. The first must lie in low..high, which is what
// refuses overlong forms, surrogates and values past U+10FFFF. Bad(k) is the length of
// the maximal invalid sequence, which is what the lossy decoder replaces with one U+FFFD.
fn tail(b, i, k, need, total, low, high) =
  if (k > need) scalar(total, need + 1)
  else match byteAt(b, i + k) {
    Some(x) if x >= low && x < high -> tail(b, i, k + 1, need, total * 64 + (x - 128), 128, 192)
    _ -> Bad(k)
  }

fn scalar(n, width) = match Core.charFromCode(n) { Core.Found(c) -> Scalar(c, width), Core.Missing -> Bad(1) }

fn fromUtf8(b) = Result.map(Core.stringFromChars, strict(b, 0))
fn strict(b, i) = match decodeAt(b, i) {
  End -> Ok([])
  Bad(_) -> Err(InvalidUtf8(i))
  Scalar(c, width) -> Result.map(rest -> [c, ...rest], strict(b, i + width))
}
fn lossy(b, i) = match decodeAt(b, i) {
  End -> []
  Bad(width) -> [char(0xFFFD), ...lossy(b, i + width)]
  Scalar(c, width) -> [c, ...lossy(b, i + width)]
}
```

`strict` as written wraps the recursive call in `Result.map`, so the second rewrite does not apply and each step copies. The real body threads an accumulator through `Core.listBuilder`, or finds the offset first and builds after. That is a cost, not a gap.

### Int

Every row also holds for each sized integer with its own prefix, except where noted.

| Function | Signature | Built from |
|---|---|---|
| `toString` | `Int -> String` | `Core.intDivide`, `Core.intRemainder`, `Core.charFromCode`, `Core.stringFromChars` (body below) |
| `parse` | `String -> Option<Int>` | walk, `Core.intMultiplyChecked`, `Core.intAddChecked` (body below) |
| `min`, `max` | `Int -> Int -> Int` | `Ord`'s defaults |
| `abs` | `Int -> Int` | `if (n < 0) 0 - n else n` |
| `clamp` | `Int -> Int -> Int -> Int` | `Int.max(low, Int.min(high, n))` |
| `compare` | `Int -> Int -> Ordering` | `Core.intCompare` (gap 2) |
| `toFloat` | `Int -> Float` | `Core.intToFloat` |
| `addChecked`, `subtractChecked`, `multiplyChecked` | `Int -> Int -> Option<Int>` | the `Core` operation of the same name, `Found -> Some` |
| `addSaturating`, `subtractSaturating`, `multiplySaturating` | `Int -> Int -> Int` | the checked operation; on `Core.Missing` the largest or smallest value, chosen by the operands' signs |
| `addWrapping`, `subtractWrapping` | `Int -> Int -> Int` | the checked operation; on `Core.Missing` three more additions (body below) |
| `multiplyWrapping` | `Int -> Int -> Int` | 53 rounds of `addWrapping` (body below; gap 6) |
| `divide` | `Int -> Int -> Option<Int>` | `Core.intDivide`, `Found -> Some` |
| `divideTruncating`, `remainderTruncating` | `Int -> Int -> Int` | the floor pair plus one correction (body below) |

```text
fn toString(n) =
  if (n < 0) Core.stringConcat(["-", Core.stringFromChars(digitsOf(0 - n))])
  else Core.stringFromChars(digitsOf(n))
fn digitsOf(n) = if (n < 10) [char(48 + n)] else [...digitsOf(n / 10), char(48 + n % 10)]
```

`0 - n` is safe on `Int` because its range is symmetric. On a signed sized type the smallest value has no negation, so that body takes digits from the negative side with `remainderTruncating` and negates each digit, which never overflows.

```text
fn parse(s) = match Core.stringNext(s, start(s)) {
  Core.Missing -> None
  Core.Found((c, next)) ->
    if (code(c) == 45) Option.map(n -> 0 - n, digitsFrom(s, next, 0, false))
    else digitsFrom(s, start(s), 0, false)
}
fn digitsFrom(s, p, total, any) = match Core.stringNext(s, p) {
  Core.Missing -> if (any) Some(total) else None
  Core.Found((c, next)) -> do {
    let d = code(c) - 48
    if (d < 0 || d > 9) None
    else match Core.intMultiplyChecked(total, 10) {
      Core.Missing -> None
      Core.Found(tens) -> match Core.intAddChecked(tens, d) {
        Core.Missing -> None
        Core.Found(sum) -> digitsFrom(s, next, sum, true)
      }
    }
  }
}
```

Wrapping. `Int` has 2^54 − 1 values, so wrapping is arithmetic modulo `m = 2^54 − 1`, with `big = 2^53 − 1` and `m = 2 * big + 1`. No intermediate value below leaves the range, so nothing crashes first:

```text
fn addWrapping(a, b) = match Core.intAddChecked(a, b) {
  Core.Found(sum) -> sum
  Core.Missing ->
    if (a > 0) (a - big) + (b - big) - 1     // a + b - m, each step within -big..0
    else (a + big) + (b + big) + 1           // a + b + m, each step within 0..big
}
fn subtractWrapping(a, b) = addWrapping(a, 0 - b)

// a * b modulo m by doubling: the only products formed are sums.
fn multiplyWrapping(a, b) = do {
  let product = timesFrom(0, Int.abs(a), Int.abs(b))
  if ((a < 0) == (b < 0)) product else 0 - product
}
fn timesFrom(total, x, n) =
  if (n == 0) total
  else timesFrom(if (n % 2 == 1) addWrapping(total, x) else total, addWrapping(x, x), n / 2)
```

Sized wrapping is expressible too. Add and subtract use the same trick with the type's own smallest and largest values. Multiply widens to a larger type, multiplies, takes the remainder and narrows, for widths up to 32. At 64 bits there is no larger type: the body splits each operand into 32-bit halves in `UInt64` (`and`, `shiftRight`), forms `low * low` and the two cross products (each fits), and joins them with `shiftLeft` and `addWrapping`. A signed 64-bit value is first moved to `UInt64` by adding 2^63 in two steps, because the conversion between widths is partial and refuses a negative number.

```text
fn remainderTruncating(a, b) = do {
  let r = a % b                                  // floor: takes the sign of b
  if (r != 0 && (a < 0) != (b < 0)) r - b else r
}
fn divideTruncating(a, b) = do {
  let q = a / b
  if (a % b != 0 && (a < 0) != (b < 0)) q + 1 else q
}
```

### Float

| Function | Signature | Built from |
|---|---|---|
| `toString` | `Float -> String` | `Core.floatToString` |
| `parse` | `String -> Option<Float>` | **not practical as listed** (gap 4) |
| `min`, `max`, `clamp`, `compare` | as `Int` | `Core.floatCompare` and `Ord`'s defaults |
| `abs` | `Float -> Float` | `if (x < 0.0 \|\| Core.floatDivide(1.0, x) < 0.0) negate(x) else x`. The second test catches `-0.0`, which equals `0.0` (ADR 0012) |
| `isNaN` | `Float -> Bool` | `Core.floatIsNaN` |
| `round`, `floor`, `ceil`, `truncate` | `Float -> Option<Int>` | `Core.floatToIntRound` and the other three, `Found -> Some` |
| `compareIeee` | `Float -> Float -> Option<Ordering>` | `Core.floatIeeeCompare`, `Missing -> None` when either is NaN |

`floor` and its three neighbours need nothing more than `floatToInt` per mode, even out of range: they return `Option<Int>`, so a float past ±(2^53 − 1), an infinity or NaN is `None`, which is the core operation's `Missing`.

A floor that returns a `Float` is not in the table. It is expressible, because every float at or past 2^52 in size is already whole:

```text
fn floorFloat(x) = match Core.floatToIntFloor(x) {
  Core.Found(n) -> Core.intToFloat(n)
  Core.Missing -> x                              // too large to have a fraction, or infinite, or NaN
}
```

One flaw: `floorFloat(-0.5)` goes through the `Int` 0 and gives `0.0`, not `-0.0`. Nothing listed needs `sqrt`, `pi` or any other float function.

### Bool, Char, Option, Result, Tuple, Function

| Function | Signature | Built from |
|---|---|---|
| `Bool.not` | `Bool -> Bool` | `if (b) false else true` |
| `Char.toCode` | `Char -> Int` | `Core.charToCode` |
| `Char.fromCode` | `Int -> Option<Char>` | `Core.charFromCode`, `Found -> Some` |
| `Char.isDigit` | `Char -> Bool` | `code(c) >= 48 && code(c) <= 57` |
| `Char.isWhitespace` | `Char -> Bool` | a fixed list of 25 codes (below) |
| `Option.map`, `flatMap` | `(a -> b) -> Option<a> -> Option<b>`; `(a -> Option<b>) -> ...` | `match` |
| `Option.withDefault` | `a -> Option<a> -> a` | `match` |
| `Option.toResult` | `e -> Option<a> -> Result<a, e>` | `match` |
| `Option.isSome`, `isNone` | `Option<a> -> Bool` | `match` |
| `Result.map`, `mapFailure`, `flatMap` | as `Option`, over `Ok` and `Err` | `match` |
| `Result.withDefault` | `a -> Result<a, e> -> a` | `match` |
| `Result.fromOption` | `e -> Option<a> -> Result<a, e>` | `Option.toResult` |
| `Result.toOption`, `isOk`, `isErr` | `Result<a, e> -> Option<a>`, `-> Bool` | `match` |
| `Tuple.first`, `second` | `(a, b) -> a`, `(a, b) -> b` | a tuple pattern |
| `Tuple.mapFirst`, `mapSecond` | `(a -> c) -> (a, b) -> (c, b)` and its mirror | a tuple pattern |
| `Function.identity` | `a -> a` | `x` |
| `Function.compose` | `(b -> c) -> (a -> b) -> a -> c` | `x -> f(g(x))` |
| `Function.always` | `a -> b -> a` | `_ -> x` |
| `Function.flip` | `(a -> b -> c) -> b -> a -> c` | a local `fn` |
| `Function.pipe` | `a -> (a -> b) -> b` | `f(x)` |

```text
fn isWhitespace(c) = do {
  let n = code(c)
  (n >= 9 && n <= 13) || n == 32 || n == 133 || n == 160 || n == 5760
    || (n >= 8192 && n <= 8202) || n == 8232 || n == 8233 || n == 8239 || n == 8287 || n == 12288
}
```

This is Unicode's `White_Space` property. It is 25 code points, so it is a list in source, not a data table of the kind ADR 0021 leaves out. The list is fixed at this Unicode version; a later version that changed it would change the function.

### Bytes

| Function | Signature | Built from |
|---|---|---|
| `countBytes` | `Bytes -> Int` | `Core.bytesCount` |
| `slice` | `Int -> Int -> Bytes -> Bytes` | `Core.bytesSlice`, after clamping with `Int.clamp` |
| `concat` | `List<Bytes> -> Bytes` | `Core.bytesConcat` |

### Effect

| Function | Signature | Built from |
|---|---|---|
| `map` | `(a -> b) -> Effect<a, e, s> -> Effect<b, e, s>` | `bind(effect, x -> pure(f(x)))` |
| `flatMap` | `(a -> Effect<b, e, s>) -> Effect<a, e, s> -> Effect<b, e, s>` | `bind(effect, f)` |
| `fromResult` | `Result<a, e> -> Effect<a, e, s>` | `Ok(x) -> pure(x)`, `Err(e) -> Effect.fail(e)` |
| `fromOption` | `e -> Option<a> -> Effect<a, [e], s>` | `Some(x) -> pure(x)`, `None -> Effect.fail(e)` |
| `fail` (ADR 0030) | `e -> Effect<a, [e], s>` | the runtime |
| `crash` (ADR 0030) | `String -> a` | `Core.crash` |

Outside this check, because they belong to the runtime (ADRs 0006, 0013 and 0021's "`Effect`'s own operations"): `Effect`'s `pure`, `bind`, `loop` and `mapFailure`, the primitive behind `Effect.fail`, `handle`, `provide`, calling a service, and `dbg`. The four table functions are one line each over `pure`, `bind` and `fail`. See gap 5 for what is still missing to write that line.

## Gaps

Most serious first. 1 to 5 stop a function being written. 6 to 10 are things `Core` must state before a body is exact.

| # | What cannot be written | What is missing | Smallest fix |
|---|---|---|---|
| 1 | `&&` and `\|\|` as library operators that skip their right side | An operator is an alias of a function (ADR 0027) and the language is strict (ADR 0002), so `a && b` evaluates `b` always. `i < n && get(xs, i) == x` would crash | Make `&&` and `\|\|` compiler forms that mean `if (a) b else false` and `if (a) true else b`; or add an operator property beside `fillsLastArgument`, such as `{ skipsRight }` |
| 2 | Every `Ord` instance on a built-in, `Int.compare`, `Float.compare`, `Float.compareIeee`, `List.sort` | The sheet does not say what `intCompare`, `floatCompare`, `floatIeeeCompare` and `stringCompare` return. `Ordering` is library source, and the compiler does not know library types by name (ADR 0021) | A second core type beside `Core.Found`: `Core.Less`, `Core.Equal`, `Core.Greater`. `floatIeeeCompare` is partial and returns `Core.Found` of it |
| 3 | `%` on `Float` and `Float32`, which `Divisible` requires of them | No remainder operation on floats. `a - b * floorFloat(a / b)` loses digits when the quotient is large. An exact answer needs a bit-by-bit long division loop | Add `Core.floatRemainder` (floored, like `intRemainder`) for both float types |
| 4 | `Float.parse` | A correctly rounded result needs arbitrary-precision integers for the hard inputs. The library has none, and `Core` has `floatToString` but no inverse. Up to 15 digits and a power of ten up to 22 is one exact `intToFloat` and one multiply or divide; the rest is not | Add `Core.floatParse(s)` (partial, with a specified grammar, the mirror of `floatToString`); or accept a private big-integer routine of a few hundred lines in the library |
| 5 | `Effect.map`, `flatMap`, `fromResult`, `fromOption`, `fail` and `Effect`'s instances | The runtime's `pure`, `bind`, `fail`, `mapFailure` and `loop` have no names the library's source can call. They are not in `Core`'s list and no ADR names another module | Name them, either as `Core.effectPure`, `Core.effectBind`, `Core.effectFail`, `Core.effectMapFailure`, `Core.effectLoop`, or as a second reserved module |
| 6 | `Int.addWrapping`, `subtractWrapping`, `multiplyWrapping` at 53 bits | Their meaning. `Int` has 2^54 − 1 values, which is odd, so "wrapping" is not a bit pattern. Modulo 2^54 − 1 works and is written above, but multiply then costs 53 rounds | State the modulus. If the cost matters, add `Core.intMultiplyWrapping`; the sized types can stay as source |
| 7 | Exact bodies for `filter`, `flatMap`, `toChars`, `lines`, `split`, `fromUtf8` that use `Core.listBuilder` | What `push` means in a pure language. If it changes the builder in place, `push(b, 1)` and `push(b, 2)` on one `b` break immutability, and any package may import `Core`. The sheet says `Core` has no unchecked operations | State that `push` returns a new builder and the old one may not be used again, and how that is checked; or drop the builder and rely on `Core.listBuild` plus ADR 0021's spread rewrite, which every body here does |
| 8 | Any body that slices | A position has no type name. `stringSlice` is listed as total, but its result is not stated when `from` is after `to` or when a position came from another string | Name the type (`Core.Position`) and state the rule: such a call crashes |
| 9 | `Int8.divide` to `Int64.divide`, and `/` on the signed sized types | `intDivide` is "partial on zero" only. The smallest value divided by `-1` overflows and has no stated result | State that it crashes, like `+` (ADR 0012), and that `divide` returns `None` |
| 10 | Any function that takes both a `Float` and a `Float32`, or turns a float into a sized integer | No conversion between `Float` and `Float32`, and `floatToInt` is not said to exist per integer type | Add `Core.floatToFloat32` and `Core.float32ToFloat`; state which integer types `floatToInt` targets |

Not gaps, though the brief asked:

- **A string's end and comparing positions.** `stringEnd` exists. No body needs to compare two positions; a flag or a counter carried through the walk does the job.
- **`Bytes` equality** is a loop over `bytesAt`. **`Debug` on `String`** is a walk that emits ADR 0017's escapes. **Decoding with an offset** works. **`Char.isWhitespace`** is a fixed list. **`List.sort`** needs `Ord` and nothing from `Core` beyond the list operations.
- **`Int.toFloat`** is the listed operation `intToFloat`, and `floorFloat` uses it. Nothing listed needs `sqrt` or `pi`.

`Debug` on `String`:

```text
fn debug(s) = Core.stringConcat(["\"", ...List.map(escape, String.toChars(s)), "\""])
fn escape(c) = do {
  let n = code(c)
  if (n == 10) "\\n" else if (n == 9) "\\t" else if (n == 92) "\\\\"
  else if (n == 34) "\\\"" else if (n == 36) "\\$"
  else if (n < 32 || n == 127) "\\u{${hex(n)}}"
  else Core.stringFromChars([c])
}
fn hex(n) = if (n < 16) hexDigit(n) else hex(n / 16) + hexDigit(n % 16)
fn hexDigit(d) = Core.stringFromChars([char(if (d < 10) 48 + d else 55 + d)])
```

Missing from the table, not from `Core`:

- The sized integer modules and `Float32` have no function list at all, so the bit operations have no library names.
- `Bytes` has no function that makes one from numbers or reads one byte. A program must import `Core` for `bytesFromList` and `bytesAt`, or go through `String`.
- A floor, ceiling or rounding that returns a `Float`.

## Unused

`Core` operations that no function in the table, class member or operator needs:

| Operation | Note |
|---|---|
| `and`, `or`, `xor`, `not`, `shiftLeft`, `shiftRight`, per width | Only the sized modules' own bit functions would use them, and the table has none. The 64-bit wrapping multiply above uses three |
| `listBuilder`, `push`, `finish` | Every body here is linear with `listBuild`, list patterns and the spread rewrite. Needed only if the library must not depend on that rewrite (gap 7) |
| Every `Float32` operation | The table has no `Float32` module |

Used, but derivable from another operation, so removable if the count matters:

| Operation | From |
|---|---|
| `floatIsNaN(x)` | `floatIeeeCompare(x, x)` is `Core.Missing` |
| `intAdd`, `intSubtract`, `intMultiply` | the checked form, with `Core.Missing -> crash` |
| `stringConcat` | `stringFromChars` over the scalars of each piece |
| `listBuild` | `listBuilder`, or the reverse |
| `bytesConcat`, `bytesSlice` | `bytesFromList` over `bytesAt` |

Each of these is kept for speed, which ADR 0021 gives to a target's replacement, not to the core.

## Signatures that are unclear

The ADRs do not fix these. The choice assumed above is in the second column.

| Function | Assumed | Open |
|---|---|---|
| `Int.subtractWrapping`, `divide`, `divideTruncating` and the other two-operand functions that do not commute | `f(a, b)` is `a - b`, `a / b` | Data last would make `n \|> Int.divide(2)` mean `2 / n` |
| `Int.divideTruncating`, `remainderTruncating` by zero | crash, like `/` | or `Option` |
| `Int.parse`, `Float.parse` | `Option`; a `-` and ASCII digits only, no `+`, no `_`, no spaces | the failure type; the grammar; `"NaN"`, `"Infinity"`, an exponent |
| `Float.round` | whatever `Core.floatToIntRound` does | half away from zero, half to even, or JavaScript's half up |
| `Float.compareIeee` | `Option<Ordering>`, `None` for NaN | |
| `Float.toFloat` | does not exist; only `Int.toFloat` | the sheet lists the names for `Int` and `Float` together |
| `Float.toString`, `Debug<Float>` | `Core.floatToString`'s text for both | the text for NaN, the infinities and `-0.0`; whether `Debug` prints `1.0` so a `Float` can be told from an `Int` |
| `Char.isWhitespace`, `String.trim` | Unicode `White_Space` | JavaScript's `trim` set differs: it adds U+FEFF and leaves out U+0085 |
| `Char.isDigit` | ASCII `0` to `9` | Unicode's decimal digits would need tables |
| `String.split`, `replaceAll` with `""` | one piece per scalar; `replaceAll("", t, s)` puts `t` between scalars | JavaScript also puts `t` at both ends |
| `String.fromUtf8` | `Err(InvalidUtf8(offset))`, the offset of the first byte of the invalid sequence | the failure's name; for a sequence cut short, the lead byte or the end |
| `List.sortBy` | a comparator, `a -> a -> Ordering` (ADR 0013 says "`sort` with a comparator") | or a key function, `a -> k where Ord<k>` |
| `List.rest` | `Option<List<a>>` | or `List<a>`, the same as `drop(1)` |
| `List.join` | the same as `String.join` | whether both exist |
| `List.concat`, `append`, `String.concat` | `concat` takes a list of lists; `append` takes two | JavaScript's `concat` takes two |
| `List.range` | `from` included, `to` left out | |
| `List.take`, `drop`, `slice`, `repeat`, `Bytes.slice` with a negative or too-large number | clamp; never fail | |
| `List.reduce`, `reduceRight` | `f(total, x)` and `f(x, total)`; the start value before the list | |
| `List.zip` | stops at the shorter | |
| `Effect.fromOption` | takes the failure first, like `Option.toResult` | ADR 0022 says an `Option` is never lifted |
| `Function.compose`, `pipe` | `compose(f, g)(x)` is `f(g(x))`; `pipe(x, f)` | `pipe` puts the data first, which the operator needs |
| `Tuple.*` | pairs only | |
| `Debug` on `Char`, `Bytes`, `Unit` | not written | there is no `Char` or `Bytes` literal for the text to copy |
| `Ordering` | `Less`, `Equal`, `Greater` | only `Less` appears in an ADR |
| Literals on a library's number type | the compiler, for built-ins | `Numeric` "adds integer literals" but names no member such as `fromInt` |

## Not verified

- Nothing here was compiled or run. Pynkie has no compiler. Every body is a paper argument, read by one author in one pass.
- The bodies use forms no ADR shows together: a guard on a nested pattern, a `match` on a tuple of lists, a local recursive `fn`, `_` as a pattern. If one is not legal the body changes shape, not the result.
- Four bodies were transcribed by hand into Python and run against random and boundary inputs, once, then the script was discarded: the UTF-8 decoder (strict offset and lossy text against Python's own decoder), the encoder, `addWrapping` and `multiplyWrapping` (every intermediate value in range, result right modulo 2^54 − 1), the truncating pair, and `lines`. That checks the logic, not the Pynkie.
- "Linear" claims rest on ADR 0021's two rewrites applying to these shapes. The prototype behind that ADR ran `map`, `filter` and `zip` only.
- The 64-bit wrapping multiply and the big-integer `Float.parse` are described, not written.
- Whether a function is fast enough is not judged. `multiplyWrapping`, `endsWith` and `trimEnd` are slower than a core operation would be.
