# Pynkie guide (starter syntax)

Pynkie is a purely functional language. There is no compiler on this machine; write code from this guide alone.

## Basics

```text
// Comments use two slashes. Inside braces, items are separated by `;`.
let limit = 10                          // a top-level value
fn double(n: Int): Int = n * 2          // a function; the body is one expression
fn isEven(n) = Int.rem(n, 2) == 0       // annotations are optional; types are inferred
fn hyp(a: Float, b: Float): Float = {   // a block: `let` steps, then the result
  let sq = a * a + b * b;
  Float.sqrt(sq)
}
let inc = n -> n + 1                    // a lambda
let label = "total: ${limit}"           // string interpolation
pub let answer = 42                     // `pub` exports a definition
```

Built-in types: `Int`, `Float`, `Bool`, `String`, `Unit`, `List<T>`, `Map<K, V>`, `Maybe<T>`, `Effect<Value, Failure>`. `if c { a } else { b }` is an expression.

## Sum types and matching

```text
type Light {
  Red;
  Amber;
  Flashing(perMinute: Int);
}

fn wait(light: Light): Int =
  match light {
    Red -> 30;
    Amber -> 5;
    Flashing(n) if n > 60 -> 1;
    Flashing(_) -> 2;
  }
```

A match must cover every case. Patterns nest: `Just(Flashing(n))`. A value that may be absent has type `Maybe<T>`, with cases `Just(x)` and `Nothing`.

## Records

```text
type Point = { x: Float, y: Float }
let origin = { x: 0.0, y: 0.0 }
fn moveRight(p: Point, by: Float): Point = { ..p, x: p.x + by }   // an updated copy
```

## Pipelines

`x |> f(_, a)` passes `x` where the `_` is. With no other arguments write `x |> f`.

```text
fn evens(ns: List<Int>): Int =
  ns |> List.filter(_, n -> isEven(n)) |> List.length
```

## Effects and sequencing

An `Effect<Value, Failure>` is a value describing work that touches the world. Building one does nothing; the runtime performs `main`. Inside `do { }`, a postfix `?` takes the value out of a step; if the step fails, the block ends with that failure. The last expression is the block's result.

```text
type ConfigError {
  NoHome;
  Unreadable(reason: String);
}

fn loadName(): Effect<String, ConfigError> = do {
  let home = Effect.fromMaybe(Env.get("HOME"), NoHome)?;
  let text = (File.read("${home}/name") |> Effect.mapError(_, e -> Unreadable(e.message)))?;
  String.trim(text)
}

pub let main: Effect<Unit, ConfigError> = do {
  let name = loadName()?;
  Console.log("hello ${name}")?
}
```

The same `do { }` and `?` work for `Maybe`: a `Nothing` step ends the block with `Nothing`.

## Type classes

```text
type Colour { Cyan; Pink }
derive Eq, Ord, Show for Colour          // the compiler writes these instances

class Describe<T> where Show<T> {        // Describe requires Show
  fn describe(value: T): String
}

instance Describe<Colour> {
  fn describe(c) = "the colour ${show(c)}"
}

instance Describe<Maybe<T>> where Describe<T> {
  fn describe(m) = match m { Just(x) -> describe(x); Nothing -> "nothing" }
}

fn shout<T>(value: T): String where Describe<T> = String.upper(describe(value))
```

## Library

| Function | Type |
|---|---|
| `Float.pi`, `Float.sqrt(x)` | `Float` |
| `List.map(xs, f)`, `List.filter(xs, f)`, `List.sum(xs)`, `List.length(xs)` | |
| `List.head(xs)` | `Maybe<T>` |
| `Map.get(map, key)` | `Maybe<V>` |
| `String.lines(s)` | `List<String>` |
| `String.join(parts, separator)` | `String` |
| `show(x)` | `String`, for any type with `Show` |
| `File.read(path)` | `Effect<String, IoError>`; an `IoError` has a `message` field |
| `Process.args` | `Effect<List<String>, Never>` |
| `Console.log(s)` | `Effect<Unit, Never>` |
| `Effect.fromMaybe(maybe, failure)` | `Effect<T, E>` |
| `Effect.mapError(effect, f)` | changes the failure with `f` |
