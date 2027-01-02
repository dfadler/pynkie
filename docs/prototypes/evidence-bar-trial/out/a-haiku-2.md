## Task 1

```text
let trip: List<Booking> = [
  Flight("Rome", "Oslo", 14, 17, 89),
  Hotel("Oslo", 6, 9, 35, 120),
  Flight("Oslo", "Rome", 8, 11, 104)
]

fn cost(b: Booking): Int =
  match b {
    Flight(_, _, _, _, price) -> price
    Hotel(_, checkIn, checkOut, cleaning, nightly) -> (checkOut - checkIn) * nightly + cleaning
  }

fn returnFlight(b: Booking, departAt: Int): Option<Booking> =
  match b {
    Flight(orig, dest, dep, arr, price) -> Some(Flight(dest, orig, departAt, departAt + (arr - dep), price + 10))
    Hotel(_, _, _, _, _) -> None
  }

fn extend(b: Booking, extraNights: Int): Booking =
  match b {
    Flight(_, _, _, _, _) -> b
    Hotel(city, checkIn, checkOut, cleaning, nightly) -> Hotel(city, checkIn, checkOut + extraNights, cleaning, nightly - 5)
  }
```

## Task 2

```text
let entries = [
  Payment("ana", "shop", 4200, 500, 336),
  Refund("shop", "ana", 1200, 75, 3, 11),
  Payment("ben", "cafe", 650, 0, 52)
]

fn charged(e: Entry): Int =
  match e {
    Payment(_, _, a, tip, tax) -> a + tip + tax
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
let frame = [Box(0, 0, 80, 0, 24), Line(1, 0, 80, 3, 3), Line(1, 20, 20, 3, 24)]

fn shift(m: Mark, dx: Int, dy: Int): Mark =
  match m {
    Line(k, x1, x2, y1, y2) -> Line(k, x1 + dx, x2 + dx, y1 + dy, y2 + dy)
    Box(k, left, right, top, bottom) -> Box(k, left + dx, right + dx, top + dy, bottom + dy)
  }

fn mirror(m: Mark, width: Int): Mark =
  match m {
    Line(k, x1, x2, y1, y2) -> Line(k, width - x1, width - x2, y1, y2)
    Box(k, left, right, top, bottom) -> Box(k, width - right, width - left, top, bottom)
  }

fn outline(m: Mark): List<Mark> =
  match m {
    Box(k, l, r, t, b) -> [Line(k, l, r, t, t), Line(k, r, r, t, b), Line(k, l, r, b, b), Line(k, l, l, t, b)]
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
fn orDefault(o: Option<a>, d: a): a =
  match o {
    Some(x) -> x
    None -> d
  }

fn networkOf(config: Option<Config>): Option<Network> = do {
  c <- config
  p <- c.user
  p.network
}

fn proxyOf(config: Option<Config>): Option<Proxy> = do {
  n <- networkOf(config)
  n.proxy
}

fn hostOf(config: Option<Config>): Option<String> = do {
  pr <- proxyOf(config)
  pr.host
}

fn portOf(config: Option<Config>): Option<Int> = do {
  pr <- proxyOf(config)
  pr.port
}

fn timeoutOf(config: Option<Config>): Option<Int> = do {
  n <- networkOf(config)
  n.timeoutSeconds
}

fn displayNameOf(config: Option<Config>): Option<String> = do {
  c <- config
  p <- c.user
  p.displayName
}

fn nameOf(config: Option<Config>): String =
  match config {
    None -> "guest"
    Some(c) -> orDefault(displayNameOf(config), c.fallbackName)
  }

fn summary(config: Option<Config>): String = do {
  let name = nameOf(config)
  let host = orDefault(hostOf(config), "direct")
  let port = orDefault(portOf(config), 8080)
  let seconds = orDefault(timeoutOf(config), 30)
  "${name} via ${host}:${port}, timeout ${seconds}s"
}
```

## Task 5

```text
type Style = { separator: String, opening: String, closing: String, suffix: String, showSum: Bool }

let plain = { separator: ", ", opening: "[", closing: "]", suffix: "", showSum: false }

fn render(xs: List<Int>, style: Style): String = do {
  let items = xs |> List.map(n -> "${n}${style.suffix}")
  let body = String.join(style.separator, items)
  let tail = if (style.showSum) " = ${List.sum(xs)}" else ""
  "${style.opening}${body}${style.closing}${tail}"
}

let nums = [3, 5, 8]
let msStyle = plain with { suffix: "ms" }
let sumStyle = plain with { showSum: true }
let pipeStyle = plain with { separator: " | ", suffix: "kg" }
let angleStyle = plain with { opening: "<", closing: ">" }

let a = render(nums, plain)        // [3, 5, 8]
let b = render(nums, msStyle)      // [3ms, 5ms, 8ms]
let c = render(nums, sumStyle)     // [3, 5, 8] = 16
let d = render(nums, pipeStyle)    // [3kg | 5kg | 8kg]
let e = render(nums, angleStyle)   // <3, 5, 8>
```
