# Okasaki, Purely Functional Data Structures (thesis): notes for Pynkie

Read: extracted text of chapters 1 to 9 and appendix A. Locators are the text's PDF page markers, not the thesis's printed page numbers.
Skipped: title pages, abstract, most of the contents list, bibliography and index.
Limits: extraction dropped most mathematical symbols, so bounds and code are read from context. No code was run and no proof was checked. The thesis uses Standard ML plus a `$` extension; claims about JavaScript below are not from it.

## The earlier claim: "A persistent queue needs memoised laziness to keep its amortised bound"

**Verdict: refuted as a general statement, true for the design it was about.** (The claim is in `sicp_3_state_and_streams.md`, marked there as from memory.)

- True part: the two-list queue that reverses the rear list when the front runs out is constant amortised only when each version is used once. Reusing the version just before the reversal repeats the linear work each time (p29-32).
- True part: to keep an *amortised* bound under reuse, an expensive computation must be cheap the second time, which pure code gets only from memoisation. Plain strict and call-by-name do not give it (p32-33).
- False part: persistence does not require laziness. Hood and Melville's real-time queue is strict, worst-case constant and persistent, at the price of a more complicated design (p60, p63). A worst-case bound is also an amortised bound. The conclusion says every lazy amortised structure in the thesis has a strict worst-case counterpart with equal bounds (p140).
- Also false by omission: memoisation alone is not enough. The suspended reversal must be set up early, when the rear becomes longer than the front (p37-39). Two tempting "lazier" variants break the bound (p44).

Suggested replacement: "The simple two-list queue loses its amortised constant bound when old versions are reused. Fix it with memoised suspensions (simple) or a strict worst-case design (more code)."

## 1. Suspensions in a strict language

- Two primitives suffice: delay an expression, and force it while caching the result (p19).
- The thunk spelling costs 13 to 17 characters per use, which the author finds unworkable when suspensions are frequent. He writes `$e`, extending as far right as possible, and lets a `$pattern` force during matching (p19-20).
- Forcing can happen earlier than intended: a `take` written with clauses that match the stream argument forces it at call time, not when the result is forced (p20).
- A marker at the expression was preferred over lazy constructors declared on the type, because the reader sees what is delayed without looking up the type (p24).
- A strict language expresses worst-case structures, a lazy one amortised structures; wanting both means supporting both (p15, p52, p141).

### For Pynkie
- ADR 0021 (core), ADR 0029: add a compiler-known `Lazy<a>` with `force`. Memoisation needs a write-once cell, and source has no mutation (ADR 0002), so no Pynkie program can write it. That is exactly the core's admission rule. Its meaning is "the same value as calling the function each time"; only cost differs.
- ADR 0018: `() -> T` is not a type, so the usual `lazy(() => e)` cannot be spelled. Proposal: an expression form `lazy e` (or `lazy { ... }`) in both syntaxes, typed `Lazy<a>`. It needs no nullary function type, costs five characters, and shows the delay at the use site. Needs an ADR; ADR 0004, 0008 and 0017 are affected.
- ADR 0002: this does not reopen lazy evaluation as the default. Delay is explicit and visible in the type.
- `Effect` is not a substitute: it is not memoised, and pure code cannot run it (ADR 0002).
- A `lazy` pattern in `match` would be convenient (p20), but matching then does work. Start with `force` in the match scrutinee; a pattern form can be added later without breaking code (inference).

## 2. Streams: incremental against monolithic

- A stream suspends every cell; a suspended list suspends the whole result. Forcing the first does one step, forcing the second does everything (p21).
- `append` and `take` are incremental; `drop` and `reverse` are monolithic even on streams (p21-22).
- Suspensions cost something. If every use is monolithic, use a suspended list, not a stream (p22).
- A suspension of a plain constructor application is trivial and can be created already evaluated (p22).
- Streams have long served as coroutines between producer and consumer (p70).

### For Pynkie
- ADR 0021, 0029: ship `Stream<a>` as an ordinary sum type over `Lazy`, in the upper library layer. Document on hover which functions are incremental and which force everything.
- Optimiser: emit trivial suspensions pre-forced, and do not allocate a closure for them.
- An effectful stream (I/O, resources) is a different type. The thesis does not cover it.

## 3. Runtime rules for forcing

- If forcing raises, SML's extension leaves the suspension unevaluated, so a second force repeats it; memoising the exception is named as a reasonable alternative (p146).
- Recursive suspensions are allowed by tying the knot through memory. One that forces itself can be detected by marking it while it runs ("blackholing") (p146-147).
- Suspensions have no equality by default; forcing-and-comparing would be possible but more complicated (p144).
- For type checking, a suspending expression is treated like a function, not a reference, so it generalises (p144).
- A long chain of dependent suspensions, such as left-nested appends, forces in a cascade when the first cell is read (p52-53).

### For Pynkie
- ADR 0013: forcing a cascade is recursion, so it must not overflow. `force` must not be an opaque core leaf that calls back into a thunk: that would take the foreign-frame exception. Compile it into the twin encoding, with "store the result" as a frame on the heap stack. Add a test that forces a million-deep chain.
- A crashed force leaves the cell unevaluated. Pure code crashes only by `crash`, overflow and the like, so retrying gives the same crash.
- Mark the cell while it is being forced and turn re-entry into a defined crash with a trace, not a hang. This also covers ADR 0013's depth growth.
- Drop the closure once the value is stored, so captured data can be collected (inference). A retained stream head keeping every forced cell alive is a known hazard (from memory, unverified); document it.
- Equality (ADR 0003): give `Eq<Lazy<a>> where Eq<a>` that forces, so a record holding a `Lazy` can still derive. State that comparing infinite streams does not end.
- Boundary (ADR 0005, 0019, 0028): define what `Lazy<a>` looks like in `.d.ts`. A frozen object with a `force()` method keeps the caching visible (proposal). A foreign thunk is not trusted to be pure without the trust marker.

