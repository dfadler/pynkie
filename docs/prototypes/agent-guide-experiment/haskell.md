# Pynkie guide (Haskell-leaning syntax)

Pynkie is a purely functional language. There is no compiler on this machine; write code from this guide alone.

## Basics

Whitespace is never significant. Every top-level declaration ends with `;`, and items inside braces are separated by `;`. Functions are curried and applied by juxtaposition: `f x y`.

```text
-- Comments use two dashes.
limit = 10;

double : Int -> Int;                    -- an annotation; optional, types are inferred
double n = n * 2;

isEven n = Int.rem n 2 == 0;

hyp : Float -> Float -> Float;
hyp a b =
  let { sq = a * a + b * b } in Float.sqrt sq;

inc = \n -> n + 1;                      -- a lambda
label = "total: ${limit}";              -- string interpolation
```

Built-in types: `Int`, `Float`, `Bool`, `String`, `()`, `List a`, `Map k v`, `Maybe a`, `Effect failure value`. `if c then a else b` is an expression. A module starts with `module Main exposing (main);`.

## Sum types and matching

```text
type Light
  = Red
  | Amber
  | Flashing Int;

wait : Light -> Int;
wait light =
  case light of {
    Red -> 30;
    Amber -> 5;
    Flashing n | n > 60 -> 1;
    Flashing _ -> 2;
  };
```

A case must cover every case. Patterns nest: `Just (Flashing n)`. A value that may be absent has type `Maybe a`, with cases `Just x` and `Nothing`.

## Records

```text
type alias Point = { x : Float, y : Float };
origin = { x = 0.0, y = 0.0 };

moveRight : Float -> Point -> Point;
moveRight by p = { p | x = p.x + by };   -- an updated copy
```

`.x` alone is the function that reads field `x`.

## Pipelines

Library functions take the data last, so `x |> f a` means `f a x`.

```text
evens : List Int -> Int;
evens ns = ns |> List.filter isEven |> List.length;
```

## Effects and sequencing

An `Effect failure value` is a value describing work that touches the world. Building one does nothing; the runtime performs `main`. Inside `do { }`, `x <- step` takes the value out of a step; if the step fails, the block ends with that failure. The last item is the block's result; `pure v` is an effect producing `v`.

```text
type ConfigError
  = NoHome
  | Unreadable String;

loadName : Effect ConfigError String;
loadName = do {
  home <- Env.get "HOME" |> Effect.fromMaybe NoHome;
  text <- File.read "${home}/name" |> Effect.mapError (\e -> Unreadable e.message);
  pure (String.trim text);
};

main : Effect ConfigError ();
main = do {
  name <- loadName;
  Console.log "hello ${name}";
};
```

The same `do { }` and `<-` work for `Maybe`: a `Nothing` step ends the block with `Nothing`.

## Type classes

```text
type Colour = Cyan | Pink
  deriving (Eq, Ord, Show);              -- the compiler writes these instances

class Show a => Describe a where {       -- Describe requires Show
  describe : a -> String;
};

instance Describe Colour where {
  describe c = "the colour ${show c}";
};

instance Describe a => Describe (Maybe a) where {
  describe m = case m of { Just x -> describe x; Nothing -> "nothing" };
};

shout : Describe a => a -> String;
shout value = String.upper (describe value);
```

## Library

| Function | Type |
|---|---|
| `Float.pi`, `Float.sqrt` | `Float`, `Float -> Float` |
| `List.map f xs`, `List.filter f xs`, `List.sum xs`, `List.length xs` | |
| `List.head xs` | `Maybe a` |
| `Map.get key map` | `Maybe v` |
| `String.lines s` | `List String` |
| `String.join separator parts` | `String` |
| `show x` | `String`, for any type with `Show` |
| `File.read path` | `Effect IoError String`; an `IoError` has a `message` field |
| `Process.args` | `Effect Never (List String)` |
| `Console.log s` | `Effect Never ()` |
| `Effect.fromMaybe failure maybe` | `Effect e a` |
| `Effect.mapError f effect` | changes the failure with `f` |
