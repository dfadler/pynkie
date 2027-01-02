# Haskell lane: talk notes for Pynkie

Only one of the five talks in this batch is about functional programming: Simon Peyton Jones on GHC's Core ([Into the Core](https://youtu.be/uR_VzYxvbxg), recorded around 2016 by its own arithmetic). The other four are about writing papers and giving talks. The lane needs a better batch; nearly everything below rests on that one talk.

"Talk says" is from the captions. "For Pynkie" is my inference, not a speaker's claim, and nothing here was built or measured.

Naming note: GLOSSARY.md already uses **Core** for the primitive operations module. The intermediate language discussed here needs another name.

## 1. Ideas

### 1.1 A small typed middle language, type-checked after every pass (ADR 0009)
- Talk says: GHC's expression type has nine constructors after 25-odd years; every pass goes from it to itself; an optional checker ("lint") runs between passes ([link](https://youtu.be/uR_VzYxvbxg)).
- What it bought him: a broken pass is reported at that pass, not as a crash in the generated program. It does not catch well-typed wrong answers.
- Every binder carries its type, so checking needs no inference or search and is fast.
- Polymorphism survives transformation because type abstraction and application are explicit (System F). Without that, inlining a generic function left ill-typed temporaries.
- For Pynkie: ADR 0009 already wants a serialized target-neutral middle stage. Make it this: explicitly typed, checked after each pass in every compiler test run. Agents will write most of the compiler, so a per-pass checker is a cheap guard that points at the faulty pass.
- Pynkie's version must also carry effect failure cases and services (ADR 0006), or passes can silently widen or drop them.

### 1.2 The middle language as a gate for every new feature (ADR 0004, 0020, 0021)
- Talk says: if a source feature elaborates into Core unchanged, it is only sugar. Core's type system had one major extension in 26 years.
- For Pynkie: require each language proposal to show its lowering. A proposal that needs a new node is a different class of decision from one that does not. This makes adding features cheaper to judge, not a reason to refuse them.

### 1.3 Programmer rewrite rules that are property-tested (ADR 0025, 0022, 0013; no ADR on rewrite rules)
- Talk says: library authors declare "this pattern may be rewritten to that one". It was expected to be a niche extra and became very widely used. It gives library-specific optimisation such as removing intermediate lists.
- GHC type-checks a rule but never checks that it is true. An audience member's question led him to call testing rules a good open project.
- For Pynkie: ship rules where every rule is also a property: generate inputs, compare both sides, fail `pynkie test` on a mismatch, and refuse an untested rule in release builds.
- The same machinery can check the four laws the ADR 0013 rewrite depends on. One concept, "a stated equation the tool tests", covers laws and optimisations.
- Functions as inputs are the hard case he named (fold/build). Generating functions is needed; check what ADR 0025's choice-record generators do for function-typed arguments.
- Rules can loop the optimiser (f(g x) rewritten to something containing the left side again). Give a step budget and report the rule by name when it is hit, not a silent cutoff.

### 1.4 Specialization as a use of the same rewrite mechanism (ADR 0003, 0021)
- Talk says: a type class constraint compiles to passing a record of functions, which is slow; GHC makes a specialized copy and installs a rewrite rule that redirects callers to it.
- For Pynkie: ADR 0003 gives full type classes on JavaScript, so the cost is real. No ADR I searched decides how instances compile. Decide it early: dictionary passing plus automatic specialization at known types, cross-package.

### 1.5 Ship inlinable definitions with packages (ADR 0011, 0016, 0019)
- Talk says: interface files carry definitions as well as types, so small functions from another package are inlined with no user action. This is why `not (null xs)` costs nothing.
- For Pynkie: a published package should carry the typed middle form next to the `.js` and `.d.ts`. Without it, abstraction across npm packages is never free. It needs a versioned format, and ADR 0009's serialized stage is the candidate. ADR 0021 notes the optimiser must remove the standard library's wrapper calls, which depends on this.

### 1.6 Join points map straight to JavaScript (ADR 0019, 0021)
- Talk says: "case of case" (move an outer match into each branch of an inner one) removes the intermediate values that inlining creates, and matters a lot. To avoid copying big branches, bind them as functions that are only tail-called; these compile to jumps with no closure.
- New in the talk: a naive transform stops a join point being one, and the fix is to push the outer match into the join point itself. He says GHC missed this for 25 years; Luke Maurer (caption says "Luke Moa") was implementing it then.
- For Pynkie: make join points a distinct node from the start rather than recognising them later, and emit labelled blocks with `break`, not closures. This is what lets `Option`/`Result` pipelines and `&&`-style helpers compile to plain branches.

