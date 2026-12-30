# Option sheet: the compiler-known core and the first standard library (issue 59)

Prepared for the maintainer to decide from. Nothing here is decided, and no option is recommended. It
answers [issue 59](https://github.com/dfadler/pynkie/issues/59), which collects items A11, A12 and A20 and
guesses G12 to G14 of the
[slice inventory](https://github.com/dfadler/pynkie/blob/prototype/slice-inventory/docs/prototypes/slice-inventory/README.md).

Sources read: ADRs 0003, 0005, 0008, 0010 and 0011 on `main` (commit `e4f7bde`); ADRs 0012 to 0016 on
their branches; the slice inventory; issues 2 (the map), 58 and 59. Two benchmarks were written and
run for this sheet (appendix), the list one on Node, Bun and Deno. No compiler exists, so nothing here was compiled from Pynkie.

**Terms.** The *core* is the set of operations and types the compiler itself provides, because they cannot
be written as Pynkie source. The *standard library* (*std* below) is Pynkie source built on the core. A
*cons list* is a linked list: each cell holds one element and the rest of the list. A *persistent vector*
is a wide tree of small arrays (32 children per node here) with a separate buffer for the last few
elements. *Crossing* means a value passing between Pynkie and JavaScript or TypeScript code.

## Fixed already

These are decided and are not reopened below.

- Std uses no capability a user package lacks, apart from a small, documented compiler-known core (ADR 0005).
- Nothing in the language or std may assume JavaScript (ADR 0005). Foreign declarations are per output target.
- Values are plain, unfrozen JavaScript values; immutability is the compiler's guarantee. Exports have
  accurate `.d.ts` types: sum types as discriminated unions, records as plain objects (ADR 0005).
- Library functions take the data last, and a pipe fills the last argument (ADR 0008). Std offers
  concrete names such as `List.map` beside the general ones (ADR 0003).
- The optional type is `Option` with cases `Some` and `None`, and those names appear in `.d.ts` (ADR 0008).
  Tuples are written `("ada", 36)` (ADR 0008).
- `Option`, `List`, `Result` and `Effect` are instances of the one sequencing type class, and `Result` is
  written value first: `instance Seq Result<_, e>` (ADR 0010).
- `String` is a sequence of Unicode scalar values with no `length` and no integer index. `"a\nb\n"` has 2
  lines and `""` has 0. `Bytes` is opaque and immutable (ADR 0012).
- The common higher-order functions are Pynkie implementations with twins, not the host's, and recursion
  depth is bounded only by memory (ADR 0013).
- The first slice writes its std in Pynkie over a small core, with full inference and type classes with
  higher-kinded types (the maintainer's decision on issue 40, as given in this session's brief).
- npm names: `@pynkie/*` for the standard library, and `pynkie run file.p.pnk` with no project "may reach
  the standard library" (ADR 0015, on its branch).

## How this sheet's decisions map to the issue

| Issue 59 asks | Decisions here |
|---|---|
| What a `List` is at run time and how it crosses to TypeScript | 1 |
| Which operations are core, and how the core is exposed | 2, 3 |
| `Unit`, `Bool`, `List`, `Option`, `Result` and tuples as types | 4, 5, 6, 7 |
| The names of the functions the first program calls, and the library around them | 8, 9, 10 |
| How file bytes that are not valid UTF-8 become a `String` | 11 |
| How std is versioned and shipped (the map: "a project can override or replace it") | 12 |

## Claims this sheet rests on

Status is **measured** (run here, this session), **fetched** (a research subagent fetched the page this
session and reported what it says; the reports were small-model extractions and I did not re-read each
page), or **memory** (nobody checked it). Numbered links are in the reference list at the end.

| Claim | Source | Status |
|---|---|---|
| `drop`, `prepend` and `head` on a cons list cost 3 to 14 ns at any size on Node, Bun and Deno; on an array `drop 2` and `prepend` copy (23 to 240 µs at 100,000 elements) | `list-bench.mjs`, appendix | measured, one machine, three runtimes (two engines) |
| On V8 (Node, Deno) `map` costs the same within noise on all three forms, about 5 to 6 ns per element. On JavaScriptCore (Bun) an array maps 5 to 8 times faster than a cons list | same | measured |
| Converting a cons list or a vector to a JavaScript array costs 1.9 to 4.1 µs per 1,000 elements across the three runtimes; an array crosses for nothing, or for 0.2 to 1.6 µs per 1,000 if copied | same | measured |
| A cons list of small integers uses 40 bytes per element on V8, an array 8, a vector 9.8 | same, `--expose-gc` | measured on Node and Deno. Bun's heap counter gave unusable figures (negative or zero), so JavaScriptCore is not measured |
| `String.lines` over a "next scalar" primitive costs about 2 times the host's `split` | `lines-bench.mjs`, appendix | measured, one input, Node only |
| Deno behaves like Node | `list-bench.mjs` | measured, with a caveat: this machine's Deno is an x86_64 build running under Rosetta translation on an Apple M3, so its absolute figures are not comparable |
| Firefox and Safari behave like Node and Bun | none | not measured; Bun shares Safari's engine, which suggests but does not show Safari's behaviour |
| Elm's `List` is a linked list of `{ $: 1, a, b }` objects, `List.length` is a fold, and Elm's `Array` is a 32-wide tree with a tail | [E1], [E2] | fetched |
| Gleam's `List` on JavaScript is a class with `Empty` and `NonEmpty { head, tail }`; its `.d.ts` types it as a branded interface with accessor functions, and `toArray` is marked deprecated there | [G1], [G2], [G3] | fetched |
| PureScript's `Array` is a JavaScript array and its arithmetic is ordinary `foreign import` | [P1], [P2] | fetched |
| Roc's `Str` and `List` are compiler-provided; its slices share storage | [R1] | fetched |
| GHC, Elm and Rust declare `Bool` or `Option` in source and also make them compiler-known | [H1], [H2], [E3], [S1] | fetched |
| Elm restricts kernel code to packages by `elm` and `elm-explorations` | [E4] | fetched |
| Rust's `fs::read_to_string` fails on invalid UTF-8; Node's `buf.toString` replaces each maximal invalid subsequence with U+FFFD; `TextDecoder` replaces by default, throws with `fatal: true` and gives no position | [S2], [N1], [W1] | fetched |
| Unicode describes replacing a maximal subpart with one U+FFFD but does not require it | [U1] | fetched |
| Elm's `Bytes.Decode.string` does not validate UTF-8 | [E5] | fetched |
| `base` is tied to one GHC; it was split from `ghc-internal` in 9.10 and is reinstallable from 9.14 | [H3] | fetched (a blog post, not GHC's manual) |
| Gleam's `gleam_stdlib` is an ordinary Hex dependency with its own version range; the prelude is in the compiler | [G4], [G5] | fetched |
| TypeScript 4.5 lets `@typescript/lib-*` packages in `node_modules` replace the bundled library files | [T1] | fetched |
| A mutable array is assignable to `readonly T[]` in TypeScript, and not the reverse | none | memory |
| OCaml has a tail-recursion-modulo-cons annotation; Clojure's vector is a 32-wide tree with a tail and an O(1) sub-vector view; relaxed radix trees give O(log n) concatenation and slicing; Koka and Roc update in place when a value is uniquely referenced | none | memory |
| Comparing JavaScript strings with `<` orders by UTF-16 code unit, which differs from scalar-value order above U+FFFF | none | memory |
| PureScript's `unit` is `undefined` at run time | none | memory |
| Rust's standard library is one version across all editions | none | memory |

## Measurements

Apple M3 Pro, three process runs per runtime, each cell a median of 7 after 5 warm-ups. Figures are
**minimum to maximum across the three runs**. The two full tables are Node 24.21.0; Bun 1.3.9 and Deno
2.9.7 follow under "Other runtimes". Elements are small integers and the mapped function is
`x + 1`. Anything near 4.5 ns is the harness's floor (one closure call), not the operation.

The three forms measured:

- **cons**: `{ head, tail }` objects ending in one shared empty value;
- **array**: a JavaScript array never mutated after it is built; `map` is a compiled loop over a
  preallocated array, not `Array.prototype.map` (ADR 0013);
- **vector**: a 32-wide tree with a tail buffer, plain (not relaxed), so `drop`, `prepend` and
  concatenation rebuild.

At 1,000 elements, in ns per whole operation:

| Operation | cons | array | vector |
|---|---|---|---|
| `head` | 4.7-4.9 | 4.8-4.9 | 6.0-6.1 |
| `drop 2` | 5.8-6.0 | 256-269 | 2,992-3,188 |
| `length` | 860-967 | 4.7-4.9 | 4.7-4.8 |
| `map` | 4,615-4,646 | 4,859-5,354 | 4,945-5,178 |
| `map`, written as build-reversed-then-reverse | 6,253-6,565 | | |
| left fold (sum) | 1,197-1,246 | 335-375 | 489-504 |
| prepend one | 5.9-6.9 | 1,016-1,122 | 4,033-5,593 |
| append one at the end | 1,693-1,746 | 1,166-1,369 | 21-22 |
| concatenate with itself | 1,678-1,818 | 822-990 | 7,079-7,498 |
| element at the middle | 551-567 | 4.7-5.0 | 6.1-6.3 |
| to a JavaScript array | 2,688-2,819 | 4.4-4.6 shared, 321-363 copied | 2,503-2,662 |
| from a JavaScript array | 1,093-1,145 | 4.4-4.7 shared, 324-362 copied | 529-565 |
| build by 1,000 appends | 917,000-1,238,000 | 420,000-524,000 | 26,000-27,000 |
| build by 1,000 prepends | 1,109-1,192 | 475,000-510,000 | not run (rebuilds each time) |

At 100,000 elements, in µs per whole operation unless marked ns:

| Operation | cons | array | vector |
|---|---|---|---|
| `head` | 4.8-5.1 ns | 4.8-5.4 ns | 7.3-7.9 ns |
| `drop 2` | 5.7-6.3 ns | 50-113 | 467-566 |
| `length` | 122-126 | 4.7-4.8 ns | 4.7-5.6 ns |
| `map` | 609-626 | 494-653 | 500-593 |
| `map`, reverse twice | 737-744 | | |
| left fold (sum) | 133-145 | 70-73 | 46-50 |
| prepend one | 5.8-6.4 ns | 220-242 | 620-650 |
| append one at the end | 235-243 | 153-177 | 54-58 ns |
| concatenate with itself | 236-241 | 126-150 | 977-1,040 |
| element at the middle | 62-63 | 4.7-4.9 ns | 7.6-8.3 ns |
| to a JavaScript array | 406-496 | 4.4 ns shared, 49-64 copied | 344-480 |
| from a JavaScript array | 169-177 | 4.4 ns shared, 53-83 copied | 54-63 |
| build by 100,000 appends | not run (quadratic) | not run (quadratic) | 2,628-2,857 |
| build by 100,000 prepends | 171-179 | not run (quadratic) | not run |

At 10 elements on Node every operation on every form costs 1 to 60 ns, except building by repeated append or
prepend (85 to 190 ns). Memory for one million small integers: cons 40.0 bytes per element, array 8.0,
vector 9.8.

### Other runtimes

The same script on Bun 1.3.9 (JavaScriptCore, arm64) and Deno 2.9.7 (V8 15.0). **Deno here is an x86_64
build running under Rosetta translation**, so compare its columns with each other, not with Node's. Other
sessions were using the machine and Bun's spread is wide (often 1.5 times, sometimes more). At 100,000
elements, in µs per whole operation unless marked ns:

| Operation | Bun cons | Bun array | Bun vector | Deno cons | Deno array | Deno vector |
|---|---|---|---|---|---|---|
| `head` | 3.0-3.3 ns | 3.1-3.3 ns | 6.3-6.7 ns | 4.8-11 ns | 4.9-16 ns | 9.5-13 ns |
| `drop 2` | 5.5-5.7 ns | 39-49 | 297-396 | 7.4-9.3 ns | 23-26 | 450-641 |
| `length` | 143-165 | 3.0-3.8 ns | 3.0-3.1 ns | 151-165 | 4.6-5.6 ns | 4.6-7.0 ns |
| `map` | 445-573 | 69-94 | 150-190 | 566-878 | 597-689 | 568-779 |
| `map`, reverse twice | 986-1,245 | | | 815-969 | | |
| left fold (sum) | 153-175 | 49-50 | 47-72 | 146-160 | 74-103 | 73-87 |
| prepend one | 5.7-6.8 ns | 72-80 | 328-647 | 8.6-13 ns | 162-192 | 430-851 |
| append one at the end | 426-721 | 556-732 | 79-92 ns | 276-355 | 116-280 | 73-111 ns |
| concatenate with itself | 449-735 | 711-1,335 | 1,210-6,237 | 277-336 | 343-520 | 993-1,667 |
| element at the middle | 72-129 | 3.2-3.8 ns | 6.2-6.4 ns | 67-87 | 4.6-6.4 ns | 12-16 ns |
| to a JavaScript array | 239-354 | 3.9-4.1 ns shared, 38-59 copied | 170-272 | 364-537 | 6.4-8.0 ns shared, 87-158 copied | 349-480 |
| from a JavaScript array | 422-733 | 3.8-4.1 ns shared, 38-42 copied | 87-106 | 224-272 | 6.3-10 ns shared, 23-142 copied | 76-107 |
| build by 100,000 appends | not run | not run | 4,065-4,251 | not run | not run | 3,548-6,552 |
| build by 100,000 prepends | 449-508 | not run | not run | 206-391 | not run | not run |

At 1,000 elements the shape is the same on both. Two figures there worth having: building by 1,000
prepends costs 3.1 to 3.5 µs on a cons list and 573 to 670 µs on an array on Bun (1.2 to 1.3 µs and 523
to 538 µs on Deno), and building by 1,000 appends costs 34 to 51 µs on a vector against 347 to 467 µs on
an array and 1.5 to 1.9 ms on a cons list on Bun. Memory on Deno matches Node exactly (40.0, 8.0 and 9.8
bytes per element); on Bun the heap counter returned negative or zero differences, so there is no figure.

What the other runtimes change:

- **The complexity picture is the same on all three.** Front operations on a cons list are a few
  nanoseconds everywhere; `length` and lookup by position are linear on a cons list everywhere; an array
  copies on every change everywhere.
- **`map` is where the engines disagree.** On V8 the three forms tie. On JavaScriptCore an array maps
  in 0.7 to 0.9 ns per element against 4.5 to 5.7 for a cons list, 5 to 8 times faster, and a vector is
  2.5 to 3.8 times faster than a cons list.
- **Allocating cons cells costs more on JavaScriptCore.** Building a cons list from an array takes 422 to
  733 µs on Bun against 169 to 177 on Node, and 100,000 prepends 449 to 508 against 171 to 179.
- **Growing an array by copy-then-push is slow on JavaScriptCore** (append one: 556 to 732 µs against
  153 to 177 on Node; concatenation 711 to 1,335 against 126 to 150). The script's `append` uses
  `slice` then `push`; a different way of writing the copy may close this gap and was not tried.
- **Deno agrees with Node in shape**, as expected of the same engine, and is 1 to 1.5 times slower on
  most rows under translation.

### What the numbers say

- **No form wins everything.** Cons is constant-time at the front and linear for `length`, the end and
  the middle. An array is constant-time for `length` and the middle and copies on every change. A vector
  is constant-time for `length`, the middle and the end, and (in this plain form) rebuilds at the front.
- **`map` and folds separate the forms by engine.** On V8 `map` is within noise on all three; on
  JavaScriptCore the array is 5 to 8 times faster. A fold is 2 to 4 times faster on the contiguous forms
  on every runtime.
- **Building is where the wrong form is quadratic.** 1,000 prepends cost 1.1 µs on a cons list and about
  0.5 ms on an array; 1,000 appends cost about 1 ms on a cons list and 26 µs on a vector.
- **Crossing is free only for an array that is shared without a copy.** On Node converting costs about
  2.7 ns per element out and 1.1 ns in for a cons list, and copying an array about 0.3 to 0.6 ns per
  element. On Bun the way in is the dear one (4.2 to 7.3 ns per element in, 2.4 to 3.5 out).
- **Writing `map` without mutation costs 20 to 40% on Node** (reverse twice against filling in the
  tail), and about 2 times on Bun.

`String.lines` on a 100,000-line text of 1.8 million code units, result as a JavaScript array, three runs:

| Implementation | µs |
|---|---|
| the host's `split` on `/\r?\n/`, then drop the last empty piece | 2,031-2,176 |
| a "find this text from here" primitive plus slicing | 1,828-1,894 |
| a "next scalar" primitive plus slicing (what a minimal core gives Pynkie source) | 4,226-4,427 |

Not measured: Firefox and Safari; Deno as a native arm64 build; memory on JavaScriptCore; `String.lines`
off Node; lists of strings or records; garbage-collection pressure over time;
a relaxed vector; an array with slice views; anything on a native target.

## Decisions

### 1. What a `List` is

The line counter touches `List` three times: the argument list arrives from JavaScript as an array,
`String.lines` returns one, and `List.drop`, `List.head` and `List.length` read them. ADR 0010 also makes
`List` an instance of the sequencing class, whose `bind` concatenates.

In every option the exported `.d.ts` type and the cost of crossing are a pair of sub-choices, shown per
option. One fact applies to all of them: ADR 0005 already checks a foreign value against its declared type
when it enters, so an incoming array is walked once whatever `List` is. Converting on the way in adds
allocation to a walk that already happens. Nothing walks a value on the way out, so converting there is a
new cost.

**1a. A persistent cons list, declared in std as an ordinary sum type.**
`type List<a> = Nil | Cons(a, List<a>)`, with `[1, 2, 3]` as its literal.

- Costs of the operations: `head` O(1); `drop k` O(k) with no allocation; `length` O(n); `map` O(n) with
  one cell per element; appending at the end O(n). Measured above.
- Optimises: std's list module is entirely Pynkie source and the core holds no list primitive at all,
  which is the strongest reading of "written in Pynkie". Matching on first-and-rest is constant-time, so
  structural recursion (the style ADR 0013 makes safe) is also efficient. Sharing is free: `drop` and
  prepend allocate nothing or one cell.
- Costs: 40 bytes per element against 8, and a pointer chase per element. `length`, the last element and
  lookup by position are linear, and the name `List.length` hides that. `map` written in Pynkie needs one
  of three things: non-tail recursion (safe under ADR 0013, at the twin's cost for long lists), building
  reversed and reversing (measured 20 to 40% slower on Node, about 2 times on Bun), or the compiler filling in the tail afterwards
  (tail recursion modulo cons; a compiler optimisation that keeps the source pure).
- Crossing, sub-choice (i): **convert to and from a JavaScript array at the boundary.** `.d.ts` shows
  `readonly A[]`. Costs 2.7 ns per element out and 1.1 ns in (measured), and it is deep: a
  `List<List<a>>` converts at both levels. A list passed out and straight back is converted twice.
- Crossing, sub-choice (ii): **expose the structure.** `.d.ts` shows the discriminated union ADR 0005
  promises for any sum type, assuming issue 58 picks a tag field:
  `type List<A> = { readonly tag: "Nil" } | { readonly tag: "Cons"; readonly head: A; readonly tail: List<A> }`.
  Crossing is free. A TypeScript caller cannot pass an array and must build cells or call a helper.
- Crossing, sub-choice (iii): **an opaque branded type plus exported helper functions** (`toArray`,
  `fromArray`, `isEmpty`, `first`, `rest`). Crossing is free and the form can change later. Every caller
  converts by hand.
- Native: a heap cell per element, as in every language with this type.
- Who chose it: Elm (`List`, converted to arrays at ports, [E1], [E6]); Gleam (crossing sub-choice (iii),
  [G1], [G2], [G3]); Haskell and OCaml; PureScript's `Data.List`, which is not its default.

**1b. A JavaScript array used immutably: `List` is a compiler-known type over the target's contiguous
array.**

- Costs of the operations: `head` O(1); `drop k` copies the remainder, O(n - k); `length` O(1); `map`
  O(n) with one allocation; appending or prepending one element copies, O(n).
- Optimises: the exported type is `readonly A[]` and a value crosses with no conversion, so the argument
  list and the result of `String.lines` are already lists. 8 bytes per element. On JavaScriptCore `map`
  is 5 to 8 times faster than on a cons list (measured on Bun); on V8 it is the same. `length` and lookup by
  position are constant-time. A native target uses a contiguous buffer, the form processors are fastest on.
- Costs: recursion on first-and-rest is quadratic, and so is building by repeated prepend or append
  (measured: about 0.5 ms for 1,000 on all three runtimes). The idiom most functional code and most coding agents reach for is
  the slow one. Ways to pay:
  - **Slice views.** `drop` returns a view (offset and length over a shared buffer) in O(1). The value
    is then no longer a plain array and must be materialised when it crosses, and a small view can keep a
    large buffer alive. Roc and Rust slices work this way.
  - **A builder in the core.** Std's loops build through a core primitive (`generate`, `unfold` or a
    builder that is frozen when done), so library functions are linear; user code written as
    first-and-rest recursion stays quadratic, and the compiler can warn where it sees the pattern.
  - **In-place update when the compiler proves a list has one owner.** Roc and Koka do this with
    reference counts at run time. JavaScript has no reference counts, so on that target it needs a static
    ownership analysis, a research-sized piece of work.
- Costs at the boundary: values are unfrozen (ADR 0005), so a JavaScript caller can mutate an array Pynkie
  still holds. This is the problem ADR 0012 records for `Bytes`, with the same three answers: copy
  (measured 0.3 to 0.6 ns per element), trust, or an immutable host array if engines ship one.
- The core must hold the array primitives (decision 2), so `List.map` is Pynkie source over them, not over
  a sum type.
- Who chose it: PureScript (`Array` is the type of a list literal and a JavaScript array, [P1]); Roc
  (`List`, [R1]); Rust (`Vec`).

**1c. A persistent vector: a 32-wide tree with a tail buffer.**

- Costs of the operations: `head` and lookup by position O(log32 n), in practice constant; `length` O(1);
  `map` O(n); appending one at the end O(1) amortised (measured 21 to 58 ns at any size). In the plain
  form measured here `drop`, prepend and concatenation rebuild, O(n). A relaxed tree makes them O(log n);
  an offset view makes `drop` O(1).
- Optimises: the one form with no quadratic way to build at the end, and none anywhere if relaxed. Near
  array density (9.8 bytes per element).
- Costs: it does not cross for free. Converting costs about the same as a cons list out and half as much
  in (measured), so the `.d.ts` choices are those of 1a. First-and-rest matching needs the view or the
  relaxed form. The nodes are arrays, so the core must hold the array primitives of 1b anyway, and the
  vector is then Pynkie source over them: the most library code of any option to write and test in the
  first slice. Paying for it: Elm's `Array` and Clojure's vector are complete references to port.
- Native: the same tree over native arrays.
- Who chose it: Elm's `Array` (Elm source over a kernel array, [E2]); Clojure's default vector and Scala's
  `Vector` (memory). None of the six surveyed languages makes it the type a list literal builds.

**1d. Two types: `List` (a cons list declared in std, as 1a) and `Array` (compiler-known and contiguous,
as 1b).**

- Optimises: each job gets the form that is fast for it, and each crossing story is simple: `Array` is
  `readonly A[]` and crosses as in 1b; `List` is Pynkie's own. With ADR 0003's type classes one `map` and
  one `fold` serve both.
- Costs: two vocabularies and a conversion wherever they meet, in user code and in every library's
  signatures. Three sub-choices decide how often they meet:
  - which one a literal `[1, 2, 3]` builds (the list in Elm, Haskell and Gleam; the array in PureScript);
  - which one `String.lines` and a platform's argument list return;
  - whether an exported function may take a `List`, and how it then crosses (the sub-choices of 1a).
- Native: both, as above.
- Who chose it: Elm (`List` and `Array`), PureScript (`Array` and `Data.List`), Haskell (lists and
  `vector`), Gleam (`List` and `gleam/javascript/array`, [G3]).

Overlap: the literal and pattern syntax for lists belongs to the syntax ticket. A fifth route, a list
literal that is polymorphic through a type class as ADR 0012 makes numeric literals, would let any
collection take a literal and would soften 1d's first sub-choice; it is noted here and not laid out.

### 2. What is in the core

"Cannot be Pynkie source" has two meanings, and the options differ in which one they use: an operation
that no Pynkie program could express (adding two machine integers), or one that could be expressed but
would be much slower than the target's own (finding a newline).

What cannot be expressed, by group:

| Group | Irreducible operations | What std can then write in Pynkie |
|---|---|---|
| `Int` and the sized integers | checked `+`, `-`, `*`; flooring division and remainder; equality and comparison; conversions between widths; shifts and bit operations on sized types (ADR 0012) | wrapping, checked and saturating versions; `min`, `max`, `abs`; `Int.toText` (by repeated division); parsing |
| `Float`, `Float32` | arithmetic; ADR 0012's total equality and ordering, and the IEEE comparison; `isNaN`; float to integer conversions | rounding helpers. `sin`, `pow` and float printing are either Pynkie source or a stated per-target exception (left open by ADR 0012) |
| `String`, `Char` | take the next scalar from a position; a slice between two positions; build a string from scalars or pieces; equality; ordering by scalar value; scalar to and from its number | `lines`, `split`, `trim`, `join`, the counts ADR 0012 names, search |
| `Bytes` | byte count; the byte at a position; slice; build | UTF-8 encoding, decoding and validation (decision 11) |
| The sequence primitive | none under 1a; under 1b, 1c and 1d: element count, element at a position, and one way to build (a generator or a builder) | every list function |
| Crashes | an explicit crash with a message; a hole (ADR 0007) | `todo`, assertions |
| Type classes | none: the deriving description of a type (ADR 0003) is a language feature, not a core function | `Eq`, `Ord`, printing |
| `Effect` | its `pure`, `bind`, stack-safe loop and failure handling | owned by ADR 0006 and ADR 0013, not by this sheet |

Two entries need care because the host's nearest operation gives a different answer. JavaScript's `<` on
strings orders by code unit, not by scalar value (memory), so `String` ordering cannot be the host's
operator. Printing a float must give the same text on every target, so it is specified, not delegated.

**2a. Minimal: the core holds only the irreducible rows above.**
Optimises: the smallest surface to specify, document and reimplement per target; a native target ports
tens of operations, and everything else is tested once because it is the same Pynkie source everywhere.
The largest share of std is readable Pynkie. Costs: speed where the host has a tuned primitive. Measured:
`String.lines` over "next scalar" is about 2 times the host's `split` on Node. Who chose it: nobody
surveyed states it as a rule; Roc and GHC come closest in spirit.

**2b. Minimal meaning, replaceable speed: every std function has a Pynkie definition, and a target may
substitute a faster implementation that is checked against it.**
The Pynkie definition is the specification. A target's replacement is a foreign implementation that the
test suite runs against the Pynkie one on generated inputs, so a difference is a detected defect.
Optimises: 2a's portability and single meaning with the host's speed where it matters; a new target
starts correct and gets faster over time. Costs: a differential test harness, and two implementations of
each accelerated function per target. The set of accelerated functions is a per-target detail and never
appears in the language. Who chose it: GHC's rewrite rules and Rust's intrinsics with fallback bodies
are the nearest relatives (memory); no surveyed language has the checked form.

**2c. Generous: the core also holds what the host does much faster.**
`split`, search, `trim`, case mapping, `join`, array `map`, sorting. Optimises: speed on JavaScript from
day one, and less Pynkie to write for the first slice. Costs: each core operation must be specified
exactly and reimplemented on every target, and the host's version is the specification only by accident
(JavaScript's `split` and `trim` have their own definitions of a separator and of whitespace). ADR 0013
already rules this out for the higher-order functions. Who chose it: Elm (`String.lines` is a regular
expression `split` in kernel JavaScript, [E7]; how much else of `String` is kernel code is memory) and
Gleam (`gleam_stdlib.mjs`, [G6]).

### 3. How the core is exposed

**3a. Ordinary foreign declarations carrying the trust marker. No privileged mechanism.**
`Int.add` is a foreign declaration like any other, marked pure (ADR 0005), and the compiler recognises
and inlines the ones it knows. Optimises: the strongest form of "no capability a user package lacks";
the core is a list of declarations anyone can read. Costs: foreign declarations are per output target
(ADR 0005), so std would contain a JavaScript part and later a native part, which sits badly with
"nothing in the standard library may assume JavaScript". Arithmetic depends on the compiler recognising
particular declarations, which is an intrinsic by another name. Who chose it: PureScript
(`foreign import intAdd`, [P2]); any package may do the same, [P3].

**3b. A reserved module the compiler provides, with no source.**
Std's `Int.add` is an ordinary Pynkie function whose body calls `Core.Int.add`. Optimises: one named,
documented surface, which is exactly ADR 0005's "small, documented compiler-known core"; std has no
per-target part; each target implements the module once. Costs: a module that documentation and "go to
definition" cannot open, and one more name for users to learn exists. Sub-choice: **who may import it.**
Any package (GHC: `GHC.Exts` is importable by anyone, [H4]) keeps the rule that std has no private
capability; only std (Elm's kernel code, [E4]; Rust's intrinsics are nightly-only, [S3]) keeps the surface
free to change. Who chose it: PureScript's `Prim` (types only, [P4]), Gleam's prelude ([G5]), Roc's
`Builtin` ([R1]), GHC.

**3c. Marked declarations in ordinary modules (intrinsics).**
Std writes `Int.add` with a signature and a marker and no body; the compiler supplies the body. The same
marker can sit on a declaration that has a body, to say "the compiler knows this one" (decision 6).
Optimises: users see one module per type with nothing behind it, and documentation shows every function
where it lives. Costs: the compiler and std are coupled through a list of marker names that no interface
states, so a replaced std (decision 12) must carry every marker the compiler expects. Who chose it: Rust
(`#[lang]` items and intrinsics, [S3], [S4]); OCaml (`external ( + ) : int -> int -> int = "%addint"`,
[O1]); Elm's `Basics` placeholders ([E3]).

The three combine: 3b for operations and 3c for types is what Rust and GHC do in effect.

### 4. `Unit`

`Effect<Unit>` appears three times in the line counter, each time on a foreign function that returns
JavaScript's `undefined`.

**4a. A compiler-known type with one value, whose runtime form is the target's "nothing"** (`undefined` on
JavaScript; `.d.ts` shows `void`, and an exported `Effect<Unit>` is a `Promise<void>`). Optimises: foreign
functions that return nothing pass the boundary check as they are. Costs: one more built-in type; a
`List<Unit>` crossing to TypeScript is an array of `undefined`. Who chose it: PureScript declares `Unit`
as a foreign type with a foreign value in its prelude ([P5]; the value being `undefined` is memory).

**4b. The empty tuple.** If tuples are a structural family (7a), zero elements is the unit type and needs
nothing new. Costs: its natural runtime form is an empty array, so either foreign functions returning
`undefined` need a rule that discards the result, or the empty tuple's form is special-cased to
`undefined` and 4b becomes 4a with different spelling. Who chose it: Haskell, Rust and Elm (`()`).

**4c. The empty record.** Records are structural (ADR 0003), so `{}` already exists as a type. Costs: the
same runtime-form question as 4b; and under row inference "any record with these fields" a function
taking `{}` may accept every record, which is not what `Unit` means (unverified: depends on how closed
record types are written). Who chose it: Roc.

**4d. An ordinary sum type declared in std, `type Unit = Unit`.** Optimises: nothing in the compiler.
Costs: its runtime form is the general one for a sum type, so `.d.ts` shows an object and every foreign
function returning nothing needs a wrapper. Who chose it: Gleam's `Nil` is the nearest, but it lives in
the compiler's prelude ([G5]).

### 5. `Bool`

`if`, `&&`, `||` and every comparison in the core need the compiler to know which type is the boolean, and
ADR 0005's plain values point to `boolean` in `.d.ts`. So the choice is about where the declaration
lives and how the cases are spelt.

**5a. A primitive type with literals `true` and `false`.** Optimises: no special case in the rules for
sum types. Costs: `Bool` is the one two-case type that is not a sum type, with its own literal syntax.
Who chose it: Rust; PureScript (`Boolean` is in `Prim`, [P4]).

**5b. An ordinary declaration in std, `type Bool = False | True`, marked so the compiler knows it and
gives it the target's boolean as its runtime form.** Optimises: `Bool` reads, matches and derives like any
sum type, and its source is in std. Costs: one type whose runtime form departs from the general rule,
which issue 58 must then state as an exception. Who chose it: Elm ([E3]), GHC (declared in `GHC.Types`
and also wired in, [H1], [H2]), Roc (`Bool := [False, True]`, [R2]).

**5c. An ordinary declaration with the general runtime form.** Optimises: no exception anywhere. Costs:
`.d.ts` shows an object where TypeScript callers expect `boolean`, and every comparison allocates or
shares a tagged object. Who chose it: none of the surveyed languages on JavaScript.

### 6. `Option`, `Result` and `List` as declarations

ADR 0008 fixes `Option`, `Some` and `None`. ADR 0010 fixes `Result`'s parameter order, value first. Not
fixed: whether these are plain std source, and the names of `Result`'s cases.

Places where something other than std source mentions these types today:

- ADR 0012's core operations return `Option` (checked arithmetic, float to integer conversion, lookup by
  number in a `String`).
- ADR 0006's "a pure step that can fail sequences straight into an effect block" needs a rule connecting
  `Result` to `Effect` (the inventory's gap C2).
- A list literal and a list pattern name `List`.

**6a. Ordinary declarations in std and nothing else.** `type Option<a> = None | Some(a)`,
`type Result<a, e> = Ok(a) | Err(e)`, and `List` if decision 1 chose 1a. The three places above are
then expressed without the compiler naming the types: core operations return a core-level form that std
wraps in one line of Pynkie; the `Result` step in an effect block is an instance or a conversion written
in std; the list literal resolves through a class or a fixed module path. Optimises: the map's test,
"wherever the compiler or standard library does something for the user, the user can do the same". A
user's own optional-like type is exactly as capable. Costs: each of the three needs its own mechanism,
and the wrapper around every `Option`-returning core operation is a call the optimiser must remove. Who
chose it: PureScript (`Maybe`, `Either` and `List` are library types, [P4]); Elm's `Maybe` ([E8]).

**6b. Ordinary declarations in std that carry a marker telling the compiler which type is which.**
Optimises: the source is readable Pynkie and the compiler may still use the types directly, so core
operations return `Option` with no wrapper. Costs: the coupling of 3c. Who chose it: Rust (`Option` is an
`enum` with `#[lang]` attributes; for `Result` it is the cases that carry them, [S1], [S5]); GHC.

**6c. Types the compiler provides, with no source.** Optimises: the compiler is free in how it
represents them (for example `Option` without a wrapper object where that is sound). Costs: they are not
examples a user can read or copy, their instances have no obvious home under ADR 0011's rule on instance
location, and they fail the map's test. Who chose it: Gleam (`List` and `Result` are in the prelude while
`Option` is library source, [G5], [G7]); Roc (`Str` and `List`, [R1]).

Sub-choice, the cases of `Result`: `Ok` and `Err` (Elm, Rust, Roc's `Try`), `Ok` and `Error` (Gleam),
`Left` and `Right` (Haskell, PureScript). The names appear in `.d.ts` as `Option`'s do.

Runtime forms, assumed and owned by issue 58: the general form of a sum type, an object with a tag,
for all three. Two departures another sheet may want to weigh: `Option` as `T | undefined` reads better
in TypeScript but cannot tell `Some(None)` from `None` without an extra wrapper at nested uses, and ADR
0008 already says the names `Some` and `None` appear in `.d.ts`.

### 7. Tuples

ADR 0008 fixes the syntax. Not fixed: what a tuple is.

**7a. A compiler-known structural family of every length.** Runtime form a JavaScript array, `.d.ts`
shows `readonly [string, number]`, TypeScript's own tuple. Optimises: the most natural crossing of any
type here. Costs: type-class instances are needed at every length, which the deriving mechanism of ADR
0003 can generate where a fixed list cannot. A tuple is then an array a JavaScript caller can mutate: the
boundary question of 1b again, at small size. Who chose it: Haskell (wired-in families, [H2]), Rust.

**7b. The same, with a small maximum length**, and records past it. Optimises: pushes wide positional
data towards named fields. Costs: a limit users meet in generated or generic code. Who chose it: Elm
(pairs and triples only, [E9]).

**7c. Library types `Tuple2<a, b>`, `Tuple3<a, b, c>`, with the parenthesis syntax as sugar.** Optimises:
tuples are ordinary records or sum types with ordinary instances, and nothing new in the compiler but
the sugar. Costs: the general runtime form (an object), so `.d.ts` is not a TypeScript tuple; a fixed
list of lengths. Who chose it: PureScript (`Data.Tuple`, without the sugar).

Overlap: the zero-length tuple is decision 4b.

### 8. What is in scope with no import

The hand-written line counter calls `String.lines`, `List.length`, `Result.fromOption` and `Int.toText`
and imports only `Text.Lines`. That is a guess the inventory did not number. ADR 0011 makes imports
qualified and allows importing everything unqualified "only from a module of the same package".

**8a. Nothing.** Every std module is imported by name: `import List`. Only the built-in type names are in
scope. Optimises: every name in a file can be traced to an import line, with no exception to ADR 0011.
Costs: four or five import lines at the top of nearly every file. Who chose it: Gleam for its stdlib
(prelude types only, [G5]).

**8b. A fixed list of std modules is imported qualified by default, and the common types and cases are
unqualified** (`List`, `Option`, `Some`, `None`, `Result`, `Ok`, `Err`, `Bool`, `Unit`). Optimises: the
program as the inventory wrote it; qualified names still say where a function comes from. Costs: an
exception to ADR 0011's rule for a named list of cases, and the list is part of the language, so a
replaced std (decision 12) must provide those modules. Who chose it: Elm (`Basics`, `List`, `Maybe`,
`Result`, `String`, `Char`, `Tuple`, `Debug` and three more, [E10]).

**8c. One prelude module whose exports are in scope unqualified, written as ordinary source, which a
project may replace.** Optimises: the default vocabulary is a file a team can read and swap, in line with
the map's override rule. Costs: unqualified library functions (`map`, `length`) with no visible origin,
which ADR 0011 refused for dependencies because "a dependency that adds a name can break or silently
change an importer". Who chose it: Haskell (`Prelude`); Rust (a prelude of types and traits, [S6]).

### 9. The names of the functions the first program calls

Data-last order is fixed, so the Elm, Haskell and PureScript names transfer directly and the data-first
names of Gleam, Roc and Rust transfer only as words. Names as each language's source or documentation
shows them (fetched; sources [E1], [E7], [E8], [G6] to [G9], [P6], [H5], [R1], [S7]):

| Function | Guess | Elm | Gleam | PureScript | Haskell | Roc | Rust |
|---|---|---|---|---|---|---|---|
| split into lines | `String.lines` | `String.lines` | none (`string.split`) | none (`split`) | `lines` | none (`Str.split_on`) | `str::lines` |
| count elements | `List.length` | `List.length` | `list.length` | `length` | `length` | `List.len` | `len` |
| drop the first n | `List.drop` | `List.drop` | `list.drop` | `drop` | `drop` | `List.drop_first` | `skip`, `&v[n..]` |
| first element | `List.head` | `List.head` (`Maybe`) | `list.first` (`Result(a, Nil)`) | `head` (`Maybe`) | `listToMaybe`; `head` is partial | `List.first` (`Try` with `ListWasEmpty`) | `first` (`Option`) |
| optional to result | `Result.fromOption` | `Result.fromMaybe` | `option.to_result` | `note` | none in `base` | no optional type | `Option::ok_or` |
| integer to text | `Int.toText` | `String.fromInt` | `int.to_string` | `show` | `show` | `I64.to_str` | `to_string` |

Four of the six guesses have a real choice.

- **Lines.** `lines` everywhere it exists. ADR 0012's definition is Rust's (`\n` and `\r\n`, no final
  empty line, a lone `\r` does not split). Elm's differs: it also splits on a lone `\r` and returns a
  final empty string ([E7]). Haskell splits on `\n` only.
- **Count.** `List.length` (Elm, Gleam, PureScript, Haskell) or `List.len` (Roc, Rust). ADR 0012 removed
  `length` from `String` because it was ambiguous; on a list it is not ambiguous, but under 1a it is
  linear. `List.count` and `List.size` are the other candidates, used by none of the six for this.
- **First element.** `List.head` (Elm, PureScript; in Haskell the same name is the partial function) or
  `List.first` (Gleam, Roc, Rust). Separately, what it returns:
  - `Option<a>` (Elm, PureScript, Rust), which the caller turns into a failure with a second function,
    as the line counter does;
  - a `Result` whose failure is a declared case such as `EmptyList` (Roc). With ADR 0006's open failure
    cases this sequences straight into an effect block, and the line counter would handle `EmptyList`
    where it now names `NoPath`. Costs: a failure case for every such library function.
- **Optional to result.** `Result.fromOption(failure, option)` (Elm's shape) or `Option.toResult` (Gleam's)
  or both. The pipe fills the last argument either way. Offering both costs two names for one function.
- **Integer to text.** Four spellings: `Int.toText` (the guess), `Int.toString` (Gleam, Rust),
  `String.fromInt` (Elm), or the printing class's function (Haskell and PureScript's `show`), which ADR
  0003 says exists and is derivable. Two things bear on it. The text type is named `String` (ADR 0012), so
  `toText` names a type that does not exist; ADR 0010's example `Seq m<_, Text>` uses the same older
  word. And a printing class has to say whether it prints for people or for debugging (a debug print of a
  string shows its quotes); Rust separates the two as `Display` and `Debug`.

Related names already settled by ADRs and worth keeping in line: ADR 0010 calls the two-position class
`MapFailure` with `mapFailure`, so the concrete name is `Result.mapFailure` where Elm says `mapError`.

### 10. The modules and functions of the first library

Three sizes. Each larger one contains the smaller. Every function in any of them is written once in
Pynkie, tested on each target in both build modes (ADR 0005) and documented, so the cost of a size is
roughly its function count.

**10a. What the program calls and what those need.** About 25 functions.

| Module | Called by the program | Needed to write those in Pynkie |
|---|---|---|
| `String` | `lines`; interpolation | append, `isEmpty`, the scalar and slice primitives' wrappers |
| `List` | `length`, `drop`, `head` | `foldl`, `reverse`, `isEmpty`, prepend |
| `Option` | the type | |
| `Result` | `fromOption` | |
| `Int` | `toText` | the operators, comparison, `remainder`, `divide` |
| `Char` | | to and from a scalar's number |
| classes | the sequencing class (`<-`) | the numeric literal class (ADR 0012), equality, ordering |

Optimises: the first slice ships with the least library. Costs: the library is shaped by one program;
the first person to write a second program meets missing functions at once, and names chosen in isolation
may not fit the set they later join. Paying for it: decide 10b's names now and implement 10a's subset.

**10b. The smallest coherent set: every module complete enough that a function's obvious neighbours
exist.** About 120 functions.

| Module | Functions |
|---|---|
| `List` | `map`, `filter`, `foldl`, `foldr`, `reverse`, `append`, `concat`, `flatMap`, `take`, `drop`, `head`, `tail`, `last`, `get`, `isEmpty`, `length`, `range`, `repeat`, `singleton`, `sum`, `any`, `all`, `find`, `contains`, `sort`, `sortBy`, `zip`, `indexedMap` |
| `String` | `lines`, `split`, `join`, `append`, `concat`, `trim`, `trimStart`, `trimEnd`, `isEmpty`, `contains`, `startsWith`, `endsWith`, `replace`, `toChars`, `fromChars`, `countScalars`, `countUtf8Bytes`, `toUtf8`, `fromUtf8` |
| `Int`, `Float` | `toText`, `parse`, `min`, `max`, `abs`, `negate`, `clamp`, `compare`, `toFloat`; the named versions ADR 0012 lists (wrapping, checked, saturating, truncating division, `divide`); `Float.isNaN` and the rounding conversions returning `Option` |
| `Bool` | `not`, and the operators |
| `Char` | `toCode`, `fromCode`, `isDigit`, `isWhitespace` |
| `Option` | `map`, `andThen`, `withDefault`, `toResult`, `isSome`, `isNone` |
| `Result` | `map`, `mapFailure`, `andThen`, `withDefault`, `fromOption`, `toOption` |
| `Tuple` | `first`, `second`, `mapFirst`, `mapSecond` |
| `Bytes` | `countBytes`, `slice`, `concat` |
| `Function` | `identity`, `compose`, `always`, `flip` |
| classes | equality, ordering, printing, mapping, sequencing, appending, the numeric ladder |

Optimises: the names are designed as a set, and a coding agent (ADR 0007) can guess a function exists
from its neighbours. Costs: about five times the functions of 10a to write and test before the slice is
done, and the class hierarchy (which ADR 0003 expects to change through editions) is drawn before much
code uses it. Left out on purpose and listed so the omission is a choice: anything needing Unicode data
tables (grapheme counting, case mapping, `words`); maps and sets; JSON.

**10c. The surface of an existing library, ported.** Elm's `elm/core` (`List`, `String`, `Maybe`,
`Result`, `Basics`, `Char`, `Tuple`, about 200 functions) is the closest fit to data-last order.
Optimises: a set already proved coherent by years of use, with names many users and models know.
Costs: the largest count; Elm has no type classes, so the general half of the vocabulary still has to be
designed; and Elm's semantics differ in places ADR 0012 has decided (`String.length`, `String.lines`,
division by zero).

