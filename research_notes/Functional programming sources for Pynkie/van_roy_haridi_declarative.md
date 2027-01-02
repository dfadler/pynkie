# Van Roy and Haridi, Concepts, Techniques, and Models of Computer Programming: the declarative half

Source: the 2003 draft PDF as extracted text. Page locators are the book's printed pages (PDF page = printed page + 43).

Read: pp29-111 (ch2: kernel language, syntax and semantics, exceptions, typing), 113-130, 142-153 and 169-199 (ch3), 204-213 and 221-228 (secure types, small-program design, components), 283-300 and 303-309 (laziness), 314-337 (limits of declarative programming, Haskell, exceptions with by-need), 427-438 (ADTs, parameter passing), 544-552 (objects against higher-order code), 845-852 (appendix D, language design).

Skipped: ch1; ch3 pp131-141 (type notation, list basics), 154-168 (trees, parsing), 200-203, 214-220 (I/O, GUI), 229-236; pp301-302 and 309-313; ch13 (formal semantics); chapters on concurrency, message passing, state, OO (beyond 7.5), relational, constraint and distributed programming, which another agent or nobody covers. Figures were not seen. Exercises were not solved.

"Inference" marks my reasoning. "Memory, unverified" marks claims not checked against any source. Nothing was run or prototyped.

## 1. The kernel-language method

### Takeaway
Define a very small language, give only it a semantics, and define every other construct by translation into it. Put a concept in the kernel only when no local translation exists.

### Findings
- Two parts: a kernel that is easy to reason in and faithful to time and space cost, and a translation for each construct of the full language (pp38-41). The translation settles questions the surface hides, such as the order of nested calls (p41, pp86-87).
- The admission test ("creative extension principle"): a concept whose translation changes only the code that uses it is sugar; one that forces changes elsewhere goes into the kernel. Functions pass as sugar, exceptions do not (pp845-847).
- A construct's life: library or idiom first, trial syntax next, part of the language only once it has paid off (p42).
- The same kernel carries a cost model: a time and memory figure per instruction, from which any program's cost follows up to a constant (pp169-171, 176-177).

### For Pynkie
- Write, in the spec, one translation per surface construct into the middle stage (ADRs 0005, 0009 already require a serialised form of it). Holes, pipe, `${ }`, `do`, `<-`, `with`, `provide`, `handle`, `?name` each get one line. It gives both syntaxes and user views (ADR 0020) one meaning to be tested against. Do not name it "kernel": the glossary lists that word to avoid for `Core`.
- Three constructs are not local translations and should say so: the `Result` lift needs the block's inferred type (ADR 0022), the loop rewrite and twins change whole recursive groups (ADR 0013), and the first-and-rest walk changes module interfaces (ADR 0021). Their translations start from the typed tree. The cost is explaining them to users; solve it with hover text and an `explain` output that shows the lifted or rewritten form.
- The method exposes an open question. `_` is defined as `f(_, b)` meaning `x -> f(x, b)` (ADR 0008). Read literally, `b` is evaluated at every call, which matters for `f(_, expensive())` or an argument that can crash. A strict language should bind supplied arguments once, where the partial application is written. No ADR says (a search for "evaluat" in docs/adr found nothing on it). Fix: state it in ADR 0008 and add a corpus test.
- A short cost table (spread, prepend, index, record update, partial application, deep call) would make ADR 0021's warnings explainable, for people and agents (ADR 0007).
- The library-first lifecycle is a ready rule for adding syntax in a later edition, with ADR 0003's codemods.

## 2. Programming techniques: accumulators, lists, queues

### Takeaway
Much of the book's technique exists to keep the stack flat and appends cheap. Pynkie has removed the first need, and its array `List` changes the answer to the second.

### Findings
- Iteration is a state transformed until done, abstracted as a higher-order loop (pp120-126). Recursion with work left after the call grows the stack; adding an accumulator fixes it (pp127-130, 142-143).
- Helpers belong in the narrowest scope that does not recreate them needlessly (pp122-125).
- Difference lists give constant-time append through an unbound tail (pp144-149). Map is tail-recursive for the same reason: the cell is built before the recursive call (pp86-88).
- The book abandons heavy multi-accumulator style: threading many states is a sign the model is wrong (p143).
- A strict functional queue gets amortised constant time from two lists, only while each version is used once (pp149-153).

