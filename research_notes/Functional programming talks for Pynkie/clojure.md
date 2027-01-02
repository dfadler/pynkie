# Clojure lane: Rich Hickey talks mined for Pynkie

All seven talks in the batch have one speaker, Rich Hickey. Read from auto-captions, so names and numbers marked "(unsure)" need checking. "Check" below marks something I infer about Pynkie that the ADRs I searched did not settle.

Link keys:
[MN] https://youtu.be/YR5WdGrpoug (Maybe Not)
[DCP] https://youtu.be/QCwqnjxqfmY (Design, Composition, and Performance)
[SME] https://youtu.be/LKtk3HCgTa8 (Simple Made Easy)
[HDD] https://youtu.be/f84n5oFoZBc (Hammock Driven Development)
[SM] https://youtu.be/rI8tNMsozo0 (Simplicity Matters)
[EP] https://youtu.be/2V1FtfBDsLU (Effective Programs)
[LoS] https://youtu.be/ROor6_NGIWU (The Language of the System)

## 1. Ideas

### Records and information (the largest gap this lane found)

1. **Let records grow, by a form separate from `with`.** Request pipelines add fields stage by stage, and merging and picking subsets is how information programs work [EP], [MN]. ADR 0008 makes `with` refuse new fields, to catch typos, and I found no other add, merge or pick form (check). Keep `with` as it is and add `extend`/`merge` (adding an existing field is an error) and `pick`. This keeps the typo check and removes the need to restate every field. Touches ADR 0008, 0003, 0019 (sorted layout is kept).
2. **Make "unknown fields pass through" a stated guarantee.** A stage that reads three fields should forward the rest untouched [MN], [EP]. ADR 0003's "any record with these fields" should also say the result type keeps the caller's extra fields. The same rule is needed at the JavaScript boundary check and in JSON decoding: never strip what was not declared. Offer a `Decoded<T>` that holds the typed value plus the raw object, so a proxy can re-encode without loss. Strict decoding stays available. Touches ADR 0003, 0005, 0023; JSON is undecided (ADR 0029).
3. **Shapes and selections.** `Option` inside a shared record type forces one answer for every use; optionality depends on context, and nested context most of all [MN]. Pynkie could let one declared shape be narrowed per use: `User.select({ id, address: { zip } })`, a derived type in which the picked fields are required, through nesting and list elements. Row-typed parameters already cover the flat case; nesting and "name this subset of the shape" are the new parts. It also feeds generators and JSON decoders. Touches ADR 0003, 0025.
4. **Present versus known.** "Is a string" and "do we know it" are separate questions [MN], [EP]. Beside `Option<T>` fields, consider a sparse view of a record (`Partial<User>`-like, derived) for patches, forms and wire data, where a missing key stays missing and is not written as `None`. Check how `None` is encoded to JSON before fixing this: missing key, `null`, or tagged object. Touches ADR 0019, 0029.
5. **Field names as values.** Keys that can be passed around, listed and used as lookups are what make generic data code possible [MN], [EP], [SME]. ADR 0008 gives `_.total` as a getter. Extend derivation so a record's field set is an enumerable typed value (key, getter, setter), usable for diffing, form building, column mapping. ADR 0003 already promises a generic type description; make it usable by ordinary code, not only instance authors.

### Compatibility

6. **Teach the publish-time diff about variance.** Accepting more and promising more should both be compatible changes [MN]. In Pynkie, changing a parameter from `T` to `Option<T>`, or a result from `Option<T>` to `T`, breaks callers at the type level. ADR 0005 already diffs exports. Have it classify these as "safe in meaning, breaking in type" and emit a codemod that rewrites callers (wrap in `Some`, drop the match). Also classify narrowing a failure set as compatible and growing one as breaking for closed handlers. Touches ADR 0005, 0006, 0011.
7. **A new record field should not break everyone.** Adding information should touch only producer and consumer [EP]. Check what breaks today: record literals building an exported type, and exported signatures that name a closed record. The diff should report the count and offer a default-filling codemod. Touches ADR 0005, 0017.

### Positional meaning

8. **Flag positional ambiguity.** Argument lists and positional product types stop being readable at about five to seven slots [EP], [SM]. Pynkie has fixed arity (ADR 0018). Add a diagnostic with an applicable fix when an exported function or sum-type case has two or more parameters of the same type (`resize(Int, Int)`): take a record. The compiler can then remove the allocation at known call sites, so the safer spelling costs nothing. Agents swap same-typed arguments silently (my inference, not from the talk). Touches ADR 0007, 0018.

