# PureScript lessons for Pynkie

This maps the findings in [PureScript pain points and criticism](PureScript%20pain%20points%20and%20criticism.md) onto Pynkie's recorded decisions (ADRs 0001 to 0003, the glossary) and onto the compile-target recommendations open in the handoff session (issue #8, round 1). It adds to [Haskell lessons for Pynkie](Haskell%20lessons%20for%20Pynkie.md) and does not repeat it; where the two overlap, this file says only what the PureScript evidence changes.

The PureScript side is sourced in that report, whose quotes were paraphrased from fetched summaries and not re-checked at source. The Pynkie side is my reasoning from the ADRs, not researched or prototyped. Nothing here proposes cutting a feature; every exposure is answered with a requirement or a decision to make early.

## Why PureScript is the closest warning

Pynkie's recorded design is PureScript's design with a different surface: strict evaluation, Haskell-style type classes with higher-kinded types, multi-parameter classes with functional dependencies, structural records, an `Effect` type, typed foreign declarations and JavaScript output. Haskell's failures come from defaults that could not be removed. PureScript had the chance to fix those defaults, did fix most of them, and still stayed small. Its critics describe two things:

- **Costs that follow from this exact feature combination**: stack safety, error text, an untyped boundary with JavaScript.
- **Work that a volunteer team never had the capacity to finish**: diagnostics, an optimising compiler, binding generation, documentation.

So the test the Haskell file sets (one blessed answer, and a mechanism to change it later) is necessary but not enough. PureScript adds a second test: **is the expensive work in the first slice, and is the maintenance surface small enough for the people Pynkie has?**

## Summary

