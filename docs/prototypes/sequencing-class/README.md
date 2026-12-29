# Prototype: one sequencing class over Option and a row-carrying Effect

Throwaway. Prepared for [issue 25](https://github.com/dfadler/pynkie/issues/25). It decides nothing.

## Question

ADR 0003 gives Pynkie type classes over higher-kinded types and a generic `<-`. ADR 0006 gives `Effect` failure and service rows that grow as steps are sequenced. ADR 0008 writes `Effect` value first, so its instance is over a type whose open parameter is not the last. Does one ordinary sequencing class cover `Option` and `Effect`, with full inference?

## Verdict

**Yes.** The plain class is enough:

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

No indexed or graded class, no associated type and no special case for `Effect` in the `<-` sugar was needed. 61 of 61 programs get the stated type or the stated refusal, with no annotation except where a program is about annotations.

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
3. **An instance names its open position**: `Effect<_, f, s>`, `Result<_, e>`, `Result<v, _>`. When the checker meets `m<a> = Result<Int, Text>` it asks the classes required of `m` which parameter is open.
4. **A subclass instance opens the same parameter as its superclass instance.** Without this, `map` followed by `<-` in one generic function cannot be inferred (it failed in the first run of this checker, before the rule was added).
5. **`handle` and `provide` stay language forms on `Effect`** (ADR 0006). A function that uses one is an `Effect` function, not a generic one, and is inferred as such: `Effect<a, [NotFound, ..], {..}> -> a -> Effect<a, [..], {..}>`.
6. **Let-bound effects and helpers are generalised over their rows.** There is no value restriction in the checker; an effect is a description, so this is believed sound and is not proved.

## What it costs the user

**Annotations.** None for anything in tests 1, 2, 3 and 5. One where two unrelated classes open different parameters of one value inside a generic function (limit A). Higher-rank annotations stay where ADR 0006 already puts them.

**Limits found**

- **A. Two classes over different positions, in one generic function.** `(r) -> mapFailure(length, bind(r, ...))` needs `m<Int>` (from `Seq`) and `f<Text>` (from `MapFailure`) to be the same type with `m` and `f` different. On a known `Result` this is solved. As a let-bound generic function it is refused, because the inferred type would need an equation between two type applications. Annotating the parameter as a `Result` fixes it. In Haskell `m<a> = f<b>` always means `m = f`; here it does only when the two share a class.
- **B. One class with two instances on one type** (`Functor` over `Pair<_, b>` and over `Pair<a, _>`) is refused at every use on a known `Pair`, with a message naming both. ADR 0003's one-instance rule has to say whether "one instance per type" counts these as the same type; if it does, the second instance is refused where it is declared.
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

## What stays unproven

- **Soundness.** No proof for rows with classes, for generalising let-bound effects, or for the rule that delays `m<a> = f<b>` until a class is shared.
- **One open position per type versus per instance.** Limits A and B exist only because the position belongs to the instance. Fixing one position per type, and reaching a second position through a class over a two-parameter type (`mapFailure : (e -> x) -> p<v, e> -> p<v, x>`), would remove both. That alternative is not built here.
- **Type-class features not built:** instances with their own constraints (`Eq a => Eq List<a>`), multi-parameter classes and functional dependencies, deriving, recursive definitions, and class constraints on row variables.
- **Annotation syntax and higher-rank annotations** are not parsed or checked here. The earlier run on `prototype/effect-failures` covered higher-rank parameters without classes; the two are not combined.
- **A record of services of unknown shape**, the limit the effect-rows checker found, is unchanged and not retested.
- **Real error messages, with source positions**, and inference speed on large rows.

## How to rerun

Needs Node (run with v24). Nothing to install.

```
cd docs/prototypes/sequencing-class
node programs.mjs            # 61 of 61, exit 0
GAP=last node programs.mjs   # control run, 22 of 61, exit 1
```

`checker.mjs` is the checker (about 320 lines: Hindley-Milner with levels, row rewriting, class constraints on type variables, partly applied types with a named gap). `programs.mjs` is the programs and the runner. There is no parser: programs are built with the expression constructors at the bottom of `checker.mjs` and printed in Paren syntax.

Built on `prototype/effect-rows-stack-safety` (row inference) and `prototype/effect-failures` (the programs and the first value-first run). The code is new; neither checker is reused.