## 4. Amortisation under persistence

- Saved credit can be spent only once, and a persistent value has many futures, so the usual banker's and physicist's arguments fail (p31-32).
- The repair counts debt instead: paying off a suspension twice overestimates but does no harm, and a suspension must be paid off before it is forced (p32-34).
- Memoisation helps because branches taken after the suspension is created share it, and branches taken before it each bring their own operations to pay with (p38-39).
- In mostly single-threaded use the memoising versions are often slower than rivals; with heavy reuse they win (p56, p140).

### For Pynkie
- Every value is persistent (ADR 0002), so any library bound quoted as amortised must hold under reuse. State the rule for the standard library: document bounds as holding for any use of old versions, and choose structures that meet that.
- A differential or benchmark test for a persistent structure should reuse one version many times. The obvious sequential benchmark hides the failure (p142 names benchmarking persistence as open).

## 5. Queues, deques and catenable lists

| Structure | Bound | Needs | Notes |
|---|---|---|---|
| Two-list queue (p29-30) | amortised, single use only | nothing | the trap |
| Banker's queue (p37-39) | amortised, persistent | streams | short code |
| Physicist's queue (p42-43) | amortised, persistent | suspended list | fewer suspensions |
| Real-time queue (p54-56) | worst case | streams plus a schedule | very short; forces a little on each step |
| Bootstrapped queue (p99-103) | logarithmic amortised | suspended lists, polymorphic recursion | fast when reuse is rare (p103) |
| Banker's and real-time deques (p65-71) | amortised, worst case | streams | |
| Catenable list (p107-110) | amortised constant append | a queue and suspensions | small code |
| Catenable deques (p127-135) | amortised constant | polymorphic recursion | much longer |

- Scheduling turns many lazy amortised structures into worst-case ones by forcing a few suspensions per operation (p52-53).
- A deque here is reversed in constant time by swapping its two halves (p67).

### For Pynkie
- ADR 0021: `List` is an array, so the two-list queue written over `List` copies on every prepend and is quadratic even in single use; the walk rewrite does not cover prepend onto an accumulator. These structures need a linked cell type, which users can already declare. Ship one in the library so each structure does not declare its own. The memory cost ADR 0021 measured for cons cells applies inside these structures only.
- ADR 0021, 0029: add `Queue<a>` and `Deque<a>` as separate types. Default `Queue` to the real-time queue (worst case, persistent, about a dozen lines once `Lazy` exists). Measure it against the physicist's and bootstrapped forms on JavaScript before fixing it; the representation stays private.
- Without `Lazy`, a strict Hood-Melville queue is the fallback. It is more code, not less capability.
- ADR 0021's `first`/rest habit: offer `Queue.pop(q)` returning `Option<(a, Queue<a>)>`, so matching works without exposing the representation (the thesis names matching against abstraction as a real obstacle, p141-142).

## 6. Heaps, random access and comparison

- Binomial and skew binomial heaps give logarithmic merge; skew binomial gives worst-case constant insert (p83-85, p92-95). Bootstrapping adds constant merge and find-minimum (p111-114).
- Skew binary random-access lists give constant cons and tail with logarithmic lookup and update: good as both list and array, best at neither (p89-91).
- A comparison function stored per object makes merging two objects ambiguous; the thesis fixes it per module instead (p82).

### For Pynkie
- ADR 0003: one instance per type settles the ambiguity. `Heap<a> where Ord<a>` can merge safely; other orders use a wrapper type.
- ADR 0021: skew binary random-access list is a small candidate for the persistent sequence when both prepend and indexing matter. A persistent vector remains the separate choice it already names.
- `merge` for heaps also fits the appending class of ADR 0029.

## 7. Types and abstraction the structures ask for

- Several structures use types whose recursive argument changes, such as a sequence of pairs. Functions over them need polymorphic recursion, which SML rejects; the author recommends allowing it when the signature is written (p98-99, p141).
- The workaround with a uniform type loses the invariant the type checker could have held (p99).
- Bootstrapped heaps want a recursive, higher-order module; type constructor classes can express it (p113, p141).
- Different internal shapes can hold the same sequence (for example the rotation states of a queue, p37-38).

### For Pynkie
- ADR 0003: no ADR found that mentions polymorphic recursion. Propose: allowed when the function is annotated, reported with a fix that adds the annotation when not. With higher-rank types it becomes the second exception to full inference.
- ADR 0003, 0013: specialising type-class code must fall back to passing the instance when polymorphic recursion would specialise without end (inference).
- ADR 0003: higher-kinded classes cover the bootstrapping pattern; test it once as a type-checker case (unverified that it type-checks).
- ADR 0003, 0011: derived structural equality on a queue or deque would call equal sequences unequal. These types need a hand-written `Eq` (compare as sequences) and must not expose their constructors. Check that ADR 0011 lets a type be `pub` with private constructors; I did not find it stated.
