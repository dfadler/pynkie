# The Seasoned Schemer (Friedman and Felleisen): notes for Pynkie

Read: all 169 PDF pages of the supplied scan, as page images (it has no text layer), covering chapters 11 to 20.
Not read: what the scan lacks. Many printed pages are absent, including parts of chapters 15 to 20 and the ending (see Gaps).
Locators are PDF page numbers, not printed page numbers. Code sketches are original, in TypeScript-like pseudocode.

## 1. Accumulators: give the function what it needs to know about the past

### Takeaway
When a recursion needs information about what it has already passed (the previous element, a running sum, the prefix so far), add it as an argument. The book reaches each accumulator from a concrete need, not as an optimisation trick.

### Findings
- A "two equal neighbours" check starts as two mutually recursive functions and ends as one helper that carries the preceding element (PDF 10-14).
- Running totals cannot be built from the recursive result, so the helper carries the sum seen so far (PDF 15-17). The book states this as its eleventh rule of thumb (PDF 17).
- A backward-index lookup needs the whole prefix, carried reversed (PDF 18-21).

### For Pynkie
- ADR 0021 matters here: `List` is an array, so a reversed prefix built by prepending copies on each step. The idiomatic Pynkie form appends (`[...seen, x]`), which also copies unless the compiler rewrites it. ADR 0021's linear-form warning should cover accumulator parameters, or the builder should be what the warning names. Open: does the current rewrite recognise a growing accumulator? The text of 0021 I read only speaks of walking inputs and of map-like results.
- The standard library can name the common shapes so users rarely hand-write them: `scan` (running totals), `windows` or `pairwise` (neighbours), alongside `reduce` (ADR 0029 names).
- Teaching: introduce an accumulator by first showing the question the recursive result cannot answer.

## 2. Local definitions: fixed arguments, hidden helpers, protected invariants

### Takeaway
Local recursive definitions do two jobs: they stop passing arguments that never change, and they keep helpers, with their calling assumptions, out of reach. The second is a module design rule in miniature.

### Findings
- A recursive local binding captures the unchanging argument, so the inner function takes only what varies (PDF 23-28).
- A top-level helper is a hidden dependency: changing the argument order of a membership function silently breaks a union built on it (PDF 35-36). Nesting it removes the risk (PDF 37).
- Helpers that are only meaningful with particular starting values should live inside the public function, so no caller can start them wrongly (PDF 38-40). The thirteenth rule says to hide and protect functions this way (PDF 37).
- A helper that does not use the outer arguments can sit outside the lambda while still being private (PDF 39-40), so hiding and capturing are separate choices.
- The same nesting turns an emptiness check into a one-time entry guard: check once outside, recurse inside without it (PDF 44-45, 55-56).
- Local names are not visible outside, so short names are acceptable for minor helpers (PDF 34, 45).

### For Pynkie
- ADR 0026 gives local `fn` (Paren) and `double n = ...` (Curry). Open question to settle in an ADR or spec: may a local definition be recursive, and may sibling local definitions be mutually recursive? Nothing I read in ADRs 0017 or 0026 says. TypeScript writers will expect both (inference, from function hoisting in JS).
- ADR 0013's rewrite and twins, and ADR 0021's list walk, must work on local functions that close over variables. The 0021 rule slices a rest that a closure captures, so the most natural nested helper should be in the differential test set.
- ADR 0011 makes top-level definitions private by default, which gives the hiding half at module level. Local definitions give it at function level. Agents (ADR 0007) benefit: a helper that cannot be called elsewhere needs no defensive checks.
- Tooling: a lint that suggests moving a parameter passed unchanged through every recursive call into a closure, and one that suggests nesting a private helper with a single caller.
- Local helpers cannot be tested directly (ADR 0025). Property tests should target the public function; keep that in the teaching.

## 3. Naming intermediate values, and when it is wrong to

### Takeaway
Binding a repeated expression to a name improves reading and removes duplicate work, but in a strict language the placement of the binding changes meaning: bind only where the value is defined and needed.

### Findings
- A leftmost-atom search written with a repeated recursive call is fixed by naming the result (PDF 70-72).
- Hoisting both recursive results to the top of a depth function breaks it, because they get evaluated before the guards that make them legal (PDF 76-78).
- The refined fifteenth rule: name a repeated expression only if one call could evaluate it twice (PDF 80). A conditional with two answers and a `max` helper then removes the need for the names at all (PDF 81).

