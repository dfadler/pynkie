# Harper, Programming in Standard ML (draft 1.2, 2011): notes for Pynkie

Source: Robert Harper, draft of 2011-02-11, as extracted text. Locators are PDF pages (printed page is about PDF page minus 13).

Read: contents and preface (p3-12); package example (p16-19); scope (p41-42); mutual recursion (p78-79); overloading (p86-88); datatype change checking (p103-104); ch11 higher-order functions in part (p105-114); ch12 exceptions (p116-125); ch13 identity and private state in part (p130-137); ch15 laziness (p143-150); ch18-23 modules (p154-204); ch24 enforcement (p207-214); persistent queues (p245-250); n-queens trade-offs (p253-258); sequences and loopback (p261-267, circuit part skimmed); ch31 memoisation (p270-277); ch32 data abstraction (p278-286).

Skipped: the rest of the core language (ch2-10 apart from the pages above), ch14 I/O in substance, ch25-27 (induction, proof-directed debugging), appendices. Sample code files are not in the text.

Empty in this draft: ch16 equality (p151), ch17 concurrency (p152), ch33 representation independence (p287, one introductory paragraph), ch34 modularity (p288, three headings), ch36 (p290). So the draft states the representation independence method but does not teach it.

Diagrams were not seen, and the extraction garbles some code. Statements about ADRs come from searching and reading parts of `docs/adr/`, not every line. No text addressed to a model was found.

## 1. Hiding a representation

### Findings
- Transparent ascription (`:`) checks a structure against a signature, drops unlisted members and keeps type definitions visible. Opaque ascription (`:>`) also forgets every definition the signature does not state (p171-172).
- Opaque types let an implementation change without breaking clients, and reduce an invariant to two duties: constructors establish it, operations preserve it (p173, p278).
- Abstraction can be too strong. A priority queue that hides its element type can never be filled, so the signature must state that type (p173-175). A type meant to be built by the client, such as the subject of an ordering, stays transparent (p175-177).
- A datatype in a signature exports its cases. The same type can instead be listed as abstract with chosen constructors exported as plain functions, which can then build but not be matched (p168-169).
- A smart constructor is the single place that restores an invariant on every result (p247-248).
- Run-time checks do not replace abstraction: some invariants are too costly to check (p285), some cannot be computed, and some values (a process id) show nothing about where they came from (p285-286).

### For Pynkie
- **Gap: no ADR says how a module exports a type without its cases.** The module option sheet (`prototype/module-options`) raised it as a sub-question, and ADR 0011 does not answer it. ADR 0017 has `pub`, ADR 0011 says `pub` means one thing, "visible to other modules", and stops there. This is the most important item in this note.
- Proposal to test: `pub type Queue<a> { ... }` exports name and cases; one extra word (spelling open; Gleam has `opaque` per the option sheet) exports the name only. This keeps `pub`'s meaning for the name. Private cases are still visible to nothing outside the module, including test files (ADR 0032).
- Records are structural (ADR 0003), so a named record type can never be hidden: anyone can write the fields. The error or docs for hiding should point to a one-case sum type. `type Stats = { ... }` versus `type Stats { ... }` is then Pynkie's transparent versus opaque.
- Further places where a hidden representation can leak, each needing a rule:
  - Deriving reads a generic description of any type (ADR 0003). Outside the defining module, refuse it for opaque types.
  - Derived generators (ADR 0025) would build values that break the invariant. The owner should write the generator through its smart constructor.
  - `Eq` and `Debug`: Harper's two-list queue (p248) has several representations of one queue, so structural equality is wrong for it. Equality for an opaque type must be the owner's choice, not automatic.
  - JavaScript sees sum types as `{ tag, ... }` objects (ADR 0019). Emit a branded type with no fields in `.d.ts`, and say that the boundary check (ADR 0019, 0023) can verify shape, not provenance (p285-286). A class-identity check is already rejected by ADR 0019.
- The publish-time API diff (ADR 0011) should treat the cases of an opaque type as private, so changing them is not a breaking change.
- A `pub` signature that mentions a private type or failure case needs a decision. No ADR found. Refusing it with a fix that names the opaque export is the simplest rule.

## 2. Signatures as interfaces

