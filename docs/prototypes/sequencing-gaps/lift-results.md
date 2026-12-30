
**1 line counter, step written bare**

```text
(args) -> { path <- orNoPath(head(drop(2, args))); t <- File.read(path); print(t) }
```

- none: refused: expected Result<a, [NoPath, ..]> but found Effect<Unit, [NotFound, ..], {fs, ..}>
- implicit: `List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>`
- class: `List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>`
- class-all: ambiguous: `Seq m, Lift Result<a, [NoPath, ..]> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<b> => List<a> -> m<b>`
- alias: `List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>`

**2 the same, step written fromResult(...)**

```text
(args) -> { path <- fromResult(orNoPath(head(drop(2, args)))); t <- File.read(path); print(t) }
```

- none: `List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>`
- implicit: `List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>`
- class: `List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>`
- class-all: ambiguous: `Seq m, Lift Effect<a, [NoPath, ..], {..}> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<b> => List<a> -> m<b>`
- alias: `List<Text> -> Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>`

**3 the whole main: handle NoPath and NotFound, provide fs**

```text
main = ((args) -> { path <- orNoPath(head(drop(2, args))); t <- File.read(path); print(t) })(args) handle { NoPath(_) -> print("usage") } handle { NotFound(p) -> print(p) } provide { fs: realFs }
```

- none: refused: expected Result<a, [NoPath, ..]> but found Effect<Unit, [NotFound, ..], {fs, ..}>
- implicit: `Effect<Unit, [], {}>`
- class: `Effect<Unit, [], {}>`
- class-all: `Effect<Unit, [], {}>`
- alias: `Effect<Unit, [], {}>`

**4 Result step after the Effect step**

```text
{ t <- File.read("a"); n <- parseRow(t); print(showInt(n)) }
```

- none: refused: expected Result<a, [BadRow, ..]> but found Effect<Unit, [..], {..}>
- implicit: `Effect<Unit, [NotFound, BadRow, ..], {fs, ..}>`
- class: `Effect<Unit, [NotFound, BadRow, ..], {fs, ..}>`
- class-all: ambiguous: `Seq m, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Result<Int, [BadRow, ..]> m<Int>, Lift Effect<Unit, [..], {..}> m<a> => m<a>`
- alias: `Effect<Unit, [NotFound, BadRow, ..], {fs, ..}>`

**5 Result step last**

```text
{ t <- File.read("a"); parseRow(t) }
```

- none: refused: expected Effect<a, [NotFound, ..], {fs, ..}> but found Result<Int, [BadRow, ..]>
- implicit: `Effect<Int, [NotFound, BadRow, ..], {fs, ..}>`
- class: refused: a step of type Effect cannot join a block of type Result: there is no Lift instance from Effect to Result
- class-all: ambiguous: `Seq m, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Result<Int, [BadRow, ..]> m<a> => m<a>`
- alias: `Effect<Int, [NotFound, BadRow, ..], {fs, ..}>`

**6 Result and Effect steps, block ends in pure**

```text
{ n <- parseRow("1"); t <- File.read("a"); pure(n) }
```

- none: refused: expected Result<a, [BadRow, ..]> but found Effect<Int, [NotFound, ..], {fs, ..}>
- implicit: `Effect<Int, [BadRow, NotFound, ..], {fs, ..}>`
- class: ambiguous: `Seq m, Lift Result<Int, [BadRow, ..]> m<a>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<b> => m<a>`
- class-all: ambiguous: `Seq m, Lift Result<Int, [BadRow, ..]> m<b>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<c>, Seq f, Lift f<b> m<a> => m<a>`
- alias: `Effect<Int, [BadRow, NotFound, ..], {fs, ..}>`

**7 the same, block written `do Effect`**

```text
do Effect { n <- parseRow("1"); t <- File.read("a"); pure(n) }
```

- none: refused: expected Result<a, [BadRow, ..]> but found Effect<Int, [NotFound, ..], {fs, ..}>
- implicit: `Effect<Int, [BadRow, NotFound, ..], {fs, ..}>`
- class: `Effect<Int, [BadRow, NotFound, ..], {fs, ..}>`
- class-all: ambiguous: `Seq m, Lift m<Int> Effect<a, [BadRow, NotFound, ..], {fs, ..}> => Effect<a, [BadRow, NotFound, ..], {fs, ..}>`
- alias: `Effect<Int, [BadRow, NotFound, ..], {fs, ..}>`

**8 Result steps only**

```text
{ a <- parseRow("1"); b <- parseRow("2"); pure(add(a, b)) }
```

- none: `Result<Int, [BadRow, ..]>`
- implicit: `Result<Int, [BadRow, ..]>`
- class: ambiguous: `Seq m, Lift Result<Int, [BadRow, ..]> m<Int> => m<Int>`
- class-all: ambiguous: `Seq m, Lift Result<Int, [BadRow, ..]> m<Int>, Seq f, Lift f<Int> m<a> => m<a>`
- alias: `Effect<Int, [BadRow, ..], {..}>`