The Unicode-dependent functions cost a data table that must be identical on every target. It can be
paid for by generating the tables from the Unicode Character Database at build time and keeping them in
their own module, so a program that never calls them never carries them.

### 11. File bytes that are not valid UTF-8

ADR 0012 makes a `String` always well formed, so some rule must apply. ADR 0014 (on its branch) puts
file reading in a platform package, not in std, so what std owns is the decoding function and the
convention platforms follow. As the inventory wrote the program, `readFile(path, "utf8")` asks Node to
decode, and Node replaces invalid bytes with U+FFFD ([N1]); the program gets 11b today without anyone
choosing it.

**11a. A typed failure, and no other way.** `String.fromUtf8 : Bytes -> Result<String, InvalidUtf8>`,
where the failure carries the byte offset. A platform's text read fails the same way. Optimises: no data
is changed silently; a file read and written back is the same file or an error. Costs: every program
that reads text handles one more failure case (the line counter gains a third arm), and a tool that only
counts or searches refuses files it could have processed. The offset is not available from the host:
`TextDecoder` with `fatal: true` throws with no position ([W1]). Paying for it: the validator is Pynkie
source over `Bytes`, the same on every target, and under 2b the host's decoder runs first and the Pynkie
one runs only to locate a failure. Who chose it: Rust's `fs::read_to_string` ([S2]) and `String::from_utf8`
with `valid_up_to` ([S8], [S9]); Gleam's `bit_array.to_string` and `simplifile.read` ([G10], [G11]);
Haskell's `decodeUtf8'` ([H6]).

**11b. Replacement characters.** Each maximal invalid subsequence becomes one U+FFFD, the practice
Unicode describes and the WHATWG decoder follows ([U1], [W1]). Optimises: reading text never fails for
this reason, and the line count of a damaged file is still right, because a newline byte is never part
of an invalid sequence. Matches what Node, browsers and Go's `range` do. Costs: the `String` is not the
file; writing it back destroys the original bytes, and nothing tells the program it happened. Who chose
it: Node's `buf.toString` and `fs.readFile` with an encoding ([N1]); `TextDecoder` by default ([W1]);
Swift's `String(decoding:as:)` ([Sw1]).

**11c. The caller's choice: both functions exist.** `String.fromUtf8` returns the typed failure and
`String.fromUtf8Lossy` replaces. Optimises: each program states which it wants. Costs: the question
moves to which one a platform's text read uses, with three answers:

- the read returns `Bytes` only and the caller decodes (most explicit; the line counter gains a step);
- the text read is strict and a second, lossy read is named as such (Rust's shape);
- the text read is lossy and the strict path goes through `Bytes` (Node's shape).

Who chose it: Rust (`from_utf8`, `from_utf8_lossy`, [S8]); Roc (`from_utf8`, `from_utf8_lossy`, [R1]);
Haskell (`decodeUtf8'`, `decodeUtf8Lenient`, `decodeUtf8With`, [H6]).

