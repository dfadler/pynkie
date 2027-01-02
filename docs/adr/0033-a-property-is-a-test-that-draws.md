# A property is a test that draws, and the names in the `Test` module

A property test is not a second kind of declaration. It is a `test` whose body draws values with `Test.draw(gen)`, and the runner runs such a test many times and shrinks the draws of a failing run (ADR 0025). An assertion is an effect that fails, written so the value under test is piped in last: `actual |> Test.equal(expected)`. We chose drawing in the body because a test is already an effect (ADR 0032), so a draw is one more step; because the record of choices shrinks draws that depend on earlier results, which is the case the other designs handle worst; and because the model-based runner then becomes an ordinary library function.

This fills in what ADRs 0025 and 0032 left to the test library. It amends ADR 0032's "a test provides every service its body needs" with one exception, `Test.Draw`, and it changes two spellings in ADR 0025: `chain` becomes `flatMap`, and a counterexample is printed with `Debug`.

## Decisions

### Modules

- **Two modules,** `Test` (assertions, drawing, the model runner) and `Test.Gen` (generators), ship with the compiler. Neither is in scope without an import, and both are ordinary Pynkie over the core (ADR 0021: no private capability).
- **`Gen<a>`** is the generator type and `Arbitrary<a>` is the type class that holds a type's default generator. The class has one member, `arbitrary`, a `Gen<a>`. `Gen` is the name typed most, and TypeScript's `Generator` already means something else.
- **`Arbitrary` is derivable** on request, as ADR 0007 says: `derive Arbitrary for Colour`. It joins the classes the compiler derives itself. An instance written or derived in a test file exists only in the test build (ADR 0024).

### Assertions

- **An assertion is an effect** of type `Effect<Unit, Test.Failed, s>`. `Test.Failed` carries the assertion's name, the expected and actual values as `Debug` text, and any context. The first failed assertion ends the test, as any failure does.
- **The expected value comes first and the value under test last** (ADR 0029: data comes last), so the pipe reads the way `expect(actual).toEqual(expected)` does. There is no `expect`, because there are no methods to chain; `expect(` in a test file is an error that names the pipe form (ADR 0017).
- **Names follow Jest's matchers** with `toBe` dropped, except where a Pynkie name already exists:

