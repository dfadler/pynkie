# Prototype: presence marks on sets (ADR 0050)

Throwaway. It tests the rule of ADR 0050, on the branch of draft PR 195. It decides nothing and edits no ADR.

## Question

Does ADR 0050's rule work? It says each name appears once in a set, marked present or absent, and `handle` gives its own name its own mark.

## Answer

It holds with corrections. No accepted program escaped its type. But the rule as written refuses ordinary programs, because the output mark is a fixed "absent".

## What the old checker did

`../sequencing-class/checker-per-type.mjs` uses **scoped labels**. It has no lacks condition and no presence mark.

- `rewrite` (line 86) takes the first entry with the label (line 89). It grows an open tail with that label and never checks what the tail already has (line 96). So a name can appear twice.
- `handle` (lines 258 to 262) matches one copy and returns the tail. Another copy can remain.
- The only guard (line 94) stops a row containing itself.

The first prototype, `effect-rows` on `prototype/effect-rows-stack-safety`, rewrites rows the same way.

## The rule as built here

`checker.mjs` is a copy of `checker-per-type.mjs`.

- A row entry has a mark: present, absent or a variable. A tail variable carries the set of names it lacks.
- Two rows unify name by name. A name only one side lists moves into the other tail. If that tail is closed or lacks the name, the mark is forced to absent.
- `handle`: the input is `{C: m | r}` and the output is `{C: n | r}`. The arm is unified with the output.
- `provide`: the same for services.
- An output entry has its own payload type, so an arm may wrap and raise again.
- "Never used" is checked after inference.
- Only present names are printed.

There are two readings of `n` when no arm raises the case.

- `MARK=literal` (default): `n` is absent. This is ADR 0050 as written.
- `MARK=free`: `n` stays a variable. This is the proposed correction. "Never used" then means: the input mark is closed to absent, or it came from a `handle`, is still a variable, and no parameter's type holds it.

## Results

| Programs | old | literal | free |
|---|---|---|---|
| New attack programs (`programs.mjs`, 51) | 44 | 32 | 51 |
| Issue 25, written-order set (87) | 87 | 82 | 83 |
| Issue 25, per-type set (66) | 66 | 61 | 62 |
| Issue 60 lifting results (105) | 105 | 105 | 105 |

The expected results of the 51 were written for what the language should do. The never-used programs with parameters were added while fixing `free`. So `free` at 51 of 51 is a record, not independent proof.

The 61-program set uses the other design (`checker.mjs` in `sequencing-class`). It was not ported.

The differences in the earlier sets under `free`:

- One is order only: `{fs, net}` for `{net, fs}`.
- Two print less. A handler helper shows `Effect<a, [..], {..}>` for its input, not `[NotFound, ..]`.
- One was refused before as "a type would have to contain itself": a parameter is handled in one step and used unhandled in the next. `free` now accepts it. That refusal was a limit of the old rule, not a safety check.

Under `literal` that program is refused with "the arm for NotFound is never used", which is wrong. Its `let`-bound version, accepted before, is refused too. So is a `provide` followed by a step that needs the service again.

### Soundness

`fuzz.mjs` builds random closed programs. It checks each one. It runs each accepted one over every choice of which library call fails. It reports any failure case or unprovided service that the type does not list.

| Run | accepted (literal / free) | unsound |
|---|---|---|
| 200000 programs, seed 1 | 148999 / 162102 | 0 / 0 |
| 200000 programs, seed 7 | 149296 / 162678 | 0 / 0 |
| `SABOTAGE=arm` | 149629 / 161874 | 1038 / 1273 |
| `SABOTAGE=keep` | 155003 / 161320 | 0 / 0 |

`SABOTAGE=keep` means `handle` removes nothing. That is safe but wrong, so only the programs catch it: `free` fails 17 of 51. `SABOTAGE=arm` ignores what the arm raises. `free` then fails 7 of 51.

The generator has no recursion, no two-parameter helpers and no `Result` values outside a block step. This is a search, not a proof.

### The lacks condition never fired

Counted over the 51 programs and 200000 random ones, no unification ever hit a lacks condition. In this representation the tail variable is always written after the names it lacks. So the marks and the closed tails do the work. The condition is kept as the ADR says. This does not show it can be dropped in a compiler.

## Where the ADR is wrong or ambiguous

Most serious first.

1. **The output mark is "absent".** A later step cannot raise the handled case again: `{ a <- handle(x, C); fail C }` is refused. The same happens with `provide` followed by a step that needs the service, which the old checker accepts. An annotation "at least C" on a handled effect is also refused.
   Proposed: "The output has the same tail `r` and its own mark for the case: present if an arm can end in it, and otherwise left undetermined, so that a later step may still bring it."
