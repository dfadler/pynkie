# Pynkie guide (Curry syntax)

Pynkie is a purely functional language. There is no compiler on this machine; write code from this guide alone.

## Agent view

The code samples below are shown in an agent view. A line that starts with `//:` is an annotation written by the tool. It describes the nearest line of code above it: an inferred type, an `Effect` written out as its value, failure cases and services, or the failure cases and services in scope at that point. Annotations are not part of the source. Do not write them in your answers.

## Basics

A line break ends a statement. A statement continues onto the next line while `(` or `[` is open, when the line ends in an operator, comma, arrow or `=`, or when the next line starts with `.` or a pipe. Indentation means nothing. A call is written by juxtaposition: `f x y`. A function type lists its parameters in brackets: `(Int, Int) -> Int` is a function of two parameters.

```text
// Comments use two slashes.
limit = 10
//: limit : Int

double : Int -> Int                     // a signature line; optional, types are inferred
double n = n * 2

isEven n = n % 2 == 0
//: isEven : Int -> Bool

hyp : (Float, Float) -> Float
hyp a b = do {                          // a block: local definitions, then the result
  sq = a * a + b * b
  //: sq : Float
  Float.sqrt sq
}

inc = n -> n + 1                        // a lambda; with two parameters, (a, b) -> a + b
//: inc : Int -> Int
label = "total: ${limit}"               // string interpolation
//: label : String
primes = [2, 3, 5]                      // a list
//: primes : List<Int>
```

Built-in types: `Int`, `Float`, `Bool`, `String`, `Unit` (its one value is written `Unit`), `List<a>`, `Map<k, v>`, `Option<a>`, `Result<a, e>`, `Effect<Value, Failures, Services>`. An `Effect<Value>` cannot fail and needs no service. `if (c) a else b` is an expression; the brackets and the `else` are required.

The operators are `+ - * / %`, `== != < <= > >=` and `&& || !`. `+` also joins two strings or two lists. Nothing converts: `1 + "a"` is an error.

## Sum types and matching

```text
type Light {
  Red,
  Amber,
  Flashing (perMinute : Int),
}

wait : Light -> Int
wait light =
  match light {
    Red -> 30
    Amber -> 5
    Flashing n if n > 60 -> 1
    Flashing _ -> 2
  }
```

A match must cover every case. Patterns nest: `Some (Flashing n)`. A value that may be absent has type `Option<a>`, with cases `Some x` and `None`.

## Records

```text
type Point = { x: Float, y: Float }
origin = { x: 0.0, y: 0.0 }
//: origin : { x: Float, y: Float }

moveRight : (Float, Point) -> Point
moveRight by p = p with { x: p.x + by }   // an updated copy
```

`_.x` is the function that reads field `x`.

## Pipelines

Library functions take the data last, so `x |> f a` means `f a x`.

```text
evens : List<Int> -> Int
evens ns = ns |> List.filter isEven |> List.length
```

## Effects and sequencing

An `Effect<Value, Failures, Services>` is a value describing work that touches the world: what it produces, the failure cases it can end in, and the services it needs. Several failure cases or services are a bracketed list. Building an effect does nothing; the runtime performs `main`. A failure case is declared with `failure`. A service is a declaration such as `pub service Logger { write: String -> Effect<Unit> }`, and its functions are called through its name: `FileSystem.read path`.

Inside `do { }`, `name <- step` takes the value out of a step; if the step fails, the block ends with that failure. The block's failure cases and services are those of all its steps together. The last line is itself a step and gives the block's result; `pure v` is a step producing `v`. A step nested inside an expression is written `(<- step)`.

```text
failure NoHome
failure Unreadable (reason : String)

loadName : Effect<String, [NoHome, Unreadable], FileSystem>
loadName = do {
  //: loadName : value String | failure cases NoHome, Unreadable | services FileSystem
  //: in scope here: failure cases NoHome, Unreadable | services FileSystem
  home <- Env.get "HOME" |> Option.toResult NoHome
  //: home : String
  //: step : Result<String, NoHome>
  text <- FileSystem.read "${home}/name" |> mapFailure (e -> Unreadable e.message)
  //: text : String
  //: step : Effect<String, Unreadable, FileSystem> = value String | failure cases Unreadable | services FileSystem
  pure (String.trim text)
  //: step : Effect<String> = value String | failure cases none | services none
}

main : Effect<Unit, [NoHome, Unreadable], [FileSystem, Console]>
main = do {
  //: main : value Unit | failure cases NoHome, Unreadable | services FileSystem, Console
  //: in scope here: failure cases NoHome, Unreadable | services FileSystem, Console
  name <- loadName
  //: name : String
  //: step : Effect<String, [NoHome, Unreadable], FileSystem> = value String | failure cases NoHome, Unreadable | services FileSystem
  Console.log "hello ${name}"
  //: step : Effect<Unit, [], Console> = value Unit | failure cases none | services Console
}
```

