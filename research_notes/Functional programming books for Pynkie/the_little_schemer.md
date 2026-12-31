# The Little Schemer (Friedman and Felleisen, 4th ed.): notes for Pynkie

Read: the 159-page scanned PDF, via local OCR (no text layer). Chapters 1-5 and 7 skimmed, chapters 6, 8 and 9 read closely.
Not in the file: the end of chapter 9 (the finished Y combinator) and all of chapter 10 (the evaluator); some printed pages are also missing.
Locators are PDF page numbers. Code sketches are my own, not the book's.

## 1. Teaching by question and answer, one idea at a time

### Takeaway
The book is a two-column dialogue: a small question on one side, its answer and reason on the other. It asks the reader to predict before it tells, and it introduces a new idea only when an example has made it necessary.

### Findings
- The reader needs only reading, numbers and counting; questions rise in difficulty and the reader is told not to rush (PDF p5).
- Questions the reader cannot yet answer are asked on purpose, and the answer says so (PDF p21-22).
- A function is first traced call by call on one input, then the reader restates its purpose in their own words (PDF p22-27).
- Wrong first attempts are written out, run, found wrong and repaired: removal that loses the earlier elements (PDF p41-43), insertion that drops the matched element (PDF p55-56).
- "No answer" is a normal reply, followed by the law that explains why (PDF p12-18).
- Laws and commandments arrive right after the reader has met the pattern, and some are stated as preliminary, then revised twice as data gets richer (PDF p29, p70-71, p89-90).

### For Pynkie
- Book: predict, run, compare, then name the rule. Show a plausible wrong version and its real output before the right one.
- Rules can be staged ("preliminary", then final) as long as the page says which version it is.
- Docs tooling (inference): an interactive page where each question hides its answer and runs in the browser fits ADR 0005 (JavaScript output) and could show Paren or Curry from one source (ADR 0020).

## 2. Errors as laws

### Takeaway
Each primitive gets a short law saying what it accepts, stated when the reader first breaks it. The message is about the operation's domain, not about the machine.

### Findings
- Laws cover head, tail, construct, empty test and atom equality: what arguments are allowed and what comes back (PDF p11, p13, p15, p16, p18).
- A wrong call is answered with the reason plus a pointer to the law (PDF p13, p17-18).
- The closing caution of one chapter: a representation change can silently break a function written for the old one (PDF p112).

### For Pynkie
- Where Scheme has a partial primitive, Pynkie has a type: `[first, ...rest]` in a `match` makes the empty case unavoidable (ADRs 0026, 0029 with `first` and `rest`).
- A diagnostic can follow the law shape: what the operation accepts, what it got, the form to write instead. Each diagnostic code (ADR 0007) can carry one such sentence, shown in the reader's syntax (ADR 0015).
- A "missing case" message should show the missing value as an example (`[]`), which is the question the reader failed to ask.

## 3. Structural recursion: the shape of the data gives the shape of the code

### Takeaway
The commandments are a recipe: ask one question per shape the data can have, recur on the smaller parts, and build the answer around the recursive result. Lists need two questions, numbers two, nested lists three.

### Findings
In my own words, as far as the scan shows them:
- First: ask the empty or base-case question first, then cover every shape (PDF p29, revised p70, final p89).
- Second: build lists with the constructor (PDF p43).
- Third: when building a list, say what one typical element is and attach it to the recursive result (PDF p51).
- Fourth: each recursive call must move a tested argument toward the base case; final form names the step per data kind (PDF p63, p71, p90).
- Fifth: end a fold with the operation's identity: 0 for sums, 1 for products, empty list for construction (PDF p73).
- Sixth: simplify only after the function is correct (PDF p100).
- Seventh: recur on parts of the same kind as the whole, such as sub-expressions, not on whatever list happens to remain (PDF p106-108).
- Eighth: hide a representation behind helper functions (PDF p108-110).
- Tenth: collect several results in one pass (PDF p140).
- The Ninth (abstract repeated patterns into a function, from memory) is on a page the scan lacks. Its content is shown at PDF p132-134.

