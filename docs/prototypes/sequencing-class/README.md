# Prototype: one sequencing class over Option and a row-carrying Effect

Throwaway. Prepared for [issue 25](https://github.com/dfadler/pynkie/issues/25). It decides nothing.

## Question

ADR 0003 gives Pynkie type classes over higher-kinded types and a generic `<-`. ADR 0006 gives `Effect` failure and service rows that grow as steps are sequenced. ADR 0008 writes `Effect` value first, so its instance is over a type whose open parameter is not the last. Does one ordinary sequencing class cover `Option` and `Effect`, with full inference?

## Verdict

**Yes.** The plain class is enough, under either of the two designs built for where a type's open position comes from:

```
class Functor m => Seq m {
  pure : a -> m<a>
  bind : m<a> -> (a -> m<b>) -> m<b>
}
instance Seq Option<_>
instance Seq List<_>
instance Seq Result<_, e>
instance Seq Effect<_, failures, services>
```

No indexed or graded class, no associated type and no special case for `Effect` in the `<-` sugar was needed. In the first design (the open position belongs to the instance), 61 of 61 programs get the stated type or the stated refusal, with no annotation except where a program is about annotations.

It works because nothing in the class has to grow a row. In a block, `m` is `Effect<_, f, s>` with `f` and `s` unknown rows. Every library effect is open ("at least `NotFound`, at least `fs`"), so making each step's type equal to `m<a>` is plain row unification, and `f` and `s` end up listing every step's cases and services. The class sees one `m`; the rows merge underneath it.

Two things the earlier checker runs did not have are built here: instance lookup with constraints in inferred types (`Seq m => m<a> -> m<b> -> m<Pair<a, b>>`), and the open position taken from the instance. The earlier run stood a bare type variable in for the class and fixed one open position per type.

## What was tested

`programs.mjs` holds the programs, printed in Paren syntax with the type or refusal each must get.

| # | Test | Programs | Verdict |
|---|---|---|---|
| 1 | One generic function used at `Option` and at `Effect` (also `List`, `Result`), written with `<-` and `pure` only | 11 | All inferred. `zip : Seq m => m<a> -> m<b> -> m<Pair<a, b>>` is used at both in one program. |
| 2 | Steps with different failures and services merge | 7 | All inferred. Four steps give `Effect<Config, [NotFound, Invalid, Timeout, ..], {fs, net, log, ..}>`. |
| 3 | `handle` and `provide` inside generically sequenced code | 9 | All inferred: around a block, on one step inside a block, around a call to a generic helper, and through to an accepted `main`. |
| 4 | One type with instances over two open positions | 11 | Works on known values. Two limits, below. |
| 5 | A let-bound generic helper at two row types | 7 | Inferred; each use gets its own rows, and handling one use leaves the other alone. |
| 6 | Programs that must be refused | 16 | 15 refused as stated; the 16th is the accepted twin of a refused one. |

**Control run.** `GAP=last node programs.mjs` forces every instance to open the last parameter, as Haskell would. 39 of 61 programs then go wrong, including nearly every program that sequences an `Effect`. So the value-first results depend on the instance choosing the position; they are not an accident of the encoding.

## The design that works

1. **The plain sequencing class**, as above, with `Functor` as its superclass.
2. **Library effects are open in both rows.** This is ADR 0006's "an annotation means at least these" applied to the standard library.
3. **An instance names its open position** (first design; the second takes it from the type): `Effect<_, f, s>`, `Result<_, e>`, `Result<v, _>`. When the checker meets `m<a> = Result<Int, Text>` it asks the classes required of `m` which parameter is open.
4. **A subclass instance opens the same parameter as its superclass instance** (first design only). Without this, `map` followed by `<-` in one generic function cannot be inferred (it failed in the first run of this checker, before the rule was added).
5. **`handle` and `provide` stay language forms on `Effect`** (ADR 0006). A function that uses one is an `Effect` function, not a generic one, and is inferred as such: `Effect<a, [NotFound, ..], {..}> -> a -> Effect<a, [..], {..}>`.
6. **Let-bound effects and helpers are generalised over their rows.** There is no value restriction in the checker; an effect is a description, so this is believed sound and is not proved.

## What it costs the user

**Annotations.** None for anything in tests 1, 2, 3 and 5. One where two unrelated classes open different parameters of one value inside a generic function (limit A). Higher-rank annotations stay where ADR 0006 already puts them.

**Limits found**

- **A. Two classes over different positions, in one generic function** (removed by the second design, below). `(r) -> mapFailure(length, bind(r, ...))` needs `m<Int>` (from `Seq`) and `f<Text>` (from `MapFailure`) to be the same type with `m` and `f` different. On a known `Result` this is solved. As a let-bound generic function it is refused, because the inferred type would need an equation between two type applications. Annotating the parameter as a `Result` fixes it. In Haskell `m<a> = f<b>` always means `m = f`; here it does only when the two share a class.
- **B. One class with two instances on one type** (cannot arise in the second design) (`Functor` over `Pair<_, b>` and over `Pair<a, _>`) is refused at every use on a known `Pair`, with a message naming both. ADR 0003's one-instance rule has to say whether "one instance per type" counts these as the same type; if it does, the second instance is refused where it is declared.
- **C. A closed annotation stops sequencing.** `Effect<Config, [NotFound, Invalid], {fs}>` followed by a step that can time out is refused; written open it is accepted. This follows ADR 0006's open-by-default rule and is the reason for it.
- **D. A step's type is the block's type.** Hovering `File.read("a")` inside a block that also parses shows `[NotFound, Invalid, ..]`, not `[NotFound, ..]`. The step's own type is what the name `File.read` has outside the block. Hover and error messages need to show the declared type of the step, not the unified one.
- **E. A lambda-bound helper or effect is not generic.** Passed as a parameter, `zip` used at two row types gives both uses the union of the rows; used at `Option` and `Effect` it is refused; an effect parameter handled in one step and sequenced in the next is refused. Bound by `let`, all three are inferred. This is ADR 0006's "must be bound to a name first", confirmed under the class.

**Error messages.** The raw messages are in the run output. Three points for the error-message corpus:

- A block mixing `Option` and `Effect` reports `expected Option<a> but found Effect<Int, ...>`, where the `Effect` is the whole rest of the block. The sugar should report the block's type and the step that differs.
- Messages never needed to mention a kind. A partly applied type is printed as the user would write it, `Result<_, e>`.
- `{ x <- 1; ... }` gives `Int has no Seq instance`, and `handle` on an `Option` block gives `handle works on an Effect, but this is Option<Int>`. Both come free from the design.

## The other known designs

Not built, because the plain class did not fail. From memory, not checked against sources:

| Design | What it would add | What it would cost |
|---|---|---|
| Indexed or graded class: `bind : m<f1, s1, a> -> (a -> m<f2, s2, b>) -> m<f1 + f2, s1 + s2, b>` | Each step keeps its own rows (removes limit D) and closed rows can be sequenced (removes C) | A row-union constraint the solver must handle; `Option` and `List` need dummy indices or a second class, so `<-` stops being one class |
| Rows as an associated type of the instance | The same precision | The same union constraint, and associated types are not in ADR 0003 |
| Class over a row-polymorphic constructor | This is what was built: `m` is `Effect<_, f, s>` with `f` and `s` unknown | Limits C and D |

## Second design: one open position per type

Built after the first, in `checker-per-type.mjs`, to see whether limits A and B go away. They do.

**The design.** A type declares the order its parameters open in. `Effect` and `Result` open their first written parameter first; `Pair` is declared to open its second first, to show the choice is per type. `m<a>` against a known type always takes that type's first open parameter, whatever class is involved. A second position is reached through a class over a type with two open parameters:

```
class MapFailure p { mapFailure : (e -> x) -> p<v, e> -> p<v, x> }
instance MapFailure Result<_, _>
```

Types are stored in opening order, so unification is the ordinary one for higher-kinded types: `m<a> = f<b>` always means `m = f` and `a = b`. The checker no longer asks an instance which position is open, and no equation waits for a type to become known.

**Result.** `DESIGN=type node programs.mjs`: 66 of 66. The 50 programs outside section 4 get the same types and refusals as in the first design (one refusal names `net` where the first names `Timeout`; both are missing from the closed type). Section 4 is rewritten for this design, 16 programs:

- **Limit A is gone.** The generic function over both positions is inferred with no annotation, `MapFailure m, Seq m<_, Text> => m<Int, Text> -> m<Int, Int>`, and a let-bound one is used at two failure types.
- **Limit B cannot arise.** An instance at a position the type does not open is refused where it is declared: `instance Functor Pair<_, b> is refused: Pair is declared to open as Pair<a, _>, so that is the only Functor instance it can have`.
- Using the generic function at a type that lacks one of the two instances is refused by name: `Pair has no Seq instance`.

**What it costs instead**

- **A constraint on a partly applied variable can appear in an inferred type**: `Seq m<_, Text>`. It reads as "`m` with its failure fixed to `Text` can be sequenced". It appears only in functions generic over both positions. A rule that every `MapFailure` type is also sequenceable in its first position would let the checker drop it; that rule is not built.
- **The second position needs a class written over the two-parameter type.** An instance cannot be placed on an arbitrary position, so a third position needs a three-parameter class or a wrapper type. `Effect` gets no `MapFailure` here because its second open parameter is a row of cases, not a type; a class over rows is not built.
- **The opening order is part of a type's declaration.** Changing it breaks the type's instances.
- **A type variable's parameters are listed in opening order.** At `Pair`, which opens its second parameter first, `p<x, y>` is `Pair<y, x>`. If every type opened in written order this cost disappears and nothing needs declaring per type; ADR 0008's value-first `Effect` already fits that rule. The checker supports it: declare `Pair` like `Result`.

| | Position per instance (first design) | Position per type (second design) |
|---|---|---|
| Tests 1, 2, 3, 5, 6 | Same results | Same results |
| Generic function over two positions of one value | Refused; one annotation | Inferred, with a `Seq m<_, Text>` constraint |
| Two instances of one class on one type | Ambiguous at each use | Refused at the declaration |
| A class at a second position | Any one-parameter class, any position | A class over the two-parameter type |
| Unification | Asks the instances; may wait for a type | Ordinary; never waits |
| Extra rule needed | Subclass instance opens the same parameter as its superclass | None |
| Declared with the type | Nothing | The opening order, or one fixed rule for all types |

## Third run: ADR 0010's rule, with nothing declared per type

ADR 0010 decided that every type opens its parameters in written order, first parameter first, and noted that this was not tested as a fixed rule. This run tests it.

**The mode.** `DESIGN=written` runs `checker-per-type.mjs` with one change: the table of opening orders is computed from each type's number of parameters by the one rule, and `Pair`'s declaration is gone. A type now gives the checker its parameter count and nothing else. `DESIGN=type` is the same code with `Pair`'s declaration put back, so the two modes differ by that one entry.

**Result.** `DESIGN=written node programs.mjs`: **87 of 87**, exit 0. The 66 programs of the second design were run first, unchanged: 61 passed and 5 failed. All 5 are in section 4 and all 5 use `Pair`. They are rewritten; the other 61 are untouched. Section 7 adds 21 programs for what the rule makes awkward.

**The five programs that changed**

| Program (name in the second design) | Before | Now | Why |
|---|---|---|---|
| Functor over Pair at the position Pair declares | `map(length, pair(1, "a"))` gives `Pair<Int, Int>` with `instance Functor Pair<a, _>` | `map(half, pair(1, "a"))` gives `Pair<Option<Int>, Text>` with `instance Functor Pair<_, b>` | `Pair` opens its first parameter, so `map` reaches the first |
| a Functor instance at Pair's other position | `Pair<_, b>` refused | `Pair<a, _>` refused | The refused position is now the second. The message names the rule, not a declaration: "a type opens its parameters in written order, so the only Functor instance Pair can have is `Pair<_, b>`" |
| two instances of one class on Pair | the `Pair<_, b>` instance refused | the `Pair<a, _>` instance refused | Same |
| the two-parameter class at Pair | `mapFailure(half, pair(1, "a"))` gives `Pair<Option<Int>, Text>` | `mapFailure(length, pair(1, "a"))` gives `Pair<Int, Int>` | `p<v, e>` at `Pair` used to be `Pair<e, v>`; it is now `Pair<v, e>`, so `mapFailure` maps the second parameter, as it does at `Result` |
| the generic function used at a type that lacks one of the two instances | `retag(pair("a", 1))` | `retag(pair(1, "a"))` | `retag` wants `m<Int, Text>`, which at `Pair` is now `Pair<Int, Text>`. The refusal is the same: `Pair has no Seq instance` |

The fourth row is the cost ADR 0010 said the rule removes, and it does: a type variable's parameters now read in written order at every type.

**What section 7 shows**

- **A type whose useful parameter is not first** (8 programs, on `Map<k, v>`). `map(length, names)` with `names : Map<Int, Text>` goes to the keys and is refused (`expected Text but found Int`). `instance Functor Map<a, _>` is refused where it is declared. Two ways round it both work:
  - A wrapper type written value first, `Values<v, k>`, with `values : Map<k, v> -> Values<v, k>` and `toMap` back. `toMap(map(length, values(names)))` gives `Map<Int, Int>`, and the generic `zip` works at the wrapper. The function `(m) -> toMap(map(length, values(m)))` is inferred as `Map<a, Text> -> Map<a, Int>`: a `Map` function, not a generic one. Leaving out the wrap or the unwrap is refused, but the messages name an instance, not the missing conversion (`Map has no Seq instance`, `Values has no MapFailure instance`).
  - The two-parameter class, with no wrapper: `mapFailure(length, names)` gives `Map<Int, Int>` given `instance MapFailure Map<_, _>`. It reaches the values, but under the class's own function name, not `map`, and it gives no `<-`.
- **A two-parameter class** (5 programs, plus those kept in section 4). `instance MapFailure Result<_, _>` works as ADR 0010 writes it. An instance with only one of the two parameters open is refused at the declaration. At a three-parameter type the class takes the first two parameters (`Triple<_, _, c>`), a one-parameter class takes the first, and no instance of either reaches the third: `Functor Triple<a, b, _>` and `MapFailure Triple<a, _, _>` are both refused.
- **A partly applied constraint in an inferred type** (8 programs, plus those kept in section 4). All inferred with no annotation:
  - The fixed parameter can be a type variable: `MapFailure m, Seq m<_, a> => (a -> b) -> m<c, a> -> m<c, b>`.
  - Sequencing after the failure is mapped names the new failure: `Seq m<_, Int>`.
  - Sequencing before and after gives **two partly applied constraints on one variable**: `MapFailure m, Seq m<_, Text>, Seq m<_, Int> => m<a, Text> -> m<a, Int>`. ADR 0010 says such a constraint appears only in functions generic over two positions; that holds, but there can be one per failure type the function passes through. Both are discharged at `Result`, and at `Triple<_, Text, Unit>` and `Triple<_, Int, Unit>`.
  - It works the same with `Functor` (`Functor m<_, Text>`) and next to an ordinary constraint on a second variable (`MapFailure m, Seq f, Seq m<_, Text> => ...`).
  - At a type with the two-parameter instance only, the refusal names the missing one: `Map has no Seq instance`.

**One checker fault found.** The first run of section 7 printed `Seq m<_, Int>` twice in one type, because `bind` and `pure` each asked for it. The inference was right; the printer now lists a constraint once. The fault is in the second design too and no program of its 66 reached it.

**What the fixed rule cannot express that the per-type design could**

One thing: **a one-parameter class (`Functor`, `Seq`) directly on a type whose useful parameter is not written first.** In the per-type design `Map` could declare that its values open first, and `map(f, aMap)` and `<-` would then work on a `Map` itself, as `map` did on `Pair`'s second parameter. Under the fixed rule the choices are the wrapper (a conversion each way at every use), the two-parameter class (another function name, no `<-`), or writing the type value first (`Map<v, k>`). So the rule puts the choice into the written order of a type's parameters, which is what ADR 0010's "the order of a type's parameters is part of its API" says.

Nothing else was found. Every other program of the second design passes unchanged, and neither design allows two instances of one class on one type.

**Control run.** `OPEN=last DESIGN=written node programs.mjs` breaks the rule: every type opens its last written parameter first, and the library's instances follow. 28 of 87 pass and 59 fail, exit 1. The failures are in the checking, not in setup: `zip(File.read("a"), Net.fetch("u"))` gets `Effect<Text, [NotFound, Timeout, ..], {}>`, a four-step block is refused with `expected Text but found Unit`, and `bind` on a `Result` is refused. The 28 that pass are generic functions that never meet a known type, `Option` programs, refusals that do not depend on the position, and two `Effect` programs whose steps happen to agree. So the 87 depend on the first parameter opening first. The control is a switch, off unless `OPEN=last` is set; nothing was left broken.

**What this run leaves unproven**

- **The wrapper's instance is assumed, not checked.** The checker looks instances up by name and never checks an instance's body, so "`Values` can be given a `Functor` instance" is the ordinary claim about a new type, not something tested here.
- **A generic wrapper is not built.** `Values` is written for `Map` alone. One wrapper for every two-parameter type needs a type declaration with a type-constructor parameter and an instance with its own constraint (`MapFailure p => Functor Flip<_, v, p>`); neither exists in the checker.
- **The function type.** `a -> b` written argument first would open its argument first, so mapping over a function's result would need a wrapper. `->` is not in the checker's table of types and no program tries it.
- **Dropping the partly applied constraints.** A rule that every `MapFailure` type is sequenceable in its first position for every failure type would remove `Seq m<_, Text>` from inferred types. It needs a superclass quantified over a parameter; still not built.
- **`Effect`'s rows.** A class over the failures or services of `Effect` is still not built, so the rule is tested at second positions that are types, not rows.
- Everything under "What stays unproven" below still applies: soundness, instances with their own constraints, higher-rank annotations with classes.

## What stays unproven

- **Soundness.** No proof for rows with classes, for generalising let-bound effects, or (first design) for the rule that delays `m<a> = f<b>` until a class is shared. The second design has no such rule.
- **Which of the two designs.** Both are built and pass; the table above is the comparison. A fixed opening order for all types as a language rule (the second design with nothing declared) is built in the third run, above. Not built in any: a class over the row positions of `Effect`.
- **Type-class features not built:** instances with their own constraints (`Eq a => Eq List<a>`), multi-parameter classes and functional dependencies, deriving, recursive definitions, and class constraints on row variables.
- **Annotation syntax and higher-rank annotations** are not parsed or checked here. The earlier run on `prototype/effect-failures` covered higher-rank parameters without classes; the two are not combined.
- **A record of services of unknown shape**, the limit the effect-rows checker found, is unchanged and not retested.
- **Real error messages, with source positions**, and inference speed on large rows.

## How to rerun

Needs Node (run with v24). Nothing to install.

```
cd docs/prototypes/sequencing-class
node programs.mjs               # first design, 61 of 61, exit 0
GAP=last node programs.mjs      # its control run, 22 of 61, exit 1
DESIGN=type node programs.mjs   # second design, 66 of 66, exit 0
DESIGN=written node programs.mjs            # ADR 0010's written-order rule, 87 of 87, exit 0
OPEN=last DESIGN=written node programs.mjs  # its control run, 28 of 87, exit 1
```

`checker.mjs` is the checker (about 320 lines: Hindley-Milner with levels, row rewriting, class constraints on type variables, partly applied types with a named gap). `checker-per-type.mjs` is a changed copy of it for the second design (about 320 lines). With `DESIGN=written` the same file applies one written-order rule to every type and ignores `Pair`'s declaration. `programs.mjs` is the programs and the runner for all three; section 4 differs between designs, and section 7 runs only with `DESIGN=written`. There is no parser: programs are built with the expression constructors at the bottom of `checker.mjs` and printed in Paren syntax.

Built on `prototype/effect-rows-stack-safety` (row inference) and `prototype/effect-failures` (the programs and the first value-first run). The code is new; neither checker is reused.
