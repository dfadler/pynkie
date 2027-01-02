Using only the Pynkie guide you have been given, solve the five tasks below. Answer in code. Put each answer under a heading "## Task N". Keep the whole answer under about 150 lines. Where a task gives declarations or code, you do not need to repeat what you leave unchanged, except that every function or value you change must be shown in full.

## Task 1

```text
type Booking {
  Flight(origin: String, destination: String, departHour: Int, arriveHour: Int, priceEur: Int),
  Hotel(city: String, checkInDay: Int, checkOutDay: Int, cleaningEur: Int, nightlyEur: Int),
}
```

a. Define `let trip: List<Booking>` holding these three bookings, in this order:

- A flight that lands in Oslo at hour 17. It costs 89 euros and left Rome at hour 14.
- A stay in Oslo at 120 euros a night, with a 35 euro cleaning charge. Check-out is on day 9 and check-in on day 6.
- A flight from Oslo to Rome that costs 104 euros, arrives at hour 11 and departs at hour 8.

b. Write `fn cost(b: Booking): Int`. A flight costs its price. A stay costs the number of nights times the nightly rate, plus the cleaning charge.

c. Write `fn returnFlight(b: Booking, departAt: Int): Option<Booking>`. For a flight, give the flight back the other way: it departs at `departAt`, takes as long as the original and costs 10 euros more. For a stay, give `None`.

d. Write `fn extend(b: Booking, extraNights: Int): Booking`. A stay gets that many more nights at the end, with a nightly rate 5 euros lower. A flight is unchanged.

## Task 2

```text
type Entry {
  Payment(payer: String, payee: String, amountCents: Int, taxCents: Int),
  Refund(payer: String, payee: String, amountCents: Int, paidDay: Int, refundDay: Int),
}

let entries = [
  Payment("ana", "shop", 4200, 336),
  Refund("shop", "ana", 1200, 3, 11),
  Payment("ben", "cafe", 650, 52),
]

fn charged(e: Entry): Int =
  match e {
    Payment(_, _, a, t) -> a + t
    Refund(_, _, a, _, _) -> 0 - a
  }

fn reverse(e: Entry, today: Int): Option<Entry> =
  match e {
    Payment(a, b, c, _) -> Some(Refund(b, a, c, today, today))
    Refund(_, _, _, _, _) -> None
  }

fn waited(e: Entry): Int =
  match e {
    Refund(_, _, _, a, b) -> b - a
    Payment(_, _, _, _) -> 0
  }

fn label(e: Entry): String =
  match e {
    Payment(p, q, n, _) if n > 1000 -> "large: ${p} to ${q}"
    Payment(p, q, _, _) -> "${p} to ${q}"
    Refund(p, q, _, _, d) -> "${p} returned money to ${q} on day ${d}"
  }
```

The declaration changes to:

```text
type Entry {
  Payment(payer: String, payee: String, amountCents: Int, tipCents: Int, taxCents: Int),
  Refund(payer: String, payee: String, amountCents: Int, feeCents: Int, paidDay: Int, refundDay: Int),
}
```

Update the code. In `entries`, ana tipped 500, ben tipped nothing, and the shop's refund had a fee of 75. A payment's charge now includes the tip. A refund's charge is the fee minus the amount. Reversing a payment refunds the amount plus the tip, with a fee of 30. The label of a large payment depends on the amount alone, as before.

## Task 3

```text
type Mark {
  Line(x1: Int, y1: Int, x2: Int, y2: Int),
  Box(left: Int, top: Int, right: Int, bottom: Int),
}

let frame = [Box(0, 0, 80, 24), Line(0, 3, 80, 3), Line(20, 3, 20, 24)]

fn shift(m: Mark, dx: Int, dy: Int): Mark =
  match m {
    Line(a, b, c, d) -> Line(a + dx, b + dy, c + dx, d + dy)
    Box(a, b, c, d) -> Box(a + dx, b + dy, c + dx, d + dy)
  }

fn mirror(m: Mark, width: Int): Mark =
  match m {
    Line(a, b, c, d) -> Line(width - a, b, width - c, d)
    Box(a, b, c, d) -> Box(width - c, b, width - a, d)
  }

fn outline(m: Mark): List<Mark> =
  match m {
    Box(l, t, r, b) -> [Line(l, t, r, t), Line(r, t, r, b), Line(l, b, r, b), Line(l, t, l, b)]
    Line(_, _, _, _) -> [m]
  }

fn isFlat(m: Mark): Bool =
  match m {
    Line(_, a, _, b) -> a == b
    Box(_, a, _, b) -> a == b
  }
```

The declaration changes to:

```text
type Mark {
  Line(layer: Int, x1: Int, x2: Int, y1: Int, y2: Int),
  Box(layer: Int, left: Int, right: Int, top: Int, bottom: Int),
}
```

Update the code so that it behaves as before. In `frame` the box is on layer 0 and both lines are on layer 1. Shifting and mirroring keep a mark's layer, and the lines of an outline are on the box's layer.

## Task 4

```text
type Proxy = { host: Option<String>, port: Option<Int> }
type Network = { proxy: Option<Proxy>, timeoutSeconds: Option<Int> }
type Profile = { displayName: Option<String>, network: Option<Network> }
type Config = { user: Option<Profile>, fallbackName: String }
```

Write `fn summary(config: Option<Config>): String`, giving `"<name> via <host>:<port>, timeout <seconds>s"`. The name is the profile's display name, or the config's fallback name when that is missing, or `"guest"` when there is no config. A missing host is `"direct"`, a missing port is 8080 and a missing timeout is 30. Anything may be missing at any level.

## Task 5

Write a function that turns a list of integers into one line of text. Normally the line looks like `[3, 5, 8]`. Callers can change the text between numbers, the opening text, the closing text, a unit written after each number (normally none), and whether ` = <sum>` is added at the end (normally not).

Then define these five values using it, all over `[3, 5, 8]`:

- `a`: the usual look.
- `b`: with unit `ms`.
- `c`: with the sum added.
- `d`: numbers separated by ` | `, with unit `kg`.
- `e`: opening `<`, closing `>`, everything else usual.
