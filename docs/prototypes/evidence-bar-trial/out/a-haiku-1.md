## Task 1

```text
let trip: List<Booking> = [
  Flight("Rome", "Oslo", 14, 17, 89),
  Hotel("Oslo", 6, 9, 35, 120),
  Flight("Oslo", "Rome", 8, 11, 104),
]

fn cost(b: Booking): Int =
  match b {
    Flight(_, _, _, _, p) -> p
    Hotel(_, i, o, c, n) -> (o - i) * n + c
  }

fn returnFlight(b: Booking, departAt: Int): Option<Booking> =
  match b {
    Flight(o, d, dep, arr, p) -> Some(Flight(d, o, departAt, departAt + (arr - dep), p + 10))
    Hotel(_, _, _, _, _) -> None
  }

fn extend(b: Booking, extraNights: Int): Booking =
  match b {
    Hotel(city, i, o, c, n) -> Hotel(city, i, o + extraNights, c, n - 5)
    Flight(_, _, _, _, _) -> b
  }
```

## Task 2

```text
type Entry {
  Payment(payer: String, payee: String, amountCents: Int, tipCents: Int, taxCents: Int),
  Refund(payer: String, payee: String, amountCents: Int, feeCents: Int, paidDay: Int, refundDay: Int),
}

let entries = [
  Payment("ana", "shop", 4200, 500, 336),
  Refund("shop", "ana", 1200, 75, 3, 11),
  Payment("ben", "cafe", 650, 0, 52),
]

fn charged(e: Entry): Int =
  match e {
    Payment(_, _, a, tip, t) -> a + tip + t
    Refund(_, _, a, fee, _, _) -> fee - a
  }

fn reverse(e: Entry, today: Int): Option<Entry> =
  match e {
    Payment(a, b, c, tip, _) -> Some(Refund(b, a, c + tip, 30, today, today))
    Refund(_, _, _, _, _, _) -> None
  }

fn waited(e: Entry): Int =
  match e {
    Refund(_, _, _, _, a, b) -> b - a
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
type Mark {
  Line(layer: Int, x1: Int, x2: Int, y1: Int, y2: Int),
  Box(layer: Int, left: Int, right: Int, top: Int, bottom: Int),
}

let frame = [Box(0, 0, 80, 0, 24), Line(1, 0, 80, 3, 3), Line(1, 20, 20, 3, 24)]

fn shift(m: Mark, dx: Int, dy: Int): Mark =
  match m {
    Line(l, x1, x2, y1, y2) -> Line(l, x1 + dx, x2 + dx, y1 + dy, y2 + dy)
    Box(l, left, right, top, bottom) -> Box(l, left + dx, right + dx, top + dy, bottom + dy)
  }

fn mirror(m: Mark, width: Int): Mark =
  match m {
    Line(l, x1, x2, y1, y2) -> Line(l, width - x1, width - x2, y1, y2)
    Box(l, left, right, top, bottom) -> Box(l, width - right, width - left, top, bottom)
  }

fn outline(m: Mark): List<Mark> =
  match m {
    Box(ly, l, r, t, b) -> [Line(ly, l, r, t, t), Line(ly, r, r, t, b), Line(ly, l, r, b, b), Line(ly, l, l, t, b)]
    Line(_, _, _, _, _) -> [m]
  }

fn isFlat(m: Mark): Bool =
  match m {
    Line(_, _, _, a, b) -> a == b
    Box(_, _, _, a, b) -> a == b
  }
```

## Task 4

```text
fn orElse(o: Option<a>, fallback: a): a =
  match o {
    Some(x) -> x
    None -> fallback
  }

fn nameOf(c: Config): String =
  match c.user {
    Some(p) -> orElse(p.displayName, c.fallbackName)
    None -> c.fallbackName
  }

fn hostOf(c: Config): Option<String> = do {
  p <- c.user
  n <- p.network
  pr <- n.proxy
  pr.host
}

fn portOf(c: Config): Option<Int> = do {
  p <- c.user
  n <- p.network
  pr <- n.proxy
  pr.port
}

fn timeoutOf(c: Config): Option<Int> = do {
  p <- c.user
  n <- p.network
  n.timeoutSeconds
}

fn summary(config: Option<Config>): String =
  match config {
    None -> "guest"
    Some(c) -> do {
      let host = orElse(hostOf(c), "direct")
      let port = orElse(portOf(c), 8080)
      let seconds = orElse(timeoutOf(c), 30)
      "${nameOf(c)} via ${host}:${port}, timeout ${seconds}s"
    }
  }
```

## Task 5

```text
type Style = { separator: String, open: String, close: String, unit: String, showSum: Bool }

fn render(style: Style, xs: List<Int>): String =
  do {
    let body = xs |> List.map(n -> "${n}${style.unit}") |> String.join(style.separator)
    let tail = if (style.showSum) " = ${List.sum(xs)}" else ""
    "${style.open}${body}${style.close}${tail}"
  }

let usual: Style = { separator: ", ", open: "[", close: "]", unit: "", showSum: false }
let msStyle = usual with { unit: "ms" }
let sumStyle = usual with { showSum: true }
let kgStyle = usual with { separator: " | ", unit: "kg" }
let angleStyle = usual with { open: "<", close: ">" }

let a = render(usual, [3, 5, 8])         // "[3, 5, 8]"
let b = render(msStyle, [3, 5, 8])       // "[3ms, 5ms, 8ms]"
let c = render(sumStyle, [3, 5, 8])      // "[3, 5, 8] = 16"
let d = render(kgStyle, [3, 5, 8])       // "[3kg | 5kg | 8kg]"
let e = render(angleStyle, [3, 5, 8])    // "<3, 5, 8>"
```