### Debugging and operations

9. **Replay for production failures.** The hardest part of a field bug is rebuilding the client's state [SME]. ADR 0007 records effects in development builds. Offer an opt-in release recorder: a ring buffer of the last N effect results, redaction declared per service, written out on crash. This answers his complaint directly, and no mainstream JavaScript stack does it well for typed code (unverified). Touches ADR 0007, 0014.
10. **Let a service cross a wire.** Systems need interfaces that name what a dependency does, so another storage or queue can be plugged in; he says the system level has no good way to state this [LoS]. A Pynkie `service` is that interface inside a program. Derive from one declaration: an HTTP client, a server adapter, a machine-readable description and a fake. Methods whose types are plain data qualify. Network failure must appear as a typed failure case on the remote provider, never hidden, and because partial failure is normal [LoS], the derived client needs timeout, retry and an idempotency key. The local provider pays none of it. Touches ADR 0006, 0014, 0028, 0038.
11. **Idempotency in the type or declaration.** Retrying is only safe if the request can be repeated [LoS]. A service method marked `idempotent` could be the only kind a `retry` combinator accepts without an explicit override. Touches ADR 0006, 0014.
12. **A queue in the standard library.** Direct calls fix who and when; a queue separates them [SME], [SM], [LoS]. I found scoped child tasks (ADR 0006) but no channel or queue (check). Provide a bounded `Queue` with explicit backpressure, and make the same interface a service so a durable broker can replace it.
13. **Values with names, few references.** Large systems need immutable values addressed by opaque ids, and a small number of named refs updated by compare-and-set [LoS]. Give `Ref` (ADR 0006) a versioned `compareAndSet` whose interface a remote store (ZooKeeper-like, DynamoDB-like) can implement, plus a content-hash or UUID id type for stored values. The same program then runs in memory or distributed.

### Queries and wire data

14. **Programmatic interface first for SQL and shell.** String-only human interfaces force programs to build strings [DCP], [LoS]. Interpolation in Pynkie converts to text (ADR 0017). Add a way for a library to receive the literal parts and typed values separately (a typed tagged template under a Pynkie spelling), so SQL and shell are injection-safe data. Touches ADR 0017.

## 2. Pain points reported, and where Pynkie stands

| Pain | Source | Pynkie |
|---|---|---|
| Null references | [MN] | Avoided: no `null`, boundary checks (0003, 0005). |
| `Option` turns an easing or strengthening into a breaking change | [MN] | Not avoided. Idea 6. |
| One record type per context; types multiply and code stops being shared | [MN], [EP] | Partly: structural rows. Ideas 1, 3. |
| Class or type per scrap of data; no generic manipulation | [SM], [EP] | Partly: records are plain objects; no merge/pick. Ideas 1, 5. |
| Positional arguments and product types | [SM], [EP] | Records exist; arity positional. Idea 8. |
| Mutable state mixes value and time | [SME] | Avoided: immutability, explicit refs. |
| Direct call chains fix order, place and time | [SME], [SM] | Services fix "who"; "when" open. Idea 12. |
| Exhaustive matches scattered over hundreds of places couple the program | [EP], [SME] | By design exhaustive. Solve with type classes for open cases and a codemod that adds arms; do not drop the check. |
| "Passed the type checker and the tests" bugs | [SME] | Partly: property tests (0025), replay (0007). Idea 9. |
| Types say little: `reverse : List a -> List a` | [MN], [EP] | Partly: property tests can state behaviour. See opportunity 2. |
| Schema out of band; dates-in-JSON-by-convention | [LoS] | Boundary checks help; JSON encoding undecided. Derived codecs should emit a schema and fix a date encoding. |
| Partial failure treated as an edge case | [LoS] | Typed failures help; no retry/timeout convention yet. Idea 10. |
| Thread pools and memory budgets chosen per library do not compose | [SME] | Not addressed. A concurrency-limit service set by the application would put the policy in one place. |
| Tool fixes are all benefits, no trade-offs stated | [DCP], [HDD] | Pynkie's ADRs list rejected options. Keep doing so. |
| Puzzle-like type systems consume attention | [EP] | Risk with higher-kinded classes and rows. ADR 0003 already requires plain errors and concrete names. |
| Dependency "hairballs" that are quick to install, costly later | [SM] | Partly: trust markers are listed. A report of each dependency's services would show what it can touch. |

