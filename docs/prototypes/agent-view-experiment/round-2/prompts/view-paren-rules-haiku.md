# Pynkie guide (Paren syntax)

Pynkie is a purely functional language. There is no compiler on this machine; write code from this guide alone.

## Agent view

The code samples below are shown in an agent view. A line that starts with `//:` is an annotation written by the tool. It describes the nearest line of code above it: an inferred type, an `Effect` written out as its value, failure cases and services, or the failure cases and services in scope at that point. Annotations are not part of the source. Do not write them in your answers.

## Basics

A line break ends a statement. A statement continues onto the next line while `(` or `[` is open, when the line ends in an operator, comma, arrow or `=`, or when the next line starts with `.` or a pipe. Indentation means nothing.

```text
// Comments use two slashes.
let limit = 10                          // a top-level value
//: limit : Int
fn double(n: Int): Int = n * 2          // a function; the body is one expression
fn isEven(n) = n % 2 == 0               // annotations are optional; types are inferred
//: isEven : Int -> Bool
fn hyp(a: Float, b: Float): Float = do {   // a block: local definitions, then the result
  let sq = a * a + b * b
  //: sq : Float
  Float.sqrt(sq)
}
let inc = n -> n + 1                    // a lambda; with two parameters, (a, b) -> a + b
//: inc : Int -> Int
let label = "total: ${limit}"           // string interpolation
//: label : String
let primes = [2, 3, 5]                  // a list
//: primes : List<Int>
pub let answer = 42                     // `pub` exports a definition
//: answer : Int
```

Built-in types: `Int`, `Float`, `Bool`, `String`, `Unit` (its one value is written `Unit`), `List<a>`, `Map<k, v>`, `Option<a>`, `Result<a, e>`, `Effect<Value, Failures, Services>`. An `Effect<Value>` cannot fail and needs no service. `if (c) a else b` is an expression; the brackets and the `else` are required.

The operators are `+ - * / %`, `== != < <= > >=` and `&& || !`. `+` also joins two strings or two lists. Nothing converts: `1 + "a"` is an error.

## Sum types and matching

```text
type Light {
  Red,
  Amber,
  Flashing(perMinute: Int),
}

fn wait(light: Light): Int =
  match light {
    Red -> 30
    Amber -> 5
    Flashing(n) if n > 60 -> 1
    Flashing(_) -> 2
  }
```

A match must cover every case. Patterns nest: `Some(Flashing(n))`. A value that may be absent has type `Option<a>`, with cases `Some(x)` and `None`.

## Records

```text
type Point = { x: Float, y: Float }
let origin = { x: 0.0, y: 0.0 }
//: origin : { x: Float, y: Float }
fn moveRight(by: Float, p: Point): Point = p with { x: p.x + by }   // an updated copy
```

## Pipelines

Library functions take the data last, and `x |> f(a)` passes `x` as the last argument: it means `f(a, x)`. With no other arguments write `x |> f`.

```text
fn evens(ns: List<Int>): Int =
  ns |> List.filter(n -> isEven(n)) |> List.length
```

## Effects and sequencing

An `Effect<Value, Failures, Services>` is a value describing work that touches the world: what it produces, the failure cases it can end in, and the services it needs. Several failure cases or services are a bracketed list. Building an effect does nothing; the runtime performs `main`. A failure case is declared with `failure`. A service is a declaration such as `pub service Logger { write: String -> Effect<Unit> }`, and its functions are called through its name: `FileSystem.read(path)`.

Inside `do { }`, `name <- step` takes the value out of a step; if the step fails, the block ends with that failure. The block's failure cases and services are those of all its steps together. The last line is itself a step and gives the block's result; `pure(v)` is a step producing `v`. A step nested inside an expression is written `(<- step)`.

