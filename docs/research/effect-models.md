# Effect models: how pure languages handle side effects

Research for issue #4. Feeds the purity-and-effects decision; it does not make it.
Sources are primary only (language reports, official guides, the projects' own
repos, papers by the designers) and are listed at the end as `[n]`. Statements
marked **(assessment)** are this document's reading of the sources, not something a
source says. Things that could not be verified are listed under "Not verified".

## Summary

1. Every model does the same thing: a pure function may *describe* an effect but
   only something outside it (a runtime, `main`, a handler) may *perform* it. They
   differ in who performs it and how much the type says about it.
2. One opaque effect type (Haskell `IO`, PureScript `Effect`) asks least of the
   type system; Koka's effect rows ask most (row polymorphism and effect inference)
   and say most; Elm asks nothing of the types but needs an owning runtime.
3. On JavaScript the hard line is sync versus async. PureScript splits them into
   two types (`Effect`, `Aff`), Elm makes every effect an async message, GHC hides
   the split behind a shipped scheduler, Koka turns `await` into a handler.
4. How impure JS is called is a separate choice from the effect model: an unchecked
   FFI (PureScript, GHC) gives the whole JS ecosystem and voids guarantees at the
   boundary; Elm's ports keep the guarantees and give up direct calls.
5. Strict evaluation matches JavaScript and needs no runtime; laziness historically
   forced purity on Haskell but costs space predictability and, on JS, overhead.
   Purity under strict evaluation has to be enforced by the type system instead.

## Comparison

"Learning cost" is an **(assessment)**; the other columns are sourced in the
sections below.

| Model | What the type system needs | What the runtime needs | Fit with JavaScript | Learning cost |
|---|---|---|---|---|
| Haskell `IO` monad | An abstract type constructor `IO` and a way to sequence it (monad operations, `do`). No effect-specific typing rules. | Something that performs the action bound to `main`. In GHC, a runtime with a scheduler for threads, `MVar`s, exceptions. | GHC's JS and Wasm backends ship that runtime. Async JS is hidden: an import suspends a Haskell thread until a `Promise` settles; exports return `Promise`s. | High: monads up front; one coarse `IO` says little, finer control means more machinery. |
| Elm managed effects | Nothing effect-specific: `Cmd msg`, `Sub msg`, `Task x a` are ordinary data. The program must have the `init`/`update`/`subscriptions` shape. | A runtime that owns the event loop, performs commands, feeds results back as messages, and runs a task scheduler. | Every effect result arrives later as a message, so async is the only mode. No direct JS calls: ports (messages) and flags only. | Low for the language; the cost moves to architecture and interop boilerplate. |
| PureScript `Effect` + `Aff` | Same as `IO`: abstract type constructors plus monad sequencing. Two of them, so lifting between them is explicit. | `Effect`: none (it is a zero-argument JS function). `Aff`: a library-level fiber runtime (fork, kill, cancelers, supervision). | Direct. `Effect` is a JS thunk; FFI imports are plain JS exports; `Aff` converts to and from `Promise`. The FFI is unchecked. | Medium-high: monads, plus the sync/async split and FFI representation rules. |
| Algebraic effects (Koka) | Effect rows on every function type, row polymorphism, effect inference, and typing rules for handlers that discharge effects. | A way to capture and resume continuations for general operations. Koka compiles this away (evidence passing plus a monadic translation) and needs it only for non-tail-resumptive operations. | Feasible but indirect: JS has no general resumable continuations, so general handlers need a whole-program translation. Async becomes one handler over callbacks. | Low to use (direct style, inferred effects); high to design and implement. Koka itself is labelled research. |

## Haskell: the `IO` monad

**The model.** The Haskell 2010 Report integrates I/O into a pure language with a
monad: `IO` values are abstract *actions*, some primitive, combined in sequence by
the monad operations. The implementation is free to choose evaluation order but
must preserve the order of actions [1]. Peyton Jones gives the usual mental model,
`type IO a = World -> (a, World)`, and stresses that `>>=` is the only way to
combine actions and threads the world through exactly once, so the programmer
cannot duplicate or discard it [2, §2.2, §2.8]. A program is the action bound to
`main :: IO ()`; evaluating an action does nothing, performing it does [2, §2].

