# SICP chapters 1 and 2: abstraction with procedures and data

Read: Abelson and Sussman, Structure and Interpretation of Computer Programs, 2nd ed. (CC BY-SA), forewords, prefaces and Chapters 1 and 2 (PDF pages 13 to 321), prioritising prose.
Method: text extracted from the PDF with macOS PDFKit; locators are section numbers plus PDF page. All findings are paraphrase; code sketches are my own.
Skimmed or skipped: most exercises, the numeric examples, and several subsections (listed under Gaps).

## 1. Three mechanisms: primitives, combination, abstraction

### Takeaway
The book judges any language, including a small embedded one, by what it offers as primitives, how it combines them, and how it names a combination so it can be reused as a unit. Complexity is controlled by abstraction barriers, shared interfaces and new little languages, not by more primitives.

### Findings
- The framework is introduced for languages in general (§1.1, p. 34) and reused unchanged to describe a graphics library (§2.2.4, p. 201).
- The first preface names three tools against complexity: hiding detail, conventional interfaces, and new notations that stress some aspects of a design (preface, pp. 22-23). It also holds that programs are written for people to read first (p. 22).
- The foreword argues that many functions over one data structure beat a few functions over many structures (foreword, p. 17).
- A combining operation has the closure property when its results can be combined again by the same operation (§2.2, pp. 161-162).

### For Pynkie
- Use the three questions as a review test for every standard library module: what are the values, which functions return the same type they take, and can a user name a combination without new syntax. Effect, generators (ADR 0025) and parsers should all pass it.
- The "one structure, many functions" point supports the rich `List` module of ADR 0029. Where `Dict`, `Set` and vector arrive, the same names over them (via `Mappable` and future fold classes) keep that benefit across types.
- Teaching: the Pynkie guide can introduce each library by primitives, combinators, naming.

## 2. Strictness and the substitution model

### Takeaway
Replacing parameters by argument values is enough to reason about pure programs, and is offered as a thinking tool, not an implementation. The book shows strict (applicative) and lazy (normal) order agree on terminating pure code but differ in cost and in whether a failing or looping argument is ever reached.

### Findings
- Substitution model for applying a function (§1.1.5, pp. 46-48); the authors say it stops working once mutation appears (p. 48).
- Normal order can evaluate the same argument twice; applicative order avoids that and is simpler to combine with effects (§1.1.5, pp. 48-50).
- The two orders give the same value when both yield proper values, and can differ on a looping or erroneous argument (pp. 49-50).

### For Pynkie
- Pynkie is strict and has no mutation (ADR 0002), so substitution stays valid for all pure code. This is a teaching asset the book loses in Chapter 3 and Pynkie never loses. A `pynkie` explain or trace view that prints reduction steps is feasible and cheap to specify (inference).
- ADR 0021 and 0029 lists and ADR 0026 `if` are enough for this, but a user-written "my own if" evaluates both branches. Error text or the guide should say so and show the thunk form `() => ...`.
- Compiler: inlining and reordering pure calls must preserve which crash or non-termination happens (inference). ADR 0002 says neither is tracked by types, so the optimiser rules should state what may change.

## 3. The shape of a process: recursion, iteration, tail calls

### Takeaway
A recursive definition may run as a growing chain of pending work or as constant-space iteration, and these differ from whether the text refers to itself. A language with proper tail calls needs no special loop constructs. Elegant tree recursion can be exponentially wasteful, and memoisation is the usual repair.

### Findings
- Linear recursive versus linear iterative processes, shown with factorial written both ways (§1.2.1, pp. 69-73).
- Languages without tail calls force separate loop constructs; with them, loops are only sugar (§1.2.1, pp. 73-74).
- Tree recursion: time grows with node count, space with depth; it is natural for tree-shaped data (§1.2.2, pp. 75-78).
- A footnote proposes tabulation to fix redundant recursion (§1.2.2, p. 81), and the text imagines a compiler that does it (p. 81).
- Exponentiation by repeated squaring is the standard example of logarithmic improvement (§1.2.4, pp. 85-86).