Not available: keeping the bad bytes inside the string (Python's `surrogateescape`, [Py1]) or strings as
unchecked byte sequences (Go), because ADR 0012 makes `String` well formed. A caveat from the survey:
Elm's decoder returns `Maybe` but does not validate, so it is not an example of 11a ([E5]).

Sub-choice, the byte order mark: `TextDecoder` strips a leading U+FEFF by default ([W1]); Node's file
reads keep it (reported from Node issues, not its manual); Unicode does not recommend one in UTF-8
([U1]). Either the decoder is faithful and a named function strips it, or the decoder strips it. The
line count is the same either way.

Overlap: whether a failed boundary check is a crash or a typed failure (inventory A19) is the same
question for strings that arrive from JavaScript instead of from bytes.

### 12. How std is versioned and shipped

Constraints already recorded: the map wants std to be "an ordinary package: a project can override or
replace it, so a fix to it never waits on one maintainer"; ADR 0015 lets a single file with no project
reach std; ADR 0005 has editions per package, a new compiler compiling every older edition, and libraries
publishing Pynkie source beside compiled JavaScript; ADR 0003 expects std's class hierarchy to change
through editions; ADR 0003 allows one instance per type class in a whole program.

**12a. Bundled: std's source is inside the compiler and has the compiler's version.**
Optimises: nothing to install, nothing to resolve, and std can never be the wrong version for the core it
sits on. A file with no project works at once. Costs: a fix to std ships only with a compiler release,
which is the wait the map wants to remove. Paying for it: an override setting that points the compiler
at another copy (Zig's `--zig-lib-dir`, [Z1]; TypeScript since 4.5 looks for a replacement package in
`node_modules`, [T1]). Because a new compiler brings a new std to every dependency, std can break nothing
within an edition, and the compiler carries one std per edition it supports. Who chose it: Rust, Go, Zig
(memory, apart from [Z1]); Roc's builtins ([R1]); TypeScript's `lib.*.d.ts` ([T1]).

**12b. An ordinary npm package, `@pynkie/std`, with its own version, declared as a dependency.**
Optimises: the map's sentence as written. A fix is a patch release; a fork is a dependency override; the
publish-time check of ADR 0005 applies to std like any package. Costs:

- std and the compiler must agree on the core, so the core becomes a versioned interface and std states
  which versions it needs;
- two dependencies may ask for different major versions of std. npm will install both, and then there
  are two `Option` types and, against ADR 0003, two instances of one class for what users think is one
  type. The compiler must refuse it, or std's major version must be tied to the edition;
- upper bounds on std are the pain Haskell documents for `base` ([H3]);
- a file with no project needs std from somewhere, so some default copy is still found or fetched.

Who chose it: Gleam (`gleam_stdlib`, [G4]); PureScript (`prelude`, pinned through package sets, [P7]);
Elm (`elm/core` is a listed dependency the compiler insists on, [E11]); Deno (`@std/*`, each versioned on
its own, [D1]); Kotlin (an artifact the build plugin adds at the matching version, [K1]).

**12c. Two layers: a small base that has the compiler's version, and `@pynkie/std` above it with its own.**
The base holds the core and the types that appear in everyone's signatures (`Option`, `Result`, `List`,
`Bool`, `Unit`, the central classes); everything else is 12b. Optimises: the types that would cause the
two-versions problem are exactly the ones that cannot have two versions, and the bulk of std still moves
freely. Costs: a line to draw and defend between the layers, and a function that turns out to be in the
wrong one moves only with a compiler release. Who chose it: Gleam (prelude in the compiler, stdlib on
Hex, [G4], [G5]); Rust's `core`, `alloc` and `std` layering ([S6]); Haskell's `ghc-internal` and `base`
since 9.10 ([H3], [H7]).