### For Pynkie
- Docs should not teach accumulators as a safety requirement: ADR 0013 makes depth unbounded. They are a performance tool.
- The standard FP accumulator, prepend then reverse, is quadratic under ADR 0021, which warns on `[x, ...acc]` and does not rewrite it. This is the habit every reader of this book, Haskell or Elm brings. Solution: extend the spread rewrite so that an accumulator that is only prepended to, then reversed or consumed once, compiles to the core builder. Until then the warning should show the builder or `map`/`reduce` form.
- The difference-list trick needs unbound variables, which Pynkie lacks. The need (many small appends) is real: ship a `Builder` library type with constant-time append and linear `build`, over the core builder (ADRs 0021, 0029). Whether the present core builder is enough for it is not checked.
- ADR 0021 lists `Dict`, `Set` and a persistent vector but no queue. A queue over the array `List` copies on every operation. Add a persistent `Queue` to `@pynkie/std`; section 4 says what it needs.

## 3. Higher-order programming

### Takeaway
Four abilities carry the rest: wrap a computation as a value, take functions, return them, and store them in data. Loops, modules, components and objects follow.

### Findings
- The four operations and their names: procedural abstraction, genericity, instantiation, embedding (pp180-186).
- `FoldR` is a loop with an accumulator; `Map` and `Filter` are folds; a general `Iterate` covers them all (pp183-194). Explicit recursion is verbose, so the book adds loop abstractions and then a `for` form with collection (pp186-193). Each iteration of that loop binds a fresh variable (p191).
- Lexical scoping is the right default because a function that worked where it was defined keeps working wherever it is called (p60).
- The book builds without currying; partial application is written out, and currying pays off when a language makes it cheap and syntactic (pp196-197, 329-330).
- Objects are higher-order functions plus state plus inheritance; nothing in them is fundamentally new (pp544-546). Splitting by operation or by type makes one kind of change local and the other global (pp547-548).

### For Pynkie
- ADR 0008's declared parameter counts with holes match the book's cost concern and keep ADR 0005's uncurried output.
- Services are typed dynamic scoping: which implementation runs depends on the caller. The book names dynamic scoping as missing from its model (pp60, 851). Listing services in the `Effect` type (ADR 0006) keeps the guarantee lexical scoping gave. That is a good sentence for the docs.
- The by-operation or by-type split is the docs answer to "where are the methods": sum types with exhaustive `match` make new functions cheap, type classes make new types cheap (ADR 0003).
- A `do` block over `List` is already a comprehension (ADR 0010); a filter is `if c then pure(x) else []`. One documented example covers the book's comprehensions (pp307-309).

## 4. Laziness and by-need execution

### Takeaway
The book, from inside a multi-paradigm design, lands on Pynkie's default: eager, with laziness declared exactly where needed. It also says that leaving the declared form out makes some programs needlessly complex.

### Findings
- By-need is one added operation: attach a computation to a value, run it the first time the value is needed, keep the result (pp286-289). Lazy functions are sugar over it (p289).
- Its uses: consumer-driven streams and incremental file reading (pp293-298), and amortised bounds that survive reuse of old versions of a data structure (pp303-306, 335). The worst-case queue there is O(log n), not constant (p306).
- Costs: eager is several times faster and far easier to reason about for space and worst-case time; strictness analysis is what a lazy-by-default language pays to recover (pp294-295, 335).
- Recommendation for a new general-purpose language: both, eager by default, lazy by declaration (p335).
- A thunk alone is call-by-name and recomputes; call-by-need stores the result (pp437-438). Non-strict and lazy differ in exactly that (p337).
- A file read lazily stays open until fully consumed (p298 and footnote).
- A lazy computation that fails must record the failure and raise it again for each reader (pp333-334).

### For Pynkie
- ADR 0002 rejects lazy evaluation as the default, which the book supports. No ADR gives a declared form. A `() -> a` function covers call-by-name only. Memoisation cannot be written in Pynkie (no mutation in source), so by ADR 0021's own rule a `Lazy<a>` (make, force) belongs in `Core`, with its API in the standard library. In pure code the memo is unobservable, so purity and strictness are unchanged.
- Costs to solve with it: forcing a long chain of thunks must run through the twins, so `force` is compiled like the Pynkie higher-order functions (ADR 0013); a crash is cached and repeated; no `Eq` instance, and `Debug` prints without forcing (ADR 0029); the TypeScript type is an opaque brand or a function (ADR 0019).
- With `Lazy`, `Queue` and streams are ordinary library code. Strict alternatives for a persistent queue (a finger tree, or a persistent vector with both ends) trade to O(log n) (memory, unverified).
- Do not build lazy file reading on it: streaming belongs in a scoped `Effect` where cleanup is guaranteed (ADR 0006).

## 5. Abstract data types and secrecy

### Takeaway
This is the largest gap found. An abstract type is one whose representation only its own module can see or build, and no Pynkie ADR provides one.

