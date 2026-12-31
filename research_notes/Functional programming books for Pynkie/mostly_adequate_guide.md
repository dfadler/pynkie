# Professor Frisby's Mostly Adequate Guide to Functional Programming: notes for Pynkie

Read: all 146 PDF pages as extracted text (chapters 1 to 12, appendices A to C), cited by chapter and PDF page.
Not seen: diagrams and images; exercises were skimmed, not solved.
The PDF has no monoid chapter: chapter 12 announces it (p125) and the appendices follow.

## 1. The teaching order

### Takeaway
The guide earns each abstraction with a pain before naming it, and it delays type signatures until the reader has already written curried and composed code. Effects appear as "containers you can map over" before the word monad is used.

### Findings
- Order: mutation bug and algebra (ch1 p11-14), first-class functions (ch2), purity (ch3), currying (ch4), composition, point-free and category laws (ch5), a small app and one law-driven refactor (ch6), Hindley-Milner signatures (ch7), Container, functor, Maybe, Either, IO, Task (ch8), pointed and monad (ch9), applicative (ch10), natural transformations (ch11), traversable (ch12).
- The functor is shown first and named afterwards, with a remark that it could as well be called Mappable (ch8 p61).
- Ch1 opens with a wrong answer caused by shared mutation, then fixes it using arithmetic the reader already knows (p11-14).
- Likely sticking points for a JS reader (inferred from where the author slows down): right-to-left composition (p35-36), arity mistakes inside compose (p38), curried arrow signatures and `reduce` (p54-56), getting a value "out" of Maybe (p65), `map` versus `chain` depth (p93), `ap` needing curried functions (p100-102), the `traverse` reducer (p121-122).

### For Pynkie
- Teaching path for TypeScript readers: immutability bug, then pipes, then `Option` and `Result`, then `Effect`, then classes and laws. Each name arrives after its use. `Mappable` (ADR 0029) already matches the guide's plain-word aside.
- `Effect` is one built type, so the docs need not take the reader through IO, then Task, then Either nested in Task (ADR 0002, 0006).

## 2. First-class functions and method hazards

### Takeaway
The first habit to unlearn is wrapping a function just to call it. In JavaScript the unwrapped form is unsafe when the function depends on `this` or on argument count.

### Findings
- Redundant wrappers add names and break when the inner function's arguments change (ch2 p16-18).
- Passing a method bare loses its receiver unless bound; the author avoids `this` altogether (p19).
- Specific parameter names (articles) hide that a function is generic (p18).

### For Pynkie
- No `this`, and a declared parameter count (ADR 0008), make passing a function by name always safe. Say this in the docs; a TypeScript writer expects the `bind` trap.
- Foreign declarations of methods should bind the receiver in the glue so the trap does not re-enter (ADR 0005, 0014; inference).

## 3. Purity and equational reasoning

### Takeaway
Purity is sold by what it buys: caching, honest dependencies, easy tests, substitution and parallelism. The guide also admits that wrapping an effect in a thunk is only a first step.

### Findings
- Definition of side effect and a list of everyday ones, with `slice` against `splice` as the JS example (ch3 p20-22).
- Dependencies passed as arguments make signatures honest and tests easy; the guide notes this gets tedious and defers a fix (p25-27).
- Substituting equals for equals reduces a small game function step by step (p27-28).
- JavaScript undermines the guide's own helpers: the appendix `reverse` and `sortBy` mutate their input (appC p144), and `memoize` keys on JSON text (ch3 p25).

### For Pynkie
- The pain the guide defers is what `service` and `provide` solve (ADR 0014). This is a good before-and-after docs page.
- Library `sort` and `reverse` return new lists (ADR 0021, 0029); state the difference from JavaScript on hover.
- Equational reasoning could be a tool: an editor action that inlines a pure call or applies a law is safe in Pynkie (idea; needs a design).

## 4. Currying, data-last and partial application

### Takeaway
The guide's whole style rests on a hand-applied `curry` wrapper and on putting the data last. Both are conventions in JavaScript; Pynkie has made them language facts.