The same `do { }` and `<-` work for `Option` and `Result`: a `None` or `Err` step ends the block. In an `Effect` block a `Result` step is written bare and its failure joins the block's. An `Option` step is not allowed there: name its failure with `Option.toResult failure`.

## Type classes

```text
type Colour { Cyan, Pink } deriving (Eq, Ord, Debug)   // the compiler writes these instances

class Describe<a> extends Debug<a> {     // Describe requires Debug
  describe : a -> String
}

instance Describe<Colour> {
  describe c = "the colour ${debug c}"
  //: describe : Colour -> String
}

instance Describe<Option<a>> where Describe<a> {
  describe m = match m {
    //: describe : Option<a> -> String
    Some x -> describe x
    None -> "nothing"
  }
}

shout : a -> String where Describe<a>
shout value = describe value + "!"
```

## Library

| Function | Type |
|---|---|
| `Float.pi`, `Float.sqrt` | `Float`, `Float -> Float` |
| `List.map f xs`, `List.filter f xs`, `List.sum xs`, `List.length xs` | |
| `List.first xs` | `Option<a>` |
| `Map.get key map` | `Option<v>` |
| `String.lines s` | `List<String>` |
| `String.join separator parts` | `String` |
| `toString x` | `String`, for any type with `ToString`; `${ }` uses it |
| `debug x` | `String`, for any type with `Debug` |
| `FileSystem.read path` | `Effect<String, IoError, FileSystem>`; an `IoError` has a `message` field |
| `Process.args` | `Effect<List<String>, [], Process>` |
| `Console.log s` | `Effect<Unit, [], Console>` |
| `Option.toResult failure option` | `Result<a, e>` |
| `Effect.fromOption failure option`, `Effect.fromResult result` | `Effect<a, e>` |
| `mapFailure f effect` | changes the failure with `f` |


## What Pynkie does not have

Pynkie is not TypeScript. There is no `null` or `undefined`, no `throw` or `try`, no `class` with methods, no loops, no reassignment or mutation, no `return`, no `async`/`await`, and no `A | B` between existing types (declare a sum type instead).

# Tasks

Write each as Pynkie source, in the syntax of the guide. Annotate the types of top-level functions unless a task says otherwise.

1. **Shapes.** A shape is a circle with a radius, a rectangle with a width and height, or a triangle with three side lengths. Write `area`. For the triangle use Heron's formula: with s = (a + b + c) / 2, the area is the square root of s(s-a)(s-b)(s-c). Then write `describe`, which takes a shape that may be absent and gives: "nothing" when absent, "a big circle" for a circle with radius over 100, "a square" for a rectangle whose width equals its height, and "some other shape" otherwise.

2. **Orders.** An order has an integer id, a customer name, a total and whether it is paid. Write `discount`, which gives a copy of an order with its total reduced by a percentage. Write `revenue`, which takes a list of orders and sums the totals of the paid ones after a 10 percent discount. Write `isLarge` with no type annotation: whether an order's total is over 1000.

3. **Line counter.** A command-line program that prints "<path>: <n> lines" for the file named by its first argument. It can fail in two ways: no argument was given, or the file could not be read (keep the path and the reason). Write `readText`, `countLines` and `main`.

4. **Manager name.** A user has a name and may have a manager id. Given a map from id to user and an id, write `managerName`: the name of that user's manager, absent if the user, the manager id or the manager is missing.

5. **Pretty.** A suit is hearts or spades, and a card has an integer rank and a suit; both can be compared for equality and order and shown. Define a type class `Pretty` with one operation `pretty` giving a string; anything `Pretty` must also be showable. Give instances for a card ("7 of Hearts") and for a list of pretty things (joined with ", "). Write `announce`, which works for any pretty value and logs "Dealt: " followed by its pretty form. Define `same` as whether two sevens of hearts are equal.

## What to write

Use only the guide and the tasks above. Write your answers to all five tasks in order, as Pynkie source in the syntax of the guide, and nothing else. Mark anything the guide did not cover with a comment starting `GUESS`.