### For Pynkie
- Important cost: the Third Commandment is "prepend onto the recursive result". `[x, ...go(rest)]` is the pattern ADR 0021 says copies on each step and draws a warning, so the most natural beginner recursion would warn in Pynkie. Design answer: have the compiler rewrite "spread one head onto a recursive call" into the core builder (tail recursion modulo cons), alongside the walk-by-position rewrite, so the textbook form is linear. Needs a prototype; touches ADRs 0021 and 0013.
- The same rewrite should cover filter shapes (sometimes keep, sometimes skip), two heads (insertion), and "copy the rest of the list unchanged" as a final step (PDF p47, p56).
- Trees: the three-question rule maps to a recursive sum type such as `type Tree<a> { Leaf(value: a), Node(children: List<Tree<a>>) }`. Scheme's untyped nesting has no direct equivalent, so the book and `std` should show this type early (ADR 0003).
- The Fifth Commandment is the `zero` and `one` of ADR 0029's numeric ladder; a fold over `Additive` can take its start value from the class.
- A termination hint is possible (inference): warn when a recursive call passes every argument unchanged.

## 4. Representation independence

### Takeaway
Arithmetic expressions and even numbers are shown to be choices of representation. Code written against accessor functions survives a change; code that peeks at the layout does not.

### Findings
- One evaluator for arithmetic works for infix and prefix layouts after changing only the accessors (PDF p105-109).
- Recurring on the raw list tail instead of the second sub-expression gives a wrong program (PDF p107-108).
- Numbers are rebuilt as lists of empty lists, and the same arithmetic mostly carries over (PDF p110-111).

### For Pynkie
- Opaque types at package boundaries are the direct tool; check that the module system lets a package export a sum type's name without its cases (ADR 0011 does not say in its Decision, open question).
- Records are structural (GLOSSARY), so hiding a representation needs a sum type or an abstract type, not a record alias. Views of data (pattern synonyms) could let callers match without seeing layout: open question.

## 5. Functions as values: abstraction found, not announced

### Takeaway
Higher-order functions come after several near-identical functions exist. The reader turns the one differing part into a parameter, then turns the function into one that returns a function.

### Findings
- Removal is parameterised by its equality test, then reshaped to take the test first and return the worker (PDF p127-131).
- Left insert, right insert differ in one line, which becomes a function argument; lambdas are then passed directly without names (PDF p132-134).
- The arithmetic evaluator shrinks to one branch once an operator symbol is mapped to a function (PDF p135).
- Partial application (specialising equality to one value) replaces a two-argument test with a one-argument one (PDF p129, p136-137).

### For Pynkie
- Book order: write three concrete functions first, then extract. This is the TypeScript reader's own refactoring habit.
- Holes cover the specialised test (`_ == "tuna"`, ADR 0008). The "takes a test, returns a worker" stage needs `f(test)(a, list)`, which ADR 0008 and 0018 keep visibly distinct from a three-argument call; an error on confusing them should show both types (ADR 0018 already asks for counts in words).
- A recursive function returning a closure rebuilds it on every step (PDF p131). Lifting the inner loop once is a worthwhile optimisation or lint.
- The operator-to-function table is a `match` returning functions; operators as named functions (ADR 0027) make `match op { Plus -> Int.add; ... }` natural.

## 6. Collectors and multiple results

### Takeaway
To get several answers from one traversal, the book passes a function that receives them, and calls it a collector or continuation. Each recursive step wraps the previous collector with its own contribution.

### Findings
- Partitioning a list into removed and kept items in one pass (PDF p137-140).
- Carrying a rebuilt list plus two counters (PDF p141-143), and on nested lists, the filtered tree plus a product and a sum (PDF p144-146).
- The book calls this chain of collectors the hard part and builds it up through several named intermediate collectors (PDF p138-140).

### For Pynkie
- Returning a tuple or record with destructuring (ADRs 0008, 0026) gives the same result in the style a TypeScript writer guesses first. Teach that first, then collectors as the general form.
- Continuation style makes every call a tail call but builds a deep closure chain. ADR 0013's unbounded depth and twin encoding must cover calls through closures: add collector-style recursion on a long list and a deep tree to the depth tests.
- Non-tail calls on nested data (two recursive calls per node) are a good benchmark for twins, since only one can be a tail call.
- A `fold` over trees with a combining record would be the library answer to the three-accumulator function.