2. **"Never used" cannot be "marked absent" after that fix.** An undetermined mark is not "absent". Without another rule, handling twice is silent.
   Proposed: "A 'never used' arm is one whose input cannot be present: a closed set does not list the case, or the case was already handled and nothing since, including a parameter, can bring it."
3. **Names only one side lists.** The ADR says a tail "lacks every name listed" but not what happens when the other side lacks the entry.
   Proposed: "A set that does not list a name and cannot gain it has that name absent, so unifying it with a present entry is an error and with an undetermined one makes it absent."
4. **An arm that is not yet known.** In `(e, d) -> e handle { C(_) -> d }` the ADR cannot say whether the arm "can end in" C. Reading it as absent refuses passing a `d` that raises C.
   Proposed: "Where an arm's set is not yet known, the output mark is the arm's mark."
5. **Failures the arm adds share the input's tail.** `r` is in both, so an arm's other cases also appear in the input type. This is safe. It makes the literal rule refuse an arm raising a case the input already handled.
   Proposed: "The input and the output share `r`, so the input's type may list cases that only an arm raises."
6. **Payload types.** The ADR gives the entry a mark and says nothing about its payload. A wrap at another type needs the output entry to have its own. Two steps raising one case at two types are refused (one name, one entry).
   Proposed: "The output entry has its own payload type, taken from the arm."
7. **Hiding marks loses information.** `(e) -> { a <- handle(e, C); b <- e }` prints `Effect<a, [..], {..}> -> Effect<a, [..], {..}>`, though the output can end in C whenever `e` can.
   Proposed: "Where a parameter and the result share an undetermined mark, hover shows the name in both, as 'if the argument can'."
8. **Annotations cannot say "may or may not".** An annotated handler `Effect<[C, ..]> -> Effect<[..]>` marks the input present. It then refuses an argument whose set is closed without C. The unannotated helper accepts it.
   Proposed: "In a parameter's open annotation, a listed case is one the parameter may end in: its mark is not fixed."
9. **A generic helper that handles a case its caller already handled.** The ADR does not say whether that call is a "never used" error. Here it is not: the check is on the arm as written, except where a function is applied where it is written.
   Proposed: "'Never used' is judged on the arm where it is written, not at each use of a generic function."
10. **Open sets.** `handle` on a name an open input does not list adds an undetermined mark to it. ADR 0014 says an open set is never reported, but an open set after a `handle` is reported here.
    Proposed: "An open set is reported only for a case a `handle` in this program already removed."

## Claims

| claim | source | status |
|---|---|---|
| The old checker uses scoped labels | `checker-per-type.mjs` lines 86 to 96, and program 10 under `old` | verified |
| `literal` refuses a later step raising a handled case | `node programs.mjs --print`, programs 24 to 27 | verified |
| `free` passes the 51 programs | `node programs.mjs` | verified, this checker |
| No accepted random program escaped its type | `node fuzz.mjs 200000` with seeds 1 and 7 | verified for these runs only |
| This is how presence types work in the literature (Rémy) | memory | unverified |
| Rows stay sound with type classes | nothing | unverified |

## Not verified

- No proof of soundness or of principal types.
- Recursion, mutual recursion, higher-rank annotations and user-written annotations with rigid variables. Annotations here are plain unification.
- Failure cases with type parameters. Declared cases: payload types here are inferred from use.
- Classes together with handled sets, beyond the earlier program sets.
- The `free` never-used rule is a heuristic. The exemption for parameters can miss a report.
- Error messages. "The type is closed" is printed even where the cause is a handled case.
- Service layers (a service built by an effect).

## Run

Node only (26.15.1 here), no dependencies, from this directory.

```sh
node programs.mjs            # old, literal, free; --print for types
node fuzz.mjs 200000         # also: node fuzz.mjs 200000 7
SABOTAGE=arm node fuzz.mjs 200000
SABOTAGE=keep node programs.mjs
MARK=free DESIGN=written node --import ./redirect.mjs ../sequencing-class/programs.mjs
MARK=free DESIGN=type node --import ./redirect.mjs ../sequencing-class/programs.mjs
MARK=free node --import ./redirect.mjs ../sequencing-gaps/lift-programs.mjs
```

Use `MARK=literal` for the ADR as written. `redirect.mjs` points the earlier program files at `checker.mjs` without editing them.