**Why it exists.** Before monads, Haskell 1.0 did I/O with streams
(`[Response] -> [Request]`) and an equivalent continuation-passing design. The
designers called that I/O "painfully clumsy" and a source of embarrassment, and
monadic I/O replaced it [3, §3.2, §7.1].

**What it asks of the type system.** One abstract type constructor and monad
sequencing. In GHC's usual implementation `IO` is a state-passing function over an
unforgeable world token; Clean instead passes the world explicitly and uses
uniqueness types to keep it single-threaded [2, §2.8]. Nothing in the types
distinguishes *which* effects an `IO` action has.

**Escape hatch.** `unsafePerformIO :: IO a -> a` exists and is described by its own
author as a dangerous tool for systems programmers and library writers, with proof
obligations left to the user [2, §2.6]. Purity in Haskell is therefore a
convention the type system makes easy to keep, not an absolute guarantee.

**What it asks of the runtime.** Concurrency (`forkIO`, `MVar`), exceptions and
foreign calls are all added as more `IO` primitives [2, §4-§6]. Exceptions in `IO`
are `IOError` values; an uncaught one prints and exits [1]. Blocking operations and
threads imply a scheduler.

**On JavaScript.**
- GHC's JavaScript backend has its own `foreign import javascript` convention.
  Import strings may contain arbitrary JS. Interruptible imports receive a
  continuation the JS side must call to return, which also resumes Haskell.
  Haskell callbacks are passed as plain JS functions, must be released manually,
  and their arguments are not checked. The backend relies on GHC's JavaScript
  RTS [4].
- GHC's Wasm backend JSFFI makes the async story explicit: `unsafe` imports are
  synchronous and block the whole runtime; unannotated/`safe` imports are wrapped
  in `async` functions, may use `await`, and suspend only the calling Haskell
  thread until the `Promise` settles; exports are asynchronous by default and
  return a `Promise` [5].
- **(assessment)** The programmer sees one `IO` type and blocking-style code; the
  cost is shipping a scheduler and thunk machinery in the output.

## Elm: managed effects (commands, subscriptions, ports)

**The model.** Elm code never performs an effect. `init` and `update` return a
`Cmd` value alongside the new model, and `subscriptions` returns a `Sub`; these go
to the runtime system, which does the work and feeds the result back into `update`
as a `Msg` [6][7]. The guide's own framing: programs "command" the runtime (HTTP,
randomness) and "subscribe" to things (time) [6].

**Tasks.** `Task x a` is a description of an asynchronous operation that may fail
with `x` or succeed with `a`; it is chained with `andThen` and does nothing until
turned into a command with `Task.perform` or `Task.attempt` [8]. The failure type
is in the type; a task that cannot fail uses an uninhabited error type [8]. Tasks
run on a scheduler in kernel code; `Process.spawn` runs a task in a lightweight
process and `Process.kill` aborts it, including an in-flight HTTP request [9].

**What it asks of the type system.** Nothing special. `Cmd`, `Sub` and `Task` are
ordinary parameterised types; there is no monad abstraction and no effect
annotation. The constraint is structural: a program is a `Program flags model msg`
built by a `Browser.*`/`Platform.worker` constructor [6][10].

**What it asks of the runtime.** Everything effectful: rendering, event dispatch,
performing commands, managing subscriptions, the task scheduler, and "effect
manager" routing between the app and each kind of effect [6][10].

**Interop with JavaScript.**
- Elm has no traditional FFI; arbitrary JS cannot be called at arbitrary
  times [11].
- Ports send messages out to JS subscribers and receive messages in. The guide
  recommends `Json.Encode.Value` payloads, few rich ports rather than many small
  ones, and thinking about which side owns state rather than wrapping each JS
  function. Port modules are allowed in applications, not packages [12].
