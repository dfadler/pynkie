# F# lane: six Scott Wlaschin talks (NDC), read for Pynkie

Source is YouTube auto-captions, so wording, names and numbers may be mis-heard. Links:
[toolkit](https://youtu.be/Nrp_LZ-XGsY), [domain](https://youtu.be/Up7LcbGZFuo),
[core/shell](https://youtu.be/P1vES9AgfC4), [pipeline](https://youtu.be/ipceTuJlw-M),
[F# for C#](https://youtu.be/KPa8Yw_Navk), [testing](https://youtu.be/IYzDFHx6QPY).

"Not found" below means a grep of docs/adr (and, for library names, the option table on
`prototype/core-library-names-options`) found nothing. It is not proof of absence.

## Ideas

### Testing

1. **Treat the coding agent as the "enterprise developer from hell".** The talk's villain makes each
   example test pass by hard-coding its inputs; random inputs and several combined properties defeat it
   ([testing](https://youtu.be/IYzDFHx6QPY)). An agent told to make tests green is the same adversary.
   - `pynkie test` could flag an implementation that branches on literals equal to a test's example inputs and outputs.
   - A built-in mutation pass could show which wrong bodies still pass: swap the operator, return a constant, return empty.
   - A person could pin properties that the agent may run but not edit, with a fresh seed each time.
   - ADRs 0007, 0025, 0038, 0039.
2. **Ship the property patterns as functions, not as advice.** The talk says people stall on "what property?"
   and lists: two paths same result, there-and-back, invariant under transform, idempotence, easy to verify,
   reference oracle, model, metamorphic ([testing](https://youtu.be/IYzDFHx6QPY)).
   `Test.roundtrip(gen, encode, decode)`, `Test.idempotent`, `Test.commutes`, `Test.agrees(gen, reference, candidate)`.
   An agent can pick from a closed list far better than it can invent. ADR 0025 leaves property writing open.
3. **Make `Test.agrees` the porting tool.** The legacy system serves as the oracle for its replacement
   ([testing](https://youtu.be/IYzDFHx6QPY)). For a TypeScript team: bind the old function as foreign code,
   port it, compare on derived inputs. The TypeScript converter could emit this test with every conversion.
   ADRs 0015 (converter), 0037.
4. **Concurrency in command sequences.** The airline database bug needed three clients and open, close, open;
   shrinking made it readable ([testing](https://youtu.be/IYzDFHx6QPY), credited there to John Hughes; library details unsure).
   ADR 0025 has sequential command sequences and leaves the model API open. Design it for parallel clients with
   a controlled scheduler from the start, since fakes and services already give the seam. ADRs 0025, 0038.

### Decisions as data, and effects

5. **A "pure core" view over effect types.** The review checklist is mechanical: no async, no catch, no throw in
   domain code ([core/shell](https://youtu.be/P1vES9AgfC4)). Pynkie's types already carry this.
   `pynkie query` could list functions that compute a lot and also need services, which are candidates to split
   into decide and act. An editor or agent would get a design signal no TypeScript tool can give. ADRs 0006, 0007, 0015.
6. **Make the decision testable without writing a fake.** The speaker's point: asserting on a returned decision
   beats mocking an interface and checking what was called ([core/shell](https://youtu.be/P1vES9AgfC4)).
   Pynkie's fakes (ADR 0038) should not become the default path. The docs and diagnostics corpus should teach
   "return a sum type, match in the shell" first.
7. **Batching without inspectable effects.** His fifth dependency style builds instructions and interprets them,
   so reads and writes can be merged; he names Twitter's Stitch and Facebook's Haxl, and calls it heavy
   ([core/shell](https://youtu.be/P1vES9AgfC4)). Pynkie's effects compile to closures (ADR 0005), so a program
   cannot rewrite them. A library "request" type plus a resolver service could give N+1 batching without it.
   It needs an explicit parallel combinator, because ADR 0025 notes that one lawful sequencing class rules out
   an applicative that disagrees with bind. ADRs 0010, 0014.
8. **Narrow services automatically.** Interfaces bloat, unused methods stay for fear of breaking something, and
   test-only "delete everything" methods sit next to production calls ([core/shell](https://youtu.be/P1vES9AgfC4)).
   A declared service has the same shape. A report of service functions nobody calls, and of callers that use
   one function out of many, would push toward small services. Compiler-derived `unimplemented` (ADR 0014) already
   removes the stubbing cost, not the creep.

### Modelling

9. **Decide how a module hides a constructor.** "Verified email" works only because only the verification
   service can construct it; the same goes for length-limited strings and order quantities
   ([domain](https://youtu.be/Up7LcbGZFuo)). ADR 0011 defines `pub` for definitions; I found no ADR saying
   whether a public sum type can keep its cases private to its module. Without that, parse-once-then-trust has
   no enforcement. Proposal: `pub type Email` exports the name; a second marker exports the cases.
   JavaScript callers need the same guarantee (ADRs 0019, 0023).
10. **One-line distinct types.** Wrapping a string as `EmailAddress` or `OrderId` is the talk's main habit, and he
    says C# teams skip it because it is too much work ([domain](https://youtu.be/Up7LcbGZFuo)).
    ADR 0011 already has a wrapper type that derives every instance in one line. Make sure it covers this use
    (construct, unwrap, no arithmetic on ids: choose which instances) and erases at run time if possible.
11. **Records are structural, so lookalikes mix.** A Customer and an Order with equal fields should be a compile
    error to compare ([F# for C#](https://youtu.be/KPa8Yw_Navk)). The glossary says two records with the same fields
    and field types are the same type whatever their names. A TypeScript writer expects that, but it is a known gap:
    answer it with idea 10, plus a diagnostic when two differently named record types with identical fields are
    passed for each other. Touches GLOSSARY "Record".
12. **Constraints belong in the types that generate data.** The string-50 and positive-quantity types
    ([domain](https://youtu.be/Up7LcbGZFuo)) meet derived generators (ADR 0025): a derived generator for a wrapper
    would produce invalid values. Let a smart constructor declare its generator beside it, and make deriving refuse
    or warn for a type with hidden cases.

### Library

13. **Accumulating validation.** A form should report every bad field, not the first
    ([toolkit](https://youtu.be/Nrp_LZ-XGsY)). `<-` on `Result` stops at the first failure, and the option table
    for `Result` lists no `all`, `combine` or `traverse`. Add `Result.collect` / `Result.map2..n` returning all errors,
    or a `Validation` type that has no sequencing instance, so the one-lawful-class rule holds. Better still, a record
    builder: one line per field, all errors keyed by field name. ADRs 0010, 0021, 0029.
14. **The list-of-effects functions are missing too.** The table gives `Effect` only `map`, `flatMap`, `fromResult`,
    `fromOption`. The pyramid-of-doom and two-worlds material ([toolkit](https://youtu.be/Nrp_LZ-XGsY)) needs
    `Effect.traverse` (sequential), a parallel form, and `Result.all`. Without them agents will hand-write `loop`. ADRs 0022, 0029.
15. **`tap` beside `dbg`.** Logging is added as one more pipeline line without touching neighbours
    ([pipeline](https://youtu.be/ipceTuJlw-M)). ADR 0014 has `dbg(value)` and tracepoints; I did not find a `tap` for
    real logging in the option table. Check that `x |> dbg` works in both syntaxes, and add `Effect.tap`.
16. **Composable handlers as a showcase library.** A web app built from `request -> handled or not` pieces with a
    `choose` combinator (F# library Giraffe) ([pipeline](https://youtu.be/ipceTuJlw-M)). It suits `Effect<Option<..>>` and
    is a good test of whether Pynkie inference and errors stay readable for arrow composition. None.

## Pain points reported

| Pain | Talk | Pynkie today |
|---|---|---|
| Null passes as a valid string and crashes later | [domain](https://youtu.be/Up7LcbGZFuo) | Avoided by `Option`; the foreign boundary checks matter (0023, 0037) |
| A design does not say what is optional, linked or constrained | [domain](https://youtu.be/Up7LcbGZFuo) | Partly: sum types; hidden constructors not found (idea 9) |
| Marker interfaces and one file per subclass to express a choice; the set stays open | [domain](https://youtu.be/Up7LcbGZFuo), [F# for C#](https://youtu.be/KPa8Yw_Navk) | Avoided: declared sum types, exhaustive match (0003) |
| IO mixed into logic; void-to-void functions nobody can test | [core/shell](https://youtu.be/P1vES9AgfC4) | Effects are visible in types; nothing pushes the split (idea 5) |
| ORMs with a `save()` that has no input or output | [core/shell](https://youtu.be/P1vES9AgfC4) | Effects show it; bindings to a TS ORM would bring it back |
| Interface creep in dependency injection | [core/shell](https://youtu.be/P1vES9AgfC4) | Not avoided (idea 8) |
| DI frameworks do not help plain functions with deep call chains | [core/shell](https://youtu.be/P1vES9AgfC4) | Avoided: services inferred and merged (0006) |
| `try/catch` wrapped round all business logic | [core/shell](https://youtu.be/P1vES9AgfC4), [toolkit](https://youtu.be/Nrp_LZ-XGsY) | Avoided: typed failure cases (0006) |
| Nested null checks and callbacks | [toolkit](https://youtu.be/Nrp_LZ-XGsY) | Avoided: `<-` |
| Stops at the first validation error | [toolkit](https://youtu.be/Nrp_LZ-XGsY) | Not avoided (idea 13) |
| Jargon (functor, monad) scares people off | [toolkit](https://youtu.be/Nrp_LZ-XGsY), [domain](https://youtu.be/Up7LcbGZFuo) | Partly: the TypeScript-first names help; ADR 0029 picks class names, check `Seq`, `Mappable` in error text |
| Whether `==` is structural depends on hidden overrides; writing equals/hash is error-prone | [F# for C#](https://youtu.be/KPa8Yw_Navk) | Avoided: derived equality, one instance |
| Mutating an object already in a set loses it | [F# for C#](https://youtu.be/KPa8Yw_Navk) | Avoided: immutable values |
| Code cannot be understood without reading the callee | [F# for C#](https://youtu.be/KPa8Yw_Navk) | Mostly avoided; inferred types need a view (0020 shows them) |
| C# lacks piping and composition without helpers | [pipeline](https://youtu.be/ipceTuJlw-M), [F# for C#](https://youtu.be/KPa8Yw_Navk) | Avoided: `|>`, data-last, leading-pipe line continuation (0008) |
| Circular class dependencies | [pipeline](https://youtu.be/ipceTuJlw-M) | Partly: packages acyclic, modules in a package may cycle (0011). A lint or graph query would help |
| Agile code and separate UML drift apart | [domain](https://youtu.be/Up7LcbGZFuo) | Opportunity below |

## Opportunities

- **A domain-expert view.** He shows a page of types that a non-programmer can correct
  ([domain](https://youtu.be/Up7LcbGZFuo), [F# for C#](https://youtu.be/KPa8Yw_Navk)). User-defined views (ADR 0020)
  could render only types, cases and function signatures in plain words: "a Contact is reached by email, by post,
  or both". It would be generated from the code, so it cannot drift. An agent could put it in a PR for a product
  owner to approve. This is the most distinctive item in the batch.
- **Review a change to the model, not the text.** "Add another payment method" is a business change
  ([domain](https://youtu.be/Up7LcbGZFuo)). The publish-time API diff (ADR 0011) could also report added cases and newly
  optional fields across the whole application.
- **Adversarial-agent testing** (idea 1): no talk or tool here addresses a test author who games the tests.
- **State machines from sum types.** He names state machines as a topic he skipped
  ([domain](https://youtu.be/Up7LcbGZFuo)). Transition functions over a sum type could give a diagram view and
  generated command sequences (ADR 0025) from one source.
- **Design for clean diffs.** He praises pipelines because an added step is an added line
  ([pipeline](https://youtu.be/ipceTuJlw-M)). The formatter should keep one step per line with a leading `|>`;
  good for agent edits and review. ADRs 0008, 0015.

## Disagreements

All six talks have one speaker, so there is no debate between people. The tensions worth noting:

- **Dependencies.** He ranks rejection first, then parameterisation over interfaces, but says hard-wiring them is
  fine for scripts, ETL and exploration ([core/shell](https://youtu.be/P1vES9AgfC4)). Pynkie's services are closest
  to his interface case. Scripts need platform services to cost nothing to write.
- **Mocks.** Never mock pure code; faking IO is allowed, and integration tests cover the whole pipeline
  ([core/shell](https://youtu.be/P1vES9AgfC4)). Consistent with ADR 0038.
- **Dedicated result types.** He prefers a purpose-made decision enum with data, even hand-rolled step types
  ([pipeline](https://youtu.be/ipceTuJlw-M)), over generic `Option`/`Result`. His first pipeline FizzBuzz loses the
  3-and-7 case because the order of steps matters; he fixes it by running handlers separately and combining.
- **Examples versus properties.** Both: examples document, properties cover ([testing](https://youtu.be/IYzDFHx6QPY)).
- **Predictability versus speed.** Immutability by default, accepting that the two sometimes conflict
  ([F# for C#](https://youtu.be/KPa8Yw_Navk)).

## Talks read

- [The Functional Programmer's Toolkit](https://youtu.be/Nrp_LZ-XGsY): monoid, functor, monad, applicative with pictures; validation and error tracks.
- [Domain Modeling Made Functional](https://youtu.be/Up7LcbGZFuo): types as design; make illegal states unrepresentable.
- [Moving IO to the edges: Functional Core, Imperative Shell](https://youtu.be/P1vES9AgfC4): decisions as data; five ways to handle dependencies.
- [Pipeline-oriented programming](https://youtu.be/ipceTuJlw-M): pipelines for design, FizzBuzz, a web API.
- [F# for C# programmers](https://youtu.be/KPa8Yw_Navk): syntax, defaults, predictability; much is introductory.
- [The lazy programmer's guide to writing thousands of tests](https://youtu.be/IYzDFHx6QPY): property-based testing, shrinking, property patterns, model tests.

Unsure: the core/shell talk credits the "functional core, imperative shell" phrase to Gary Bernhardt
(caption garbled) and "dependency rejection" to Mark Seemann (caption: "Seaman").
