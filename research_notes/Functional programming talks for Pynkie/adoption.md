# Adoption lane: talk notes

Source: YouTube auto-captions, so names and numbers may be mis-heard. Flags are marked "unsure".
ADR claims come from targeted searches and excerpts, not a full read.

Short keys: [Sperber](https://youtu.be/iV9UMNOTvN0), [Olsen](https://youtu.be/0if71HOyVjY),
[Muratori](https://youtu.be/LgvH67G4iL8), [Martin](https://youtu.be/bmFKEewRRQg),
[Martelli](https://youtu.be/BSQISgH65_A).

## 1. Ideas

### Teaching and diagnostics

- **Diagnostics that stay inside what the project has used.** Beginners get errors that name features they have not met, and some Haskell teachers tell students to ignore the message ([Sperber](https://youtu.be/iV9UMNOTvN0)). ADR 0003 already bans unwritten kinds. Extend the rule: track which features a package uses (classes, effect failure rows, user-defined sequencing), and phrase errors without the others, with the full form behind the diagnostic code. Nothing is removed from the language, unlike staged teaching languages. Also add a corpus test: a beginner-shaped mistake must not produce an unused-feature term. Touches 0003, 0007.
- **A type error that carries a witness value.** Sperber's runtime "signature violation" names the actual value and the place, and in the evaluations he cites it beat type-mismatch text ([Sperber](https://youtu.be/iV9UMNOTvN0)). For a mismatch or a missing match arm, have the checker print a concrete value and its path: "`Parrot` reaches `speak` from line 16". Cheap for sum types and literals, reusing the exhaustiveness witness and the derived generators of 0025. Put it in the structured form so agents can turn it into a test. Touches 0003, 0007, 0025.
- **Design recipe as a compiler command.** Students who follow data description, signature, examples, template, body, succeed; the template falls out of the data type mechanically ([Sperber](https://youtu.be/iV9UMNOTvN0)). Add a fix or command that, from a signature, writes the `match` skeleton with one arm per case and a `?name` in each, and record fields for products. Placeholders (0007) then report the expected type and fitting values per arm. Agents get the same scaffold. Touches 0007.
- **The guide should be recipes, not examples.** "Here is a great program, now write yours" leaves most students unable to generalise; explicit named procedures for each data shape do not, and even strong students did not mind ([Sperber](https://youtu.be/iV9UMNOTvN0)). Structure the `pynkie guide` output as "if your data looks like X, do these steps", and test it with the agent guess-tracking already in 0007. This is a testable hypothesis for agents: recipe guide against example guide.
- **Teach sums against products first.** Sperber calls this distinction nearly unknown outside FP, even among professionals, and the biggest immediate gain for Java teams ([Sperber](https://youtu.be/iV9UMNOTvN0)). Make it the guide's first page, worded from TypeScript ("has these fields" against "is one of these"). Touches 0007.
- **Examples beside the function.** His teaching languages put signature and examples above the body, in the order one thinks, and he finds Haskell tooling weak at this ([Sperber](https://youtu.be/iV9UMNOTvN0)). 0032 puts tests in sibling files, which keeps that working. Add checked examples inside doc comments, run by `pynkie test` and shown on hover, in both syntaxes. It would be an addition to 0032 and 0017; I saw no ADR that covers it.

### Domain modelling and state

- **Sell user-defined sequencing types as domain processes.** Teaching State and Exception monads confuses; modelling a card game's steps (a command data type with continuations) lands, and hides the threaded `state1, state2, state3` ([Sperber](https://youtu.be/iV9UMNOTvN0)). Ship one worked example of exactly this, plus a `derive` that turns a command sum type into a sequencing type and its test interpreter, so nobody hand-writes the continuation plumbing. Touches 0010, 0013, 0022.
- **A state cell whose update function is pure by type.** Clojure atoms re-run the update function on conflict, which is safe only if it has no side effects, and Clojure relies on discipline for that ([Olsen](https://youtu.be/0if71HOyVjY)). Pynkie can enforce it: `update : (a -> a)` cannot perform an Effect. I found no ADR naming a state cell (searched "Ref", "atom"); confirm before treating it as a gap. Touches 0002, 0006.
- **One-copy bulk update for `List`.** Changing three elements of a million must not copy three times; Olsen's answer is wide-branching persistent tries (32-way) ([Olsen](https://youtu.be/0if71HOyVjY)). 0021 keeps `List` an array with persistent types separate. Add `List.patch` or an update block that compiles to one builder pass, ship the persistent vector early, and extend the copy warning to repeated `set` in a loop or fold. Touches 0021.

### Performance and boundaries

- **A query that explains cost.** Muratori's complaint about JavaScript and Python is that what the source will cost cannot be predicted and shifts yearly; he wants people to know what they give up ([Muratori](https://youtu.be/LgvH67G4iL8)). Add `pynkie query cost`: per function, where it emitted a heap-stack twin, a dictionary pass, a range check, a list copy, a megamorphic record read. No surveyed talk shows a language doing this. Pair it with a benchmark in CI over the emitted shapes so an engine change is caught by Pynkie, not by users. Touches 0007, 0013, 0019, 0021.
- **Check runtime forms against V8, not intuition.** Feldman's team swapped objects for arrays to save key strings and it got much slower, because consistently shaped objects become structs ([Muratori](https://youtu.be/LgvH67G4iL8)). Keep one hidden class per record and sum case (same field order, same fields); verify tuples-as-arrays by measurement. Touches 0019.
- **Finished against unfinished API.** Muratori wants a library to expose data directly where the design is done and hide it only where it is still moving; blanket hiding froze a serialisation mistake that Zig's visible fields let him work around ([Muratori](https://youtu.be/LgvH67G4iL8)). Two additions, neither a cut: a per-type stability mark that the publish-time API diff enforces, and an application-only, explicitly named peek at a dependency's private representation, listed with the trust markers. This mirrors 0011's application-only instance rule: nothing depends on an application, so nobody downstream breaks. Touches 0011, 0005.

## 2. Pain points, and whether Pynkie avoids them

| Pain | Source | Pynkie |
|---|---|---|
| Errors mention untaught features; teachers say read only the line number | [Sperber](https://youtu.be/iV9UMNOTvN0) | Partly (0003); see idea 1 |
| Haskell is hard to install, and instructions rot monthly | [Sperber](https://youtu.be/iV9UMNOTvN0) | Yes in design: one binary (0015). Verify the npm install path per OS in CI |
| Examples-only books leave a blank page | [Sperber](https://youtu.be/iV9UMNOTvN0) | Not yet; see recipes |
| Mutable arrays make callers read all code to know a value | [Olsen](https://youtu.be/0if71HOyVjY) | Yes for Pynkie code; a JS caller can still mutate (0021 says so) |
| A pure language "cannot do anything" until effects are explained | [Olsen](https://youtu.be/0if71HOyVjY) | Effects as values (0002); the guide must show an effect on page one |
| State hidden inside objects grows unnoticed; testing needs mocks | [Martin](https://youtu.be/bmFKEewRRQg) | Yes: services and fakes (0014, 0038) |
| Hybrid languages (Scala) get written as Java | [Martin](https://youtu.be/bmFKEewRRQg) | Yes: no classes or mutation (0001, 0002) |
| Python mutates a list passed to a function | [Martin](https://youtu.be/bmFKEewRRQg) | Yes |
| Name typos found only by a separate checker | [Martelli](https://youtu.be/BSQISgH65_A) | Yes: static types |
| Two string types kept for compatibility | [Martelli](https://youtu.be/BSQISgH65_A) | Yes: one `String` (0012). The lesson: remove ambiguity before users exist |
| Default argument values evaluated once and shared | [Martelli](https://youtu.be/BSQISgH65_A) (stated as behaviour) | Harmless with immutability |
| Standard library cannot track daylight-saving law changes | [Martelli](https://youtu.be/BSQISgH65_A) | Open. Make time zones a versioned data package or a platform service, so a law change never needs a compiler release |
| `import *` pollutes names | [Martelli](https://youtu.be/BSQISgH65_A) | Yes across packages (0011) |
| High-level HTTP wrappers make progress bars and streaming harder | [Muratori](https://youtu.be/LgvH67G4iL8) (Feldman) | Unknown. The Http service should expose chunks as the base operation, with "get whole body" built on it |
| Rewrites and updates silently lose features | [Muratori](https://youtu.be/LgvH67G4iL8) | Outside the language |
| Pedantic naming arguments about sum types put people off FP | [Muratori](https://youtu.be/LgvH67G4iL8) | Glossary helps; keep diagnostics free of theory names |

## 3. Opportunities

- **A beginner experience that needs no teaching dialect.** Sperber says almost no language besides Racket's family has put sustained effort into learner error messages and environments; Helium for Haskell got far less ([Sperber](https://youtu.be/iV9UMNOTvN0)). Usage-aware diagnostics, witness values and recipe scaffolds could give Pynkie this in the production language. Agents benefit from the same three.
- **Data-first functional architecture as documentation.** He says there is very little written on building large FP systems or on combinator libraries (he names one book by Sandy Maguire, "Algebra-Driven Design"; spelling unsure) ([Sperber](https://youtu.be/iV9UMNOTvN0)). A guide chapter that builds a whole event-and-command app bottom up would fill this and double as an agent skill.
- **"Functional first" made checkable.** Martin teaches pure code first and side effects last, by discipline, even in Java or Python ([Martin](https://youtu.be/bmFKEewRRQg)). Pynkie types already separate the two. A command listing the share of definitions that need no service would make the pitch measurable; compare Olsen's count of a library as almost all plain functions (944 functions, 28 protocols, about 18,700 lines; numbers unsure) ([Olsen](https://youtu.be/0if71HOyVjY)).
- **TypeScript teams as the "one day of data modelling" audience.** Sperber thinks one day introduces the idea and two to three days improve a Java codebase ([Sperber](https://youtu.be/iV9UMNOTvN0)). A one-day TypeScript-to-Pynkie lab on sums and products, with adoption one module at a time, is a concrete entry route.
- **A single-file download script as the showcase.** Martelli's best pitch was a small `wget` with a progress hook, then a multithreaded version with a few added lines ([Martelli](https://youtu.be/BSQISgH65_A)). Make the same program a Pynkie acceptance example: one file, no project (0007), progress, then bounded concurrency. It tests the Http streaming point above.

## 4. Disagreements

- **Types or runtime feedback for learners.** Audience members (and, as Sperber reports it, Wadler in the 1980s) hold that static types fix beginners' problems; Sperber says concrete runtime violations teach better first, and types go down easily afterwards ([Sperber](https://youtu.be/iV9UMNOTvN0)).
- **Recipes or exploration.** Sperber rejects trial and error and constructionism for most learners; audience members argue structure imposed early becomes dogma, or should wait until the problem is felt ([Sperber](https://youtu.be/iV9UMNOTvN0)). Martin teaches by doing, without theory or vocabulary, in groups ([Martin](https://youtu.be/bmFKEewRRQg)).
- **Trust or constrain the programmer.** Martelli: distrust-driven features such as private members are baggage ([Martelli](https://youtu.be/BSQISgH65_A)); Muratori agrees on encapsulation ([Muratori](https://youtu.be/LgvH67G4iL8)). Martin prefers languages that make bad code hard ([Martin](https://youtu.be/bmFKEewRRQg)).
- **Testing effect code.** Martin says pushing libraries to the edges means that code needs no unit tests or mocks ([Martin](https://youtu.be/bmFKEewRRQg)). ADR 0037 tests foreign code at its boundary, which is the safer position.
- **What FP is.** Olsen: a refactoring of what you already know, not "forget everything" ([Olsen](https://youtu.be/0if71HOyVjY)). Sperber: describe it to outsiders as "everything is data" rather than first-class functions ([Sperber](https://youtu.be/iV9UMNOTvN0)). Both are usable Pynkie messaging; the second is the fresher one.
- **Is FP a language or a habit.** Muratori values the functional mindset but writes C and mixes in mutation where he prefers ([Muratori](https://youtu.be/LgvH67G4iL8)). A local-mutation-that-stays-pure form would answer this audience; I did not check whether any ADR covers it.

## 5. Talks read

- [Why We're Teaching Programming Wrong: A Haskell Perspective](https://youtu.be/iV9UMNOTvN0), Michael Sperber: teaching beginners and professionals; the most useful talk here.
- [Functional Programming in 40 Minutes](https://youtu.be/0if71HOyVjY), Russ Olsen: pure functions, persistent data, atoms, from Clojure.
- [Casey Muratori on "The Big OOPs"](https://youtu.be/LgvH67G4iL8), Software Unscripted: history of OOP, encapsulation, performance; partly off-topic (Windows, Twitter).
- [Teaching functional programming to noobs](https://youtu.be/bmFKEewRRQg), Rob Martin: juniors, functional-first, mob programming; mob process parts off-topic.
- [Python for Programmers](https://youtu.be/BSQISgH65_A), Alex Martelli: a circa-2007 Python introduction; mostly off-topic apart from design values.
