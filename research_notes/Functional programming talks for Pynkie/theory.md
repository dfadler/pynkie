# Theory talks: category theory, monads, propositions as types

Source: auto-captions of ten talks (Bartosz Milewski, Philip Wadler), so wording and names may be
mis-heard. "Talk" findings carry a link. Anything about Pynkie was checked against the ADRs named,
not against the talk. Claims about a fix working are untested design reasoning.

## Ideas

1. **`Additive` promises more than floats and checked integers give.** ADR 0029 says `Additive`
   promises associativity and joins every float and integer type to it. An audience member raises
   float rounding order, and Milewski answers that such a thing is then not a category
   ([1.2](https://youtu.be/p54Hd7AmVFU)). Float addition is not associative. Under ADR 0012's crash on
   overflow, checked `Int` is associative only up to which grouping crashes
   (`(max + 1) + -1` against `max + (1 + -1)`). So generic code that may not reorder still may not
   regroup either. Fix without removing an instance: state in ADR 0029 that the optimiser and the
   library never regroup `+`, say what the promise means for floats and overflow, and give any
   parallel or balanced `sum` its own documented grouping. Touches ADRs 0012, 0029, 0005.
2. **Write down which equations the optimiser may use.** Wadler notes that the law "pairing the two
   projections gives back the pair" fails in a strict language where evaluation can fail to finish,
   and that true products and true sums only coexist when everything terminates
   ([Lambda World](https://youtu.be/V10hzjgoklA)). Pynkie is strict, `+` can crash, and ADR 0005 calls
   any dev/release difference a compiler bug. So "unused pure expression, delete it" and reordering two
   pure calls are not free. A short table of allowed rewrites, plus an inferred "cannot crash, must
   finish" fact per function (exported like "shallow" in ADR 0013), keeps the optimisations and makes
   them legal. Touches ADRs 0005, 0012, 0013.
3. **Decide an empty type (`Never`).** Void is the sum with no cases, with one function from it to
   anything ([ScalaIO](https://youtu.be/JH_Ou17_zyU)). No ADR I searched declares one. Uses: the
   result of `crash`, a server loop that never returns, `Result<a, Never>` for "cannot fail", a `match`
   with no arms, and `never` in `.d.ts`, which TypeScript writers already know. Check how it meets
   inferred failure sets and the exhaustiveness rule. Touches ADRs 0003, 0019, 0029.
4. **Exhaustive tests from type arithmetic.** Value counts add for sums, multiply for records and are
   exponents for functions ([Strange Loop](https://youtu.be/gui_SE8rJUM)). ADR 0025 leaves exhaustive
   checking of small finite types open. The compiler already has the generic type description (ADR
   0003), so it can compute the count and, below a budget, enumerate every input (including every
   function `Bool -> Option<Bool>`) and report "proved for all 9 values" instead of "100 samples
   passed". Random generation stays for the rest. Touches ADRs 0025, 0003.
5. **Law checks for every class that makes a promise, not only `Seq`.** Milewski stresses that the
   monad laws cannot be expressed in Haskell's types
   ([10.1](https://youtu.be/gHiyzctYqZ0)). ADR 0029 has `Seq.checkLaws`. Add `Mappable.checkLaws`
   (identity, composition), `Additive.checkLaws`, `Eq`/`Ord` checks, and have deriving or the test
   runner list instances no test has checked, as ADR 0037 does for trust markers. Touches ADRs 0029,
   0027, 0037.
6. **Type search up to isomorphism.** Currying, swapping record or pair components and
   `Either`-to-pair-of-functions are all stated as type isomorphisms
   ([ScalaIO](https://youtu.be/JH_Ou17_zyU), [Lambda World](https://youtu.be/V10hzjgoklA)). A command
   that finds functions by type can normalise both sides with these, so an agent asking for
   `(String, Int) -> Option<Char>` finds the data-last version. Touches ADR 0007.
7. **Teach `<-` as composing functions that return something extra, not as containers.** Milewski
   builds the idea from a logging requirement and composition, before the word monad
   ([3.2](https://youtu.be/i9CU4CuHADQ), [10.1](https://youtu.be/gHiyzctYqZ0)), and says function
   analogies and example lists mislead. Use that order in the printed guide: a `bind` is "what happens
   between two steps" (stop on `None`, merge failure cases, collect). Touches ADR 0007.
8. **Make the `bind` / `flatMap` split cost nothing.** The class member is `bind` while the library
   functions are `Option.flatMap`, `List.flatMap`, `Effect.flatMap` (ADR 0029). Milewski's audience
   trips on the same operation having several names ([10.1](https://youtu.be/gHiyzctYqZ0)). When an
   `instance Seq` defines `flatMap`, or lacks `bind`, the error should name `bind`, mention the
   argument order and offer the edit. Touches ADRs 0029, 0007.
9. **Optional checked totality, later.** Without unrestricted recursion, typed lambda calculus always
   halts ([Strange Loop](https://youtu.be/IOiZatlZtGU)). An inferred or requested "total" fact for
   structurally recursive pure functions would help idea 2, exhaustive testing and agents reviewing
   code. It adds to ADR 0002 ("non-termination is not tracked") and changes no program.

## Pain points reported, and whether Pynkie avoids them

| Pain | Talk | Pynkie |
|---|---|---|
| Objects hide mutation and sharing, which gives data races; locks do not compose | [1.1](https://youtu.be/I8LbkfSSR58) | Avoided: no mutation in source (ADR 0002), child tasks scoped (ADR 0006) |
| A global log makes a hidden long-distance dependency, then needs a global lock | [3.2](https://youtu.be/i9CU4CuHADQ) | Avoided: no mutable global |
| "Every function must now write an audit trail": changing signatures by hand | [3.2](https://youtu.be/i9CU4CuHADQ) | Partly: `pynkie trace` and failure traces (ADR 0014) cover debugging; a real audit record from pure code still changes types |
| Partial functions and thrown exceptions | [2.1](https://youtu.be/O2lZkr-aAqk), [10.1](https://youtu.be/gHiyzctYqZ0) | Mostly: `Option`, `Result`, failure cases; crashes remain untyped (ADR 0006) |
| Sum types are clumsy or missing in mainstream languages (Java takes a class hierarchy) | [Lambda World](https://youtu.be/V10hzjgoklA), [Strange Loop](https://youtu.be/gui_SE8rJUM) | Avoided (ADR 0003) |
| Lazy `bottom` inhabits every type and complicates the model | [1.2](https://youtu.be/p54Hd7AmVFU) | Partly: strict (ADR 0002), but crash and non-termination remain (see idea 2) |
| Fully point-free code is hard to read | [10.1](https://youtu.be/gHiyzctYqZ0) | Partly: `<-` gives named steps; holes (`_`) invite some point-free style, which a formatter or lint could leave alone |
| Mathematical words and notation frighten programmers | [Strange Loop](https://youtu.be/gui_SE8rJUM), [ScalaIO](https://youtu.be/JH_Ou17_zyU) | Mostly: `Mappable`, `Seq`, `Eq` (ADR 0029). `Additive` and "instance" still need plain guide text |
| Good ideas take 25 to 45 years to reach industry | [Strange Loop](https://youtu.be/IOiZatlZtGU) | Not a language fix; argues for familiar spellings, which ADRs 0004 and 0029 do |

## Opportunities

- **"Proved for all inputs" in an ordinary test runner** (idea 4). The talks give the arithmetic; none
  mentions a tool using it for testing. I did not survey existing tools.
- **Value counts as a design aid.** `pynkie` could say a state type has 12 values of which the program
  constructs 5, pointing at a sum type that makes the other 7 unrepresentable. Same computation as
  idea 4.
- **Typed protocols between workers, services or client and server.** Wadler presents session types,
  matching linear logic, as the likely principled account of concurrency and distribution, and still
  research ([Strange Loop](https://youtu.be/IOiZatlZtGU)). Pynkie's services and higher-kinded types
  could host a library that encodes protocol state in phantom types, with a runtime check for reusing
  a spent channel since there is no linearity. A later `use once` check could then make it static.
- **Derive one side from the other.** Products and sums are the same diagram with arrows reversed, and
  Wadler says some advanced OCaml compilers exploit this to derive sum compilation from products
  ([Strange Loop](https://youtu.be/gui_SE8rJUM); caption claim, unchecked). For users: derive a
  `fold` (one function per case) from any sum type through ADR 0003's deriving, which is the record
  that handles it.
- **Free properties from generic signatures.** A question in Wadler's talk ties sums to fold, and
  Milewski says naturality comes automatically from parametric polymorphism
  ([10.1](https://youtu.be/gHiyzctYqZ0)). With no `any` and no type inspection, the test runner could
  offer properties such as "map then this = this then map" for a pasted signature. It holds only while
  crashes and trust-pure foreign functions behave.

## Disagreements

- **Discovered or shaped by our heads.** Wadler: lambda calculus and logic were discovered, use
  discovered languages ([Strange Loop](https://youtu.be/IOiZatlZtGU)). Milewski: composability may be
  a property of our brains rather than nature; category theory is about how we reason
  ([1.1](https://youtu.be/I8LbkfSSR58)). Both treat composition as the practical payoff.
- **Which monad definition to teach.** Composition of effectful functions is the meaning, `bind` is
  what Haskell chose, mathematicians prefer `join`/`return`, and Milewski calls the composition-only
  form hard to read in practice ([10.1](https://youtu.be/gHiyzctYqZ0)). For Pynkie: explain by
  composition, write with `<-`, implement `bind`.
- **Imperative thinking.** Milewski calls it a habit taught to children that must be unlearned
  ([ScalaIO](https://youtu.be/JH_Ou17_zyU)), and elsewhere says imperative style is fine when
  controlled, which is what monads give ([10.1](https://youtu.be/gHiyzctYqZ0)).
- No speaker disputes another directly.

## Talks read

- [Category Theory 1.1: Motivation and Philosophy](https://youtu.be/I8LbkfSSR58), Milewski: composability and why OOP abstracts the wrong things; second half physics and epistemology, off-topic.
- [1.2: What is a category?](https://youtu.be/p54Hd7AmVFU), Milewski: definitions and laws; mostly off-topic.
- [2.1: Functions, epimorphisms](https://youtu.be/O2lZkr-aAqk), Milewski: purity as "can be memoised", isomorphism; mostly off-topic. (`Test.checkPure`, ADR 0037, already tests the call-twice part.)
- [3.1: Orders, monoids](https://youtu.be/aZjhqkD6k6w), Milewski: monoid as one-object category, strings as non-commutative monoid; mostly off-topic.
- [3.2: Kleisli category](https://youtu.be/i9CU4CuHADQ), Milewski: audit-log requirement leading to effectful composition.
- [10.1: Monads](https://youtu.be/gHiyzctYqZ0), Milewski: composition, `bind`, `join`, maybe and state; the last part on laws in natural-transformation form is off-topic.
- [Propositions as Types](https://youtu.be/IOiZatlZtGU), Wadler: logic and programs correspond; termination, session types.
- [Categories for the Working Hacker (Strange Loop)](https://youtu.be/gui_SE8rJUM), Wadler: products, sums, duality, type arithmetic.
- [Category Theory for the Working Hacker (Lambda World)](https://youtu.be/V10hzjgoklA), Wadler: same ground, plus strictness limits on the laws and lambda as adjoint.
- [A Crash Course in Category Theory (ScalaIO FR)](https://youtu.be/JH_Ou17_zyU), Milewski: void, unit, sums, products, functors, currying, Yoneda (Yoneda part off-topic).
