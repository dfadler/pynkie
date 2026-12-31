# The codebase

An existing program. It prices an order line, takes it from stock and charges for it. The tasks below are about this code.

## Forms the guide does not show

- **A service call.** A call through a service's name needs that service and can end in the failure cases its field declares: `Bank.charge c` is an `Effect<String, Declined, Bank>`.
- **A service's value** is a record with the service's fields, such as `fakeBank` below.
- **`handle`.** `effect handle { Case x -> step }` handles failure cases. Each arm matches one failure case and gives a step that takes its place. A handled case leaves the effect's failure cases. A case with no arm stays. An arm for a case the effect cannot end in is an error.
- **`provide`.** `effect provide { Service: value }` supplies services. A provided service leaves the effect's services. The others stay.

## The program

```text
type Line = { sku: String, quantity: Int }

type Payment {
  Card (number : String),
  Voucher (code : String),
}

type Charge = { payment: Payment, amount: Int }

failure BadQuantity (sku : String)
failure UnknownItem (sku : String)
failure OutOfStock (sku : String)
failure Declined (reason : String)

pub service Stock {
  price: Line -> Effect<Int, UnknownItem>,
  take: Line -> Effect<Int, OutOfStock>,
}

pub service Bank {
  charge: Charge -> Effect<String, Declined>,
}

class Label<a> {
  label : a -> String
}

instance Label<Payment> {
  label p = match p {
    Card _ -> "card"
    Voucher code -> "voucher ${code}"
  }
}

instance Label<List<a>> where Label<a> {
  label xs = xs |> List.map label |> String.join ", "
}

announce : a -> Effect<Unit, [], Console> where Label<a>
announce value = Console.log ("shop: " + label value)

positive n = if (n > 0) Some n else None

checked sku quantity =
  positive quantity |> Option.toResult (BadQuantity sku)

fee payment =
  match payment {
    Card _ -> 30
    Voucher _ -> 0
  }

lineCost line = do {
  quantity <- checked line.sku line.quantity
  unit <- Stock.price line
  pure (unit * quantity)
}

refund line payment = do {
  unit <- Stock.price line
  pure (unit * checked line.sku line.quantity - fee payment)
}

quote line =
  lineCost line handle {
    BadQuantity _ -> pure 0
  }

pay payment amount =
  Bank.charge { payment: payment, amount: amount + fee payment }

place line payment = do {
  cost <- quote line
  left <- Stock.take line
  receipt <- pay payment cost
  pure "${receipt} (${left} left)"
}

checkout line payment = do {
  receipt <- place line payment handle {
    OutOfStock sku -> pure "none left: ${sku}"
  }
  Console.log (receipt + " by " + label payment)
}

sample = { sku: "tea", quantity: 2 }

fakeStock : Stock
fakeStock = {
  price: line -> pure 5,
  take: line -> pure 0,
}

fakeBank : Bank
fakeBank = { charge: c -> pure "r-1" }

quietConsole : Console
quietConsole = { log: s -> pure Unit }

trial = checkout sample (Voucher "SPRING") provide { Stock: fakeStock }
```
