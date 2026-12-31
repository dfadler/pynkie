# First-and-rest recursion over an array `List` as a walk by position

Throwaway prototype for [issue 85](https://github.com/dfadler/pynkie/issues/85).

**Question.** ADR 0021 makes a `List` an immutable JavaScript array and says the compiler turns a function
that takes the first element and recurses on the rest into a walk by position, with no copy. Does that
work, what does it recognise, what does it cost, and where is it not valid?

**Answer: yes, with limits.** Reading a list by `[first, ...rest]` or `[...init, last]` becomes a walk for
16 of the 19 shapes tried: those 16 make no copy of the input per step. The walk does not make `map`, `filter` and
`zip` linear: written the natural way they still copy the *result* on each step. A second rewrite, also
prototyped here, does that. One case changes a result: a JavaScript function that changes the list while
Pynkie walks it.

Sources: ADR 0021 ("First-and-rest recursion" and its consequences), ADR 0013 (twins own depth), ADR 0005
(the compiler removes tail calls).

**Terms.** A *view* is a list held as three values, the array and two positions `lo` and `hi`, standing
for `array.slice(lo, hi)`. *Materialise* means make that slice. *As written* means compiled with a slice
at every match. A *value use* of a list is any use other than matching it or passing it to a parameter
that qualifies: returning it, storing it, spreading it, passing it to a function the compiler cannot see
into.

## Files and commands

Node 24.21.0, no dependencies, from `docs/prototypes/list-walk/`.

| File | What it is |
|---|---|
| [`rewrite.mjs`](rewrite.mjs) | A small expression language with list patterns, compiled to JavaScript in three modes: `copy` (as written), `walk`, and `build` (walk, plus building the result in one array). |
| [`run.mjs`](run.mjs) | The 19 shapes, a JavaScript reference for each, the checks and the timings. |

```bash
node run.mjs
```

```bash
node run.mjs --source
```

```bash
node run.mjs --time
```

The first prints "all checks pass" and what the compiler would report. `--source` adds the compiled
JavaScript of each mode. `--time` takes about six minutes.

All three modes turn a self tail call into a loop (ADR 0005), so `copy` and `walk` differ only in the
slices.

## The rule

A list parameter, or a `rest` or `init` bound by a match on a view, **is a view** when every use of it is
one of these:

1. it is matched again (`[]`, `[first, ...rest]`, `[...init, last]`);
2. it is passed whole to a qualifying parameter of a function the compiler can see, in any position, in
   the same function or another;
3. it is a value use, outside any closure, at most once on any path through the function.

Uses 1 and 2 cost nothing: `rest` is `lo + 1` and `init` is `hi - 1`. Use 3 materialises the view at that
point: one copy, or none when the view is the whole array.

It **is not a view** when a closure mentions it, or when one path uses it as a value more than once. A
`rest` or `init` is then sliced at the match, as written. A parameter then does not qualify, and callers
pass it a real array.

Which parameters qualify is the largest set that satisfies the rule across the program. A function with a
qualifying parameter is compiled once with the wide parameter list and gets a one-line entry that starts
at `0` and `length`.

So when `rest` escapes, the prototype does both things the issue names, by case: it materialises at the
use when there is one, and leaves the match as written when there are several or a closure is involved.
Neither is ever more copying than as written, because as written already pays one slice per match.

**Why it holds.** A view `(a, lo, hi)` is read only as `a[lo]`, `a[hi - 1]` and `lo === hi`. Pynkie never
changes `a`, so these equal the first element, last element and emptiness of `a.slice(lo, hi)`. This is an
argument on paper plus the tests below. It assumes a list has no identity a program can observe.

**The second rewrite (`build` mode).** A function whose result on a path is `[e1, .., ...self(args)]`
pushes `e1, ..` onto one array and loops. A path that returns anything else appends it and returns the
array. ADR 0021 does not name this rewrite. It is here because without it the walk leaves `map`, `filter`
and `zip` quadratic.

## Results

`run.mjs` compares 17,328 calls (19 shapes, 304 inputs, 3 modes) with a JavaScript reference, and checks
which copies each compiled function still contains. All pass.

Time is nanoseconds per element, one machine (Apple M3 Pro, other sessions using it), one run of
`--time`. Each cell is the best of 2 to 50 runs in a fresh worker with a 256 MB stack and a 4 GB heap.
"Copies left": `slice` is a copy at each match, `spread` a copy at each step while building, `mat` one
copy where a view is used as a value.

| shape | mode | copies left | 1e3 | 1e4 | 1e5 | 1e6 on a 1 MB stack |
|---|---|---|---|---|---|---|
| `length` | copy | slice at each match | 96.5 | 8.67e+3 | out of memory | not run |
| `length` | walk | none | 7.50 | 7.70 | 7.84 | stack overflow |
| `sum` | copy | slice at each match | 96.1 | 5.35e+3 | out of memory | out of memory |
| `sum` | walk | none | 7.67 | 7.97 | 9.13 | stack overflow |
| `fold` | copy | slice at each match | 86.4 | 826 | 2.86e+4 | not run (quadratic) |
| `fold` | walk | none | 0.916 | 0.721 | 0.735 | ok |
| `total` | copy | slice at each match | 112 | 862 | 3.29e+4 | not run |
| `total` | walk | none | 0.875 | 0.717 | 0.735 | ok |
| `map` | copy | slice at each match | 1.27e+3 | 2.93e+4 | out of memory | not run |
| `map` | walk | spread | 1.14e+3 | 2.12e+4 | 3.39e+5 | stack overflow |
| `map` | build | none | 2.88 | 2.51 | 3.89 | ok |
| `filter` | copy | slice at each match | 408 | 2.64e+4 | out of memory | not run (quadratic) |
| `filter` | walk | spread | 273 | 7.09e+3 | 7.99e+4 | not run (quadratic) |
| `filter` | build | none | 3.08 | 2.16 | 2.37 | ok |
| `contains` | copy | slice at each match | 120 | 1.01e+3 | 3.92e+4 | not run (quadratic) |
| `contains` | walk | none | 0.875 | 0.721 | 0.695 | ok |
| `zip` | copy | slice at each match | 1.61e+3 | 4.78e+4 | out of memory | not run |
| `zip` | walk | spread | 1.33e+3 | 2.79e+4 | 3.74e+5 | stack overflow |
| `zip` | build | none | 5.08 | 3.97 | 5.57 | ok |
| `dot` | copy | slice at each match | 218 | 1.98e+3 | 8.52e+4 | not run (quadratic) |
| `dot` | walk | none | 2.46 | 1.29 | 0.988 | ok |
| `last` | copy | slice at each match | 0.375 | 0.104 | 0.488 | not run |
| `last` | walk | none | 0.208 | 0.0208 | 0.00208 | ok |
| `sumRight` | copy | slice at each match | 114 | 1.08e+3 | 4.19e+4 | not run (quadratic) |
| `sumRight` | walk | none | 0.916 | 0.717 | 0.737 | ok |
| `palindrome` | copy | slice at each match | 105 | 1.05e+3 | 4.42e+4 | not run (quadratic) |
| `palindrome` | walk | none | 1.58 | 0.583 | 0.559 | ok |
| `sumPairs` | copy | slice at each match | 117 | 1.06e+3 | 4.47e+4 | not run (quadratic) |
| `sumPairs` | walk | none | 0.875 | 0.708 | 1.49 | ok |
| `after` | copy | slice at each match | 76.9 | 673 | 3.01e+4 | not run (quadratic) |
| `after` | walk | mat | 0.708 | 0.483 | 0.754 | ok |
| `dropWhile` | copy | slice at each match | 74.7 | 730 | 3.07e+4 | not run (quadratic) |
| `dropWhile` | walk | mat | 2.71 | 1.25 | 1.49 | ok |
| `tails` | copy | slice at each match | 1.34e+3 | 4.65e+4 | not run | not run |
| `tails` | walk | spread mat | 1.35e+3 | 4.61e+4 | not run | not run |
| `tails` | build | mat | 131 | 7.11e+3 | not run | not run |
| `reverse` | copy | slice at each match | 1.34e+3 | 1.54e+4 | 3.23e+5 | not run (quadratic) |
| `reverse` | walk | spread mat | 1.27e+3 | 1.58e+4 | 2.23e+5 | not run (quadratic) |
| `later` | copy | slice at each match | 1.43e+3 | 4.48e+4 | not run | not run |
| `later` | walk | slice spread | 2.00e+3 | 4.79e+4 | not run | not run |
| `twice` | copy | slice at each match | 69.6 | 704 | 3.29e+4 | not run (quadratic) |
| `twice` | walk | slice | 67.4 | 726 | 2.89e+4 | not run (quadratic) |

What the table shows:

- **Reading.** Where no copy is left, walk mode is flat from 1e3 to 1e5, under 10 ns per element. Copy
  mode grows 30 to 40 times per tenfold in size from 1e4, and is 29,000 to 85,000 ns per element at 1e5.
- **Copy mode that is not a tail call** (`length`, `sum`, `map`, `filter`, `zip`) runs out of a 4 GB heap
  at 1e5, because every frame keeps its slice.
- **Building.** `map`, `filter` and `zip` in walk mode are still quadratic and still deep. In build mode
  they are 2 to 6 ns per element and run at 1e6.
- **`last`** by `[...init, last]` is constant-time in walk mode. As written it copies the list once.
- **`after` and `dropWhile`** return a rest. They walk and copy once at the end.
- **`tails`** returns every rest, so a copy per step is the result itself.
- **`reverse`, `later`, `twice`** are the shapes the walk does not help: see the limits.
- **Depth.** `length` and `sum` are walked but are not tail calls, so they overflow a 1 MB stack at 1e6
  in this prototype. ADR 0013's twins own that, not this rewrite.
- **Code size.** 4,520 characters as written, 5,839 walked (29% more: the wide function plus its entry),
  6,083 with build.

## Where the rewrite is not valid

**A JavaScript function that changes the list during the walk.** ADR 0021 shares a list on the way out,
so JavaScript can hold the array a later walk reads, and a caller who ignores `readonly` can change it.
`run.mjs` maps over `[1, 2, 3, 4]` with a callback that sets the array's length to 2:

| mode | result |
|---|---|
| copy | `[10, 20, 30, 40]` |
| walk, build | `[10, 20, NaN, NaN]` |

As written, each step holds its own slice, so the change is not seen. Walked, the function reads the live
array up to the `hi` it was given, and reads `undefined` past the new end: a value outside the element's
type, inside Pynkie code. ADR 0021 already says immutability is the compiler's guarantee and not the
runtime's. The rewrite makes breaking it worse: from a list that differs between calls to a walk that
reads values no type allows.

No other difference was found. Tried: empty, one-element and two-element lists; two lists of different
lengths; both ends at once (`palindrome`); two elements per step (`sumPairs`); a view passed to another
function (`total`); a view returned whole (the same array comes back, checked); an early stop (a list
whose later elements throw when read, checked); a rest used once, twice, and inside a closure; 300
generated lists per shape.

## Limits, and what the compiler should do at each

| Limit | In the prototype | What the compiler should do |
|---|---|---|
| Result built by `[e, ...self(rest)]` (`map`, `filter`, `zip`) | Walk mode reports it and stays quadratic. Build mode makes it a loop with one array. | Do the second rewrite, or write these with the builder and warn users who do not. The walk alone does not meet ADR 0021's "every list function is linear" for code written this way. |
| Prepend onto an accumulator, `self(rest, [x, ...acc])` (`reverse`) | The input is walked. The prepend still copies each step. Reported. | Warn and name the builder, as ADR 0021 says. Not rewritten here. |
| A closure mentions `rest` (`later`) | Sliced at the match. Reported. | The same. A view kept by a closure would keep the whole array alive, which is ADR 0021's objection to slice views. |
| A view used as a value twice on one path (`twice`) | Sliced at the match. Reported. | The same, or materialise once and share. |
| A view passed to a function the compiler cannot see into: another module, a function value, foreign code | Counts as a value use: one copy at that call. | Export which parameters qualify in the module interface, as ADR 0013 does for "shallow", or every cross-module call copies. Not built. |
| Recursion that is not a tail call (`length`, `sum`) | Walked, no copy, but overflows at 1e6. A walked frame is larger: `sum` reached about 8,100 deep against 9,800 as written on a 1 MB stack. | ADR 0013's twins. Its depth limit is in counted calls, so it must allow for the wider frames. |
| JavaScript changes a shared list mid-walk | Result differs, `undefined` is read. | Decide: accept it under ADR 0021's existing consequence, freeze lists that cross out in development builds, or check `length` against `hi`. None is measured. |
| Which parameters are lists | Marked by hand in each definition. | Read it from the types. |
| Patterns | `[]`, `[first, ...rest]`, `[...init, last]`, and nesting for two at a time or both ends. | `[a, b, ...rest]` and `[first, ...middle, last]` follow the same arithmetic. Not built. |
| Counting uses | By name, no shadowing, and `let ys = rest` counts as a value use. | Work on resolved names and follow the alias. |
| A function that makes a closure | Not turned into a loop, because the loop reassigns what the closure captures. | Bind per iteration. |

Slice views as a runtime value (ADR 0021's considered option) do not need to come back. A view here
exists only as parameters while a function runs. It is never stored, returned or handed to JavaScript.

## Claims

| Claim | Source | Status |
|---|---|---|
| ADR 0021 says the rewrite "has no prototype" and "what it recognises is not specified" | `docs/adr/0021-...md` on `origin/main`, Consequences | verified, read this session |
| The three modes give the reference's result on every shape | `node run.mjs`: 17,328 calls | verified by test |
| When walked, 16 of 19 shapes make no copy of the input per step. The three that do: `later` and `twice` (slice at the match) and `tails` (its result is those copies). Five still copy the result per step: `map`, `filter`, `zip`, `tails`, `reverse` | `node run.mjs`, the check on copies left; `--source` | verified |
| The checks fail when the rewrite is wrong | Reading `a[lo + 1]` for the first element: 10,910 checks failed. Starting the entry at 1: stack overflow on the empty list. Both restored. | verified, done by hand this session |
| Per-element times, and the 29,000 to 85,000 against under 10 ns at 1e5 | `node run.mjs --time` | measured once, one machine in use by other sessions; rough |
| Copy mode that is not a tail call runs out of a 4 GB heap at 1e5 | the same | measured once; the cause (each frame keeps its slice) is inferred, not inspected |
| A callback that shrinks the list changes the walked result | `node run.mjs`, the `poke` check | verified |
| A walked frame is larger, about 8,100 against 9,800 deep | `--time`, last line | measured once, within 10%; depth varies with the engine's optimisation tier (ADR 0013) |
| Node's main thread stack limit is 984 kB | `node --v8-options`, `--stack-size` | verified, Node 24.21.0 |
| The rewrite is valid for every program | the argument under "Why it holds" | unverified: on paper, not mechanised |

## Not verified

- Twins are not built here. Shapes that are not tail calls overflow in this prototype and are safe only by
  ADR 0013.
- Mutual recursion. A view passes between functions (`total` to `fold`), but only self tail calls become
  loops, and no mutually recursive shape was run.
- More than one module. Nothing here exports which parameters qualify.
- Type checking. The language has no types, so that the wide function type-checks is not shown.
- That a Pynkie program cannot observe whether two lists are the same array. The rule depends on it.
- Lists of non-numbers, and arrays V8 stores in other forms (holes, doubles, objects). All inputs are
  small-integer arrays, apart from `zip`'s pairs.
- Other engines. Node 24.21.0 on arm64 only.
- The cost of freezing lists, or of checking `length` on each step, as answers to the JavaScript case.
- How often real Pynkie code has each shape. The 19 are the issue's list plus the cases built to fail.