- The stated reasons: direct JS calls would reintroduce exceptions and mutation
  and undo the guarantees; all packages stay written in Elm, which keeps them
  portable and auditable; the compiler may assume all code is pure; and no calling
  convention is frozen. The stated costs: Elm cannot piggyback on the JS ecosystem,
  and the author calls it a longer, harder path that is not for everyone [11].
- The ports page says nothing about promises. A request/response to JS is two
  ports and a round trip through `update` **(assessment** from [12]**)**.

## PureScript: `Effect` and `Aff`

**`Effect`.** Values have no side effects by default. `Effect a` is the standard
type for "native" effects: console, randomness, exceptions, mutable state, DOM,
network [13]. It is a foreign data type with `Functor`/`Apply`/`Applicative`/
`Bind`/`Monad` instances [14]. Its runtime representation is a zero-argument JS
function: `pureE(a)` returns `function () { return a; }` and `bindE` runs
`f(a())()` [15]. The module's own description is a typed API that still generates
efficient JavaScript [14]. It is synchronous.

**`Aff`.** An asynchronous effect monad and threading model [16]. An `Aff a` either
fails with an exception or yields an `a`, and is built from `Effect` with
`makeAff` (callback plus a `Canceler`) or `liftEffect` [17]. It provides fibers
(`forkAff`, `joinFiber`, `killFiber`), cancelers, `bracket` with uncancellable
acquire/release, supervision, and a `ParAff` applicative for parallel and racing
composition; it is stack-safe within a fiber [17]. Code reads as sequential `do`
blocks but runs without callbacks; forking does not create a thread because JS is
single-threaded [18]. An `Aff` is started from `Effect` with `launchAff`/`runAff`,
so `main :: Effect Unit` typically launches one [16][17].

**What it asks of the type system.** As for `IO`: abstract type constructors and
monad sequencing (PureScript has type classes and `do`). The sync/async
distinction is two distinct types joined by `liftEffect` [18].

**What it asks of the runtime.** The language has no runtime system; the docs give
strict evaluation as the reason that is possible [19]. `Aff`'s fiber scheduler is a
library implemented in foreign JS [17].

**Interop with JavaScript.**
- A foreign module is a JS file beside the PureScript module; each export is
  declared with `foreign import name :: Type` [20].
- Functions are curried, so multi-argument JS functions need `Fn2`..`Fn10`
  wrappers or hand-curried JS [20]. A JS function that performs effects as soon
  as it gets its arguments must not be typed as a pure `FnN`; `EffectFnN` exists
  to type such functions directly instead of hand-writing curried thunks, which
  the module calls tiresome and error-prone [21].
- The compiler does not check foreign types. The FFI guide says using it voids
  the typechecker's warranty to a degree, and that `null`/`undefined` results must
  be sanitised by the author [20].
- Promises: `Promise.Aff` (`purescript-js-promise-aff`) converts both ways with
  `toAff`, `toAffE` and `fromAff`; a rejection value is coerced to an `Error` [22].

## Algebraic effects: Koka

**The model.** Every function type carries the effects the function may have.
No effect is `total`; `exn` is exceptions; `div` is possible non-termination;
`pure` is `exn` plus `div` (Koka's name for Haskell's notion of purity); `st<h>`
is mutable state; `io` is everything [23, §2.2, §3.2]. Effects combine into rows
such as `<div,exn,ndet>`, and `<l|e>` extends a row variable [23, §3.2.2, §3.2.3].

**Typing.** Effects are inferred; signatures are optional. Higher-order functions
are effect-polymorphic: `map : (list<a>, (a) -> e b) -> e list<b>` has exactly the
effect of its argument [23, §3.2.3]. The original paper bases this on
Hindley-Milner inference with row polymorphism using duplicate labels, and claims
a semantic guarantee: an expression typed without `exn` never throws an unhandled
exception. Local state can be encapsulated so a function using mutation is still
typed as pure from outside, as with Haskell's `runST` [24][23, §3.2.5].

