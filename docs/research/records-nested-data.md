# Records and nested data: what to borrow beyond Haskell and Elm

Research for [issue 65](https://github.com/dfadler/pynkie/issues/65). It feeds two open items: a modify form (apply a function to a field) and compiler-generated optics. Decided already and not reopened here: record literals `{ lines: n, blank }`, and nested update by nested `with` ([ADR 0008](../adr/0008-paren-and-curry-syntax-details.md)).

How to read it:

- Code from other languages is copied from the linked page, fetched on 2026-12-30. Most pages were read as raw source; where a page was read through a summarising tool, the claims table says so.
- **(memory)** marks something recalled and not checked this session. **(inference)** marks my reasoning, not a source.
- Every Pynkie sample is a sketch (inference). None has been parsed or type-checked. Lambdas are written `x -> e` and holes `_`, as ADR 0008 and the later lambda decision have them.
- No fetched page addressed an AI agent or asked for a command to be run. Two Microsoft Learn pages for F# carry `ai-usage: ai-assisted` or `ai-generated` in their front matter, and are marked below.
- Nothing here proposes dropping a feature. Each option lists its costs and how each could be paid.

## Claims the options rest on

| claim | source | status |
|---|---|---|
| Pynkie records are structural and inferable as "any record with these fields" | [ADR 0003](../adr/0003-own-type-system-with-full-type-classes.md), [GLOSSARY.md](../../GLOSSARY.md) | verified |
| Pynkie update is `r with { f: v }`, nests, may change a field's type, may not add a field; field paths were considered and not chosen | [ADR 0008](../adr/0008-paren-and-curry-syntax-details.md) | verified |
| Pynkie records are plain, unfrozen JavaScript objects | [ADR 0005](../adr/0005-javascript-first-with-pluggable-targets-and-typed-foreign-code.md) | verified |
| PureScript nests update as `p { address { postCode = pc } }` and writes an update function as `_ { fieldName = newValue }` | [PureScript Records](https://github.com/purescript/documentation/blob/master/language/Records.md) | verified |
| PureScript types one lens for any record with a label: `Lens { foo :: a \| r } { foo :: b \| r } a b` | [Data.Lens.Record source](https://github.com/purescript-contrib/purescript-profunctor-lenses/blob/main/src/Data/Lens/Record.purs) | verified |
| Unison records are row-typed, `r@{ x: @x + 1 }` modifies with the old value in scope, and `(@name.set)` has type `{name: Text \| r} -> v -> {name: v \| r}` | [Unison record types](https://www.unison-lang.org/docs/fundamentals/data-types/record-types/) | verified against the page text; the full list of examples was relayed by a summarising tool |
| F# added dotted paths to `with`: `{ x with Interior.Steering.Type = "yoke"; Interior.Seats = 5 }` | [F# copy and update](https://github.com/dotnet/docs/blob/main/docs/fsharp/language-reference/copy-and-update-record-expressions.md), [snippet](https://github.com/dotnet/docs/blob/main/samples/snippets/fsharp/lang-ref-1/snippet19062.fs) | verified; the page is marked `ai-usage: ai-assisted` and says "F# 7.0 and later", which I recalled as F# 8 (memory), so the version is unverified |
| Roc closed its nested-update proposal as not planned on 2026-01-20, and its author declined a shorter modify form | [roc-lang/roc issue 1588](https://github.com/roc-lang/roc/issues/1588) | verified; no reason for closing is given |
| GHC's `OverloadedRecordUpdate` is still marked experimental, and the `HasField` change it needs was held back for compile-time cost | [GHC user guide](https://gitlab.haskell.org/ghc/ghc/-/blob/master/docs/users_guide/exts/overloaded_record_update.rst), [proposal 583](https://github.com/ghc-proposals/ghc-proposals/blob/master/proposals/0583-hasfield-redesign.rst) | verified |
| GHC's overloaded update cannot change a field's type, "to preserve decent type inference" | [proposal 282](https://github.com/ghc-proposals/ghc-proposals/blob/master/proposals/0282-record-dot-syntax.rst) | verified |
| Elm 0.16 removed record field addition and deletion | [Elm 0.16 announcement](https://github.com/elm/elm-lang.org/blob/master/pages/news/compilers-as-assistants.elm) | verified |
| TC39 withdrew Records and Tuples on 2025-04-14; deep path properties was a stage 1 follow-on to it | [issue 394](https://github.com/tc39/proposal-record-tuple/issues/394), [deep path README](https://github.com/tc39/proposal-deep-path-properties-for-record) | verified; the current status of the deep path proposal itself is unverified |
| Immer with proxies is "roughly speaking twice to three times slower as a handwritten reducer" | [Immer performance](https://github.com/immerjs/immer/blob/main/website/docs/performance.mdx) | verified as the maintainers' statement; measured on Node 10.16.3, not re-run |
| Swift key paths have been reported much slower than closures | [swiftlang/swift issue 51793](https://github.com/swiftlang/swift/issues/51793), open since 2018 | the issue and its title are verified; the figures in forum threads were relayed by a search summary and are unverified |
| Spread per level costs about the same as a record literal on current JavaScript engines | one maintainer's remark in [purescript issue 4473](https://github.com/purescript/purescript/issues/4473) | unverified; settle with a benchmark of both outputs on Node and one browser |

## The finding that frames the rest

Pynkie's records are structural (ADR 0003). That puts Pynkie with PureScript, Unison, Roc and Elm, not with Haskell, OCaml, F#, Scala, Rust, Swift, Lean, Gleam or Koka, whose records are declared types. Two consequences follow (inference):

1. Most of Haskell's record history is about a field name belonging to one declared type. It does not transfer.
2. A field lens does not need to be generated per type. One polymorphic lens per label covers every record with that field, as PureScript's `prop` and Unison's `(@name.set)` show. For records, "compiler-generated optics" reduces to a syntax for naming a label or a path. Generation in the Haskell sense is only needed for the cases of declared sum types.

## 1. Plain nested update

The update names each level. This is what ADR 0008 decided.

| Language | Form | Source |
|---|---|---|
| PureScript | `p { address { postCode = pc } }` | [Records](https://github.com/purescript/documentation/blob/master/language/Records.md) |
| OCaml | `{ expr with field1 [= expr1] ; … ; fieldn [= exprn] }` | [manual, expressions](https://ocaml.org/manual/5.3/expr.html) |
| F# (before paths) | `{ x with Interior = { x.Interior with Steering = {x.Interior.Steering with Type = "yoke"} Seats = 5 } }` | [snippet](https://github.com/dotnet/docs/blob/main/samples/snippets/fsharp/lang-ref-1/snippet19061.fs) |
| Lean | `{ p with x := 0 }` | [Functional Programming in Lean](https://github.com/leanprover/fp-lean/blob/master/book/FPLean/GettingToKnow/Structures.lean) |
| Koka | `p( age = p.age + 1 )` | [Koka book](https://koka-lang.github.io/koka/doc/book.html) |
| Scala | `message4.copy(sender = message4.recipient, recipient = "claire@bourgogne.fr")` | [Tour: case classes](https://github.com/scala/docs.scala-lang/blob/main/_tour/case-classes.md) |
| Rust | `..user1` after the changed fields | [The Rust Book, ch. 5.1](https://github.com/rust-lang/book/blob/main/src/ch05-01-defining-structs.md) |
| Gleam | `Teacher(..teacher1, subject: "PE", room: 6)` | [language tour](https://github.com/gleam-lang/language-tour/blob/main/src/content/chapter3_data_types/lesson05_record_updates/code.gleam) |
| Roc | `{ ..original, birds: 4, iguanas: 3 }` | [tutorial](https://www.roc-lang.org/tutorial) |
| ReScript | `{...me, age: me.age + 1}` | [manual: record](https://github.com/rescript-lang/rescript-lang.org/blob/master/apps/docs/markdown-pages/docs/manual/record.mdx) |
| JavaScript | `{ ...state, first: { ...state.first, second: { ... } } }` | [Redux: immutable update patterns](https://github.com/reduxjs/redux/blob/master/docs/usage/structuring-reducers/ImmutableUpdatePatterns.md) |

Only PureScript's form avoids repeating the path at each level; Pynkie's nested `with` is the same idea. In every other row the inner record is re-read by its full path (`x.Interior.Steering`, `state.first.second`).

**What users report.** Redux's own docs: nested spread "can easily become verbose and hard to read", and "each layer of nesting makes this harder to read, and gives more chances to make mistakes". The monocle-ts README opens with the same four-level spread and says "copy is not convenient to update nested objects because we need to repeat ourselves" ([README](https://github.com/gcanti/monocle-ts/blob/master/README.md)). F#'s RFC gives the same motivation ([FS-1049](https://github.com/fsharp/fslang-design/blob/main/archived/FS-1049-nested-record-field--copy-and-update-expression.md)). Elm allows only a plain name before `|`, so a nested update needs a `let` for each level (memory). Gleam's tour shows no nested or path form (inference from its absence).

**Typing under full inference.** No new machinery: each level is an ordinary update. With structural records, `r -> r with { x: 1 }` infers "any record with an `x`", and ADR 0008's type-changing update is what PureScript and Unison already do.

**Run-time cost on JavaScript.** One new object per level on the path; every sibling is shared. PureScript's old backend emitted a `for`/`in` copy loop per update and its optimiser turned updates of fully known records into literals; a maintainer reports the newer backend uses object spread, which "essentially has no performance impact", and that one user saw the literal form grow a project's code by 20 to 25 percent ([issue 4473](https://github.com/purescript/purescript/issues/4473), one person's remark, not a measurement). The choice between spread and a literal is the compiler's, and is invisible in source.

**Pynkie.** Identical in both syntaxes:

```
c with { address with { city } }
```

Costs: none new. What it leaves open is the old value. Raising a nested counter is `c with { stats with { visits: c.stats.visits + 1 } }`, where the path is written twice. That is the gap a modify form fills.

## 2. A modify form

The new value is computed from the old one without writing the path a second time.

| Language | Form | Source |
|---|---|---|
| Unison | `r@{f1: @f1 + 10, f2: @f1 + @f2}` and nested `e@employee@{name: @name ++ "!", salary: @salary + 100}` | [record types](https://www.unison-lang.org/docs/fundamentals/data-types/record-types/) |
| Elixir | `update_in(users["john"].age, &(&1 + 1))` | [Kernel source](https://github.com/elixir-lang/elixir/blob/main/lib/elixir/lib/kernel.ex) |
| Clojure | `(update-in m ks f & args)` | [core.clj](https://github.com/clojure/clojure/blob/master/src/clj/clojure/core.clj) |
| Scala (Monocle) | `anna.focus(_.address.streetNumber).modify(_ + 1)` | [Monocle: Focus](https://github.com/optics-dev/Monocle/blob/master/docs/src/main/mdoc/focus.md) |
| PureScript (library) | `modify (Proxy :: Proxy "x") :: forall r a b. (a -> b) -> { x :: a \| r } -> { x :: b \| r }` | [Record source](https://github.com/purescript/purescript-record/blob/master/src/Record.purs) |
| TypeScript (optics-ts) | `O.modify(optic)(str => str.length + 29)(input)` | [optics-ts](https://github.com/akheron/optics-ts/blob/main/docs/index.md) |
| TypeScript (Immer) | `draft.todos[0].tags["urgent"].author.age = 56` inside `produce` | [Immer: produce](https://github.com/immerjs/immer/blob/main/website/docs/produce.mdx) |

There are two designs in that table:

- **A function per field** (Elixir, Clojure, Monocle, PureScript, optics-ts): the field's new value is `f(old)`.
- **The old value in scope** (Unison): inside the update block, `@x` names the record's current `x`. Unison's block can read any field of the record being updated, so `f2: @f1 + @f2` works. Immer gets the same effect by letting the writer mutate a draft.

Languages that looked and declined: Roc's author answered a request for `{ model & user.age |> updateAge }` with "I don't think it's enough to justify its own feature" ([issue 1588](https://github.com/roc-lang/roc/issues/1588)). Koka, F#, OCaml, Lean, Gleam and ReScript have no modify form in the pages above; the old value is re-read by path.

**What users report.** The Roc request above is the complaint in one line: `{ model & user.age: model.user.age |> updateAge }` names the path twice. Immer's popularity is itself evidence from Pynkie's own audience: Redux now recommends it and says other path-based utilities "solve the same problem with a less familiar syntax" ([Redux](https://github.com/reduxjs/redux/blob/master/docs/usage/structuring-reducers/ImmutableUpdatePatterns.md)). PureScript's library form needs a `Proxy` type annotation per label, which is why it is rarely the first thing reached for (inference).

**Typing under full inference.** A function per field types as PureScript's `modify` does: `(a -> b) -> { x: a | r } -> { x: b | r }`. It is rank 1 and fully inferable, and it keeps ADR 0008's type-changing update. The old-value-in-scope design types each `@x` as the field's type before the update; Unison's page shows it changing a type (`r@{x: Nat.toText @x}`).

**Run-time cost on JavaScript.** As syntax, either design compiles to the same output as section 1 with one extra read, and no function is allocated if the compiler inlines the lambda (inference). Immer's cost does not apply: it comes from proxies discovering at run time which levels changed, which a compiler knows statically.

**Pynkie.** Three sketches, same in both syntaxes unless shown:

```
-- (a) a second key spelling that takes a function; `~` is a stand-in, not a proposal
c with { stats with { visits ~ _ + 1 } }

-- (b) the old value in scope, Unison's design; `it` is a stand-in name
c with { stats with { visits: it.visits + 1 } }

-- (c) no syntax: a library function over a label, PureScript's design
Record.modify(.visits, _ + 1, stats)        -- Paren
Record.modify .visits (_ + 1) stats         -- Curry
```

Costs, and how each could be paid:

- **A function-valued field makes "value or function" ambiguous.** `{ onClick: handler }` must keep meaning replace. So (a) needs a key spelling other than `:`, which is a second kind of field key. ADR 0008 turned down field paths for adding "a third kind of field key"; the same objection applies and should be weighed once for both. Pay it by choosing one spelling that serves modify and any future path form together.
- **(b) adds a name with special scope.** A reserved word, or a sigil as in Unison. `@` is taken (ADR 0008 uses it for a type at a call). It reads closest to Immer, which the audience knows. Pay the scope cost with a rule that the name always means the record directly left of the nearest `with`, and an error-corpus entry for the nested case.
- **(c) needs a way to pass a label as a value**, which is section 3. It adds no update syntax, but the nested case is no shorter than section 1 unless labels compose.
- **Holes interact.** `_ + 1` is already the function `x -> x + 1` (ADR 0008), so (a) reads well with no new lambda syntax. In (b) a hole is not needed at all.

## 3. Generated lenses or key paths

A path to a field is written once, as a value or as a key, and the compiler supplies get, set and modify.

| Language | Form | Source |
|---|---|---|
| Swift | `\Person.friends[0].name`, used as `luke[keyPath: \.friends[0].name]`; also usable where a function is expected | [SE-0161](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0161-key-paths.md), [SE-0249](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0249-key-path-literal-function-expressions.md) |
| F# | `{ x with Interior.Steering.Type = "yoke"; Interior.Seats = 5 }` | [snippet](https://github.com/dotnet/docs/blob/main/samples/snippets/fsharp/lang-ref-1/snippet19062.fs) |
| Haskell (GHC, experimental) | `c{owner.name = "Walter C. Johnsen"}` | [OverloadedRecordUpdate](https://gitlab.haskell.org/ghc/ghc/-/blob/master/docs/users_guide/exts/overloaded_record_update.rst) |
| Lean | `{two with array[0] := 2}` | [reference manual: structures](https://github.com/leanprover/reference-manual/blob/main/Manual/Language/InductiveTypes/Structures.lean) |
| Elixir | `put_in(users["john"].age, 28)` (a macro that reads the path from the expression) | [Kernel source](https://github.com/elixir-lang/elixir/blob/main/lib/elixir/lib/kernel.ex) |
| Unison | `person@age.set 42`, and `(@age.set)` as a function | [record types](https://www.unison-lang.org/docs/fundamentals/data-types/record-types/) |
| Scala 3 (Monocle macro) | `anna.focus(_.debitCards.index(0).expirationDate).replace(...)` | [Monocle: Focus](https://github.com/optics-dev/Monocle/blob/master/docs/src/main/mdoc/focus.md) |
| Haskell (lens, Template Haskell) | `makeLenses ''Foo` generates `bar, baz :: Lens' (Foo a) Int` from fields `_bar`, `_baz` | [lens README](https://github.com/ekmett/lens/blob/master/README.markdown) |
| JavaScript (proposal) | `#{ ...state1, counters[0].value: 2, metadata.lastUpdate: 1584383011300 }` | [deep path properties](https://github.com/tc39/proposal-deep-path-properties-for-record) |

Two designs again:

- **A path as a key inside the update** (F#, GHC, Lean, the TC39 proposal). It is sugar: F#'s RFC and GHC's proposal both define it by expansion to nested updates (`e{fld₁.fld₂ = val}` means `e{fld₁ = (e.fld₁){fld₂ = val}}`, [proposal 282](https://github.com/ghc-proposals/ghc-proposals/blob/master/proposals/0282-record-dot-syntax.rst)). It cannot be passed around.
- **A path as a value** (Swift, Unison, Monocle, lens). It can be stored, passed and composed, and it is where get, set and modify come from.

**What users report.**

- Swift: an open issue titled "KeyPaths are quite slow" from 2018 ([issue 51793](https://github.com/swiftlang/swift/issues/51793)); SE-0161 itself promised performance "close to the cost of calling the property directly".
- Elixir: the macro form works only when "the complete path must always be visible by this macro", and structs do not implement the dynamic protocol, so a dynamic path needs `Access.key!/1` ([Access source](https://github.com/elixir-lang/elixir/blob/main/lib/elixir/lib/access.ex)).
- Haskell lens: generation needs Template Haskell and an underscore prefix on every field; the `optics` authors list the confusing inferred types and error messages of the transparent encoding as their reason for a new library ([Optics module docs](https://github.com/well-typed/optics/blob/master/optics/src/Optics.hs)).
- Roc accepted then dropped the path-as-key form (section on failures below).
- F# RFC lists what the path-as-key form had to settle: type name against field name ambiguity, grouping fields under one parent, and the same field updated twice ([FS-1049](https://github.com/fsharp/fslang-design/blob/main/archived/FS-1049-nested-record-field--copy-and-update-expression.md)).

**Typing under full inference.** A path as a key needs nothing new. A path as a value over structural records types as PureScript's `prop` does, with a row variable for the other fields, and needs no annotation and no per-type generation. Swift's key paths are a class hierarchy of five types (`AnyKeyPath` to `ReferenceWritableKeyPath`) because Swift distinguishes read-only, writable and reference paths; with immutable values Pynkie needs at most "can read" and "can read and write" (inference).

**Run-time cost on JavaScript.** As a key: identical to section 1. As a value used directly at an update, the compiler can expand it to the same code (inference). As a value passed to a function it is a real object with a getter and a setter, and each composed step is a call and an allocation unless inlined. Swift's history says not to promise the direct cost for the passed case without measuring it.

**Pynkie.**

```
-- path as a key (ADR 0008 considered this and chose nesting)
c with { address.city: "Oslo" }

-- path as a value: `_.address.city` is already a getter under ADR 0008's holes
Record.set(_.address.city, "Oslo", c)        -- Paren
Record.set _.address.city "Oslo" c           -- Curry
c |> Record.modify(_.stats.visits, _ + 1)    -- Paren, piped
```

Costs, and how each could be paid:

- **`_.address.city` is today a function, not a path.** Making the same spelling also settable needs either a distinct path literal or a rule that a field-access hole is a lens wherever a lens is expected. The first is one more piece of syntax in both grammars; the second is one coercion to specify and to explain in errors. Swift did the reverse coercion (path to function, SE-0249) after the fact.
- **The compiler must expand a literal path at its use site** to keep section 1's cost. Pay it with one optimiser rule and a benchmark in the corpus.
- **Collections.** Lean, Swift, Monocle and the TC39 proposal all let a path step through an index. An index can miss, which makes the path partial. That is the point where a path stops being a lens and section 4 starts.
- **`.d.ts` output.** A path value exported to TypeScript needs a declared runtime form (ADR 0005). A pair of functions `{ get, set }` is typeable in TypeScript; not checked.

## 4. Full optics

Lenses plus prisms (a case of a sum type), optionals (a target that may be missing) and traversals (many targets), all composing.

| Library | Form | Source |
|---|---|---|
| Haskell lens | `type Lens s t a b = forall f. Functor f => (a -> f b) -> s -> f t`; composition is `.` | [Optics module docs](https://github.com/well-typed/optics/blob/master/optics/src/Optics.hs) (quoting lens) |
| Haskell optics | `type Lens s t a b = Optic A_Lens NoIx s t a b`; composition is `%` | same |
| PureScript | `prop (Proxy :: Proxy "foo") :: forall a b r. Lens { foo :: a \| r } { foo :: b \| r } a b` | [Data.Lens.Record](https://github.com/purescript-contrib/purescript-profunctor-lenses/blob/main/src/Data/Lens/Record.purs) |
| Scala Monocle | `.focus(_.address.some.streetNumber).modify(_ + 1)`, a no-op when the address is `None` | [Monocle: Focus](https://github.com/optics-dev/Monocle/blob/master/docs/src/main/mdoc/focus.md) |
| optics-ts | `O.optic<MyType>().prop('foo').optional().when((value) => value > 42)` | [optics-ts: two syntaxes](https://github.com/akheron/optics-ts/blob/main/docs/two-syntaxes.md) |
| Clojure Specter | paths of navigators; claims `update-in` equivalents "30% and 85% faster" by inline caching | [Specter README](https://github.com/redplanetlabs/specter/blob/master/README.md), the authors' own benchmark |

**What users report.** The clearest primary statement is the `optics` documentation, written by people who rebuilt `lens`:

- Transparent (van Laarhoven) optics give poor inferred types and errors; the opaque design gives `A_Getter cannot be used as A_Setter`.
- An opaque optic is rank 1, so "it is easy to store optics in a datastructure". The transparent `Lens` is a rank-2 type.
- The price: composition is no longer function composition, and "the set of optic kinds and the subtyping relationships between them must be fixed in advance".

optics-ts shows the TypeScript side: its newer standalone form drops the root type and then "you need to add type annotations to some places". monocle-ts needs one `Lens.fromProp<Employee>()('company')` per level.

**Typing under full inference.** This is the option where the encoding decides everything.

- The transparent encoding needs a rank-2 type to pass a lens as an argument. ADR 0003 makes higher-rank types the one place an annotation is required, so every function taking a lens would need one. That is a real cost against "every type can be inferred".
- The opaque encoding is rank 1 and infers, but the kinds of optic and how they combine are built in. For a compiler that is not a restriction: it can fix the lattice (lens, optional, prism, traversal) and report errors in those words.
- Type-changing optics have four type parameters (`Lens s t a b`). Showing two in errors when `s = t` and `a = b` is a presentation choice the error corpus can make.

**Run-time cost on JavaScript.** A composed optic is a chain of closures; each step of a modify is at least one call, and prisms and traversals allocate intermediate results. GHC removes most of this by inlining and specialisation; a JavaScript engine sees ordinary higher-order calls (inference). No primary measurement of an optics library on JavaScript was found; Specter's figures are for the JVM and rest on run-time caching. The cost can be paid the same way as in section 3: expand optics that are literal at the use site, and keep the general representation for the ones that are passed.

**Pynkie.** Sketch only; the operator and names are stand-ins:

```
-- an optional step through Option and a traversal over a list
order |> Optic.modify(_.customer.address.some.city, Text.upper)     -- Paren
order |> Optic.modify _.lines.each.price (_ * 2)                    -- Curry
```

Costs, and how each could be paid:

- **Higher-rank annotation**, if the encoding is transparent. Pay by choosing the opaque encoding.
- **A built-in lattice of optic kinds** the user cannot extend. This meets the Elm lesson's test ("can the user do the same thing themselves?") only if users can write their own optics of the built-in kinds from plain functions. `optics` and PureScript's `lens (get l) (flip (set l))` both allow that.
- **Prisms need generation.** A case of a declared sum type is not a row label, so a prism per case is where the compiler would really generate something, on request, beside the four derivable classes of ADR 0003.
- **Laws.** A hand-written lens can break get-after-set. Generated ones cannot; hand-written ones can be covered by a property test the built-in test runner ships (ADR 0007).
- **Teaching.** The audience knows Immer, not optics. Sections 2 and 3 can be the surface, with optics as what those forms mean underneath, so nobody has to learn the vocabulary to raise a counter.

## 5. Row-polymorphic records

Not an alternative to sections 1 to 4: it is the typing Pynkie already has, and it decides how they type.

| Language | Form | Source |
|---|---|---|
| PureScript | `type Lang l = { language :: String \| l }` | [Records](https://github.com/purescript/documentation/blob/master/language/Records.md) |
| PureScript | `set (Proxy :: Proxy "x") :: forall r a b. a -> { x :: b \| r } -> { x :: a \| r }` | [Record source](https://github.com/purescript/purescript-record/blob/master/src/Record.purs) |
| Unison | `setName : {name: Text \| r} -> v -> {name: v \| r}` | [record types](https://www.unison-lang.org/docs/fundamentals/data-types/record-types/) |
| Elm | extensible record types kept; field addition and deletion removed in 0.16 | [0.16 announcement](https://github.com/elm/elm-lang.org/blob/master/pages/news/compilers-as-assistants.elm) |
| Roc | "A record update can only replace fields that the original record already has" | [tutorial](https://www.roc-lang.org/tutorial) |
| F# 11 | `type LoggedClientOptions = { ...ClientOptions; ...Logging }`, a nominal type built by spreading declarations | [record spreads](https://github.com/dotnet/docs/blob/main/docs/fsharp/language-reference/record-spreads.md) (marked `ai-usage: ai-generated`) |

**What users report.** Elm: "Pretty much no one ever used field addition or deletion. In the few cases where people *did* use it, it got pretty crazy pretty quickly", and removing it made record updates faster. PureScript warns that a label such as `__proto__` is legal and reaches JavaScript's own meaning for it; that applies to any language whose records are plain objects, Pynkie included. Unison's page says "Generally you don't need to manually add trailing rows", which is the experience Pynkie wants: rows inferred, rarely written.

**Typing under full inference.** Rows with replace-only update infer completely (Elm, Roc, Unison). ADR 0008's rule that update may change a type but not add a field is the same restriction Elm arrived at by removal and Roc states outright. Type-changing update is where GHC's class-based route gave up (`HasField` update "cannot change the type"); rows do not have that problem, as PureScript's `set` type shows.

**Run-time cost on JavaScript.** A function over "any record with an `x`" cannot know the other fields, so its update must copy what it finds: a spread, or a loop. A function over a known record can emit a literal. This is the split PureScript's optimiser made ([issue 4473](https://github.com/purescript/purescript/issues/4473)). Whether the two differ enough to matter on current engines is not settled by any source here.

**Pynkie.** Nothing to write: `r with { x: 1 }` already has the type `{ x: a | r } -> { x: Number | r }` in spirit. The open choice is whether row variables can be written in annotations, and how, which belongs to the type-syntax decisions, not this one.

## Known failures

**Haskell's field problems and the extensions that followed.**

- The original problem, as GHC's wiki states it: "two records in the same module can't share a field name. This is sometimes extremely painful", worked around by "prefixing every record field with the record name" ([Records wiki](https://gitlab.haskell.org/ghc/ghc/-/wikis/records)). The cause is that a field is a top-level function tied to one declared type. Structural records do not have this cause.
- `DuplicateRecordFields` (GHC 8.0) let two types share a field and resolved uses by type. Proposal 366 then removed that resolution: it "works only in rather limited circumstances, has a complicated implementation, and has proved confusing for users" ([proposal 366](https://github.com/ghc-proposals/ghc-proposals/blob/master/proposals/0366-no-ambiguous-field-access.rst)). The user guide now says "As of GHC 9.4.1, selector names have to be entirely unambiguous" ([user guide](https://gitlab.haskell.org/ghc/ghc/-/blob/master/docs/users_guide/exts/duplicate_record_fields.rst)). A feature shipped and was partly withdrawn.
- `OverloadedRecordDot` (9.2) gave `c.owner.name`. Its companion `OverloadedRecordUpdate` is still labelled "EXPERIMENTAL ... inadvisable to start using this extension for long-lived libraries", and its example needs `RebindableSyntax` and hand-written `HasField` instances.
- The reason, from proposal 583: the planned `HasField` change "has not yet been merged, because the compile-time performance cost of the selected implementation strategy is unacceptably high". Update through a type class per field cost more to compile than anyone had counted.
- Overloaded update also gave up type-changing update: "The removal of polymorphism is considered essential to preserve decent type inference".
- `NoFieldSelectors` (9.2) exists to stop a field from also being a top-level function.

Lessons that transfer (inference): do not resolve a field by guessing the record's type from context; do not route every update through a type-class constraint; decide type-changing update before, not after, the update syntax ships (Pynkie has).

**Removed, withdrawn or regretted elsewhere.**

- Elm 0.16 removed field addition and deletion, with the reason quoted in section 5.
- Roc proposed `{ user & address.street: "Bird Street" }` in 2021, with its author "sold on it as worthwhile", and closed it as not planned in January 2026 with no stated reason. Roc has since changed its update form from `{ user & ... }` to `{ ..original, ... }` ([tutorial](https://www.roc-lang.org/tutorial)), toward JavaScript's spread.
- TC39 withdrew Records and Tuples in April 2025, "unable to gain further consensus for adding new primitives to the language". Deep path properties was built on it. TypeScript and JavaScript writers therefore have no native nested update coming and will keep reaching for Immer.
- Swift key paths shipped in Swift 4 with a performance promise that an issue open since 2018 disputes.
- The `lens` encoding was not removed, but `optics` was written to undo its inference and error-message costs.
- optics-ts has two syntaxes with "slight semantic differences in certain optics"; the newer one is "still experimental" ([two syntaxes](https://github.com/akheron/optics-ts/blob/main/docs/two-syntaxes.md)). monocle-ts ships "experimental modules" that are "independent and backward-incompatible with stable ones" ([README](https://github.com/gcanti/monocle-ts/blob/master/README.md)). Both are warnings about growing a second optics surface beside the first.

## Summary of options

| Option | Adds to the language | Main cost | How the cost could be paid |
|---|---|---|---|
| Nested `with` only (decided) | nothing | path written twice when the old value is needed | sections 2 or 3 |
| Modify, function per field | a second field-key spelling | "a third kind of field key" objection from ADR 0008 | one spelling shared with any path form |
| Modify, old value in scope | one reserved name or sigil | a name with special scope | one scoping rule; closest to Immer |
| Path as a key | dotted keys in `with` | cannot be passed; ADR 0008 chose nesting over it; Roc dropped it | specify by expansion, as F# and GHC do |
| Path as a value (lens per label) | a path literal or a coercion from `_.a.b` | a passed path costs calls and allocation | expand literal paths at the use site; measure the passed case |
| Full optics | optic kinds, prisms generated on request | built-in lattice; teaching | opaque rank-1 encoding; users can build optics from functions; keep sections 2 and 3 as the surface |

These stack: a modify form and a path form can both be defined as uses of an optic that the compiler expands, so choosing the surface first does not close off the general mechanism later.

## What the sources do not settle

1. **JavaScript cost of spread against a literal against a copy loop** for a record update on current engines. One maintainer's remark and one user's code-size report are all there is. A benchmark of the three outputs settles it.
2. **JavaScript cost of a passed, composed optic.** No primary measurement found. Swift's experience is on a different runtime; Specter's on the JVM.
3. **Why Roc dropped nested paths.** The issue was closed without a reason. Asking in Roc's chat or reading the new compiler's design notes would settle it.
4. **Which F# version added dotted paths.** The Microsoft page says 7.0 and is marked AI-assisted; the RFC sits under `archived/` with unchecked boxes. The F# release notes would settle it.
5. **Whether a modify form is used once it exists.** Unison's is new, and no usage report was found. Elixir and Clojure are dynamically typed, so their experience does not cover type errors.
6. **How errors read for a row-typed lens** when a path names a missing field. PureScript's and Unison's messages for this were not collected.
7. **Whether TypeScript can type a Pynkie path value in `.d.ts`** without losing inference on the TypeScript side. optics-ts suggests yes for a rooted path and "annotations in some places" for an unrooted one. Not tried.
8. **Whether `_.a.b` can be both a function and a path** without ambiguity in Pynkie's two grammars. Swift's SE-0249 shows the coercion working in one direction. Needs a prototype.
9. **Labels such as `__proto__` and `constructor`** in plain-object records. PureScript documents the hazard; no source says how a language with plain-object records should close it.
10. **Elm's and Gleam's nested-update complaints** are recalled, not sourced, and Koka's in-place reuse of updated records was not looked up.
