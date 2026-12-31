# The codebase

An existing program. It prices an order line, takes it from stock and charges for it. The tasks below are about this code.

## Agent view

The code samples below are shown in an agent view. A line that starts with `//:` is an annotation written by the tool. It describes the nearest line of code above it: an inferred type, an `Effect` written out as its value, failure cases and services, or the failure cases and services in scope at that point. Annotations are not part of the source. Do not write them in your answers.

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
    //: label : Payment -> String
    Card(_) -> "card"
    Voucher(code) -> "voucher ${code}"
  }
}

instance Label<List<a>> where Label<a> {
  fn label(xs) = xs |> List.map(x -> label(x)) |> String.join(", ")
  //: label : List<a> -> String
}

fn announce(value: a): Effect<Unit, [], Console> where Label<a> =
  Console.log("shop: " + label(value))

fn positive(n) = if (n > 0) Some(n) else None
//: positive : Int -> Option<Int>

fn checked(sku, quantity) =
  //: checked : (String, Int) -> Result<Int, BadQuantity>
  positive(quantity) |> Option.toResult(BadQuantity(sku))

fn fee(payment) =
  //: fee : Payment -> Int
  match payment {
    Card(_) -> 30
    Voucher(_) -> 0
  }

fn lineCost(line) = do {
  //: lineCost : Line -> Effect<Int, [BadQuantity, UnknownItem], Stock> = value Int | failure cases BadQuantity, UnknownItem | services Stock
  //: in scope here: failure cases BadQuantity, UnknownItem | services Stock
  quantity <- checked(line.sku, line.quantity)
  //: quantity : Int
  //: step : Result<Int, BadQuantity>
  unit <- Stock.price(line)
  //: unit : Int
  //: step : Effect<Int, UnknownItem, Stock> = value Int | failure cases UnknownItem | services Stock
  pure(unit * quantity)
  //: step : Effect<Int> = value Int | failure cases none | services none
}

fn refund(line, payment) = do {
  unit <- Stock.price(line)
  pure(unit * checked(line.sku, line.quantity) - fee(payment))
}

fn quote(line) =
  //: quote : Line -> Effect<Int, UnknownItem, Stock> = value Int | failure cases UnknownItem | services Stock
  lineCost(line) handle {
    BadQuantity(_) -> pure(0)
  }

fn pay(payment, amount) =
  //: pay : (Payment, Int) -> Effect<String, Declined, Bank> = value String | failure cases Declined | services Bank
  Bank.charge({ payment: payment, amount: amount + fee(payment) })

fn place(line, payment) = do {
  //: place : (Line, Payment) -> Effect<String, [UnknownItem, OutOfStock, Declined], [Stock, Bank]> = value String | failure cases UnknownItem, OutOfStock, Declined | services Stock, Bank
  //: in scope here: failure cases UnknownItem, OutOfStock, Declined | services Stock, Bank
  cost <- quote(line)
  //: cost : Int
  //: step : Effect<Int, UnknownItem, Stock> = value Int | failure cases UnknownItem | services Stock
  left <- Stock.take(line)
  //: left : Int
  //: step : Effect<Int, OutOfStock, Stock> = value Int | failure cases OutOfStock | services Stock
  receipt <- pay(payment, cost)
  //: receipt : String
  //: step : Effect<String, Declined, Bank> = value String | failure cases Declined | services Bank
  pure("${receipt} (${left} left)")
  //: step : Effect<String> = value String | failure cases none | services none
}

fn checkout(line, payment) = do {
  //: checkout : (Line, Payment) -> Effect<Unit, [UnknownItem, Declined], [Stock, Bank, Console]> = value Unit | failure cases UnknownItem, Declined | services Stock, Bank, Console
  //: in scope here: failure cases UnknownItem, Declined | services Stock, Bank, Console
  receipt <- place(line, payment) handle {
    OutOfStock(sku) -> pure("none left: ${sku}")
  }
  //: receipt : String
  //: step : Effect<String, [UnknownItem, Declined], [Stock, Bank]> = value String | failure cases UnknownItem, Declined | services Stock, Bank
  Console.log(receipt + " by " + label(payment))
  //: step : Effect<Unit, [], Console> = value Unit | failure cases none | services Console
}

let sample = { sku: "tea", quantity: 2 }
//: sample : { sku: String, quantity: Int }

let fakeStock: Stock = {
  price: line -> pure(5),
  take: line -> pure(0),
}

let fakeBank: Bank = { charge: c -> pure("r-1") }

let quietConsole: Console = { log: s -> pure(Unit) }

let trial = checkout(sample, Voucher("SPRING")) provide { Stock: fakeStock }
//: trial : Effect<Unit, [UnknownItem, Declined], [Bank, Console]> = value Unit | failure cases UnknownItem, Declined | services Bank, Console
```
