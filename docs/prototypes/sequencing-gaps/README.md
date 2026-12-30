# Sequencing gaps: a `Result` step in an `Effect` block, the loop operation, and compiling recursion onto it

Two pieces of work on one branch.

- **Part A** is an option sheet for [issue 60](https://github.com/dfadler/pynkie/issues/60), prepared for the
  maintainer to decide from. Nothing in it is decided and it recommends nothing.
- **Part B** is the prototype [issue 49](https://github.com/dfadler/pynkie/issues/49) and ADR 0013 ask for.
  Its answer is **yes, with limits**; the limits are listed in [Part B](#part-b-compiling-recursion-onto-the-loop-issue-49).

Sources: ADRs 0005, 0006, 0010 and 0013, items C2 and C8 of the
[slice inventory](https://github.com/dfadler/pynkie/blob/prototype/slice-inventory/docs/prototypes/slice-inventory/README.md),
and the checker of the [written-order run](../sequencing-class/README.md), which this branch extends.

**Terms.** A *step* is one line of a block, `name <- expression`. *Lifting* a step turns a value of one
sequencing type into another's, here a `Result` or `Option` into an `Effect`. The *loop operation* is the
stack-safe loop ADR 0005 requires of the sequencing type class. *Recursion through bind* is a definition
that calls itself from inside a step's continuation. *As written* means compiled with no rewrite.

## Files and commands

Everything runs on Node (24.21.0 here) with no dependencies, from `docs/prototypes/sequencing-gaps/`.

| File | What it is |
|---|---|
| [`../sequencing-class/checker-per-type.mjs`](../sequencing-class/checker-per-type.mjs) | The existing checker, with the lifting options of Part A added behind `check(..., { lift })`. With no option it behaves as before. |
| [`lift-programs.mjs`](lift-programs.mjs), [`lift-expected.mjs`](lift-expected.mjs) | 21 programs run under 5 lifting options, and the 105 recorded results. |
| [`lift-results.md`](lift-results.md) | Every program with its inferred type or refusal under every option (made by `--table`). |
| [`rewrite.mjs`](rewrite.mjs) | Part B's compiler: a small expression language to JavaScript closures, as written or rewritten onto the loop. |
| [`loop-run.mjs`](loop-run.mjs) | Part B's instances, programs and checks. |

```bash
node lift-programs.mjs
```

```bash
node lift-programs.mjs --table
```

```bash
node loop-run.mjs --time
```

```bash
node loop-run.mjs --source
```

```bash
(cd ../sequencing-class && DESIGN=written node programs.mjs)
```

Results on this branch: `lift-programs.mjs` 105 of 105 as recorded; `loop-run.mjs` "all checks pass"; the
existing program sets are unchanged at 87 of 87 (`DESIGN=written`), 66 of 66 (`DESIGN=type`), 61 of 61
(no design), and 28 of 87 for the control run (`OPEN=last DESIGN=written`).

## Claims this document rests on

| Claim | Source | Status |
|---|---|---|
| Under ADR 0010 as it stands, the line counter's argument step is refused | `lift-programs.mjs`, program 1, option `none` | verified, this checker |
| Each lifting option's result on the 21 programs | `lift-programs.mjs` | verified, this checker; the checker's soundness is unchecked (ADR 0010 says the same) |
| A lift type class leaves a block that ends in `pure` without a determined type | programs 6, 8, 9, 10, 11 | verified, this checker; the type class is modelled as a table of pairs, not as a general multi-parameter type class |
| Recursion through bind in tail position can be rewritten onto the loop for any lawful instance | `loop-run.mjs`: 131 to 140 calls per instance, 6 instances, and a million steps | verified by test on one machine; the proof below is on paper, not mechanised |
| The rewrite changes results for an instance that breaks a law | `loop-run.mjs`, `Counted` and `FirstOnly` | verified |
| Per-step cost of the rewrite, 1.2 to 2.2 times as written | `loop-run.mjs --time`, one run, Apple M3 Pro, other sessions using the machine | measured once; rough |
| ADR 0013's twins make recursion the rewrite leaves alone safe in depth | ADR 0013 | unverified here: twins are not built in this prototype, so those programs overflow in it |
| Effect 3 documents `Option` and `Either` as subtypes of `Effect`; Effect 4 removed this and needs `Effect.fromOption` / `Effect.fromResult` | [Effect docs](https://effect.website/docs/data-types/either/), [v4 migration note](https://github.com/Effect-TS/effect/blob/main/migration/yieldable.md) | fetched 2026-12-30 |
| ZIO: `ZIO.fromEither`, `ZIO.fromOption` (error type `Option[Nothing]`), `ZIO.fromTry` | [zio.dev](https://zio.dev/reference/core/zio/) | fetched; that ZIO has no implicit conversion is from memory |
| Haskell: `liftEither :: MonadError e m => Either e a -> m a`; `except :: Monad m => Either e a -> ExceptT e m a` | [mtl](https://hackage-content.haskell.org/package/mtl-2.3.2/docs/Control-Monad-Except.html), [transformers](https://hackage-content.haskell.org/package/transformers-0.6.3.0/docs/Control-Monad-Trans-Except.html) | fetched; "a `do` block has one monad" is from memory |
| PureScript: `liftEither :: MonadThrow e m => Either e a -> m a`, `liftMaybe :: MonadThrow e m => e -> Maybe a -> m a` | [source](https://github.com/purescript/purescript-transformers/blob/master/src/Control/Monad/Error/Class.purs) | fetched |
| Lean 4 inserts monad lifts in `do` blocks by itself, driven by `MonadLift` instances; `Except ε` lifts into `ExceptT ε m` but into `IO` only through `IO.ofExcept` | [Lean reference](https://lean-lang.org/doc/reference/latest/Functors___-Monads-and--do--Notation/Lifting-Monads/), [source](https://github.com/leanprover/lean4/blob/master/src/Init/Control/Except.lean) | fetched; not compiled |
| Koka: `untry : error<a> -> exn a`, `unjust : maybe<a> -> exn a`; `try` goes the other way | [std/core/exn.kk](https://github.com/koka-lang/koka/blob/master/lib/std/core/exn.kk) | fetched; "Koka's effects are not values" is from memory |
| Rust: `?` converts the error with `From`; `?` on an `Option` in a function returning `Result` is refused | [Rust reference](https://doc.rust-lang.org/reference/expressions/operator-expr.html) | fetched |
| F#: a builder overloads `Bind`/`Source`, so `task { }` binds `Task` and `Async`, and FsToolkit's `asyncResult { }` binds `Result`, `Async`, `Task` and their combinations | [F# docs](https://learn.microsoft.com/en-us/dotnet/fsharp/language-reference/task-expressions), [FsToolkit source](https://github.com/demystifyfp/FsToolkit.ErrorHandling/blob/master/src/FsToolkit.ErrorHandling/AsyncResultCE.fs) | fetched |
| Kotlin Arrow `.bind()` inside `either { }`; cats `EitherT.fromEither`, `either.liftTo[F]` | [Arrow](https://arrow-kt.io/learn/typed-errors/working-with-typed-errors/), [cats source](https://github.com/typelevel/cats/blob/main/core/src/main/scala/cats/syntax/either.scala) | fetched |
| PureScript `MonadRec`: `class Monad m <= MonadRec m where tailRecM :: forall a b. (a -> m (Step a b)) -> a -> m b`, `data Step a b = Loop a \| Done b`; instances for `Identity`, `Effect`, functions, `Either e`, `Maybe`, none for `Array` or `List`; no law documented | [source](https://github.com/purescript/purescript-tailrec/blob/master/src/Control/Monad/Rec/Class.purs) | fetched |
| PureScript `Aff`'s `MonadRec` instance is plain recursion through bind, because `Aff` is already stack-safe | [source](https://github.com/purescript-contrib/purescript-aff/blob/main/src/Effect/Aff.purs) | fetched |
| cats: `tailRecM[A, B](a: A)(f: A => F[Either[A, B]]): F[B]` is an abstract member of `FlatMap` since 0.7.0; `StackSafeMonad` supplies it from `flatMap`; laws `tailRecMConsistentFlatMap` and `tailRecMStackSafety`; `List`'s uses an explicit stack | [FlatMap](https://github.com/typelevel/cats/blob/main/core/src/main/scala/cats/FlatMap.scala), [StackSafeMonad](https://github.com/typelevel/cats/blob/main/core/src/main/scala/cats/StackSafeMonad.scala), [list](https://github.com/typelevel/cats/blob/main/core/src/main/scala/cats/instances/list.scala) | fetched |
| Haskell has no such type class in `mtl`; GHC's stack is heap chunks that grow, limited by `-K` at 80% of physical memory; `extra`'s `loopM` is plain recursion | [mtl.cabal](https://github.com/haskell/mtl/blob/master/mtl.cabal), [GHC guide](https://downloads.haskell.org/ghc/latest/docs/users_guide/runtime_control.html), [extra](https://github.com/ndmitchell/extra/blob/master/src/Control/Monad/Extra.hs) | fetched; `base` not searched exhaustively |
| Elm's parser: `loop : state -> (state -> Parser (Step state a)) -> Parser a` | [source](https://github.com/elm/parser/blob/master/src/Parser.elm) | fetched |
| fp-ts `ChainRec`; Fantasy Land `chainRec :: ChainRec m => ((a -> c, b -> c, a) -> m c, a) -> m b` | [fp-ts](https://github.com/gcanti/fp-ts/blob/master/src/ChainRec.ts), [Fantasy Land](https://github.com/fantasyland/fantasy-land#chainrec) | fetched |
| ZIO and Effect-TS need no loop operation because their runtimes run a description in a loop | none found in their docs; Effect's docs say to wrap some recursive calls in `Effect.suspend` | unverified |
| No compiler or plugin was found that rewrites recursion through bind into `tailRecM` for an arbitrary instance | searches of Scala, PureScript, Haskell, Idris, Koka, Unison and OCaml material | none found; not proof of absence |

---

# Part A: option sheet for issue 60

## Decision 1: how a pure step that can fail joins an `Effect` block

The line counter's argument step (slice inventory, guess G13) is the test case:

```text
fn run(args) = do {
  path <- List.drop(2, args) |> List.head |> Result.fromOption(NoPath)   // Result<String, [NoPath, ..]>
  text <- fs.read(path)                                                  // Effect<String, [NotFound, ..], {fs, ..}>
  print(Int.toText(Lines.count(text)))
}
```

ADR 0006 says such a step "sequences straight into an effect block". ADR 0010's `bind` needs both steps
to have one `m`. Run through the checker as ADR 0010 stands (option `none`), the program is refused:

```text
expected Result<a, [NoPath, ..]> but found Effect<Unit, [NotFound, ..], {fs, ..}>
```

### What was run

The checker now takes a lifting option. The 21 programs are written once, with no lifting marker except
where a row says so, and run under each option. Full types and messages are in
[`lift-results.md`](lift-results.md).

| Program | none (ADR 0010 today) | B implicit | C type class, last line fixes the block | C with the last line lifted too | D `Result` is `Effect` |
|---|---|---|---|---|---|
| 1. line counter, step written bare | refused | ok | ok | ambiguous | ok |
| 2. the same, step written `fromResult(...)` (option A) | ok | ok | ok | ambiguous | ok |
| 3. the whole `main`: handle `NoPath` and `NotFound`, provide `fs` | refused | ok | ok | ok | ok |
| 4. `Result` step after the `Effect` step | refused | ok | ok | ambiguous | ok |
| 5. `Result` step last | refused | ok | refused | ambiguous | ok |
| 6. `Result` and `Effect` steps, block ends in `pure` | refused | ok | ambiguous | ambiguous | ok |
| 7. the same, block written `do Effect` (option E) | refused | ok | ok | ambiguous | ok |
| 8. `Result` steps only | ok (`Result`) | ok (`Result`) | ambiguous | ambiguous | ok (an `Effect`) |
| 9. `Result` steps only, bound with `let`, then a step of an `Effect` block | refused | ok | ambiguous | ambiguous | ok |
| 10. let-bound generic helper given a `Result` and an `Effect` | refused | refused | ambiguous | ambiguous | ok |
| 11. the same helper, its result used as a step before `print` | refused | refused | ambiguous | ambiguous | ok |
| 12. the step is a parameter; the function is then given a `Result` | refused | refused | ok | ambiguous | ok |
| 13. the same, bound with `let` first | refused | refused | ok | ambiguous | ok |
| 14. `Option` step in an `Effect` block | refused | ok | ok | ambiguous | refused |
| 15. `List` step in an `Effect` block | refused | refused | refused | ambiguous | refused |
| 16. `Effect` step in a block whose last line is a `Result`, annotated `Result` | refused | refused | refused | refused | ok |
| 17. `Result` step in a block of a user-defined type `Parser` | refused | refused | refused | ambiguous | refused |
| 18. the same, with `instance Lift Result Parser` declared | refused | refused | ok (`Parser`) | ambiguous | refused |
| 19. hover on the `Result` step of program 1 | refused | ok | ok | ambiguous | ok |
| 20. a `Result` annotated closed, in a block that fails another way | refused | refused | refused | ambiguous | refused |
| 21. the same, written `fromResult(...)` | refused | refused | refused | ambiguous | refused |

"Ambiguous" means the checker finished with a lift whose block type nothing determines, for example
program 8 under C: `Seq m, Lift Result<Int, [BadRow, ..]> m<Int> => m<Int>`. A real checker would have to
refuse it, pick a default, or carry the constraint.

Rows 15, 20 and 21 are refused under every option, as they should be: a `List` is not a failing step, and
a closed annotation cannot be sequenced with a step that adds a failure case (ADR 0010's existing
consequence, unchanged by lifting).

### Option A: an explicit lifting function

```text
path <- List.drop(2, args) |> List.head |> Result.fromOption(NoPath) |> Effect.fromResult
```

`Effect.fromResult : Result<a, e> -> Effect<a, e, s>` and `Effect.fromOption : failure -> Option<a> -> Effect<a, [failure, ..], s>`
are ordinary library functions. A variant skips `Result` altogether: `|> Effect.fromOption(NoPath)`.

- **Optimises:** nothing new in the checker. Unification stays ADR 0010's, types stay principal, and a
  function that abstracts over a step keeps working (programs 2 and 21 behave like any other call).
- **Costs:** ADR 0006's sentence becomes false as written and needs amending to "with one function call".
  A forgotten call gives the message above, which names two types and not the remedy.
- **How the cost could be paid:** the checker knows both types when it reports the mismatch, so the
  error-message corpus can carry a targeted message: "this step is a `Result` and the block is an
  `Effect`; write `Effect.fromResult(...)`", with the edit offered as a fix. A step marker
  (`path <- try ...`, Rust's `?`, Arrow's `.bind()`) is the same option with syntax in place of a name.
- **User-defined sequencing types:** each ships its own function (`Parser.fromResult`), or one function
  from a type class picks the target, as `liftEither` does in Haskell and PureScript. That function is
  explicit at each step, so it does not make block types ambiguous the way option C does.
- **Who does it:** ZIO (`ZIO.fromEither`, `ZIO.fromOption`), Effect 4 (`Effect.fromResult`,
  `Effect.fromOption`, after removing option D's subtyping), Haskell (`liftEither`, `except`), PureScript
  (`liftEither`, `liftMaybe`), cats (`liftTo`, `EitherT.fromEither`), Koka (`untry`, `unjust`), Kotlin
  Arrow (`.bind()`), Rust (`?`, which is a marker and refuses an `Option` in a `Result` function).

### Option B: the checker lifts a step it knows is a `Result` or `Option`

```text
path <- List.drop(2, args) |> List.head |> Result.fromOption(NoPath)
```

Rule as built: infer every step of the block; if any step or the last line is known to be an `Effect`, the
block is an `Effect`, and each step known to be a `Result` joins with its failure cases merged into the
block's. An `Option` step joins with a built-in failure case (`NoValue` here; the name is a placeholder).
A block with no `Effect` step is checked by the plain rule, so a block of `Result` steps is still a
`Result` (program 8).

- **Optimises:** ADR 0006's sentence holds as written, and the line counter is accepted unchanged
  (programs 1, 3, 4, 5, 6, 9, 14).
- **Costs:**
  - The rule looks at what is known when the block is checked. A step that is a parameter is taken to be
    an `Effect`, so `(r) -> { x <- r; t <- File.read(x); print(t) }` is refused when given a `Result`
    (programs 12, 13), and a generic helper over any sequencing type cannot be given a `Result` and an
    `Effect` (programs 10, 11). Moving a step out into a function can turn an accepted program into a
    refused one. Unification itself is unchanged; what is lost is that a block is only sugar for `bind`.
  - An annotation outside the block is not used: program 16 is refused, with a message about the
    annotation and not about the step.
  - Hover on the lifted step shows the block's failure cases inside the step's type:
    `Result<Text, [NoPath, NotFound, ..]>` (program 19). ADR 0010's hover rule already exists for this.
  - The sequencing syntax has a rule that names three types. ADR 0006 turned down Rust's automatic
    conversion partly because "the sequencing syntax stops being general".
  - Lifting an `Option` needs a failure case nobody wrote.
- **How the costs could be paid:** refuse the programs the rule cannot see with option A's targeted
  message, so the fallback is one function call; check a block against its annotation first when there is
  one; give `Option` no implicit lift, so `Result.fromOption(NoPath)` stays the way to name the case.
- **User-defined sequencing types:** none (programs 17, 18). The rule is about `Effect`. Extending it to
  "any type with a declared conversion" is option C.
- **Who does it:** no language was found whose checker inserts the conversion without an instance or an
  overload behind it. Lean 4 is the nearest and is option C.

### Option C: a type class for "can be lifted into"

```text
path <- List.drop(2, args) |> List.head |> Result.fromOption(NoPath)
```

`class Lift n m { lift : n<a> -> m<a> }`, with every type lifting into itself and
`instance Lift Result<_, e> Effect<_, e, s>`. A block is sugar for `bind(lift(step), ...)` on every step.
Two variants were run: the last line fixes the block's type, or the last line is lifted as well.

- **Optimises:** one mechanism for every sequencing type, and abstraction survives where the last line
  fixes the type: programs 12 and 13 are accepted, and a user-defined `Parser` accepts a `Result` step
  once its instance is declared (program 18).
- **Costs:**
  - A block that ends in `pure` has no determined type. A block of `Result` steps only is no longer a
    `Result` but `Lift Result m => m<Int>` (program 8), and it stays undetermined even when used as a
    step of an `Effect` block (program 9), because the type in the middle appears in no argument.
    Five of the 21 programs end ambiguous; with the last line lifted too, 19 of 21 do.
  - The direction is fixed by the last line, so a `Result` on the last line of an `Effect` block is
    refused (program 5), with "there is no Lift instance from Effect to Result".
  - Every inferred type of a function containing a block carries `Lift` constraints.
  - It needs type classes with two parameters, which ADR 0010 lists as not built, and a rule for
    instances that overlap with "every type lifts into itself".
- **How the costs could be paid:** a defaulting rule ("if every step of a block has one type, the block
  has that type"), which was not built and makes adding an instance able to change inference elsewhere;
  or a functional dependency from step type to block type, which forbids a `Result` lifting into two
  types and so removes the user-defined case that motivates the option; or option E, which names the
  block's type (program 7 is then accepted). Lean 4 pays it differently: a `do` block there is checked
  against a type expected from outside, which Pynkie's fully inferred applications (ADR 0003) do not have.
- **User-defined sequencing types:** yes, by declaring an instance. The checker here only passes the
  value type across for a user's pair; where a `Result`'s failure cases go in a `Parser` was not modelled.
- **Who does it:** Lean 4 (lifts inserted automatically, driven by `MonadLift`). No complaint about its
  inference was found in the official material read; a short search is not evidence of absence.

### Option D: `Result<a, e>` is `Effect<a, e, s>` for any services

```text
path <- List.drop(2, args) |> List.head |> Result.fromOption(NoPath)
```

There is one type. A pure function that can fail returns an effect that needs no service, and since ADR
0006 makes every library effect open in its services, it unifies with any block.

- **Optimises:** nothing new at all. Every program that should pass does, by ADR 0010's ordinary
  unification, including the generic helper and the parameter cases (10 to 13) that no other option
  passes in full. Types stay principal.
- **Costs:**
  - A failing computation is no longer data. `match parseRow(s) { Ok(n) -> ..; Err(e) -> .. }` in pure
    code needs something to run the effect, and nothing in a three-part `Effect` says it does no foreign
    work: a foreign function returns an `Effect` with no service (ADR 0005).
  - An annotation `Result<Int, [BadRow, ..]>` is accepted on a block that reads a file (program 16), so
    the name stops meaning "pure".
  - `Option` is not covered (program 14), so `List.head` still needs a conversion.
  - An exported `Result` is an exported `Effect`, which ADR 0005 compiles to a function returning a
    `Promise`. A TypeScript caller of a pure parser gets a `Promise`.
  - A `List<Result<..>>` is a list of effects, with no equality and no printing.
- **How the costs could be paid:** give foreign work a built-in service, so "no services" does mean pure
  and `Effect.toOutcome : Effect<a, e, {}> -> Outcome<a, e>` can run it without leaving pure code. That
  brings back a second type (`Outcome`) and a conversion, pointing the other way: explicit from effect to
  data, never from data to effect. ADR 0005's synchronous export marker would cover the `Promise`.
- **User-defined sequencing types:** not applicable; they cannot be made to be `Effect` (program 17).
- **Who does it:** Effect 3 documents `Either` and `Option` as subtypes of `Effect`; Effect 4 removed the
  subtyping and its migration note says it could cause subtle bugs (its example is `Ref`, not inference).
  Koka has no value type to lift: failing is the `exn` effect, and `error<a>` data converts explicitly.

### Option E: the block names its type

```text
fn run(args) = do Effect {
  path <- List.drop(2, args) |> List.head |> Result.fromOption(NoPath)
  ...
```

Not a rule of its own: it is what makes B or C decidable without looking at the steps. An unnamed `do`
stays ADR 0010's generic block.

- **Optimises:** the block's type is known before its steps. Under B the rule no longer depends on
  finding an `Effect` step, and under C the ambiguity goes (program 7 under both).
- **Costs:** two block forms to teach, and to keep the same in Paren and Curry (ADR 0008). A step that is
  a parameter is still taken to be an `Effect` under B.
- **How the cost could be paid:** `main` and any block under `handle` or `provide` are already known to
  be `Effect` blocks (ADR 0010), so the name could be implied there and written only elsewhere.
- **User-defined sequencing types:** yes with C's instances, no with B's rule.
- **Who does it:** F# (the builder names the block, `task { }`, and its `Bind`/`Source` overloads decide
  what a step may be), Effect-TS (`Effect.gen`), Kotlin Arrow (`either { }`).

### Not laid out

- **Subtyping** (`Result` is a subtype of `Effect`): Pynkie has no subtyping (ADR 0003). Its effect on
  programs is option B's.
- **A graded or indexed `bind`:** ADR 0010 compared it on paper and turned it down for `Option` and `List`.

### Summary

| | A explicit function | B implicit | C type class | D one type | E named block (with B or C) |
|---|---|---|---|---|---|
| Line counter step as written in the slice inventory | needs one call | accepted | accepted | accepted | accepted |
| ADR 0006's "straight into" | amended | holds | holds | holds | holds |
| ADR 0010's unification unchanged | yes | yes | yes | yes | yes |
| A block is only sugar for `bind` | yes | no | yes, of `bind(lift(..))` | yes | no (B) / yes (C) |
| Abstracting over a step still works (programs 10 to 13) | yes | no | partly: 12, 13 | yes | as B or C |
| A block of `Result` steps is a `Result` (program 8) | yes | yes | undetermined | no, an `Effect` | yes when named |
| New type-system feature | none | a block rule | two-parameter type classes, ambiguity rule | none | none (B) / as C |
| `Option` steps | `Effect.fromOption(case)` | built-in failure case | by instance | not covered | as B or C |
| User-defined sequencing types | their own function | no | yes, by instance | no | as B or C |
| `Result` stays inspectable data | yes | yes | yes | no | yes |
| Programs of 21 accepted / refused / ambiguous | 2 written this way: 1 accepted, 1 refused as it should be | 11 / 10 / 0 | 10 / 6 / 5 | 15 / 6 / 0 | program 7 accepted |

The first row of counts for A is not comparable with the others: under A every program is written with
the call, and then all of them type as they do under D, except that `Result` blocks stay `Result`.

## Decision 2: the loop operation

ADR 0005 and ADR 0013 require a stack-safe loop as an operation of the sequencing type class. ADR 0010
lists `pure` and `bind`. Three things are open: its signature, where it lives, and what an instance
author writes.

### 2a. Signature

| | Signature | Optimises | Costs | Who |
|---|---|---|---|---|
| A | `loop : (a -> m<Step<a, b>>) -> a -> m<b>`, with `type Step<a, b> = Loop(a) \| Done(b)` | The usual shape; the function comes first and the start value last, as ADR 0008's "data last" asks. The step type says what each case means. | One more built-in sum type, which ADR 0012 does not list. | PureScript `tailRecM` and `Step` |
| B | The same with the start value first: `loop : a -> (a -> m<Step<a, b>>) -> m<b>` | Reads as "from this state, repeat". | Against ADR 0008's parameter order. | Elm's `Parser.loop`, cats (`tailRecM(a)(f)`), fp-ts `chainRec(a, f)` |
| C | An existing two-case type as the step: `(a -> m<Result<b, a>>) -> a -> m<b>` | No new type. | "Failure means go round again" reads backwards, and ADR 0006 keeps failure positions for sets of failure cases. | cats and fp-ts (`Either`), Haskell `extra`'s `loopM` |
| D | The step is two functions: `((a -> c), (b -> c), a) -> m<c>` | No step type in the interface. | To stop a step building a `c` any other way, `c` must be quantified inside the argument, which is a higher-rank type (ADR 0003's one annotated case). | Fantasy Land `chainRec` |
| E | No operation: a law that `bind` runs in constant stack | Nothing for a user to call, and nothing for the compiler to rewrite onto. | Every instance must be a description run by a loop, so `Option` and `List` cannot be plain data matched directly. It contradicts ADRs 0005 and 0013, which say "operation". | cats `StackSafeMonad`; `Aff`'s instance is this |

Part B built option A and ran it. Its rewrite needs only that the operation exists and obeys the law in
[The laws](#the-laws-that-make-the-rewrite-valid); it would work the same over B, C or D.

One point bears on E. ADR 0013's twins already make recursion through `bind` safe in depth for any type
whose `bind` is compiled Pynkie code: the frames go to the heap stack. What the loop adds for such a type
is constant space, where twins use memory in proportion to depth. This is an inference from ADR 0013;
twins are not built here.

### 2b. Where it lives

| | Where | Optimises | Costs | Who |
|---|---|---|---|---|
| A | A member of the sequencing type class, no default | What ADRs 0005 and 0013 say. A function generic over any sequencing type may recurse with no extra constraint, so the compiler's rewrite (Part B) never changes a type. | Every instance author writes it, including for types nobody loops over. | cats (`FlatMap`, since 0.7.0) |
| B | A member with a default written with `bind`: `loop(f, a) = bind(f(a), s -> match s { Loop(a2) -> loop(f, a2); Done(b) -> pure(b) })` | An instance needs only `pure` and `bind`. The default is correct for every lawful instance. | The default runs in constant stack only where `bind` does. Under ADR 0013 it would be safe in depth through twins but not constant in space, and nothing tells the author which they got. | cats `StackSafeMonad`; PureScript `Aff` writes the same by hand |
| C | A subclass: `class Seq m => SeqRec m { loop }` | A type can be a sequencing type without a loop. | With Part B's rewrite, a generic function gains a `SeqRec m` constraint when its body becomes recursive, though nobody wrote `loop`. Types without the instance fall to ADR 0013's fallback. | PureScript `MonadRec`, fp-ts `ChainRec` |

How B's cost could be paid: the instance declares whether its `bind` is already stack-safe (for `Effect`
it is), and the compiler uses that both to accept the default and to skip the rewrite for that instance.
Part B measured why that matters: on the interpreted `Effect`, rewriting costs 74 ns a step against 34 as
written and buys nothing, since as written already finishes a million steps.

### 2c. What an instance author writes

Pynkie has no loop statement, so the author writes a tail-recursive function and ADR 0005's tail-call
removal makes it a loop. That recursion is not through `bind`, so Part B's rewrite leaves it alone (its
rule for this is in `rewrite.mjs`). The bodies below are the ones `loop-run.mjs` runs, transcribed from
its JavaScript; the syntax is a guess.

```text
instance Seq Option<_> {
  loop(f, a) = match f(a) {
    None          -> None
    Some(Loop(a2)) -> loop(f, a2)
    Some(Done(b))  -> Some(b)
  }
}

instance Seq Result<_, e> {
  loop(f, a) = match f(a) {
    Err(e)        -> Err(e)
    Ok(Loop(a2))  -> loop(f, a2)
    Ok(Done(b))   -> Ok(b)
  }
}

instance Seq List<_> {
  // a work list, in the order bind would visit; `out` is built reversed
  loop(f, a) = go([Loop(a)], [])
  fn go(todo, out) = match todo {
    []                 -> List.reverse(out)
    [Done(b), ..rest]  -> go(rest, [b, ..out])
    [Loop(a2), ..rest] -> go(List.append(f(a2), rest), out)
  }
}

instance Seq Effect<_, failures, services> {
  // bind is run by the runtime's loop, so the defining equation is already stack-safe
  loop(f, a) = bind(f(a), s -> match s { Loop(a2) -> loop(f, a2); Done(b) -> pure(b) })
}

// a user-defined type: State<a> = s -> (a, s)
instance Seq State<_> {
  loop(f, a) = s -> go(f, a, s)
  fn go(f, a, s) = match f(a)(s) {
    (Loop(a2), s2) -> go(f, a2, s2)
    (Done(b), s2)  -> (b, s2)
  }
}
```

- `Option`, `Result` and `State` are one tail-recursive `match` each. PureScript writes `Maybe` and
  `Either` the same way, with a pure `tailRec`.
- `List` is the hard one: the author must keep a work list and get the order right. cats does it with an
  explicit stack of lists; PureScript's package has no `List` or `Array` instance at all.
- `Effect` is the default of option 2b-B.
- The author owes one law beyond the three usual ones: the loop must equal its defining equation. Part B
  shows what happens when it does not (`FirstOnly`). cats ships this as a law test,
  `tailRecMConsistentFlatMap`, with a second test that runs 50,000 turns. Pynkie could ship the same
  check as a library function an instance author calls from a test.
- Haskell has none of this: GHC's stack lives on the heap and grows to 80% of memory by default, so
  recursion through `>>=` is written directly. That is ADR 0013's promise, reached by the runtime.

---

# Part B: compiling recursion onto the loop (issue 49)

**Question.** Can the compiler put a recursive effectful definition onto the loop by itself, for any
instance of the sequencing type class including user-defined ones?

**Answer: yes, with limits.**

- **Yes** for recursion through `bind` where every recursive call is in tail position, including mutual
  recursion, on every lawful instance tried: `Option`, `Result`, `List`, an interpreted `Effect`, and two
  user-defined types (`State`, and `Thunk`, an effect type written as plain closures). One compiled
  program takes the instance as a dictionary, so nothing about the instance is known at compile time.
- **Yes, at a cost,** for a recursive call that is the first argument of `bind` (work remains after it
  returns): the rewrite keeps what remains as a list of closures in the loop's state.
- **No** for recursion under `handle`, for a recursive call passed as an argument to another function,
  and for depth that does not come from recursion at all. These are left as written and need ADR 0013's
  twins or the `Effect` runtime.
- **Not valid** for an instance that breaks a law: the rewritten program gives a different result, and
  the compiler cannot tell.

So ADR 0013's fallback ("users of user-defined sequencing types call the loop themselves") is not needed
for the cases the rewrite covers. It is still what a user has if their instance is unlawful, which is
their defect either way.

## The prototype

[`rewrite.mjs`](rewrite.mjs) compiles a small expression language (calls, `if`, `let`, `bind`, `pure`,
`handle`) to JavaScript closures with the type class passed as a dictionary `$m = { pure, bind, loop }`,
in three modes:

- **direct:** every definition as written.
- **loop:** a recursive group whose recursive calls are all in tail position becomes one `loop` call.
- **stack:** the same, and a recursive call that is the whole first argument of `bind` is allowed.

A group that fits neither is compiled as written and the reason is reported.

### The rewrite

For a recursive group, the state of the loop is "which function, with which arguments". An expression
`e : m<b>` in tail position of a definition becomes `T(e) : m<Step<state, b>>`:

| `e` | `T(e)` |
|---|---|
| a call `g(args)` of the group | `pure(Loop(g, args))` |
| `bind(e1, x -> rest)`, `e1` not mentioning the group | `bind(e1, x -> T(rest))` |
| `if c then e1 else e2`, `let x = v; e1` | the same, with `T` on the branches or body |
| anything not mentioning the group | `bind(e, r -> pure(Done(r)))` |
| `bind(g(args), r -> rest)` (stack mode only) | `pure(Loop(g, args, push(r -> T(rest))))` |

and each definition becomes `g(params) = loop(step, (g, params))`. In stack mode the state also carries
the list of pushed closures; a finished value is handed to the closure on top, or ends the loop with
`Done` when the list is empty.

Before and after, for `count`:

```text
count(n, acc) = { x <- step(n); if eq(x, 0) then pure(acc) else count(sub(x, 1), add(acc, x)) }
```

```js
// direct
const count = (n, acc) => $m.bind(step(n), (x) => (eq(x, 0) ? $m.pure(acc) : count(sub(x, 1), add(acc, x))));

// loop
const $step0 = (st) => {
  switch (st.t) {
    case 0: { const [n, acc] = st.a; return $m.bind(step(n), (x) => (eq(x, 0) ? $m.bind($m.pure(acc), $done) : $m.pure(Loop({ t: 0, a: [sub(x, 1), add(acc, x)] })))); }
  }
};
const count = (n, acc) => $m.loop($step0, { t: 0, a: [n, acc] });
```

The output is not tidied: `$m.bind($m.pure(acc), $done)` is `$m.pure(Done(acc))` by left identity.

### The laws that make the rewrite valid

1. **Left identity:** `bind(pure(a), f) = f(a)`.
2. **Right identity:** `bind(m, pure) = m`.
3. **Associativity:** `bind(bind(m, f), g) = bind(m, x -> bind(f(x), g))`.
4. **The loop law:** `loop(f, a) = bind(f(a), s -> match s { Loop(a2) -> loop(f, a2); Done(b) -> pure(b) })`.

Sketch, on paper. Write `k` for `s -> match s { Loop(g, args) -> g(args); Done(b) -> pure(b) }`, where
`g` is the original definition. Then `bind(T(e), k) = e` for every row of the table: the first row by law
1; the second by law 3; the third because `if` and `let` are evaluated before `bind` either way; the
fourth by law 3, then law 1, then law 2. So the original `g(args)` equals `bind(step(g, args), k)`, which
is the equation law 4 says `loop(step, (g, args))` satisfies. Stack mode uses the same four laws.

The test agrees on which laws matter: `Counted` breaks law 1 and `FirstOnly` breaks law 4, and both give
different results once rewritten.

## Results

From `node loop-run.mjs --time`. Node 24.21.0, Apple M3 Pro.

### What each mode did

| Definition | loop mode | stack mode |
|---|---|---|
| `count(n, acc)`: tail recursion through `bind` | rewritten | rewritten |
| `find(n, bad)`: the same, giving up part way | rewritten | rewritten |
| `two(n)`: two `bind`s and a `let` before the call | rewritten | rewritten |
| `even(n)`, `odd(n)`: mutual recursion | rewritten, as one loop | rewritten |
| `bits(n)`: a step with two answers | rewritten | rewritten |
| `sum(n) = if eq(n, 0) then pure(0) else { r <- sum(sub(n, 1)); x <- step(n); pure(add(r, x)) }` | left as written: the recursive call is the first argument of `bind` | rewritten |
| `tree(n)`: two such calls | left as written, same reason | rewritten |
| `retry(n) = { x <- step(n); if eq(x, 0) then stop(0) else retry(sub(x, 1)) } handle { e -> pure(add(e, 1)) }` | left as written: the recursive call is inside `handle` | left as written |
| `pairs(n) = if eq(n, 0) then pure(0) else both(step(n), pairs(sub(n, 1)))` | left as written: the recursive call is an argument of `both` | left as written |

### Shallow input: the same results

Every program at every `n` from 0 to 12 (0 to 6 for `bits` and `tree`, 0 to 8 for `retry`), rewritten
against as written.

| Instance | calls compared | loop mode | stack mode |
|---|---|---|---|
| `Option` | 131 | all the same | all the same |
| `Result` | 131 | all the same | all the same |
| `List` | 131 | all the same | all the same |
| `Effect` | 140 | all the same | all the same |
| `Thunk` (user-defined) | 140 | all the same | all the same |
| `State` (user-defined) | 131 | all the same | all the same |
| `Counted` (breaks law 1) | 131 | 98 differ; `count(0, 0)` has 1 bind as written, 3 rewritten | 118 differ |
| `FirstOnly` (breaks law 4) | 131 | 7 differ; `bits(0)` is `[0, 100]` as written, `[0]` rewritten | 14 differ |

### Deep input: a million steps

Where a run finishes, its value is checked against the closed form (for `count`, 500,000,500,000 and a
million and one ticks).

| Program | Instance | as written | loop mode | stack mode |
|---|---|---|---|---|
| `count`, `find`, `even` | `Option`, `Result`, `List`, `Thunk`, `State` | **stack overflow** | finishes | finishes |
| `count`, `find`, `even` | `Effect` | finishes | finishes | finishes |
| `sum` | all six | **stack overflow** | **stack overflow** (left as written) | finishes |
| `pairs` | all six | **stack overflow** | **stack overflow** (left as written) | **stack overflow** (left as written) |
| `retry` | `Effect` | finishes | finishes (left as written) | finishes (left as written) |
| `retry` | `Thunk` | **stack overflow** | **stack overflow** (left as written) | **stack overflow** (left as written) |

Two things the task's wording did not expect:

- **The interpreted `Effect` does not overflow as written.** Its `bind` builds a description and one
  runtime loop runs it, so recursion in tail position through `bind` is already safe, and so is recursion
  under `handle`. For `Effect` the rewrite is needed only for `sum`, where the overflow is in building
  the description. `Thunk` is in the tables to show an effect type for which the rewrite does matter.
- **`Thunk` under `handle`** is not a Pynkie program: `handle` is a language form on `Effect` only (ADR
  0010). The row stands for a user-defined type's own "catch" function, which is the `pairs` case.

### Outside the rewrite: depth with no recursion through `bind`

A chain nested a million deep on the left, `bind(bind(bind(pure(0), inc), inc), ...)`, built by an
ordinary loop and then run:

| Instance | running it |
|---|---|
| `Option`, `Result`, `List`, `Effect` | finishes |
| `Thunk`, `State` | **stack overflow** |

There is nothing here to rewrite. A type that is a function overflows when the chain is run.

### Rough cost

`count(1000, 0)`, nanoseconds per step, best of 7 rounds of 2,000 calls, one run on a machine other
sessions were using.

| Instance | as written | loop mode | stack mode |
|---|---|---|---|
| `Option` | 24.5 | 36.0 | 36.9 |
| `Result` | 24.8 | 35.7 | 37.4 |
| `List` | 45.6 | 56.2 | 57.5 |
| `Effect` | 34.2 | 74.1 | 75.6 |
| `Thunk` | 29.9 | 51.1 | 53.3 |
| `State` | 42.2 | 70.3 | 74.3 |

## Limits, and what the compiler should do at each

| Case | What happens | What the compiler could do |
|---|---|---|
| A recursive call is the first argument of `bind` (`sum`, `tree`) | Loop mode leaves it; stack mode rewrites it and it finishes a million deep on all six instances. | Use stack mode. Its costs: memory in proportion to depth, as with twins; the closures in the state have different types at each call site, so the rewrite belongs after type checking, in the untyped middle stage; and it is a second place frames live besides ADR 0013's one heap stack per fiber. |
| Recursion under `handle` (`retry`) | Not rewritten: each level installs a handler, and `handle` is not an operation of the type class. | Nothing. It is an `Effect` program by ADR 0010, and the `Effect` runtime keeps handlers on its own heap stack; the interpreted `Effect` here finishes a million deep as written. |
| A recursive call as an argument of another function (`pairs`) | Not rewritten: the call is evaluated before `both` runs, so this is ordinary non-tail recursion that happens to build a sequencing value. | ADR 0013's twins. Inlining `both` first would turn `pairs` into the `sum` case, and a release build could do that; the two build modes must then still agree (ADR 0005), which they do as long as twins catch what inlining misses. |
| Depth with no recursion (the left-nested chain) | Nothing to rewrite; function-shaped types overflow. | Twins, since a user-defined type's `bind` is compiled Pynkie code. |
| An instance that breaks a law (`Counted`, `FirstOnly`) | The rewritten program gives a different result. | The compiler cannot detect it. It can keep both build modes on the same rewrite, so a program never differs between development and release; state the four laws as the instance author's obligation; and ship the law check of section 2c. |
| Cost while shallow, 1.2 to 2.2 times as written | Every step allocates a `Step` and passes through one more `bind`. | Three ways, none built: where the instance is known, inline its `loop` so the step becomes a plain loop; where the instance declares its `bind` stack-safe (`Effect`), do not rewrite at all; or run as written until ADR 0013's depth limit and only then switch, as twins do. |
| Plain tail calls with no `bind` | Left alone on purpose: `rewrite.mjs` refuses a group none of whose recursive calls is reached through `bind`. | ADR 0005's tail-call removal. This rule is also what keeps an instance's own `loop` from being rewritten onto itself. |

## Not verified

- The validity argument is a paper sketch plus tests on six lawful and two unlawful instances; nothing is
  mechanised.
- Twins (ADR 0013) are not built here. Every "left as written" row that overflows in this prototype is
  claimed safe only on ADR 0013's word.
- The prototype is untyped. That the rewritten step type-checks in loop mode (`state` is a sum of
  argument tuples) is argued, not run through the checker; stack mode's state is known not to be typable
  without existential types.
- Names in `rewrite.mjs` are assumed not to be shadowed, and recursive groups are given to it by hand.
- Timings are one run on a shared machine.
- Part A's type class option is modelled as a table of allowed pairs with one rule per pair, not as a
  general multi-parameter type class; the user-defined pair passes only the value type across.
- Option D's "built-in service for foreign work" and option C's defaulting rule are described, not built.

## Sabotage checks

Each new test was broken once to see it fail, then restored.

| Change | Result |
|---|---|
| `rewrite.mjs`: a recursive tail call emits `Done` in place of `Loop` | `loop-run.mjs`: 55 checks failed |
| `loop-run.mjs`: `Option`'s `loop` returns after one turn | 9 checks failed |
| checker: the implicit lift of a `Result` step switched off | `lift-programs.mjs`: 95 of 105 as recorded |
| checker: the table of `Lift` instances ignored | 100 of 105 as recorded |
