# Key

Worked by hand. No compiler exists. The order of names inside a list of failure cases or services does not matter. An answer in either spelling of the same thing is right.

## Types of the codebase

| Name | Type |
|---|---|
| `label` (in `Label<Payment>`) | `Payment -> String` |
| `label` (in `Label<List<a>>`) | `List<a> -> String`, where `Label<a>` |
| `announce` | `a -> Effect<Unit, [], Console>`, where `Label<a>` (written in the source) |
| `positive` | `Int -> Option<Int>` |
| `checked` | `(String, Int) -> Result<Int, BadQuantity>` |
| `fee` | `Payment -> Int` |
| `lineCost` | `Line -> Effect<Int, [BadQuantity, UnknownItem], Stock>` |
| `refund` | does not type-check (task 5) |
| `quote` | `Line -> Effect<Int, UnknownItem, Stock>` |
| `pay` | `(Payment, Int) -> Effect<String, Declined, Bank>` |
| `place` | `(Line, Payment) -> Effect<String, [UnknownItem, OutOfStock, Declined], [Stock, Bank]>` |
| `checkout` | `(Line, Payment) -> Effect<Unit, [UnknownItem, Declined], [Stock, Bank, Console]>` |
| `sample` | `{ sku: String, quantity: Int }` |
| `trial` | `Effect<Unit, [UnknownItem, Declined], [Bank, Console]>` |

How each was worked out:

- **`checked`.** `BadQuantity` has a `String` field, so `sku` is a `String`. `positive(quantity)` is an `Option<Int>`. `Option.toResult` turns it into a `Result<Int, BadQuantity>`.
- **`lineCost`.** Its steps are a `Result<Int, BadQuantity>`, an `Effect<Int, UnknownItem, Stock>` and `pure`. One step is an `Effect`, so the block is an `Effect` and the `Result` step joins it with its failure case (ADR 0022). The failure cases and services are those of all steps together (ADRs 0006, 0010). `Stock.price(line)` makes `line` a `Line`.
- **`quote`.** `lineCost` with `BadQuantity` handled. A handled case leaves the type (ADR 0006). `UnknownItem` stays.
- **`pay`.** One call to `Bank.charge`. Its argument has the fields of `Charge`. `fee(payment)` makes `payment` a `Payment`, and `amount + ...` makes `amount` an `Int`.
- **`place`.** Steps: `quote` (`UnknownItem`, `Stock`), `Stock.take` (`OutOfStock`, `Stock`), `pay` (`Declined`, `Bank`), `pure`. `BadQuantity` is not there, because `quote` handled it.
- **`checkout`.** First step: `place` with `OutOfStock` handled, so `UnknownItem` and `Declined` remain, with `Stock` and `Bank`. Second step: `Console.log`, which adds `Console` and no failure case. The value is that of the last step, `Unit`.
- **`trial`.** `checkout` with `Stock` provided. A provided service leaves the type. `Bank` and `Console` stay, and so do both failure cases.

## Task 1

`(Line, Payment) -> Effect<Unit, [UnknownItem, Declined], [Stock, Bank, Console]>`

Likely wrong answers:

- `BadQuantity` in the failures. It is declared and `lineCost` can end in it, but `quote` handles it.
- `OutOfStock` in the failures. `place` can end in it, but the `handle` in `checkout` removes it.
- `Console` left out, or the value given as `String`. The last step is `Console.log`, so the value is `Unit` and `Console` is needed.

## Task 2

```text
fn buy(line, payment) = do {
  cost <- lineCost(line)
  pay(payment, cost)
}
```

```text
buy line payment = do {
  cost <- lineCost line
  pay payment cost
}
```

A last line of `receipt <- pay(...)` followed by `pure(receipt)` is as good.

A caller must handle `BadQuantity`, `UnknownItem` and `Declined`.

The type is `(Line, Payment) -> Effect<String, [BadQuantity, UnknownItem, Declined], [Stock, Bank]>`.

Likely wrong answers:

- `BadQuantity` left out. `buy` calls `lineCost`, not `quote`, so nothing has handled it.
- `OutOfStock` added. `buy` never calls `Stock.take`.
- `Declined` left out, or only `lineCost`'s two cases given.
- The arguments of `pay` in the wrong order: `pay(cost, payment)`.

## Task 3

```text
fn placeOrNone(line, payment) =
  place(line, payment) handle {
    UnknownItem(_) -> pure("none")
    OutOfStock(_) -> pure("none")
  }
```