**12d. Both: the compiler embeds one pinned release of `@pynkie/std`, and a project that declares the
package gets the declared one.** Optimises: 12a's first run with nothing installed and 12b's override, with
one source tree. Costs: two ways std can arrive, so a program can behave differently with and without a
manifest unless the embedded copy is recorded in the lock file on first build; the two-versions problem
of 12b remains for declared versions. Who chose it: TypeScript's library replacement ([T1]) and Kotlin's
default-with-opt-out ([K1]) are this shape.

In every option std is compiled from source in a whole-program release build (ADR 0005), so "shipped"
means where the source comes from, not a prebuilt artifact.

## Summary

| # | Decision | Options | What the measurements or survey add |
|---|---|---|---|
| 1 | What a `List` is | 1a cons list in std; 1b immutable array; 1c persistent vector; 1d `List` and `Array` | Node: front operations 5-7 ns on cons against 50-240 µs copying 100,000 on an array; `length` 122-126 µs against 5 ns; crossing 2.7 ns per element converted, free shared, 0.3-0.6 ns copied; 40, 8 and 9.8 bytes per element. Same shape on Bun and Deno, except `map`: equal on V8, array 5-8 times faster than cons on Bun |
| 2 | What is in the core | 2a irreducible only; 2b irreducible, with checked faster replacements per target; 2c also what the host does faster | `lines` over a minimal core is about 2 times the host's `split` |
| 3 | How the core is exposed | 3a ordinary foreign declarations; 3b a reserved module (importable by all, or by std only); 3c marked declarations | PureScript 3a; GHC, Gleam and Roc 3b; Rust, OCaml and Elm 3c |
| 4 | `Unit` | 4a compiler-known, `undefined` at run time; 4b empty tuple; 4c empty record; 4d ordinary sum type | Every `Effect<Unit>` in the program is a foreign function returning `undefined` |
| 5 | `Bool` | 5a primitive; 5b declared in std and marked; 5c ordinary throughout | Elm, GHC and Roc declare it in source; Rust and PureScript do not |
| 6 | `Option`, `Result`, `List` | 6a plain std source; 6b std source with markers; 6c provided by the compiler. Sub-choice: `Ok`/`Err` or `Ok`/`Error` | Three places mention these types outside std today (core results, the `Result` step, list literals) |
| 7 | Tuples | 7a structural family of any length; 7b with a small maximum; 7c library types with sugar | 7a gives TypeScript's own tuple type in `.d.ts` |
| 8 | In scope with no import | 8a nothing; 8b a fixed list of qualified modules and unqualified types; 8c a replaceable prelude | The hand-written program assumes 8b or 8c |
| 9 | Names of the six functions | per function, in the table | Four of six have a real alternative; ADR 0012's line is Rust's `lines`, not Elm's |
| 10 | Size of the first library | 10a about 25 functions; 10b about 120; 10c an existing surface, about 200 | Cost is roughly the function count, times targets and build modes |
| 11 | Invalid UTF-8 | 11a typed failure only; 11b replacement; 11c both, with three answers for the platform's read | The program as written gets 11b from Node; no host decoder reports a position |
| 12 | Shipping std | 12a bundled; 12b npm package; 12c two layers; 12d embedded copy plus declared override | Two major versions of std in one program would break ADR 0003's one-instance rule |

