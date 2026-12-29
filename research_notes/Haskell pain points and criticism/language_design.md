# Haskell language design and standard library: criticism and pain points

Scope: core language design and `base`/Prelude only (not tooling, runtime performance, or adoption). State as of December 2026. "Insider" = Haskell practitioner/GHC contributor; "outsider" = critic from another language community. Search-result summaries that I did not open individually are marked "(search summary)"; treat those as leads with a URL, not as verified quotes.

## 1. Lazy evaluation by default as a semantic choice

### Takeaway
The strongest criticism of default laziness comes from insiders, not outsiders: Simon Peyton Jones's widely repeated slide says the next Haskell will be strict but pure, and even laziness's best-known defender (Augustsson) concedes space behaviour and debugging are worse. The surviving defence is about composability and about laziness having forced purity, not about laziness being the right default.

### Cited Findings
- Insider (SPJ). A slide headed "SLPJ conclusions" reads: "Purity is more important than, and quite independent of, laziness" and "The next ML will be pure, with effects only via monads. The next Haskell will be strict, but still pure." The Discourse post reproducing it gives no talk name or date (it links an image on slideserve). — [Haskell Discourse, "An Epic future for SPJ", post 9](https://discourse.haskell.org/t/an-epic-future-for-spj/3573/9)
- The "purity is more important than, and quite independent of, laziness" line also appears in SPJ's "Wearing the hair shirt: a retrospective on Haskell" deck; the search summary reports that copy omits the "next Haskell will be strict" line. So the exact provenance of the "strict" sentence is second-hand. — [Slideshare copy of "Wearing the hair shirt"](https://www.slideshare.net/slideshow/haskell-retrospective/4631798) (search summary)
- SPJ's positive argument for laziness is historical: laziness "keeps you pure", because in a call-by-value language effects creep in (search summary of 2017 talk slides). — [SPJ talk slides (Google Slides)](https://docs.google.com/presentation/d/17QwRVRlCjql9sm_I2NTjb8fnNx6cT8mGKBzxT9Lvc-E/htmlpresent) (search summary)
- Outsider/ML-side (Bob Harper, CMU, 24 Apr 2011, "The Point of Laziness"). Arguments: (a) Haskell lacks true inductive types, because in a lazy language variables range over computations, so a `Nat` or list can be non-terminating; induction fails and strictness annotations do not fix it; (b) "non-termination is a value, whereas in an eager language it is an effect" (comment, 25 Apr 2011); (c) lazy languages have products but not sums, eager have sums but not products (citing Filinski); (d) infinite/coinductive structures do not require laziness: "Coinductive types are no more about laziness than inductive types are about pointers"; (e) the cost model is hard to reason about. — [Harper, Existential Type](https://existentialtype.wordpress.com/2011/04/24/the-real-point-of-laziness/)
- Insider defence (Lennart Augustsson, 2 May 2011, "More points for lazy evaluation", a reply to Harper). Three points: lazy bindings let any subexpression be named and hoisted; lazy functions let users define control constructs (`when`, `myAnd`), and a language without them "simply lacks in abstraction power"; and reuse, his main point: strict evaluation forces abandoning compositions like `any p = or . map p` for explicit recursion, "Strict evaluation just isn't composable the way lazy evaluation is." — [Augustsson blog](http://augustss.blogspot.com/2011/05/more-points-for-lazy-evaluation-in.html)
- Augustsson's concessions in the same post and comments: "I don't think strict or lazy matters that much in practice; they both work fine"; space complexity is "very messy in a lazy language"; "debugging and error messages are indeed better in a strict language"; overall "prefer lazy, but it's not a huge deal to me." — [Augustsson blog](http://augustss.blogspot.com/2011/05/more-points-for-lazy-evaluation-in.html)
- Insider (Michael Snoyman, 28 Oct 2020): laziness in the wrong places in the standard library is a "bad part": "Left folds are supposed to be strict, not lazy. End of story."; `foldl` occupies the name of the obvious left fold while strict `foldl'` was not exported from Prelude; `sum`/`product` are lazy although `+` and `*` are strict in both arguments. — [Snoyman, "Haskell: The Bad Parts, part 1"](https://www.snoyman.com/blog/2020/10/haskell-bad-parts-1/)
- Later languages chose strict: PureScript is strict; its docs give interop and overhead as the reason ("introducing laziness on top of JavaScript comes with an unavoidable overhead"), not a critique of laziness as such. — [PureScript "Differences from Haskell"](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- The Discourse post also observes that R appears to be the only other widely used non-strict language, and cites a GHC commit adding a `Strict` extension as evidence of pressure for strict-by-default code. — [Haskell Discourse post 9](https://discourse.haskell.org/t/an-epic-future-for-spj/3573/9)

### Inferences
- Critics and defenders largely agree on the facts (laziness complicates space reasoning and debugging; it improves composition of producers and consumers). The disagreement is whether the composability benefit justifies it as the default rather than an opt-in.
- The design-level consensus among insiders, as far as these sources show, is "purity was the prize; laziness was the means". No source found argues that a new language should be lazy by default.
- Harper's inductive-types point is the one criticism that is purely semantic and has no mitigation inside Haskell (strictness annotations and `StrictData` change evaluation but not the meaning of the types).

### Gaps
- I could not locate the primary talk/recording for the "next Haskell will be strict" slide; cite it as an attributed slide.
- Not fetched: usage data for `Strict`/`StrictData`, Idris's and Koka's own stated rationale for strict evaluation, and Edward Kmett/John Hughes-style modern defences ("Why Functional Programming Matters" is cited only indirectly).
- Whether `foldl'` has since been added to the Prelude export list was not checked (I recall a CLC decision to do so around base 4.20, unverified).

## 2. Strings and text

### Takeaway
`String = [Char]` is the single most-voted flaw in at least one community survey, and the resulting split into five-plus types (String, strict/lazy Text, strict/lazy ByteString, ShortByteString, OsString) is a standing complaint. The representation issue was partly fixed (text-2.0 moved to UTF-8 in December 2021) but the default type and the fragmentation were not.

### Cited Findings
- In Stephen Diehl's reflection on Haskell in 2016, a community survey of most-voted flaws ranked Strings first, ahead of Records (search summary). — [Diehl, "Reflecting on Haskell in 2016"](https://www.stephendiehl.com/posts/haskell_2017) (search summary)
- `String` is a type synonym for a list of characters and "generally inefficient"; one walkthrough counts five string types and says constant conversion between them "can be a major hassle" (search summary). — [Hackernoon, "Untangling Haskell's Strings"](https://sia.hackernoon.com/untangling-haskells-strings-d47d2170cc4) (search summary)
- Insider (Snoyman, 2020): `Prelude` exports `readFile` and other `String`-based I/O; `Data.Text.IO` decodes according to system locale rather than a defined encoding, so programs break later in other environments: "Friends don't let friends use `Data.Text.IO`." He recommends `readFileUtf8` from `rio`. — [Snoyman, bad parts 1](https://www.snoyman.com/blog/2020/10/haskell-bad-parts-1/)
- Rebuttal (community): at least two types are semantically required, bytes and Unicode text (2012 Haskell-cafe "Motion to unify all the string data types", search summary). — [Haskell-cafe thread](https://mailman.haskell.org/archives/list/haskell-cafe@haskell.org/thread/XJKJV7QS4EZXEAUP7CF5HLOILTM4FW7T) (search summary)
- Rebuttal (2024): hasufell's "Ultimate Guide to Haskell Strings" covers Text, ByteString, ShortByteString, OsString and explicitly answers the "too many string types" criticism by arguing each has distinct properties and trade-offs (search summary; only an aggregator link surfaced). — [daily.dev summary of hasufell's guide](https://daily.dev/posts/the-ultimate-guide-to-haskell-strings-hasufell-s-blog-kmcdkmfqm) (search summary)
- Change over time: text-2.0, with UTF-8 as the underlying representation (previously UTF-16), was released December 2021. — [libraries mailing list announcement](https://mail.haskell.org/pipermail/libraries/2021-December/031552.html) (search summary)
- Change over time: `filepath` added `OsPath`/`OsString` (UTF-8 on Unix, UTF-16LE on Windows) as a replacement for `FilePath = String`; a Discourse thread asks why `FilePath` is not deprecated if `OsPath` is meant to replace it, i.e. another type was added without retiring the old one. — [filepath System.OsPath docs](https://hackage.haskell.org/package/filepath/docs/System-OsPath.html); [Discourse thread](https://discourse.haskell.org/t/if-ospath-is-intended-to-replace-filepath-why-isnt-filepath-deprecated/10405?page=2) (search summary)
- `IsString`/`OverloadedStrings` critique: conversion via `IsString` to UTF-8 is not total because UTF-8 does not allow surrogate code points (search summary; exact thread not identified). — [Discourse, "From-text" thread](https://discourse.haskell.org/t/from-text-type-class-to-convert-from-text/14150) (search summary, attribution uncertain)
- PureScript's `String` is a native type distinct from `Array Char`. — [PureScript differences doc](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)

### Inferences
- The criticism has two separable parts: (1) the default is wrong (`String` in Prelude, `show`, `error`, `FilePath`, and literals), (2) the ecosystem needs conversions at library boundaries. Fixes so far address representation inside `text`, not the default; `Text` is still not in `base`'s Prelude as far as these sources show.
- Each fix has added a type rather than removed one, which is why the "too many string types" complaint has grown rather than shrunk between 2010 and 2026.

### Gaps
- No primary source fetched for specific `OverloadedStrings` criticisms (type-inference ambiguity, partial `fromString` instances) or for `ShortText`.
- I did not find a Haskell Foundation or CLC proposal to move `Text` into `base`; status unknown.
- The Diehl survey figures (vote counts) were not retrieved.

## 3. Records

### Takeaway
"The records problem" is acknowledged in GHC's own tracker and proposals. After roughly a decade of extensions the read side is solved (`OverloadedRecordDot`, `NoFieldSelectors`, both GHC 9.2), but record update via dot syntax is still experimental in the current development docs, and there is no row polymorphism.

### Cited Findings
- GHC proposal 282 (Neil Mitchell and Shayne Fletcher, record dot syntax) states: "Records in Haskell are widely recognised as being under-powered, with duplicate field names being particularly troublesome." — [ghc-proposals 0282](https://github.com/shayne-fletcher/ghc-proposals/blob/amend-record-dot-syntax/proposals/0282-record-dot-syntax.rst) (search summary)
- GHC has a meta-ticket literally titled around "The Records Problem" tracking `DuplicateRecordFields`, `NoFieldSelectors` and `RecordDotSyntax`; it records that the dot work was split into `OverloadedRecordDot` (no `setField` needed) and `OverloadedRecordUpdate` (requires `RebindableSyntax` until `setField` exists in `GHC.Records`). — [GHC issue 18598](https://gitlab.haskell.org/ghc/ghc/-/work_items/18598) (search summary)
- Current state: the GHC development user guide (docs for 9.15, March 2026) still marks `OverloadedRecordUpdate` (introduced 9.2.0) as experimental: "This design of this extension may well change in the future"; it requires `RebindableSyntax`, users must supply `getField`/`setField` themselves, and the docs advise against use in long-lived libraries. — [GHC user guide, OverloadedRecordUpdate](https://ghc.gitlab.haskell.org/ghc/doc/users_guide/exts/overloaded_record_update.html)
- GHC2024 adds `DisambiguateRecordFields` but not `OverloadedRecordDot`, `DuplicateRecordFields`, or `NoFieldSelectors`. — [GHC user guide, controlling editions](https://ghc.gitlab.haskell.org/ghc/doc/users_guide/exts/control.html)
- Practitioner pain after the fixes: `-XOverloadedRecordDot` "does not work for updates at all" (blog); GHC stopped doing type-directed disambiguation of ambiguous field selectors, breaking code that compiled on 8.10.7 under 9.6.4 (Haskell-cafe, April 2024); `-Wambiguous-fields` leaves users unsure what the intended replacement is; `NoFieldSelectors` + `DuplicateRecordFields` has surprising restrictions. — [tbidne, "Haskell records"](https://tbidne.github.io/posts/haskell-records); [Haskell-cafe April 2024](https://mail.haskell.org/pipermail/haskell-cafe/2024-April/136700.html); [Discourse: -Wambiguous-fields](https://discourse.haskell.org/t/what-are-you-supposed-to-do-about-wambiguous-fields/9545); [Discourse: NoFieldSelectors + DuplicateRecordFields](https://discourse.haskell.org/t/why-nofieldselectors-duplicaterecordfields-disallows-different-types/13312) (search summaries)
- Design tension noted in the Discourse thread: type-directed name resolution is controversial in a language with type inference. — [Discourse 9545, post 8](https://discourse.haskell.org/t/what-are-you-supposed-to-do-about-wambiguous-fields/9545/8) (search summary)
- Later language fix: PureScript uses row types for records; a record declaration "only introduces a `Point` constructor that accepts an object type", and `.` is reserved for property access (hence `<<<` for composition). — [PureScript differences doc](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- Diehl's 2015 review noted that the then-new record extensions did not add first-class records to the language (search summary). — [Diehl, "Reflecting on Haskell in 2015"](https://www.stephendiehl.com/posts/haskell_2016) (search summary)

### Inferences
- Root cause at the design level: Haskell 98 records are sugar that generates top-level selector functions in the module namespace, so two records in one module cannot share a field name. Every later extension patches a consequence rather than replacing the model.
- The fix arrived as four or five independently toggled extensions, which converts a records problem into a dialects problem (section 5).
- Dependence on lens/optics for nested update follows directly from update syntax remaining weak; that in turn feeds the operator-readability complaint (section 9).

### Gaps
- No source fetched specifically on the lack of row polymorphism in Haskell or on why earlier proposals (TRex, SORF/DORF, OverloadedRecordFields 2013-2015) failed; the long-history claim rests on the meta-ticket and proposal text only.
- Whether `setField` has landed in a released GHC (9.14/10.0) was not confirmed beyond the dev user guide saying it has not.

## 4. The Prelude and base

### Takeaway
Criticism of Prelude is mostly from experienced practitioners: partial functions, lazy/`String` I/O, wrong-by-default folds, and surprising instances are admitted warts, but fixing them is slow because every change breaks code. The practical response has been alternative preludes (rio, relude, protolude), which adds fragmentation.

### Cited Findings
- Insider (Snoyman, 2020) list of bad parts in base: `foldl`; `sum`/`product`; `Data.Text.IO` locale-dependence; `Control.Exception.bracket` using interruptible masking for cleanup ("`bracket` defaulting to interruptible masking is a mistake"); plus, in passing, `String`-based `readFile` exported from Prelude, partial functions such as `head`, and `throw` being "horribly named". His remedy is an alternative prelude (`rio`). — [Snoyman, bad parts 1](https://www.snoyman.com/blog/2020/10/haskell-bad-parts-1/)
- Mitigation and its cost: GHC 9.8 added the `-Wx-partial` warning on `head`/`tail`. A GHC issue proposed removing it from `-Wall` for 9.8 because the warnings were hard to fix within shipped libraries; users on Haskell-cafe (April 2024, GHC 9.8.2) objected that it fires on provably safe uses such as `tail ys` guarded by `null`. It was later extended to `init`/`last` via Core Libraries Committee issue 292. The functions were warned about, not removed. — [GHC issue 23934](https://gitlab.haskell.org/ghc/ghc/-/issues/23934); [Haskell-cafe April 2024](https://mail.haskell.org/pipermail/haskell-cafe/2024-April/136723.html); [ghc-commits, CLC issue 292](https://mailman.haskell.org/archives/list/ghc-commits@haskell.org/thread/FDXHLSMRSYDITH5BYXEYZFYN7EEJDHHA) (search summaries)
- The same GHC issue argues the deeper problem is that core libraries use plain lists where `NonEmpty` would be correct. — [GHC issue 23934](https://gitlab.haskell.org/ghc/ghc/-/issues/23934) (search summary)
- Foldable on tuples: `length (1,2) == 1`. The "Haskell Foldable Wats" libraries thread (Feb 2016) records that support for the Foldable/Traversable Proposal ran about 84% and dropped to about 82% after the public reaction. Critics: applying `length` or `maximum` to a tuple "used to be a type error. End of story." Defenders: the behaviour is a consequence of the lawful instance, not a chosen feature, and it is the parent of the useful `Traversable ((,) a)` instance; non-beginners rarely hit it. — [libraries list, Feb 2016](https://mail.haskell.org/pipermail/libraries/2016-February/026766.html); [Haskell-cafe Nov 2020](https://mail.haskell.org/pipermail/haskell-cafe/2020-November/132981.html); [Haskell-cafe May 2017](https://mail.haskell.org/pipermail/haskell-cafe/2017-May/126941.html) (search summaries)
- Later-language responses: PureScript has no implicit Prelude import and ships no libraries with the compiler; numeric literals are not overloaded (`1` is always `Int`); `Applicative` builds on `Apply` and `Category` on `Semigroupoid` (a finer hierarchy designed up front). — [PureScript differences doc](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- "Boring Haskell" names `rio` as the concrete first step for a recommended subset, i.e. the fix for Prelude is positioned outside `base`. — [Snoyman, Boring Haskell Manifesto, 21 Nov 2019](https://www.snoyman.com/blog/2019/11/boring-haskell-manifesto/)

### Inferences
- The pattern across `head`, `foldl`, Foldable tuples and `String` I/O is the same: the wart is acknowledged by insiders, the lawful/compatible choice wins over the least-surprising one, and mitigation is a warning or an alternative library rather than a removal.
- Alternative preludes trade one cost for another: each project's vocabulary differs, which compounds the dialect problem.

### Gaps
- No source fetched on the numeric tower (`Num` bundling `+`, `*`, `abs`, `signum`, `fromInteger`; `Integral`/`Fractional` confusion; defaulting). This is a very common criticism in my recollection but is unsourced here.
- No source fetched on lazy I/O specifically (`getContents`, `hGetContents` resource semantics) beyond Snoyman's passing mention, nor adoption numbers for relude/rio/protolude, nor a direct statement criticising prelude fragmentation.
- `fromJust` and `!!` were not covered by the sources found.

## 5. Language extensions, dialects and the standard

### Takeaway
There has been no language standard since Haskell 2010; the Haskell 2020 committee formed in 2016 and stalled, and GHC "language editions" (GHC2021, GHC2024) are a compiler default set, not a standard. Practitioners, including prominent insiders, respond with "Simple Haskell"/"Boring Haskell" restraint movements, and the dependent-types direction is contested.

### Cited Findings
- Standard stagnation: the Haskell Prime plan of yearly revisions failed; in January 2011 the committee skipped a 2011 revision for lack of complete proposals; by late 2012 list members noted no release for three years. — [Haskell-prime "Announce: ~Haskell 2011"](https://mail.haskell.org/pipermail/haskell/2011-January/022497.html); [Status of Haskell'? Nov 2012](https://mail.haskell.org/pipermail/haskell/2012-November/023578.html) (search summaries)
- In 2015 Herbert Valerio Riedel's call for nominations noted GHC 7.10 no longer fully conformed to Haskell 2010 because of the Functor/Applicative/Monad change. — [Call for nominations, Sept 2015](https://mail.haskell.org/pipermail/haskell-prime/2015-September/003936.html) (search summary)
- The Haskell 2020 committee was announced April 2016; in October 2018 a "Quo vadis?" thread proposed disbanding it because performance had been "so dismal"; no Haskell 2020 meeting occurred at ICFP that year. — [ANN, April 2016](https://mail.haskell.org/pipermail/haskell/2016-April/024856.html); [Quo vadis?, Oct 2018](https://mail.haskell.org/pipermail/haskell-prime/2018-October/004370.html) (search summaries)
- Sandy Maguire's blog post "Haskell2020 Is Dead, but All Hope Is Not Lost" argues neither existing report reflects the language as actually written. — [reasonablypolymorphic.com](https://reasonablypolymorphic.com/blog/haskell202x) (search summary)
- Community sentiment: a Discourse thread says Haskell "has given up trying to have a formal Standard", GHC is a de facto standard, and GHC2021 "is not a language Standard, but a default set of extensions chosen for one particular compiler". — [Discourse, "How did we get from Haskell 98 to Haskell 2010?"](https://discourse.haskell.org/t/how-did-we-get-from-haskell-98-to-haskell-2010/6501) (search summary)
- Current editions (GHC dev docs, 9.15, March 2026): Haskell98, Haskell2010, GHC2021, GHC2024; no newer edition is listed. GHC2021 remains the default when none is requested. GHC2024 (introduced in GHC 9.10.1, May 2024) adds eight extensions to GHC2021: DataKinds, DerivingStrategies, DisambiguateRecordFields, ExplicitNamespaces, GADTs, LambdaCase, MonoLocalBinds, RoleAnnotations; it comprises 55 extensions. — [GHC user guide, controlling editions](https://ghc.gitlab.haskell.org/ghc/doc/users_guide/exts/control.html); [GHC 9.10.1 release notes](https://downloads.haskell.org/ghc/9.10.1/docs/users_guide/9.10.1-notes.html)
- Simple Haskell (simplehaskell.org, launched around January 2020) promotes roughly Haskell 98 features and treats advanced type-level features as costly for teams. Quoted supporters: Lennart Augustsson (stay with Haskell 2010, avoid "too much cleverness"), Graham Hutton ("very much in favour of 'Simple Haskell'"), Don Stewart ("Stick to the basics. You get the vast majority of benefits."), Richard Eisenberg ("a fan of this idea"), Mark Karpov (Haskell98 plus "benign" extensions is "often the optimal solution"). — [simplehaskell.org](https://www.simplehaskell.org/)
- Boring Haskell Manifesto (Snoyman, 21 Nov 2019): Haskell has two overlapping subcultures, one exploring novel concepts and one building software; uncertainty about the former means "Haskell is often eliminated for usage"; proposes a documented low-risk subset judged by "power-to-weight ratio". Note it frames this as adoption risk, not as a critique of specific extensions. — [Boring Haskell Manifesto](https://www.snoyman.com/blog/2019/11/boring-haskell-manifesto/)
- Dependent types debate: GHC proposal 378 ("support ergonomic dependent types", 2020-2021). Steering-committee objections: Alejandro Serrano Mena worried it would make Haskell harder to teach and to build research tools on (Eisenberg conceded research accessibility may decrease); Eric Seidel preferred rejecting it in favour of a concrete design proposal; Vladislav Zavialov objected to framing. Eisenberg reported strong support including from industrial users; critics countered that about as many industrial Haskellers were opposed. — [Steering committee review thread, March 2021](https://mail.haskell.org/pipermail/ghc-steering-committee/2021-March/002341.html); [Recommendation thread](https://mail.haskell.org/pipermail/ghc-steering-committee/2021-March/002367.html) (search summaries)
- Outsider/academic framing: a 2025 arXiv paper comparing coherence in Swift, Rust, Scala and Haskell cites "Haskell's twelve extensions related to type classes" as an example of how maintaining coherence yields convoluted systems. — [arXiv 2502.20546](https://www.arxiv.org/pdf/2502.20546) (search summary)
- PureScript's compiler does not support GHC-style extensions at all; features are built in or absent. — [PureScript differences doc](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)

### Inferences
- "Every codebase is its own dialect" follows mechanically from per-module extension pragmas plus the lack of a current standard. Editions reduce pragma boilerplate but do not shrink the surface: GHC2024 turned on GADTs and DataKinds by default, which runs against the Simple Haskell direction.
- The fact that GHC2024 exists yet GHC2021 is still the default in 2026 docs suggests editions are being adopted cautiously; no newer edition has appeared in two-plus years.
- That Eisenberg (the leading Dependent Haskell proponent) and Augustsson both endorse Simple Haskell shows the split is about what production code should use, not about what GHC should support.

### Gaps
- No authoritative count of GHC language extensions was retrieved (commonly quoted as well over 100; unverified here).
- Stephen Diehl's "Haskell Problems For a New Decade" (Jan 2020) returned HTTP 404 at both known URLs, so his sections on dialects, records, strings and dependent types are not quoted; only search summaries of that post were seen.
- Status of Dependent Haskell implementation milestones in 2024-2026 (e.g. required type arguments, visible forall) and current sentiment were not retrieved.
- I found no record of whether the Haskell 2020 committee was formally disbanded, and no source confirming explicitly that no report was produced (though none was found).

## 6. Error handling and exceptions

### Takeaway
Haskell has many overlapping failure mechanisms and, historically, no stack traces. Exception context and backtraces landed in GHC 9.10 (2024) and have been revised in every release since, but as of 2026 Well-Typed still documents lost annotations and recommends custom display functions; full fixes are scheduled for GHC 10.0.

### Cited Findings
- Insider (Snoyman, 2020): `bracket`'s cleanup runs under interruptible masking, so a blocking cleanup can be interrupted by an async exception, which he calls unexpected and undocumented; he is also "tempted" to list `mask`, and says `throw` is horribly named. Partial functions like `head` "can throw exceptions unexpectedly". — [Snoyman, bad parts 1](https://www.snoyman.com/blog/2020/10/haskell-bad-parts-1/)
- State of backtraces (Edsko de Vries, Well-Typed, 8 May 2026, revised 14 Oct 2026): GHC 9.10 gave `SomeException` an associated list of annotations. Four backtrace mechanisms exist: `HasCallStack`, cost-centre (needs profiling), IPE, and DWARF. `backtraceDesired` defaults to `True`, so `throwIO` attaches a backtrace. — [Well-Typed, "Exception Annotations: Lay of the Land"](https://well-typed.com/blog/2026/05/lay-annotation-land)
- Limitations by version, same source: `HasCallStack` chains are cut at the first function lacking the constraint. 9.10: `catch` adds no `WhileHandling`; `toException` on a `SomeException` clears context so rethrowing (including via `onException`/`bracket`) loses annotations; annotations can be duplicated. 9.12: `WhileHandling` added, `catchNoPropagate`/`rethrowIO` added, but `displayException` no longer shows annotations (a 9.10 change was rolled back); STM handling not updated. 9.14: `displayExceptionWithInfo` added but shows only top-level annotations; clearing behaviour persists. 10.0 (upcoming): `toException` on `SomeException` becomes identity again, `onException` and STM fixed. Recommended workaround for 9.10-9.14 is a wrapper type plus custom display functions. — [Well-Typed 2026](https://well-typed.com/blog/2026/05/lay-annotation-land)
- Practitioner report (Discourse, GHC 9.10): a user found that neither IPE backtraces nor `HasCallStack` gave a source location in their case; `error` evaluates annotations more lazily than `throw`, so they can produce different traces. — [Discourse, "How to reliably get callstacks with GHC 9.10?"](https://discourse.haskell.org/t/solved-how-to-reliably-get-callstacks-with-ghc-9-10/12101) (search summary)
- GHC 9.14 adds RTS call-stack annotations (compat package `ghc-stack-annotations`); Well-Typed published "Better Haskell stack traces" in Sept 2025. — [ghc-stack-annotations on Hackage](https://hackage.haskell.org/package/ghc-stack-annotations); [Well-Typed, Sept 2025](https://well-typed.com/blog/2025/09/better-haskell-stack-traces) (search summaries)
- PureScript replaces `error`/`undefined` with library functions whose behaviour differs because of strictness. — [PureScript differences doc](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)

### Inferences
- The "no stack traces" criticism is partly addressed but should be reported as "improving, not solved" for 2026: mechanisms exist and are on by default for `throwIO`, yet default display hides annotations and there are four mechanisms with different build requirements.
- Stack traces are structurally hard here because of laziness (evaluation order is not call order) and because `HasCallStack` is an opt-in constraint that must be threaded through every function, a design consequence rather than a tooling omission.
- The multiplicity of mechanisms (Maybe, Either, ExceptT, synchronous IO exceptions, async exceptions, `error`/bottom in pure code) is a consequence of exceptions being untyped in `IO` while pure code uses typed values; no source found shows convergence.

### Gaps
- No primary source fetched for the "too many ways to fail" criticism itself (e.g. Snoyman's "Exceptions best practices", Matt Parsons on `ExceptT` over `IO`, or the imprecise-exceptions paper). The claim is common in my recollection but unsourced here.
- GHC 10.0's release status as of December 2026 was not checked.

## 7. Effects and monad transformers

### Takeaway
There is no consensus effect mechanism. mtl's instance-count and stack-ergonomics problems are documented by insiders; the replacements (free/freer, polysemy, fused-effects, effectful, cleff, bluefin, heftia, ReaderT-over-IO) are mutually non-interoperable and differ on soundness of higher-order effects, and new entrants were still appearing in 2024-2026.

### Cited Findings
- Insider (Alexis King, 28 Apr 2017): every transformer needs an instance for every mtl-style class, "sometimes referred to as the 'n² instances' problem", and "the mtl approach does not actually eliminate lift entirely, it simply moves it from use sites to instances"; deriving reduces the pain. — [King, "Lifts for free"](https://lexi-lambda.github.io/blog/2017/04/28/lifts-for-free-making-mtl-typeclasses-derivable)
- Practitioner (Felix Mulder, 8 Aug 2020): the mtl pattern made engineers reluctant to add new effects, so it did not scale in their codebase (search summary). — [Mulder, "Revisiting application structure"](https://felixmulder.com/writing/2020/08/08/Revisiting-application-structure) (search summary)
- Older insider complaint attributed to John Meacham on a Haskell list: mtl instances are unmaintainable and fragile, since adding a second Reader to a stack breaks code (search summary; exact message not verified). — [haskell list "monad transformers" thread](https://mailman.haskell.org/archives/list/haskell@haskell.org/thread/B57PFWGND2KQB2W2SLYKNRWC2QTJLF4O/) (search summary, attribution uncertain)
- ReaderT-over-IO is the usual workaround; a Discourse commenter notes it loses granularity and the ability to reinterpret effects. — [Discourse, "Blog post: Introducing an effect system"](https://discourse.haskell.org/t/blog-post-introducing-an-effect-system/5118) (search summary)
- Fragmentation evidence: Bluefin was announced as "a new effect system" in 2024; its docs classify transformers/mtl, fused-effects and polysemy as "synthetic" approaches and say bracketing does not combine well with them. A talk comparing Bluefin and effectful lists Bluefin weak points (effects passed as arguments, unclear higher-order effect support, poor mtl interop); a commenter says that once you use an effectful/Bluefin handler you are out of the mtl world with no way back. — [Discourse, "Bluefin, a new effect system"](https://discourse.haskell.org/t/bluefin-a-new-effect-system/9395); [Bluefin docs](https://hackage-content.haskell.org/package/bluefin/docs/Bluefin.html); [Discourse, "Bluefin compared to effectful"](https://discourse.haskell.org/t/bluefin-compared-to-effectful-video/10723) (search summaries)
- Yet another entrant: heftia ("higher-order algebraic effects done right") positions itself against "limitations of the IO monad approach, semantic unsoundness, and interoperability between libraries", claiming speed on par with effectful and faster than mtl and polysemy (library's own claim). — [heftia on Hackage](https://hackage-content-origin.haskell.org/package/heftia); [Discourse announcement](https://discourse.haskell.org/t/ann-a-series-of-articles-on-heftia-the-next-generation-of-haskell-effects-management/12104) (search summaries)
- Scepticism within the community is visible in thread titles: "The issues with effect systems" and "Why use an effect system?". — [Discourse 5630](https://discourse.haskell.org/t/the-issues-with-effect-systems/5630); [Discourse 10841](https://discourse.haskell.org/t/why-use-an-effect-system/10841?page=3) (titles only; contents not read)
- A 2026 third-party comparison page recommends effectful/cleff when continuation-heavy algebraic semantics are not needed and names soundness of higher-order effects as the dividing issue. — [sparkles-docs comparison](https://sparkles-docs.pages.dev/research/algebraic-effects/comparison) (search summary; low-authority source)

### Inferences
- The design-level root is that Haskell has exactly one built-in effect (`IO`) and encodes all others in libraries via type classes or free structures; so effect composition is a library problem with no language-blessed answer, unlike Koka/Unison/OCaml 5 where effects are a language feature.
- The practical direction 2022-2026 appears to be IO-based systems (effectful, bluefin) winning on performance and inference, at the price of abandoning mtl interoperability and non-IO interpretation. That is a trend, not a consensus.

### Gaps
- Not fetched: Alexis King's "Effects for Less" (2020) and her delimited-continuation primops proposal, Snoyman's ReaderT design pattern post, unliftio rationale, or Koka/Unison design documents citing Haskell's monad-transformer problem.
- No download/usage statistics comparing effect libraries.

## 8. Type classes, coherence and modules

### Takeaway
Global instance coherence is a deliberate property that Haskell enforces only by convention (avoid orphans), and it is the main reason Haskell cannot have ML-style modular abstraction; Backpack exists but depends on that convention. Hierarchy mistakes (Applicative not a superclass of Monad, `fail` in Monad, no Semigroup above Monoid) were fixed over 2014-2019 at real compatibility cost.

### Cited Findings
- Insider (Edward Z. Yang, July 2014): the community expects global uniqueness of instances; without orphans GHC is guaranteed to notice overlap eagerly, with orphans it is not. — [ezyang, "Type classes: confluence, coherence and global uniqueness"](https://blog.ezyang.com/2014/07/type-classes-confluence-coherence-global-uniqueness/) (search summary)
- Yang's thesis (Backpack) says Backpack works because the ecosystem "tries very hard to not have conflicting instances", eschewing orphan instances. — [ezyang thesis, limitations chapter](https://github.com/ezyang/thesis/blob/02a83c5afb350e2aa71d080a0effe458879f3b92/limitations.tex) (search summary)
- Yang, Sept 2014: "Open type families are not modular"; disallowing orphans would rule out overlap but does nothing for the legitimate uses of orphans. — [ezyang blog](https://blog.ezyang.com/2014/09/open-type-families-are-not-modular/) (search summary)
- Community split on orphans: one Haskell-cafe thread (Oct 2014, "Increasing Haskell modularity") says orphans "cause a fair amount of problems" and proposes dropping them; others defend them for separation of concerns. — [Haskell-cafe](https://mail.haskell.org/pipermail/haskell-cafe/2014-October/116263.html) (search summary)
- Outsider view (Scala-side gist): local coherence is not worse than global coherence provided it is well enforced. — [nrinaudo gist](https://gist.github.com/nrinaudo/b02d0d17f62b6babea60cb0b52ded287) (search summary)
- PureScript: "orphan instances are completely disallowed in PureScript" (workaround: newtypes); instances are named; superclass arrows are reversed so `=>` reads as implication; default member implementations are not supported. — [PureScript differences doc](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)
- Hierarchy fixes and their cost: the Functor-Applicative-Monad Proposal (2014) was implemented in GHC 7.10 and made GHC non-conforming to Haskell 2010; a 2008 list post explained that making Monad a subclass of Applicative earlier "would have broken every monad instance in existence". — [Haskell wiki, AMP](https://wiki.haskell.org/Amp); [Call for nominations 2015](https://mail.haskell.org/pipermail/haskell-prime/2015-September/003936.html) (search summaries)
- MonadFail proposal (announced June 2015): moved `fail` out of `Monad`; authors estimated breakage by compiling stackage-nightly. — [ghc-devs, MFP](https://mail.haskell.org/pipermail/ghc-devs/2015-June/009192.html) (search summary)
- Semigroup/Monoid: a 2012 libraries post notes adding `Semigroup` as a superclass was resisted partly because existing `Monoid a =>` constraints would need changing, and that this class of problem "comes up once every so often". — [libraries list, Nov 2012](https://mailman.haskell.org/archives/list/libraries@haskell.org/message/WHQMDGYLS4NGMQ6XTYJ3QMTGTFLYY6D6) (search summary)
- Outsider (Harper, 2011) in the laziness post criticises Haskell's foundations generally; his separate modules-versus-type-classes argument was not fetched. — [Harper](https://existentialtype.wordpress.com/2011/04/24/the-real-point-of-laziness/)

### Inferences
- Three linked design consequences of one-instance-per-type: newtype wrapping to get a second instance (`Sum`/`Product`), orphan avoidance forcing dependency-heavy "instances" packages, and no ability to refactor a class hierarchy without breaking every instance, because there is no superclass-default mechanism. The last is why each hierarchy fix took years of staged warnings.
- Haskell's module system is a namespace mechanism only (no signatures, functors or abstraction over modules in the base language); Backpack adds these at the package level but, on the evidence here, relies on social convention for coherence.

### Gaps
- No data found on Backpack adoption; no source fetched for Harper's "Modules matter most" or OCaml modular-implicits rationale. The Backpack "limited uptake" claim is therefore unsupported by these sources.
- Dates for the Semigroup-Monoid change (I recall GHC 8.4, 2018) and MonadFail completion (I recall GHC 8.8, 2019) were not verified.

## 9. Syntax and readability

### Takeaway
"Operator soup" is the most common outsider complaint and is also voiced inside the community, with lens operators the focal point; defenders answer that operators are aliases for named functions and that types carry the meaning. Evidence here is community sentiment, mostly 2014-2018.

### Cited Findings
- Insider (Roman Cheplyaka, 24 Apr 2014, "Lens is unidiomatic Haskell"): with ordinary functions you can see from types whether they compose; "with lens functions this is very hard in practice". — [ro-che.info](https://ro-che.info/articles/2014-04-24-lens-unidiomatic)
- Insider (Haskell-cafe "Haskell Polishing", Dec 2014): the community over-uses operators and dense operator lines start to look like APL, while `.` and `$` are defended as making data flow visible (search summary). — [Haskell-cafe, Dec 2014](https://mail.haskell.org/pipermail/haskell-cafe/2014-December/117361.html) (search summary)
- Insider (Gabriella Gonzalez, Sept 2015, "How to make your Haskell code more readable to non-Haskell programmers"): questions whether lens operators such as `.~` and `%~` help readability, and advises restraint with operators and point-free style (search summary). — [haskellforall.com](https://www.haskellforall.com/2015/09/how-to-make-your-haskell-code-more.html) (search summary)
- Counter-view (Mark Seemann, 2 July 2018): "Terse operators make business code more readable"; he acknowledges that Haskell "has a reputation for being terse to the point of being unreadable". — [ploeh blog](https://blog.ploeh.dk/2018/07/02/terse-operators-make-business-code-more-readable/) (search summary)
- Community sentiment (Hacker News): commenters doubt operator-heavy code helps readability; a rebuttal notes lens operators are aliases for regularly named functions. — [HN item 5364607](https://news.ycombinator.com/item?id=5364607); [HN item 9264312](https://news.ycombinator.com/item?id=9264312) (search summaries)
- Point-free: a Haskell-cafe thread's middle ground is that point-free code is clear with a good type signature but multi-argument functions should keep at least one argument explicit. — [Haskell-cafe, "Point-free style"](https://mailman.haskell.org/archives/list/haskell-cafe@haskell.org/thread/7YTYCW65K22TBXRP4F6TZWOTZG5JHBDV) (search summary)
- Later-language responses: PureScript does not support fixity declarations for functions, and uses `<<<` instead of `.` to avoid ambiguity with property access and qualification, an ambiguity Haskell took on when adding `OverloadedRecordDot`. — [PureScript differences doc](https://github.com/purescript/documentation/blob/master/language/Differences-from-Haskell.md)

### Inferences
- The enabling design decisions are user-definable operators with user-chosen fixity and precedence, plus `.` overloaded for composition, module qualification and (since 9.2) field access. Readability then depends on team convention, which is the same argument Simple/Boring Haskell make about extensions.
- Record weakness (section 3) and the lens operator vocabulary are causally linked: the most-criticised operator set exists to work around the most-criticised language gap.

### Gaps
- No source found on whitespace/layout-rule complaints, nor Elm's explicit rationale for banning user-defined operators (Elm 0.19), nor any post-2018 primary criticism; sentiment may have shifted since `OverloadedRecordDot`.
- No quantitative evidence of how widely the readability complaint is held.

## Cross-cutting

### Takeaway
Across all nine areas the recurring structure is: an early design choice (lazy default, list-based String, selector-function records, single global instance space, one built-in effect) is acknowledged as a wart by insiders, cannot be removed for compatibility reasons, and is mitigated by an opt-in extension or library, which multiplies dialects.

### Cited Findings
- Insiders who have publicly criticised the design or urged restraint: Simon Peyton Jones, Lennart Augustsson, Michael Snoyman, Alexis King, Edward Z. Yang, Roman Cheplyaka, Gabriella Gonzalez, Don Stewart, Graham Hutton, Richard Eisenberg, Mark Karpov (sources in sections above). — [simplehaskell.org](https://www.simplehaskell.org/); [Snoyman 2020](https://www.snoyman.com/blog/2020/10/haskell-bad-parts-1/)
- Outsider critics located: Bob Harper (ML), a Scala-side coherence critique, and an academic cross-language coherence paper. — [Harper 2011](https://existentialtype.wordpress.com/2011/04/24/the-real-point-of-laziness/); [arXiv 2502.20546](https://www.arxiv.org/pdf/2502.20546)
- Issues with a concrete fix since first raised: text representation (text-2.0, Dec 2021), record field access (GHC 9.2), extension boilerplate (GHC2021/GHC2024), partial `head`/`tail` (warning, GHC 9.8), exception context (GHC 9.10 onward). — [text-2.0](https://mail.haskell.org/pipermail/libraries/2021-December/031552.html); [GHC editions](https://ghc.gitlab.haskell.org/ghc/doc/users_guide/exts/control.html); [Well-Typed 2026](https://well-typed.com/blog/2026/05/lay-annotation-land)
- Issues still open in 2026 per sources: record update (`OverloadedRecordUpdate` experimental), default `String`, no language standard, no consensus effect system, exception annotations still lossy until GHC 10.0. — [OverloadedRecordUpdate docs](https://ghc.gitlab.haskell.org/ghc/doc/users_guide/exts/overloaded_record_update.html); [Well-Typed 2026](https://well-typed.com/blog/2026/05/lay-annotation-land)

### Inferences
- For a new-language designer the sources point at five decisions to take up front rather than retrofit: evaluation order, the text type, the record model (rows versus nominal selectors), instance coherence versus modularity, and whether effects are a language feature.

### Gaps
- Several suggested sources were not reached: Diehl's "Haskell Problems For a New Decade" and "What I Wish I Knew" (404 or not fetched), Snoyman's bad parts 2 and 3, Matt Parsons, Chris Done, and the Idris, Elm, Koka, Unison, OCaml and Rust design rationales. Only PureScript's stated differences were read directly, and that page mostly states differences without framing them as fixes.
- Much evidence here is search-summary level from mailing lists; quotes marked "(search summary)" should be verified against the linked page before being used verbatim in a final report.
