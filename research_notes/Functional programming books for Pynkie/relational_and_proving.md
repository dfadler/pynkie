# Relational programming and machine-checked proof: notes for Pynkie

Scope: all 10 PDF pages of the Reasoned Schemer (2nd ed.) file, which is a preview with front matter, contents and one foreword page only.
J-Bob (`scheme/`): README, `j-bob-lang.scm` and `j-bob.scm` in full, `little-prover.scm` sampled. Read, not run.
Skipped: `acl2/`, most of the proof transcripts. Relational material in themes 1 to 4 is largely from background knowledge and labelled as such.

## 1. What the Reasoned Schemer file actually holds

### Takeaway
The file supports very little: who wrote the book, how it is organised, and the foreword's framing that a relational language can be built on a functional base. It contains no code, definitions or explanation of miniKanren.

### Findings
- PDF p1 to p6: cover, title pages, credits (Friedman, Byrd, Kiselyov, Hemann), copyright (MIT Press, 2018) and dedications.
- PDF p8: contents. Ten chapters; chapter 10 (printed p144) is titled "Under the Hood", followed by "Connecting the Wires" and an afterword by Kowalski.
- PDF p10 (printed p. ix): first page of the foreword by Steele and Sussman. The book builds relational programming on top of functional programming, taught by question and answer. Checking a solution can be far cheaper than finding one.
- Inference from the contents and foreword: the implementation is explained late (chapter 10) after use is taught first.

### For Pynkie
- Teaching: use first, implementation last is a workable order for a library chapter.
- The "verify is cheaper than find" split recurs in theme 6: a proof checker or law check can be small even when finding proofs is hard.

## 2. Relations instead of functions (background, not from the source)

### Takeaway
A relation states which combinations of arguments and result hold, so any of them may be unknown. One `append` definition can then join lists, split a list, or check a candidate.

### Findings
- miniKanren has a very small surface: unify two terms, introduce fresh variables, choose between clauses, and run a query for up to n answers.
- "Running backwards" needs no inverse functions; it is search over substitutions. Some queries have infinitely many answers, and some fail to terminate depending on goal order.
- Arithmetic and negation do not come for free; relational numbers need their own encoding or constraint support.

### For Pynkie
- Fits as a first-party library, not a language form (same stance ADR 0014 takes for layers).
- Sketch (my own, illustrative):

```ts
const appendo = <a>(xs: Term<List<a>>, ys: Term<List<a>>, out: Term<List<a>>): Goal =>
  either(
    all(unify(xs, nil), unify(ys, out)),
    fresh((h, t, rest) => all(
      unify(xs, cons(h, t)), unify(out, cons(h, rest)),
      suspend(Unit => appendo(t, ys, rest)))))
```

- `List` is an array (ADR 0021), so a logic list with an unknown tail needs its own term type in the library. Head and tail of a partly unknown list cannot be an array slice.

## 3. Unification and typed logic terms (background, not from the source)

### Takeaway
The engine is a substitution from variables to terms, a walk that chases variables, and a unify that extends the substitution or fails. In a typed language the interesting part is deciding which types can contain unknowns.

### Findings
- An occurs check is needed to reject a variable bound to a term containing itself.
- The substitution is persistent: each branch extends it without disturbing the others.

### For Pynkie
- Needs a persistent `Dict` (ADR 0021 leaves it outside `List`, and the first library has no maps yet).
- A derivable `Unify` class would give every sum type, record and tuple a unifier from its generic description (ADR 0003 deriving), the same route ADR 0025 uses for generators. One instance per type is enough here.
- Open question: is the type `Term<List<a>>` (library builds wrapped constructors) or can derivation produce an "open" version of a user's type? The second is far nicer to use.

## 4. Interleaving search, streams and the sequencing class (background, not from the source)

### Takeaway
Goals map a state to a lazy stream of states. Fairness comes from delaying recursive goals and alternating between branches, so one infinite branch cannot starve another. A strict language can do this with explicit thunks.

