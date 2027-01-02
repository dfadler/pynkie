# Talks for Pynkie: errors, diagnostics and debugging

Source: auto-captions of 11 talks. Names and numbers may be mis-heard. "ADR" means a file in `docs/adr/`.
Short names used below: [Hage], [MacIver], [Siram], [Credo], [Hunter], [Linehan], [Deisz], [Sharma], [Hanhinen], [Chouza], [Cui].

[Hage]: https://youtu.be/LuqSkWOcnSA
[MacIver]: https://youtu.be/9xFROkdiB9U
[Siram]: https://youtu.be/ElHi2h9Ho6M
[Credo]: https://youtu.be/gQJPusuG0vI
[Hunter]: https://youtu.be/2tpUlDrzIkM
[Linehan]: https://youtu.be/t3N-DkMyQqg
[Deisz]: https://youtu.be/oi4h30chCz8
[Sharma]: https://youtu.be/So60QXXl-cc
[Hanhinen]: https://youtu.be/l-brxQKJnfw
[Chouza]: https://youtu.be/WaHx6n2UZJg
[Cui]: https://youtu.be/sIz_OF0109o

## Ideas

### 1. Keep shrinking on the same bug (ADR 0025)
- [MacIver] shows "slippage": reduction keeps any failing input, so it can end on a different bug from the one found.
  His float-mean test had two distinct bugs failing the same assertion; which one survived was the reducer's whim.
- ADR 0025 keeps an edit that "still fails and is smaller". It does not say the failure must match.
- Do: accept a smaller record only if it ends in the same failure case, crash kind and raise site (ADR 0019 numbers these).
  Report other failures seen on the way as extra counterexamples, each with its own record, instead of dropping them.
- Same site can still hide two bugs (his case), so also keep the first unshrunk counterexample in the structured event.

### 2. A `pynkie reduce` command (ADRs 0007, 0015, 0025; no ADR covers it)
- [MacIver]: reduction turns huge or proprietary inputs into reportable examples and test fixtures; he thinks almost nobody does it.
- The hard part he names is the hand-written "is this still interesting?" script, and getting it precise.
- Pynkie can write that script itself: "same diagnostic code", "same crash site" or "same failure case" are already stable facts.
  `pynkie reduce file.p.pnk --keeps E0412`, or `--keeps crash` for a compiler panic (exit code 3, ADR 0015).
- Validity comes free: candidates must parse, and for runtime failures must type check. No undefined behaviour to police.
- His passes: delete whole syntactic units (line deletion alone stalls), delete backwards in dependency order,
  after a success try 2, 4, 8 deletions, cache results. The syntax tree and the ADR 0025 pass runner can be shared.
- He warns that validity filtering alone finds nothing smaller; passes must also unnest (replace an expression by a subterm).
- Same command for data: shrink a JSON payload that makes a decoder or program fail, keeping private values out of reports.
- For agents: a minimal reproduction costs far less context than the original file.

### 3. Libraries write their own type error messages (ADRs 0003, 0007, 0039)
- [Hage]: a type checker only speaks the encoding; an embedded DSL should report in its own terms ("vector spaces differ").
- [Siram]: library authors know the intent, and messages get worse as type systems get more expressive unless authors can steer them.
- What Hage's GHC patch lets an author do, all worth copying as declarations beside a signature:
  - attach a message to each requirement (this argument is not a diagram; these two back ends differ);
  - order the checks, and mark independent groups so several errors are reported at once;
  - fire only when two types can never unify ("apart"), so a not-yet-known type never triggers a false message;
  - name "sibling" functions that are easily confused, and suggest the swap;
  - suggest a conversion (tuple where a vector is wanted; `String` where a text builder is wanted).
- His cost: it needs type-level programming, which is hard to write, and its own mistakes get bad errors.
  Solve it with a small declarative form, plain strings and type variables, checked by the compiler like any declaration.
- Safety rule he gets free: a custom signature may restrict but never widen the real type. Check this.
- Fit: library messages get namespaced codes, appear in the structured form, and are tested with `@expect-error` (ADR 0039).
- ADR 0003's rule that errors never mention unwritten kinds should bind library messages too.

### 4. Search for the fix automatically (ADR 0007)
- [Hage]'s sibling and conversion hints are hand-listed. Pynkie can also search: on a mismatch, try one conversion,
  wrapper or same-module sibling that makes the expression check, and offer it as an applicable edit.
- [Siram] wants holes that answer in domain terms (format string: `_` answers "try %s"). Hole reports (ADR 0007, `?name`
  per ADR 0017) could include library-supplied hints, not only expected type and fitting values.

