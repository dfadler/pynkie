# Pynkie guide (Paren syntax)

Pynkie is a purely functional language. There is no compiler on this machine; write code from this guide alone.

## Basics

A line break ends a statement. A statement continues onto the next line while a bracket is open, when the line ends in an operator, comma or arrow, or when the next line starts with `.` or a pipe. Indentation means nothing.

```text
// Comments use two slashes.
let limit = 10                          // a top-level value
fn double(n: Int): Int = n * 2          // a function; the body is one expression
fn isEven(n) = Int.rem(n, 2) == 0       // annotations are optional; types are inferred
fn hyp(a: Float, b: Float): Float = {   // a block: `let` steps, then the result
  let sq = a * a + b * b
  Float.sqrt(sq)
}
let inc = n -> n + 1                    // a lambda
let label = "total: ${limit}"           // string interpolation
pub let answer = 42                     // `pub` exports a definition
```

Built-in types: `Int`, `Float`, `Bool`, `String`, `Unit`, `List<T>`, `Map<K, V>`, `Option<T>`, `Effect<Value, Failure>`. An `Effect<Value>` cannot fail. `if c { a } else { b }` is an expression.

## Sum types and matching

```text
type Light {
  Red
  Amber
  Flashing(perMinute: Int)
}

fn wait(light: Light): Int =
  match light {
    Red -> 30
    Amber -> 5
    Flashing(n) if n > 60 -> 1
    Flashing(_) -> 2
  }
```

A match must cover every case. Patterns nest: `Some(Flashing(n))`. A value that may be absent has type `Option<T>`, with cases `Some(x)` and `None`.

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

An `Effect<Value, Failure>` is a value describing work that touches the world. Building one does nothing; the runtime performs `main`. Inside `do { }`, `name <- step` takes the value out of a step; if the step fails, the block ends with that failure. The last line is itself a step and gives the block's result; `pure(v)` is a step producing `v`. A step nested inside an expression is written `(<- step)`.

```text
type ConfigError {
  NoHome
  Unreadable(reason: String)
}

fn loadName(): Effect<String, ConfigError> = do {
  home <- Env.get("HOME") |> Effect.fromOption(NoHome)
  text <- File.read("${home}/name") |> Effect.mapError(e -> Unreadable(e.message))
  pure(String.trim(text))
}

pub let main: Effect<Unit, ConfigError> = do {
  name <- loadName()
  Console.log("hello ${name}")
}
```

The same `do { }` and `<-` work for `Option`: a `None` step ends the block with `None`.

## Type classes

```text
type Colour { Cyan, Pink }
derive Eq, Ord, Show for Colour          // the compiler writes these instances

class Describe<T> where Show<T> {        // Describe requires Show
  fn describe(value: T): String
}

instance Describe<Colour> {
  fn describe(c) = "the colour ${show(c)}"
}

instance Describe<Option<T>> where Describe<T> {
  fn describe(m) = match m {
    Some(x) -> describe(x)
    None -> "nothing"
  }
}

fn shout<T>(value: T): String where Describe<T> = String.upper(describe(value))
```

## Library

| Function | Type |
|---|---|
| `Float.pi`, `Float.sqrt(x)` | `Float` |
| `List.map(f, xs)`, `List.filter(f, xs)`, `List.sum(xs)`, `List.length(xs)` | |
| `List.head(xs)` | `Option<T>` |
| `Map.get(key, map)` | `Option<V>` |
| `String.lines(s)` | `List<String>` |
| `String.join(separator, parts)` | `String` |
| `show(x)` | `String`, for any type with `Show` |
| `File.read(path)` | `Effect<String, IoError>`; an `IoError` has a `message` field |
| `Process.args` | `Effect<List<String>>` |
| `Console.log(s)` | `Effect<Unit>` |
| `Effect.fromOption(failure, option)` | `Effect<T, E>` |
| `Effect.mapError(f, effect)` | changes the failure with `f` |