### Findings
- microKanren (Hemann and Friedman, 2013) shows the whole core fits in a few dozen lines of Scheme, with delays written as zero-argument procedures.
- Choice between streams swaps sides at each delayed node; conjunction is a monadic bind over streams.
- Kiselyov and co-authors (LogicT, 2005) treat fair choice and fair conjunction as operations separate from ordinary bind. With interleaving, how binds are associated can change answer order (recalled, verify).

### For Pynkie
- ADR 0002 (strict) is enough: a delay is a function of `Unit` (ADR 0026), and a stream is a sum type with cases for empty, answer-and-rest, and delayed. No laziness feature required. Ergonomics could use a helper such as `suspend`.
- ADR 0010 / 0022: a `Search` type with a `Seq` instance gets `<-` notation, which reads well for conjunction.
- ADR 0013 is at risk here (inference): the compiler rewrites recursion onto `loop` assuming associativity and identity laws. A fair `bind` that is associative only up to answer order would let the rewrite change which answers come first. Options: keep `bind` lawful and expose fairness as separate functions (`interleave`, `fairBind`), or let `Seq.checkLaws` take a chosen equivalence and state that the rewrite needs strict equality. Prototype this.
- Recursion through a choice combinator passes the call as an argument, so ADR 0013 leaves it to twins and the heap stack; deep searches are safe from overflow by that promise.

## 5. A tiny total language

### Takeaway
J-Bob's object language has four kinds of expression (variable, quoted constant, `if`, application), a handful of built-in operators, and recursive definitions that are accepted only with a termination argument. Every primitive answers for every input, so equations hold without side conditions about crashes.

### Findings
- `j-bob-lang.scm`: `car`, `cdr` of a non-pair yield the empty list; arithmetic treats non-numbers as zero; predicates return symbols.
- `j-bob.scm`, `rator?`: the operators are equality, pair operations, a naturals test, size, plus and less-than.
- `j-bob.scm`, `totality/claim` and `totality/if`: a recursive function needs a measure; the claim says the measure is a natural number and decreases at each recursive call, under the conditions of the branch that reaches it. With no measure, recursion is rejected.
- `little-prover.scm`, chapter 9 definitions: a first termination attempt for `align` using tree size is left unproved, and a custom weight function, itself proved natural and positive, is used in its place.

### For Pynkie
- Pynkie is not total (integer overflow crashes, ADR 0012; general recursion, ADR 0013). Equational claims must say "when both sides produce a value", or the law checker must compare crashes too.
- A totality subset need not restrict the language: an opt-in marker on a function, checked for structural recursion on sum types, with a user-supplied measure when that is not enough. It would help law proofs and mark functions safe to run at compile time.
- Totality is also useful information for agents (ADR 0007), as a queryable fact.

## 6. Proof as checked rewriting

### Takeaway
A J-Bob proof is data: a definition, a seed, and a list of steps. Each step names a location in the expression and an equation to apply there. The checker only verifies; it never searches, so it stays simple and predictable.

### Findings
- `j-bob.scm`, `step?`, `equality/def`: a step is a path (branch names or argument positions) plus an axiom, earlier theorem or function applied to arguments. Built-ins applied to constants are evaluated.
- `equality`: an equation rewrites in either direction.
- `follow-prems`: a conditional theorem applies only where the focus sits inside `if` branches that establish its premise.
- `rewrite/prove`: success means the claim has been rewritten to the constant true.
- `rewrite/define`, `J-Bob/define`: a definition enters the environment only when proved, so later proofs build on earlier ones.
- `rewrite/continue`: a step that changes nothing ends the run, and later steps are ignored. The user gets the current expression back with no message naming the failed step.

### For Pynkie
- Structured, replayable proofs or derivations suit agents (ADR 0007): the state after each step is inspectable.
- Do the opposite on failure: report which step did not apply and why, with a stable code.
- Equational reasoning is a selling point of purity worth teaching: substitute a definition, simplify, repeat. An editor action "inline this call and simplify" could show it on real code with no prover at all.