### 1.7 Split inlining into small cascading steps
- Talk says: beta reduction only creates a `let`; one place (let inlining) holds all the judgment about code size and repeated work; each rewrite exposes the next, so run them interleaved and locally.
- For Pynkie (inference): strictness changes the safety rule. Moving or dropping a strict binding is only safe if it cannot throw, diverge or overflow. Trust-marked foreign functions and the TypeError of ADR 0023 are the traps. Add "may the optimiser drop or delay this?" to what a trust marker asserts (ADR 0005, 0037).

### 1.8 Make optimisation visible (ADR 0007, 0015)
- Talk says: flags dump the final Core, list the passes, and show each intermediate result, which is how he finds why code came out badly.
- For Pynkie: a command that prints a named definition after each pass, in Paren or Curry spelling, with a machine-readable diff saying which rule fired or why inlining was declined. An agent can then fix a slow function without reading emitted JavaScript. The view machinery of ADR 0020 may serve as the printer.

## 2. Pain points

| Pain point (all [Into the Core](https://youtu.be/uR_VzYxvbxg)) | Does Pynkie already avoid it? |
|---|---|
| A large source language that nobody fully understands | Partly: views add no constructs (ADR 0020). Nothing yet bounds the language itself; see 1.2. |
| Miscompiles found only by debugging generated code | Not yet: no typed middle language or per-pass check is decided. |
| Type errors reported in terms of desugared code; GHC avoids it by checking the full source | Should: check before lowering, and keep source positions and spellings. |
| Type inference is slow and full of ad hoc choices; the checked core is neither | Not checked here; how much inference Pynkie does is outside what I read. |
| Rewrite rules are trusted blindly | Open: Pynkie has no rules yet, and has property tests (ADR 0025) to check them. |
| Inlining heuristics are hand-tuned; no try-and-revert | Open. |
| The simplifier is not guaranteed to terminate; a step counter rescues it | Open: design the budget and its report from the start. |
| Inlining can duplicate work or code | Work: strictness evaluates a binding once. Code size: still needs heuristics. |
| Type class dictionaries cost dynamic calls | No: ADR 0003 takes the same design. See 1.4. |
| No current, systematic description of the compiler, only scattered papers and a wiki list | ADRs record decisions; a short spec of the middle language would fill the rest. |

## 3. Opportunities
- **Checked optimisation rules for library authors.** The speaker says GHC's are unchecked. A JavaScript-targeting language with tested rules could let a library remove its own overhead safely. This is the most distinctive item here.
- **Explainable optimisation for agents.** Pass dumps exist in GHC but as text for experts. Structured "why not inlined" output is something I know of no language offering well (unverified; not researched).
- **Systematic inlining.** He names "try it, keep it only if good things follow" as undone. An offline, cached search per package, driven by a benchmark, is plausible because Pynkie is pure and its compiler is query-based (ADR 0009). Measure before believing.
- **One typed middle form for many front ends.** He says nobody else had targeted GHC Core, and that a strict, call-by-value Core encoding laziness had not been shown in a production compiler. Pynkie is strict already; a documented, checkable middle form could serve views, a second target (ADR 0005) and a self-hosted compiler (ADR 0009). The "nobody" claim is from about 2016 and may be out of date.

## 4. Disagreements
- None of substance on language design: the one relevant talk has one speaker.
- A tension inside it: he praises lambda calculus as the intermediate language, yet the join point fix came from trying sequent calculus as the alternative ([link](https://youtu.be/uR_VzYxvbxg)). Worth reading the sequent-calculus and join point papers before fixing Pynkie's node set.

## 5. Talks read
- [Into the Core: Squeezing Haskell into Nine Constructors](https://youtu.be/uR_VzYxvbxg), Simon Peyton Jones: GHC's typed intermediate language and simplifier. The only relevant talk.
- [How to write a great research paper](https://youtu.be/1AYxMbYZQ1Y), Simon Peyton Jones: off-topic.
- [How to Write a Great Research Paper](https://youtu.be/VK51E3gHENc), same talk, another delivery: off-topic.
- [How to Write a Great Research Paper](https://youtu.be/WP-FkUaOcOM), same talk, a third delivery: off-topic.
- [How to Give a Great Research Talk](https://youtu.be/sT_-owjKIbA), Simon Peyton Jones: off-topic. One transferable habit for diagnostics and the guide: show a concrete example before the general rule.

Worth adding to the next batch (titles from memory, unverified): Peyton Jones on type classes, GHC's type checker, linear types and Verse; Kowainik or Alexis King on effect system performance; Edward Kmett; Conal Elliott.

Names to check: Yoseph/Josef (fusion expert, probably Josef Svenningsson), "USF" (probably the same person), "Javar" (Girard).