### Findings
- Signatures and structures relate many to many: one interface, many implementations, and one implementation may satisfy several interfaces (p155).
- A structure has a principal signature, and clients are checked against signatures without reading code (p164-165).
- Matching allows extra members and more general types (p164, p166-169). `include` and `where type` build one signature from another (p157-159).
- `open` imports everything and causes bugs through silent shadowing (p162-163).

### For Pynkie
- Required annotations on published exports (ADR 0011) give a written interface without a second file. `pynkie query` or hover could print a module's principal interface, so a person can review an API in one place.
- Pynkie has no named module interface. The uses of one are covered by three things: a service (ADR 0014) for swappable effectful code, which is how fakes work (ADR 0038); a type class over the type constructor for generic pure containers; a record of functions for a runtime choice. The docs should say which to use, because a TypeScript writer will look for `interface`.
- ADR 0011's ban on open imports across packages matches p162-163.

## 3. Functors and type classes

### Findings
- A functor is a function from structures to a structure; one dictionary implementation serves any ordered key (p195-197).
- The same type may carry different orderings, such as integers by size or by divisibility, and each gives its own dictionary module (p176-177, p183-186, p197).
- With opaque results each application makes new abstract types (p197).
- Combining modules needs sharing constraints to say that two copies of a dependency are the same type; Harper presents this as a strength, and the chapter shows how much writing it takes (p187-194, p198-204).