### For Pynkie
- Strict evaluation (ADR 0002) has the same trap for TypeScript writers: `let` before an `if` runs on both paths. A compiler may sink a pure binding into the branch that uses it, but must not where the expression can crash or diverge in a way that would change behaviour (inference).
- Purity (ADR 0002) makes common-subexpression elimination legal for pure calls, subject to memory and crash behaviour. Better as a lint ("same call evaluated twice on this path, name it") than a silent rewrite, at first.
- Block-scoped `let` in a branch must stay cheap to write, or people will hoist.

## 4. Early exit from deep recursion (`letcc`)

### Takeaway
An escape continuation lets an inner step abandon all pending work and return a final answer. It buys real savings, but the book's uses differ: whole-computation abort, discarding pending output while continuing to search, and failure of one subtree with fallback.

### Findings
- Intersecting a list of sets: once any set is empty the answer is known, so no further intersections should run (PDF 46-50).
- The escape has to sit around the whole traversal, and the inner helper needs access to it, which pushes the helper inside the scope of the escape (PDF 55-58).
- A "remove up to the last occurrence" function uses the escape to drop pending output and restart from the current position (PDF 61-66).
- Leftmost-atom search over a tree: an escape replaces repeated "did you find it" checks at every level (PDF 82-89).
- Removing the first occurrence in a tree: a nested escape per branch reports "not here", and the caller tries the sibling; the book packages this as a `try` form (PDF 90-95).
- The fourteenth rule recommends escapes for abrupt returns (PDF 50).

### For Pynkie
No continuations are needed. Each use has a value-level form:
- Abort the whole traversal: a fold whose step returns the existing `Step` type (ADR 0022), for example `List.foldUntil(f, z, xs)` with `Done(answer)`. Or a `Result` step: a `Result` block already short-circuits, and it joins an `Effect` block (ADR 0022), so "found early" can be the error channel inside a helper. That reads backwards, so prefer `foldUntil`, `findMap` and `traverse` by name.

```ts
const common = List.foldUntil(sets.rest, sets.first, (acc, s) => {
  const next = intersect(acc, s)
  return List.isEmpty(next) ? Done(next) : Loop(next)
})
```

- Discard pending output and keep going: an accumulator that is reset to empty. No escape at all, and ADR 0021's builder can do it cheaply if it can clear (check).
- Try a subtree, fall back to a sibling: return `Option<Tree>` (`None` means unchanged), which also preserves sharing. `Option.orElse` with a lazy second argument is the `try` form. In a strict language the fallback must be a function, or be written as `match`.
- Inside `Effect`: typed failure plus `handle` (ADR 0006) is the escape; it is visible in the type and runs cleanup, which raw continuations do not guarantee (inference about Scheme).
- Library need: `foldUntil` (or `reduce` with `Step`), `findMap`, and a tree-shaped early exit. ADR 0029's listed names include `find`, `some`, `every`, and a tail of unnamed others; check the option sheet for an early-exit fold.
- Performance: the `Done` wrapper should compile to a plain `break` where `f` is known. ADR 0022 inlines `loop` for known instances; the same technique applies to `foldUntil`.
- Cost to design for: an early exit nested inside a user's recursive tree walk. An `Effect` or `Result` over the walk covers it, with stack safety from ADR 0013, at the price of wrapper allocation; measure it.

## 5. Generators and coroutines from saved continuations

### Takeaway
By storing "where I leave" and "where I resume" in mutable variables, a tree walk becomes a producer that yields one atom per request. The construction is subtle, depends on two pieces of hidden global state, and has an exhaustion case that must be handled explicitly.

### Findings
- A saved continuation behaves like a function that does not return to its caller; the book advises modelling it as an ordinary function plus "forget the rest" when reasoning (PDF 140-144, rule at 143).
- The same effect can be shown with an explicit collector function, which the book calls a shadow of the continuation: close, but it does not forget (PDF 142-147).
- A walker yields atoms by saving its resume point before each escape (PDF 148-153).
- Without an explicit end signal, the last request jumps back into an old caller with unpredictable results (PDF 154-156).
- The finished version compares successive yielded atoms: two equal neighbours across a whole tree (PDF 156-157; setup at PDF 145-148).

