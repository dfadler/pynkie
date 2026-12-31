# SICP chapters 4 and 5: languages and machines

Scope: SICP second edition (CC BY-SA), Chapter 4 (PDF 515 onward) and Chapter 5 (to about PDF 857), in my own words.
Read: the prose of most sections on evaluation, analysis, laziness, `amb`, queries, recursion on a stack, garbage collection, tail calls and compilation, from text extracted with macOS PDFKit.
Skipped: most exercises and long listings, the simulator, and parts of several sections (see Gaps). Page numbers are PDF pages.

## 1. A language is a program, and building one is a normal tool

### Takeaway
An evaluator is an ordinary program made of two mutually recursive parts: one evaluates an expression in an environment, the other applies a function to arguments. Once that is visible, inventing a small language is an everyday way to manage complexity, and many programs already are interpreters for one.

### Findings
- Chapter introduction: designers reach for new languages when the existing one stops describing the problem well; an evaluator is "just another program" (§4 intro, PDF 515-518).
- Eval is a case analysis over expression kinds; apply splits primitives from user functions. The evaluator supplies combination, variables, abstraction and special forms, not the primitives (§4.1, §4.1.1, PDF 520-528).
- Eval sees expressions only through predicates and selectors, so surface syntax can change without touching evaluation (§4.1.1, PDF 523).
- A closed case analysis means a new expression kind requires editing eval; data-directed dispatch is the alternative offered (§4.1.1, PDF 525).
- The host and guest notions of truth are kept distinct at the boundary (§4.1.1, PDF 527).
- Programs are data to the evaluator, and Lisp can expose `eval` to user code (§4.1.5, PDF 550-553).
- A new language is often first prototyped as an interpreter that borrows features from its host (§4.2, PDF 569).

### For Pynkie
- ADR 0020 views respell and never extend, and I found no macro system in the ADRs. So embedded languages should be designed as values: sum types for the syntax tree, an `eval` function over them, type classes and operator aliases (ADR 0027) for the surface. A "write a little language" guide would be a strong tutorial: exhaustive matching flags every interpreter that misses a new case.
- Offer both extension shapes on purpose: a sum type plus functions (new operations are cheap) and a type class with one instance per node kind (new node kinds are cheap). Document when to use which.
- View independence matches the book's abstract syntax: one tree, several spellings (ADR 0004, ADR 0020).
- Purity means no `eval` over live environments is needed. If runtime evaluation is ever wanted (a REPL, a playground), it can be a package interpreting a typed tree; an inference: it would reuse the serialised middle stage of ADR 0009.
- A small reference interpreter over the middle stage would give a differential-testing oracle for the JavaScript output and for the later self-hosted compiler (inference; ADR 0009 already asks for host-independent corpora).

## 2. Sugar as translation to a small set of forms

### Takeaway
Many constructs need no evaluation rule of their own: they can be rewritten into simpler ones before evaluation. This keeps the evaluator small, but letting users define such rewrites brings name-capture problems, and translated code can change meaning in subtle ways.

### Findings
- `cond` is handled by rewriting to nested `if`; `let` is equivalent to applying a lambda (§4.1.2, PDF 535-538).
- User-defined rewrites are macros; easy to add naively, hard to make hygienic (footnote, PDF 535).
- A procedure differs from a special form: only the former can be passed to higher-order functions (§4.2.1, PDF 572; §4.2.3, PDF 583).
- An open-coding compiler that treats primitive names as reserved goes wrong when a program rebinds them (exercise premise, §5.5.6, PDF 850).