**Handlers.** An `effect` declares operations; a handler gives them meaning and
removes the effect from the type. A `ctl` operation receives a first-class
`resume`, which it may call once, never (exception-like), or more than once.
Handlers replace built-in exceptions, iterators and async/await and compose with
each other [23, §3.4]. Most operations are *tail-resumptive* (resume exactly once,
last); declared as `fun`/`val` they run as direct calls at roughly the cost of a
virtual method call, with no stack capture [23, §3.4.3].

**What it asks of the type system.** The most of the four: effect rows on all
function types, row polymorphism, inference, and handler typing. Koka's core is
described as higher-rank and impredicative [23, §2.1].

**What it asks of the runtime.** General `ctl` operations need to yield to the
handler, capture the stack and resume later. Koka implements this by compilation:
generalized evidence passing hands handler evidence to call sites, and a monadic
translation reduces handlers to plain lambda calculus that the authors say
compiles efficiently to many targets; with Perceus reference counting Koka
compiles to C with no garbage collector or runtime system [23, §2.4, §3.4.3][25].
Effects declared `linear` skip the monadic translation altogether [23, §3.4.3].

**On JavaScript.**
- Leijen's 2017 report implements async/await as a library using only handlers,
  in Koka compiled to JavaScript and running on Node.js and in the browser. The
  whole async effect is one `await` operation that takes a callback-registering
  function; cancellation, timeouts and interleaving are built on top [26].
- The current book lists a JavaScript backend (updated to ES6 modules and BigInt
  in 2021) and Wasm via the C backend, but says async libraries are among the main
  things still lacking; an initial `std/async` module is listed in the v3.2.8
  release notes. Koka v3 is labelled a research language not ready for
  production [23, §1][27].