### For Pynkie
- One instance per type (ADR 0003, 0011) removes the sharing problem for type classes: every `Map<k, v>` with `Ord<k>` agrees on the order. No new construct is needed for that.
- A second ordering is a wrapper type, derived in one line (ADR 0011). Make the wrapper cheap at run time and show it in the sorted-collection docs with the divisibility or descending case.
- An ordering known only at run time (a locale, a user's sort column) cannot be an instance. Provide library constructors that take the comparison (`sortBy`, and a sorted map that stores its comparison in the value). Merging two such maps must say which comparison wins, or brand the map by a wrapper key type.
- A functor's other use, building a whole module from configuration, is a function returning a record of functions. Where the record must hide its state type, that needs a higher-rank or hidden type; whether Pynkie can express a hidden state type is undecided as far as I found. Try Harper's queue as the prototype.

## 4. Local definitions and mutual recursion

### Findings
- `let` and `local` limit helpers to an expression or to one declaration (p41-42); a checked factorial validates once and hides the unchecked worker (p119-120, also p213-214).
- Mutual recursion is declared explicitly by joining definitions with `and` (p78-79).
- Later rebinding does not change what an earlier function sees (p106-107).
- A partial application only saves work if the function does something between the arguments, so currying alone does not stage (p112-114).

### For Pynkie
- Private by default plus block definitions (ADR 0011, 0026) cover `local`.
- **Gap:** ADR 0026 does not say whether a local function may call itself or a later sibling. With no `and`, the rule should be: adjacent function definitions in a block form one recursive group; a value may not be read before its line. ADR 0013 already compiles recursive groups.
- **Gap:** no ADR found that fixes the initialisation order of top-level values, yet ADR 0011 allows import cycles within a package and ADR 0019 emits one JavaScript module per file. Order values by dependency, refuse a cycle among values with an error naming it, and test the cross-module case so JavaScript never reports an uninitialised binding.
- The shadowing example matches ADR 0026: a new name, never a change.

## 5. Laziness, streams and memoisation

### Findings
- Laziness is offered as opt-in data in a strict language, for infinite and on-demand structures (p143-145).
- By-need means evaluated at most once, unlike plain delaying (p144, p150). A thunk is a function of no argument; memoising needs a mutable cell (p272-274).
- A function over lazy data may force its argument on call or only when its result is forced, and the difference is observable through printing (p147-148).
- Recursive lazy values are built by backpatching and fail if forced while being built (p276).
- A sequence as a function from index to value needs no laziness feature, but the self-referential definition must be written so that it returns before recursing (p262-264).
- Memoised recursion splits into an unmemoised body and a memoised entry that call each other, with a bounded table or a dictionary (p270-272).
- The two-list queue is constant time only when each version is used once. Reusing an old version repeats the reversal; sharing the result by a hidden cache restores the bound (p245, p250).

### For Pynkie
- ADR 0002 rejects lazy evaluation as the default. An opt-in type does not reopen that, and it needs a core operation, because Pynkie source has no mutation and the cell of p273 cannot be written (ADR 0021). Proposal: `Lazy.delay(() -> ...)` and `Lazy.force`, with a library `Stream` over it. Not `Seq`, which is the sequencing class (ADR 0029). ADR 0029's names list has neither.
- Costs to solve in the design:
  - A crash during a force: remember it and report the same crash again.
  - A value that forces itself: crash with a message that names it.
  - Long chains of forces must stay stack safe (ADR 0013).
  - `dbg` and `Debug` must not force; decide `Eq` for `Lazy` (none is the safe start).
  - Crossing to JavaScript: give it a `.d.ts` type with an explicit force (ADR 0019).
- Effects inside a thunk are already impossible to run, because building an `Effect` does nothing (ADR 0002). The print-based surprises of p147-148 do not arise.
- Every Pynkie value is persistent, so a library queue built as on p248 has the weak bound of p250. Use the core's lazy cell or a structure with worst-case bounds, and property-test reuse of old versions.
- Offer `Function.memoize` over the same core support, keyed by `Eq` and `Ord`, so users do not thread a dictionary by hand. It is observably pure; only time and memory change. Bounded size should be an option, as the fixed table of p271 shows.

## 6. Failures and exceptions

### Findings
- Run-time faults and failed matches raise exceptions; a match the compiler did not warn about can never fail (p117-118).
- User exceptions carry values and are matched like constructors (p123-125). The exception type is open, and a handler cannot name a constructor that is out of scope (p125).
- Handlers keep the normal path clear and support backtracking (p120-123).
- Option results show failure in the type and force a check; exceptions are cheaper when failure is rare and escape the type; a failure continuation is more general (p255-258).
- Extending a datatype makes the compiler list every match to update (p103-104).

### For Pynkie
- ADR 0006 gets both sides of p256-258: failures in the type, and an uncluttered normal path with no handler needed until the caller wants one. Harper's three n-queens versions would make a good docs page showing one version in Pynkie.
- p125 supports the rule in theme 1: a failure case that escapes a public function must be nameable by its callers.
- Exhaustive matching and refusing bindings that can fail (ADR 0003, 0026) remove ML's `Match` and `Bind`.
- Backtracking in pure code needs `handle` or an equivalent on the plain result type (ADR 0006, 0022). Confirm it exists and measure its cost where failure is common (p257).
- Explicit crash and overflow (ADR 0012, 0014) play the part of precondition exceptions (p213). Prefer a smart constructor that makes the bad value unbuildable (p214, p285).

## 7. Representation independence as a test

### Findings
- A candidate implementation is correct if it stays related to a reference one through every operation; parametricity then means no client can tell them apart (p287, stated only).
- What counts as telling apart is visible results and effects, not time, space or private state (p130).

### For Pynkie
- This is model-based testing, which ADR 0025's command sequences support. A helper that runs two implementations side by side and compares observable results would make swapping a representation checkable. It pairs with `Seq.checkLaws` (ADR 0029).
- The guarantee depends on clients having no way to inspect a hidden type: no run-time type test, no automatic equality, no generic description from outside (theme 1). Parametricity is stated from the book; that type classes preserve it under these rules is from memory, unverified.

## 8. Teaching order

### Findings
- Order: evaluation, types and effects; bindings and scope; functions; data and matching; recursion; inference; data types; higher-order functions; exceptions; state and I/O; laziness; then the whole module language; then techniques (p6-12).
- Part I opens with a complete two-module program before any construct is explained (p16-19).
- Effects come late as things to use, though named from chapter 2 (p116). Memoisation returns as a technique after persistent queues have created the need (p250, p270).
- Abstraction is shown failing (too abstract) and then repaired (p174).

### For Pynkie
- Open the tour with a small two-module program where one module hides a type, then explain the parts.
- Teach hiding when an invariant first needs protecting, with the queue; teach `Lazy` when reuse of that queue is slow.
- Unlike SML, Pynkie cannot postpone `Effect` to late chapters, since all I/O goes through it (ADR 0002).
- Overloading `+` caused ML ambiguity at a `let` (p86-88). Pynkie's classes (ADR 0012, 0029) solve it with an inferred constraint; check that a local `double = x -> x + x` is generalised, or that the error says why not.
