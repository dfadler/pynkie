# Pynkie guide (Paren syntax)

Pynkie is a purely functional language.

## Basics

A line break ends a statement. A statement continues onto the next line while `(` or `[` is open, when the line ends in an operator, comma, arrow or `=`, or when the next line starts with `.` or a pipe. Indentation means nothing.

```text
// Comments use two slashes.
let limit = 10                          // a top-level value
fn double(n: Int): Int = n * 2          // a function; the body is one expression
fn isEven(n) = n % 2 == 0               // annotations are optional; types are inferred
fn hyp(a: Float, b: Float): Float = do {   // a block: local definitions, then the result
  let sq = a * a + b * b
  Float.sqrt(sq)
}
let inc = n -> n + 1                    // a lambda; with two parameters, (a, b) -> a + b
let label = "total: ${limit}"           // string interpolation
let primes = [2, 3, 5]                  // a list
pub let answer = 42                     // `pub` exports a definition
```

Built-in types: `Int`, `Float`, `Bool`, `String`, `Unit` (its one value is written `Unit`), `List<a>`, `Option<a>`, `Result<a, e>`, `Effect<Value, Failures, Services>`. An `Effect<Value>` cannot fail and needs no service. `if (c) a else b` is an expression; the brackets and the `else` are required.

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

A case's fields may also be named when constructing and in patterns, in any order: `Flashing(perMinute: 90)`, and `Flashing(perMinute: n) -> n`. Giving them by position is still allowed.

## Records

```text
type Point = { x: Float, y: Float }
let origin = { x: 0.0, y: 0.0 }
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
  home <- Env.get("HOME") |> Option.toResult(NoHome)
  text <- FileSystem.read("${home}/name") |> mapFailure(e -> Unreadable(e.message))
  pure(String.trim(text))
}

pub fn main(start) = do {
  name <- loadName handle {
    NoHome -> Effect.fail(Exit(1, "no home directory"))
    Unreadable(reason) -> Effect.fail(Exit(1, reason))
  }
  Console.log("hello ${name}")
}
```

`main` is a function of the platform's start record; the command-line arguments are `start.arguments`. The only failure it may end in is the platform's `Exit(code, message)`. The postfix `handle { }` replaces failure cases by what its arms return.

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
}

instance Describe<Option<a>> where Describe<a> {
  fn describe(m) = match m {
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
| `String.lines(s)` | `List<String>` |
| `String.join(separator, parts)` | `String` |
| `toString(x)` | `String`, for any type with `ToString`; `${ }` uses it |
| `debug(x)` | `String`, for any type with `Debug` |
| `FileSystem.read(path)` | `Effect<String, IoError, FileSystem>`; an `IoError` has a `message` field |
| `Console.log(s)` | `Effect<Unit, [], Console>` |
| `Option.toResult(failure, option)` | `Result<a, e>` |
| `Effect.fromOption(failure, option)`, `Effect.fromResult(result)` | `Effect<a, e>` |
| `Effect.fail(failure)` | an effect that ends in that failure |
| `mapFailure(f, effect)` | changes the failure with `f` |