**9 Result steps only, then used as a step of an Effect block**

```text
let sum = { a <- parseRow("1"); pure(a) }; { n <- sum; print(showInt(n)) }
```

- none: refused: expected Result<a, [BadRow, ..]> but found Effect<Unit, [..], {..}>
- implicit: `Effect<Unit, [BadRow, ..], {..}>`
- class: ambiguous: `Seq m, Lift Result<Int, [BadRow, ..]> m<a>, Lift m<a> Effect<Int, [..], {..}> => Effect<Unit, [..], {..}>`
- class-all: ambiguous: `Seq m, Seq f, Lift Result<Int, [BadRow, ..]> f<b>, Seq g, Lift g<b> f<c>, Lift f<c> m<Int>, Lift Effect<Unit, [..], {..}> m<a> => m<a>`
- alias: `Effect<Unit, [BadRow, ..], {..}>`

**10 let-bound generic helper given a Result and an Effect**

```text
let both = (ma, mb) -> { a <- ma; b <- mb; pure(pair(a, b)) }; both(parseRow("1"), File.read("a"))
```

- none: refused: expected Result<a, [BadRow, ..]> but found Effect<Text, [NotFound, ..], {fs, ..}>
- implicit: refused: expected Result<a, [BadRow, ..]> but found Effect<Text, [NotFound, ..], {fs, ..}>
- class: ambiguous: `Seq m, Lift Result<Int, [BadRow, ..]> m<a>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<b> => m<Pair<a, b>>`
- class-all: ambiguous: `Seq m, Lift Result<Int, [BadRow, ..]> m<b>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<c>, Seq f, Lift f<Pair<b, c>> m<a> => m<a>`
- alias: `Effect<Pair<Int, Text>, [BadRow, NotFound, ..], {fs, ..}>`

**11 the same helper, its result used as a step before print**

```text
let both = (ma, mb) -> { a <- ma; b <- mb; pure(pair(a, b)) }; { p <- both(parseRow("1"), File.read("a")); print("ok") }
```

- none: refused: expected Result<a, [BadRow, ..]> but found Effect<Text, [NotFound, ..], {fs, ..}>
- implicit: refused: expected Result<a, [BadRow, ..]> but found Effect<Text, [NotFound, ..], {fs, ..}>
- class: ambiguous: `Seq m, Lift Result<Int, [BadRow, ..]> m<a>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<b>, Lift m<Pair<a, b>> Effect<c, [..], {..}> => Effect<Unit, [..], {..}>`
- class-all: ambiguous: `Seq m, Seq f, Lift Result<Int, [BadRow, ..]> f<b>, Lift Effect<Text, [NotFound, ..], {fs, ..}> f<c>, Seq g, Lift g<Pair<b, c>> f<d>, Lift f<d> m<e>, Lift Effect<Unit, [..], {..}> m<a> => m<a>`
- alias: `Effect<Unit, [BadRow, NotFound, ..], {fs, ..}>`

**12 step is a parameter; the function is then given a Result**

```text
((r) -> { x <- r; t <- File.read(x); print(t) })(orNoPath(head(args)))
```

- none: refused: expected Effect<Text, [NotFound, ..], {fs, ..}> but found Result<Text, [NoPath, ..]>
- implicit: refused: expected Effect<Text, [NotFound, ..], {fs, ..}> but found Result<Text, [NoPath, ..]>
- class: `Effect<Unit, [NotFound, NoPath, ..], {fs, ..}>`
- class-all: ambiguous: `Seq m, Lift Result<Text, [NoPath, ..]> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>`
- alias: `Effect<Unit, [NotFound, NoPath, ..], {fs, ..}>`

**13 the same, bound with let first**

```text
let f = (r) -> { x <- r; t <- File.read(x); print(t) }; f(orNoPath(head(args)))
```

- none: refused: expected Effect<Text, [NotFound, ..], {fs, ..}> but found Result<Text, [NoPath, ..]>
- implicit: refused: expected Effect<Text, [NotFound, ..], {fs, ..}> but found Result<Text, [NoPath, ..]>
- class: `Effect<Unit, [NotFound, NoPath, ..], {fs, ..}>`
- class-all: ambiguous: `Seq m, Lift Result<Text, [NoPath, ..]> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>`
- alias: `Effect<Unit, [NotFound, NoPath, ..], {fs, ..}>`

**14 Option step in an Effect block**

```text
{ x <- head(args); t <- File.read(x); print(t) }
```

- none: refused: expected Option<a> but found Effect<Unit, [NotFound, ..], {fs, ..}>
- implicit: `Effect<Unit, [NoValue, NotFound, ..], {fs, ..}>`
- class: `Effect<Unit, [NoValue, NotFound, ..], {fs, ..}>`
- class-all: ambiguous: `Seq m, Lift Option<Text> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>`
- alias: refused: expected Option<a> but found Effect<Unit, [NotFound, ..], {fs, ..}>