### For Pynkie
- The pure form is a lazy sequence with an explicit suspended tail, and `Option` for exhaustion, which makes the book's end-of-input bug unrepresentable.

```ts
type Seq<a> = Empty | Cons(a, () => Seq<a>)
const atoms = (t: Tree, rest: () => Seq<Atom>): Seq<Atom> =>
  match t { Leaf(a) -> Cons(a, rest); Node(l, r) -> atoms(l, () => atoms(r, rest)) }
```

- This needs a standard `Seq` (or `Iterator`-like) type next to the array `List`. Forcing a tail chain must be stack safe (ADR 0013): twins should cover calls through stored closures, but a deep left spine of thunks is worth a prototype.
- Effectful producers (files, sockets): a `Stream` library over `Effect`, where each pull returns `Option<(a, next)>`. Cleanup follows ADR 0006's scoping.
- A `yield` block syntax would be what a TypeScript writer guesses first (`function*`). It can be sugar that the compiler turns into the suspended form or a state machine. Unlike JS generators, the value should be re-runnable from any point, since it is immutable. Decide whether to offer the sugar; record in an ADR.
- Interop (ADR 0019, 0023): exporting a `Seq` as a JS `Iterable` and accepting one in.

## 6. Assignment, private cells, and identity

### Takeaway
Once names can be reassigned, a function's result depends on history, the reader has to track hidden names, and even "are these the same value" changes meaning. The book shows the price step by step and attaches rules to contain it.

### Findings
- Two functions sharing one global memory name clobber each other (PDF 99-101). The cure is a cell bound privately around the function (PDF 101-102), stated as the sixteenth rule (PDF 104).
- To explain closures over cells the book must invent names the reader can never write or inspect (PDF 101-105).
- Swapping two variables naively loses a value; order of statements now matters (PDF 106-108). The eighteenth rule: overwrite only when the old value is no longer needed (PDF 108).
- Observing a private counter requires exporting a second function that reads it (PDF 124-126).
- A pair built from closures with a settable tail shows that a mutable structure can be encoded with functions plus one cell (PDF 133-135).
- With mutation, structural equality and identity part company; identity is defined by "changing one changes the other", and testing it needs a temporary write and restore (PDF 135-137).
- Mutation permits cyclic lists, on which length never answers, so the book needs a cycle detector (PDF 136-138).

### For Pynkie
- Pynkie has no source mutation (ADR 0002) and `Ref` comes from an effect (ADR 0006). That keeps the sixteenth rule by construction: a `Ref` is a value you must be handed, so sharing is visible in code and `Effect` in the type. Module-level shared cells cannot exist without being created inside `main`'s effect (inference from ADR 0002's "no way to run an Effect from pure code").
- Local mutable state inside a pure function has three spellings: an accumulator or fold (default), a state-passing loop with `loop` and `Step` (ADR 0022), or a `Ref` inside `Effect`, which colours the function. For algorithms that want in-place arrays, the list builder (ADR 0021) or a scoped-mutation facility (a local region that returns a pure result) would avoid colouring. Open question worth an ADR.
- `Ref.update(f)` as one operation avoids the swap-ordering bug and is safe across tasks; read then write is not atomic across suspension points (inference).
- `Ref` equality: identity is the only meaningful one, structural equality on a `Ref` should be a type error or explicitly named. Immutable data needs only structural equality, and the compiler may share freely.
- Immutable strict data cannot be cyclic (inference: assumes no recursive value bindings). If recursive local bindings are allowed (theme 2), restrict them to functions so this stays true. A `Ref` holding data that contains the `Ref` can still form a cycle; printing and equality must say what they do.

## 7. Memoisation

### Takeaway
A private table of past arguments and results turns repeated computation into lookup. The saving appears only if the function's internal recursive calls go through the memo, and the technique is safe only because the underlying function gives the same answer every time.

### Findings
- First version records every call; duplicates accumulate (PDF 110-112). The nineteenth rule: use assignment to keep valuable results between separate calls (PDF 114).
- Looking up before computing fixes it (PDF 115-116).
- The recursive call inside the original function must be redirected to the memoised one, or inner results are recomputed (PDF 117); the tables then move into a private binding (PDF 118).
- Counting allocations shows 500,500 pair constructions to build all sizes up to 1000 without the memo and 1000 with it (PDF 124-126). The chapter closes on a Perlis line about knowing values but not costs (PDF 126).

