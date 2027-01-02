# Types: findings from talk transcripts

Source: YouTube auto-captions. Speaker names marked "(unsure)" are inferred from mis-heard audio.
"Not found" means a grep of `docs/adr/` and `GLOSSARY.md` found no decision; it is not proof none exists.

Short names: [Feldman](https://youtu.be/IcgmSRJHu_8), [Christiansen](https://youtu.be/VxINoKFm-S4),
[Parametricity talk](https://youtu.be/h0OkptwfX4g), [Miller](https://youtu.be/ptCvn4-lyXM),
[Spiewak?](https://youtu.be/fDTt_uo0F-g), [Eisenberg](https://youtu.be/b0SIWDdmRVU),
[Nikolov](https://youtu.be/yy8jQgmhbAU), [Freeman](https://youtu.be/yuEbZYKgZas), [Fireship](https://youtu.be/fsVL_xrYO0w).

## 1. Ideas

### Opaque types: decide how a type hides its cases (ADR 0011, 0017, 0019)
- [Feldman](https://youtu.be/IcgmSRJHu_8): export the type, not its constructor, then the representation can change without breaking users.
  His example swaps a list plus a current item for a zipper, and accessor functions keep callers working.
- Not found: whether `pub type` exports the cases. This is the base of every "impossible state" and smart-constructor pattern.
- Proposal: exporting the type and exporting its cases are two choices. The publish-time API diff (ADR 0011) then treats
  an opaque type's representation as private. Agents get an API that cannot be built wrongly.
- JavaScript callers need the same guarantee: the runtime form and `.d.ts` of an opaque type should not be constructible (ADR 0019, 0023).

### Check generic foreign declarations with free theorems (ADR 0037, 0025)
- [Parametricity talk](https://youtu.be/h0OkptwfX4g): a fully generic signature limits what code can do, so the signature alone yields laws.
- A foreign `List<a> -> List<a>` written in JavaScript can inspect or invent values. The law `f(map(g, xs)) == map(g, f(xs))` catches that.
- ADR 0037 already checks trust claims in tests. Derive this law from the signature and run it with the ADR 0025 generators.
- The same talk says ad hoc polymorphism and bottom break the theorems. So skip signatures with constraints, and treat crashes as "no result".

### Warn when a result type variable appears nowhere in the inputs (ADR 0003, 0013)
- [Spiewak](https://youtu.be/fDTt_uo0F-g): a function that only calls itself is inferred with an arbitrary result type.
- [Parametricity talk](https://youtu.be/h0OkptwfX4g): no total program turns an `a` into an unrelated `b`.
- So an inferred `(Int) -> b` means "never returns or always crashes". Report it as a diagnostic with a stable code (ADR 0007).
- Exempt deliberate ones (a crash helper, an effect that only fails or runs for ever), ideally through an explicit annotation.

### Annotation type variables must be rigid, and say so (ADR 0017, 0018)
- [Eisenberg](https://youtu.be/b0SIWDdmRVU): in OCaml a variable in an annotation means "fill this in", so `a -> a` silently accepts `Int -> Int`.
- Not found: which meaning Pynkie's `a` has. Pynkie already has `_` for "infer this part" (ADR 0017).
- So `a` should mean "for all", and narrowing it should be an error that offers `_` or the concrete type.

### Synthesize candidates for `?name` from the type (ADR 0007, 0017)
- [Parametricity talk](https://youtu.be/h0OkptwfX4g): the Djinn tool writes Haskell from a type alone, including continuation plumbing.
- The placeholder report already lists values that fit. Extend it to small composed expressions, offered as applicable fixes.
- For a generic signature with only one possible program, say so. An agent can then apply it without reasoning or testing.
- Where two programs fit (`(a, a) -> a`), list both. That tells the writer the type is too weak to pin behaviour.

### Inspection assertions: test that the compiler removed the cost (ADR 0003, 0039, 0021)
- [Eisenberg](https://youtu.be/b0SIWDdmRVU): GHC fusion is fragile and silent; an audience member says inspection tests pin it down.
  Another suggests types that make each intermediate buffer visible.
- ADR 0003 requires removing type-class overhead where the type is known. Nothing found lets a user check it.
- Proposal: a test-file mark, like ADR 0039's refused line, for "no dictionary passed here" or "one List allocated here".
- `List` is an array and the language is strict, so `filter |> map` allocates. The compiler may fuse pure pipelines, and the mark keeps that promise.

### Report what specialization costs in bytes (ADR 0003, 0019)
- [Nikolov](https://youtu.be/yy8jQgmhbAU): C++ templates removed virtual calls but grew binaries and instruction-cache misses;
  an unrelated edit could cost about 5% (figure from captions).
- Removing dictionaries by copying code has the same trade on the web, where bundle size matters.
- Add a build report: copies per generic definition and their bytes. Let the compiler share code when a copy buys nothing.

### Derived column layout for `List<Record>` (ADR 0003, 0021)
- [Nikolov](https://youtu.be/yy8jQgmhbAU): flat per-kind arrays and one array per state made a browser animation system about 6x faster.
  He wishes a language let him switch between array-of-records and record-of-arrays without rewriting code.
- Pynkie's generic type description could derive a `Columns<T>` library type with the `List` vocabulary, over typed arrays for number fields.
- The same derivation can split a `List` of a sum type into one array per case.

### Non-zero and other proven values without dependent types (ADR 0012)
- [Miller](https://youtu.be/ptCvn4-lyXM) shows the Idris non-zero refinement; [Christiansen](https://youtu.be/VxINoKFm-S4) shows what full proofs cost.
- Integer division by zero is on Pynkie's crash list. A library `NonZero` (opaque type) plus a division that takes it gives a crash-free path.
- Let the compiler accept a non-zero literal there without a wrapper call. Keep `/` as it is.

### Typed events in place of string logs (ADR 0014, 0038)
- [Freeman](https://youtu.be/yuEbZYKgZas): log strings are an untyped support interface that no team keeps consistent.
  A monitor collaborator with named events is easy to test and useful in production; a transaction-ended event also enables clean shutdown.
- In Pynkie: a logging service over a declared sum type, shipped with a recording fake. Exhaustive matching makes each sink handle new events.

## 2. Pain points

| Pain | Where | Does Pynkie avoid it? |
|---|---|---|
| Mandatory annotations that only serve the compiler | [Spiewak](https://youtu.be/fDTt_uo0F-g) | Yes, except higher-rank and publish (ADR 0003, 0011) |
| Local inference cannot type parameters or recursion | [Spiewak](https://youtu.be/fDTt_uo0F-g) | Yes |
| Global inference reports the error far from the mistake | [Spiewak](https://youtu.be/fDTt_uo0F-g) (audience) | Not by design alone; see below |
| Structural types make huge error messages | [Spiewak](https://youtu.be/fDTt_uo0F-g) | Partly: error corpus (ADR 0003); records are structural |
| Same shape accidentally treated as same type | [Spiewak](https://youtu.be/fDTt_uo0F-g) (audience) | Yes with declared sum types; a `type X = {...}` name is only an alias |
| Ambiguous numbers silently become `Int` (ML) | [Spiewak](https://youtu.be/fDTt_uo0F-g) | Classes with `Int`/`Float` default (ADR 0012); keep the default visible on hover |
| Code without types is hard to review on GitHub | [Eisenberg](https://youtu.be/b0SIWDdmRVU) | Partly: views can show types (ADR 0020), publish needs them |
| A `do` block's meaning is invisible (which monad) | [Eisenberg](https://youtu.be/b0SIWDdmRVU) | No, see below |
| Laziness hides when work happens | [Eisenberg](https://youtu.be/b0SIWDdmRVU) | Yes, strict (ADR 0002) |
| Mutation invisible in signatures (OCaml) | [Eisenberg](https://youtu.be/b0SIWDdmRVU) | Yes (ADR 0002) |
| Ambiguous `empty` from two imports | [Eisenberg](https://youtu.be/b0SIWDdmRVU) | Yes, qualified imports by default (ADR 0011) |
| `let` is recursive, so rebinding loops | [Eisenberg](https://youtu.be/b0SIWDdmRVU) | Same-block rebinding is an error (ADR 0026); check `let x = f(x)` in an inner block |
| Variance annotations; type-parameter explosion | [Miller](https://youtu.be/ptCvn4-lyXM) | Yes, no subtyping; many type-class parameters remain |
| Hand-written instances per type | [Miller](https://youtu.be/ptCvn4-lyXM) | Yes, deriving (ADR 0003) |
| Slow compiler (Scala, GHC vs OCaml) | [Miller](https://youtu.be/ptCvn4-lyXM), [Eisenberg](https://youtu.be/b0SIWDdmRVU) | Aim unstated here; specialization and fundeps are the risks |
| Invalid states from parallel lists or paired optionals | [Feldman](https://youtu.be/IcgmSRJHu_8) | Enabled by sum types, not enforced |
| TypeScript mixins need casts and restated signatures | [Fireship](https://youtu.be/fsVL_xrYO0w) | Yes, no inheritance |
| Brittle, mock-heavy tests that only show code is unchanged | [Freeman](https://youtu.be/yuEbZYKgZas) | Helped by fakes with services (ADR 0038) |

Solving the two open ones:
- **Far-off type errors.** Each conflict should name both sources of the constraint, with the chain between them.
  Add a command "why does this have this type" (ADR 0007's queries). Treat any annotation as a firewall that blame does not cross.
- **Invisible `do`.** Pynkie uses one `do` for pure code and every sequencing type (ADR 0010, 0017), so the cost is real.
  Keep the single block; have hover, views (ADR 0020) and the type query label each block `Option`, `Result`, `List`, `Effect` or pure.
  An optional written label (like Haskell's qualified `do`) could be checked and rare.

## 3. Opportunities

1. **Signature-derived tests.** No talk showed a tool that turns parametricity into tests at a foreign boundary.
   Pynkie has generators, trust markers and purity already.
2. **Performance you can assert.** Predictability versus a strong optimizer is presented as a forced choice
   ([Eisenberg](https://youtu.be/b0SIWDdmRVU)). Checked assertions give both.
3. **Data-layout freedom** ([Nikolov](https://youtu.be/yy8jQgmhbAU)): change representation without changing call sites, which purity makes safe.
4. **An interface view.** Several OCaml users value separate interface files as one place to read a module
   ([Eisenberg](https://youtu.be/b0SIWDdmRVU)); writing them repeats work. A generated `pynkie api Module` gives the reading without the repetition.
5. **Typed heterogeneous map** ([Miller](https://youtu.be/ptCvn4-lyXM)): a `Key<a>` that fixes the value type, for caches and request context.
   It needs a hidden (existential) type inside the map; not found in the ADRs. It could be built in the core and exposed as a library type.
6. **Debugging flat data** ([Nikolov](https://youtu.be/yy8jQgmhbAU)): handles and columns lose the "inspect one object" view.
   A derived-layout feature should rebuild the logical record in the debugger and in failure reports.
7. **Example tables a domain expert can read** ([Freeman](https://youtu.be/yuEbZYKgZas), the Fit tool): a table-driven test form
   beside property tests, for rules that have no clean model.
8. **Teach by data modelling.** [Feldman](https://youtu.be/IcgmSRJHu_8)'s steps (two optionals to one sum type, two lists to one list of records)
   can be lints with applicable fixes: two `Option` fields that are only ever set together. I do not know of a language that ships this.

## 4. Disagreements

- **Nominal or structural.** [Spiewak](https://youtu.be/fDTt_uo0F-g) calls nominal typing bad; audience members defend it for intent.
  Pynkie's split (structural records, declared sum types) answers both.
- **Global inference.** [Spiewak](https://youtu.be/fDTt_uo0F-g) wants it everywhere. [Eisenberg](https://youtu.be/b0SIWDdmRVU) finds heavy
  inference harder to predict and wants types for readers; a colleague (Ron, OCaml) puts them in interface files.
- **Interface versus inline signatures**: same talk, same two positions.
- **Optimizer or predictability**: [Eisenberg](https://youtu.be/b0SIWDdmRVU) says his heart is with Haskell but OCaml is right for Jane Street.
- **Shadowing and order**: Eisenberg and Ron want ordered bindings; others want imports as a set with local names winning.
- **Coherent instances**: Eisenberg calls global coherence anti-modular and wants OCaml implicits without it. ADR 0003 and 0011 chose coherence.
- **Type classes or modules**: Eisenberg wants both; higher-kinded types remove much of the need for OCaml-style functors.
- **Totality**: [Christiansen](https://youtu.be/VxINoKFm-S4) forbids general recursion to keep logic sound;
  [Miller](https://youtu.be/ptCvn4-lyXM) says that makes ordinary servers hard to write.
- **OOP**: [Nikolov](https://youtu.be/yy8jQgmhbAU) calls it dead in the title, then keeps it for client APIs; audience members say he attacked bad design.

## 5. Talks read

| Talk | One line | Relevance |
|---|---|---|
| [OOP vs FP with TypeScript (Fireship)](https://youtu.be/fsVL_xrYO0w) | Beginner tour of purity, classes and mixins | Mostly off-topic |
| [OOP Is Dead, Data-oriented Design (Nikolov, CppCon 2018)](https://youtu.be/yy8jQgmhbAU) | Data layout in a game browser engine | Off-topic for types; useful for performance |
| [Making Impossible States Impossible (Feldman)](https://youtu.be/IcgmSRJHu_8) | Modelling with sum types and opaque types | On topic |
| [A Little Taste of Dependent Types (Christiansen)](https://youtu.be/VxINoKFm-S4) | The Pie language: eliminators, proofs, to-do holes | On topic, little to adopt |
| [Parametric polymorphism and the Girard-Reynolds isomorphism](https://youtu.be/h0OkptwfX4g) | Inference, classes, free theorems, Djinn; speaker name unclear | On topic |
| [Scala's type system and dependent types (Heather Miller)](https://youtu.be/ptCvn4-lyXM) | Variance, type members, implicits, materialization | On topic |
| [TDD: That's Not What We Meant (Steve Freeman)](https://youtu.be/yuEbZYKgZas) | Test design, ports and adapters, event monitoring | Off-topic for types |
| [Principles of Type Inference (Daniel Spiewak, unsure)](https://youtu.be/fDTt_uo0F-g) | Local versus Hindley-Milner inference, structural typing | On topic; old (Java 7 era) |
| [A Haskeller's Journey into OCaml (Richard Eisenberg, Haskell'25)](https://youtu.be/b0SIWDdmRVU) | Language design compared from heavy use of both | On topic, richest |