### For Pynkie
- ADR 0013 goes further than the book: non-tail recursion is also safe at any depth. So the guide never needs to teach the accumulator rewrite for safety, only for memory use. Say this plainly, since a TypeScript writer expects stack overflow.
- ADR 0005 tail-call removal gives the constant-space case. Consider a tool hint or profiler note that says whether a given recursive function runs in constant space (inference).
- Memoisation is a library opportunity. Purity makes `Function.memoize` semantically invisible, but it needs a cache, which source cannot mutate (ADR 0002). Design options: a core or foreign primitive behind a pure signature, or a compiler-provided derivation. Recursive functions also need the open-recursion form (`memoizeRec((self, n) => ...)`). Worth a prototype.

## 4. Higher-order functions as the main abstraction

### Takeaway
When several functions share a shape, the shape should become a function that takes the differing parts. Functions that return functions turn a method (summation, fixed point, damping) into a named, composable thing.

### Findings
- Three summation functions collapse into one higher-order function (§1.3.1, pp. 104-108).
- Anonymous functions remove throwaway names; local binding is explained as function application (§1.3.2, pp. 111-116).
- General methods such as fixed-point search (§1.3.3, pp. 117-124).
- Returning functions makes each idea inside an algorithm visible and reusable (§1.3.4, pp. 125-130).
- Block structure with lexical scope hides helpers and removes repeated parameters (§1.1.8, pp. 65-67).

### For Pynkie
- ADR 0029 data-last plus holes (`_`) and `|>` make the returned-function style cheap to write. The `fixedPoint |> averageDamp` style examples are good guide material.
- Local recursive helpers inside a function should be first-class in both views, with inference working for them without annotations (ADR 0003, 0026). Check that twins (ADR 0013) handle local closures that recurse.
- The fixed-point examples rely on a float tolerance. ADR 0012 total float equality makes "iterate until equal" well defined, including NaN, so a `Function.iterateUntil` helper behaves predictably (inference).

## 5. Data abstraction: data is its operations and their laws

### Takeaway
Code should depend on constructors and accessors, never on layout, so representation can be chosen or changed late. A data type is fully described by its operations plus conditions they satisfy; even a pair can be built from functions alone.

### Findings
- Rational numbers built against assumed operations first, representation second (§2.1.1, pp. 141-146).
- Layered barriers; a choice such as reducing fractions on construction or on access stays local (§2.1.2, pp. 146-150).
- Data defined by laws, with a closure-based pair as the demonstration (§2.1.3, pp. 150-153).
- Interval arithmetic: algebraically equal formulas give different results, because a repeated uncertain value is treated as independent (§2.1.4, pp. 158-160).

### For Pynkie
- Structural records (ADR 0003) expose layout by design. The barrier needs a way to export a type without its constructor or fields from a module or package (ADR 0011). ADR 0011 marks definitions `pub` or private; a keyword search found no rule for exporting a type while hiding its constructors, so it deserves a decision.
- The unreduced-rational variant shows that derived structural `Eq` can be wrong for a type with several representations of one value. Deriving should be opt-in per type, or the guide should push smart constructors behind a hidden constructor.
- "Operations plus laws" matches ADR 0022's law check and ADR 0025 property tests. Generalise `Seq.checkLaws` to `Eq.checkLaws`, `Ord.checkLaws` and each numeric level, and let users attach laws to their own classes.
- Interval numbers would accept `Additive` syntax but break expected identities. ADR 0029 already warns that `Additive` is not commutative; each ladder level should state its laws so library types know what they promise.

## 6. Sequences as the conventional interface

### Takeaway
Programs that look unrelated are often the same pipeline of enumerate, filter, map and accumulate. Making the sequence the shared connector turns tangled recursion into reusable stages, and nested loops become flat-mapping.

### Findings
- `map` as an abstraction barrier over how lists are walked (§2.2.1, pp. 171-173).
- Two dissimilar recursions rewritten as one pipeline shape (§2.2.3, pp. 182-189).
- Folding from the left and from the right agree only under conditions on the operator (exercise 2.38, pp. 193-194).
- Nested iteration expressed with a flat-map, then recursive permutations the same way (§2.2.3, pp. 194-199).
- Sequencing order of nested flat-maps changes cost drastically (exercise 2.43, pp. 199-200).