### For Pynkie
- Memoisation is observationally pure, so a pure language should offer it without `Effect`. It cannot be written in Pynkie source with `Ref` without colouring, so it is a core or compiler facility. ADR 0021 limits the core to what Pynkie cannot express; this qualifies.
- The library shape should make the self-reference explicit, which solves the redirected-recursion problem:

```ts
const fib = memo((self, n: Int) => n < 2 ? n : self(n - 1) + self(n - 2))
```

- Design points: key equality and hashing through type classes (ADR 0003); cache lifetime (per call of the outer function by default, so memory is bounded and release is obvious; a longer-lived cache is a `Cache` service in `Effect` with a size policy); ADR 0013 depth through `self`; behaviour under concurrent tasks (computing twice is harmless for pure functions).
- The only observable differences are time, memory and whether it runs out of either, so ADR 0005's same-meaning rule holds.
- Tooling: an allocation or call counter in the test runner gives the book's cost lesson without mutating user code. Cost counting is a real use of a side channel that purity removes, so the profiler should supply it.

## 8. Functions as data structures, and an evaluator

### Takeaway
A table can be a function from name to value, extended by wrapping. Chapter 20 uses this for environments and puts values in boxes so that definitions can change after closures capture them.

### Findings
- Empty, extend and lookup for tables are written purely with functions (PDF 160-162).
- Definitions go into a global table with each value boxed, so later changes are seen by earlier closures (PDF 160-163). The box is encoded as closures around a settable variable.
- Mutually recursive definitions work because the lookup of one name happens when the function runs, not when it is defined (PDF 163-165).
- Re-creating primitive wrappers on every evaluation is waste; binding them once outside the lambda fixes it (PDF 166-168).

### For Pynkie
- The function-as-map encoding is a good teaching example, but lookup time and depth grow with each extension; the standard `Map` should be a persistent tree or trie.
- The Pynkie-hosted compiler (ADR 0009) will want environments as persistent maps, and recursive groups resolved by name analysis instead of mutable boxes.
- Hoisting constant closures out of hot functions is an easy compiler pass for a pure language.

## 9. How the book teaches

### Takeaway
Ideas arrive only when a program needs them, are summarised as numbered rules, and are later revised. The reader is asked to predict before being told.

### Findings
- A new form is introduced at the moment its lack hurts, and the book says so for `letcc` (PDF 47).
- Rules are stated provisionally and later tightened (PDF 75 and 80), or deliberately broken to explain something (PDF 108-110).
- The preface gives the aim as teaching the nature of computation and names functions, control and state as the three subjects, using a deliberately tiny language (PDF 4).
- Running jokes and food examples keep a dense subject light (throughout).

### For Pynkie
- Documentation could pair each feature with the problem that motivates it, plus a short memorable rule that doubles as a lint message.
- Compiler messages can follow the same pattern as ADR 0026's errors that name the fix.
- A chapter-style tutorial for TypeScript writers: each JS habit (`break`, `yield`, `let` reassignment, a module-level cache) mapped to the Pynkie form in themes 4 to 7.

## Gaps

- The scan is incomplete. Printed pages I did not see include roughly 100-101, 109, 117, 119-121, 123-129, 133-135, 139-140, 148, 152, 157, 161, 175, 177-178, 182, 184-185, 189-190 and everything after 194 (the rest of chapter 20, the closing section, the afterword and the index). Some may be blank. This list is from visible page numbers and may not be exact.
- In particular the seventeenth rule, most of the chapter 16 build-up of recursion through assignment, parts of chapter 17, and the end of the evaluator (including how it implements `letcc`) are missing. Nothing here should be read as covering them.
- Claims about ADRs come from reading ADRs 0002, 0006, 0012, 0013, 0021 to 0023, 0026 and parts of others, partly as excerpts and searches. I did not open the option sheets on prototype branches, so whether an early-exit fold, `Seq` or `memo` is already listed is unchecked.
- No performance or behaviour claim here was tested.
- No text in the source that read as an instruction to the reader agent was found. The book's own reading hints are addressed to human readers.
