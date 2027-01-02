# Functional programming talks for Pynkie

A synthesis of [23 notes](../research_notes/Functional%20programming%20talks%20for%20Pynkie/) on 177 conference talks and videos. The [report on books](./Functional%20programming%20sources%20for%20Pynkie.md) covers hiding constructors, `&&` short-circuiting, initialisation order, `Lazy`, queues and parallel failure order; only what the talks add is repeated here.

Nothing here proposes cutting a feature. The designs are proposals; none is built or prototyped.

## Claims this report rests on

ADR claims were checked against `docs/adr/` and `GLOSSARY.md`. "Absent" means a keyword search plus a read of the related ADRs. ADRs 0030, 0031, 0034 and 0035 are **not on `main`**: they are open PRs [103](https://github.com/dfadler/pynkie/pull/103), [104](https://github.com/dfadler/pynkie/pull/104), [115](https://github.com/dfadler/pynkie/pull/115) and [116](https://github.com/dfadler/pynkie/pull/116), read from their branches, although merged ADRs already cite 0031 and 0035.

| claim | source | status |
|---|---|---|
| `Additive` promises associativity, and `Float` joins the numeric ladder | ADR 0029 | verified |
| Float addition is not associative | `node -e`: `(0.1+0.2)+0.3` differs from `0.1+(0.2+0.3)` | verified |
| A shrink edit is kept if it "still fails and is smaller", with no rule that it is the same failure | ADR 0025 | verified |
| Enumeration takes the first half of a property's cases, shortest record first | ADRs 0036, 0033 | verified |
| The budget is 100 cases and the default seed is random | ADR 0035 (open PR) | verified in the branch |
| `Test.cover` fails a run when a share is under a fixed percentage | ADR 0033 | verified |
| Short command sequences mostly cannot find multi-step bugs | [Hughes](https://youtu.be/hXnS_Xjwk2Y), captions | unverified |
| A task stops only between steps; no ADR passes an `AbortSignal` in or out | ADRs 0006, 0019, 0028; search | verified |
| No ADR says how a `pub` type hides its cases, yet ADR 0033 speaks of "a type whose cases are private" | ADRs 0011, 0032, 0033 | verified |
| `trust pure` is tested by calling twice and comparing results; lists go out to JavaScript uncopied | ADRs 0037, 0021 | verified |
| An incoming list is copied, so a caller does not get the same array reference back | ADR 0021 | verified |
| No ADR decides concurrency combinators, streams or queues, fusion, lint rules, mutation testing or install scripts | search | verified as absent |
| A dependency may hold foreign code only if `pynkie.toml` lists it | ADR 0024 | verified |
| No ADR says whether publishing enforces the version number | errors note | **contradicted**: ADR 0005 refuses an understated version |
| No ADR runs documentation examples | errors and adoption notes | **contradicted**: ADR 0040 runs every `@example` |
| Without a typed interface format, cross-package inlining is never free | Haskell note | **contradicted**: applications compile dependencies from source (ADRs 0005, 0019) |
| No ADR names a state cell | adoption note | **contradicted** in part: ADR 0006 has a reference created by an effect; its operations are undecided |
| Nothing checks foreign declarations before first call | laziness and PureScript notes | **contradicted** in part: `pynkie ts check` compares them with `.d.ts` (ADR 0037) |
| A checked `divide` may be missing | design note | **contradicted**: ADR 0012 has it |
| ADR 0025 is a draft; no command runs the test on a given line | OCaml and tooling notes | **contradicted**: accepted; ADR 0036 has `<file>:<line>` |
| What speakers said and measured | auto-captions, one reader | unverified |

## Possible defects in existing ADRs

1. **`Additive` and floats (0029).** Code may not reorder, but it may regroup, and regrouping changes float results. With checked `Int` (0012), grouping also decides whether a sum crashes. Keep the instance; say what the promise means, say the compiler and library never regroup, and require an exact-associativity marker class for parallel or incremental sums. [Wlaschin](https://youtu.be/srQt1NAHYC0), [Milewski](https://youtu.be/p54Hd7AmVFU).
2. **Shrinking can end on another bug (0025).** Keep an edit only if it ends in the same failure case or crash site. Record other failures found on the way, and the unshrunk input. [MacIver](https://youtu.be/9xFROkdiB9U).
3. **`Test.cover` can be flaky (0033, 0035).** With a random seed, a share near the threshold passes on one run and fails on the next. Use a sequential statistical test under a counted budget ([Hughes](https://youtu.be/NcJOiQlzlXQ)). Also (inference) the enumerated half is all small inputs, which skews shares.
4. **Half the cases go to the smallest inputs (0036).** Enumerate when a bounded probe shows the generator is finite; otherwise interleave a few small cases and ramp sizes, with a long tail for command sequences. The exhaustive report stays. [Hughes](https://youtu.be/hXnS_Xjwk2Y).
5. **Private cases are assumed but never declared (0033).** Decide the spelling, then close the back doors in the book report's table. Four lanes add: derived generators and decoders must go through the checking function ([Feldman](https://youtu.be/IcgmSRJHu_8), [Wlaschin](https://youtu.be/Up7LcbGZFuo)).
6. **A timeout cannot end a hung foreign call (0006, 0028).** Add a foreign clause naming where the `AbortSignal` goes; the binding generator can write it from `signal?: AbortSignal`. Give exported effects `run({ signal })`. Say how a late-arriving handle is closed. [HRT](https://youtu.be/aPqMQ7SXSiw), [Langton](https://youtu.be/-mL7VVvkLGM). Related: a long pure loop blocks timers, so the runtime needs a step budget that yields (inference).
7. **`modelRun` cannot model two allowed outcomes (0033).** `next(cmd, model)` never sees what happened. Pass it the result, or return the allowed models; add an `invariant` field. [Lamport](https://youtu.be/-4Yp3j_jk8Q).
8. **`checkPure` misses argument mutation (0037).** Snapshot each argument and compare after the call. [Olsen](https://youtu.be/AbCWHZljhkM).

Smaller: a record that fails then passes is not shrunk (0033); a counted `--shrink-repeat` would handle races. No ADR says how `Gen.int` spreads values; bias toward range ends and repeats ([Hughes](https://youtu.be/NcJOiQlzlXQ)). The `&&` defect the book report raised has a fix in open PR [113](https://github.com/dfadler/pynkie/pull/113).

## Decisions no ADR makes

Ranked by the number of lanes that raised them. A lane is one reader, and often the link to Pynkie is the reader's inference, not a speaker's claim.

| # | decision | lanes | proposal |
|---|---|---|---|
| 1 | Concurrency combinators | 8: concurrency, effects, Scala, TS, design, data, F#, others | `all`, `race`, `timeout`, a required limit on traversal, fail-fast and supervising scopes told apart by types ([HRT](https://youtu.be/aPqMQ7SXSiw), [Rosien](https://youtu.be/9TR--8gAcZ8)) |
| 2 | Streams and queues | 7: Clojure, design, data, laziness, Scala, TS, domain | One pull-based `Stream` with scoped cleanup and Web Streams interop; a bounded `Queue` that a broker can replace ([Hickey](https://youtu.be/ROor6_NGIWU), [Adam](https://youtu.be/r8afw5e2Pzo)) |
| 3 | What a change or upgrade can now reach | 7: AI, design, others, Elm, OCaml, effects, tooling | One command diffing services, failures, trust markers and foreign bindings between commits or versions. ADR 0024's `foreign` list is the start ([Feldman](https://youtu.be/3n17wHe5wEw)) |
| 4 | Hiding a type's cases | 6: domain, Elm, F#, PureScript, types, Scala | Defect 5 |
| 5 | Why code was not optimised | 6: adoption, OCaml, performance, Haskell, types, tooling | State the rewrites as promises; `pynkie query` says which applied and which line blocked one; tests can assert "one pass" ([Feldman](https://youtu.be/vzfy4EKwG_Y), [He](https://youtu.be/139UPjoq7Kw)) |
| 6 | `Dict`, `Set`, persistent vector | 6: data, design, performance, TS, OCaml, adoption | Decide iteration order first; export as `ReadonlyMap`; benchmark structures on JavaScript engines ([Nash](https://youtu.be/imrSQ82dYns)) |
| 7 | JSON and wire data | 5: Clojure, others, effects, errors, TS | Keep or reject unknown fields by choice, fix the `None` and date encodings, show the decoder's expected shape ([Hickey](https://youtu.be/YR5WdGrpoug)) |
| 8 | Collecting every failure | 4: domain, F#, Scala, TS | A record-shaped `all` that returns each field's failure; `Test.all` (0033) does this for tests only ([Fusco](https://youtu.be/SN_hqTn4N6Y)) |
| 9 | `_` and catch-alls that swallow new cases | 4: design, OCaml, TS, others | A report of what each covers, and an expand-the-cases fix ([Kelley](https://youtu.be/YXrb-DqsBNU)) |
| 10 | Project-defined lint rules | 4: AI, effects, Elm, errors | Rules as pure Pynkie functions over the shared tree, with stable codes ([Marminge](https://youtu.be/fJNLcpE52qg)) |
| 11 | Recordings: secrets and portability | 3: Elm, effects, errors | Redaction declared per service or type; export a run and replay it as a test. ADR 0038 names secrets as open ([Feldman](https://youtu.be/XsNk5aOpqUc)) |
| 12 | Injection-safe interpolation | 3: AI, Clojure, Scala | Let a library receive literal parts and values apart, for SQL, shell and HTML ([talk](https://youtu.be/VUZpQgNaO4s)) |
| 13 | Library upgrade codemods | 3: tooling, Clojure, Elm | A library ships its rewrite as data; `publish` asks for one on a break ([Winters](https://youtu.be/tISy7EJQPzI)) |
| 14 | Readable local accumulation | 3: effects, Scala, OCaml | A checked `local` block or named-state fold that stays pure ([Odersky](https://youtu.be/kkTFx3-duc8)) |

Raised once or twice and still worth an ADR: an empty type `Never` ([Milewski](https://youtu.be/JH_Ou17_zyU)); whether a type variable in an annotation means "for all" ([Eisenberg](https://youtu.be/b0SIWDdmRVU)); opaque foreign types for handles ([Ashton](https://youtu.be/Lkh8nNwAEHA)); never running package install scripts ([Feldman](https://youtu.be/XsNk5aOpqUc)).

## The most ambitious opportunities

1. **Deterministic simulation as a library feature.** An owned single-threaded scheduler draws interleavings into the choice record; fakes inject faults; a fake clock jumps when idle. Any Pynkie program could replay and shrink a race ([Wilson](https://youtu.be/4fFDFbi3toc)). Design it before the task API hardens.
2. **Review by authority, not by text.** "This change adds network access in `Report`." No speaker has a tool for what agent-written code can do (decision 3). Foreign code can lie, so the report must list it.
3. **Predictable performance as a checked contract** (decision 5), then **optimisation rules that are property-tested**, which GHC's author says GHC's are not ([Peyton Jones](https://youtu.be/uR_VzYxvbxg)). A middle stage type-checked after every pass (extends ADR 0009) guards agent-written compiler work.
4. **A bug report that is already a minimal test.** Record a run, export it, shrink it with `pynkie reduce --keeps <code>`, commit it ([MacIver](https://youtu.be/9xFROkdiB9U)).
5. **The typed language that is good at information.** Record extend, merge and pick beside `with`; per-use selections of a shape; lossless decoding; field names as values. This answers the strongest case in the talks against static types ([Hickey](https://youtu.be/2V1FtfBDsLU)).
6. **The compiler as the agent's guidance channel.** A package ships advice keyed to its definitions, delivered when a check sees the name used; generated skills cover dependencies too.
7. **Libraries that write their own type errors**, declared beside a signature and tested with `@expect-error` ([Hage](https://youtu.be/LuqSkWOcnSA)).
8. **Port one function and prove it agrees.** Bind the TypeScript original, run both on the same draws, and generate that test from the converter ([Feldman](https://youtu.be/gRFjOo-ZgK8)). ADR 0037 has the property shape.
9. **One service declaration to client, server, schema and fake,** with network failure as a typed case ([Hickey](https://youtu.be/ROor6_NGIWU)).
10. **A browser playground with permanent links** showing Paren, Curry and the emitted JavaScript side by side ([Godbolt](https://youtu.be/kIoZDUd5DKw)).

## Pain points

Already avoided by design (none of it built):

| pain | by |
|---|---|
| `null`, `any`, unhandled new variant (unless `_` covers it) | ADR 0003 |
| Eager promises, hidden mutation, laziness surprises | ADR 0002 |
| Invisible exceptions, hand-wired dependencies, transformer stacks | ADRs 0006, 0014 |
| Mocks that drift from the real thing | ADRs 0037, 0038 |
| Stack overflow from recursion | ADR 0013 |
| A minor release that breaks a Pynkie dependency's types | ADR 0005 |
| Install and tool sprawl, nested record updates | ADRs 0015, 0008 |

Not yet avoided:

| pain | state |
|---|---|
| Cancellation lost at the JavaScript boundary | Defect 6 |
| Copy-per-update on lists; silent loss of an optimisation | ADR 0021 warns for some shapes; decisions 5, 6 |
| A React caller's list loses identity on a round trip | Hand back the original array when unchanged |
| Injection through `${}`, secrets reaching the browser | Decision 12; a `Secret` type with no printing instance |
| Same-shaped records mixed up; swapped same-typed arguments | Wrapper types, opt-in; a diagnostic could suggest them |
| Poor type errors in rich type systems | ADR 0003 sets a test corpus; unproven until a compiler exists |
| Missing libraries and binding cost | ADR 0005's generator; coverage unmeasured |
| Slow feedback | ADR 0009 chose incremental queries; no latency budget |

## Disagreements

- **Optional values.** [Hickey](https://youtu.be/YR5WdGrpoug) rejects `Maybe` because easing a parameter breaks callers. Pynkie can classify that break in the publish diff and ship the rewrite.
- **Types against tests and inspection.** Some speakers treat types as the tests ([Doppioslash](https://youtu.be/ngWo5e-294o)); others say types miss the cooperation bugs ([Bernhardt](https://youtu.be/yTkzNHF6rMs)) or trade them for live introspection ([Deisz](https://youtu.be/oi4h30chCz8)).
- **Local mutation.** [Odersky](https://youtu.be/IugW666w-M8) wants it in tight scopes; other speakers want none. Decision 14 serves both.
- **Should one failure cancel its siblings?** HRT says yes, a server operator in the audience says no ([talk](https://youtu.be/aPqMQ7SXSiw)). Two scope kinds.
- **Reading agent code.** One side has stopped ([talk](https://youtu.be/Ghu6Od2nCuA)); others review every change ([talk](https://youtu.be/mkN4uRZYPfs)).
- **Teaching.** Never say "monad" ([Langton](https://youtu.be/-mL7VVvkLGM)) or teach it head on ([talk](https://youtu.be/b0EF0VTs9Dc)); recipes or exploration ([Sperber](https://youtu.be/iV9UMNOTvN0)).
- **Optimiser ambition.** Match C++ ([Feldman](https://youtu.be/vzfy4EKwG_Y)) or keep code generation simple and predictable ([Yorsh](https://youtu.be/UZhjIYwwObE)).

## Coverage limits

- **177 of 1,231 transcripts were read,** about one in seven. Absence of a topic here means little.
- **Auto-captions.** Names, numbers and some quoted terms may be wrong; no figure was checked against a paper.
- **One reader per lane,** with no second read. This report was written from the notes; no transcript was reopened.
- **Lane ranks are rough:** lanes share speakers (Feldman, Hickey, Wlaschin appear in several).
- **Off-topic talks, about 40 of 177** (counted from each note's "off-topic" and "mostly off-topic" labels): Haskell 4 of 5, laziness 4; AI, errors, OCaml, theory, TypeScript and types 3 each; Clojure, concurrency, performance and Scala 2 each; adoption, data, design, Elm, others and tooling 1 each; domain, effects, F#, PureScript and testing 0. The Haskell lane needs a new batch, and the AI and tooling talks are not about functional programming.

## Outcomes

Routed from the backlog by one agent per report group; see `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| Additive promises associativity while Float joins it; regrouping floats changes results. Define promise; forbid regrouping. | defect | #159 |
| Fixed-percentage Test.cover with random seed can pass then fail; needs statistical or counted rule. | defect | #160 |
| Shrinker keeps any still-failing edit, so may end on another bug; require same failure, record others. | ticket | #168 |
| Half of cases enumerate smallest inputs; propose probe for finiteness, interleave and ramp sizes, long tails. | ticket | #169 |
| No ADR says how Gen.int spreads values; bias to range ends and repeats. | ticket | #170 |
| Type with private cases assumed by ADR 0033 but no spelling; derived generators and decoders must use checking function. | decided | #140 |
| Timeout cannot end hung foreign call; add signal clause naming AbortSignal. | decided | ADR 0042 |
| Exported effects should accept run({ signal }) from JavaScript callers. | fog | #2 |
| Say how a handle arriving after its task stopped is closed. | fog | #2 |
| Long pure loop blocks timers; runtime needs yielding step budget. | decided | ADR 0042 |
| modelRun next never sees the result; allow multiple allowed outcomes and an invariant field. | fog | #2 |
| checkPure misses argument mutation; snapshot arguments and compare after call. | ticket | #171 |
| Fail-then-pass record is not shrunk; counted --shrink-repeat would handle races. | fog | #2 |
| && and \|\| must short-circuit. | decided | ADR 0029 |
| all, race, timeout, limited traversal, fail-fast versus supervising scopes. | decided | ADR 0042 |
| One pull-based Stream with scoped cleanup and Web Streams interop; bounded replaceable Queue. | fog | #2 |
| Command diffing services, failures, trust markers and foreign bindings between versions; review by authority. | fog | #2 |
| State rewrites as promises; pynkie query says which applied or blocked; tests assert one pass. | fog | #2 |
| Dict, Set, persistent vector: decide iteration order, export ReadonlyMap, benchmark. | fog | #2 |
| Unknown-field choice, None and date encodings, decoder shows expected shape. | fog | #2 |
| Record-shaped all returning each field's failure. | fog | #2 |
| Report what each _ covers and offer an expand-the-cases fix. | fog | #2 |
| Project lint rules as pure Pynkie functions over the shared tree with stable codes. | fog | #2 |
| Redaction per service or type; export a run and replay as test. | fog | #2 |
| Library receives literal parts and values separately for SQL, shell, HTML. | decided | #139 |
| Library ships rewrite as data; publish asks for one on a break. | fog | #2 |
| Checked local block or named-state fold that stays pure. | fog | #2 |
| Add an empty type Never. | fog | #2 |
| Decide whether a type variable in an annotation means for all. | ticket | #172 |
| Opaque foreign types for handles. | fog | #2 |
| Never run package install scripts. | fog | #2 |
| Owned scheduler draws interleavings, fakes inject faults, fake clock jumps; replay and shrink races. | fog | #2 |
| Optimisation rules property-tested; middle stage type-checked after every pass. | fog | #2 |
| Export recorded run, shrink with pynkie reduce --keeps code, commit it. | fog | #2 |
| Record extend, merge, pick, per-use selections, lossless decoding, field names as values. | fog | #2 |
| Packages ship advice keyed to definitions; agent skills cover dependencies. | fog | #2 |
| Libraries declare own type errors beside signatures, tested with @expect-error. | fog | #2 |
| Converter generates agreement test between TypeScript original and Pynkie port. | fog | #2 |
| One service declaration yields client, server, schema and fake; network failure typed. | fog | #2 |
| Playground with permanent links showing Paren, Curry and emitted JavaScript. | decided | #126 |
| Hand back original array when unchanged so React callers keep identity. | fog | #2 |
| Secret type with no printing instance to keep secrets out of browser and output. | fog | #2 |
| Diagnostic suggests wrapper types for same-shaped records or swapped arguments. | fog | #2 |
| Measure binding generator coverage of real libraries. | fog | #2 |
| No latency budget for feedback. | fog | #2 |
| Publish diff classifies easing a parameter to Option as break and ships rewrite. | fog | #2 |
| Reference cell operations are undecided; fakes need state inside an effect. | ticket | #173 |