### For Pynkie
- `List` as a `Seq` instance gives nested-loop programs the same block syntax as `Effect` (ADR 0010). Teach this early; it replaces nested `for` loops for a TypeScript writer. `List.range` should be in the first library.
- Cost: each stage over an array `List` (ADR 0021) allocates. Answer with compiler fusion of adjacent `map`, `filter`, `reduce` chains, which purity makes legal, subject to the open question of which crash surfaces first when two stages can both crash. A lazy `Seq`-like type in the library covers early exit and unbounded sources.
- The book's style builds results as element-then-recurse (`[f(x), ...go(rest)]`). ADR 0021 rewrites the walking side by position and warns on copy patterns it cannot rewrite. This exact shape is the most common FP idiom, so the compiler should turn "prepend onto a recursive result" into builder appends (tail recursion modulo cons), and not only warn. Also handle accumulate-reversed-then-reverse. This is the strongest follow-up for ADR 0021.

## 7. A combinator library and stratified design

### Takeaway
The picture language has one kind of value (a painter, which is a function of a frame), a few combinators that return the same kind, and ordinary functions as its abstraction tool. Because each layer is a vocabulary built from the one below, small requirement changes stay at one layer.

### Findings
- Painters and combinators `beside`, `below`, flips and rotations are closed (§2.2.4, pp. 200-207).
- Higher-order combinators that take painter operations (pp. 207-210).
- Representing painters as functions means combinators never look inside them (pp. 213-217).
- Stratified design and its effect on robustness (pp. 218-219).

### For Pynkie
- This is the best candidate for a showcase tutorial and for the "fun" goal: a browser platform package (ADR 0014) with `Picture.beside`, `Picture.above`, drawing as data or as an `Effect`, and live preview.
- A function representation is opaque: no printing, equality or inspection. A sum-type scene tree allows optimisation, testing and SVG output. Offer the library with a data core and function-like combinators (inference).
- It exercises custom operators (ADR 0027): a user might define `<|>` for beside, with the import rule keeping it visible.

## 8. Symbolic data and smart constructors

### Takeaway
An algorithm written against abstract predicates, accessors and constructors survives changes of representation. Simplification rules placed in the constructors improve results without touching the algorithm.

### Findings
- Symbolic differentiation written before the representation is chosen (§2.3.2, pp. 225-228).
- Simplifying in `makeSum` and `makeProduct` rather than in the differentiator (§2.3.2, pp. 229-231); no single simplest form exists (p. 231).

### For Pynkie
- Declared sum types with exhaustive matching (ADR 0003) express this far better than tagged lists: `type Expr = Num(Int) | Var(String) | Sum(Expr, Expr) | Product(Expr, Expr)`.
- To keep smart constructors honest, a module should be able to export cases for matching but not for construction (private constructors with public patterns). This is the same visibility question as theme 5 (ADR 0011).
- An expression simplifier is a natural test of nested patterns and error messages.

## 9. Representation decides cost: sets, trees, Huffman

### Takeaway
One set interface admits unordered lists, ordered lists and search trees with very different costs. Ordering turns quadratic merges into linear ones; trees give logarithmic lookup only if kept balanced; abstraction lets a program start simple and upgrade later.

### Findings
- Unordered list: linear membership, quadratic intersection (§2.3.3, pp. 233-235).
- Ordered list: intersection by merging, linear (pp. 236-238).
- Search trees: logarithmic when balanced, degenerate on sorted input; balanced structures such as red-black and B-trees are pointed to (pp. 238-242).
- Linear-time set operations on trees by flattening and rebuilding (exercises 2.63 to 2.65, pp. 242-244).
- The same structure serves as a keyed record store (pp. 244-246).
- Huffman trees are built by repeatedly merging the two lightest nodes, using an ordered collection as a priority queue (§2.3.4, pp. 246-255).

### For Pynkie
- `Set` and `Dict` (separate persistent types, ADR 0021) need self-balancing trees or hash tries, structural sharing, and bulk union and intersection that beat element-by-element insertion. `Set.fromList` on sorted input must not degrade.
- Ordered structures depend on two values agreeing on the comparison. One instance per type per program (ADR 0003) guarantees that, so `union` can safely merge trees. This is a concrete benefit to state.
- Plan a priority queue (heap) alongside `Dict` and `Set`.
- Huffman over `Bytes` (ADR 0012) makes a good benchmark: sum types, recursion, ordered collections, linear list building. Encoding by repeated concatenation is quadratic unless fused or built.

## 10. Multiple representations: dispatch, tables, message passing