| Function | Passes when |
|---|---|
| `Test.equal(expected, actual)` | the two are equal by `Eq` |
| `Test.notEqual(unexpected, actual)` | they are not |
| `Test.lessThan(bound, actual)`, `lessThanOrEqual`, `greaterThan`, `greaterThanOrEqual` | `Ord` says so |
| `Test.closeTo(tolerance, expected, actual)` | two floats differ by no more than the tolerance |
| `Test.includes(item, list)` | the list holds the item (`List.includes`, not Jest's `toContain`) |
| `Test.assert(condition)` | the `Bool` is true |
| `Test.fail(message)` | never |
| `Test.failsWith(failure, effect)` | the effect ends in that failure case, by `Eq` |
| `Test.fails(effect)` | the effect ends in any failure case |
| `Test.crashes(effect)` | the effect crashes; yields the crash's message |

- **What a failure shows:** the source line of the assertion, taken from the failure's trace (ADR 0014); expected and actual as `Debug` text; and a diff of the two when both span lines. `Test.assert` has no operands to show, which is the reason the comparison functions exist.
- **Context:** `Test.context(text, effect)` adds a line to any failure inside the effect. `Test.all(effects)` runs every effect in the list and fails with all their failures, for a test that should report more than the first.

### Properties

- **Drawing:** `Test.draw(gen)` is a step that yields a value from a `Gen<a>`. `Test.draw(arbitrary)` uses the type's `Arbitrary` instance, with the type fixed by how the value is used, or by `@` when nothing fixes it (ADR 0008).
- **`Test.Draw` is a service the runner provides.** It is the one service a test may leave unprovided. Its functions are the typed choices and span marks of ADR 0025's record, and `Test.draw` is the only caller a test needs.
- **A test whose effect needs `Test.Draw` is a property test.** The runner runs it once per case, each from the start, so every case builds its own fakes. A test that needs no `Draw` runs once. `pynkie test` reports which kind each test is, from its type.
- **A property may use any service,** since it is a test and provides them itself. Shrinking runs the body again on each smaller record, so the body must give the same result for the same record. When a failing record passes on a second run, the runner reports the test as not reproducible, with a stable code, and does not shrink it.
- **`Test.pre(condition)`** discards the case when the condition is false, as fast-check's `fc.pre` does. Discards count against ADR 0025's bound for `filter`.
- **Pinned examples:** `Gen.withExamples(values, gen)` makes the first cases of a run take the listed values for that draw, in order and unshrunk. This is ADR 0025's durable form of a failure. A failure prints each draw as `Debug` text that can be pasted into the list.
- **What a failing property shows:** the seed and the shrunk record (ADR 0025), then each draw in order with its value, then the assertion's own report.
- **Coverage of cases:** `Test.cover(percent, label, condition)` fails the run when fewer than that share of cases met the condition, and the report gives the share for each label. This catches a generator that rarely produces the interesting case.

### Generators

- **Combinators:** `Gen.map`, `Gen.filter` and `Gen.flatMap`, with the generator last. `Gen` has `Mappable` and `Seq` instances, so `<-` works. ADR 0025 wrote `chain`; every other type in the library spells it `flatMap` (ADR 0029: an earlier Pynkie decision wins), and `Gen.chain` is an error that names it.
- **Basic generators** take the Pynkie type's name, not fast-check's: `Gen.int`, `Gen.intBetween(min, max)`, `Gen.float`, `Gen.floatBetween(min, max)`, `Gen.bool`, `Gen.char`, `Gen.string`, `Gen.stringOf(charGen)`, `Gen.bytes`.
- **Containers:** `Gen.list(gen)`, `Gen.listBetween(min, max, gen)`, `Gen.option(gen)`, `Gen.result(failureGen, valueGen)`, `Gen.tuple(genA, genB)`. A record is built in a `do` block or derived.
- **Choosing:** `Gen.constant(value)`, `Gen.constantFrom(values)`, `Gen.oneOf(gens)` and `Gen.weighted(pairs)`, each drawing the selector first (ADR 0025).
- **Recursive types:** `Gen.recursive(leaf, smaller -> node)` builds a generator from a base case and a function that wraps a smaller one. The depth is a choice, so it shrinks, and no laziness is needed (ADR 0002).
- **Functions:** `Gen.func(resultGen)` gives a `Gen<a -> b>` where the argument has `Debug`. It is ADR 0025's finite table, keyed by a hash of the argument's `Debug` text. `Gen.func2` and `Gen.func3` take more parameters. The type-class design is not adopted: it needs a second derived class for every argument type, and ADR 0025 holds the compiler to one.
- **Outside a test:** `Gen.sample(seed, count, gen)` is a pure function that returns a list of values.
- **No attached shrinker.** A generator cannot carry a hand-written shrinking function, because it could produce a value the generator never does, which is what ADR 0025 rules out. A generator that shrinks badly is reshaped. `Gen.checkShrinking(gen)` is an effect a test calls, in the style of `Seq.checkLaws` (ADR 0029): it lowers sampled records and fails when a smaller record gives a value with longer `Debug` text.

### Exhaustive checking

- **The first cases enumerate** the tree of choices, shortest record first, before the runner switches to random records. Simple inputs are therefore tried first.
- **When the tree runs out within the budget,** every input the generators can produce has been tried, and the report says the test was checked exhaustively and how many cases that was. This needs nothing from the test's author, and it works for draws that depend on earlier ones.

### Model-based tests

- **`Test.modelRun(machine)`** draws a sequence of commands and runs them one at a time against a model and the real thing. It is written with `Test.draw` and the sequencing class's `loop` (ADR 0022) and has no support in the runner.
- **Commands are a sum type the test declares,** so a failing sequence prints with its derived `Debug`.
- **The machine is a record of five fields:**
  - `model`: the starting model.
  - `real`: an effect that makes the starting real value.
  - `command: model -> Gen<cmd>`: generates only commands that are valid in that model state, which is ADR 0025's precondition check.
  - `next: (cmd, model) -> model`: the model after the command.
  - `run: (cmd, model, real) -> Effect<real, f, s>`: runs the command on the real value, checks it against the model as it was before the command, and yields the new real value.

## Example

```text
import Test
import Test.Gen

test "reversing twice changes nothing" = do {
  xs <- Test.draw(Gen.list(Gen.int))
  List.reverse(List.reverse(xs)) |> Test.equal(xs)
}

type Cmd { Push(value: Int), Pop }
derive Debug for Cmd

test "a stack behaves like a list" =
  Test.modelRun({
    model: [],
    real: pure(Stack.empty),
    command: model ->
      if (List.isEmpty(model)) Gen.map(n -> Push(n), Gen.int)
      else Gen.oneOf([Gen.map(n -> Push(n), Gen.int), Gen.constant(Pop)]),
    next: (cmd, model) -> match cmd {
      Push(value) -> [value, ...model]
      Pop -> List.rest(model)
    },
    run: (cmd, model, stack) -> match cmd {
      Push(value) -> pure(Stack.push(value, stack))
      Pop ->
        Stack.top(stack)
          |> Test.equal(List.first(model))
          |> Effect.map(done -> Stack.pop(stack))
    }
  })
```

## Considered Options

- **`Test.property(gen, value -> effect)`, fast-check's `fc.property`:** the form a fast-check user guesses first. A draw that depends on an effect's result cannot be written in it, the body sits one lambda deeper, and it would be a second way to write what `Test.draw` writes. fast-check's own `fc.gen()` is the drawing form.
- **A `property` declaration beside `test`:** a second statement and a second reserved word for what a service in the type already says.
- **`expect(actual).toEqual(expected)`:** needs method calls on a wrapper value, which Pynkie does not have.
- **`Test.assert` that reports the expression's source and its operands' values:** the best report, but the compiler would have to rewrite calls to one library function, which is a private capability (ADR 0021). The trace gives the source line without one. Not ruled out if call-site source becomes something any library can ask for.
- **Assertions that return a `Bool` or a `Result`:** each would need lifting before it is a step, and ADR 0032 already rejected `Bool`.
- **`Arbitrary<a>` as the type's name, as in fast-check:** then the class needs another name, and `derive Arbitrary for T` is the sentence worth keeping.
- **`chain`, as ADR 0025 drafted:** known to fast-check users, and the only `Seq` instance in the library with a different name for `flatMap`.
- **A `shrink` function attached to a generator:** rejected above.
- **Commands as a list of records with `check` and `run`, as in fast-check:** commands with different argument types cannot share a list without a type that hides them. One sum type is shorter and prints itself.
- **A separate mode or annotation for exhaustive checking:** the author would have to know the generator is finite. The runner can see it.

## Consequences

- `Test.Draw` appears in the inferred type of every helper that draws.
- A test file cannot derive `Arbitrary` for a type whose cases are private (ADR 0032). Its module derives it, or the test builds values through the module's `pub` functions, which keeps the type's invariants.
- Every shrink candidate runs the whole test body, fakes included. ADR 0025's caching by record applies only to a body with no other effects.
- A draw is reported by its order and value. Naming it by its source position depends on whether the development build's record of performed effects (ADR 0007) carries one, which no ADR says.
- ADR 0025 says a counterexample is printed as Pynkie source. Here it is `Debug` text. The two are the same only if a derived `Debug` instance prints valid source, which `Debug`'s own decision would have to require.
- `Gen.func` relies on equal arguments having equal `Debug` text. Derived instances do; a hand-written `Debug` that does not gives a generated function that is not a function.
- `Gen.checkShrinking` measures a value by the length of its `Debug` text, which is a rough measure.
- `Test.crashes` observes the crash with `Effect.outcome` (ADR 0042), which runs the effect in a child task.
- The signatures of `Test.fails` and `Test.failsWith` depend on how a function is written over any failure set, which is not confirmed here.
- How a type class member that is a value (`arbitrary`) is declared is not shown in ADR 0027.
- Names a fast-check user will not guess: `Gen.int` (not `integer`), `flatMap` (not `chain`), `oneOf` (not `oneof`). Each gets an error that names the fix.
- Nothing here was parsed, built or measured. Enumerating the choice tree before random cases is not prototyped.
- Not decided here: how many cases enumerate before random ones, and the other budgets (issue 107); concurrent model-based tests, which wait for tasks; generators for maps, sets and dates, which wait for those types; and the fields these reports add to the test event (ADR 0015).

Decided on 2026-12-31 on the session's recommendations. The project owner asked for them to be taken without a round of questions, and accepted ADR 0025, which this builds on, the same day. No option sheet was written; the options weighed are the ones listed above. Issue: [106](https://github.com/dfadler/pynkie/issues/106).
