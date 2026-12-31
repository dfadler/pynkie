# The codebase

An existing program. It prices an order line, takes it from stock and charges for it. The tasks below are about this code.

## Forms the guide does not show

- **A service call.** A call through a service's name needs that service and can end in the failure cases its field declares: `Bank.charge(c)` is an `Effect<String, Declined, Bank>`.
- **A service's value** is a record with the service's fields, such as `fakeBank` below.
- **`handle`.** `effect handle { Case(x) -> step }` handles failure cases. Each arm matches one failure case and gives a step that takes its place. A handled case leaves the effect's failure cases. A case with no arm stays. An arm for a case the effect cannot end in is an error.
- **`provide`.** `effect provide { Service: value }` supplies services. A provided service leaves the effect's services. The others stay.

## The program

```text
type Line = { sku: String, quantity: Int }

type Payment {
  Card(number: String),
  Voucher(code: String),
}

type Charge = { payment: Payment, amount: Int }

failure BadQuantity(sku: String)
failure UnknownItem(sku: String)
failure OutOfStock(sku: String)
failure Declined(reason: String)

pub service Stock {
  price: Line -> Effect<Int, UnknownItem>,
  take: Line -> Effect<Int, OutOfStock>,
}

pub service Bank {
  charge: Charge -> Effect<String, Declined>,
}

class Label<a> {
  fn label(value: a): String
}

instance Label<Payment> {
  fn label(p) = match p {
    Card(_) -> "card"
    Voucher(code) -> "voucher ${code}"
  }
}

instance Label<List<a>> where Label<a> {
  fn label(xs) = xs |> List.map(x -> label(x)) |> String.join(", ")
}

fn announce(value: a): Effect<Unit, [], Console> where Label<a> =
  Console.log("shop: " + label(value))

fn positive(n) = if (n > 0) Some(n) else None

fn checked(sku, quantity) =
  positive(quantity) |> Option.toResult(BadQuantity(sku))

fn fee(payment) =
  match payment {
    Card(_) -> 30
    Voucher(_) -> 0
  }

fn lineCost(line) = do {
  quantity <- checked(line.sku, line.quantity)
  unit <- Stock.price(line)
  pure(unit * quantity)
}

fn refund(line, payment) = do {
  unit <- Stock.price(line)
  pure(unit * checked(line.sku, line.quantity) - fee(payment))
}

fn quote(line) =
  lineCost(line) handle {
    BadQuantity(_) -> pure(0)
  }

fn pay(payment, amount) =
  Bank.charge({ payment: payment, amount: amount + fee(payment) })

fn place(line, payment) = do {
  cost <- quote(line)
  left <- Stock.take(line)
  receipt <- pay(payment, cost)
  pure("${receipt} (${left} left)")
}

fn checkout(line, payment) = do {
  receipt <- place(line, payment) handle {
    OutOfStock(sku) -> pure("none left: ${sku}")
  }
  Console.log(receipt + " by " + label(payment))
}

let sample = { sku: "tea", quantity: 2 }

let fakeStock: Stock = {
  price: line -> pure(5),
  take: line -> pure(0),
}

let fakeBank: Bank = { charge: c -> pure("r-1") }

let quietConsole: Console = { log: s -> pure(Unit) }

let trial = checkout(sample, Voucher("SPRING")) provide { Stock: fakeStock }
```
