# Research triage

Approved and filed on 2027-01-01: #159 to #180, comments on #140 and #122, and 25 lines on the map (#2). Each finding was routed by one agent; "verified" means it read the ADR, not that anything was built. Per-finding rows are in [triage/](triage/).

Counts before merging duplicates: 10 defect, 15 ticket, 178 fog, 97 decided, 4 rejected.

## Defect issues to file (9)

| # | proposed change | where | source | note |
|---|---|---|---|---|
| 1 | Additive promises associativity while Float joins it; regrouping floats changes results. Define promise; forbid regrouping. | ADR 0029 | Functional programming talks for Pynkie.md | Also checked Int: grouping decides crashes. Exact-associativity marker proposed for parallel sums. |
| 2 | Fixed-percentage Test.cover with random seed can pass then fail; needs statistical or counted rule. | ADR 0033 | Functional programming talks for Pynkie.md | ADR 0035 calls every flaky-looking failure a real counterexample; false for coverage failures. |
| 3 | A callback returning Effect hands JavaScript a thunk that is never run; typed failures inside foreign callbacks lose their case. | ADR 0019, 0028 | Functional programming talks for Pynkie, second wave.md | Thunk rule read in ADRs; lost failure case inferred. Call-back marker (ADR 0013) is a different question. |
| 4 | Two major versions of one package share failure tags and service keys; handlers and provided services cross versions. | ADR 0019 | Functional programming talks for Pynkie, second wave.md | Tags are package/module, no version. No ADR found forbidding two versions; consequence not run. |
| 5 | Open annotations mean "at least", so a body edit can add services or failures under an unchanged exported signature. | ADR 0006 | Functional programming talks for Pynkie, second wave.md | ADR wording permits it; intent may be caller-side openness only. Needs clarification either way. |
| 6 | "Cleanup always runs" is false on SIGINT, SIGTERM and a never-settling wait, which also exits 0 on Node. | ADR 0006, 0042 | Functional programming talks for Pynkie, second wave.md | Ran never-settling promise on Node 26: exit 0, finally skipped. ADR 0031 leaves signals open. |
| 7 | Closures returned by exports and callbacks given to foreign code accept unchecked arguments. | ADR 0019, 0023 | Functional programming talks for Pynkie, second wave.md | 0023 covers export parameters and values returned by passed-in functions only. |
| 8 | Derivation open to user classes; yet compiler itself derives test library's Arbitrary, a capability user packages lack. | ADR 0033 | elm-lessons-for-pynkie.md | ADR 0033:11/13 and 0030:20,36 contradict ADR 0005 no-private-capability; 0003 promises mechanism, syntax undesigned. |
| 9 | ADR 0007 says Zero changes no syntax and ships guide plus checker; Zero has since dropped its language. | ADR 0007 | agent-first-languages.md | Minor: only the Considered Options evidence is stale; the decision stands. Zero facts rest on zero.md. |

## New decision tickets to file (13)

| # | proposed change | where | source | note |
|---|---|---|---|---|
| 1 | Shrinker keeps any still-failing edit, so may end on another bug; require same failure, record others. | new | Functional programming talks for Pynkie.md | ADR 0025 states no same-failure rule. Slice ships pynkie test. |
| 2 | Half of cases enumerate smallest inputs; propose probe for finiteness, interleave and ramp sizes, long tails. | new | Functional programming talks for Pynkie.md | Proposes amending ADR 0036; also skews Test.cover shares. Exhaustive report stays. |
| 3 | No ADR says how Gen.int spreads values; bias to range ends and repeats. | new | Functional programming talks for Pynkie.md | ADR 0033 names generators only. |
| 4 | checkPure misses argument mutation; snapshot arguments and compare after call. | new | Functional programming talks for Pynkie.md | Lists cross uncopied (ADR 0021), so in-place sort passes checkPure. |
| 5 | Decide whether a type variable in an annotation means for all. | new | Functional programming talks for Pynkie.md | No ADR or glossary hit; slice type checker needs it. |
| 6 | Reference cell operations are undecided; fakes need state inside an effect. | new | Functional programming talks for Pynkie.md | ADR 0006 names the cell; ADR 0038 says no primitive is decided. |
| 7 | Acquire/register split, cleanup cancellation, cleanup deadline and joining a stopped task are unspecified. | new | Functional programming talks for Pynkie, second wave.md | ADR 0042 adds uninterruptible; Outcome has no stopped case; no acquire API found. |
| 8 | Gen.func table keys are unspecified; keys drawn before arguments rarely match, so functions are nearly constant; use salt. | ADR 0025, 0033 | Functional programming talks for Pynkie, second wave.md | ADRs read; near-constant behaviour inferred, nothing built. |
| 9 | Order of building top-level values; cross-module cycle reads can throw ReferenceError | new | Functional programming sources for Pynkie.md | ADR 0011 allows cycles, ADR 0019 one ES module each; no ADR mentions order |
| 10 | Say whether adjacent local functions form one recursive group | new | Functional programming sources for Pynkie.md | ADR 0026 silent on recursion or forward references |
| 11 | Say whether supplied arguments in f(_, b) are evaluated once or per call | ADR 0008 | Functional programming sources for Pynkie.md | ADR gives x -> f(x, b), implying per call; never stated |
| 12 | Decide whether polymorphic recursion is allowed with an annotation | new | Functional programming sources for Pynkie.md | ADR 0003 names only higher-rank as needing annotation |
| 13 | How exports with class constraints or higher-kinded types appear in .d.ts and reach JS callers | new | Current JavaScript for Pynkie design.md | ADR 0019 covers sums, records, brands, Effect only |

## Comments on existing issues (2)

| # | proposed change | where | source | note |
|---|---|---|---|---|
| 1 | Wrapper deriving every instance could construct values of a private-case type without its check. | #140 | Functional programming talks for Pynkie, second wave.md | ADR 0011 says derives every instance; bites only once #140 adds private cases. |
| 2 | Import a .p.pnk from TypeScript with a ledger of replaced and deletable code. | #122 | Functional programming talks for Pynkie, second wave.md | Import is #122 and ADR 0041 (PR 148); ledger is new. |

## Not pursued (4)

| # | proposed change | where | source | note |
|---|---|---|---|---|
| 1 | Leave room for TC39 Composites as key representation | new | Current JavaScript for Pynkie design.md | Stage 2 and unstable; report says do not design around it |
| 2 | Forbid functional dependencies from computing types. | #2 | PureScript lessons for Pynkie.md | Map records type-level computation stays allowed, with checking cost reported. Also in HL. |
| 3 | Crypto grants as near-term income. | #149 | functional-crypto-projects.md | Report found no route that pays for an unimplemented language. Funding itself tracked in #149. |
| 4 | Contribute to Cardano Haskell or Aiken to learn before Pynkie runs. | new | functional-crypto-projects.md | A personal activity, not a Pynkie change or decision. |

## Map lines

25 lines for "Not yet specified", covering every `fog` finding: [triage/map-lines.md](triage/map-lines.md).
