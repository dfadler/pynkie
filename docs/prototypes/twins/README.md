# Twins on the recursion the loop rewrite leaves alone

Prototype for [issue 86](https://github.com/dfadler/pynkie/issues/86). Throwaway code. Nothing here is decided.

**Question.** Do ADR 0013's twins make the recursion that the loop rewrite leaves as written safe in depth?
The [loop-rewrite prototype](../sequencing-gaps/README.md) left three cases as written, and each overflowed
there because twins were not built.

**Answer: yes, for all three, on all five instances, at a million deep.** The values match the closed
forms and shallow results are the same as written at every depth limit tried. Two limits were found: an
instance whose `bind` is JavaScript and not compiled Pynkie code still overflows for a function-shaped
type, and the depth limit has a ceiling well below the engine's frame count. The rewritten step also
type-checks, against assumed signatures for what the earlier checker cannot express.

**Terms.** *As written* means compiled with no rewrite. A *twin* is a second compiled version of a
function that keeps the work left after a call on a heap array. The *driver* is the loop that runs twins.
*Spilling* is direct code handing a call to the twin once the depth counter reaches the *limit*. A
*function-shaped* type is one whose values are functions (`Thunk`, `State`); a *data-shaped* one is not
(`Option`, `Result`, `List`).

## Files and commands

Node 24.21.0, no dependencies, from `docs/prototypes/twins/`.

| File | What it is |
|---|---|
| [`twins.mjs`](twins.mjs) | The runtime (depth counter, driver, heap stack) and `compile(groups, 'twin')`, a third mode beside `rewrite.mjs`'s `direct`, `loop` and `stack`. |
| [`run.mjs`](run.mjs) | The instances with their twins, the programs, the checks and the timings. |
| [`step-types.mjs`](step-types.mjs) | The rewritten step of `count` and of `even`/`odd`, run through `../sequencing-class/checker-per-type.mjs`. |

```bash
node run.mjs --time
```

```bash
node run.mjs --source
```

```bash
node step-types.mjs
```

```bash
(cd ../sequencing-gaps && node loop-run.mjs)
```

All three end "all checks pass" on this branch. The earlier prototype's files are unchanged.

## Claims this document rests on

| Claim | Source | Status |
|---|---|---|
| The loop rewrite leaves `sum`, `pairs` and a left-nested chain as written, and each overflows at a million | `../sequencing-gaps/loop-run.mjs`; re-run here as the "as written" column | verified |
| With twins all three finish at a million deep on `Option`, `Result`, `List`, `Thunk` and `State`, with the closed-form value | `run.mjs`, section 2 | verified by test, one machine, Node only |
| Twins change no result: 65 shallow calls per instance agree with as written at limits 1000, 3, 1 and 0 | `run.mjs`, section 1, seven instances | verified by test; no proof |
| The checks would catch a broken driver | sabotage run below: 63 checks fail | verified |
| A foreign `bind` on a function-shaped type still overflows | `run.mjs`, section 3 | verified; it is the exception ADR 0013 already states |
| The depth limit here must stay under about 5,000 to 10,000 counted calls | `run.mjs`, section 3 | measured once, this code shape, Node 24 |
| Cost: 1.4 to 1.9 times as written under the limit, 2.3 to 3.4 times in the driver, 3 to 14 times a million deep | `run.mjs --time`, one run, Apple M3 Pro, other sessions using the machine | measured once; rough; not ADR 0013's encoding |
| The rewritten step of `count` type-checks and `count` keeps its type | `step-types.mjs` | verified against assumed signatures (see that section) |
| ADR 0013's encoding is a flat stack with one switch driver per recursive group | ADR 0013, "Twin encoding" | read; **not what is built here** (see "How the twin is built") |

## How the twin is built

`compile(groups, 'twin')` emits every definition, and every `x -> body` of a `bind`, twice.

- **Direct code** is what `rewrite.mjs` emits as written, behind a depth check: a counter goes up on entry
  and down on exit. At the limit the call is handed to the driver.
- **The twin** is the same code in continuation-passing style. A call of a Pynkie function becomes
  `new Call(fn, args, k)`, returned to the driver. `k` is a closure holding the rest of the function. It is
  the frame. A tail call has no `k`, so it adds no frame.
- **The driver** is one loop over one array. It pushes `k`, calls the callee's twin, and pops a frame
  when a twin returns a value. Nothing it runs calls direct code, so the JavaScript stack does not grow.
- **A function value** is a JavaScript function (its direct code) with its twin on a property. A function
  with no twin is foreign and is called natively as a leaf. The primitives `eq`, `lt`, `add` and `sub` are
  called natively in both versions.

`sum` as an example (`node run.mjs --source` prints all of it):

```text
sum(n) = if eq(n, 0) then pure(0) else { r <- sum(sub(n, 1)); x <- step(n); pure(add(r, x)) }

twin:  (n) => eq(n, 0) ? new Call(pure, [0])
                       : new Call(sum, [sub(n, 1)], (r1) => new Call(bind, [r1, <the function for r>]))
```

**The instances' twins are hand-written**, beside each instance's direct code in `run.mjs`. The small
language has no data types, so an instance cannot be written in it. For `Option`, `Result` and `List` the
deep function is `bind`. For `Thunk` and `State`, `bind` is shallow and the function it returns is the
deep one.

**The encoding differs from ADR 0013's.** Frames here are closures on one array, which the stack option
sheet calls frame records. ADR 0013 chose a flat stack with a switch per recursive group. Depth behaviour
is the same. Speed is not, so the cost figures below do not test the ADR's figures.

## Results

### Shallow input: twin mode against as written

`sum`, `pairs`, the chain built both ways and `count`, each for n from 0 to 12: 65 calls per instance.
`Counted` breaks left identity. `Trace` is lawful and keeps the order its steps ran in.

| Instance | limit 1000 | limit 3 | limit 1 | limit 0 |
|---|---|---|---|---|
| Option, Result, List | all the same, no spill | all the same, 129 spills | all the same, 163 spills | all the same, 130 spills |
| Thunk, State | all the same, no spill | all the same, 172 spills | all the same, 178 spills | all the same, 113 spills |
| Counted (breaks a law) | all the same, no spill | all the same, 129 spills | all the same, 163 spills | all the same, 130 spills |
| Trace | all the same, no spill | all the same, 129 spills | all the same, 163 spills | all the same, 130 spills |

The loop rewrite changed `Counted`'s results in the earlier prototype. Twins do not: they keep every call
and only move where its frame lives.

### A million deep: the three cases

| Program | Instance | as written | twin mode, limit 1000 | value | deepest heap stack |
|---|---|---|---|---|---|
| `sum` (work left after the call) | Option, Result | **stack overflow** | finishes | closed form | 999,000 frames |
| `sum` | List, Thunk, State | **stack overflow** | finishes | closed form | 999,001 frames |
| `pairs` (the call is an argument) | Option, Result | **stack overflow** | finishes | closed form | 999,000 frames |
| `pairs` | List | **stack overflow** | finishes | closed form | 999,001 frames |
| `pairs` | Thunk, State | **stack overflow** | finishes | closed form | 999,500 frames |
| chain nested on the left, built by a JavaScript loop | Option, Result, List | finishes | finishes | closed form | 0 frames |
| the same chain | Thunk, State | **stack overflow** | finishes | closed form | 999,000 frames |

Closed forms: `sum` and `pairs` give n(n+1)/2 with n ticks (`Thunk`) or a final state of n (`State`); the
chain gives n. The chain never overflowed on a data-shaped type, because `bind` runs there as the chain is
built.

### Two more programs, twin mode only

| Program | Instance | twin mode, limit 1000 | deepest heap stack |
|---|---|---|---|
| the chain built in the language, by a tail call with no `bind` around it | Option, Result, List | finishes, closed form | 1 or 2 frames |
| the same | Thunk, State | finishes, closed form | 999,000 frames |
| `count`, which the rewrite does take | Option, Result | finishes, closed form | 1 frame |
| `count` | Thunk, State | finishes, closed form | 2 frames |
| `count` | List | finishes, closed form | 999,668 frames |

**`count` is safe by twins alone.** Its recursive call is a tail call inside the twin, and the driver adds
no frame for a tail call. So, in this prototype, the loop rewrite is not what makes tail recursion through
`bind` safe. What it adds is a constant heap stack on `List` and a plain loop where the instance is known.
ADR 0013 lists the rewrite as required. This result suggests it could be an optimisation. That is a
question for the maintainer, not a finding about correctness.

### Rough cost

Nanoseconds per level of recursion. Shallow is n = 200, best of 7 rounds of 2,000 calls. Deep is
n = 1,000,000, best of 4 calls. One run, one machine (Apple M3 Pro, Node 24.21.0), other sessions using it.

| Program | Instance | as written | twin mode, under the limit | twin mode, limit 0 | twin mode, a million deep |
|---|---|---|---|---|---|
| sum | Option | 45 | 84 | 132 | 162 |
| sum | Result | 41 | 76 | 118 | 166 |
| sum | List | 81 | 116 | 190 | 238 |
| sum | Thunk | 85 | 149 | 246 | 1002 |
| sum | State | 101 | 177 | 318 | 1126 |
| pairs | Option | 46 | 89 | 157 | 292 |
| pairs | Result | 42 | 80 | 135 | 225 |
| pairs | List | 82 | 120 | 202 | 309 |
| pairs | Thunk | 88 | 161 | 270 | 1226 |
| pairs | State | 95 | 172 | 314 | 1345 |

- Under the limit, the depth check costs 1.4 to 1.9 times as written. ADR 0013 records 0 to 23%. The
  check here is a wrapper function around every function, which is an extra JavaScript call.
- All in the driver (limit 0), 2.3 to 3.4 times as written.
- A million deep, 3 to 6 times on data-shaped types and 11 to 14 times on function-shaped ones. A level
  there allocates more closures, and a million live frames is work for the garbage collector. As written
  has no deep figure to compare with: it overflows.
- One level of `sum` is about five calls, so these are not per-call figures.

## The step function in the type checker

The earlier write-up argued that the rewritten step type-checks. `step-types.mjs` runs it through
`checker-per-type.mjs`, unchanged.

| Program | Result |
|---|---|
| `count` as written | `Seq m => Int -> Int -> m<Int>` |
| `count` rewritten onto the loop | the same type |
| its step alone | `Seq m => Tuple<Int, Int> -> m<Step<Tuple<Int, Int>, Int>>` |
| a step that forgets `Done` | refused: `expected Int but found Step<Tuple<Int, Int>, a>` |
| a step that loops on the wrong state | refused: `expected Tuple<Int, Int> but found Int` |
| `even`/`odd` as written, and rewritten onto one loop | both `Seq m => Int -> m<Int>` |

**What the checker's language is missing**, and how each was stood in for:

- no `loop` in the class `Seq`, and no `Step` type with `Loop` and `Done`;
- no conditional and no `Bool`;
- no tuple or record access, for a state of two arguments;
- no sum type with a `match`, for the state of a group of two definitions;
- no recursion, for the definitions as written;
- no way for a program to add names to the checker's library.

Each is a parameter of the test program, given its type by an annotation. So `loop` has the type
`(a -> m<Step<a, b>>) -> a -> m<b>` because the test says so. Parameters are not generalised, so each
stand-in is used at one type. The step was translated by hand from `rewrite.mjs`'s JavaScript, with the
state `{ t, a: [...] }` written as a pair or a sum. The result is: given those signatures, the step and
the rewritten definition type-check and the definition keeps its type. It is not a check of the rewrite's
output as emitted.

## Limits: where twins stop

Nothing was found where twins change a result. Two cases were found where they do not make a program safe.

**1. An instance written in JavaScript.** `sum` compiled in twin mode, with the instance's functions as
plain JavaScript with no twins:

| Instance | `sum` at a million |
|---|---|
| Option, Result, List | finishes |
| Thunk, State | **stack overflow** |

For a function-shaped type the depth is in the closures `bind` returns. If those are JavaScript, the
frames are foreign and no twin can move them. ADR 0013 states this exception. It means the promise for a
user-defined sequencing type holds only if its instance is Pynkie code.

**2. The limit has a ceiling.** `sum` at a million with the limit raised: finishes at 1000, 2000, 3000 and
5000 on every instance, and overflows at 10,000. One counted call is more than one JavaScript frame here.
ADR 0013 says the limit is conservative and counted in calls. This run gives one number for how
conservative, for this code shape only.

**What was tried and gave no difference:** an instance that breaks a law (`Counted`); an instance that
records step order (`Trace`); limits of 0, 1 and 3, which put some or all of every call in the driver;
the chain built by foreign code and built in the language; a program the rewrite would take (`count`).

**Seen once, outside the checks:** `sum` on `Option` finished at 10 million (about 1.4 GB resident) and at
30 million (about 3.4 GB). At 100 million Node aborted with "JavaScript heap out of memory". That is a
process abort, not an error a program can catch. "Bounded only by memory" held, at roughly 110 to 140
bytes per level in this encoding.

## The sabotage check

The driver was changed to drop one frame: `if (r.k !== undefined && stack.length !== 5)`. `node run.mjs`
then reported 63 failed checks, starting with `Option, limit 3: 7 shallow results differ, first sum,9`.
The change was reverted and all checks pass again.

## Not verified

- **ADR 0013's own encoding.** No flat stack, no switch per recursive group, no shared outer loop between
  drivers. The cost figures are for closures as frames.
- **Twins and the loop rewrite together.** Twin mode compiles everything as written. A group rewritten
  onto `loop`, running beside twinned code, was not built, and the instances here have no `loop`.
- **Compiled instances.** The instances' twins are hand-written. A mistake in one would be a mistake in
  the test, not in a compiler.
- **Engine overflow as a fallback.** ADR 0013's restart in the twin when the engine overflows anyway is
  not built. Here an overflow past the limit's ceiling is just an overflow.
- **`handle` and `Effect`.** Twin mode refuses `handle`. Recursion under it belongs to the `Effect`
  runtime's stack, which this prototype does not share with the twin stack.
- **Foreign re-entry.** A Pynkie function called from foreign code takes the depth check and may start a
  nested driver. A fresh depth budget per re-entry, as the ADR words it, was not modelled, and deep
  alternation of foreign and Pynkie frames was not run beyond case 1.
- **"Proved shallow".** The shallow marks on instance functions are written by hand. Nothing infers them.
  In the twin, `pure` and `step` go through the driver even where they could be called natively.
- **Other engines.** Node only. No Bun, no browser, no WebAssembly.
- **Timing.** One run on a shared machine. Treat ratios as rough and the deep column as rougher.
- **Soundness.** Agreement on 65 calls per instance and five closed forms is a test, not a proof that the
  twin of a function computes what the function does.