**15 List step in an Effect block**

```text
{ x <- single("a"); t <- File.read(x); print(t) }
```

- none: refused: expected List<a> but found Effect<Unit, [NotFound, ..], {fs, ..}>
- implicit: refused: expected List<Text> but found Effect<Text, [..], {..}>
- class: refused: a step of type List cannot join a block of type Effect: there is no Lift instance from List to Effect
- class-all: ambiguous: `Seq m, Lift List<Text> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>`
- alias: refused: expected List<a> but found Effect<Unit, [NotFound, ..], {fs, ..}>

**16 Effect step in a block whose last line is a Result, annotated Result**

```text
({ t <- File.read("a"); parseRow(t) } : Result<Int, [BadRow, ..]>)
```

- none: refused: expected Effect<a, [NotFound, ..], {fs, ..}> but found Result<Int, [BadRow, ..]>
- implicit: refused: annotation: expected Effect<Int, [NotFound, BadRow, ..], {fs, ..}> but found Result<Int, [BadRow, ..]>
- class: refused: a step of type Effect cannot join a block of type Result: there is no Lift instance from Effect to Result
- class-all: refused: annotation: a step of type Effect cannot join a block of type Result: there is no Lift instance from Effect to Result
- alias: `Effect<Int, [NotFound, BadRow, ..], {fs, ..}>`

**17 Result step in a block of a user-defined type Parser**

```text
{ c <- item; n <- parseRow(c); item }
```

- none: refused: expected Result<a, [BadRow, ..]> but found Parser<Text>
- implicit: refused: expected Result<Int, [BadRow, ..]> but found Parser<a>
- class: refused: a step of type Result cannot join a block of type Parser: there is no Lift instance from Result to Parser
- class-all: ambiguous: `Seq m, Lift Parser<Text> m<Text>, Lift Result<Int, [BadRow, ..]> m<b>, Lift Parser<Text> m<a> => m<a>`
- alias: refused: expected Effect<a, [BadRow, ..], {..}> but found Parser<Text>

**18 the same, with `instance Lift Result Parser` declared**

```text
{ c <- item; n <- parseRow(c); item }
```

- none: refused: expected Result<a, [BadRow, ..]> but found Parser<Text>
- implicit: refused: expected Result<Int, [BadRow, ..]> but found Parser<a>
- class: `Parser<Text>`
- class-all: ambiguous: `Seq m, Lift Parser<Text> m<Text>, Lift Result<Int, [BadRow, ..]> m<b>, Lift Parser<Text> m<a> => m<a>`
- alias: refused: expected Effect<a, [BadRow, ..], {..}> but found Parser<Text>

**19 hover on the Result step of program 1**

```text
((args) -> { path <- orNoPath(head(drop(2, args))); t <- File.read(path); print(t) })(args)
```

- none: refused: expected Result<a, [NoPath, ..]> but found Effect<Unit, [NotFound, ..], {fs, ..}>
- implicit: `Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>   [hover step : Result<Text, [NoPath, NotFound, ..]>]`
- class: `Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>   [hover step : Result<Text, [NoPath, NotFound, ..]>]`
- class-all: ambiguous: `Seq m, Lift Result<Text, [NoPath, ..]> m<Text>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>   [hover step : Result<Text, [NoPath, ..]>]`
- alias: `Effect<Unit, [NoPath, NotFound, ..], {fs, ..}>   [hover step : Effect<Text, [NoPath, NotFound, ..], {fs, ..}>]`

**20 a Result annotated closed, in a block that fails another way**

```text
{ n <- (closedRow("1") : Result<Int, [BadRow]>); t <- File.read("a"); print(t) }
```

- none: refused: expected Result<a, [BadRow]> but found Effect<Unit, [NotFound, ..], {fs, ..}>
- implicit: refused: NotFound is not allowed here: the type is closed and does not list it
- class: refused: NotFound is not allowed here: the type is closed and does not list it
- class-all: ambiguous: `Seq m, Lift Result<Int, [BadRow]> m<b>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>`
- alias: refused: NotFound is not allowed here: the type is closed and does not list it

**21 the same, written fromResult(...)**

```text
{ n <- fromResult((closedRow("1") : Result<Int, [BadRow]>)); t <- File.read("a"); print(t) }
```

- none: refused: NotFound is not allowed here: the type is closed and does not list it
- implicit: refused: NotFound is not allowed here: the type is closed and does not list it
- class: refused: NotFound is not allowed here: the type is closed and does not list it
- class-all: ambiguous: `Seq m, Lift Effect<Int, [BadRow], {..}> m<b>, Lift Effect<Text, [NotFound, ..], {fs, ..}> m<Text>, Lift Effect<Unit, [..], {..}> m<a> => m<a>`
- alias: refused: NotFound is not allowed here: the type is closed and does not list it