### 5. A teaching linter (no ADR; ADR 0039 leaves warning marks open)
- [Credo]: linters feel like being shouted at. Its answer: categories (readability, design, refactoring, consistency,
  warning), a priority per issue, top few per category by default, everything under a strict flag.
- Each issue has a location you paste back to get why it matters and how to opt out.
- Consistency checks infer the project's own convention and flag only departures. Nobody has to choose a side.
  In Pynkie: failure-case name suffixes, argument order, naming of wrapper types. The formatter cannot do these.
- Pynkie already has codes and long explanations; add category and priority fields to the structured form now,
  before it freezes as a compatibility surface (ADR 0007). That costs little now and a format version later.

### 6. Debugging questions as commands (ADRs 0007, 0014)
- [Deisz] lists the questions: what can I call here, what is in scope, where is this defined, how did we get here,
  where was this value built, when did it change. Ruby answers them with hand-written introspection snippets.
- Purity removes "who mutated it". "Where was this built" remains: `pynkie trace` could filter by constructor or case
  and print the first place a value matching a pattern was made.
- He strips library frames from backtraces with a regex. Make that the runtime report's default, with a flag for all.
- He reads and edits installed gems to learn what they do. `pynkie trace` should work on dependency functions too.

### 7. Runnable examples in documentation (ADRs 0017, 0032)
- [Hunter] praises Elixir doc tests: a wrong example breaks the build.
- ADR 0017 has TSDoc comments; I saw no ADR that runs their examples. Run `@example` blocks in `pynkie test`,
  and show them in the reader's syntax. This also keeps the agent guide and library reference honest (ADR 0007).

### 8. Publish-time duties (ADR 0011)
- [Sharma]: Elm refuses to publish a package with undocumented exposed items or docs naming unexposed ones.
- [Hanhinen]: enforced docs plus enforced semantic versioning make breaking releases cheap enough to iterate on APIs.
- ADR 0011 mentions a publish-time API diff. I found no decision that it enforces the version number. Decide that, and docs.

### 9. Data shape tools from the generic type description (ADRs 0003, 0005)
- [Siram]: diffing two versions of a record (fields added, removed, retyped) matters more than serialisation speed.
  `pynkie query diff-type A B`, plus a generated migration stub with `?name` placeholders for new fields.
- He trusts sample payloads over schemas: infer one type from many samples, so a `null` in sample ten makes a field
  optional and a mixed array is reported. He says F# type providers cannot merge a list of samples (unsure; check).
- He warns reflection breaks parametricity and couples code. Pynkie's derive-on-request is the explicit unsealing
  he half-proposes; keep generic access only through deriving.

### 10. Smaller items
- [Linehan]: swapped string IDs shipped a bug; a macro now makes one-line string wrappers that force an explicit
  borrow or clone to unwrap. ADR 0011 has one-line wrappers that derive everything; add a swapped-ID case to the error corpus.
- [Hunter], [Cui]: units of measure (the NASA unit mix-up). Wrappers stop mixing but not deriving m/s from m and s.
  Opportunity if wrapper arithmetic or a units library can be made cheap; no ADR covers it.
- [Linehan]: flame graphs and benchmarks with HTML reports. ADR 0014 spans could feed a profile in a standard format.
- [Hunter]: Erlang bit-syntax pattern matching parses a binary header safely in one screen. ADR 0012 allows adding it later.
- [Chouza]: Gleam actors need one typed "subject" per message type and a "selector" to merge them. If Pynkie grows
  mailboxes or channels, design receive-from-several first. No ADR on them.

## Pain points