### Findings
- Data goes last so that partial application yields a useful function (ch4 p30-31). Lodash's data-first order forces a wrapper lambda (p31-32).
- The appendix `curry` uses `fn.length` (appA p127), which defaults and rest parameters distort (inference from JS semantics).
- Variadic `compose` and fixed `liftA2`, `liftA3` exist because auto-currying needs a known arity (ch10 p102-103).
- Composing a two-argument `map` without applying its function fails only at run time, with an unrelated error (ch5 p38-39).

### For Pynkie
- ADR 0008 removes the need for `curry`: data last, holes, omission in Curry, and `|>` filling the last argument. The p38 mistake becomes a type error; make it an entry in the error-message corpus, stating parameter counts in words (ADR 0018).
- A silent under-application in JavaScript is an explicit `_` in Paren. That is more visible than the guide's style and probably easier for this audience (inference).
- Readers of guides like this read `a -> b -> c` as an ordinary two-argument function. In Pynkie it is a function returning a function (ADR 0018). The diagnostic should say so.

## 5. Composition, point-free style and debugging

### Takeaway
Composition is the design principle the guide ranks above all others, with point-free style as a useful but risky consequence. Its debugging answer is an impure logging function spliced into the pipeline.

### Findings
- `compose` is right-to-left to mirror mathematics; associativity lets any run of steps be extracted and named (ch5 p35-37).
- Point-free removes names and forces small functions, but can hide intent; the author says to use it only where it helps (p37-38).
- A curried `trace(tag, x)` logs and passes through (p38-39).
- The guide must use `intercalate` for string joining because `join` is taken by monads (p38 note).

### For Pynkie
- `|>` reads left to right, which matches method chains. `Function.compose` exists (library names sheet on the prototype branch).
- With declared parameter counts there is no variadic `compose(f, g, h)`. Open question: does `_ |> String.trim |> String.toUpperCase` make a function under ADR 0008's hole rule? If so, that is Pynkie's point-free composition with no new operator. Prototype it, and check how far the hole reaches inside a call argument.
- `dbg` (ADR 0014) replaces `trace`. It should return its argument, take an optional label and work as a pipe step: `xs |> dbg |> List.length`. ADR 0014 does not say it returns the value. Tracepoints cover point-free code without editing source.
- Hover on each `|>` step should show the intermediate type, which answers the question `trace` was used for at p39.

## 6. Signatures, parametricity and free theorems

### Takeaway
Signatures are presented as the best documentation and as a source of guaranteed rewrites. In JavaScript they are comments that nothing checks, and the guide's own code shows the cost.

### Findings
- Signatures describe behaviour; type variables and grouping of arrows explain partial application (ch7 p53-55).
- Polymorphism narrows what a function can do, enabling signature search and free theorems such as moving `map` across `filter` or `head` (p56-57).
- Constraints are written before a fat arrow (p58).
- Drift and defects that a checker would catch (my reading): `match` returns matches on p30 but a boolean in appendix C p143; `IO.prototype.join` is an arrow function using `this` (p88); `isNothing` is a getter but is called as a method (p88); `Right.traverse` appears to lack a `return` (appB p134).

### For Pynkie
- Checked signatures with full inference (ADR 0003) and required annotations on published exports (ADR 0011) give what the guide asks comments to do.
- Add signature search to `pynkie query` (ADR 0007, 0015): find functions by type shape.
- Free theorems hold only without type inspection, crashes or forgeable equality. Keep parametricity true (no runtime type tests on type variables), and it can back optimisations and lints.
- Inferred constraints (ADR 0027) mean a reader may never see `where`; hover must show it.

## 7. Option and Result in place of null and throw

### Takeaway
Maybe makes absence visible and Either adds the reason, with plain functions lifted by `map`. The guide's null-checking Maybe is a teaching shortcut that conflates "no value" with a null value.

### Findings
- Maybe skips the function when the value is null or undefined (ch8 p62-63); APIs returning it force the caller to deal with absence (p64-65).
- Real implementations use two cases, so that null can still be a value and `map` stays parametric (p66, appB p138).
- `maybe` and `either` fold both branches into one result (p65, p69-70).
- `throw` is replaced by `Left`; ordinary functions stay unaware of containers and are lifted (p66-69).
- Friction: people resent checks when they know the value exists (p66).