| PureScript pain point | Pynkie today | Status |
|---|---|---|
| Stack safety is per monad and invisible in types | Strict; sequencing works for any type with the class (ADR 0003) | Exposed (1) |
| Errors leak desugaring, row variables and class internals | Error corpus required; no unwritten kinds (ADR 0003) | Partly avoided (2) |
| No progressive disclosure; hello-world needs a monad parameter | Concrete names beside general ones (ADR 0003) | Partly avoided (3) |
| `Effect` and `Aff` split | One `Effect` (ADR 0002) | Avoided |
| Effect rows that label without guaranteeing | Rejected (ADR 0002) | Avoided |
| Combining different failure types | Typed failure; no untagged unions | Open (4) |
| Foreign imports unchecked beyond "the export exists" | Typed foreign declarations (issue #8 Q3) | Exposed (5) |
| Hand classification of every foreign function as pure or not | `Effect` by default, trust marker for pure (Q3) | Addressed if adopted |
| No `.d.ts` converter; maintainers called one infeasible | Binding generator proposed (Q4) | Addressed in intent; hard part open (6) |
| No guaranteed runtime representation of data | Discriminated unions and plain objects for exports (Q6) | Partly avoided (5) |
| Optimiser is separate, not incremental, production only | Development and release modes proposed (Haskell file, 8) | Exposed (7) |
| Editor needs a successful build; seconds per action at scale | Query-based compiler proposed (Haskell file, 9) | Open (7) |
| Four package managers in six years | npm (Q7) | Addressed if adopted |
| No blessed UI framework; four JSON libraries | First-party libraries unspecified | Open (8) |
| Wrapper boilerplate; `DerivingVia` most wanted | One instance per type, wrappers for the rest (ADR 0003) | Exposed (9) |
| Paper cuts: instance names, no default methods, 32-bit `Int`, no tuple syntax | Syntax and standard library unspecified | Open (9) |
| Unpaid maintainers, many repositories, no 1.0 in thirteen years | One maintainer; no stated path to 1.0 | Exposed (10) |

## 1. Stack safety: the Haskell file's guarantee is too narrow

The Haskell file asks for self tail calls compiled to loops and constant-stack `Effect` sequencing. PureScript has both of those, in effect, and its stack-safety complaint is about everything else. Sequencing over ten thousand elements in an optional type overflows the JavaScript stack, because safety belongs to each instance and nothing in the types says which instances have it. The opt-in repairs carry overhead and cover only some instances. One writer who prefers strict evaluation said he fought this more than he ever fought laziness.

ADR 0003 makes the sequencing syntax work for any type with the right class, so Pynkie inherits the problem exactly. The guarantee has to cover three more cases:

- **Every instance of the sequencing class.** Make a stack-safe loop a required operation of the class itself, so an instance cannot exist without one. PureScript put it in a separate, optional class, and that is why coverage is partial.
- **Mutual and non-tail recursion.** Recursion is the only loop Pynkie has. Say what depth is guaranteed for a plain recursive `map` over a long list, and how the compiler meets it.
- **The standard library.** Every traversal is tested at a million elements against every standard instance, in the corpus that runs in CI.

## 2. Error messages: name the four leaks

ADR 0003 already makes error messages a requirement with a corpus. PureScript shows what the corpus must contain, because its ten years of complaints come from the same features Pynkie has chosen:

- **Sequencing sugar is reported as written.** PureScript reports a `do` block as a chain of desugared binds. Pynkie's errors must point at the sugar the user typed.
- **Record mismatches are field differences**: this field is missing, this one is extra, this one has the wrong type. Never a row type.
- **No compiler-generated names** for type variables in any message.
- **A failed class search explains itself in user terms.** The worst PureScript errors come from classes used to compute over record fields, where the user sees a missing instance of a class they never wrote.

Two process rules follow. No type-system feature merges without its corpus entries, since diagnostics added afterwards are what PureScript is still catching up on. And the corpus includes errors produced through a first-party library, because one Halogen user ranked its type errors below old C++.

This also settles a question the Haskell file left open. On the boundary of type-level computation, the PureScript evidence says no: functional dependencies stay an inference aid, and the needs that pushed PureScript users into computing over records (codecs, generic equality, printing) are met by built-in deriving.

## 3. Progressive disclosure is a testable requirement

The sharpest learning-curve criticism is not that any one feature is hard. A newcomer meets the class hierarchy, the vocabulary, the operators and the effect type in the first program, and the minimal Halogen example needs a monad parameter in a program with no effects. Concrete names such as `List.map` help, but they do not cover what the tools print.

- **The sample programs in issue #10 and the first chapters of the book (issue #17) are writable and readable without naming a type class.** Treat that as an acceptance test.
- **Inferred types shown in hovers and errors are part of the same requirement.** A beginner who writes `List.map` should not be shown a signature quantified over every mappable container.
- **The audience is TypeScript developers.** Material that assumed Haskell is why PureScript was easiest for the people who needed it least.

## 4. Combining failure types: an open question

PureScript's `Aff` has one fixed error type, and typed errors were built on top with row-based variants, which fed the error-message problem. Pynkie puts failure in the `Effect` type (ADR 0002) and has no untagged unions (ADR 0003). Neither ADR says what happens when two effects with different failure types are sequenced. Left open, this becomes the first place users write conversion boilerplate, and the first thing a library invents three answers to. It needs a decision, and its own entries in the error corpus.

## 5. The foreign boundary: checked, and one representation

Q3 answers PureScript's purity burden. Two parts of the complaint remain.

- **A wrong declaration must fail at the boundary.** PureScript accepts any type signature for a foreign import and the failure surfaces far from the binding. The Haskell file asks for a rule on `null` and `undefined`. Extend it to the whole declared type: in development builds the compiler emits a check that the foreign value has the declared shape and reports the binding by name when it does not. Whether release builds keep the check is a stated choice, per declaration.
- **Runtime representation is specified and never varies by build mode.** PureScript's data types have no guaranteed representation, and it differs between the standard backend and the optimiser. Q6 already fixes how exports look. Record it as a stable interface that holds for every sum type and record, in both build modes, so foreign code written against it keeps working.

## 6. The binding generator: the hard part is types, not purity

PureScript's maintainers twice called a `.d.ts` converter unlikely, for two reasons: purity and type-system mismatch. Q4's "everything is an `Effect`" removes the first. The second is untouched, and it is where earlier tools stalled. TypeScript declarations are full of things Pynkie has ruled out: untagged unions, overloads, optional fields, `any`, classes with `this`, and callbacks that perform effects.

- **A stated translation for each of those**, written down before the generator is built. For example, a union of string literals becomes a sum type, and anything untranslatable becomes an opaque foreign type with accessor functions. PureScript users write these by hand today.
- **A measured coverage target** against a fixed list of popular npm packages, run in CI, so "it works" has a number.
- **Hand refinements live in a separate overlay file** and survive regeneration when the package updates. Without this, every upgrade of a dependency discards the work of making its binding pleasant.
- **A position on npm.** PureScript's core team preferred more code written in PureScript over more bindings, against users who came for npm. Pynkie should say which it is; Q4 and Q7 imply npm comes first.

## 7. One compiler, and development and release that cannot drift

Here the PureScript evidence qualifies a Haskell-file recommendation. That file proposes a fast development mode and a whole-program release mode. PureScript has exactly this split, and it is a named complaint: the optimiser is a separate project, is not incremental, and is used only for production, so teams develop against one program and ship another, through three or more separately maintained tools.

The two modes are still right. The conditions that make them safe are:

- **The optimiser is part of the compiler**, released and tested with it.
- **The test suite and the compiler's own corpus run in both modes**, and a difference in behaviour is a compiler bug by definition.
- **Tree-shakeable output is a requirement of Q1**, since Pynkie emits standard modules and leaves bundling to existing tools.

On the editor, PureScript's language server needs a successful build before it can answer anything, and at 320,000 lines an automatic import took 15 to 20 seconds. The compile-time budget the Haskell file proposes should include editor actions on a large synthetic project, and the language server must answer on code that does not yet compile.

## 8. Name the blessed libraries before someone else ships three

PureScript's flagship UI library is described by its own maintainer as barely maintained, most professional users are on React bindings, and four JSON libraries compete, one of them written out of dissatisfaction with the others' error types. ADR 0002 says an Elm-style architecture can be hosted as a library. That is true, and it is also how PureScript ended up with no default.

- **First-party from the first release**: JSON decoding and encoding with derived codecs and readable failure messages, HTTP, a test framework, date and time, and one UI architecture.
- **The UI library's smallest program is no longer than Elm's**, and its types are covered by the error corpus (2, 3).
- **Decide the React question explicitly**: whether the blessed UI library renders through React, wraps it, or stands apart. That is where PureScript's professional users went.

## 9. Wrappers, deriving and the paper cuts

ADR 0003 gives a type one instance per class and sends every other behaviour to a wrapper type. PureScript has the same rule, and the result is measurable: deriving an instance through a wrapper was the most-wanted compiler change in its 2022 survey.

- **Wrappers are free at runtime and cheap to write**, and an instance can be derived by naming the wrapper whose behaviour to reuse. Decide this with ADR 0003's deriving list, since retrofitting it is what PureScript's users are still waiting for.
- **Class methods can have default implementations, and instances have no names.** Both are standing PureScript complaints with no defender.
- **For issue #10**: list and tuple literals, and a way to name a type argument at a call site. TypeScript's `f<T>(x)` form gives the second for free, and PureScript users asked for it at about 50%.
- **For the numbers decision in the Haskell file**: PureScript's integer is 32-bit because of how it compiles to JavaScript, and its numeric literals are not overloaded. Both draw complaints, and the maintainers defend the second. Choose deliberately.

## 10. Capacity is the main risk

The report's headline is that PureScript's users are happy and the project is short of people. Three core contributors stepped back in 2019, 2021 and 2024, one describing the role as small, annoying tasks. The compiler has been on one minor series since April 2022 with no 1.0. Pynkie starts with fewer people than PureScript had, so the design should remove maintenance work where it can.

- **One repository and one release** for the compiler, formatter, language server, optimiser, standard library and first-party libraries. PureScript spreads these across dozens of repositories that each need a release after a breaking change.
- **No infrastructure to run.** Q7's use of npm removes the registry. Generate package documentation as static pages, so there is no documentation server either.
- **The four things PureScript never had capacity for are already Pynkie requirements**: diagnostics, optimised output, binding generation and documentation. Keep them in the first slice. PureScript's history says they do not get done later.
- **Say what 1.0 means.** Per-package editions (Haskell file, 7 and 10) are what make an early 1.0 safe, because they let the language improve without breaking code. PureScript shows both failure modes: breaking releases until 2022, and no visible progress on the language since.

## Notes on the open compile-target recommendations (issue #8, round 1)

- **Q1 (JavaScript modules with `.d.ts` and source maps):** add tree-shakeable output as a requirement (7).
- **Q2 (whole program for applications, source-distributed libraries):** the Haskell file's fast development mode is right, with the conditions in (7) so the two modes cannot drift.
- **Q3 (foreign functions as `Effect`):** add a development-mode check of foreign values against the declared type (5).
- **Q4 (binding generator):** the most valuable item and the one most likely to stall. Needs the translation table, coverage target and overlay file in (6).
- **Q6 (how exports look):** widen from exports to a specified representation for all data, the same in both build modes (5).
- **Q7 (npm):** avoids PureScript's package-manager history outright.
- **Q5, Q8:** no conflict with anything in the report.

## Suggested additions to the wayfinder map

Items for "Not yet specified", beyond those in the Haskell file, in the order the lessons suggest they bite:

1. Stack safety for every sequencing instance, for mutual and non-tail recursion, and across the standard library (1).
2. The four error-message rules, and the rule that no type feature merges without corpus entries (2).
3. How different failure types combine in `Effect` (4).
4. Boundary checks on foreign values, and a specified data representation (5).
5. The binding generator's translation table, coverage target and overlay file (6).
6. Development and release parity; editor latency in the compile-time budget (7).
7. The first-party library list and the React question (8).
8. Deriving through wrappers, default methods, unnamed instances (9).
9. One repository, no hosted infrastructure, and a definition of 1.0 (10).

## Outcomes

Routed from the backlog by one agent per report group; see `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| Forbid functional dependencies from computing types. | rejected | Map records type-level computation stays allowed, with checking cost reported. Also in HL. |
| Fast dev and whole-program release, optimiser in compiler, tests both, differences are bugs. | decided | ADR 0005 |
| Language server answers on code that does not compile. | fog | #2 |
| Unbounded depth for every instance, mutual and non-tail recursion. | decided | ADR 0013 |
| Test every std traversal at a million elements against every standard instance. | fog | #2 |
| Errors show sugar as written, field differences, no invented names, class failures in user terms. | decided | ADR 0006 |
| No type feature merges without corpus entries; corpus includes errors through first-party libraries. | fog | #2 |
| Sample programs and hovers never require naming a type class. | fog | #2 |
| Specified runtime form for all data, same in both build modes. | decided | ADR 0019 |
| Check foreign values against declared type, naming the binding; release choice stated. | decided | ADR 0005 |
| Binding generator needs written translations, coverage target, overlay file surviving regeneration. | decided | ADR 0005 |
| State whether npm bindings or Pynkie rewrites come first. | decided | ADR 0005 |
| Output must be tree-shakeable by existing bundlers. | decided | ADR 0005 |
| Name JSON, HTTP, test, date-time and one UI library before first release; decide React. | fog | #2 |
| Wrappers free and cheap; derive an instance by naming a wrapper's behaviour. | fog | #2 |
| Class default methods; instances need no names. | decided | ADR 0027 |
| List and tuple literals and naming a type argument at a call site. | decided | ADR 0018 |
| One repository and release, no hosted infrastructure, static documentation. | decided | ADR 0009 |