| pain | talk | does Pynkie avoid it? |
|---|---|---|
| Errors speak the encoding, not the library's domain | [Hage] | No. Idea 3 |
| Richer types give worse messages; people drift to untyped languages | [Hage] | Partly: corpus and rule in ADR 0003 |
| Seen an error and felt bad about yourself | [Sharma] | Partly: ADR 0007 codes and fixes; tone undecided |
| Linter output is a wall of equal complaints | [Credo] | No decision |
| Third-party static tool too hard to get working (Dialyzer) | [Credo] | Yes: one binary (ADR 0015) |
| Linter installed and configured separately (Kotlin) | [Linehan] | Formatter yes; linting undecided |
| New compiler or linter version breaks an unchanged PR in CI | [Linehan] | Partly: editions (ADR 0003); new warnings need the same gating |
| Reference held inside a "cloned" structure mutates both (Ruby) | [Linehan] | Yes: immutable values |
| Forgetting to take the lock | [Linehan] | Yes for shared mutation by design; references are effects (ADR 0006) |
| Swapped same-typed arguments | [Linehan] | Partly: wrappers, opt-in |
| `undefined method for nil`; implicit optional returns | [Deisz] | Yes: no null (ADR 0003) |
| Missed new case after extending a sum type | [Hunter] | Yes: exhaustive matching |
| try/catch guesses the future and leaves odd state | [Hunter] | Yes: typed failures, crashes per task (ADRs 0006, 0014) |
| Compiler cannot be told a constant list is non-empty | [Chouza] | Partly: explicit crash; a non-empty type would do better |
| No map literal or map patterns (Gleam) | [Chouza] | Records cover configuration; map patterns: none found |
| Failing inputs too large or confidential to report | [MacIver] | No. Idea 2 |
| Custom printer too slow, inputs shrink to garbage | [MacIver] | Shrinking designed (ADR 0025); slippage open |
| Compile times and CI caching | [Linehan], [Siram] | Aim of ADR 0009; compile-time evaluation would add risk |
| Async runtime is a second learning curve | [Linehan] | Largely: one `Effect` |

## Opportunities

- **A reducer that ships with the compiler** (idea 2). Rare because it needs a precise oracle and a syntax-aware
  reducer; Pynkie has stable codes, numbered raise sites, purity and its own parser.
- **Library-authored diagnostics as a normal feature.** [Hage] says his needed a patched compiler and heavy
  type-level tricks. A mainstream-friendly form would be new, and agents benefit most from messages that name the fix.
- **One bug-report artefact.** [Hunter] praises Elm's replayable event history. Combine ADR 0007 record/replay with
  the reducer: record a failing run, shrink the recording, commit it as a test.
- **Lints whose rules come from the codebase itself** (idea 5), with machine-readable rationale for agents.
- **Samples to types, and type-to-type diffs** (idea 9), for TypeScript back ends that live on JSON.

## Disagreements

- **Types against live introspection.** [Deisz] gladly trades compiler checks for inspecting anything anywhere;
  [Linehan] and [Hunter] want errors before running. Pynkie's answer has to be queries and tracing (idea 6).
- **Where custom diagnostics live.** [Hage] uses type-level programming; [Siram] says ordinary compile-time code is
  what makes it maintainable, while admitting it can wreck editor prediction and modularity.
- **Auto-fix.** [Credo] holds back: rewriting the tree and printing it can churn the diff. ADR 0007 wants fixes as
  edits; fixes should be minimal text edits, not reprints.
- **Tree-based reduction.** An audience member suggests it; [MacIver] says syntax-agnostic passes often do as well
  or better, while format-aware ones (C-Reduce) clearly win on their format.
- **Module order.** [Hunter] calls F#'s ban on cycles mistake-proofing; ADR 0011 allows cycles within a package.
  The benefit he wants (know what depends on what) can come from a dependency-graph query.
- **Unit tests.** [Hunter] calls them a waste next to property tests. Pynkie's pinned examples (ADR 0025) keep both.
- Unsure: [Hunter] says property testing is built into Elixir 1.6; check before repeating.

## Talks read

1. [Chouza, Getting to know actors in Gleam](https://youtu.be/WaHx6n2UZJg): typed actors and selectors; mostly off-topic.
2. [Linehan, Is Rust's learning curve worth it?](https://youtu.be/t3N-DkMyQqg): compiler errors, wrapper types, profiling.
3. [Siram, What FP can learn from static introspection](https://youtu.be/ElHi2h9Ho6M): library errors, holes, type diffs.
4. [Foehring, Credo](https://youtu.be/gQJPusuG0vI): a linter designed to teach.
5. [Yan Cui, Things you almost missed](https://youtu.be/sIz_OF0109o): language tour; mostly off-topic.
6. [Hunter, Poka-yoke via FP](https://youtu.be/2tpUlDrzIkM): mistake-proofing; mostly familiar ground.
7. [Deisz, Practical debugging](https://youtu.be/oi4h30chCz8): Ruby introspection recipes.
8. [Hage, Domain-specific type error diagnosis](https://youtu.be/LuqSkWOcnSA): custom errors in GHC.
9. [Hanhinen, Being human in the Elm community](https://youtu.be/l-brxQKJnfw): community; mostly off-topic.
10. [Sharma, Elm compiler messages](https://youtu.be/So60QXXl-cc): error categories and publish checks.
11. [MacIver, Test-case reduction](https://youtu.be/9xFROkdiB9U): reducers, slippage, validity.