### Findings
- A type is abstract when defined by its operations and their laws, so the implementation can change (pp197-199).
- If the representation is visible, users depend on it, forge values, and spread the implementation across the program (pp204-205).
- Two secure forms: bundled, a record of closures over hidden data, needing only higher-order code (pp431-432); unbundled, data passed separately and sealed with an unforgeable key (pp205-210, 430). Open, stateful and bundled are independent choices, eight combinations in all (pp427-429).
- Capabilities: a reference is the right to act; give each part the least it needs (pp210-213). Revoking one needs state or a wrapper (pp213, 433-434).

### For Pynkie
- Bundled form: already works, as a record of functions. A named recursive one would need a sum type wrapper, since `type X = { ... }` only names an existing type (ADR 0017; inference).
- Unbundled form: missing. ADR 0011 hides definitions without `pub`, but no ADR says how to export a type and keep its cases private, and records are structural (ADR 0003), so a record can never be hidden. Solution that fits what exists: `pub type Queue<a> { ... }` exports the name only, and `pub type Queue<a> { ... } exposing cases` or a similar marker exports the cases (spelling to be decided; either default works, the TypeScript guess should choose it). No runtime cost, no key needed: the checker is the seal.
- Things that would open the seal, each with its fix:
  - Deriving from the generic description (ADR 0003) lets any library decode JSON into the type or generate values (ADR 0025) that break invariants. Fix: deriving an abstract type is allowed only in its module, which may supply a smart constructor for decoders and generators.
  - Built-in structural equality and ordering expose representation: two queues with the same elements and different internal splits compare unequal. Fix: the module writes or explicitly derives `Eq` and `Ord`.
  - `Debug` shows structure (ADR 0029). Leave it, as a named exception for inspection only.
  - JavaScript callers can construct any tagged object (ADRs 0019, 0023). Fix: a branded `.d.ts` type, and an optional invariant check the type declares, run by the boundary check.
  - Publish-time API diff (ADR 0005) should ignore hidden cases, which makes changing them a non-breaking release.
- The `Effect` services list is not a capability bound. Any package may declare foreign functions (ADR 0005), and a service is a plain record anyone can build (ADR 0019), so a dependency's authority is not limited by the types it shows (inference). Solution: extend the trust-marker listing (ADR 0037) to list foreign declarations per dependency, with a manifest allow-list. Revocation and narrowing are then ordinary wrapper services.

## 6. Where declarative code stops, and language design

### Takeaway
Pure code cannot be both efficient and natural everywhere. The useful rule is to write each component in the least expressive model that stays natural, and put it behind an interface that behaves purely.

### Findings
- A component counts as declarative if it behaves so (independent, no remembered state, same answer each time), however it is written inside (pp117-118).
- Incremental updates of big structures, memoisation and some graph algorithms are slow or awkward without mutation (pp314-315).
- Adding a counter or a cache to pure code changes every signature on the path to it (pp315-318). A preprocessor that hides the threading is just state implemented badly (p319).
- "Least expressive model that gives a natural program" (p323); adapt a simple component to a richer host with one well-built abstraction (pp325-327).
- Dynamic typing buys flexibility at the cost of compile-time checks; the book's authors call the difference modest (pp106-108). This is opinion without data, by their own account.
- Uniform syntax is not a virtue: things that differ in meaning should look different (p551).

### For Pynkie
- The observational definition is the right wording for the trust marker on a pure foreign declaration, and gives ADR 0037 two testable claims: same result when called twice, and no dependence on earlier calls.
- Natural-but-fast algorithms: a scoped mutable builder in the core (write inside a callback, freeze on exit, nothing escapes) covers graph and table algorithms for any package, not only `List` (ADRs 0002, 0021). Source stays free of mutation from the caller's view. Without it, authors reach for foreign code with a trust marker.
- Memoisation: a `memo` beside `Lazy` in `Core`, same argument as section 4, with keys limited to `Eq`/`Ord` types.
- Instrumentation: `dbg` (ADR 0014) covers a print without changing types. Counting calls in pure code has no answer short of making the path an `Effect`; a development-build profiler or tracer is the place for it.
- "Form mirrors content" supports ADRs 0008 and 0017 keeping `(f a) b` apart from `f a b` and bare braces apart from `do { }`, and is a check to run on any user view (ADR 0020).

## 7. Suggested order of action (inference)

1. Decide abstract types (section 5). It touches type declarations, deriving, equality and the boundary, and is cheapest before the spec.
2. State when hole and partial-application arguments are evaluated (section 1).
3. Add `Lazy` (and `memo`) to the core list, then a persistent `Queue` (sections 4 and 6).
4. Cover the prepend accumulator and a `Builder` type (section 2).
5. Write the surface-to-middle-stage translations into the spec (section 1).
