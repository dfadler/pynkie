## Task 1

```text
let trip: List<Booking> = [
  Flight("Rome", "Oslo", 14, 17, 89),
  Hotel("Oslo", 6, 9, 35, 120),
  Flight("Oslo", "Rome", 8, 11, 104),
]

fn cost(b: Booking): Int =
  match b {
    Flight(_, _, _, _, price) -> price
    Hotel(_, checkIn, checkOut, cleaning, nightly) -> (checkOut - checkIn) * nightly + cleaning
  }

fn returnFlight(b: Booking, departAt: Int): Option<Booking> =
  match b {
    Flight(from, to, depart, arrive, price) ->
      Some(Flight(to, from, departAt, departAt + arrive - depart, price + 10))
    Hotel(_, _, _, _, _) -> None
  }

fn extend(b: Booking, extraNights: Int): Booking =
  match b {
    Hotel(city, checkIn, checkOut, cleaning, nightly) ->
      Hotel(city, checkIn, checkOut + extraNights, cleaning, nightly - 5)
    Flight(_, _, _, _, _) -> b
  }
```

## Task 2

```text
let entries = [
  Payment("ana", "shop", 4200, 500, 336),
  Refund("shop", "ana", 1200, 75, 3, 11),
  Payment("ben", "cafe", 650, 0, 52),
]

fn charged(e: Entry): Int =
  match e {
    Payment(_, _, amount, tip, tax) -> amount + tip + tax
    Refund(_, _, amount, fee, _, _) -> fee - amount
  }

fn reverse(e: Entry, today: Int): Option<Entry> =
  match e {
    Payment(payer, payee, amount, tip, _) ->
      Some(Refund(payee, payer, amount + tip, 30, today, today))
    Refund(_, _, _, _, _, _) -> None
  }

fn waited(e: Entry): Int =
  match e {
    Refund(_, _, _, _, paid, refunded) -> refunded - paid
    Payment(_, _, _, _, _) -> 0
  }

fn label(e: Entry): String =
  match e {
    Payment(p, q, n, _, _) if n > 1000 -> "large: ${p} to ${q}"
    Payment(p, q, _, _, _) -> "${p} to ${q}"
    Refund(p, q, _, _, _, d) -> "${p} returned money to ${q} on day ${d}"
  }
```

## Task 3

```text
let frame = [Box(0, 0, 80, 0, 24), Line(1, 0, 80, 3, 3), Line(1, 20, 20, 3, 24)]

fn shift(m: Mark, dx: Int, dy: Int): Mark =
  match m {
    Line(n, x1, x2, y1, y2) -> Line(n, x1 + dx, x2 + dx, y1 + dy, y2 + dy)
    Box(n, l, r, t, b) -> Box(n, l + dx, r + dx, t + dy, b + dy)
  }

fn mirror(m: Mark, width: Int): Mark =
  match m {
    Line(n, x1, x2, y1, y2) -> Line(n, width - x1, width - x2, y1, y2)
    Box(n, l, r, t, b) -> Box(n, width - r, width - l, t, b)
  }

fn outline(m: Mark): List<Mark> =
  match m {
    Box(n, l, r, t, b) -> [Line(n, l, r, t, t), Line(n, r, r, t, b), Line(n, l, r, b, b), Line(n, l, l, t, b)]
    Line(_, _, _, _, _) -> [m]
  }

fn isFlat(m: Mark): Bool =
  match m {
    Line(_, _, _, y1, y2) -> y1 == y2
    Box(_, _, _, t, b) -> t == b
  }
```

## Task 4

```text
fn orElse(fallback: a, value: Option<a>): a =
  match value {
    Some(x) -> x
    None -> fallback
  }

fn summary(config: Option<Config>): String = do {
  let name = match config {
    None -> "guest"
    Some(c) -> orElse(c.fallbackName, do {
      user <- c.user
      user.displayName
    })
  }
  let network = do {
    c <- config
    user <- c.user
    user.network
  }
  let proxy = do {
    n <- network
    n.proxy
  }
  let host = orElse("direct", do {
    p <- proxy
    p.host
  })
  let port = orElse(8080, do {
    p <- proxy
    p.port
  })
  let timeout = orElse(30, do {
    n <- network
    n.timeoutSeconds
  })
  "${name} via ${host}:${port}, timeout ${timeout}s"
}
```

## Task 5

```text
type Style = { separator: String, opening: String, closing: String, unit: String, addSum: Bool }

let usual: Style = { separator: ", ", opening: "[", closing: "]", unit: "", addSum: false }

fn render(style: Style, ns: List<Int>): String = do {
  let items = ns |> List.map(n -> "${n}${style.unit}")
  let line = style.opening + String.join(style.separator, items) + style.closing
  if (style.addSum) "${line} = ${List.sum(ns)}" else line
}

let numbers = [3, 5, 8]
let a = render(usual, numbers)
let b = render(usual with { unit: "ms" }, numbers)
let c = render(usual with { addSum: true }, numbers)
let d = render(usual with { separator: " | ", unit: "kg" }, numbers)
let e = render(usual with { opening: "<", closing: ">" }, numbers)
```
