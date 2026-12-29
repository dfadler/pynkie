# Pure TypeScript as valid Pynkie: feasibility, benefits and costs

Research for [issue #15](https://github.com/dfadler/pynkie/issues/15). It builds on the [interop levels](https://github.com/dfadler/pynkie/blob/research/ts-interop/docs/research/typescript-interop-levels.md), [prior-art](https://github.com/dfadler/pynkie/blob/research/prior-art/docs/research/prior-art-ts-adjacent-languages.md) and [effect-models](https://github.com/dfadler/pynkie/blob/research/effect-models/docs/research/effect-models.md) notes and does not repeat them. Sources are primary only: official docs, project repos, maintainer posts and papers. Checked 2026-12-28. No tool was downloaded, installed or run. Statements marked **(assessment)** are this document's reading, not something a source says. Gaps are listed under [Not verified](#not-verified).

## Summary

1. No existing project guarantees purity for a TypeScript subset. Lint rules ban mutation syntax but say nothing about `Date.now` or imports; research analyses are whole-program and small-scale; production tools (Rollup, React Compiler) assume purity where they cannot prove it.
2. A purity check on TypeScript source needs three things TypeScript does not supply: an effect table for every built-in, a rule for imports whose source is not checked, and either a total ban on mutation or an aliasing analysis. All three are Pynkie's to build.
3. Full inference and TypeScript's whole type system do not combine in any system found. TypeScript and Flow both chose local inference; systems with full inference (Elm, PureScript, OCaml, MLstruct) get structural records through rows or a purpose-built subtyping algebra, and none accepts `any`, assertions or overloads.
4. Every restricted-TypeScript language found (AssemblyScript, Static TypeScript) defines its own subset and drops `any`; none tracks TypeScript release by release. Editions (Rust), dual syntax with a rewrite tool (Scala 3) and "adopt only what is finished" (CoffeeScript) are the hardening mechanisms with a track record.
5. Parsing is solved in Rust (oxc, swc). Checking is not: the only Rust checkers found are archived (stc), not yet able to check real projects (Ezno), ten days old (tsrs) or partial (Biome). No measurement of how much real TypeScript is pure was found.

## Prior art for a pure or restricted TypeScript or JavaScript

### Lint-enforced functional subsets

[eslint-plugin-functional](https://github.com/eslint-functional/eslint-plugin-functional) describes itself as rules "to disable mutation and promote functional programming in JavaScript and TypeScript". Its README lists rules in groups: no mutations (`immutable-data`, `no-let`, `prefer-immutable-types`, ...), no other paradigms (`no-classes`, `no-this-expressions`, ...), no statements (`no-loop-statements`, `no-expression-statements`, `no-return-void`, `no-conditional-statements`), no exceptions (`no-throw-statements`, `no-try-statements`, `no-promise-reject`). The README marks 13 of them as requiring type information.

What it can guarantee:
- The absence of particular syntax (loops, `let`, classes, `this`, `throw`): these are syntactic checks.
- With type information, the absence of recognised mutating forms. [`immutable-data`](https://github.com/eslint-functional/eslint-plugin-functional/blob/main/docs/rules/immutable-data.md) flags property assignment, `delete`, `Object.assign(obj, ...)`, and array mutators such as `arr.push(3)`.

What it cannot:
- The README makes no purity claim, and no rule in its list concerns reading clocks, random numbers, I/O globals or the purity of imported functions.
- [`no-expression-statements`](https://github.com/eslint-functional/eslint-plugin-functional/blob/main/docs/rules/no-expression-statements.md) is a heuristic: a call whose result is unused is probably called for its effect. A call whose result *is* used passes, whatever it does.
- `immutable-data` ships escape options (`ignoreImmediateMutation`, on by default; `ignoreNonConstDeclarations`; `ignoreMapsAndSets`; name and accessor patterns), and its doc notes that `readonly` types do not stop modification of untyped objects.
- Being ESLint rules, they can be disabled per line or file **(assessment; the plugin's pages read do not discuss this)**.

The Effect library's position (purity by convention plus a plugin and a patched `tsc`) is in the prior-art note and is not repeated here.

### Restricted-TypeScript languages

- **AssemblyScript** calls itself "part a subset, part a superset - a variant" of TypeScript. It has no `any` or `undefined`, no union types yet, and "requires stricter type checking" than TypeScript; existing TypeScript is unlikely to compile but "sufficiently strict code can be ported with little effort" ([concepts](https://www.assemblyscript.org/concepts.html)). Its status page lists closures, iterators, rest parameters, exceptions and promises as not implemented ([status](https://www.assemblyscript.org/status.html)). It restricts for static compilation to WebAssembly, not for purity.
- **Static TypeScript** (Microsoft MakeCode) is "a subset of TypeScript" with its own compiler toolchain written in TypeScript ([Microsoft Research, MPLR 2019](https://www.microsoft.com/en-us/research/publication/static-typescript/)). The restrictions themselves were not read from the paper (see Not verified).
- Neither enforces purity. Both show the pattern the ticket describes: the project, not `tsc`, defines which TypeScript is accepted.

### Sound or stricter TypeScript

- TypeScript lists "Apply a sound or 'provably correct' type system" as a **non-goal** ([design goals](https://github.com/microsoft/TypeScript/wiki/TypeScript-Design-Goals)). The handbook says the unsound places "were carefully considered" and names function parameter bivariance and optional/rest parameter compatibility ([type compatibility](https://www.typescriptlang.org/docs/handbook/type-compatibility.html)).
- **Safe TypeScript** (Rastogi, Swamy, Fournet, Bierman, Vekris) made a sound mode by "stricter static checks and embedding residual runtime checks in compiled code", with a reported 15% runtime overhead when bootstrapping its own 90,000-line compiler ([Microsoft Research](https://www.microsoft.com/en-us/research/publication/safe-efficient-gradual-typing-for-typescript-3/)). Soundness there costs runtime checks; it is a research prototype.
- **Hegel** was a JavaScript type checker claiming "a strong type system and soundness checks" that read `.d.ts` files for library types. The repo was archived on 29 January 2024 and its README says the project "is closed and will not be developed anymore" ([repo](https://github.com/JSMonk/hegel)).
- **Ezno** is a Rust "TypeScript type checker and compiler with additional experiments", including "A *imperative* type system that tracks and evaluates the side effects of functions and control flow structures". Its README warns it "does not currently support enough features to check existing projects" and that it is not aiming at parity with `tsc` ([repo](https://github.com/kaleidawave/ezno)). It is the only project found that tracks effects on TypeScript syntax; it does so to evaluate types more precisely, and the README does not describe a purity guarantee.
- A request for a pure-function modifier in TypeScript has been open since 2016 with the label "Needs Proposal"; a team member's reply was "We need more information about what you would expect this to do" ([microsoft/TypeScript#7770](https://github.com/microsoft/TypeScript/issues/7770)).

### Research on purity analysis for JavaScript

Nicolay, Stiévenart, De Meuter and De Roover, "Purity Analysis for JavaScript through Abstract Interpretation" (J. Software: Evolution and Process, 2017; [author preprint](https://qstievenart.gitlab.io/pdfs/jsep2017.pdf)):
- Classifies each function as pure (no execution generates or depends on externally observable side effects), observer (depends on but does not generate them) or procedure.
- Handles higher-order functions, dynamic property access and prototypal inheritance, using a flow analysis that tracks read and write effects plus a freshness analysis for locally created variables and objects.
- Limits the authors state: it is a whole-program analysis and "scalability is an issue"; soundness was shown empirically on benchmarks, not proved; asynchronous code and the DOM are not modelled; built-ins were added by hand as needed for the benchmarks. Whether it can be made modular "is unknown"; the paper notes that type-system approaches are modular by nature.
- Evaluated on 10 benchmark programs of 21 to 496 lines.

No TypeScript-specific purity analysis was found.

### Production tools that reason about side effects

- **Rollup** tree-shaking. Purity is partly declared: `/*@__PURE__*/` marks a call and `/*@__NO_SIDE_EFFECTS__*/` marks a function as side-effect free; `treeshake.manualPureFunctions` matches by name. Rollup keeps accesses to non-builtin globals by default, retains property reads it can determine to have side effects (getters), and assumes built-ins behave per spec ([configuration options](https://rollupjs.org/configuration-options/)). It is an optimiser: a wrong annotation changes program behaviour and nothing checks it.
- **React Compiler**. React requires components to be idempotent, without side effects in render, and not to mutate non-local values, while "*local* mutation is absolutely fine" ([rules](https://react.dev/reference/rules/components-and-hooks-must-be-pure)). The compiler's mutability and aliasing model infers Capture, Alias, Mutate and Freeze effects, uses signatures for known functions, and for unknown functions falls back to "we assume that they are idempotent but may mutate any aspect of the mutable values that are passed to them" ([model doc](https://github.com/facebook/react/blob/main/compiler/packages/babel-plugin-react-compiler/src/Inference/MUTABILITY_ALIASING_MODEL.md)). Purity of unknown callees is assumed, not proved.

## How purity could be checked on TypeScript source

Nothing found does this end to end. The pieces, from the sources above:

**Syntax bans.** Loops, `let`, classes, `this`, assignment to properties and `delete` are detectable from the syntax tree, as the lint plugin shows. If Pynkie bans all mutation syntax outright, the check is local and needs no flow analysis **(assessment)**.

**Method calls that mutate.** `arr.push(x)` looks like any other call. The lint plugin needs type information for this rule, so a checker must know the receiver's type and have a list of mutating methods per built-in type. With `any` in play the receiver's type is unknown, so a sound checker has to reject the call or reject `any` **(assessment)**.

**Built-ins.** `Date.now`, `Math.random`, `console.log`, `performance.now` and the rest are ordinary typed functions in TypeScript's library declarations; the interop note established that no `.d.ts` carries effect information. Every tool above therefore brings its own table: Rollup assumes spec behaviour for built-ins and treats unknown globals as effectful; React Compiler uses "known aliasing signatures"; Nicolay et al. modelled built-ins by hand. Pynkie would need an effect classification for every global and library member it admits: at least pure, reads external state (the paper's "observer"), and writes or performs I/O. Property reads can also run code through getters, which Rollup treats as a possible side effect by default.

**Imported functions.** Three cases **(assessment, following the interop note's three options)**:
- The import's source is itself in the checked subset: check it, transitively. This is the one new capability that reading source gives over `.d.ts`.
- The source is available but outside the subset (ordinary TypeScript or JavaScript): it must be treated as effectful, or trusted through an annotation, exactly as with a declaration file.
- Only a `.d.ts` is available: unchanged from the interop note.
Most of npm is in the second and third cases, so accepting pure TypeScript widens checked interop only to code written to Pynkie's rules.

**Mutation through aliasing.** If mutation is banned everywhere in the subset, aliasing matters only at the boundary: a value received from impure code may still be mutated by that code later. If local mutation is allowed (as React allows, and as real TypeScript commonly does), the checker needs an escape or freshness analysis. Two designs with sources:
- Analysis after the fact: Nicolay's freshness analysis, and React Compiler's Capture/Alias/Mutate inference with conservative fallbacks.
- Types up front: Flix lets pure functions use mutable memory inside a region, and "Regions and all memory associated with them cannot outlive their lexical scope" is enforced by the type checker ([Flix regions](https://doc.flix.dev/regions.html), [effect system](https://doc.flix.dev/effect-system.html)). The paper cited above also names annotation-based modular purity systems (JPure for Java; Rytz et al. for Scala); those were not read.

**Exceptions and non-termination.** The lint plugin treats `throw` and `try` as things to ban. Whether a thrown exception counts as impure is an effect-model question for Pynkie, not something these sources settle.

## How much real-world TypeScript is pure

**No measurement was found**, for TypeScript or JavaScript, at corpus scale. The nearest results measure something else:
- Nicolay et al. classify functions in 10 benchmarks totalling roughly 2,200 lines; that is a tool evaluation, not a population estimate ([preprint](https://qstievenart.gitlab.io/pdfs/jsep2017.pdf)).
- Alves, Oliveira, Madeiral and Castor mined 91 JavaScript repositories (22+ million lines) for recursion, immutability, lazy evaluation and functions as values, finding such constructs in 43.59% of lines. They do not measure function purity ([arXiv 2206.08849](https://arxiv.org/abs/2206.08849)).
- Xu and Møller (ASE 2026) report that "at least 72.9% of the npm packages use no security-sensitive capabilities at all" (file, network, process execution, dynamic code and similar) ([paper](https://www.cs.au.dk/~amoeller/papers/capa/paper.pdf)). That bounds I/O use per package, not mutation, clocks or randomness, so it is an upper bound on "effect-free packages" in a much weaker sense than Pynkie's.

How it could be measured **(assessment; nothing was run)**:
- Cheap lower bound: run the lint plugin's syntactic rules over a corpus of TypeScript packages and count files and functions with zero violations. This undercounts effects (built-ins, imports) and so overstates purity; treat it as a ceiling on what is syntactically eligible.
- Better: a prototype over a Rust parser's syntax tree that applies Pynkie's draft rules plus a small built-in effect table, reporting per function the first reason it fails (mutation, loop, class, effectful built-in, unchecked import). The reasons matter more than the percentage: they show which rule excludes the most code.
- Report per function and per module, since one impure function makes a module unusable as a whole only under some designs.

## Inference versus TypeScript's type system

**What TypeScript and Flow do.**
- TypeScript does not do global inference. Ryan Cavanaugh (TypeScript team): "There is no global inference algorithm to describe because TS doesn't do global inference ala H-M", "nothing in TypeScript today ... infers information about a variable from its usage", and usage-based inference would be "a very large architectural change" ([microsoft/TypeScript#15114](https://github.com/microsoft/TypeScript/issues/15114)).
- Flow moved to local type inference in 2023, saying it "makes Flow's inference behavior more reliable and predictable" ([Flow blog](https://flow.org/blog/2023/01/17/Local-Type-Inference/)). Flow now "requires that function parameters are annotated" because inferring them from distant call sites causes "surprising action-at-a-distance behavior", and requires annotated module exports so files can be checked in parallel ([annotation requirement](https://flow.org/en/docs/lang/annotation-requirement/)).
- Hegel inferred unannotated parameters as generic type variables, for example `<_a>(_a) => _a` ([Hegel docs](http://hegel.js.org/docs/type-inference/)); the project is closed.

**Languages with full inference and structural records.**
- Elm: annotations are "not required" and the compiler "figures out all the types on its own" ([Elm guide](https://guide.elm-lang.org/types/reading_types.html)). Its record typing was not read from a primary source (see Not verified).
- PureScript: records are JavaScript objects typed by rows; a function can accept "any record which has properties foo and bar" through row polymorphism; "Most types can be inferred (not including Rank N Types and constrained types)" ([PureScript types](https://github.com/purescript/documentation/blob/master/language/Types.md)).
- OCaml objects: an open object type's `..` "actually behaves as a type variable", so a function works on any object with the needed method. The price is that "Subtyping is never implicit", coercions are written by hand, and polymorphic method types must be explicit ([OCaml manual](https://ocaml.org/manual/5.2/objectexamples.html)).
- MLstruct (Parreaux and Chau, OOPSLA 2022) states that "no language so far has managed to combine these powerful types [unions and intersections] with principal polymorphic type inference" and presents one: subtyped records, unions, intersections and negation with sound and complete inference ([paper page](https://cse.hkust.edu.hk/~parreaux/publication/oopsla22a/), [repo](https://github.com/hkust-taco/mlstruct)). It is the core of the MLscript research language.

**What breaks** when full inference meets TypeScript's types **(assessment, from the sources above)**:
- `any` is assignable to and from nearly everything ([type compatibility](https://www.typescriptlang.org/docs/handbook/type-compatibility.html)); a sound inferred system has no place for it. AssemblyScript's answer is to have no `any` or `undefined` at all.
- Type assertions (`x as T`) are unchecked claims; Safe TypeScript's answer was runtime checks, at a measured cost.
- Implicit structural subtyping is what row-based systems avoid: PureScript and OCaml get "any record with these fields" through a row variable, not through subtyping, and OCaml makes real subtyping explicit. TypeScript code relies on the implicit kind everywhere.
- Untagged unions with control-flow narrowing, overloads, and conditional and mapped types have no counterpart in Elm or PureScript; the interop note records that every `.d.ts` binding generator drops or approximates them. MLstruct shows unions and intersections can be inferred, in a research setting.
- Flow's reason for requiring parameter annotations (errors appearing far from their cause) is a cost of global inference under subtyping that the maintainers of both large JS checkers cite.

**Ways systems have reconciled the two.** These are the shapes found, not a recommendation:
1. Own type system; TypeScript annotations are accepted only where they translate (the AssemblyScript "variant" approach). Full inference is kept; "valid TypeScript" shrinks to the translatable part.
2. TypeScript's type system as is, with local inference (TypeScript, Flow). Everything is accepted; full inference is given up.
3. A purpose-built subtyping system with principal inference (MLstruct). Closest to both goals; research-grade only.
4. Sound mode with runtime checks (Safe TypeScript). Keeps more TypeScript; adds runtime cost and gives no inference gain.

## Syntax and versioning

**How TypeScript tracks ECMAScript, and what it cost.**
- Design goals include "Align with current and future ECMAScript proposals" and "Avoid adding expression-level syntax" ([design goals](https://github.com/microsoft/TypeScript/wiki/TypeScript-Design-Goals)). The second is a self-imposed limit on the superset's own syntax, to avoid clashing with upstream.
- Where TypeScript got ahead of the standard, it paid later. Its experimental decorators "modeled a much older version of the decorators proposal"; TypeScript 5.0 added the standard ones, which are type-checked and emitted differently, so both now coexist behind a flag and existing decorator functions are unlikely to work under both ([TS 5.0 notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-0.html)).
- Enums, namespaces with runtime code, parameter properties and `import =` have runtime semantics; Node's type stripping cannot handle them, and TypeScript 5.8 added `--erasableSyntaxOnly` to forbid them ([TS 5.8 notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html)). The TC39 type-annotations proposal (Stage 1, "has not been updated regularly") excludes the same constructs ([proposal](https://github.com/tc39/proposal-type-annotations)).

**Other grammar-extending languages.**
- Civet calls itself "a TypeScript Superset" and claims "99% JS/TS compatibility" ([civet.dev](https://civet.dev/)). The remaining 1% is the price of its own syntax: single arrow parameters need parentheses, operators need consistent spacing, six new reserved words (`and`, `or`, `is`, `not`, `unless`, `until`), labels and decorators are respelled, and `///` comments clash with regex blocks ([comparison](https://civet.dev/comparison)). So even a project whose goal is a superset breaks some valid TypeScript to make room.
- CoffeeScript 2 changed its output to modern JavaScript and took breaking changes to match JS class semantics (no bare `super`, no `this` before `super`, defaults apply only to `undefined`). It supports new JS syntax only once it reaches Stage 4 ([announcement](https://coffeescript.org/announcing-coffeescript-2/)).
- PureScript's own JavaScript parser can fail on valid JavaScript, and tracking ES modules forced a breaking release (prior-art note).

**Versioning mechanisms.**
- Rust editions: backwards-incompatible changes (the example is a new keyword) go into an opt-in edition chosen per crate; "crates in one edition must seamlessly interoperate" with others, which keeps edition changes "skin deep"; `cargo fix` migrates most code automatically ([edition guide](https://doc.rust-lang.org/edition-guide/editions/index.html)).
- Scala 3 accepts both the old and new control syntax; the compiler rewrites either way with `-rewrite` plus `-new-syntax`/`-old-syntax` or `-indent`/`-no-indent`, and can enforce one style ([syntax rewriting](https://docs.scala-lang.org/scala3/guides/migration/syntax-rewriting.html)).

## Implementation cost

Details of oxc, swc, the TypeScript 7.x API and tsrs are in the interop note; only what bears on this ticket is added.

| Piece | Existing in Rust | What it leaves undone |
|---|---|---|
| Parse TypeScript | oxc: "Parses `.js(x)` and `.ts(x)`", passes "all parser tests from Test262 and 99% from Babel and TypeScript", usable as the `oxc_parser` and `oxc_ast` crates ([oxc parser](https://oxc.rs/docs/guide/usage/parser.html)). swc: see interop note. | Pynkie's own syntax additions need a fork, a pre-pass or a second parser; none of these parsers is documented as extensible on the page read. |
| Type-check TypeScript | stc: archived 12 March 2025 ([repo](https://github.com/dudykr/stc)). Ezno: cannot yet check existing projects ([repo](https://github.com/kaleidawave/ezno)). Biome v2: its own inference, catching "about 75%" of the floating-promise cases typescript-eslint finds ([Biome v2](https://biomejs.dev/blog/biome-v2/)). tsrs and the TypeScript 7.x API: see interop note; both unverified as embeddable libraries. | No mature, embeddable Rust checker was found. Any of them implements TypeScript's rules (local inference, unsound corners), not Pynkie's. |
| Purity check | None. Ezno's effect tracking is the nearest. | The whole check: syntax bans, built-in effect table, import rule, aliasing rule. |
| Full inference | None for TypeScript syntax. | The whole type system if Pynkie wants Elm or PureScript style inference. |

What a TypeScript checker would be needed for depends on the shape **(assessment)**:
- If Pynkie has its own type system and translates the TypeScript annotations it accepts, it needs a parser and a translator, not a TypeScript checker. The cost moves to defining the translatable subset.
- If Pynkie accepts TypeScript's types as they are, it needs most of a TypeScript checker, which does not exist in reusable Rust form today.
- Reading `.d.ts` for npm packages is a separate need covered by the interop note, and is the same under every shape.

## The three maintainer constraints

### 1. Full type inference matters

Finding: no system found gives full inference over TypeScript's type system; the two large JS checkers both settled on local inference and say why. Options found:
- **Own inferred type system, translate a TypeScript subset into it.** Precedent: AssemblyScript (drops `any`, `undefined`, unions). Row polymorphism (PureScript, OCaml objects) covers "any record with these fields" without subtyping. Cost: pure TypeScript that uses `any`, assertions, overloads, implicit width subtyping or advanced type operators is not valid Pynkie, so "pure TypeScript is valid Pynkie" becomes "pure TypeScript in a typed subset is valid Pynkie".
- **Principal inference with unions and intersections.** Precedent: MLstruct only. Would accept more TypeScript-shaped types. Cost: adopting a 2022 research result as the core of the language; no production language found uses it.
- **Two regimes.** Full inference in Pynkie-syntax code; TypeScript-syntax files must annotate exports (Flow's module-boundary rule) and are checked against those annotations. Cost: two sets of typing rules meet at every import.
- **Unsound features by explicit, visible escape only.** Safe TypeScript shows `any` and assertions can be made safe with runtime checks, at measured overhead; the alternative is to reject them. Either way they cannot be silently accepted if types are to be trusted.

### 2. Pynkie must not be hamstrung by TypeScript

Hardening options found, with precedent:
- **Pynkie owns the subset grammar.** AssemblyScript and Static TypeScript each define what they accept; neither promises to follow `tsc`. The accepted TypeScript is then a document Pynkie controls, extended when Pynkie chooses.
- **Anchor the subset to erasable syntax.** The erasable/non-erasable line is now drawn in three places (TypeScript's `--erasableSyntaxOnly`, Node's type stripping, the TC39 proposal). Enums, namespaces and parameter properties fall outside it, and classes are already banned by Pynkie's rules, so the unstable, TypeScript-specific runtime constructs are excluded for free **(assessment)**.
- **Lag deliberately.** CoffeeScript adopts JS syntax only at Stage 4. The equivalent is to admit a TypeScript construct only after it has shipped in a stable release, or to pin a named TypeScript version per Pynkie release.
- **Editions.** Rust's rule is the relevant one: per-package opt-in, mandatory interop across editions, automatic migration. It lets Pynkie reserve a keyword or reclaim syntax without breaking existing packages, including when a new TypeScript release collides with Pynkie syntax.
- **Dual syntax with a rewriter.** Scala 3 keeps two syntaxes alive and converts between them mechanically. For Pynkie this suggests a one-way `pure .ts -> Pynkie` rewrite as an alternative to accepting TypeScript forever.
- **Separate file modes.** Keeping TypeScript-syntax and Pynkie-syntax in different files or behind a pragma means the two grammars never have to be unambiguous together. Civet's deviation list is what the single-grammar alternative costs even for a project trying to be a superset; TypeScript's "avoid adding expression-level syntax" goal is the same lesson from the other side.

What these do not remove: someone must still read each TypeScript release and decide what enters the subset, and a parser dependency (oxc or swc) sets a floor on how fast new TypeScript syntax can even be recognised.

### 3. Compiler cost should be reduced

- **Parser: reuse.** oxc or swc as a crate covers TypeScript syntax at 99% of TypeScript's own parser tests.
- **TypeScript checker: avoid needing one.** No reusable Rust checker exists today. The shapes that need none are: own type system with annotation translation, or TypeScript-syntax files whose exports are fully annotated so bodies are checked by Pynkie's own rules.
- **Built-in effect table: unavoidable, but bounded.** It can start as a small allow-list of pure built-ins with everything else rejected, growing on demand, as Nicolay et al. did for benchmarks and React Compiler does with signatures.
- **Aliasing analysis: avoidable.** Banning mutation outright (the ticket's stated rules) removes it. Allowing local mutation later would need either React-Compiler-style inference or Flix-style regions.
- **Measure before building.** The lint-plugin count or a parser-only prototype (see above) would show how much real TypeScript the subset admits before any checker is written.
- **Watch, do not depend on:** tsrs, the TypeScript 7.x API and Ezno could each change the checker picture; none is verified as dependable now.

## Not verified

- **Flow's full rationale for leaving global inference.** The detailed Medium post returned HTTP 403; only the short flow.org post and the annotation-requirement page were read. No performance or error-quality figures were seen.
- **Hegel and Hindley-Milner.** Neither Hegel page read uses the term. Its soundness claim is the README's, with no proof seen.
- **Elm records.** elm-lang.org pages returned no text to the fetcher, so Elm's extensible-record typing and the removal of field addition and deletion are not cited here.
- **Static TypeScript's restrictions** and **Safe TypeScript's venue** come from abstract pages; the papers were not read. A search summary said Static TypeScript drops `eval`, `with` and prototype inheritance; not confirmed from the paper.
- **MLstruct's limitations** (first-class polymorphism, overloading, error-message quality, performance) were not found in the README or paper page. Only one sentence of the abstract was obtained verbatim.
- **Nicolay et al. per-benchmark classification counts** were not extracted (the PDF was read through a crude text extraction); the benchmark sizes and the limitations section are quoted from that extraction.
- **JPure and Rytz et al.** (modular, annotation-based purity for Java and Scala) are known only through the Nicolay paper's related-work section.
- **Ezno** activity and release dates; whether it can be used as a library.
- **Biome's inference** as a reusable crate: not stated on the page read. The 75% figure is the project's own early number for one rule.
- **oxc or swc extensibility** for added syntax: not documented on the pages read.
- **Civet**: how it type-checks and how it follows TypeScript releases are not stated on the pages read.
- **TypeScript's policy on when it adopts ECMAScript proposals** (commonly described as Stage 3) was not found in a primary source; only the design goal is cited.
- **Scala 3 `-source` language versions** as a versioning mechanism: only the syntax-rewriting page was read.
- **eslint-plugin-functional escape hatches via ESLint disable comments** is general ESLint behaviour, not something the plugin's pages state.
- **TypeScript 7.x API and tsrs**: nothing new was checked; the interop note's caveats stand.
- **Koka, Idris and other effect-typed languages' handling of foreign or mutable code** were not researched for this ticket.
- **Text addressed to an AI.** None was found on the pages read for this note. The tsrs announcement block reported in the interop note was not revisited.

## Implications for Pynkie

These are trade-offs, not a recommendation. All three shapes still need a decision on the built-in effect table and on what "pure" means for exceptions; those are independent of the shape.

**Shape 1: no TypeScript accepted; interop by declarations only.**
- Gain: grammar, type system and inference are entirely Pynkie's. No dependency on TypeScript's grammar or releases beyond `.d.ts` reading. Smallest compiler: no TypeScript parser needed for source.
- Pay: all TypeScript interop is trusted, never checked (the interop note's finding). Existing pure TypeScript must be rewritten or bound by hand. No incremental adoption path from a TypeScript codebase.
- Fits: any type system; either effect model.

**Shape 2: pure TypeScript accepted in separate files or a separate mode, checked for purity.**
- Gain: checked rather than trusted interop for code written to Pynkie's rules; a migration path (file by file); the two grammars never need to be unambiguous together, so Pynkie syntax evolves freely. A `.ts` file stays a real TypeScript file that existing editors and `tsc` understand.
- Pay: a TypeScript parser dependency, a purity checker, a built-in effect table, and a rule for typing the boundary. If Pynkie's types are inferred and not TypeScript's, either the accepted TypeScript is limited to translatable annotations or exports must be fully annotated and bodies are checked a second way. Someone tracks TypeScript releases for the accepted subset.
- Unknown: how much existing TypeScript qualifies. No measurement exists; if little does, the benefit is mainly for new code written in TypeScript syntax on purpose.
- Variant: a one-way rewriter from pure TypeScript to Pynkie (Scala 3's approach) gives the migration path without a permanent second front end.

**Shape 3: pure TypeScript and Pynkie syntax in the same grammar.**
- Gain: one language, one file type; any pure TypeScript snippet can be pasted into Pynkie code; closest to "a variant of TypeScript" as a description.
- Pay: every Pynkie addition must avoid TypeScript's present and future grammar. Civet shows a declared superset still breaks some valid TypeScript; TypeScript's own decorators and enums show what getting ahead of upstream costs. Editions and a pinned subset limit the damage but do not remove the coupling. Off-the-shelf parsers cannot be used unmodified.
- Pay: the type-system tension is sharpest here, because TypeScript-typed and Pynkie-typed expressions mix within one function. The shapes found are: give up full inference (TypeScript, Flow), restrict to a translatable subset (AssemblyScript), or adopt research-grade inference (MLstruct).
- Fits worst with: a Haskell or Elm style type system chosen independently of TypeScript.

**Cross-cutting.**
- The benefit unique to accepting TypeScript source is transitive purity checking of imports. It applies only to code already inside the subset; ordinary npm packages remain trusted or effectful under every shape.
- The effect model interacts with the subset: under monads, an effectful TypeScript-syntax function needs some way to carry an effect type in TypeScript annotations; under ports, TypeScript-syntax files could be limited to pure functions, which is simpler to check.
- The type-system ticket decides more here than this one: with TypeScript-compatible types, shapes 2 and 3 are cheaper and inference is local; with Elm or PureScript style types, shape 1 or a narrow shape 2 is what the prior art supports.
- A measurement of how much real TypeScript passes Pynkie's draft rules is cheap relative to any of the three and would turn the main unknown of shapes 2 and 3 into a number.