## 7. Induction comes from recursion

### Takeaway
J-Bob has no separate induction principles written by hand. Naming a total function as the seed makes the checker derive the cases and hypotheses from that function's branch structure and recursive calls.

### Findings
- `j-bob.scm`, `induction/claim`, `induction/if`: each branch gets the claim, assuming the claim for the arguments of the recursive calls made there.
- `prelude`: list and tree induction are ordinary tiny recursive functions, proved total, then reused as schemes.
- `seed?`: the seed is a measure for a function and an induction scheme for a theorem, so one slot serves both.

### For Pynkie
- A sum type declaration already determines its structural induction, its derived generator (ADR 0025) and its derived unifier (theme 3). One generic description could drive all three.
- A recursive function's branch structure can also guide property tests: aim for coverage of each recursive case.

## 8. Laws for type classes, checked first and provable later

### Takeaway
J-Bob's theorems are named boolean expressions over variables, with `if` for premises. That is also exactly the shape of a property test, so one law declaration could serve testing now and proof later.

### Findings
- `j-bob-lang.scm`: `defun` and `dethm` expand to the same thing in Scheme; a theorem is a runnable function.
- `j-bob.scm`, `axioms`: conditional facts are written as nested `if` returning true when the premise fails.

### For Pynkie
- ADR 0022 / 0029 already have `Seq.checkLaws`. Generalise: a class states laws as named members, for example `law identity(x: f<a>) = map(v -> v, x) == x`, and the compiler derives the check from them, running on derived generators with shrinking (ADR 0025).
- Candidates: `Eq`, `Ord`, `Mappable`, the numeric ladder (ADR 0029). Honest caveats matter: `Float` addition is not associative and `Int` crashes on overflow (ADR 0012), so `Additive` cannot promise unconditional associativity.
- The same mechanism can replace the hand-written Pynkie-definition-versus-replacement test of ADR 0021.
- Open question: is `law` a language form (spelled the same in both views) or a library convention over ordinary functions?

## 9. How small the checker is, and what is trusted

### Takeaway
The whole assistant is one file of under 900 lines in a toy Lisp, including syntax recognition, totality, induction and rewriting. It is written in the same restricted language it reasons about.

### Findings
- `j-bob.scm`: 879 lines (about 784 non-blank, non-comment); 128 `defun`s; no dependency beyond the 38-line language file.
- `axioms`: 21 axioms cover pairs, equality, `if`, size and a little arithmetic.
- There is no separate inner kernel: all of `j-bob.scm` plus the axioms is trusted. The proof steps are not.
- `little-prover.scm`: 1157 lines of transcript; the later proofs are long chains of small manual steps.

### For Pynkie
- A law or proof checker over the target-neutral middle stage (ADR 0009 keeps a serialized form) is a realistic library or tool, not a compiler rewrite.
- The cost is proof verbosity. Answer it with design: automatic simplification (unfold, `if` rules, constant evaluation) that emits the explicit steps, so the checker stays small and humans write only the interesting ones. Agents can write steps and the checker rejects bad ones.
- A checker written in Pynkie would be a good dogfooding target alongside the self-hosted compiler goal.

## Gaps
- The Reasoned Schemer file is a 10-page preview. Nothing about miniKanren, the chapters' content, or the implementation comes from it. Text came from PDFKit plus a rendered contact sheet, because `pdftoppm` is not installed.
- Background claims in themes 2 to 4 (microKanren size, LogicT, associativity of fair bind) are from memory and unverified.
- `little-prover.scm`: only the chapter 1 and 2 openings, the pair proofs, the chapter 9 rotate, align and weight proofs, and the closing lines were read. `acl2/` was not read.
- Nothing was executed, so no claim that the transcripts check. Soundness of J-Bob's rules was not reviewed.
