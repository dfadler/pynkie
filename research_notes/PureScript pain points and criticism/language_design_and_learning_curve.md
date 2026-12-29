# PureScript criticism: language design, type system and learning curve

Scope: language semantics, type system, syntax, abstractions, learnability. Tooling, ecosystem and community are covered by other researchers and are only mentioned where a source mixes them in.

Method note for the report writer: quotes below were extracted from the linked pages through a fetch-and-summarise tool. They are short and attributed, but verify wording against the source before using one as a pull quote. Dates are the date of the complaint, not of this note (written 2026-12-29). Latest stable compiler found: v0.15.16, announced 18 March 2026 — [Discourse announcement](https://discourse.purescript.org/t/purescript-v0-15-16-released/5019). The language is still on the 0.15.x line (0.15.0 was April 2022 — [HN listing](https://hn.algolia.com/api/v1/search?query=purescript&tags=story&hitsPerPage=40)), so language-level complaints from 2022 onward mostly describe the current language.

## 1. What do people find hard about learning PureScript?

### Takeaway
The recurring complaint is not syntax but the stack of abstractions a newcomer meets at once: granular type class hierarchy, category-theory vocabulary, symbolic operators, Effect vs Aff, row types, and learning material that assumes Haskell or FP background. Even PureScript advocates call the curve "steep" and quote 3-6 months.

### Cited Findings
- Jordan Martinez's community reference (maintained by a core contributor) frames the curve as a given: "Is the price of the steep learning curve worth the benefits of using PureScript in code?" and "The average time for learning FP languages in general is usually 3-6 months". Undated living document; still online in 2026 — [Jordan's Reference FAQ](https://jordanmartinez.github.io/purescript-jordans-reference-site/content/01-Getting-Started/03-FAQs-on-PureScript.html)
- Same FAQ lists what makes it hard: "Many tutorials/guides assume their readers already know foundational principles"; Category Theory "can be difficult to grasp and scares people off"; "FP languages often use symbol-based aliases to refer to functions"; "one must have a strong understanding of how the compiler and its type system works"; "When these features start to stack, a new learner can become overwhelmed"; "Many ideas are explained in papers that are not written for new learners but for academics." — [Jordan's Reference FAQ](https://jordanmartinez.github.io/purescript-jordans-reference-site/content/01-Getting-Started/03-FAQs-on-PureScript.html)
- The granular hierarchy is documented as deliberate: `Category` has `Semigroupoid` as a superclass, `Applicative` has `Apply` — [Differences from Haskell (official docs)](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md). A Discourse learner found the hierarchy granular enough that PureScript by Example felt "pretty dense" and needed detours to connect the dots (search-result summary, not fetched in full) — [Discourse: theoretical background behind PureScript classes](https://discourse.purescript.org/t/where-to-find-theoretical-background-i-e-resources-behind-purescript-classes/535)
- The numeric hierarchy (Semiring/Ring/EuclideanRing...) needs its own standalone guide aimed at readers without advanced maths — [A Guide to the PureScript Numeric Hierarchy](https://a-guide-to-the-purescript-numeric-hierarchy.readthedocs.io/en/latest/introduction.html)
- HN, 22 May 2019, nobleach: "Purescript felt very academic once I got into trying to build real things." fulltrottle (24 May 2019): "Purescript has the same issue as Haskell which is the learning curve" (attributed to HKT polymorphism, type classes, category theory) — [HN thread 19983022](https://news.ycombinator.com/item?id=19983022)
- HN, 25 June 2020: hombre_fatal: "Personally, Purescript never interested me because I don't like all the complexity of more advanced Haskell features." k_bx called Elm "a much simpler language than PureScript" and said Elm "shouldn't take more than a week to be productive". tluyben2: "Purescript & ReasonML feel alien to most developers." Osiris: "it's not obvious what problem is being solved that warrants teaching a whole dev team a new language." fristys: "Holy shit that syntax looks disgusting." — [HN thread 23636336](https://news.ycombinator.com/item?id=23636336)
- HN, 24 Jan 2017, nilkn on Halogen's free-monad-based API: "It seriously concerns me that the user will have to write lines that they couldn't truly understand"; the PureScript-side reply conceded "There are simpler options like Pux and Thermite, which are possibly much easier to teach." — [HN thread 13427610](https://news.ycombinator.com/item?id=13427610)
- Production retrospective (Zelenya, 14 Feb 2023), quoting teammates: "Lack of best practices and guidance for newcomers"; "Colleagues using unnecessarily fancy constructs"; "Records and Row types" among the biggest challenges; having to "try to understand if a binding is an `Eff` or an `Aff`"; Haskell knowledge made docs "enough", i.e. the on-ramp is easiest for Haskellers — [PureScript in Production](https://dev.to/zelenya/purescript-in-production-oc8)
- Haskeller "cheery" (blog quoted on Discourse, 6 Aug 2020): "Spend hours to days trying to find out which way you should do the simplest things." Contributor milesfrain agreed with this "which way" point while saying "Many of the critiques are based on false assumptions." — [Discourse thread 1600](https://discourse.purescript.org/t/what-are-the-communitys-thoughts-on-a-haskellers-critique-of-purescript/1600)
- Elm-side comparison (Elm Slack comment relayed 4 Nov 2019): "PS makes you import Prelude and that doesn't even include the `Either` & `Maybe` types or constructors!" — [dev.to Elm vs PureScript comments](https://dev.to/awwsmm/haskell-for-the-front-end-elm-vs-purescript-2pkp)
- 2022 State of PureScript survey (posted 31 Mar 2022): of 128 respondents, about 41% "are likely still figuring out best practices in an FP world" and 52 of 127 rated themselves as still struggling to write or review production code. However, non-users' hesitations centred on community size and industrial adoption; "very few" write-ins criticised the language or FP itself — [State of PureScript Survey 2022](https://discourse.purescript.org/t/the-state-of-purescript-survey-2022-the-results-are-in/2966)

### Inferences
- The learning cost is cumulative, not located in one feature: each abstraction is defensible, but a first Halogen/Aff program touches Functor→Apply→Applicative→Bind→Monad, MonadEffect/MonadAff, rows and several operators at once.
- PureScript is easiest for people who already know Haskell, and hardest for the JS/TS developers it nominally targets. Several sources say exactly this from both directions (Haskellers found docs sufficient; JS developers found it "alien"/"academic").
- The survey's 41% "still struggling" among people who already chose PureScript is survivorship-biased; the real drop-off is likely larger.

### Gaps
- No first-hand source fetched that specifically complains about monad transformers or the Semigroupoid/Category names; the hierarchy complaint is evidenced only in general terms.
- No 2024-2026 dated learner complaints were found; the newest dated first-hand material is February 2023. Absence may reflect lower activity rather than resolved problems.
- 2023 survey results were not located.

## 2. Complaints about compiler error messages and type inference

### Takeaway
Error messages have been a named weak spot since 2015 and were acknowledged by the language's creator in 2018. The specific recurring cases are row/record mismatches, desugared `do` blocks shown as `>>=` chains, unsolved row variables with generated names, and inscrutable instance-resolution failures (RowToList etc.). Only incremental improvements are documented.

### Cited Findings
- Kris Jenkins, 2 Feb 2015 (chose Elm afterwards): "The compiler errors are…disappointing." and "when PureScript spits out a type error, I feel very much alone." Old compiler (pre-0.7), but it is the earliest dated instance of the complaint — [A Brief And Partial Review Of Haskell In The Browser](https://blog.jenkster.com/2015/02/a-brief-and-partial-review-of-haskell-in-the-browser/)
- Phil Freeman (paf31, creator), 2 May 2018, acknowledged a combined compiler issue for "error messages which need improving"; dtwhitney same day: "compile errors that are simple to solve but somewhat cryptic when you see them." — [Discourse: Features you want future PureScript to not have](https://discourse.purescript.org/t/features-you-want-future-purescript-to-not-have/115)
- Feb 2023 production report: "Annoying-to-debug errors", specifically "errors involving do notation display desugared expressions composed of `>>=` calls" and "errors with non-matching record types"; also "Type signatures in documentation tended to be somewhat 'de-sugared' and harder to parse" and "Some function signatures are quite verbose." — [PureScript in Production](https://dev.to/zelenya/purescript-in-production-oc8)
- Row inference limits: a Discourse user was confused by "Could not match type" errors naming generated variables like `r21`; the reply explains the compiler "doesn't work backwards through those constraints" to infer a missing row label, a feature that has been requested with "no current plans to implement it" (search-result summary) — [Discourse: Record with multiple Cons](https://discourse.purescript.org/t/record-with-multiple-cons/3695)
- Instance errors on rows: a user modelling a hierarchy with row types got a "pretty inscrutable error message" about a missing `RowToList` instance; rows are not type constructors, so instances over them need RowToList tricks (search-result summary) — [Discourse: modeling OO with row types](https://discourse.purescript.org/t/help-modeling-oo-in-purescript-understanding-row-types-and-their-use-in-newtypes-for-different-behaviors/3662)
- Record sugar leaks into errors: messages mention `Record` and a parenthesised row the user never wrote, because record syntax is sugar over `Record (row)` — [Discourse: Confusion about instance Eq](https://discourse.purescript.org/t/confusion-about-instance-eq/3225)
- "cheery", Aug 2020: lacking tuple syntax he used records, "which produced long type errors"; also implicit-import warnings printed above the real type errors, adding noise — [Discourse thread 1600](https://discourse.purescript.org/t/what-are-the-communitys-thoughts-on-a-haskellers-critique-of-purescript/1600)
- Type-class-heavy API design makes errors worse: garyb (maintainer, 7 Aug 2020) on the abandoned `dom-classy` library: its trade-offs included harder-to-read errors and difficulty with typed holes — [Discourse thread 1600](https://discourse.purescript.org/t/what-are-the-communitys-thoughts-on-a-haskellers-critique-of-purescript/1600)
- Effect rows (pre-0.12) were a major error source: "led to many problems with users not knowing how to solve type errors with unification of effect rows" — [Why did PureScript go from Eff to Effect?](https://purescript-resources.readthedocs.io/en/latest/eff-to-effect.html). Fixed by removal in 0.12 (2018).
- Fundeps/type-level ergonomics: timjs, 8 Apr 2019: "fundeps are relational and do not have a nice functional syntax"; user-defined kinds were clumsy (needed `foreign import` for kinds). hdgarrood, 3 Apr 2019, admitted a "long standing bug in kind unification" — [Discourse: future additions of type-level features](https://discourse.purescript.org/t/thoughts-on-future-additions-of-type-level-features/707)
- Orphan instances are "completely disallowed"; the documented workaround is newtype wrappers — [Differences from Haskell](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- No let-generalisation: PureScript "won't infer the appropriate polymorphic signature" in GADT-like encodings (search-result summary) — [Discourse: Encoding GADT like data type](https://discourse.purescript.org/t/encoding-gadt-like-data-type/405)
- Elm is the standing counter-example: Jenkins (2015) rated Elm's feedback "better than PureScript"; Ben Hart (8 Nov 2019) credits Elm's "efforts to make great compiler messages" — [Jenkins 2015](https://blog.jenkster.com/2015/02/a-brief-and-partial-review-of-haskell-in-the-browser/), [dev.to comments](https://dev.to/awwsmm/haskell-for-the-front-end-elm-vs-purescript-2pkp)
- Signs of improvement: v0.15.13 replaced `UnusableDeclaration` with an updated `NoInstanceFound`; some errors (e.g. `KindsDoNotUnify`) link to docs; coloured errors (PR #4190) drew strong interest in the 2022 survey — [GitHub releases](https://github.com/purescript/purescript/releases), [compiler test output](https://hackage.haskell.org/package/purescript-0.15.9/src/tests/purs/failing/CoercibleClosedRowsDoNotUnify.out), [Survey 2022](https://discourse.purescript.org/t/the-state-of-purescript-survey-2022-the-results-are-in/2966)

### Inferences
- The error-message complaint is structural: row polymorphism, type-class-directed type-level programming and desugaring-before-reporting all push internal representations into user-facing messages. That explains why it persisted across 2015 → 2023 despite maintainers agreeing it needed work.
- The more a library leans on type-level features (RowToList, fundeps, instance chains), the worse its users' errors; the maintainers' own `dom-classy` experience supports this.
- Status late 2026: partially improved, still valid. No source claims the problem is solved.

### Gaps
- No first-hand complaint fetched specifically about rank-N types, instance chains error output, or kind errors after 0.14's polykinds.
- The GitHub meta-issue on error messages paf31 referred to was not fetched; its current state is unknown.
- Whether PR #4190 (coloured errors) merged was not verified.

## 3. Criticisms of specific design decisions

### Takeaway
The best-evidenced design criticisms are (a) strictness in a Haskell-style monadic language causing stack-safety confusion, (b) monomorphic numeric literals and a `Number` Semiring that is not lawful, (c) no tuple/list syntax and a minimal, split-up Prelude, (d) weak deriving and missing Haskell type-level features, and (e) named instances/`Partial`-style constraints as friction. Records and row polymorphism are the one area where criticism is about error messages, not the design; the design is widely praised.

### Cited Findings
**Strict evaluation and stack safety**
- Official rationale: strictness matches JavaScript so "interoperability with existing code is trivial" and "there is no need for a runtime system or overly complicated JavaScript output" — [Differences from Haskell](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- Drew Olson, 24 Feb 2021 (prefers strictness overall): "In PureScript, it can often be confusing to determine if the operation you're using is stack safe"; "the errors that are produced can be confusing and hard to track down"; "I found myself struggling with stack safety in PureScript far more than I struggled with laziness in Haskell." — [PureScript and Haskell](https://blog.drewolson.org/purescript-and-haskell)
- Concrete case, 1 Mar 2020: `filterM (\a -> Just (a == 1)) (1..10000)` throws "RangeError: Maximum call stack size exceeded". natefaubion: "When judging the stack safety of an operation you have to look at the specific type you are using." hdgarrood: `purescript-safely` is simplest but "probably has some of the highest overheads too"; writing `MonadRec` instances is difficult for some monads. Even the community reference guide initially mislabelled a tail-recursive function as unsafe — [Discourse: How to avoid stack overflow with monads](https://discourse.purescript.org/t/how-to-avoid-stack-overflow-with-monads/1209)
- `MonadRec` costs: boxing/unboxing of `Loop`/`Done` and limited instance coverage — [Jordan's Reference: Explicit TCO](https://jordanmartinez.github.io/purescript-jordans-reference-site/content/31-Design-Patterns/23-Stack-Safety/01-Explicit-TCO.html)
- Phil Freeman's own "Stack Safety for Free" material shows `replicateM_` overflowing and `tailRecM` as the fix, i.e. the problem was recognised by the creator early — [Stack Safety for Free slides](https://speakerdeck.com/paf31/stack-safety-for-free)
- Porting cost: "attempting to port over Haskell libraries to this language are harder at times and have unexpected performance" because of strictness — [Jordan's Reference FAQ](https://jordanmartinez.github.io/purescript-jordans-reference-site/content/01-Getting-Started/03-FAQs-on-PureScript.html)
- `undefined`/`error` equivalents "might have different behaviour to the Haskell versions due to PureScript's strictness" — [Differences from Haskell](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- Zelenya's colleague (Feb 2023): "Context switching with Haskell, especially because of records, strictness, missing features, and small syntax differences." — [PureScript in Production](https://dev.to/zelenya/purescript-in-production-oc8)

**Numeric types and literals**
- `Int` is 32-bit (compiled with `|0`), `Number` is IEEE 754; literals are not overloaded (`1` is always `Int`); no rationale given in the docs — [Differences from Haskell](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- "cheery", Aug 2020: "Overloadable literals are some of the best stuff that Haskell has to offer"; and "Floating point addition is not associative", so `Number` should not be a lawful `Semiring`. Maintainer hdgarrood: "I will go on record to say that I think overloaded literals are a misfeature", and conceded the Semiring docs were unclear — [Discourse thread 1600](https://discourse.purescript.org/t/what-are-the-communitys-thoughts-on-a-haskellers-critique-of-purescript/1600)

**No tuple/list syntax, minimal Prelude, imports**
- No tuple syntax (`Tuple`, `/\` from a library); no list type sugar; array literal but type written `Array a`; Prelude is an ordinary library, not implicit; classes imported with `class` keyword — [Differences from Haskell](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- "cheery", Aug 2020: "there's no infix syntax for declaring tuples"; long import lists, questioning why arrays, foldables, traversables are separate packages. Responses: garyb said tuples are unnecessary because records serve the purpose; mhmdanas defended a minimal Prelude that alternative preludes can extend — [Discourse thread 1600](https://discourse.purescript.org/t/what-are-the-communitys-thoughts-on-a-haskellers-critique-of-purescript/1600)
- Counter-view from a Haskeller, 27 Feb 2021 (mlang23): "If only Haskell had a prelude more similar to that of PureScript." — [HN thread 26271851](https://news.ycombinator.com/item?id=26271851)

**Type classes: named instances, deriving, orphans, defaults**
- Drew Olson, Feb 2021: "The names required by PureScript add very little in terms of readability or author intent"; Haskell's deriving is "more powerful than PureScript and led to reduced boilerplate", especially for application monads (newtype boilerplate) — [PureScript and Haskell](https://blog.drewolson.org/purescript-and-haskell)
- No `deriving` clause (standalone `derive instance` only); default class members not supported ("may change in the future"); orphans banned — [Differences from Haskell](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- Demand signal: in the 2022 survey, DerivingVia (PR #3824) was the most-wanted compiler change, 70 of 113 (62%); visible type applications and existential types each about 50% — [Survey 2022](https://discourse.purescript.org/t/the-state-of-purescript-survey-2022-the-results-are-in/2966)
- kahnpro, 31 Jul 2017: "Generic encoding/decoding was painful" (0.11 era; generics have since been reworked, treat as dated) — [HN comment 14890730](https://news.ycombinator.com/item?id=14890730)

**Missing Haskell type-level features (maintainers' own list and stance)**
- hdgarrood, 3 Apr 2019, listed as absent: existential types, GADTs, type families, DataKinds, Coercible/DerivingVia, constraint kinds, kind polymorphism, Pi types; "we do not have anywhere near the resources or expertise that GHC does"; wants to be "much more conservative about adding type level features" and proposed committing to not adding type families. garyb: would vote to rule type families out "for the foreseeable future", worried about GADT complexity. paf31: "I don't find myself reaching for type families at work." — [Discourse: future additions of type-level features](https://discourse.purescript.org/t/thoughts-on-future-additions-of-type-level-features/707)
- GADTs absent, with workarounds via Leibniz equality / tagless final (Dec 2018, 0.12 era) — [PureScript GADTs Alternatives](https://hgiasac.github.io/posts/2018-12-18-PureScript-GADTs-Alternatives---Recap.html)
- the_duke, 22 May 2019: "The type system lacks some of the power, but is sufficient for most designs IMO." fulltrottle, 24 May 2019: type-level programming is supported "although awkward" — [HN thread 19983022](https://news.ycombinator.com/item?id=19983022)
- No language extensions by design: chexxor (30 Apr 2018) "they make it really confusing for newcomers"; hdgarrood (9 Apr 2019): n extensions means "2^n different versions of the language" — [Discourse 115](https://discourse.purescript.org/t/features-you-want-future-purescript-to-not-have/115), [Discourse 707](https://discourse.purescript.org/t/thoughts-on-future-additions-of-type-level-features/707)

**Partiality**
- "cheery", Aug 2020: "I do almost hate zero parameter constraints" (the `Partial` class) and exhaustiveness checking that "only catch partial case patterns"; "why not make it a hassle to use partial functions when false total functions are so convenient to create?" — [Discourse thread 1600](https://discourse.purescript.org/t/what-are-the-communitys-thoughts-on-a-haskellers-critique-of-purescript/1600)

**Strings/Chars, syntax quirks**
- `String` is not `Array Char`; `Char` is a UTF-16 code unit, not a code point; escape sequences differ from both Haskell and JS — [Differences from Haskell](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- Small divergences that trip Haskellers: `<<<`/`>>>` instead of `.`, `<#>` for `<&>`, no `++`, backtick functions have no fixity so ``x * y `mod` z`` parses differently, `2..1` yields `[2,1]`, no `runST $ do` special case, explicit `forall` mandatory ("Type variable a is undefined") — [Differences from Haskell](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- Operators must be aliases of named functions since 0.9 (a deliberate readability measure) — [Differences from Haskell](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)

**Records and row polymorphism**
- Mostly praise: Olson calls records "By far the biggest difference" and "a joy to work with"; the_duke lists Haskell's records and strings as "annoying legacy burdens" PureScript fixed — [PureScript and Haskell](https://blog.drewolson.org/purescript-and-haskell), [HN 19983022](https://news.ycombinator.com/item?id=19983022)
- Criticism: learning cost ("Records and Row types" as a top challenge) and error messages (see section 2); "cheery" argued row-typed records and FFI types copy JavaScript implementation details into the language: "Why are the types Purescript when it's Javascript on the other side?" garyb asked in reply why row polymorphism for records would be wrong — [PureScript in Production](https://dev.to/zelenya/purescript-in-production-oc8), [Discourse thread 1600](https://discourse.purescript.org/t/what-are-the-communitys-thoughts-on-a-haskellers-critique-of-purescript/1600)

### Inferences
- Strictness is the decision with the most second-order cost: Haskell idioms (monadic recursion, `traverse` over big structures, `where`-bound recursion) are imported wholesale but are only safe per-monad, and nothing in the types tells you which. `MonadRec` is an opt-in, per-instance patch, not a guarantee.
- The maintainers consciously chose a small, conservative type system for resourcing reasons (2019 thread). Critics who want GADTs/type families are therefore asking for something explicitly declined, not something overlooked.
- Several "paper cuts" (no tuple syntax, explicit Prelude import, monomorphic literals, explicit forall, named instances) are each defended individually by maintainers, but collectively they are what newcomers and Haskell switchers list first.
- Since no source shows instance names becoming optional, deriving via, GADTs, type families or default methods landing, assume all remain current in 0.15.16 — but see Gaps.

### Gaps
- Not verified against the changelog: which of the 2022 wish-list items (visible type applications, DerivingVia, existentials) shipped in 0.15.x; whether instance names became optional. The report writer should check [CHANGELOG.md](https://github.com/purescript/purescript/blob/master/CHANGELOG.md) before stating status.
- No sourced complaint found about lazy `let`/recursive bindings, `where`-clause initialisation order, or newtype boilerplate beyond Olson's deriving remark.
- No sourced complaint specifically about operator-heavy code beyond the general "symbol-based aliases" and "syntax looks disgusting" remarks.
- Whether `Effect` itself is stack safe in current releases was not confirmed (purescript-effect PR #12 was pending in March 2020).

## 4. Effect handling history: Eff with effect rows → Effect (0.12)

### Takeaway
Row-typed `Eff` was PureScript's signature feature and was removed in 0.12 (2018) because the rows were phantom labels that guaranteed little, were anti-modular, and generated confusing unification errors. The lesson stated by maintainers: effect rows "don't make for a good default"; real algebraic effects belong in an opt-in library (`purescript-run`).

### Cited Findings
- Phil Freeman opened "Switch from Eff to IO" (#3080) on 20 Sep 2017, milestone 0.12.0; optimizer changes for `Effect` landed by 27 Mar 2018 — [purescript/purescript#3080](https://github.com/purescript/purescript/issues/3080)
- kritzcreek (compiler contributor), 10 Feb 2018: `Eff` didn't let you specify interpreters since the row was only a phantom type; rows are "anti-modular" because every effect (e.g. DOM) needs one canonical definition location, and they add boilerplate; "they don't make for a good default." — [#3080](https://github.com/purescript/purescript/issues/3080)
- Pauan (same issue): `Eff` is always a zero-argument JS function so different effects can't have different implementations; effect rows produced many confusing errors for code that should work. urs-of-the-backwoods, 7 Dec 2017: effects spread "upwards AND downwards" — [#3080](https://github.com/purescript/purescript/issues/3080)
- Retrospective summary: "Eff rows were not sufficiently useful in terms of actually guaranteeing what effects were run in a given `Eff row`"; exception tracking attempts "were poor"; rows "led to many problems with users not knowing how to solve type errors with unification of effect rows" — [Why did PureScript go from Eff to Effect?](https://purescript-resources.readthedocs.io/en/latest/eff-to-effect.html)
- Dissent: darkf, 10 Feb 2018: "I still philosophically disagree with an all-encompassing IO monad" (valued rows as documentation). garyb and maddie927 preferred keeping the `Eff` name and dropping the row to avoid ecosystem splits — [#3080](https://github.com/purescript/purescript/issues/3080)
- Process criticism: the direction was gauged by a Twitter poll whose result "isn't vastly positive"; michaelficarra noted the emoji-poll basis on the issue — [eff-to-effect](https://purescript-resources.readthedocs.io/en/latest/eff-to-effect.html), [#3080](https://github.com/purescript/purescript/issues/3080)
- Migration was mostly renaming because runtime representation was unchanged — [Google Groups: Effect vs Eff](https://groups.google.com/g/purescript/c/bg2YETiPLMM)
- Rows weren't abandoned as a mechanism: natefaubion, 16 Oct 2017: "Purescript-run wouldn't be possible without duplicate labels"; paf31: duplicate labels are "a better, more principled choice" — [#3080](https://github.com/purescript/purescript/issues/3080)
- Residual confusion five years on: a 2023 report still lists working out whether a binding is an `Eff` or an `Aff` as a challenge — [PureScript in Production](https://dev.to/zelenya/purescript-in-production-oc8)
- Breaking changes of this kind were themselves criticised at the time: KirinDave, 31 Jul 2017: "Nope, they break things all the time." — [HN 14890730](https://news.ycombinator.com/item?id=14890730)

### Inferences
- Lessons for a new language: (1) an effect row that is only a phantom label, with no handlers/interpreters, pays the full ergonomic cost of effect typing for little guarantee; (2) open-world effect labels need a canonical home or they fragment; (3) row unification errors land on beginners in their first `main`; (4) a single opaque `Effect` plus an opt-in handler library was judged the better default.
- The removal is why pre-2018 tutorials and criticisms mentioning `Eff (console :: CONSOLE | e)` are outdated, though they still pollute search results and confuse learners.

### Gaps
- purescript-eff issue #25 (naming debate) and Phil Freeman's poll thread were not fetched; exact poll numbers unknown.
- No explicit maintainer statement of "regret" about shipping Eff rows originally was found; the quotes are forward-looking rationale.

## 5. Comparisons with Haskell, Elm, TypeScript, ReScript/OCaml, Gleam, Roc, Unison

### Takeaway
Against Haskell, PureScript is seen as cleaner (records, strings, Prelude, no extensions) but weaker (deriving, type-level features) with stack safety as the new tax. Against Elm it is more expressive but much harder to learn with worse errors. Against TypeScript/ReScript the criticism is "why bother": steeper curve and alien syntax for benefits most teams can approximate.

### Cited Findings
- vs Haskell (pro-PureScript): tmountain, 22 May 2019: "It really feels like a purpose built stripped down Haskell"; the_duke: Haskell's "String handling, vectors, and record namespacing/access are quite annoying legacy burdens"; mlang23 (2021): "The haskell Num class is just ugly." — [HN 19983022](https://news.ycombinator.com/item?id=19983022), [HN 26271851](https://news.ycombinator.com/item?id=26271851)
- vs Haskell (con): stack safety worse than laziness in practice; weaker deriving; named instances (Olson, Feb 2021) — [PureScript and Haskell](https://blog.drewolson.org/purescript-and-haskell). Context-switch friction for teams using both (2023) — [PureScript in Production](https://dev.to/zelenya/purescript-in-production-oc8)
- vs Elm: bcheung, 22 May 2019: Elm's type system "is extremely limited", PureScript "has a higher level of abstraction and expressiveness", but Elm is easier to learn; the_duke: Elm "lacks essential abstractions such as type classes, resulting in very boilerplate-heavy code." Elm Slack view: "You can write TEA-style code in PS but you can't write all PS-style code in Elm." — [HN 19983022](https://news.ycombinator.com/item?id=19983022), [dev.to](https://dev.to/awwsmm/haskell-for-the-front-end-elm-vs-purescript-2pkp)
- vs Elm (con): Elm "a much simpler language", productive in a week (k_bx, 2020); better compiler messages (Jenkins 2015; Hart 2019); FAQ concedes PureScript may be the wrong choice if "Elm's tradeoffs are 'good enough'" — [HN 23636336](https://news.ycombinator.com/item?id=23636336), [Jenkins](https://blog.jenkster.com/2015/02/a-brief-and-partial-review-of-haskell-in-the-browser/), [Jordan's FAQ](https://jordanmartinez.github.io/purescript-jordans-reference-site/content/01-Getting-Started/03-FAQs-on-PureScript.html)
- vs TypeScript: edem (2020): "Why would anyone write purescript when we have typescript?"; lightgreen: migrating JS→TS would likely have given "the same dramatic drop in bugs"; quickthrower2: "Protect me from my dumb mistakes with types, but let me be fast and loose like JS." Defence: gb (2021): choose PureScript for "a functional language that doesn't allow arbitrary effects and has a sound type system"; rkangel: TypeScript's type system "is much less expressive" — [HN 23636336](https://news.ycombinator.com/item?id=23636336), [HN 26271851](https://news.ycombinator.com/item?id=26271851)
- vs ReScript/ReasonML/OCaml: fulltrottle, 24 May 2019: "for almost every use case I'd go with Bucklescript/Ocaml any day"; OCaml's type system "is pretty simple and easy to learn" and more practically expressive "because of the poly variants". e12e (2020): "why would you use purescript for react, when you could use reasonml?" — [HN 19983022](https://news.ycombinator.com/item?id=19983022), [HN 23636336](https://news.ycombinator.com/item?id=23636336)
- Design-philosophy critique from a Haskeller: PureScript's source types and FFI mirror JavaScript too closely; a separate typed FFI layer with per-backend implementations was proposed. Maintainers: inline JS FFI was removed around 0.7.0 because it made alternative backends hard; natefaubion's reply to the critique overall: "they should write their own language." — [Discourse thread 1600](https://discourse.purescript.org/t/what-are-the-communitys-thoughts-on-a-haskellers-critique-of-purescript/1600)

### Inferences
- PureScript sits in an awkward middle: too much Haskell for JS developers, too little Haskell (and a different evaluation model) for Haskellers. Each neighbouring language's partisans criticise it from their own side.
- The 2020 Discourse thread also shows a community-level pattern: detailed outside criticism of language design was met partly with dismissal and tone-policing, which the report writer may want to flag as context for how design feedback is received (strictly a community point, but it affects how many criticisms get recorded).

### Gaps
- No sourced comparisons with Gleam, Roc or Unison were found; these languages post-date most PureScript discussion and I found no thread where their users critique PureScript's design directly.
- No 2024-2026 comparative write-ups were found.

## 6. Which criticisms are outdated vs still valid in 2025-2026?

### Takeaway
Outdated: anything about `Eff` effect rows, pre-0.12 generics, and frequent breaking language changes (the language has been on 0.15.x since April 2022). Still valid by the available evidence: steep learning curve, error-message quality, stack safety under strictness, weaker deriving and absent GADTs/type families, and the paper-cut differences from Haskell.

### Cited Findings
- Outdated (fixed 2018): effect-row unification errors and `Eff` boilerplate, removed in 0.12 — [#3080](https://github.com/purescript/purescript/issues/3080)
- Outdated: "they break things all the time" (2017) — the compiler has stayed on 0.15.x from v0.15.0 (29 Apr 2022) to v0.15.16 (18 Mar 2026) — [HN 14890730](https://news.ycombinator.com/item?id=14890730), [v0.15.16 announcement](https://discourse.purescript.org/t/purescript-v0-15-16-released/5019)
- Outdated: 2017 "Generic encoding/decoding was painful" refers to the 0.11 era — [HN 14890730](https://news.ycombinator.com/item?id=14890730)
- Partly outdated: the 2019 "missing features" list included kind polymorphism and Coercible; the docs now list built-in equivalents of several GHC extensions (RankNTypes, ScopedTypeVariables, MultiParamTypeClasses, FunctionalDependencies) and describe DataKinds-like user kinds as open and unpromoted — [Discourse 707](https://discourse.purescript.org/t/thoughts-on-future-additions-of-type-level-features/707), [Differences from Haskell](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- Still documented as current in official docs: strict evaluation, no implicit Prelude, explicit `forall`, no tuple/list syntax, monomorphic literals, 32-bit `Int`, UTF-16 `Char`, orphan ban, no default methods, standalone-only deriving, no language extensions — [Differences from Haskell](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- Still valid as of latest dated first-hand report (Feb 2023): desugared `do` errors, record mismatch errors, verbose signatures, lack of newcomer guidance, Haskell context-switch friction — [PureScript in Production](https://dev.to/zelenya/purescript-in-production-oc8)
- Still valid as of 2021: stack safety confusion — [PureScript and Haskell](https://blog.drewolson.org/purescript-and-haskell)
- Development pace as a cause of persistence: "The language's development is currently slow because each core contributor have full-time jobs" — [Jordan's FAQ](https://jordanmartinez.github.io/purescript-jordans-reference-site/content/01-Getting-Started/03-FAQs-on-PureScript.html)

### Inferences
- Because the language has changed little since 2022 and maintainers committed in 2019 to a conservative type system, most 2019-2023 language-design criticisms should be presumed current in late 2026 unless the changelog shows otherwise.
- The stability that makes the "constant breakage" criticism obsolete is the same slow pace that leaves error messages, deriving and stack safety largely where they were.

### Gaps
- I found no dated first-hand criticism from 2024-2026; the "still valid" judgement rests on official docs, release history and absence of contrary evidence, not on fresh complaints.
- The 0.15.10-0.15.16 changelogs were not read, so specific fixes in that range (e.g. type applications, error wording) are unverified.
- Conference-talk transcripts and Reddit/Lobsters threads were not reached within the call budget; Reddit in particular likely holds more first-hand learner complaints.