## 7. Partial and total functions, and what cannot be written

### Takeaway
The book names total and partial functions, shows that a changing argument is not the same as a shrinking one, and proves that a general "will this stop" function cannot be written.

### Findings
- A search that follows list elements as positions can loop forever: a partial function (PDF p148-149).
- Two rearranging recursions look alike; one terminates, shown by a weighted size measure, and one does not, though types would not distinguish them (PDF p149-151).
- The halting argument is built from a hypothetical total checker applied to a self-defeating function (PDF p152-153).

### For Pynkie
- ADR 0013 promises depth, not termination. A diverging pure function is possible, and the docs should say what a user sees (runs until memory or forever in a tail loop).
- A totality checker is not needed for the purity story. An opt-in check for structurally decreasing recursion could later help refactoring tools and agents (ADR 0007): open question.
- Property tests (ADR 0025) need a way to stop a looping case: a step or time bound per run.

## 8. Recursion without names

### Takeaway
Chapter 9 removes `define`: it unrolls recursion into a finite tower, then has the generator apply itself to get the next level on demand. The payoff depends on strict evaluation, where the self-application must be delayed by wrapping it in a lambda.

### Findings
- Finite unrollings bounded by a never-returning function show recursion as "as many levels as needed" (PDF p154-155).
- Passing the generator to itself removes the need to guess the depth (PDF p156-157).
- Factoring the self-application out into an eagerly evaluated argument loops forever; wrapping it as `x -> f(x)` fixes it (PDF p157-158). The file ends here, before the combinator is extracted.

### For Pynkie
- Pynkie is strict (ADR 0002), so the same delay trick applies, and it is a good small lesson on evaluation order.
- Inference: self-application does not type-check in an inferred type system without a recursive wrapper type (ADR 0003). The error for an infinite type should be readable and name that fix, for instance `type Rec<a> { Rec(run: Rec<a> -> a) }`.
- The book can show this as an optional chapter with the wrapper type. Zero-argument thunks are not available (ADR 0018), so the delayed form takes a real argument, as here.

## 9. A small core that explains itself

### Takeaway
The preface limits the language to a handful of primitives and forms, and the text grows everything else from them. The closing evaluator, which would show the language explaining itself, is not in this file.

### Findings
- The whole book uses about fifteen primitives and forms (PDF p4).
- Numbers, pairs, sets and relations are built from lists and functions (PDF p110-123).
- The arithmetic evaluator of chapter 6 and the symbol-to-function map of chapter 8 are the visible seeds of chapter 10 (PDF p105-109, p135).
- From memory, not checked against this file: chapter 10 defines evaluation of the book's own Scheme subset with environments as lists of name and value entries, closures as data and a dispatch per expression kind.

### For Pynkie
- Matches the direction of ADRs 0021 and 0029: a small `Core`, a library written in Pynkie that doubles as specification.
- A closing book chapter "a Pynkie evaluator in Pynkie" for a small subset is a good capstone and a stress test for sum types, `match`, `Result` failures and, later, the self-hosting goal (ADR 0009).
- An evaluator needs a map from names to values; `Dict` is outside the first library (ADR 0021), so the chapter either uses a list of pairs, as the book would, or waits for `Dict`.

## Gaps
- Chapter 10, the Intermission and the end of chapter 9 are absent: the PDF stops at printed page 170 plus a back cover, while the contents list chapter 10 at printed page 174. The applicative-order Y combinator and the evaluator are not verified. A complete copy is needed.
- Printed page numbers jump inside the scan (for example around chapters 6 and 9), so some pages are missing, including the one with the Ninth Commandment.
- Text came from OCR, so code details are approximate. No page was checked visually.
- Chapters 1-5 and 7 were sampled, not read line by line.
- No text in the source read as an instruction to the reader agent.

## Correction after review

This note says the "build the answer around the recursive result" shape, `[f(x), ...go(rest)]`, would copy and warn, and asks for a rewrite onto the builder. ADR 0021 already has it (consequences, "The second rewrite"), and its prototype made `map`, `filter` and `zip` linear. What ADR 0021 leaves unrewritten, with a warning, is a prepend onto an accumulator, `[x, ...acc]`. Read the related bullets above as covering only shapes outside that rewrite.