### For Pynkie
- Lower `<-` blocks, `if`, interpolation, list spread, `_` holes and operator aliases to a small typed tree in named passes. Keep source spans and a record of the original form, so errors and hover speak surface Pynkie (ADR 0007, ADR 0010's hover rule).
- Do not call that small tree "core": the glossary already uses **Core** for the primitive module (ADR 0021, 0029).
- Make desugaring hygienic by construction: generated names refer to resolved symbols, never to whatever a user bound under the same text.
- Order matters: `<-` needs types (ADR 0022 joins `Result` steps), so some lowering must run after checking (inference).

## 3. Mutual recursion and definition order

### Takeaway
Definitions that look sequential often need simultaneous scope, and getting this wrong works by accident until something reads a name too early. The fix is to declare all names first, and to decide what happens when an initialiser needs a value that does not exist yet.

### Findings
- Sequential definition only happens to work when all definitions are functions that are not called during setup (§4.1.6, PDF 554-556).
- Scanning out definitions creates all names first and errors on premature use (§4.1.6, PDF 556-557).
- Three defensible answers exist for a value that depends on a later value; the authors note the fully simultaneous one is hard to implement efficiently (exercise and footnote, PDF 559).
- Simultaneous scoping also makes compile-time variable addressing possible (footnote, PDF 556; §5.5.6, PDF 846).

### For Pynkie
- ADR 0011 allows import cycles inside a package and ADR 0026 allows local definitions. A rule is needed for non-function values in a recursive group, local or top level: reject at compile time with the cycle spelled out. JavaScript's temporal dead zone would otherwise surface as a runtime crash in ES module cycles (inference).
- Open question for an ADR, if not already covered in ADR text I did not read: the initialisation order of top-level values across modules, and whether self-referential values (a recursive parser) are allowed through an explicit deferred form.

## 4. Analyse once, run many times

### Takeaway
Walking the syntax tree again on every execution is wasted work. Turning each node once into a closure that only needs an environment is a cheap middle point between an interpreter and a compiler, and the same dispatch later becomes the code generator.

### Findings
- Analysis returns an execution function; a function body is analysed once however often it is called (§4.1.7, PDF 562-567).
- Even the sequencing of statements should be composed during analysis, not looped over at run time (§4.1.7, PDF 566-568).
- The compiler has the same structure as the analysing evaluator, emitting instructions instead of closures (§5.5.1, PDF 800).
- Compiled code beats the evaluator partly because the interpreter must prepare for any subexpression while the compiler knows which one it has (§5.5, PDF 798-799).
- A compile-time environment gives each variable a (frame, position) address, avoiding name search (§5.5.6, PDF 845-849).

### For Pynkie
- Library pattern to teach and use: a DSL exposes `compile : Ast -> (Env -> Value)`, so parsers, queries, validators and format strings are analysed once. It works today in a strict language with closures.
- A self-hosted evaluator or a REPL can use closure compilation as its first fast tier. Its calls are higher-order and indirect, so it is a good stress test for ADR 0013: measure whether such closures get twins and what that costs.
- On JavaScript the host resolves lexical variables, so lexical addressing matters only for an interpreter or a native target.

## 5. Laziness, thunks and memoisation as an opt-in

### Takeaway
Delaying arguments lets users write their own control forms and describe infinite or self-referential data. It costs a thunk (expression plus environment), forcing points at every strict use, and confusion about memoisation when effects exist.

### Findings
- A user-defined `unless` fails under strict evaluation because both branches are evaluated first (§4.2.1, PDF 570-572).
- A thunk is forced where a value is truly needed: primitive argument, condition, function being applied; memoising it gives call-by-need (§4.2.2, PDF 572-573).
- Strictness can be chosen per parameter, with or without memoisation (exercise, §4.2.2, PDF 583).
- With lazy constructors, separate stream types and duplicate list functions disappear, and feedback definitions can be written directly (§4.2.3, PDF 583-585).
- Memoisation and assignment interact confusingly (footnote, PDF 573).

### For Pynkie
- ADR 0002 rejects default laziness. Answer the lost expressiveness with a standard `Lazy<a>` (memoised; safe to memoise because source is pure) and a `Stream<a>` type beside the strict `List` (ADR 0021), with the same function names so learning carries over.
- ADR 0018 has no zero-parameter function type, so a plain delay is `Unit -> a`. Check that writing one is light in both syntaxes; this decides whether user control forms feel natural.
- `&&` and `||` are listed as library operators (ADR 0029), and operators are aliases of functions (ADR 0027). In a strict language that evaluates both sides unless the compiler or a parameter annotation says otherwise. I found no ADR stating short-circuiting; settle it. A per-parameter delayed marker would also serve `Option.getOrElse`, assertion messages and parser alternation.
- Effects are already delayed descriptions, so `whenever`, `retry` or `unless` over `Effect` need no laziness. Say this in the docs.
- Recursive grammars need deferred construction in a strict language: provide `Parser.lazy` or have the compiler allow a recursive parser value through a marked form (theme 3).

## 6. Search by success and failure continuations

### Takeaway
Backtracking can be a library-sized idea: each computation receives what to do with a result and what to do on a dead end, and a result comes with a way to ask for another. Most of the complexity is plumbing that sugar can hide.

### Findings
- `amb` picks among alternatives and fails with none; a `require` filter is built from it (§4.3.1, PDF 589-591).
- Search is depth-first with chronological backtracking; results can be requested one at a time (§4.3.1, PDF 592-594). Smarter dependency-directed backtracking is noted (footnote, PDF 592-593).
- Unbounded choice composed naively under depth-first search fails to reach all answers (exercise, §4.3.1, PDF 594-595).
- The implementation extends the analysing evaluator so execution functions take environment, success and failure; assignments must be undone on failure (§4.3.3, PDF 606-612).
- The same parser can be turned into a generator by changing only the leaf (exercise, §4.3.2, PDF 606).

### For Pynkie
- Ship a `Search<a>` (or `Stream`-backed) instance of the sequencing class so `<-` writes nondeterministic programs and `require` is an ordinary function. `List` is also an instance (ADR 0002 consequences, ADR 0010) but, being a strict array (ADR 0021), it builds every answer; a lazy search type is needed for first-solution and infinite cases.
- Immutability removes the undo machinery: keeping an old state is free.
- A CPS search type is exactly the deep, higher-order recursion ADR 0013 promises to survive. Use it as a benchmark program and consider a stack-safe declaration (ADR 0022).
- Offer depth-first and a fair interleaving choice as distinct functions, so infinite generators do not silently starve.
- Parsers that also generate are a fun showcase and link to ADR 0025's choice-record generators (inference).

## 7. Queries, pattern matching and unification

### Takeaway
A query language is another evaluator: a stream of binding sets flows through matching, conjunction chains it, disjunction merges it, and rules are its abstraction. It is declarative only up to a point, since clause order affects speed, termination and the meaning of negation.

### Findings
- Matching extends an immutable frame of bindings or fails; streams of frames carry all answers, and are lazy because rules can yield infinitely many (§4.4.2, PDF 644-649; footnote PDF 655).
- Unification generalises matching to variables on both sides and may leave variables partly determined (§4.4.2, PDF 650-652).
- Applying a rule mirrors applying a function: bind, then evaluate the body (PDF 652-653).
- Rule variables are renamed per application to avoid clashes (§4.4.4.4, PDF 674); binding a variable to a term containing itself needs a check (PDF 677).
- Rules can loop depending on order (§4.4.3, PDF 657-659); `not` filters existing bindings and means "not derivable" (PDF 659-660).
- Real systems index the data before full matching (footnote, PDF 645).

### For Pynkie
- A `Query` or `Logic` package is feasible as ordinary code: persistent `Dict` for frames (ADR 0021), `Option` for match failure, a lazy stream for answers. Persistent `Dict` speed will bound it.
- A typed version needs typed logic variables; how far records, sum types and derivation (ADR 0003) can generate the term plumbing is a good prototype question.
- Unification is also the heart of Pynkie's own inference (ADR 0003, 0006, 0010). Writing it in Pynkie (with occurs check and fresh renaming) is a natural first self-hosting module (ADR 0009).
- Teach the honest limit: declarative DSLs still have an execution order, so document it per DSL.

## 8. Recursion, explicit stacks and tail calls

### Takeaway
Recursion needs no magic: one copy of the code, a return label and a stack of the values needed later. A tail call needs none of that, provided the implementation does not save anything it will never use.

### Findings
- Tail calls reuse registers; non-tail recursion saves live values and a continue label on a stack (§5.1.3-5.1.4, PDF 714-721). Only values needed afterwards must be saved (PDF 720).
- The stack is the only unbounded part of a recursive machine (§5.1.4, PDF 718).
- The metacircular evaluator does not determine whether the guest is tail recursive; it inherits the host's behaviour (§5.4.2, PDF 782).
- The explicit-control evaluator is tail recursive because it restores the continuation before evaluating the last expression; one needless save-restore destroys the property (§5.4.2, PDF 780-783).
- Arguments and environments held in collected memory make tail calls easier than in C-style stacks (footnote, PDF 824).

### For Pynkie
- ADR 0013's flat heap stack with a switch per group is this construction: case number as continue label, live locals as saved registers. Twin generation therefore wants a liveness pass in the middle stage, and popped slots should be cleared so the array does not retain garbage (inference).
- A self-hosted or interpreting evaluator gets unbounded depth from ADR 0013 even when written directly, but its guest tail calls must reach host tail position to stay in constant space (ADR 0005 tail-call removal). Add a test: a guest loop of many millions of iterations.
- Tail position must be preserved through desugaring (`if`, `match`, blocks, `handle`); check it on the lowered tree.

## 9. Compiler structure: targets, linkage and composable code fragments

### Takeaway
Each code generator is told where to put the result and what to do next, and returns a fragment with a summary of what it needs and what it changes. Combiners use the summaries to add saves only where required, so the individual generators stay simple.

### Findings
- Target and linkage (fall through, return, jump) are parameters of compilation (§5.5.1, PDF 802).
- Fragments carry needed registers, modified registers and instructions; `preserving` alone inserts save and restore (§5.5.1, PDF 803-805; §5.5.4, PDF 826-829).
- Alternative branches and out-of-line function bodies need their own combination rules (§5.5.4, PDF 829-830).
- A call with return linkage becomes a plain jump; calls are assumed to clobber everything (§5.5.3, PDF 824-825).
- Stack use in the factorial example drops sharply when compiled compared with interpreted (§5.5.7, PDF 855).
- Compiled and interpreted functions can call each other through shared conventions (§5.5.7, PDF 851-853).
- Compiling the compiler and comparing outputs across machines is a correctness test (footnote, PDF 856).

### For Pynkie
- For JavaScript emission, pass a destination (return, assign to name, discard) and an exit (fall through, return, continue loop) down the generator. This yields clean statements for `match`, `if` and tail loops without wrapper functions.
- Compose summaries bottom up (live variables, may call, may be deep, tail or not) instead of rescanning. ADR 0013's exported "shallow" fact is the cross-module version of "a call clobbers everything": precise summaries avoid the pessimism.
- Keep a documented calling convention shared by compiled code, twins and any interpreter or JavaScript implementation, matching ADR 0019 and 0013.
- Inline `Core` operations (ADR 0029) by resolved symbol, not by name.
- Self-hosting test (ADR 0009): the stage 2 and stage 3 compilers should produce identical output, which requires deterministic emission from the start.

## 10. Memory and native targets

### Takeaway
Unbounded allocation is an illusion kept up by tracing what is reachable from the machine's roots. A copying collector only touches live data and compacts it, at the price of reserving a second space.

### Findings
- Garbage is whatever cannot be reached from the registers; stop-and-copy moves live cells, leaves forwarding marks, and uses a scan and a free pointer instead of recursion (§5.3.2, PDF 759-768).
- Its cost follows live data, unlike mark-sweep's full sweep, and it compacts (footnote, PDF 761-762).

### For Pynkie
- On JavaScript the host collects. The concern is retention: memoised streams whose head stays referenced, and long-lived closures or stack slots.
- For a later native target (ADR 0005, 0013), the growable stack and any module values are the roots. Immutable data makes generational collection attractive (inference, not from the pages read).
- The collector's constant-stack traversal is a reminder that derived `==`, ordering and `Debug` on very deep structures must also respect ADR 0013.

## Gaps
- Not read or only spot-checked: §4.1.2 to §4.1.4 (PDF 529-549) apart from the derived-expression text at PDF 535-539; PDF 576-582; most of §4.3.2 (PDF 596-605); PDF 613-621 (rest of the `amb` evaluator); §4.4.1 (PDF 627-642); most of §4.4.4 (PDF 664-693).
- Chapter 5: PDF 694-713 and 723-750 (machine language and simulator), 751-758 (memory as vectors), 769-778 (core of the explicit-control evaluator), 787-794, most of §5.5.2, §5.5.3 and §5.5.5 (PDF 807-824, 831-844), 857-861.
- Exercises were skimmed; claims that rest on an exercise or footnote are marked so.
- ADRs were checked through Decision sections and keyword search only, so "I found no ADR" statements need a second look.
- No instructions aimed at a reader agent were noticed in the source text.