Decision 1 gates 2 (whether the core holds a sequence primitive), 6 (whether `List` can be std source)
and part of 10. Decision 3 and decision 6 share a mechanism if 3c and 6b are both chosen. Decision 12
depends on 3 and 6: whatever the compiler expects of std is what a replaced std must provide.

## Overlaps with other tickets

- **Issue 58 (runtime forms):** the form of a sum type is assumed to be an object with a tag. Decisions
  4, 5 and 7 each propose a form that departs from it (`undefined`, the host's boolean, an array), and
  1b and 1d make `List` or `Array` a host array. Issue 58 would need to list those as stated exceptions.
- **Syntax ticket:** list literals and patterns (1), boolean literals (5), the pipe and interpolation.
- **ADR 0014 and issue 38:** where the argument list and the file read come from (1, 11).
- **Inventory A19:** a failed boundary check, crash or typed failure (11).
- **The algebraic ladder of ADR 0012:** its names and levels are part of 10b's classes and are not laid
  out here.

## References

Fetched this session by a research subagent unless marked.

- [E1] <https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/List.js> and `src/List.elm`
- [E2] <https://raw.githubusercontent.com/elm/core/master/src/Array.elm>
- [E3] <https://raw.githubusercontent.com/elm/core/master/src/Basics.elm>
- [E4] <https://raw.githubusercontent.com/elm/compiler/master/compiler/src/Elm/Package.hs>
- [E5] <https://raw.githubusercontent.com/elm/bytes/master/src/Elm/Kernel/Bytes.js>
- [E6] <https://raw.githubusercontent.com/elm/compiler/master/compiler/src/Optimize/Port.hs>
- [E7] <https://raw.githubusercontent.com/elm/core/master/src/Elm/Kernel/String.js> and `src/String.elm`
- [E8] <https://raw.githubusercontent.com/elm/core/master/src/Maybe.elm> and `src/Result.elm`
- [E9] <https://raw.githubusercontent.com/elm/compiler/master/compiler/src/Type/Type.hs>
- [E10] <https://raw.githubusercontent.com/elm/compiler/master/compiler/src/Elm/Compiler/Imports.hs>
- [E11] <https://raw.githubusercontent.com/elm/compiler/master/builder/src/Elm/Outline.hs>
- [G1] <https://raw.githubusercontent.com/gleam-lang/gleam/main/compiler-core/templates/prelude.mjs>
- [G2] <https://raw.githubusercontent.com/gleam-lang/gleam/main/compiler-core/templates/prelude.d.mts>
- [G3] <https://gleam.run/documentation/externals/>
- [G4] <https://gleam.run/documentation/gleam-toml-reference>
- [G5] <https://raw.githubusercontent.com/gleam-lang/gleam/main/compiler-core/src/type_/prelude.rs>
- [G6] <https://raw.githubusercontent.com/gleam-lang/stdlib/main/src/gleam/string.gleam> and `src/gleam_stdlib.mjs`
- [G7] <https://raw.githubusercontent.com/gleam-lang/stdlib/main/src/gleam/option.gleam>
- [G8] <https://raw.githubusercontent.com/gleam-lang/stdlib/main/src/gleam/list.gleam>
- [G9] <https://raw.githubusercontent.com/gleam-lang/stdlib/main/src/gleam/int.gleam>
- [G10] <https://raw.githubusercontent.com/gleam-lang/stdlib/main/src/gleam/bit_array.gleam>
- [G11] <https://raw.githubusercontent.com/lpil/simplifile/main/src/simplifile.gleam>
- [P1] <https://raw.githubusercontent.com/purescript/documentation/master/language/Types.md>
- [P2] <https://raw.githubusercontent.com/purescript/purescript-prelude/master/src/Data/Semiring.purs>
- [P3] <https://raw.githubusercontent.com/purescript/documentation/master/language/FFI.md>
- [P4] <https://pursuit.purescript.org/builtins/docs/Prim>
- [P5] <https://raw.githubusercontent.com/purescript/purescript-prelude/master/src/Data/Unit.purs>
- [P6] the `purescript-arrays`, `-lists`, `-strings`, `-maybe`, `-either` and `-integers` sources under <https://github.com/purescript>
- [P7] <https://raw.githubusercontent.com/purescript/package-sets/master/README.md>
- [H1] <https://raw.githubusercontent.com/ghc/ghc/ghc-9.10/libraries/ghc-prim/GHC/Types.hs>
- [H2] <https://raw.githubusercontent.com/ghc/ghc/ghc-9.10/compiler/GHC/Builtin/Types.hs>
- [H3] <https://blog.haskell.org/making-ghc-upgrades-easy/>
- [H4] <https://ghc.gitlab.haskell.org/ghc/doc/users_guide/exts/primitives.html>
- [H5] <https://hackage.haskell.org/package/base/docs/Prelude.html> and `Data-List`, `Data-Maybe`, `Data-Either`
- [H6] <https://hackage-content.haskell.org/package/text-2.1.5/docs/Data-Text-Encoding.html>
- [H7] <https://raw.githubusercontent.com/haskellfoundation/tech-proposals/main/proposals/accepted/051-ghc-base-libraries.rst>
- [R1] <https://raw.githubusercontent.com/roc-lang/roc/main/src/build/roc/Builtin.roc>
- [R2] <https://roc-lang.org/docs/main/Bool/> (read as a search summary, not fetched)
- [S1] <https://raw.githubusercontent.com/rust-lang/rust/master/library/core/src/option.rs>
- [S2] <https://doc.rust-lang.org/std/fs/fn.read_to_string.html>
- [S3] <https://doc.rust-lang.org/core/intrinsics/index.html>
- [S4] <https://doc.rust-lang.org/unstable-book/language-features/lang-items.html>
- [S5] <https://raw.githubusercontent.com/rust-lang/rust/master/library/core/src/result.rs>
- [S6] <https://doc.rust-lang.org/reference/names/preludes.html>
- [S7] <https://doc.rust-lang.org/std/primitive.str.html>, `primitive.slice.html`, `option/enum.Option.html`
- [S8] <https://doc.rust-lang.org/std/string/struct.String.html>
- [S9] <https://doc.rust-lang.org/std/str/struct.Utf8Error.html>
- [O1] <https://raw.githubusercontent.com/ocaml/ocaml/trunk/stdlib/stdlib.ml>
- [N1] <https://nodejs.org/api/buffer.html>
- [W1] <https://encoding.spec.whatwg.org/>
- [U1] <https://www.unicode.org/versions/Unicode16.0.0/core-spec/chapter-3/>
- [Sw1] <https://raw.githubusercontent.com/swiftlang/swift-evolution/main/proposals/0405-string-validating-initializers.md>
- [Py1] <https://docs.python.org/3/library/codecs.html>
- [Z1] <https://raw.githubusercontent.com/ziglang/zig/master/src/main.zig>
- [T1] <https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-5.html>
- [D1] <https://docs.deno.com/runtime/reference/std/>
- [K1] <https://kotlinlang.org/docs/gradle-configure-project.html>

## Appendix: the benchmark scripts

Both check their implementations against each other before timing. Save each under the name in its
first line.

<details>
<summary><code>list-bench.mjs</code> (run with <code>node --expose-gc</code>, <code>bun --expose-gc</code> or <code>deno run --v8-flags=--expose-gc</code>)</summary>

```js
// list-bench.mjs: three candidate runtime forms for Pynkie's List, on one engine.
// Run: node --expose-gc list-bench.mjs | bun --expose-gc list-bench.mjs | deno run --v8-flags=--expose-gc list-bench.mjs
// cons   = linked list of {head, tail} objects ending in one shared NIL
// array  = a JavaScript array never mutated after it is built
// vector = persistent 32-way trie with a tail buffer (the Clojure / Elm Array design)
const NIL = { head: undefined, tail: undefined }
const cons = (head, tail) => ({ head, tail })

// ---- cons list ----
const L = {
  fromArray(a) { let l = NIL; for (let i = a.length - 1; i >= 0; i--) l = cons(a[i], l); return l },
  toArray(l) { const a = []; for (; l !== NIL; l = l.tail) a.push(l.head); return a },
  head: (l) => (l === NIL ? undefined : l.head),
  drop(n, l) { while (n-- > 0 && l !== NIL) l = l.tail; return l },
  length(l) { let n = 0; for (; l !== NIL; l = l.tail) n++; return n },
  reverse(l) { let r = NIL; for (; l !== NIL; l = l.tail) r = cons(l.head, r); return r },
  // what pure Pynkie source can write with tail calls only: build reversed, then reverse
  mapRev(f, l) { let r = NIL; for (; l !== NIL; l = l.tail) r = cons(f(l.head), r); return L.reverse(r) },
  // what a compiler that fills in the tail afterwards (tail recursion modulo cons) emits
  mapTrmc(f, l) {
    if (l === NIL) return NIL
    const first = cons(f(l.head), NIL); let last = first
    for (l = l.tail; l !== NIL; l = l.tail) { const c = cons(f(l.head), NIL); last.tail = c; last = c }
    return first
  },
  sum(l) { let s = 0; for (; l !== NIL; l = l.tail) s += l.head; return s },
  prepend: cons,
  concat(a, b) {
    if (a === NIL) return b
    const first = cons(a.head, NIL); let last = first
    for (a = a.tail; a !== NIL; a = a.tail) { const c = cons(a.head, NIL); last.tail = c; last = c }
    last.tail = b; return first
  },
  append: (l, x) => L.concat(l, cons(x, NIL)),
}

// ---- immutable array ----
const A = {
  head: (a) => a[0],
  drop: (n, a) => a.slice(n),
  length: (a) => a.length,
  // a Pynkie-compiled loop over a core "builder", not the host's Array.prototype.map (ADR 0013)
  map(f, a) { const n = a.length, r = new Array(n); for (let i = 0; i < n; i++) r[i] = f(a[i]); return r },
  sum(a) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s },
  prepend(x, a) { const n = a.length, r = new Array(n + 1); r[0] = x; for (let i = 0; i < n; i++) r[i + 1] = a[i]; return r },
  append(a, x) { const r = a.slice(); r.push(x); return r },
  concat: (a, b) => a.concat(b),
}

// ---- persistent vector ----
const B = 5, W = 32, M = 31
const EMPTY = { size: 0, shift: B, root: [], tail: [] }
const tailOff = (v) => (v.size < W ? 0 : ((v.size - 1) >>> B) << B)
const newPath = (l, n) => (l === 0 ? n : [newPath(l - B, n)])
function pushTail(size, l, parent, tail) {
  const sub = ((size - 1) >>> l) & M, ret = parent.slice()
  if (l === B) ret[sub] = tail
  else { const c = parent[sub]; ret[sub] = c ? pushTail(size, l - B, c, tail) : newPath(l - B, tail) }
  return ret
}
function mapNode(f, l, n) {
  const r = new Array(n.length)
  if (l === 0) for (let i = 0; i < n.length; i++) r[i] = f(n[i])
  else for (let i = 0; i < n.length; i++) r[i] = mapNode(f, l - B, n[i])
  return r
}
function walk(l, n, out) {
  if (l === 0) for (let i = 0; i < n.length; i++) out.push(n[i])
  else for (let i = 0; i < n.length; i++) walk(l - B, n[i], out)
}
function sumNode(l, n) {
  let s = 0
  if (l === 0) for (let i = 0; i < n.length; i++) s += n[i]
  else for (let i = 0; i < n.length; i++) s += sumNode(l - B, n[i])
  return s
}
const V = {
  fromArray(a) {
    const n = a.length; if (n === 0) return EMPTY
    const to = ((n - 1) >>> B) << B
    let nodes = []; for (let i = 0; i < to; i += W) nodes.push(a.slice(i, i + W))
    let shift = B
    while (nodes.length > W) {
      const up = []; for (let i = 0; i < nodes.length; i += W) up.push(nodes.slice(i, i + W))
      nodes = up; shift += B
    }
    return { size: n, shift, root: nodes, tail: a.slice(to) }
  },
  toArray(v) { const out = []; walk(v.shift, v.root, out); for (let i = 0; i < v.tail.length; i++) out.push(v.tail[i]); return out },
  get(v, i) {
    if (i >= tailOff(v)) return v.tail[i & M]
    let n = v.root; for (let l = v.shift; l > 0; l -= B) n = n[(i >>> l) & M]
    return n[i & M]
  },
  head: (v) => (v.size === 0 ? undefined : V.get(v, 0)),
  length: (v) => v.size,
  append(v, x) {
    if (v.size - tailOff(v) < W) { const t = v.tail.slice(); t.push(x); return { size: v.size + 1, shift: v.shift, root: v.root, tail: t } }
    let root, shift = v.shift
    if ((v.size >>> B) > (1 << shift)) { root = [v.root, newPath(shift, v.tail)]; shift += B }
    else root = pushTail(v.size, shift, v.root, v.tail)
    return { size: v.size + 1, shift, root, tail: [x] }
  },
  map: (f, v) => ({ size: v.size, shift: v.shift, root: mapNode(f, v.shift, v.root), tail: mapNode(f, 0, v.tail) }),
  sum: (v) => sumNode(v.shift, v.root) + sumNode(0, v.tail),
  // plain trie: no cheap drop, prepend or concat; each rebuilds. An RRB tree would make them O(log n).
  drop: (n, v) => V.fromArray(V.toArray(v).slice(n)),
  prepend: (x, v) => V.fromArray(A.prepend(x, V.toArray(v))),
  concat: (a, b) => V.fromArray(V.toArray(a).concat(V.toArray(b))),
}

// ---- self-check: all three agree ----
{
  const inc = (x) => x + 1
  for (const n of [0, 1, 31, 32, 33, 1024, 1025, 1057, 40000]) {
    const a = Array.from({ length: n }, (_, i) => i), l = L.fromArray(a)
    let v = EMPTY; for (const x of a) v = V.append(v, x)
    const same = (x, y) => { if (JSON.stringify(x) !== JSON.stringify(y)) throw new Error('mismatch at n=' + n) }
    same(V.toArray(v), a); same(V.toArray(V.fromArray(a)), a); same(L.toArray(l), a)
    same(L.toArray(L.mapRev(inc, l)), A.map(inc, a)); same(L.toArray(L.mapTrmc(inc, l)), A.map(inc, a))
    same(V.toArray(V.map(inc, v)), A.map(inc, a)); same(V.toArray(V.map(inc, V.fromArray(a))), A.map(inc, a))
    same(L.toArray(L.drop(2, l)), A.drop(2, a)); same(V.toArray(V.drop(2, v)), A.drop(2, a))
    same(L.toArray(L.append(l, 7)), A.append(a, 7)); same(V.toArray(V.append(V.fromArray(a), 7)), A.append(a, 7))
    same(L.toArray(L.concat(l, l)), A.concat(a, a)); same(V.toArray(V.concat(v, v)), A.concat(a, a))
    same(L.toArray(L.prepend(7, l)), A.prepend(7, a)); same(V.toArray(V.prepend(7, v)), A.prepend(7, a))
    if (L.length(l) !== n || V.length(v) !== n || L.sum(l) !== A.sum(a) || V.sum(v) !== A.sum(a)) throw new Error('count/sum n=' + n)
    for (let i = 0; i < n; i += 97) if (V.get(v, i) !== i) throw new Error('get')
  }
}

// ---- timing ----
let sink = 0
const keep = (x) => { sink ^= typeof x === 'number' ? x | 0 : x === undefined ? 0 : (x.size ?? x.length ?? (x.head | 0)) | 0 }
function time(fn) {
  let iters = 1
  for (;;) { const t = process.hrtime.bigint(); for (let i = 0; i < iters; i++) keep(fn()); const d = Number(process.hrtime.bigint() - t); if (d > 2e7 || iters > 5e7) break; iters *= 4 }
  for (let w = 0; w < 5; w++) for (let i = 0; i < iters; i++) keep(fn())
  const runs = []
  for (let r = 0; r < 7; r++) { const t = process.hrtime.bigint(); for (let i = 0; i < iters; i++) keep(fn()); runs.push(Number(process.hrtime.bigint() - t) / iters) }
  runs.sort((x, y) => x - y); return runs[3]
}
const fmt = (ns) => (ns < 10 ? ns.toFixed(1) : ns < 1e4 ? ns.toFixed(0) : ns < 1e7 ? (ns / 1e3).toFixed(0) + 'us' : (ns / 1e6).toFixed(1) + 'ms')
const inc = (x) => x + 1
const runtime = globalThis.Bun ? 'bun ' + Bun.version : globalThis.Deno ? 'deno ' + Deno.version.deno : 'node ' + process.version
console.log(`${runtime} ${process.arch}; median of 7 after 5 warm-ups; ns per whole operation unless suffixed`)
console.log(['op', 'n', 'cons', 'array', 'vector'].join('\t'))
for (const n of [10, 1000, 100000]) {
  const a = Array.from({ length: n }, (_, i) => i), l = L.fromArray(a), v = V.fromArray(a)
  const row = (op, c, ar, ve) => console.log([op, n, fmt(time(c)), fmt(time(ar)), fmt(time(ve))].join('\t'))
  row('head', () => L.head(l), () => A.head(a), () => V.head(v))
  row('drop 2', () => L.drop(2, l), () => A.drop(2, a), () => V.drop(2, v))
  row('length', () => L.length(l), () => A.length(a), () => V.length(v))
  row('map', () => L.mapTrmc(inc, l), () => A.map(inc, a), () => V.map(inc, v))
  console.log(['map (reverse twice)', n, fmt(time(() => L.mapRev(inc, l))), '-', '-'].join('\t'))
  row('sum (left fold)', () => L.sum(l), () => A.sum(a), () => V.sum(v))
  row('prepend 1', () => L.prepend(7, l), () => A.prepend(7, a), () => V.prepend(7, v))
  row('append 1', () => L.append(l, 7), () => A.append(a, 7), () => V.append(v, 7))
  row('concat self', () => L.concat(l, l), () => A.concat(a, a), () => V.concat(v, v))
  row('index n/2', () => L.head(L.drop(n >> 1, l)), () => a[n >> 1], () => V.get(v, n >> 1))
  row('to JS array', () => L.toArray(l), () => a, () => V.toArray(v))
  row('to JS array, copied', () => L.toArray(l), () => a.slice(), () => V.toArray(v))
  row('from JS array', () => L.fromArray(a), () => a, () => V.fromArray(a))
  row('from JS array, copied', () => L.fromArray(a), () => a.slice(), () => V.fromArray(a))
  if (n <= 1000) {
    row('build by n appends', () => { let x = NIL; for (let i = 0; i < n; i++) x = L.append(x, i); return x },
      () => { let x = []; for (let i = 0; i < n; i++) x = A.append(x, i); return x },
      () => { let x = EMPTY; for (let i = 0; i < n; i++) x = V.append(x, i); return x })
  } else {
    console.log(['build by n appends', n, 'quadratic', 'quadratic', fmt(time(() => { let x = EMPTY; for (let i = 0; i < n; i++) x = V.append(x, i); return x }))].join('\t'))
  }
  row('build by n prepends', () => { let x = NIL; for (let i = 0; i < n; i++) x = cons(i, x); return x },
    n <= 1000 ? () => { let x = []; for (let i = 0; i < n; i++) x = A.prepend(i, x); return x } : () => 0,
    () => 0)
}
// ---- memory: bytes per element for one million small integers ----
const gc = globalThis.gc ?? (globalThis.Bun ? () => Bun.gc(true) : undefined)
if (gc) {
  const n = 1e6, src = Array.from({ length: n }, (_, i) => i)
  const used = (make) => { gc(); const b = process.memoryUsage().heapUsed; const x = make(); gc(); const d = process.memoryUsage().heapUsed - b; keep(x); return (d / n).toFixed(1) }
  console.log(['bytes per element (1e6 small ints)', n, used(() => L.fromArray(src)), used(() => src.slice()), used(() => V.fromArray(src))].join('\t'))
}
console.log('sink', sink)
```

</details>

<details>
<summary><code>lines-bench.mjs</code> (run with <code>node lines-bench.mjs</code>)</summary>

```js
// lines-bench.mjs: String.lines (ADR 0012's definition) three ways, result as a JS array.
const text = Array.from({ length: 100000 }, (_, i) => 'line number ' + i + (i % 7 ? '' : '\r')).join('\n') + '\n'
// (a) host split, then drop the empty piece a final terminator leaves
const viaSplit = (s) => { if (s === '') return []; const a = s.split(/\r?\n/); if (a[a.length - 1] === '') a.pop(); return a }
// (b) a core "find this text from this position" primitive plus slicing
const viaIndexOf = (s) => { const out = []; let from = 0; for (;;) { const i = s.indexOf('\n', from); if (i < 0) break; out.push(s.slice(from, i > from && s.charCodeAt(i - 1) === 13 ? i - 1 : i)); from = i + 1 } if (from < s.length) out.push(s.slice(from)); return out }
// (c) only "next scalar" and "slice": the loop compiled Pynkie would run over a minimal core
const viaScan = (s) => { const out = []; let from = 0, i = 0; const n = s.length; while (i < n) { const c = s.codePointAt(i); if (c === 10) { out.push(s.slice(from, i > from && s.charCodeAt(i - 1) === 13 ? i - 1 : i)); from = i + 1 } i += c > 0xffff ? 2 : 1 } if (from < n) out.push(s.slice(from)); return out }
for (const t of ['', 'a', 'a\nb\n', 'a\r\nb', '\n', 'a\n\nb', text]) { const x = JSON.stringify(viaSplit(t)); if (x !== JSON.stringify(viaIndexOf(t)) || x !== JSON.stringify(viaScan(t))) throw new Error('mismatch ' + JSON.stringify(t.slice(0, 9))) }
if (viaSplit('a\nb\n').length !== 2 || viaSplit('').length !== 0) throw new Error('ADR 0012 examples')
let sink = 0
const time = (f) => { for (let w = 0; w < 20; w++) sink += f(text).length; const r = []; for (let k = 0; k < 9; k++) { const t = process.hrtime.bigint(); for (let i = 0; i < 20; i++) sink += f(text).length; r.push(Number(process.hrtime.bigint() - t) / 20 / 1e3) } r.sort((a, b) => a - b); return r[4].toFixed(0) + 'us' }
console.log(`node ${process.version}; ${text.length} code units, 100000 lines; median of 9`)
console.log('split regex', time(viaSplit), '| indexOf + slice', time(viaIndexOf), '| per-scalar scan + slice', time(viaScan), sink)
```

</details>
