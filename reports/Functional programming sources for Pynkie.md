# Functional programming sources for Pynkie

A second pass after the book notes in [pynkie#97](https://github.com/dfadler/pynkie/pull/97), which was closed unmerged. Six reading notes in [research_notes/Functional programming sources for Pynkie](../research_notes/Functional%20programming%20sources%20for%20Pynkie/) cover Okasaki's thesis, Harper's *Programming in Standard ML*, Van Roy and Haridi (two notes), King and Syme on abstraction and recursion, and Haxl, structured concurrency and the laziness debate.

Nothing here proposes cutting a feature. The designs are proposals; none is built or prototyped.

## Claims this report rests on

| claim | source | status |
|---|---|---|
| `[x, ...acc]` is warned about, not rewritten | ADR 0021 | verified |
| A function with no parameters has no type; `() -> T` is an error | ADR 0018 | verified |
| `_` makes `f(_, b)` mean `x -> f(x, b)`, with nothing on when `b` is evaluated | ADR 0008 | verified for the meaning; the silence by keyword search |
| A child task cannot outlive its parent | ADR 0006 | verified |
| No ADR decides short-circuiting, what `pub type` exports, recursion in local definitions, or the order top-level values are built | keyword search of `docs/adr` and `GLOSSARY.md` | verified as absent by search only |
| Reading an ES module binding across an import cycle can throw `ReferenceError` | two-file script, Node v26.15.1 | verified |
| A persistent queue can have constant worst-case time with no laziness (Hood-Melville) | Okasaki, via one reader | unverified |
| Book and article findings in the notes | one reader each, with page or section locators | unverified by a second reader |

## Decide first

These change what programs mean or what a package promises.

### 1. Do `&&` and `||` short-circuit?

Open PR [113](https://github.com/dfadler/pynkie/pull/113) already answers this with a `skipsRight` property on operators; the text below predates finding it. ADR 0029 lists both, and ADR 0027 makes operators named functions, so as written both sides would be evaluated (ADRs re-checked on `main` after ADR 0040). A TypeScript writer will assume otherwise. Proposal: a parameter marker, `fn and(left: Bool, right: lazy Bool): Bool`. The caller writes a plain expression, the compiler delays it, and `&&`, `Option.withDefault` and user control functions become ordinary Pynkie. Inline the two operators to JavaScript's own. To settle: the marker's place in the function's type when passed as a value, and how it meets `|>` and holes.

### 2. Can a module export a type and hide its constructors?

Four readers reached this independently, and the first report raised it too. Records are structural, so hiding needs a sum type. Proposal: `pub type` exports the cases (a TypeScript writer's guess) and `pub opaque type` exports the name only. One reader argued for the opposite default.

Hiding is only as good as its back doors, and each needs a rule:

| back door | rule |
|---|---|
| Deriving, decoders, derived generators | Only in the home module, through its smart constructor |
| Built-in `Eq` and `Ord` | Owner's choice; two equal queues can differ in shape |
| JavaScript callers | Branded `.d.ts` type, plus an optional invariant the boundary check runs |
| Publish-time API diff | Hidden cases are private |
| Printed counterexamples | Print the smart-constructor call |

### 3. In what order are top-level values built?

ADR 0011 allows import cycles inside a package and ADR 0019 emits one JavaScript module per file, so a value can be read before it exists. Proposal: the compiler orders values by what they read across the package, allows references under a function, and refuses a cycle of direct reads with an error naming it. Move cyclic groups or use checked lazy cells so JavaScript module order does not matter. Also say that adjacent local functions form one recursive group.

### 4. Which failure wins when parallel steps fail?

The readers disagree. One cancels on the first error in time. The other cancels only later-listed tasks and reports the first failure in input order, which gives the same answer on every run. Recommendation: input order for `Effect.all`, and timing only in `race` or an explicitly named fail-fast form.

## Design next

**A `Lazy<a>` in `Core`.** Four readers proposed it. Source has no mutation, so memoisation cannot be written in Pynkie, which is the core's admission rule. It does not reopen ADR 0002, since the delay is visible in the type. It enables `Stream`, a real-time `Queue`, recursive codecs and parsers, and `memo`. Rules: `force` goes through ADR 0013's twins, a self-force is a defined crash, and `Debug` does not force. Spelling is open (`lazy e`, or a function taking a `lazy` parameter, which would reuse decision 1).

**Queues and builders.** `List` is an array, so a two-list queue over it is quadratic, and so is the familiar prepend-then-reverse loop. Extend the ADR 0021 rewrite to that shape, and add `Builder`, `Queue` and `Deque`. State every library bound as holding when old versions are reused.

**Concurrency library.** Keep `<-` sequential, since Haxl's implicit concurrency relies on read-only requests. Add `Effect.all`, `race`, `timeout` and a scope value for spawning. A `concurrently { }` block could have the checker refuse a step that uses an earlier step's name. Then, by need: `Ref` with atomic `update`, bounded queues, semaphores, and an `AbortSignal` clause on foreign declarations so cancellation reaches `fetch`.

**Smaller items.**
- Say in ADR 0008 that supplied arguments in `f(_, b)` are evaluated once, where written.
- Decide whether polymorphic recursion is allowed with an annotation.
- List each dependency's foreign declarations: the services in an `Effect` type do not limit what a package can reach.
- Ship a `NonEmpty` type and document "parse, don't validate" beside derived decoders.

## Docs and teaching

Open with parallelism a TypeScript writer knows (`Promise.all`), then show what differs. Introduce each concurrency tool with the program the previous one handles badly. Teach hiding when an invariant first needs protecting, and `Lazy` when reusing a queue gets slow.

## Suggested order

1. ADRs for decisions 1 to 3.
2. An ADR for `Lazy`, then prototype a million-deep `force`.
3. The concurrency API with decision 4, prototyped on the failure and service row checker.

## Coverage limits

The books were read selectively; each note's header lists what was skipped. Harper's draft has unfinished chapters. Text extraction lost most symbols in Okasaki. No talk was read: the survey found few with a proper transcript. The second tier of sources (*Functional Programming in Lean*, the Cornell OCaml textbook, *Functional Programming in Scala*, talks by Hickey, Liskov and Hughes) is untouched.

## Outcomes

Routed from the backlog by one agent per report group; see `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| Decide whether && and \|\| short-circuit | decided | ADR 0029 |
| A lazy parameter marker so user functions can delay arguments | fog | #2 |
| pub opaque type hides constructors, with derive, decoder, equality and JS back-door rules | decided | #140 |
| Order of building top-level values; cross-module cycle reads can throw ReferenceError | ticket | #176 |
| Say whether adjacent local functions form one recursive group | ticket | #177 |
| Which failure wins Effect.all: first in time or first listed | decided | ADR 0042 |
| A memoising Lazy<a> in Core, enabling streams, queues, recursive parsers | fog | #2 |
| Rewrite prepend-then-reverse; add Builder, Queue, Deque; state library bounds under reuse | fog | #2 |
| Add all, race, timeout, AbortSignal on foreign calls; no concurrently block | decided | ADR 0042 |
| Ref with atomic update, bounded queues, semaphores, spawn scope value | fog | #2 |
| Say whether supplied arguments in f(_, b) are evaluated once or per call | ticket | #178 |
| Decide whether polymorphic recursion is allowed with an annotation | ticket | #179 |
| List each dependency's foreign declarations; Effect services do not bound package reach | fog | #2 |
| Ship NonEmpty and document parse-don't-validate beside derived decoders | fog | #2 |
| Docs open with Promise.all-style parallelism; introduce each concurrency tool by the previous one's failure | fog | #2 |