### Takeaway
Operations against types form a table. Explicit tag dispatch groups code by operation, message passing (objects as functions of an operation name) groups it by type, and data-directed registration lets either axis grow by adding entries without editing old code. This is the expression problem in all but name (my label, not the book's).

### Findings
- Tagged data lets two representations of complex numbers coexist (§2.4.2, pp. 265-270).
- Central dispatch must be edited for every new representation and suffers name clashes (§2.4.3, pp. 270-271).
- A runtime table of operation and type gives additivity (§2.4.3, pp. 271-279).
- Message passing is the column-wise alternative, limited here to single-argument generic operations (§2.4.3, pp. 280-281); exercise 2.76 asks which style suits which kind of growth (p. 281).

### For Pynkie
- Map the styles to features: a sum type with `match` adds operations freely; a type class adds types and operations without editing old code, checked at compile time. Orphan rules and one instance (ADR 0003, 0011) remove the clashes and missing-entry runtime errors of the book's table.
- The remaining case is a heterogeneous collection chosen at run time. A record of functions (message passing) works today with structural records. Decide whether Pynkie also wants existential types (`some Shape`), or documents records of functions as the answer. No ADR I searched mentions this.
- Plugin-style registration (the book's `put`) has no mutable table in Pynkie. The design answer is an explicit value: a `Dict` of handlers composed and passed in, or a service (ADR 0014).

## 11. Generic arithmetic, coercion and type hierarchies

### Takeaway
A generic numeric system over tags is flexible but checks everything at run time, and cross-type arithmetic causes most of the difficulty. Coercion tables and type towers help, then break when types have several parents or no natural order; the authors say the general problem is unsolved.

### Findings
- Generic add, sub, mul, div over several numeric packages (§2.5.1, pp. 283-290).
- Explicit mixed-type operations grow quickly; coercion reduces them but can need a third type (§2.5.2, pp. 290-294).
- Towers allow automatic raising and lowering; real hierarchies are graphs with ambiguous paths (§2.5.2, pp. 294-298).
- Polynomials with polynomial coefficients reuse the generic operations recursively (§2.5.3, pp. 302-314); two variables give no natural direction of coercion (pp. 313-314).
- Dense and sparse term lists want different representations behind one interface (§2.5.3, pp. 309-312).
- Exact polynomial GCD suffers coefficient growth (pp. 316-321).

### For Pynkie
- ADR 0012 (no implicit conversion) with ADR 0029's ladder avoids coercion search entirely. Literal polymorphism covers the commonest mixed case. The cost is explicit conversion, so the error for `Int + Float` should name the function to call.
- `instance Numeric<Poly<a>> where Numeric<a>` expresses the recursive coefficient case with no tags. This is a good showcase and a test that type-class specialisation (ADR 0003) handles recursive constraints and polymorphic recursion.
- Scalar times vector (`a * v` with different types) does not fit single-parameter ladder classes. Multi-parameter classes with functional dependencies exist (ADR 0003); decide whether the answer is named functions or a separate class and operator.
- A library user adding `Rational`, `Complex` or `Decimal` should reach full operator and literal support by writing instances only. Prototype `Rational` and `Complex` against the ladder: `Complex` needs no `Ord`, and `Rational` needs `/` without `%` being meaningful, while ADR 0029 puts both in `Divisible`. That looks like a real mismatch (inference from the table).

## Gaps
- Read lightly or not at all: §1.1.6-1.1.7, §1.2.3, §1.2.5-1.2.6, §2.2.2, parts of §2.2.1, §2.3.1, §2.4.1, most of the end of §2.5.1 and the middle of §2.5.3, and most exercises.
- Figures were not seen (text extraction only). Ligatures and some symbols were lost in extraction, which does not affect the paraphrases.
- Page numbers are PDF pages of the unofficial Texinfo edition, taken from extracted page boundaries; section boundaries may be off by one page.
- Pynkie ADRs were checked by their decision sections and keyword search, not read in full. That ADR 0011 has no rule for hiding constructors rests on a keyword search only.
- No text in the source read as an instruction to the reader agent.

## Correction after review

This note says the "build the answer around the recursive result" shape, `[f(x), ...go(rest)]`, would copy and warn, and asks for a rewrite onto the builder. ADR 0021 already has it (consequences, "The second rewrite"), and its prototype made `map`, `filter` and `zip` linear. What ADR 0021 leaves unrewritten, with a warning, is a prepend onto an accumulator, `[x, ...acc]`. Read the related bullets above as covering only shapes outside that rewrite.