### For Pynkie
- `Option` as a real sum type, no null, and `match` cover `maybe` and `either` (ADR 0017, 0021, 0029). `withDefault` and `flatMap` are the everyday helpers.
- A field access that yields `Option` is common in the guide (`safeProp`, `safeHead`). Open question for a TypeScript audience: what do `a?.b?.c` and `??` do? A JS writer will type them. ADR 0017 reserves `?name`, so design the diagnostic or the sugar on purpose.
- For "I know it exists", offer a type-level answer (a non-empty list type, or a pattern that proves it) before a crash function (ADR 0012 lists explicit crash).

## 8. Effects: IO, Task and promises

### Takeaway
IO and Task are descriptions that run only when the caller says so, and Task carries its failure case. The guide rejects promises because they start eagerly, then has to nest Task, Either and IO by hand.

### Findings
- IO stores a thunk; `map` only extends the computation; running is renamed to `unsafePerformIO` as a warning (ch8 p71-74).
- Task runs on `fork` with error and success callbacks and absorbs Either for async failures (p74-76).
- A config-loading example ends with `Task Error (Either Error (IO DbConnection))` (p77).
- The guide shows Promise and Task converting both ways and calls them isomorphic (ch11 p114). That ignores eagerness and promise flattening (inference).

### For Pynkie
- `Effect` covers IO, Task and Either in one value, with typed failures and services (ADR 0002, 0006), and `Result` steps join an effect block (ADR 0022). The p77 type collapses to one `Effect`. This is the strongest selling page Pynkie could write.
- The foreign boundary must treat a promise-returning function as something to call later, never wrap an already-started promise (ADR 0005, 0019).
- `Effect<A, E>` exported as a function returning a promise (ADR 0019) gives JavaScript callers the laziness the guide wants without a `fork` method.

## 9. map, flatMap and combining independent values

### Takeaway
The guide separates dependent steps (monad) from independent ones (applicative) and says to use the weaker one when it is enough. Its JavaScript library then implements `ap` through `chain`, so the promised concurrency is lost.

### Findings
- `join` flattens one layer and `chain` is map then join; nested closures give variable binding and early stop (ch9 p87-93).
- Monads stop at the first failure and run in order, so they cannot collect validation errors or fire requests together (p96, p99-100).
- `ap` and `liftA2` combine independent values; two HTTP calls are said to start together (ch10 p101-103).
- Deriving `ap` from `chain` gives up concurrency (p105), and the appendix `IO` and `Task` do exactly that (appB p136, p140).
- List traversal over Either uses `ap`; reading the code, a later failure overrides an earlier one, against the prose claim on p121 (appB p133, p137; inference, not run).

### For Pynkie
- `<-` in `do` is the closure nesting of p92, solved (ADR 0008, 0017).
- ADR 0029's central classes are `Mappable` and `Seq`, with nothing for combining independent values, and no ADR mentions parallelism. Design it: for `Effect`, named `Effect.all` (sequential) and a clearly named concurrent form, over tuples and records, keeping each element's type and merging failures and services. For validation, a result type or function that accumulates errors through an `Additive` error.
- Do not let an independent-combine silently mean sequential in one type and concurrent in another. If it becomes a class (name open, perhaps `Zippable`), state the law that ties it to `bind`, or state that it need not agree.
- ADR 0027's rule of one instance per type means accumulating validation needs its own type, not a second instance on `Result`.

## 10. Conversions between containers, and traverse

### Takeaway
Mixed container types are the guide's sharpest practical pain. Its two remedies are converting to the strongest type and flipping the layers with `sequence` or `traverse`.

### Findings
- A comment-saving pipeline reaches several levels of `map` before conversions flatten it into Task (ch11 p111, p115).
- A natural transformation commutes with `map`, so conversions can be moved for fusion (p112-114).
- Homogenizing tends to end at the most powerful effect type (p116).
- `traverse` turns a list of tasks into a task of a list, like `Promise.all` but generic (ch12 p118, p122); order of layers decides between keeping the good ones and all or nothing (p120).
- An `of` argument is needed only because JavaScript cannot infer the target type (p119-120).

### For Pynkie
- ADR 0022 removes the `Result` conversions inside effect blocks; `Option.toResult` and `Effect.fromOption` name the rest. The error for a bare `Option` step should offer the fix, as decided.
- `traverse` is needed from the first library: `List.map` producing a list of effects is the first thing a user will write. Spell it for guessing (`Effect.all(effects)` and `Effect.forEach(items, f)` or similar), and add `Result.all` and `Option.all`.
- A generic `Traversable` class fits ADR 0010 (higher-kinded class, open first parameter) and needs no `of` argument. It can sit under the concrete names.
- A diagnostic for "list of effects where an effect of a list was expected" should name the function.