## 3. Opportunities

1. **The typed language that is good at information.** His sharpest claim is that static languages handle sparse, open, accumulating data badly [EP]. Most of that is a feature list, not a law: open rows, extend/merge/pick, field names as values, context selections, lossless decoding (ideas 1-5). Pynkie already has the base, structural rows. This is the most direct answer to the best argument against Pynkie's design.
2. **Specifications relative to the input, a la carte.** He wants to say "returns items from the input" and more, partially, and have it tested [MN], [EP]. Pynkie could attach optional `law`/`ensures` clauses to a signature that become property tests with derived generators, and show them on hover and in the agent query. No proof needed. Touches ADR 0025, 0032.
3. **One interface from function to network.** He reports that a system service has no shared interface, so a replacement must imitate another vendor's wire protocol [LoS]. Idea 10.
4. **Globally named attributes.** He wants meaning attached to a namespaced attribute, not to its container, so data from two sources merges [EP], [MN]. Pynkie already names services by package and module (0019). Optional `attribute` declarations (a branded, documented, validated field type shared across records) would carry units and validation with the field into JSON schemas.
5. **Problem statement in the repo.** Most large defects are misconceptions that no checker catches [HDD], [EP]. Out of language scope; at most the guide for agents could ask for a stated problem. Low priority.

**Check the prototype programs.** He separates compilers, which define their own world, from long-running programs with databases, wires and irregular data [EP]. Pynkie's examples should include an acceptance program of the second kind: parse partial JSON, enrich it in stages, forward unknown fields, write to a store, survive a timeout. It would exercise ideas 1-4 and 10 before they are fixed.

**Agents and effort.** He argues tools should suit skilled players, not first-day users [DCP], and defines simple as unentangled, distinct from familiar [SME], [SM]. This is a counterweight to "the TypeScript writer's guess": where a familiar spelling also overloads meaning (his parentheses example), prefer the unambiguous one and let the error message teach.

## 4. Disagreements

Only one speaker, so these are with positions he cites, or across his talks.

- **Types and maintenance.** He quotes Simon Peyton Jones (captions garble the name) that maintenance is static typing's biggest benefit, and rejects it: the checker finds the 500 match sites, but a better design would not have had them [EP].
- **`Maybe` versus union types.** He rejects `Maybe`/`Either` in favour of union and nullable types (Kotlin, Dotty) [MN]. Pynkie chose the opposite (ADR 0003, 0008) for inference; idea 6 recovers most of what he wants.
- **Open versus closed.** Maps stay open and he refuses closed checks [MN]. Pynkie refuses unknown fields in `with` (0008). Ideas 1-2 can give both.
- **Pattern matching** is listed as complecting [SME], [SM]; ML-family practice and ADR 0003 treat exhaustiveness as a strength.
- **Erlang.** He praises one model for program and system, then argues nobody can impose one language on everyone, so cross-language service interfaces are needed [LoS]. Relevant to how far Pynkie's services should reach (idea 10).
- **Tests.** "Guardrail programming": tests do not replace reasoning [SME]. He still wants generated tests from specs [MN], [DCP].

## 5. Talks read

- [Maybe Not](https://youtu.be/YR5WdGrpoug): optionality, unions, shape versus selection. Highly relevant.
- [Design, Composition, and Performance](https://youtu.be/QCwqnjxqfmY): design as taking apart; instruments analogy. Mostly off-topic; machine interface and learner points used.
- [Simple Made Easy](https://youtu.be/LKtk3HCgTa8): simple versus easy; state, order, coupling. Relevant.
- [Hammock Driven Development](https://youtu.be/f84n5oFoZBc): problem solving process. Off-topic apart from the misconception point.
- [Simplicity Matters (RailsConf 2012)](https://youtu.be/rI8tNMsozo0): shorter Simple Made Easy, with order and information-wrapping examples. Relevant.
- [Effective Programs](https://youtu.be/2V1FtfBDsLU): information-heavy programs and the case against static types. Highly relevant.
- [The Language of the System](https://youtu.be/ROor6_NGIWU): wire formats, names, queues, refs, partial failure, service interfaces. Highly relevant.

Caption corrections used: "Eden" is EDN, "de Tomic" is Datomic, "J clouds" is jclouds, "wisdom" is probably WSDL (unsure). A distributed-failure paper he recommends in [LoS] is not named in the captions.