- **(assessment)** JavaScript has no multi-shot continuations, so a JS target must
  either translate effectful code (Koka's route) or restrict operations to
  tail-resumptive ones, which need only ordinary calls.

## Strict versus lazy evaluation

**What Haskell specifies.** Function application is non-strict: an argument is
evaluated only when required [28]. "Lazy" (call-by-need) is one implementation of
non-strict semantics [3, §3.1].

**What laziness bought.**
- Purity. With demand-driven evaluation it is "more or less impossible" to
  perform side effects reliably from a function call, so a lazy language had to be
  pure. The designers' retrospective is that the biggest benefit of laziness was
  that it "kept us pure" and so led to monadic I/O [3, §3.2]. Peyton Jones's
  example: in a lazy language a list of `printChar` calls prints nothing if only
  its length is taken; laziness and side effects are incompatible in
  practice [2, §1].
- Modularity. The designers cite Hughes's "Why functional programming matters" as
  the manifesto for lazy programming [3, §3.1]. (The Hughes paper itself was not
  retrieved; see "Not verified".)

**What it costs.**
- Time: call-by-need is usually slower than call-by-value by a significant
  constant factor, from delaying evaluation and updating thunks [3, §3.1].
- Space: the "much more important problem" is that even experienced programmers
  find the space behaviour of lazy programs very hard to predict. Abstracting from
  evaluation order abstracts from object lifetimes, which produces space leaks;
  one profiled case study improved peak space by two orders of
  magnitude [3, §3.1, §10.2].
- Semantics: `seq` and strict data fields were added to fight this. `seq` is
  available at every type, distinguishes `⊥` from `\x -> ⊥`, and weakens
  parametricity; the Report says it is usually used to avoid unneeded
  laziness [28][3, §10.3].
- The designers conclude the strict/lazy divide is no longer all-or-nothing [3, §3.1].

**The other direction.** A pure language need not be lazy, but the Haskell
designers observe that most pure languages are, because in a call-by-value
language the temptation to allow unrestricted side effects in functions is "almost
irresistible" [3, §3.2]. Strict languages get away with side-effecting functions
by making evaluation order part of the language definition [2, §1].

**Why PureScript is strict.** Stated directly: the strategy matches JavaScript, so
interop and the FFI are simple; no runtime system or complicated output is needed;
and laziness on top of JavaScript carries unavoidable overhead [19].

**Why Elm is strict.** The designer's thesis argues, for FRP, that laziness permits
space and time leaks, that every Haskell-embedded FRP library suffers from them,
and that a strict host language solves the problem; it also notes JavaScript is
strict. Its core calculus is call-by-value [29, §2, §3]. This is the 2012 rationale
for an earlier, signal-based Elm; no current official Elm document stating the
reason was found.

**Koka.** Strict: an expression in parentheses is always evaluated before the
call; delaying is explicit, by passing a function (brace syntax) [23, §2.1].
Non-termination is tracked as the `div` effect rather than being implicit [23, §2.2].

## Implications for Pynkie

Trade-offs only; the choice belongs to the purity-and-effects ticket.

**1. One opaque effect type (`IO`/`Effect` style).**
- Needs: a nominal type constructor and a sequencing form. TypeScript-like
  syntax would need something to play the role of `do`.
- Gains: simplest to specify; `Effect` shows it can compile to a plain JS thunk
  with no runtime [15].
- Costs: types say "some effect" and nothing more; purity holds only as far as the
  FFI and any `unsafePerformIO`-like escape are trusted [2][20].

**2. Sync and async as separate types (`Effect` + `Aff` style).**
- Gains: mirrors JavaScript's own split, where `await` is legal only in async
  functions and module top level [30]; `Aff` adds cancellation and resource
  safety that `Promise` lacks [17].
- Costs: two worlds and explicit lifting [18]; a fiber runtime in the output; a
  decision on whether an async value *is* a `Promise` or converts to one [22].

**3. Managed effects (Elm style).**
- Gains: no effect typing at all; strongest guarantees, since impure code cannot
  be reached from the language [11].
- Costs: mandatory runtime and architecture; all interop through messages; the
  JS ecosystem is not directly usable, which Elm's author names as a real
  cost [11]. Sits oddly with a "variant of TypeScript" positioning
  **(assessment)**.

**4. Effect rows and handlers (Koka style).**
- Gains: types say which effects; inference keeps signatures light; async,
  exceptions and generators become library handlers rather than language
  features [23][26].
- Costs: the largest type-system and compiler investment; general handlers on JS
  need a monadic translation of effectful code [25]; the reference implementation
  is still research-grade with incomplete async libraries [23][27].
- A middle option the sources suggest: effect rows for tracking, with operations
  restricted to tail-resumptive ones, which compile to ordinary calls [23, §3.4.3].
  Whether that restriction still expresses async on JS was not established here.

**5. The FFI is a separate axis.** Options seen: unchecked foreign imports with
representation rules the author must follow (PureScript [20][21], GHC [4]);
`Promise`-aware imports where the compiler generates the async glue (GHC
Wasm [5]); or message passing only (Elm [12]). The first two make every guarantee
conditional on hand-written declarations being honest.

**6. Evaluation order.** Strict matches the target, needs no thunk runtime and
keeps space behaviour predictable [19][3]; purity must then be enforced by the
type system because nothing else prevents effects in functions [3, §3.2]. Lazy
would need a runtime and pays overhead on JS [19], and no source examined here
argues for it on a JS target. Koka shows non-termination can be tracked as an
effect in a strict language if totality matters [23].

**Open questions the sources do not settle.**
- Whether TypeScript's existing `Promise`/`async` typing could serve as the async
  effect type directly. None of the four languages does this.
- How much of an effect-row system can be inferred alongside TypeScript-style
  structural types and subtyping; Koka's inference is Hindley-Milner based [24].

## Not verified

- **Elm's current rationale for strictness.** Only the 2012 thesis [29] was found.
- **Hughes, "Why functional programming matters".** Not retrieved (download
  failed); cited only as referenced by [3].
- **Pursuit API pages** for `Effect` and `Aff` were blocked to automated fetches;
  the same doc comments were read from the GitHub sources [14][15][17][21].
- **Koka's JavaScript backend today.** [26] (2017) demonstrates async on JS; the
  current book confirms a JS backend exists but not that v3 supports the full
  handler and async story on it.
- **Elm ports and promises.** The ports page is silent; the two-port
  request/response pattern is an inference.
- **Learning-cost column** and all items marked (assessment) are judgments.
- **Bundle size and performance** of each model on JS were not researched.

## Sources

1. Haskell 2010 Language Report, ch. 7 "Basic Input/Output". https://www.haskell.org/onlinereport/haskell2010/haskellch7.html
2. S. Peyton Jones, "Tackling the Awkward Squad: monadic input/output, concurrency, exceptions, and foreign-language calls in Haskell" (2001). https://www.microsoft.com/en-us/research/wp-content/uploads/2016/07/mark.pdf
3. P. Hudak, J. Hughes, S. Peyton Jones, P. Wadler, "A History of Haskell: Being Lazy with Class" (HOPL III, 2007). https://www.microsoft.com/en-us/research/wp-content/uploads/2016/07/history.pdf
4. GHC User's Guide, "FFI and the JavaScript Backend". https://ghc.gitlab.haskell.org/ghc/doc/users_guide/javascript.html
5. GHC User's Guide, "Using the GHC WebAssembly backend" (JavaScript FFI). https://ghc.gitlab.haskell.org/ghc/doc/users_guide/wasm.html
6. Elm Guide, "Commands and Subscriptions". https://guide.elm-lang.org/effects/
7. Elm Guide, "HTTP". https://guide.elm-lang.org/effects/http.html
8. elm/core 1.0.5, `Task` module source. https://github.com/elm/core/blob/1.0.5/src/Task.elm
9. elm/core 1.0.5, `Process` module source. https://github.com/elm/core/blob/1.0.5/src/Process.elm
10. elm/core 1.0.5, `Platform` module source. https://github.com/elm/core/blob/1.0.5/src/Platform.elm
11. Elm Guide, "Limits of Elm/JS Interop". https://guide.elm-lang.org/interop/limits.html
12. Elm Guide, "Ports". https://guide.elm-lang.org/interop/ports.html
13. purescript-effect README. https://github.com/purescript/purescript-effect/blob/master/README.md
14. purescript-effect, `Effect.purs`. https://github.com/purescript/purescript-effect/blob/master/src/Effect.purs
15. purescript-effect, `Effect.js`. https://github.com/purescript/purescript-effect/blob/master/src/Effect.js
16. purescript-aff README. https://github.com/purescript-contrib/purescript-aff/blob/main/README.md
17. purescript-aff, `Effect/Aff.purs`. https://github.com/purescript-contrib/purescript-aff/blob/main/src/Effect/Aff.purs
18. purescript-aff documentation. https://github.com/purescript-contrib/purescript-aff/blob/main/docs/README.md
19. PureScript documentation, "Differences from Haskell". https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md
20. PureScript documentation, "The Foreign Function Interface". https://github.com/purescript/documentation/blob/master/guides/FFI.md
21. purescript-effect, `Effect/Uncurried.purs`. https://github.com/purescript/purescript-effect/blob/master/src/Effect/Uncurried.purs
22. purescript-js-promise-aff README and `Promise/Aff.purs`. https://github.com/purescript-contrib/purescript-js-promise-aff
23. The Koka Programming Language (book). https://koka-lang.github.io/koka/doc/book.html
24. D. Leijen, "Koka: Programming with Row-polymorphic Effect Types" (2014). https://arxiv.org/abs/1406.2061
25. N. Xie, D. Leijen, "Generalized Evidence Passing for Effect Handlers" (ICFP 2021, extended version MSR-TR-2021-5). https://www.microsoft.com/en-us/research/publication/generalized-evidence-passing-for-effect-handlers/
26. D. Leijen, "Structured Asynchrony with Algebraic Effects" (MSR-TR-2017-21). https://www.microsoft.com/en-us/research/publication/structured-asynchrony-algebraic-effects/
27. koka-lang/koka README. https://github.com/koka-lang/koka/blob/master/readme.md
28. Haskell 2010 Language Report, §6.2 "Strict Evaluation". https://www.haskell.org/onlinereport/haskell2010/haskellch6.html
29. E. Czaplicki, "Elm: Concurrent FRP for Functional GUIs" (thesis, 2012). https://elm-lang.org/assets/papers/concurrent-frp.pdf
30. MDN Web Docs, `await` operator. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await
