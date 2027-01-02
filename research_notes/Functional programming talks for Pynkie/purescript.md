# PureScript lane: talk notes for Pynkie

Source: auto-captions of 10 talks, mostly 2015-2019, so tool complaints may be out of date. Names and numbers from captions may be misheard. "Not found" means a grep of `docs/adr/` and `GLOSSARY.md`, not proof of absence.

Short links used below: [Boyle/Gilmour](https://youtu.be/GlU8ZyJNI7Q), [Stokke 1](https://youtu.be/yIlDBPiMb0o), [Torreborre](https://youtu.be/Pmhap3acJvs), [Trotter](https://youtu.be/AE4ToMtTmz4), [Stokke 2](https://youtu.be/fLsTPHDWoF0), [McKenna](https://youtu.be/H01dw-BMmlE), [Doppioslash](https://youtu.be/ngWo5e-294o), [Ashton](https://youtu.be/Lkh8nNwAEHA), [Honeyman](https://youtu.be/2-8gC8ue1GI), [Howard](https://youtu.be/HycbuV6hUfI).

## 1. Ideas

1. **Declare opaque foreign types.** A JS handle (DOM node, socket, DB pool) needs a type Pynkie cannot look inside. [Ashton](https://youtu.be/Lkh8nNwAEHA) uses this constantly, including to hide a mixed-type supervisor child list behind one `Child` type. A form for it was not found. The binding generator will need it for every `.d.ts` class, and the boundary check needs a rule for it (brand, `instanceof`, or trusted). ADR 0005, 0028.
2. **Export a type without its cases.** [Trotter](https://youtu.be/AE4ToMtTmz4) gets validated values (an `Email`) by hiding the constructor behind a parsing function. Per-type export of cases was not found. Decide it, and say how derived JSON decoding and derived generators behave for such a type, or they become a way around the check. ADR 0011, 0003, 0025.
3. **Check foreign bindings at build time, not first call.** [Ashton](https://youtu.be/Lkh8nNwAEHA) lost minutes on stage to a foreign module or export name mismatch with an unhelpful error, then to a wrong arity. Have `pynkie build` or `check` confirm each declared export exists, and its parameter count where the JS or `.d.ts` shows it. Say which side is wrong and suggest the near-miss name. ADR 0028, 0037.
4. **Headless UI behaviour as the first UI library design.** [Honeyman](https://youtu.be/2-8gC8ue1GI) shares typeahead and date-picker behaviour while the caller owns all rendering. In Halogen this needs a comonad, query wrapping and a message round trip to run the caller's own action. In Pynkie a behaviour can be a record of functions generic in the caller's message or effect. Build that before styled widgets, as a test of inference and errors. His prop helpers can silently overwrite a handler the caller set; merge handlers instead. ADR none.
5. **A markup story that needs no bracket hunting.** [Stokke 2](https://youtu.be/fLsTPHDWoF0) nests children with `do` blocks, then loses time to an unbalanced paren and to annotations her DSL needs on event handlers. [Boyle/Gilmour](https://youtu.be/GlU8ZyJNI7Q) find JSX clearly shorter than Kotlin's builder DSL. Prototype a markup builder over `do` and the sequencing class in both syntaxes, and measure agent error rates on it. ADR 0007, 0010.
6. **Updates through lists and cases.** `with` nests through records only. [McKenna](https://youtu.be/H01dw-BMmlE) shows real state as dialog case, then list, then field, and uses traversals and prisms for it. Offer derived optics as a library, or a short form for "update matching elements or case". ADR 0008, 0003.
7. **Derived recursive rewrite.** [McKenna](https://youtu.be/H01dw-BMmlE) rewrote every string in a large generated tree with one `plated` instance to find a Unicode crash. Derive `transform` and `collect` for any recursive type from the generic description. Cheap for compilers, ASTs, JSON. ADR 0003.
8. **Variable timeline from recorded runs.** [Doppioslash](https://youtu.be/ngWo5e-294o) built an IDE showing each variable's last minute of values, which exposes overlaps at a glance (traffic lights). The effect record/replay could feed a queryable timeline, as text for agents and a chart for people. ADR 0007.
9. **Size report and budget.** [Stokke 1](https://youtu.be/yIlDBPiMb0o) rejected Elm for ads partly over runtime size (she recalls about 100 KB) and swapped RxJS for Bacon. [Trotter](https://youtu.be/AE4ToMtTmz4) reports a 4 KB autocomplete. Have `build` report bytes per module with "why is this included", and let the manifest set a ceiling. ADR 0005, 0024.
10. **Survive a hostile host page.** [Stokke 1](https://youtu.be/yIlDBPiMb0o) ships into pages that patch JS prototypes in odd ways. Have the runtime core capture the intrinsics it uses at load, or add a hardened build option for embeds and widgets. ADR 0005, 0021.
11. **Headline incremental adoption: one file, one component.** [Trotter](https://youtu.be/AE4ToMtTmz4) found one self-contained autocomplete far better than converting files one by one, because values looked foreign across the boundary. Pynkie's plain values and `.d.ts` output fix most of that. Ship a worked "one React component in a TS app" template with a bundler plugin and hot reload. ADR 0005, 0019.
12. **Union outputs in the binding generator.** [Boyle/Gilmour](https://youtu.be/GlU8ZyJNI7Q) show Kotlin's converter turning union inputs into overloads, but union outputs into `dynamic` and intersections into only their first half. Put exactly these cases in the coverage corpus: input union to several bindings, output union to a generated discriminating decoder, intersection to merged record. ADR 0005.

## 2. Pain points

| Pain | Source | Pynkie |
|---|---|---|
| Foreign signature is taken on trust, errors appear later | [Ashton](https://youtu.be/Lkh8nNwAEHA), [Howard](https://youtu.be/HycbuV6hUfI) | Mostly avoided: boundary checks, `trust` listed (0005) |
| A side-effecting foreign call can be declared pure | [Ashton](https://youtu.be/Lkh8nNwAEHA) | Avoided: `Effect` by default (0005) |
| Two package managers; JS deps of a package installed by hand | [Stokke 2](https://youtu.be/fLsTPHDWoF0) | Avoided: npm only |
| Bower resolves versions incompatible with the compiler | [Doppioslash](https://youtu.be/ngWo5e-294o) | Largely avoided: npm, per-package editions (0005) |
| Elm packages cannot carry JS; private packages awkward | [Doppioslash](https://youtu.be/ngWo5e-294o), [Ashton](https://youtu.be/Lkh8nNwAEHA) | Avoided (0005) |
| Ports make wrapping a big library heavy | [Doppioslash](https://youtu.be/ngWo5e-294o) | Avoided: declarations plus generator |
| Features removed (FRP, signals) with no deprecation; no roadmap | [Doppioslash](https://youtu.be/ngWo5e-294o) | Partly: editions and codemods (0003, 0005); a public deprecation policy was not checked |
| Library DSL changed, docs lag, migrate all at once | [Boyle/Gilmour](https://youtu.be/GlU8ZyJNI7Q) | Partly: compiler-printed guide (0007); third-party codemods not found |
| Curried output is hard to call and read from JS | [Howard](https://youtu.be/HycbuV6hUfI) | Avoided (0005) |
| Data sent to JS looks like class instances that JS may mutate | [Trotter](https://youtu.be/AE4ToMtTmz4) | Partly: plain objects, but unfrozen, so JS can still mutate (0005) |
| Effect values leak to the host and need manual invoking | [Ashton](https://youtu.be/Lkh8nNwAEHA) | Avoided for JS exports: function returning a Promise (0005) |
| Composing error types needs classy prisms | [McKenna](https://youtu.be/H01dw-BMmlE) | Avoided: inferred failure sets (0006) |
| Record field names clash | [Torreborre](https://youtu.be/Pmhap3acJvs) | Avoided: structural records (0003) |
| Weak module system, patchy docs, fragile IDE setup (Haskell) | [Torreborre](https://youtu.be/Pmhap3acJvs) | Modules and one binary decided (0011, 0015); docs depend on delivery |
| Subtyping complicates inference and beginners | [Torreborre](https://youtu.be/Pmhap3acJvs) | Avoided (0003) |
| Callbacks in a DOM DSL force explicit types | [Stokke 2](https://youtu.be/fLsTPHDWoF0) | Should avoid; add it to the inference corpus |
| Complex types give wild errors (Halogen) | [Doppioslash](https://youtu.be/ngWo5e-294o) | Targeted (0003, 0006), unproven |
| Ternary chains for conditional UI, wrecked by formatters | [Boyle/Gilmour](https://youtu.be/GlU8ZyJNI7Q) | Avoided: `match` is an expression (0017); test formatter on nested markup |
| Answers online are for JS/TS, not the niche language | [Boyle/Gilmour](https://youtu.be/GlU8ZyJNI7Q) | Partly: guide, skill and TS-form errors (0007) |
| Partial functions spread an obligation up the whole call tree | [Howard](https://youtu.be/HycbuV6hUfI) (he likes it) | Not applicable: matches must be exhaustive, crashes are a channel |

## 3. Opportunities

- **Search every dependency by type.** [Doppioslash](https://youtu.be/ngWo5e-294o) ranks Pursuit (search by type or name) as PureScript's main advantage over Elm. Holes already list fitting values in scope (0007). A `pynkie query search "String -> Option<Int>"` over dependencies, then over published packages, would serve agents especially. Not found in the ADRs.
- **One blessed, composable UI stack.** [Stokke 2](https://youtu.be/fLsTPHDWoF0): each PureScript framework has its own DOM DSL and bindings, so parts do not mix. [Doppioslash](https://youtu.be/ngWo5e-294o): the first task when porting is choosing a framework. Publish a shared view type and a default app architecture as ordinary packages: Elm's default without Elm's lock-in.
- **Components without a single-state rule.** [Doppioslash](https://youtu.be/ngWo5e-294o) deliberately wired four independent Elm "startups" by mailboxes (Erlang-like, easy to extend) and was stranded when 0.17 removed the parts. Scoped tasks plus message channels could support both one-store and actor-like UIs.
- **Typed actors, client and server together.** [Ashton](https://youtu.be/Lkh8nNwAEHA) shows Erlang gen_server calls whose two halves can drift apart, fixed by typing call and state together. A typed worker / Durable Object / process library would give Pynkie the same on JS, and on a BEAM target later through pluggable targets.
- **"TypeScript interop that stays typed."** [Boyle/Gilmour](https://youtu.be/GlU8ZyJNI7Q) would not move from TS because Kotlin/JS solved too little and lost types at the boundary. That is the bar: a measured binding coverage figure (0005) is a marketing asset; publish it.
- **Abstraction on a gentle ramp.** [Doppioslash](https://youtu.be/ngWo5e-294o): Elm users leave over boilerplate, then find PureScript's learning curve "keeps going on". Concrete names first with general ones opt-in (0003) sits exactly there. A guide path "you repeated this, here is the class" could be a compiler hint.

## 4. Disagreements

- **Types versus tests.** [Doppioslash](https://youtu.be/ngWo5e-294o) has barely used QuickCheck because types are the tests. [Stokke 1](https://youtu.be/yIlDBPiMb0o), [Torreborre](https://youtu.be/Pmhap3acJvs) and [Howard](https://youtu.be/HycbuV6hUfI) treat properties as central.
- **Foreign results: mirror or tidy.** [Ashton](https://youtu.be/Lkh8nNwAEHA) says mirroring the API exactly is best practice but burdensome, and that simplifying is tempting; no settled practice. Same talk: handle errors in typed code versus Erlang's let-it-crash. Pynkie's `throws` function and crash channel allow both; the guide should say which to pick.
- **Subtyping and unions.** [Torreborre](https://youtu.be/Pmhap3acJvs) says drop subtyping; [Boyle/Gilmour](https://youtu.be/GlU8ZyJNI7Q) miss TS unions and intersections when away from them. Expect that complaint (0003).
- **Markup.** [Boyle/Gilmour](https://youtu.be/GlU8ZyJNI7Q) and [Ashton](https://youtu.be/Lkh8nNwAEHA) like JSX; Stokke and Doppioslash like list or `do` DSLs.
- **Elm's fixed choices.** [Doppioslash](https://youtu.be/ngWo5e-294o) would pick Elm for a rotating team whose app fits the architecture, PureScript otherwise. [Stokke 2](https://youtu.be/fLsTPHDWoF0) calls ranking them pointless: different purposes.
- **Reuse technique.** [Honeyman](https://youtu.be/2-8gC8ue1GI) prefers renderless components, but says higher-order ones win when the parent needs the whole child interface.

## 5. Talks read

- [TypeScript vs KotlinJS, Boyle and Gilmour, GOTO 2022](https://youtu.be/GlU8ZyJNI7Q): interop, binding generation and DSL versus JSX; not PureScript, still useful.
- [PureScript (Maybe This Time We Get JavaScript Right), Bodil Stokke, Strange Loop](https://youtu.be/yIlDBPiMb0o): why TS and Elm fell short for a game engine in ads; live coding.
- [What Haskell Taught Us, Eric Torreborre, Lambda World 2018](https://youtu.be/Pmhap3acJvs): Haskell's influence and gaps; little on PureScript.
- [PureScript and Pux, Michael Trotter, Strange Loop](https://youtu.be/AE4ToMtTmz4): types for the developer, React interop, adopting one component at a time.
- [The Pure Functional Web, Bodil Stokke, Lambda World](https://youtu.be/fLsTPHDWoF0): Elm architecture, virtual DOM, framework and package fragmentation.
- [Productionisation of Functional Optics, Brian McKenna, Compose](https://youtu.be/H01dw-BMmlE): optics in PureScript, Haskell, Scala and Java production code.
- [Building a Graphical IDE in Elm/PureScript, Claudia Doppioslash](https://youtu.be/ngWo5e-294o): a real Elm 0.16 project and a comparison after porting.
- [PureScript on the BEAM, Rob Ashton, Code Mesh LDN 19](https://youtu.be/Lkh8nNwAEHA): typed OTP, Erlang FFI, live demos.
- [Flexible Open Source Components in Halogen, Thomas Honeyman, LambdaConf 2018](https://youtu.be/2-8gC8ue1GI): renderless components and reuse.
- [A Whirlwind Tour of PureScript, Rob Howard, YOW! 2016](https://youtu.be/HycbuV6hUfI): language basics, partial, row effects, FFI; demo broke near the end.

Unsure: the PLC standard Doppioslash names (caption garbled); the company using Halogen is "Zalando" in her captions and "SlamData" in Stokke's and McKenna's, so SlamData is likely right.
