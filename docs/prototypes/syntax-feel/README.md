# Syntax feel: three candidate syntaxes

**Throwaway design prototype** for [Syntax feel: the same programs in candidate syntaxes](https://github.com/dfadler/pynkie/issues/10). No compiler exists; nothing here has been parsed or type-checked. It is syntax on paper, so that candidates can be judged side by side.

Three candidates, each writing the same eleven programs. All three honour the recorded decisions: strict, no mutation, no loops, no `throw`, no `null`; effects are values of one `Effect` type performed only from `main`; every type is inferable; sum types are declared and matched exhaustively; records are structural; type classes are full Haskell-style, including classes over type constructors, with one instance per type and class.

No winner is picked. The last sections list the concrete differences per decision, what each candidate optimises, and its parsing hazards. Programs (g), (i) and (j) show choices that are still open and are labelled UNDECIDED.

The same content, side by side: open `index.html` in this directory.

## The candidates

- **Near**: Closest to TypeScript: semicolons, `const`, `=>`, `return`, `interface`-shaped type classes.
- **Middle**: TypeScript's braces and `<T>` generics, ML-style expressions: no `return`, no semicolons, one arrow `->`.
- **Far**: Haskell/Elm-leaning: layout instead of braces, curried functions, `f x` application, lower-case type variables.

## What this is meant to decide

1. Overall direction: how close to TypeScript the surface stays.
2. Spelling of type classes and instances, including classes over type constructors such as `List`.
3. Spelling of the sequencing sugar.
4. Name of the optional type: `Option` or `Maybe`. Near uses `Option`; Middle and Far use `Maybe`, so `Maybe` is seen both with and without braces. The name is independent of the candidate.
5. Spelling of sum type declarations, pattern matching, lambdas and pipelines.

## The programs

### (a) A sum type with exhaustive pattern matching

Also shown: nested patterns, guards, a wildcard, and a multi-step case body. Leaving out a case is a compile error in all three.

**Near**

```text
type Shape =
  | Circle(radius: number)
  | Rect(width: number, height: number)
  | Triangle(a: number, b: number, c: number);

function area(shape: Shape): number {
  return match (shape) {
    case Circle(r) => Math.PI * r * r;
    case Rect(w, h) => w * h;
    case Triangle(a, b, c) => {
      const s = (a + b + c) / 2;
      return Math.sqrt(s * (s - a) * (s - b) * (s - c));
    }
  };
}

function describe(shape: Option<Shape>): string {
  return match (shape) {
    case None => "nothing";
    case Some(Circle(r)) if (r > 100) => "a big circle";
    case Some(Rect(w, h)) if (w == h) => "a square";
    case Some(_) => "some other shape";
  };
}
```

**Middle**

```text
type Shape {
  Circle(radius: Float)
  Rect(width: Float, height: Float)
  Triangle(a: Float, b: Float, c: Float)
}

fn area(shape: Shape): Float =
  match shape {
    Circle(r) -> Float.pi * r * r
    Rect(w, h) -> w * h
    Triangle(a, b, c) -> {
      let s = (a + b + c) / 2
      Float.sqrt(s * (s - a) * (s - b) * (s - c))
    }
  }

fn describe(shape: Maybe<Shape>): String =
  match shape {
    Nothing -> "nothing"
    Just(Circle(r)) if r > 100 -> "a big circle"
    Just(Rect(w, h)) if w == h -> "a square"
    Just(_) -> "some other shape"
  }
```

**Far**

```text
type Shape
  = Circle Float
  | Rect Float Float
  | Triangle Float Float Float

area : Shape -> Float
area shape =
  case shape of
    Circle r -> Float.pi * r * r
    Rect w h -> w * h
    Triangle a b c ->
      let s = (a + b + c) / 2
      in Float.sqrt (s * (s - a) * (s - b) * (s - c))

describe : Maybe Shape -> String
describe shape =
  case shape of
    Nothing -> "nothing"
    Just (Circle r) | r > 100 -> "a big circle"
    Just (Rect w h) | w == h -> "a square"
    Just _ -> "some other shape"
```

### (b) Records and a function pipeline

Also shown: a function with no annotation whose inferred type is "any record with a `total` field". Record update has its own program, (h).

**Near**

```text
type Order = {
  id: number, customer: string, total: number, paid: boolean
};

const discount = (order: Order, percent: number): Order =>
  ({ ...order, total: order.total * (1 - percent / 100) });

// `x |> f(a)` means `f(x, a)`: the value goes in first.
const revenue = (orders: List<Order>): number =>
  orders
    |> List.filter((o) => o.paid)
    |> List.map((o) => discount(o, 10))
    |> List.map((o) => o.total)
    |> List.sum;

// No annotation. Inferred:
//   <R>(order: { total: number, ...R }) => boolean
const isLarge = (order) => order.total > 1000;
```

**Middle**

```text
type Order = {
  id: Int, customer: String, total: Float, paid: Bool
}

fn discount(order: Order, percent: Float): Order =
  { ..order, total: order.total * (1 - percent / 100) }

// `_` marks where the piped value goes.
fn revenue(orders: List<Order>): Float =
  orders
    |> List.filter(_, o -> o.paid)
    |> List.map(_, o -> discount(o, 10))
    |> List.map(_, o -> o.total)
    |> List.sum

// No annotation. Inferred:
//   fn isLarge(order: { total: Float, ..r }): Bool
fn isLarge(order) = order.total > 1000
```

**Far**

```text
type alias Order =
  { id : Int, customer : String, total : Float, paid : Bool }

discount : Float -> Order -> Order
discount percent order =
  { order | total = order.total * (1 - percent / 100) }

-- Functions are curried and take the data last,
-- so a pipeline needs no placeholder.
revenue : List Order -> Float
revenue orders =
  orders
    |> List.filter .paid
    |> List.map (discount 10)
    |> List.map .total
    |> List.sum

-- No annotation. Inferred:
--   isLarge : { r | total : Float } -> Bool
isLarge order = order.total > 1000
```

### (c) An effectful program with `main` that can fail

`main` is an `Effect` value; only the runtime performs it. Its type says it produces nothing and can fail with `AppError`. Building these values does nothing.

**Near**

```text
type AppError =
  | MissingArg
  | ReadFailed(path: string, reason: string);

const readText = (path: string): Effect<string, AppError> =>
  File.read(path)
    |> Effect.mapError((e) => ReadFailed(path, e.message));

const countLines = (path: string): Effect<number, AppError> =>
  do {
    const text = yield readText(path);
    return String.lines(text) |> List.length;
  };

export const main: Effect<Unit, AppError> = do {
  const args = yield Process.args;
  const path = yield List.head(args) |> Effect.fromOption(MissingArg);
  const count = yield countLines(path);
  yield Console.log(`${path}: ${count} lines`);
};
```

**Middle**

```text
type AppError {
  MissingArg
  ReadFailed(path: String, reason: String)
}

fn readText(path: String): Effect<String, AppError> =
  File.read(path)
    |> Effect.mapError(_, e -> ReadFailed(path, e.message))

fn countLines(path: String): Effect<Int, AppError> = do {
  let text = readText(path)?
  String.lines(text) |> List.length
}

pub let main: Effect<Unit, AppError> = do {
  let args = Process.args?
  let path = Effect.fromMaybe(List.head(args), MissingArg)?
  let count = countLines(path)?
  Console.log("${path}: ${count} lines")?
}
```

**Far**

```text
module Main exposing (main)

type AppError
  = MissingArg
  | ReadFailed String String

readText : String -> Effect AppError String
readText path =
  File.read path
    |> Effect.mapError (\e -> ReadFailed path e.message)

countLines : String -> Effect AppError Int
countLines path = do
  text <- readText path
  pure (String.lines text |> List.length)

main : Effect AppError ()
main = do
  args <- Process.args
  path <- List.head args |> Effect.fromMaybe MissingArg
  count <- countLines path
  Console.log "${path}: ${count} lines"
```

### (d) The same sequencing sugar over the optional type

Nothing here mentions `Effect`. The block's type decides what a step means: for the optional type, the first missing value ends the block with the empty case.

**Near**

```text
type User = { name: string, managerId: Option<number> };

const managerName = (
  users: Map<number, User>,
  id: number
): Option<string> =>
  do {
    const user = yield Map.get(users, id);
    const managerId = yield user.managerId;
    const manager = yield Map.get(users, managerId);
    return manager.name;
  };
```

**Middle**

```text
type User = { name: String, managerId: Maybe<Int> }

fn managerName(
  users: Map<Int, User>,
  id: Int
): Maybe<String> = do {
  let user = Map.get(users, id)?
  // `?` is an expression, so steps can nest.
  let manager = Map.get(users, user.managerId?)?
  manager.name
}
```

**Far**

```text
type alias User = { name : String, managerId : Maybe Int }

managerName : Map Int User -> Int -> Maybe String
managerName users id = do
  user <- Map.get id users
  managerId <- user.managerId
  manager <- Map.get managerId users
  pure manager.name
```

### (e) An ordinary type class, instances, and deriving

Also shown: a class that requires another class, an instance that holds only when another does (`List` of pretty things), and a function constrained by a class.

**Near**

```text
@derive(Eq, Ord, Show)
type Suit = Hearts | Spades;

@derive(Eq, Ord, Show)
type Card = Card(rank: number, suit: Suit);

interface Pretty<T> extends Show<T> {
  pretty(value: T): string;
}

instance Pretty<Card> {
  pretty(card) {
    return `${card.rank} of ${show(card.suit)}`;
  }
}

instance<T extends Pretty> Pretty<List<T>> {
  pretty(items) {
    return items |> List.map(pretty) |> String.join(", ");
  }
}

const announce = <T extends Pretty>(value: T): Effect<Unit, Never> =>
  Console.log(`Dealt: ${pretty(value)}`);

const same = Card(7, Hearts) == Card(7, Hearts); // true, derived Eq
```

**Middle**

```text
type Suit { Hearts, Spades }
derive Eq, Ord, Show for Suit

type Card { Card(rank: Int, suit: Suit) }
derive Eq, Ord, Show for Card

class Pretty<T> where Show<T> {
  fn pretty(value: T): String
}

instance Pretty<Card> {
  fn pretty(card) = "${card.rank} of ${show(card.suit)}"
}

instance Pretty<List<T>> where Pretty<T> {
  fn pretty(items) =
    items |> List.map(_, pretty) |> String.join(_, ", ")
}

fn announce<T>(value: T): Effect<Unit, Never> where Pretty<T> =
  Console.log("Dealt: ${pretty(value)}")

let same = Card(7, Hearts) == Card(7, Hearts) // true, derived Eq
```

**Far**

```text
type Suit = Hearts | Spades
  deriving (Eq, Ord, Show)

type Card = Card Int Suit
  deriving (Eq, Ord, Show)

class Show a => Pretty a where
  pretty : a -> String

instance Pretty Card where
  pretty (Card rank suit) = "${rank} of ${show suit}"

instance Pretty a => Pretty (List a) where
  pretty items =
    items |> List.map pretty |> String.join ", "

announce : Pretty a => a -> Effect Never ()
announce value =
  Console.log "Dealt: ${pretty value}"

same = Card 7 Hearts == Card 7 Hearts -- True, derived Eq
```

### (f) A class over type constructors, with an instance for a user-defined container

`Functor` ranges over things like `List` and `Tree`, not over plain types. `double` then works on any of them. The class names `Functor` and `Monad` are placeholders; standard library naming is not part of this ticket.

**Near**

```text
interface Functor<F<_>> {
  map<A, B>(fa: F<A>, f: (a: A) => B): F<B>;
}

type Tree<T> =
  | Leaf
  | Node(left: Tree<T>, value: T, right: Tree<T>);

instance Functor<Tree> {
  map(tree, f) {
    return match (tree) {
      case Leaf => Leaf;
      case Node(l, v, r) => Node(map(l, f), f(v), map(r, f));
    };
  }
}
// Or let the compiler write it: @derive(Functor) on Tree.

const double = <F<_> extends Functor>(xs: F<number>): F<number> =>
  map(xs, (x) => x * 2);

const tree = Node(Leaf, 2, Node(Leaf, 5, Leaf)) |> double; // Tree<number>
const list = [1, 2, 3] |> double;                          // List<number>
```

**Middle**

```text
// No marker on F: that it takes a type is inferred from `F<A>`.
class Functor<F> {
  fn map<A, B>(fa: F<A>, f: A -> B): F<B>
}

type Tree<T> {
  Leaf
  Node(left: Tree<T>, value: T, right: Tree<T>)
}

instance Functor<Tree> {
  fn map(tree, f) =
    match tree {
      Leaf -> Leaf
      Node(l, v, r) -> Node(map(l, f), f(v), map(r, f))
    }
}
// Or let the compiler write it: derive Functor for Tree

fn double<F>(xs: F<Float>): F<Float> where Functor<F> =
  map(xs, x -> x * 2)

let tree = Node(Leaf, 2, Node(Leaf, 5, Leaf)) |> double // Tree<Float>
let list = [1, 2, 3] |> double                          // List<Float>
```

**Far**

```text
class Functor f where
  map : (a -> b) -> f a -> f b

type Tree a
  = Leaf
  | Node (Tree a) a (Tree a)

instance Functor Tree where
  map f tree =
    case tree of
      Leaf -> Leaf
      Node l v r -> Node (map f l) (f v) (map f r)
-- Or let the compiler write it: deriving (Functor) on Tree.

double : Functor f => f Float -> f Float
double = map (\x -> x * 2)

tree = Node Leaf 2 (Node Leaf 5 Leaf) |> double -- Tree Float
list = [1, 2, 3] |> double                      -- List Float
```

### (g) Calling JavaScript, in two forms. BOTH UNDECIDED

How Pynkie calls JavaScript is being decided in [Compile target and JavaScript interop](https://github.com/dfadler/pynkie/issues/8). Neither form below is a proposal; they show how each candidate would spell either outcome. Form 1 is a typed foreign declaration that returns an `Effect`. Form 2 is Elm-style: messages out, messages in, no direct call. JavaScript's `null` is met at the boundary by the optional type.

**Near**

```text
// FORM 1 (undecided): typed foreign declaration
foreign import "./storage.js" {
  getItem(key: string): Effect<Option<string>, JsError>;
}

const theme: Effect<string, JsError> = do {
  const saved = yield getItem("theme");
  return saved |> Option.withDefault("light");
};

// FORM 2 (undecided): ports, messages only
port requestItem(key: string): Effect<Unit, Never>;
port itemLoaded: Port<{ key: string, value: Option<string> }>;

const theme: Effect<string, Never> = do {
  yield requestItem("theme");
  const reply = yield Port.next(itemLoaded);
  return reply.value |> Option.withDefault("light");
};
```

**Middle**

```text
// FORM 1 (undecided): typed foreign declaration
foreign import "./storage.js" {
  fn getItem(key: String): Effect<Maybe<String>, JsError>
}

let theme: Effect<String, JsError> = do {
  getItem("theme")? |> Maybe.withDefault(_, "light")
}

// FORM 2 (undecided): ports, messages only
port fn requestItem(key: String): Effect<Unit, Never>
port let itemLoaded: Port<{ key: String, value: Maybe<String> }>

let theme: Effect<String, Never> = do {
  requestItem("theme")?
  let reply = Port.next(itemLoaded)?
  reply.value |> Maybe.withDefault(_, "light")
}
```

**Far**

```text
-- FORM 1 (undecided): typed foreign declaration
foreign import "./storage.js"
  getItem : String -> Effect JsError (Maybe String)

theme : Effect JsError String
theme = do
  saved <- getItem "theme"
  pure (saved |> Maybe.withDefault "light")

-- FORM 2 (undecided): ports, messages only
port requestItem : String -> Effect Never ()
port itemLoaded : Port { key : String, value : Maybe String }

theme : Effect Never String
theme = do
  requestItem "theme"
  reply <- Port.next itemLoaded
  pure (reply.value |> Maybe.withDefault "light")
```

### (h) Record update and nested record update

An update builds a new record; nothing is changed in place. The nested case is shown twice: spelled out one level at a time, and with a field path. The path form is this prototype's invention in all three candidates.

**Near**

```text
type Address = { street: string, city: string };
type Customer = { name: string, address: Address, visits: number };

// One field. `name` alone is short for `name: name`.
const rename = (c: Customer, name: string): Customer =>
  ({ ...c, name });

// From the old value.
const visit = (c: Customer): Customer =>
  ({ ...c, visits: c.visits + 1 });

// Nested, one level at a time, exactly as in TypeScript.
const moveLong = (c: Customer, city: string): Customer =>
  ({ ...c, address: { ...c.address, city } });

// Nested, with a field path.
const move = (c: Customer, city: string): Customer =>
  ({ ...c, address.city: city });

// Several at once, two levels deep.
const reset = (c: Customer): Customer =>
  ({ ...c, visits: 0, address.street: "", address.city: "" });
```

**Middle**

```text
type Address = { street: String, city: String }
type Customer = { name: String, address: Address, visits: Int }

// One field. `name` alone is short for `name: name`.
fn rename(c: Customer, name: String): Customer =
  { ..c, name }

// From the old value.
fn visit(c: Customer): Customer =
  { ..c, visits: c.visits + 1 }

// Nested, one level at a time.
fn moveLong(c: Customer, city: String): Customer =
  { ..c, address: { ..c.address, city } }

// Nested, with a field path.
fn move(c: Customer, city: String): Customer =
  { ..c, address.city: city }

// Several at once, two levels deep.
fn reset(c: Customer): Customer =
  { ..c, visits: 0, address.street: "", address.city: "" }
```

**Far**

```text
type alias Address = { street : String, city : String }
type alias Customer = { name : String, address : Address, visits : Int }

-- One field. No shorthand.
rename : String -> Customer -> Customer
rename name c = { c | name = name }

-- From the old value.
visit : Customer -> Customer
visit c = { c | visits = c.visits + 1 }

-- Nested, one level at a time. The inner record needs a name first.
moveLong : String -> Customer -> Customer
moveLong city c =
  let address = c.address
  in { c | address = { address | city = city } }

-- Nested, with a field path.
move : String -> Customer -> Customer
move city c = { c | address.city = city }

-- Several at once, two levels deep.
reset : Customer -> Customer
reset c = { c | visits = 0, address.street = "", address.city = "" }
```

### (i) Equality, ordering and printing for a record with no declaration. RULE UNDECIDED

A record type has no declaration to hang `deriving` on, and a type has only one instance per class. One plausible rule, the same in all three candidates and NOT decided: a record has equality, ordering and printing exactly when every field has; the compiler supplies the instance; fields are compared and printed in field-name order, because a structural record has no declaration order; nobody may write an instance for a record type, so different behaviour needs a declared wrapper type.

**Near**

```text
// UNDECIDED RULE: records get Eq, Ord, Show from their fields.
const a = { x: 1, y: 2 };
const b = { y: 2, x: 1 };

const equal = a == b;                      // true: field by field
const order = compare(a, { x: 1, y: 3 });  // Less: x first, then y
const text = show(a);                      // "{ x: 1, y: 2 }"
const sorted = List.sort([b, { x: 0, y: 9 }]);

// A function has no Eq, so this record has none. Compile error:
// const bad = { run: (n) => n + 1 } == { run: (n) => n + 1 };

// Not allowed: an instance for a record type.
// instance Show<{ x: number, y: number }> { ... }

// Different behaviour needs a declared type.
@derive(Eq)
type Point = Point(x: number, y: number);

instance Show<Point> {
  show(p) { return `(${p.x}, ${p.y})`; }
}
```

**Middle**

```text
// UNDECIDED RULE: records get Eq, Ord, Show from their fields.
let a = { x: 1, y: 2 }
let b = { y: 2, x: 1 }

let equal = a == b                       // true: field by field
let order = compare(a, { x: 1, y: 3 })   // Less: x first, then y
let text = show(a)                       // "{ x: 1, y: 2 }"
let sorted = List.sort([b, { x: 0, y: 9 }])

// A function has no Eq, so this record has none. Compile error:
// let bad = { run: n -> n + 1 } == { run: n -> n + 1 }

// Not allowed: an instance for a record type.
// instance Show<{ x: Int, y: Int }> { ... }

// Different behaviour needs a declared type.
type Point { Point(x: Int, y: Int) }
derive Eq for Point

instance Show<Point> {
  fn show(p) = "(${p.x}, ${p.y})"
}
```

**Far**

```text
-- UNDECIDED RULE: records get Eq, Ord, Show from their fields.
a = { x = 1, y = 2 }
b = { y = 2, x = 1 }

equal = a == b                       -- True: field by field
order = compare a { x = 1, y = 3 }   -- Less: x first, then y
text = show a                        -- "{ x = 1, y = 2 }"
sorted = List.sort [ b, { x = 0, y = 9 } ]

-- A function has no Eq, so this record has none. Compile error:
-- bad = { run = \n -> n + 1 } == { run = \n -> n + 1 }

-- Not allowed: an instance for a record type.
-- instance Show { x : Int, y : Int } where ...

-- Different behaviour needs a declared type.
type Point = Point Int Int
  deriving (Eq)

instance Show Point where
  show (Point x y) = "(${x}, ${y})"
```

### (j) User-defined operators, beside a fixed operator set with named functions. CHOICE UNDECIDED

The same `centroid` twice. Choice 1 lets a program declare new operators with a precedence and direction. Choice 2 fixes the operator set in the language (`+`, `*`, `==`, `|>` and so on) and uses named functions for everything else. A middle position, not shown, keeps the set fixed but lets `+` and `*` work on `Vec` through a standard type class.

**Near**

```text
type Vec = Vec(x: number, y: number);

const add = (a: Vec, b: Vec): Vec => Vec(a.x + b.x, a.y + b.y);
const scale = (v: Vec, k: number): Vec => Vec(v.x * k, v.y * k);

// CHOICE 1 (undecided): user-defined operators
operator left 6 (<+>) = add;
operator left 7 (^*) = scale;

const centroid = (a: Vec, b: Vec, c: Vec): Vec =>
  (a <+> b <+> c) ^* (1 / 3);

// CHOICE 2 (undecided): fixed operators, named functions
const centroid = (a: Vec, b: Vec, c: Vec): Vec =>
  a |> add(b) |> add(c) |> scale(1 / 3);
```

**Middle**

```text
type Vec { Vec(x: Float, y: Float) }

fn add(a: Vec, b: Vec): Vec = Vec(a.x + b.x, a.y + b.y)
fn scale(v: Vec, k: Float): Vec = Vec(v.x * k, v.y * k)

// CHOICE 1 (undecided): user-defined operators
infix left 6 <+> = add
infix left 7 ^* = scale

fn centroid(a: Vec, b: Vec, c: Vec): Vec =
  (a <+> b <+> c) ^* (1 / 3)

// CHOICE 2 (undecided): fixed operators, named functions
fn centroid(a: Vec, b: Vec, c: Vec): Vec =
  a |> add(_, b) |> add(_, c) |> scale(_, 1 / 3)
```

**Far**

```text
type Vec = Vec Float Float

add : Vec -> Vec -> Vec
add (Vec ax ay) (Vec bx by) = Vec (ax + bx) (ay + by)

scale : Float -> Vec -> Vec
scale k (Vec x y) = Vec (x * k) (y * k)

-- CHOICE 1 (undecided): user-defined operators
infixl 6 <+>
(<+>) = add

infixl 7 ^*
v ^* k = scale k v

centroid : Vec -> Vec -> Vec -> Vec
centroid a b c = (a <+> b <+> c) ^* (1 / 3)

-- CHOICE 2 (undecided): fixed operators, named functions
centroid : Vec -> Vec -> Vec -> Vec
centroid a b c = a |> add b |> add c |> scale (1 / 3)
```

### (k) The far end: several-parameter classes, generic sequencing, higher-rank

Not in the ticket's list, added so the hardest spellings are seen too: a class over two types where one determines the other (a functional dependency); the sequencing sugar inside a function that works for *any* type with the right class; and the one place an annotation is required, a function that takes a generic function.

**Near**

```text
interface Collection<C, Item> where C determines Item {
  empty: C;
  insert(item: Item, into: C): C;
}

instance<T extends Ord> Collection<Set<T>, T> {
  empty = Set.empty;
  insert(item, into) { return Set.insert(into, item); }
}

function fromList<C, Item>(items: List<Item>): C
  where Collection<C, Item> {
  return items |> List.fold(empty, (acc, item) => insert(item, acc));
}

const pair = <M<_> extends Monad, A, B>(ma: M<A>, mb: M<B>): M<[A, B]> =>
  do {
    const a = yield ma;
    const b = yield mb;
    return [a, b];
  };
// pair(Some(1), Some("x"))           : Option<[number, string]>
// pair(readText("a"), readText("b")) : Effect<[string, string], AppError>
//   through  instance<E> Monad<Effect<_, E>>

const lengths = (
  count: <T>(xs: List<T>) => number, a: List<string>, b: List<boolean>
): number => count(a) + count(b);
```

**Middle**

```text
class Collection<C, Item> | C -> Item {
  let empty: C
  fn insert(item: Item, into: C): C
}

instance Collection<Set<T>, T> where Ord<T> {
  let empty = Set.empty
  fn insert(item, into) = Set.insert(into, item)
}

fn fromList<C, Item>(items: List<Item>): C
  where Collection<C, Item> =
  items |> List.fold(_, empty, (acc, item) -> insert(item, acc))

fn pair<M, A, B>(ma: M<A>, mb: M<B>): M<(A, B)> where Monad<M> =
  do { (ma?, mb?) }
// pair(Just(1), Just("x"))           : Maybe<(Int, String)>
// pair(readText("a"), readText("b")) : Effect<(String, String), AppError>
//   through  instance Monad<Effect<_, E>>

fn lengths(
  count: <T>(List<T>) -> Int, a: List<String>, b: List<Bool>
): Int = count(a) + count(b)
```

**Far**

```text
class Collection c item | c -> item where
  empty : c
  insert : item -> c -> c

instance Ord a => Collection (Set a) a where
  empty = Set.empty
  insert = Set.insert

fromList : Collection c item => List item -> c
fromList items = List.foldl insert empty items

pair : Monad m => m a -> m b -> m (a, b)
pair ma mb = do
  a <- ma
  b <- mb
  pure (a, b)
-- pair (Just 1) (Just "x")           : Maybe (Int, String)
-- pair (readText "a") (readText "b") : Effect AppError (String, String)
--   through  instance Monad (Effect err)

lengths : (forall t. List t -> Int) -> List String -> List Bool -> Int
lengths count a b = count a + count b
```

## Concrete differences, per decision

### 1. Overall direction

| | Near | Middle | Far |
|---|---|---|---|
| Blocks and line ends | `{ }` and `;` | `{ }`, newline ends a line | Indentation only |
| Function definition | `const f = (x: T): U => ...` or `function f(x: T): U { return ... }` | `fn f(x: T): U = ...` | `f : T -> U` then `f x = ...` |
| Result of a block | `return` | Last expression | Last expression (`let ... in`) |
| Calling a function | `f(a, b)` | `f(a, b)` | `f a b`, curried |
| Generic types | `List<T>`, upper-case variables | `List<T>`, upper-case variables | `List a`, lower-case variables |
| Built-in type names | `number`, `string`, `boolean` | `Int`, `Float`, `String`, `Bool` | `Int`, `Float`, `String`, `Bool` |
| Local binding | `const x = ...;` | `let x = ...` | `let x = ... in ...` |
| Visibility | `export` | `pub` | `module Main exposing (..)` |
| Comments | `//` | `//` | `--` |

### 2. Type classes and instances

| | Near | Middle | Far |
|---|---|---|---|
| Class declaration | `interface Pretty<T> { pretty(value: T): string; }` | `class Pretty<T> { fn pretty(value: T): String }` | `class Pretty a where` + `pretty : a -> String` |
| Instance | `instance Pretty<Card> { pretty(card) { ... } }` | `instance Pretty<Card> { fn pretty(card) = ... }` | `instance Pretty Card where` + `pretty card = ...` |
| Class requiring another class | `interface Pretty<T> extends Show<T>` | `class Pretty<T> where Show<T>` | `class Show a => Pretty a where` |
| Constraint on a function | `<T extends Pretty>`; `where C<A, B>` for several-parameter classes | `where Pretty<T>`, one form for every case | `Pretty a =>` |
| Conditional instance | `instance<T extends Pretty> Pretty<List<T>>` | `instance Pretty<List<T>> where Pretty<T>` | `instance Pretty a => Pretty (List a) where` |
| Class over type constructors | `interface Functor<F<_>>`, the `_` is written | `class Functor<F>`, inferred from the use `F<A>` | `class Functor f where`, inferred from the use `f a` |
| Instance for a partly applied type | `instance<E> Monad<Effect<_, E>>` | `instance Monad<Effect<_, E>>` | `instance Monad (Effect err)`: forces the error parameter first |
| Functional dependency | `where C determines Item` | `\| C -> Item` | `\| c -> item` |
| Deriving | `@derive(Eq, Ord, Show)` above the type | `derive Eq, Ord, Show for Suit` as its own line | `deriving (Eq, Ord, Show)` after the type |

### 3. Sequencing sugar

| | Near | Middle | Far |
|---|---|---|---|
| Block | `do { ... }` | `do { ... }` | `do` + indented lines |
| A step that yields a value | `const x = yield step;` (prefix keyword) | `let x = step?` (postfix operator, usable inside any expression) | `x <- step` (bind arrow) |
| A step run only for its effect | `yield step;` | `step?` | `step` |
| Final value | `return value;` wraps a plain value | Last expression is a plain value, wrapped for you | `pure value`, or a last step unwrapped |
| Two steps in one expression | No: one `yield` per statement in practice | Yes: `(ma?, mb?)` | No: one bind per line |
| Closest prior art (from memory, not checked) | Generators; `yield*` in Effect-TS | Rust's `?`, widened to any type with the class | Haskell and PureScript `do` |

### 4. The optional type

| | Near | Middle | Far |
|---|---|---|---|
| Name and cases | `Option<T>`: `Some(x)`, `None` | `Maybe<T>`: `Just(x)`, `Nothing` | `Maybe a`: `Just x`, `Nothing` |
| Reads as | "There may be some value"; the name used by Rust, Scala, OCaml and fp-ts | "Maybe a value"; the name used by Haskell, Elm and PureScript | Same as Middle |

### 5. Sum types, matching, lambdas, pipelines

| | Near | Middle | Far |
|---|---|---|---|
| Sum type | `type Shape = \| Circle(radius: number) \| ...;` | `type Shape { Circle(radius: Float) ... }` | `type Shape = Circle Float \| ...` |
| Case payload | Named fields, positional in patterns | Named fields, positional in patterns | Positional only (a record payload is possible) |
| Match | `match (x) { case P => e; }` | `match x { P -> e }` | `case x of` + `P -> e` |
| Guard | `case P if (cond) => e;` | `P if cond -> e` | `P \| cond -> e` |
| Lambda | `(x) => x * 2` | `x -> x * 2` | `\x -> x * 2` |
| Field as function | `(o) => o.total` | `o -> o.total` | `.total` |
| Pipeline | `x \|> f(a)` is `f(x, a)`: value goes first | `x \|> f(_, a)`: `_` marks the place | `x \|> f a`: curried, data last |
| Function type | `(a: A) => B` | `A -> B` | `a -> b` |
| Tuple | `[A, B]` | `(A, B)` | `(a, b)` |

### 6. Records: types, update, and instances without a declaration (programs b, h, i)

| | Near | Middle | Far |
|---|---|---|---|
| Record type | `type Order = { id: number, ... };` | `type Order = { id: Int, ... }` | `type alias Order = { id : Int, ... }` |
| Record value | `{ x: 1, y: 2 }` | `{ x: 1, y: 2 }` | `{ x = 1, y = 2 }` |
| "Any record with these fields" | `{ total: number, ...R }` | `{ total: Float, ..r }` | `{ r \| total : Float }` |
| Update one field | `{ ...c, visits: 0 }` | `{ ..c, visits: 0 }` | `{ c \| visits = 0 }` |
| Field shorthand | `{ ...c, name }` | `{ ..c, name }` | None: `{ c \| name = name }` |
| Nested update, spelled out | `{ ...c, address: { ...c.address, city } }` | `{ ..c, address: { ..c.address, city } }` | `let address = c.address in { c \| address = { address \| city = city } }`: the record being updated must be a name |
| Nested update, field path (invented here) | `{ ...c, address.city: city }` | `{ ..c, address.city: city }` | `{ c \| address.city = city }` |
| What the update form copies from | Any expression: `{ ...f(x), a: 1 }` | Any expression: `{ ..f(x), a: 1 }` | A name only, as in Elm; an expression would need a rule for `\|` |
| Instances for an undeclared record (UNDECIDED rule, same in all three) | Supplied by the compiler when every field has one; `a == b`, `compare(a, b)`, `show(a)` | Same; `a == b`, `compare(a, b)`, `show(a)` | Same; `a == b`, `compare a b`, `show a` |
| Printed form under that rule | `{ x: 1, y: 2 }` | `{ x: 1, y: 2 }` | `{ x = 1, y = 2 }` |
| Opting out of the rule | Declared wrapper: `type Point = Point(x: number, y: number);` + `instance Show<Point>` | `type Point { Point(x: Int, y: Int) }` + `instance Show<Point>` | `type Point = Point Int Int` + `instance Show Point where` |

### 7. Operators (program j, UNDECIDED choice)

| | Near | Middle | Far |
|---|---|---|---|
| Declaring an operator (choice 1) | `operator left 6 (<+>) = add;` | `infix left 6 <+> = add` | `infixl 6 <+>` + `(<+>) = add`, or define it directly: `v ^* k = ...` |
| Using it | `(a <+> b <+> c) ^* (1 / 3)` | `(a <+> b <+> c) ^* (1 / 3)` | `(a <+> b <+> c) ^* (1 / 3)` |
| Fixed set, named functions (choice 2) | `a \|> add(b) \|> add(c) \|> scale(1 / 3)` | `a \|> add(_, b) \|> add(_, c) \|> scale(_, 1 / 3)` | `a \|> add b \|> add c \|> scale (1 / 3)` |
| An operator as a plain function | No form shown; would need one, such as `(<+>)` | No form shown; would need one | `(<+>)`, and sections such as `(<+> b)` |
| Cost of choice 1 to the grammar | High: `<+>` and any operator starting with `<` or `>` meets generics | High: the same, plus `?`, `_` and `\|` are taken | Low: no `<` generics, and application has no brackets to collide with |
| Cost of choice 2 to pipelines | Low: the pipe hides the first argument | Visible: a `_` in every stage | Lowest: currying makes `add b` a function already |

## Each candidate: pros, cons, parsing hazards

### Near

Optimises first-sight readability for a TypeScript developer, and reuse of TypeScript habits.

**Pros**

- Almost every token is one a TypeScript developer has typed before; programs (b), (c), (d) and (h) read without explanation.
- Record update, including the spelled-out nested form, is character for character what TypeScript developers already write.
- `interface` and `<T extends Pretty>` let a newcomer read an ordinary type class as "an interface with generics" on day one.
- `F<_>` makes a class over type constructors visible at the declaration, rather than something to work out from the body.
- `yield` inside `do` matches generator-based effect code that some TypeScript developers already write.
- `Effect<Value, Error>` can keep the value first, because `Effect<_, E>` can leave either parameter open.

**Cons**

- False friends. `type Suit = Hearts | Spades` looks like a TypeScript union of existing types but declares new cases. `interface` is not a TypeScript interface (nothing is structurally compatible with it; instances are declared). `extends` is not subtyping. `return` inside a `case` body leaves the body, not the function. `==` on records compares contents, where TypeScript compares identity.
- Statement-shaped syntax (`return`, `;`, `const`) on a language that only has expressions; the reader's TypeScript intuitions about statements and early return do not hold.
- Two ways to define a function (`const` arrow and `function`), as in TypeScript.
- Two constraint spellings: `extends` for one-parameter classes, `where` for the rest.
- The noisiest of the three: `(o) => o.paid`, `return match (...) { case ... };`, `=> ({ ... })`.
- `yield` suggests generators and resumption; it does not obviously mean "stop here if this is `None`".
- `number` hides the integer/float split that the other two show.
- User-defined operators fit worst here: the syntax's appeal is that it looks like TypeScript, and `<+>` and `^*` do not.

**Parsing hazards**

- `<` as generics versus less-than: `f<T>(x)` versus `a < b > (c)`. With full inference, call-site type arguments are rarely needed, so they could be banned or given a distinct form.
- `>>` closing nested generics (`Pretty<List<T>>`) versus a shift operator; `F<_>>` likewise.
- User-defined operators make both of the above worse: `a <+> b` starts like a type argument list, and the lexer can no longer treat `<`, `>` and `>>` as a closed set.
- `(x) => ...` versus a parenthesised expression needs lookahead to the `=>`; `<T>(x) => ...` starts with `<`.
- `{` is a block, a record literal or a match body: hence `=> ({ ...order })`, as in JavaScript.
- `{ ...c, address.city: city }`: a dotted path where a field name is expected; `{ ...c, name }` shorthand next to it means a key can be a name, a path, or a name standing for itself.
- `[a, b]` is both a tuple and a two-element list; only the expected type tells them apart, which strains inference.
- `yield a |> f(b)`: `yield` must bind looser than `|>` (as written in program (c)), or every such line needs parentheses.
- `x |> f(a)`: the parser must rewrite the call rather than call `f(a)` and apply the result; `x |> f` and `x |> f()` need a rule.
- `do` is JavaScript's `do ... while`. No loops exist, so it is free, but editors with TypeScript grammars will mis-highlight.
- `@derive` reuses decorator syntax for something that is not a decorator.

### Middle

Optimises a small, regular expression language while keeping TypeScript's braces, call syntax and `<T>`.

**Pros**

- Everything is an expression, with one arrow (`->`) for lambdas, match arms and function types, and one constraint form (`where`) for every kind of class.
- `type Shape { ... }` cannot be mistaken for a TypeScript union, and `class`/`instance` do not borrow `interface`'s meaning.
- `?` is the lightest sequencing spelling and composes inside expressions: `Map.get(users, user.managerId?)?`, `(ma?, mb?)`.
- The final value of a `do` block is a plain value, so there is no `pure`/`return` to learn.
- No kind notation at all: `class Functor<F>` is inferred from `F<A>`, which fits "errors never mention kinds the user did not write".
- Record update needs no wrapping parentheses (`= { ..c, name }`), and calls and generics still look like TypeScript, so most code reads on first sight.

**Cons**

- `?` is easy to miss, and it hides control flow in the middle of an expression; evaluation order (left to right) becomes part of the language definition.
- `?` in TypeScript means optional (`x?.y`, `x?: T`, `c ? a : b`). Here it means "take the value or stop", and there is no ternary.
- `?` binds tighter than `|>`, so a piped step needs parentheses or a plain call: program (c) writes `Effect.fromMaybe(List.head(args), MissingArg)?` where the others pipe.
- `class` means something else to every TypeScript developer.
- Nothing at `class Functor<F>` tells the reader that `F` is not a plain type until they read the methods.
- `_` pipeline holes add noise to every stage (worst in program (j), choice 2), and `_` also means "ignore" in patterns and "open slot" in `Effect<_, E>`.
- `..c` is one dot away from TypeScript's `...c`: close enough to mistype in both directions.
- A step run only for its effect still needs `?`; forgetting it silently builds an unused `Effect` (a warning would be required).

**Parsing hazards**

- Newline as terminator: a line starting with `|>`, `(`, `[` or `-` must be defined as continuing or not (JavaScript's semicolon-insertion problem). User-defined operators widen this: any operator may start a line.
- `->` in three roles: `Circle(r) -> x -> x * r` is a match arm whose body is a lambda; a pattern and a lambda parameter list look alike until the arrow.
- `(a, b) -> e` versus the tuple `(a, b)`; `(A, B) -> C` versus a function from one tuple.
- `{` is a block, a record literal, a match body or a `do` body: `fn f() = { ..c, name }` versus `fn f() = { let x = 1 ... }`; and `{ name }` alone is a one-field record or a block returning `name`.
- The same `<` and `>>` hazards as Near, and the same worsening under user-defined operators.
- `class Functor<F> | ...` and `type T { A, B }`: `|` is both the dependency marker and the start of `|>`; cases separated by newline or comma need one rule.
- `?` must be reserved from user-defined operators, or `x ?- 1` and `x? - 1` differ only by a space.
- `instance Pretty<List<T>> where Pretty<T>` binds `T` implicitly: a misspelt type name becomes a fresh variable unless upper-case single letters are special.

### Far

Optimises the Haskell/Elm style of programming: the least notation for currying, classes over type constructors, and generic code.

**Pros**

- The quietest: (d) is 8 lines against 12 and 11; pipelines need no lambdas or placeholders (`List.map .total`, `add b`).
- Classes over type constructors need no special notation: `class Functor f` and `f a` are the ordinary spelling, and `instance Monad (Effect err)` is ordinary partial application.
- No `<` generics, so that whole family of ambiguities disappears, and user-defined operators cost the grammar least here.
- The signature line (`area : Shape -> Float`) separates types from code, which suits "annotations optional, exported definitions annotated".
- Decades of prior art in Haskell, Elm and PureScript for every construct shown, including `do`, `deriving`, operator declarations and `|` dependencies.

**Cons**

- Furthest from "readable on first sight": `f x y`, `\x ->`, `.total`, `=>` for constraints, `forall`, and lower-case type variables are all new to a TypeScript developer. It stretches the meaning of TypeScript-flavoured.
- Records look least like TypeScript: `{ x = 1 }` for values, `{ x : Int }` for types, `{ c | x = 1 }` for update, no shorthand.
- The spelled-out nested update is the clumsiest of the three, because the record being updated must be a name; the invented path form matters most here.
- Currying turns a wrong argument count into a type error about function types, which makes the error-message requirement harder to meet.
- Partial application of types fixes parameter order: `Monad (Effect err)` only works if the produced value is the last parameter, so it is `Effect AppError Int`, error first, the reverse of how an Effect is described.
- Case payloads are positional (`Rect Float Float`), losing the field names the other two keep, unless a record payload is used.
- `pure` is a word to learn, and `=>` means the opposite of what it means in TypeScript.
- Data-last argument order (`Map.get id users`, `scale k v`) reads backwards to a TypeScript developer, and fixes the standard library's argument order.

**Parsing hazards**

- Significant indentation: the offside rule for `do`, `case`, `let` and `where`; tabs versus spaces; pasted code; weaker error recovery after an indentation mistake.
- Application by juxtaposition: `f -1` (subtract or negate?), `f a |> g b`, `compare a { x = 1 }` (argument or update?), and `Just (Circle r)` needing parentheses that `Just(Circle(r))` does not.
- `|` is a case separator, a guard, a functional dependency, the start of `|>`, and the divider in `{ r | ... }`.
- `.total` as a function versus field access versus a qualified name (`List.map`) versus a path in `{ c | address.city = ... }`: four meanings of `.`, told apart by spacing and capitalisation.
- A signature and its definition are separate declarations that must be matched up by name and adjacency.
- `=` at the start of a continuation line (`type Shape` newline `= Circle ...`) and `in` placement depend on layout.
- User-defined operators: `infixl` declarations must be known before expressions using them can be parsed into a tree, so parsing and name resolution interleave.
- String interpolation `"${show suit}"` needs an expression parser inside string literals where application has no delimiters.

## Not decided here

- **JavaScript interop.** Program (g) shows two forms because the decision belongs to [Compile target and JavaScript interop](https://github.com/dfadler/pynkie/issues/8). `foreign import`, `port`, `Port` and `JsError` are invented for illustration.
- **Instances for records without a declaration.** Program (i) shows one plausible rule (the compiler supplies equality, ordering and printing when every field has them; field-name order; no user instances for record types). It is a type-system rule, not a syntax choice, and the three candidates do not differ on it. Alternatives not shown: equality only; declaration order through a named alias; no instances at all without a declared type.
- **User-defined operators.** Program (j) shows both sides. The choice interacts with decision 1: it is cheap in Far and expensive in Near and Middle, where operators beginning with `<` meet generics.
- **Field paths in record update** (`address.city`) are this prototype's invention; no recorded decision asks for them. Without them, nested update is the spelled-out form.
- **Parameter order of the Effect type.** Near and Middle write `Effect<Value, Error>`; Far has to write `Effect Error Value`. This falls out of the type-class spelling (decision 2), not taste: see "Instance for a partly applied type".
- **Numbers.** Whether Pynkie has `number` or `Int` and `Float` is a type-system question. The candidates differ only to show both casings.
- **Names** such as `Functor`, `Monad`, `Unit`/`()`, `Never`, `Eq`, `Ord`, `Show`, and every standard library function are placeholders.
- **Tuples, string interpolation, modules and visibility** appear because programs need them; their spellings follow each candidate's style and are not proposals.
- **Mixing is possible.** The optional type's name, the deriving form, and the three sequencing spellings are largely independent of the rest; Near and Middle can swap them freely. Far's choices (layout, currying, `f a`) come as a set.
- Prior-art comparisons in this document are from memory and were not checked against the languages' documentation.