```text
failure NoHome
failure Unreadable(reason: String)

let loadName: Effect<String, [NoHome, Unreadable], FileSystem> = do {
  //: loadName : value String | failure cases NoHome, Unreadable | services FileSystem
  //: in scope here: failure cases NoHome, Unreadable | services FileSystem
  home <- Env.get("HOME") |> Option.toResult(NoHome)
  //: home : String
  //: step : Result<String, NoHome>
  text <- FileSystem.read("${home}/name") |> mapFailure(e -> Unreadable(e.message))
  //: text : String
  //: step : Effect<String, Unreadable, FileSystem> = value String | failure cases Unreadable | services FileSystem
  pure(String.trim(text))
  //: step : Effect<String> = value String | failure cases none | services none
}

pub let main: Effect<Unit, [NoHome, Unreadable], [FileSystem, Console]> = do {
  //: main : value Unit | failure cases NoHome, Unreadable | services FileSystem, Console
  //: in scope here: failure cases NoHome, Unreadable | services FileSystem, Console
  name <- loadName
  //: name : String
  //: step : Effect<String, [NoHome, Unreadable], FileSystem> = value String | failure cases NoHome, Unreadable | services FileSystem
  Console.log("hello ${name}")
  //: step : Effect<Unit, [], Console> = value Unit | failure cases none | services Console
}
```

The same `do { }` and `<-` work for `Option` and `Result`: a `None` or `Err` step ends the block. In an `Effect` block a `Result` step is written bare and its failure joins the block's. An `Option` step is not allowed there: name its failure with `Option.toResult(failure)`.

## Type classes

```text
type Colour { Cyan, Pink }
derive Eq, Ord, Debug for Colour         // the compiler writes these instances

class Describe<a> extends Debug<a> {     // Describe requires Debug
  fn describe(value: a): String
}

instance Describe<Colour> {
  fn describe(c) = "the colour ${debug(c)}"
  //: describe : Colour -> String
}

instance Describe<Option<a>> where Describe<a> {
  fn describe(m) = match m {
    //: describe : Option<a> -> String
    Some(x) -> describe(x)
    None -> "nothing"
  }
}

fn shout(value: a): String where Describe<a> = describe(value) + "!"
```

## Library

| Function | Type |
|---|---|
| `Float.pi`, `Float.sqrt(x)` | `Float` |
| `List.map(f, xs)`, `List.filter(f, xs)`, `List.sum(xs)`, `List.length(xs)` | |
| `List.first(xs)` | `Option<a>` |
| `Map.get(key, map)` | `Option<v>` |
| `String.lines(s)` | `List<String>` |
| `String.join(separator, parts)` | `String` |
| `toString(x)` | `String`, for any type with `ToString`; `${ }` uses it |
| `debug(x)` | `String`, for any type with `Debug` |
| `FileSystem.read(path)` | `Effect<String, IoError, FileSystem>`; an `IoError` has a `message` field |
| `Process.args` | `Effect<List<String>, [], Process>` |
| `Console.log(s)` | `Effect<Unit, [], Console>` |
| `Option.toResult(failure, option)` | `Result<a, e>` |
| `Effect.fromOption(failure, option)`, `Effect.fromResult(result)` | `Effect<a, e>` |
| `mapFailure(f, effect)` | changes the failure with `f` |


## What Pynkie does not have

Pynkie is not TypeScript. There is no `null` or `undefined`, no `throw` or `try`, no `class` with methods, no loops, no reassignment or mutation, no `return`, no `async`/`await`, and no `A | B` between existing types (declare a sum type instead).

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

# Tasks

Six tasks on the codebase above. Write code in the syntax of the guide.

1. **Type of `checkout`.** State the full type of `checkout`, in the form `(parameter types) -> Effect<value, [failures], [services]>`.

2. **`buy`.** Write `buy`, which takes a line and a payment. It gets the cost from `lineCost`, then pays it with `pay`, and gives the receipt. Then list, in one line, every failure case a caller of `buy` must handle.

3. **`placeOrNone`.** Write `placeOrNone`, which takes a line and a payment. It is `place` with `handle` arms, so that it can fail with `Declined` and with nothing else. Every failure it handles gives the receipt `"none"`. Write only the arms that are needed.

4. **`ready`.** Name, in one line, the services `trial` still needs. Then write `ready`: `trial` with exactly those services provided, using values from the codebase.

5. **`refund`.** `refund` does not type-check. Say in one line what is wrong. Then write a corrected `refund` that computes what it was meant to.

6. **Announcing lines.** A call of `announce` on the list `[sample, sample]` does not type-check yet. Add the one declaration that makes it type-check. The text for a line is its quantity, then ` x `, then its sku, as in `2 x tea`.

## What to write

Answer all six tasks in order, numbered. Use only what this document says about the language. Give code or the one-line answer asked for, nothing else. Where you had to guess something this document does not tell you, add a comment starting GUESS.
