# How language specifications are written

Researched 2027-01-01. Marks: **checked** means the claim was re-read at its source for this note; **read** means a research agent opened the source (web pages through a summarising fetcher, PDFs in excerpts); **snippet** means only a search result was seen. Unmarked text is judgment.

## Answer

- A spec has three parts that are written differently: the **grammar** (EBNF or close to it), the **static rules** (names, types, what is refused) and the **dynamic rules** (what a program does). The static and dynamic rules are prose, numbered algorithm steps, or inference rules.
- The useful ones give every rule a stable ID and make tests cite it. Keeping prose and formal rules by hand, side by side, goes wrong.
- For Pynkie: a Markdown reference with rule IDs, formal rules for a small calculus under both syntaxes, and every example run as a test. Write each area just before its compiler code.

## Where Pynkie is now

The decisions live in `docs/adr/`, and the [first slice map](https://github.com/dfadler/pynkie/issues/2) ends in a spec for that slice, handed to `/to-spec`. That spec says what to build. A language specification says what a Pynkie program means, for anyone who implements or uses it. ADRs do not do that job: they record why, are amended over time, and ADR 0029 notes that its lists live on a prototype branch and "the spec must copy them in".

## Existing specifications

| Spec | How it is written | Timing and upkeep | Lesson | Source |
|---|---|---|---|---|
| Standard ML '97 | Grammar, then inference rules for static and dynamic meaning; 136 pages | A formal definition was a goal from the start | Rigorous, yet ambiguities remained (overloading among them) that made implementations differ | [definition](https://smlfamily.github.io/sml97-defn.pdf), [history](https://smlfamily.github.io/history/SML-history.pdf) (read) |
| Haskell 2010 | BNF-like grammar, prose, translation of surface forms into a smaller language | Committee report; no formal semantics | Authors: users managed well without one, but most complexity is in the type rules, and leaving them informal lets compilers differ | [report](https://www.haskell.org/onlinereport/haskell2010/haskellch3.html) (read), [history §3.4](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/07/history.pdf) (checked) |
| R7RS-small | EBNF, prose, denotational semantics; 88 pages | Long after the language | The hand-kept formal part drifted from the prose | [report](https://standards.scheme.org/official/r7rs.pdf) (read), [thread](https://groups.google.com/g/scheme-reports-wg1/c/NqzjuhGiJdc) (snippet) |
| ECMAScript | Numbered algorithm steps in `ecmarkup` | After the first implementation; a proposal now needs spec text, tests and two implementations | Precise enough to execute and test | [process](https://tc39.es/process-document/) (read) |
| WebAssembly | Formal rules plus prose | Proposals need spec text, reference interpreter and tests | Writing every change twice was "laborious, tedious, and error-prone"; SpecTec now generates both (numerics and text format still by hand in 2025) | [SpecTec](https://webassembly.org/news/2025-03-27-spectec/) (checked) |
| Go | Small EBNF, plain prose, examples | A second compiler was built from the draft | Readable prose can carry a language whose type rules are kept simple | [spec](https://go.dev/ref/spec), [FAQ](https://go.dev/doc/faq) (read) |
| Rust Reference | Grammar, prose, an ID per rule | Describes an existing compiler, with gaps | Tests are tied to rule IDs and uncovered rules are listed | [coverage](https://doc.rust-lang.org/beta/reference/test-summary.html) (checked) |
| Ferrocene | Per construct: syntax, legality rules, dynamic semantics | Written after `rustc`, which wins where unclear | The per-construct layout is a good template | [spec](https://public-docs.ferrocene.dev/main/specification/general.html) (read) |

## Keeping it true

| Method | What it gives | Verdict for Pynkie | Source |
|---|---|---|---|
| Rule IDs cited by tests | A list of rules nothing tests | Do from the first page; no tool needed beyond a script | [Rust](https://doc.rust-lang.org/beta/reference/test-summary.html) (checked) |
| Examples in the spec run in CI | Examples cannot rot | Do; ADR 0040 decides the same for `@example` | |
| Executable model, fuzzed against the compiler | A second implementation that disagrees out loud | Worth it for the type and effect core. In Cedar, proofs found 4 bugs and differential plus property testing found 21 more | [paper](https://arxiv.org/abs/2407.01688) (checked) |
| Lean 4 | Language for that model; proofs can come later | Best candidate, not yet tried here | [Cedar's model](https://github.com/cedar-policy/cedar-spec) (read) |
| PLT Redex | Runnable small-step rules with random testing | Fallback if Lean slows design experiments | [docs](https://docs.racket-lang.org/redex/) (read) |
| Ott | One source to LaTeX and prover definitions; quiet project | Only if typeset rules are wanted | [repo](https://github.com/ott-lang/ott) (read) |
| K, SpecTec, ESMeta | Heavy or tied to one language | Skip | [K](https://github.com/runtimeverification/k), [ESMeta](https://github.com/es-meta/esmeta) (read) |
| Typing Haskell in Haskell | Type classes and inference written as a program | The closest template for Pynkie's type rules | [paper](https://web.cecs.pdx.edu/~mpj/thih/) (read) |

No single model was found that covers type classes, inference and effects together, and no ready-made tool that checks a spec's grammar against a parser. Both come from short searches, so neither is proof that none exists.

## Suggested shape

1. **One document per area** under `docs/spec/`: lexical structure, syntax, names and modules, types and classes, effects, evaluation, the JavaScript boundary. Each construct gets syntax, legality rules and dynamic rules, each with an ID such as `eff.handle.unhandled`.
2. **A calculus below both syntaxes.** Paren and Curry are views, so each is a grammar plus a translation into it, and meaning is defined once. This calculus is not the `Core` module of ADR 0021.
3. **Inference rules for the calculus only:** typing, class resolution and coherence, failure and service inference, evaluation order. Prose for the rest.
4. **Say what wins.** The spec is normative; a difference from the compiler is a bug in one of them, filed either way. ADRs stay the record of why.
5. **Tests cite rule IDs.** The corpus proposed in [ADR 0034](https://github.com/dfadler/pynkie/pull/115) (open) could carry them in `case.toml`.
6. **Model later, but leave room.** Writing rules as inference rules keeps a Lean model a transcription, not a redesign.

## Open

- Whether the first slice's `/to-spec` output and the language specification are one document or two. Recommended: two.
- How much of the type system to state as rules before the compiler exists. Recommended: all of it for the first slice's features.
- Not researched: how readers learn from a spec compared with a tutorial or reference.

## Outcomes

Routed from the backlog by one agent per report group; see `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| Write a normative docs/spec language reference, separate from the /to-spec slice spec, area by area before its code. | fog | #2 |
| Give every spec rule a stable ID and have corpus cases cite it in case.toml. | fog | #2 |
| Inference rules for one calculus under Paren and Curry; prose elsewhere; Lean model later. | fog | #2 |
| Run every spec example in CI. | fog | #2 |
| The slice spec must copy in library lists that live on a prototype branch. | decided | ADR 0029 |