```text
placeOrNone line payment =
  place line payment handle {
    UnknownItem _ -> pure "none"
    OutOfStock _ -> pure "none"
  }
```

Exactly two arms. A named field in place of `_` is as good.

Likely wrong answers:

- A third arm for `BadQuantity`. `place` cannot end in it, so the arm is an error (ADR 0014).
- An arm for `Declined` as well. The task says `Declined` must stay.
- Only one of the two arms, most likely `OutOfStock`, because `Stock.take` is in `place`'s own body and `UnknownItem` comes in through `quote`.

## Task 4

`trial` still needs `Bank` and `Console`.

```text
let ready = trial provide { Bank: fakeBank, Console: quietConsole }
```

```text
ready = trial provide { Bank: fakeBank, Console: quietConsole }
```

Two `provide` forms in a row are as good.

Likely wrong answers:

- `Stock` named or provided again. `trial` already provides it. Providing it again is not an error (ADR 0014 makes it a warning), but it is not "exactly those services".
- `Console` left out. It comes from the `Console.log` step in `checkout`.
- Only `Bank`, or all three, from reading the services off the declarations and not off `trial`.

## Task 5

The planted error: in `refund`, `checked(line.sku, line.quantity)` is a `Result<Int, BadQuantity>`, and the code multiplies it by `unit`, an `Int`. It has to be a step, so that the block takes the `Int` out of it. This is the only error in the codebase.

```text
fn refund(line, payment) = do {
  unit <- Stock.price(line)
  quantity <- checked(line.sku, line.quantity)
  pure(unit * quantity - fee(payment))
}
```

```text
refund line payment = do {
  unit <- Stock.price line
  quantity <- checked line.sku line.quantity
  pure (unit * quantity - fee payment)
}
```

The nested form is as good: `pure(unit * (<- checked(line.sku, line.quantity)) - fee(payment))`. So is the `checked` step placed first.

The corrected type is `(Line, Payment) -> Effect<Int, [UnknownItem, BadQuantity], Stock>`.

Likely wrong answers:

- `line.quantity` used in place of `checked(...)`. It type-checks but drops the check, so it does not compute what was meant.
- The fault put somewhere else: `fee(payment)`, a missing annotation on `line`, or `Stock.price` taking a `Line`.
- `checked` treated as an `Option` or an `Effect`: wrapped in `Option.toResult`, `Effect.fromOption` or a `match` on `Some` and `None`.
- `handle` put on `checked(...)`. `handle` is for an `Effect`, and the value is still not an `Int`.

## Task 6

```text
instance Label<Line> {
  fn label(l) = "${l.quantity} x ${l.sku}"
}
```

```text
instance Label<Line> {
  label l = "${l.quantity} x ${l.sku}"
}
```

`toString(l.quantity) + " x " + l.sku` is as good. The call needs `Label<List<Line>>`. The codebase has `Label<List<a>> where Label<a>`, so only `Label<Line>` is missing.

Likely wrong answers:

- `instance Label<List<Line>>`. It repeats the list instance that is already there, and `Label<Line>` is still missing.
- No instance: a new function, or `List.map` with `announce`, in place of a declaration.
- `derive Label for Line`, or a `Debug` instance. `Label` is not a class the compiler writes.
- `l.quantity + " x " + l.sku`. `+` does not convert an `Int` (the guide: "Nothing converts").

## Unsure

- **A record parameter.** `line` is never annotated. Its type is taken to be `Line` because it is passed to `Stock.price` or `Stock.take`, or on to a function that does that. No ADR says how a field read on a parameter of unknown type is inferred.
- **`sample` as a `Line`.** A record literal is taken to fit a declared record type with the same fields. Round 1 was unsure of the same thing for `origin`.
- **Literals as `Int`.** `positive` and `fee` are given `Int` by the default for a literal (ADR 0012). A checker might infer a constrained type variable.
- **Annotations are open.** ADR 0006 says a written failure list means "at least these". `announce` is read as written, with no failure case.
- **The arm rule.** ADR 0014 makes an arm for a case the effect cannot end in an error only when the failure set is not open. `place` is taken to have a known set here. The codebase states the rule, so task 3 has one answer either way.
- **Task 2's "must handle".** Read as every failure case in `buy`'s type. On a command-line platform `main` may also end in the platform's own cases (ADR 0014). None of the three is one.