## 11. Laws as contracts and as refactoring

### Takeaway
Every interface comes with laws written as runnable equations. The guide's claim is that an interface without laws is just indirection, and it uses laws to fuse and reorder code.

### Findings
- Composition: associativity and identity (ch5 p36, p41).
- Functor: identity and composition (ch8 p78); used to fuse two maps into one in the app (ch6 p51-52).
- Monad: join associativity and identity, then the Kleisli form (ch9 p94-96).
- Applicative: identity, homomorphism, interchange, composition (ch10 p106-107), with `map`, `ap` derivable from stronger operations (p104-105).
- Natural transformation (p112); traversable identity, composition, naturality, which permit fusing traversals (ch12 p123-125).
- Laws are checked by hand on sample values; property testing is suggested (p26, p124).

### For Pynkie
- Extend `Seq.checkLaws` (ADR 0029) to `Mappable.checkLaws`, `Eq`, `Ord` and the numeric ladder, using ADR 0025 generators. Deriving could emit the check.
- Since `List` is an array (ADR 0021), map fusion saves an allocation per stage. It is valid for pure functions; a release build could fuse `map |> map` chains.
- Derive `Mappable` from `Seq` by default, as p105 does (check against ADR 0027 defaults across a superclass).
- `String` and `List` joining `Additive` (ADR 0029) is a monoid under a guessable spelling. The missing monoid chapter leaves open how to fold by a second monoid (product, max, first) under one instance per type: pass values, not wrapper types, as ADR 0025 does for generators.

## 12. Names and what makes it fun

### Takeaway
The author keeps apologising for names (`liftA2`, `mappend`, `chain`), which is direct evidence against carrying them over. The fun comes from a consistent narrator, absurd examples and code the reader can run.

### Findings
- `chain`, `flatMap`, `>>=` are aliases; the author prefers `flatMap` as most accurate (ch9 p90). `of` is also known as pure, point, unit, return (p85). `liftA2` and `mappend` are called strange (p99, p103).
- Headings are puns; examples use seagulls, fortune telling and bands; exercises run in the browser or with tests (ch4 p32-33).
- A support package holds every function in the book (p8, p32).

### For Pynkie

| Guide | Guessable for TypeScript? | Pynkie |
|---|---|---|
| `map`, `filter`, `reduce` | yes | same (ADR 0029) |
| `chain` | partly (promise libraries) | `flatMap` in modules, `bind` in `Seq`: two names for one thing, and ADR 0025 also mentions `chain` |
| `of` | yes (`Array.of`) | `pure` in `Seq`: a Haskell habit; consider what a JS writer would type |
| monadic `join` | no, clashes with string join | use `flat` or `flatten`; `Array.prototype.flat` is the guess |
| `head`, `prop` | no | `first`, `_.name` |
| `Maybe`, `Either` | no | `Option`, `Result` |
| `ap`, `liftA2` | no | design under theme 9 |
| `sequence`, `traverse` | no | `all`, as in `Promise.all` |
| `unsafePerformIO`, `fork` | no | only the runtime runs effects (ADR 0002) |

- Fun to copy: a docs tour with one recurring small program, runnable snippets in both syntaxes (ADR 0004), and exercises graded by `pynkie test`.
- Open question: should the guessable aliases a reader brings (`chain`, `andThen`, `of`, `head`) produce errors that name the Pynkie spelling, as ADR 0017 does for `=>` and `const`?

## Gaps
- The monoid chapter and the planned later parts (p10) are not in this PDF.
- Diagrams and images were not viewed; the text extraction (macOS PDFKit) breaks some code lines, so the suspected missing `return` on p134 and similar defects were not run or checked against the upstream repository.
- Exercises were skimmed only.
- Of the library names sheet (prototype branch) only the function-name table and search hits were read. That table gives `Effect` just `map`, `flatMap`, `fromResult` and `fromOption`, with no `all` or `traverse`; `List` has `zip`.
- No text addressed to a model was found in the source.
