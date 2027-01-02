# Talks for Pynkie: elm lane

Source: auto-captions of 7 talks, all read. Names and numbers are as heard; doubtful ones are marked (?).
ADR claims below come from grepping and partial reads of `docs/adr/`, not a full read.

Links:
- [Barré] https://youtu.be/WhXPEmdNRpA
- [Mainstream] https://youtu.be/oYk8CKH7OhE
- [File] https://youtu.be/XpDsk374LDE
- [FRP] https://youtu.be/Agu6jipKfYw
- [Success] https://youtu.be/uGlzRt-FYto
- [OSS] https://youtu.be/0SUM4869ODc
- [Prod] https://youtu.be/XsNk5aOpqUc

## Ideas

### Invariants and modules

1. **Decide how a type is exported without its insides.** Evan's bounded set (at most N items) works only
   because the module exports the type and hides its representation ([File]). ADR 0011 gives `pub` one meaning,
   and no ADR I searched says whether `pub type` also exposes constructors and fields. Settle it before code
   exists. Touches 0011, 0017.
2. **Close the side doors that hiding opens.** Derived JSON decoding (0003), the boundary check (0005) and plain
   runtime records with `.d.ts` types (0019, 0023) each check shape only, so any of them could build a three-item
   "at most two" set. Options to sheet: no derived decoder for a hidden type unless its module supplies the
   constructor check; a branded `.d.ts` type for JavaScript callers. Inference from [File]; Evan spoke only of
   Elm modules.
3. **Generate invariant tests from the public surface.** Evan: hidden representation means testing the public
   functions covers every use, and such invariants suit fuzz tests ([File]). Pynkie could draw random sequences
   of a module's exported operations and check a stated predicate after each, shrinking the sequence. Touches 0025.
4. **Warn on the get/set pair.** A getter plus setter for a hidden field undoes the hiding; Evan calls this the
   warning sign and says to use a record instead ([File]). A lint, not an error. Touches none.

### Replay, inspection and agents

5. **Make a recording portable from a running app to a developer.** Elm's debugger exports the history as a
   file, a colleague imports it in another browser, replays it over changed code, and is told if the code has
   diverged too far ([Prod]). ADR 0007 records effects and ADR 0038 replays them in tests. Add: export from a
   browser development build, include the inputs that started each run (not only service results), and turn the
   file into a `Test.replay` fixture with one command. This is a bug report that is already a failing test.
6. **Redact recordings by declaration.** 0038 leaves secrets in recordings undecided. Idea 5 makes that urgent:
   let a service operation or a type mark what is never written. Touches 0038. (My proposal, prompted by [Prod].)
7. **Let an agent query a recording or a live dev process.** Barré's agent found a finance bug by walking the
   event log, rebuilding the projection and arriving at the number a colleague had worked out by hand ([Barré]).
   He argues a live REPL is the other half of browser automation for agents. Pynkie needs no REPL for this:
   `pynkie query recording` (which call first diverged, what was the argument at step N) and an MCP tool that
   evaluates an expression against recorded results. Touches 0007, which has one-shot eval and record/replay.
8. **Rules a project can state about its own architecture.** Barré's claim: agents drift in Rails because there
   are many correct ways; a library with six allowed primitives makes anything else visibly wrong ([Barré]).
   Pynkie has no macros, but services and platforms (0014) could carry it: `pynkie.toml` says which directories
   may require which services or import which modules, and `check` enforces it. Touches 0024.
9. **Link a spec to holes.** Barré ties an event model to a behaviour spec and checks at runtime that no
   declared primitive was skipped ([Barré]). In Pynkie an agent can write signatures with holes, and `check`
   already lists what remains; add a command that lists all holes as a work queue. Touches 0007.

### Toolchain and libraries

10. **Never run package lifecycle scripts.** Feldman treats arbitrary code at `npm install` as a disaster waiting
    and values that Elm's installer cannot run any ([Prod]). ADR 0015 plans Pynkie's own npm client and I found
    nothing about scripts. Decide it now: never run them, or only for listed packages.
11. **Show trust changes on upgrade.** Feldman's complaint about TypeScript: you cannot tell which dependency
    uses `any` ([Prod]). 0005 can list trust markers and 0024 limits who holds foreign code. Add: `add`, upgrade
    and `publish` print new trust markers and foreign bindings as a diff. Touches 0005, 0015.
12. **Expose the API diff as its own command.** Elm's `diff` names added and changed signatures between releases
    ([Mainstream]). 0005 already refuses an understated version; the same data for any two versions of a
    dependency gives an agent an upgrade work list. Touches 0005.
13. **Ship codemods with editions.** No Red Ink crossed several breaking Elm releases partly with a community
    tool that rewrote syntax ([Prod]). 0024 leaves editions open; require each edition change to come with one.
14. **A browser playground with share links.** Ellie (compile, add packages, share, replay) and Elm's rule of
    nothing public until the online editor worked ([Prod], [OSS]). A Rust compiler (0009) can be built for the
    browser (my assumption, not checked); a Paren/Curry toggle would be unique to Pynkie (0020). Touches none.
15. **Order docs and APIs by difficulty.** Elm's HTTP docs go string result, then decoder, then body, each adding
    one idea ([Success]). Apply to the generated guide's chapters. Touches 0007.
16. **Say what the reader gets, in JavaScript words.** Evan's swaps: "stateless" for pure, "easy to refactor" for
    easy to reason about, "reliable" for safe; teach `then` before naming the pattern ([Mainstream]). Use as a
    review rule for diagnostics and the guide: no type-class vocabulary in an error a first-day user can hit.
17. **Keep hand-written decoders first-class.** Elm decoders are not tied to a type, so one type can have several,
    one per era of a stored format ([Mainstream]). 0003 derives by field name; versioned event logs and 0038
    recordings need the combinator route too. Touches 0003.
18. **Design over bindings for ugly browser APIs.** Evan replaced the DOM's several height and scroll notions with
    one scene/viewport model that fits both window and element ([Success]). A generated binding (0005) would
    reproduce the mess; the first UI library should have a designed layer over it.
19. **If streams ship, creating one is an effect.** In pure FRP, two identical "count clicks" expressions must
    agree, so a late subscriber forces unbounded history; imperative Rx escapes by making each a new thing
    ([FRP]). Also, a static signal graph is what made Elm hot swap and time travel cheap. Touches 0002.

## Pain points

| Pain point | Talk | Does Pynkie avoid it? |
|---|---|---|
| `any` in the checker or in a dependency crashes typed code | [Prod] | Yes, no `any` (0003). Trust markers are the remaining hole; see idea 11 |
| `null` and `undefined` | [Prod] | Yes (0003), checked at the boundary (0005) |
| Install scripts run arbitrary code | [Prod] | Not decided (idea 10) |
| Minor releases that break builds | [Mainstream], [Prod] | Yes, publish check (0005). Not for ordinary npm dependencies |
| Refactoring feared in large JS; old code nobody touches | [File], [Prod] | Yes, by types |
| Short files and early architecture as habits from mutation | [File] | Purity yes. Pynkie allows import cycles in a package (0011), so splitting stays cheap |
| Type errors that only veterans can read | [Mainstream], [OSS] | Addressed by intent (0003 corpus, 0007 codes); no compiler yet |
| A year to be comfortable in Haskell; setup takes days | [Mainstream] | Partly: TS-like syntax, one binary. Full type classes keep the learning risk |
| Core or compiler releases force the whole ecosystem to move | [Success] | Yes, editions (0005) |
| Rare releases read as a dead project | [Success], [OSS] | Not a language matter; publish a release cadence and what is stable |
| Can't publish a JS wrapper, so libraries are missing | [Prod] | Yes, foreign code is allowed and typed (0005) |
| Ports are more work than a direct call | [Prod] | Yes, direct foreign functions. Costs some isolation |
| Errors stop at the front end; back end and database drift | [OSS] | Partly: one language both ends. Database schema to types is open |
| Agents vary the solution every time | [Barré] | Partly: one formatter, one instance per type. No architecture rules (idea 8) |
| Mutable row state loses how a bug happened | [Barré] | Partly: recordings (0007). Application data is the user's design |
| Event replay slows as logs grow | [Barré] | Library concern; snapshots |
| Maintainer burnout; sponsors judge by visibility, not work | [OSS] | Not addressed by any ADR read |

## Opportunities

- **Typed schema flowing from database to UI.** Evan says the companies he talks to want a database change to
  surface as errors in server and front end ([OSS]). A `pynkie sql bind` beside `pynkie ts bind`, regenerating
  service types from migrations, would serve this. Nobody in these talks has it working end to end.
- **"Bug report is a test."** Ideas 5 and 6. Elm has replay but for UI messages only; effect recording covers
  servers too.
- **Agent-facing debugging of a running system** without asking users to adopt a Lisp (idea 7).
- **A pure-package mark.** Elm's rule bought peace of mind and good native libraries, such as Elm Plot instead of
  a D3 wrapper ([Prod]). Pynkie can keep FFI and still derive "no foreign code anywhere below this" per package,
  show it at `add`, and let a project require it. Touches 0005, 0024.
- **Elm's users.** No release in about five years at recording time (late 2024), and Evan's back-end work not
  public ([OSS]). Check current state before relying on this; today is 2027. The Elm pain-points folder beside
  this one may already cover it. An Elm-to-Pynkie converter (Curry is close to Elm) is cheaper than a TS one.
- **Niches that feed each other.** Evan credits Python's spread to servers, science and teaching reinforcing one
  another, which needs a simple core ([Success]). Teaching and data visualisation are the footholds he names.
- **A measured comparison.** He wants an experience report with bug rates and costs for managers ([Success]).
  Pynkie can run one on agents: tokens and failed checks per task against TypeScript. Nobody supplied numbers;
  Barré says he has none for his ([Barré]).

## Disagreements

- **How to constrain agents.** Barré: a macro-built DSL over a dynamic language with a REPL; specs in markdown
  cannot hold them ([Barré]). Elm speakers rely on the compiler and one architecture ([Prod]). Barré also doubts
  Haskell-style formalising; he did not claim Haskell has no REPL, he asked, and the host half agreed.
- **Type classes and expert features.** Evan held them back because timing shapes a community, and got simpler
  decoder code without them ([Mainstream]). He also says Haskell could define a basic subset and keep monads and
  extensions out of onboarding ([OSS]). An audience member preferred Elm as a gateway over changing FP
  terminology ([Mainstream]). Pynkie has the full system (0003): the subset idea is the way to keep it, e.g. a
  guide, standard library surface and error wording that never require higher-kinded types on day one.
- **Break-even.** Feldman: JavaScript is faster to a first screen, Elm wins after about a month ([Prod]). Evan:
  immediacy decides adoption; three weeks without a website loses people ([OSS]). Pynkie should not accept the
  month: measure minutes to a running web page from `npm create pynkie`.
- **Reuse.** Audience wants a generic checkbox list; Evan says share around data structures, not look-alike views
  ([File]). An audience member wanted components; Evan prefers modules and functions, and says it is unsettled
  ([FRP]).
- **Growth.** Evan wants 50 very good packages over 700,000 and few releases ([Success]); the host and common
  opinion read low activity as decline ([OSS]).

## Talks read

- [Why Lisp Thrives In The Age Of AI](https://youtu.be/WhXPEmdNRpA): Cameron Barré on Developer Voices; Clojure,
  REPL for agents, event sourcing, his Grain library. Spec language "Allium" (?), rewrite effort figures (?).
- [Let's be mainstream](https://youtu.be/oYk8CKH7OhE): Evan Czaplicki on gradual learning, wording, errors.
- [The life of a file](https://youtu.be/XpDsk374LDE): Evan on growing modules around data types; most useful here.
- [Controlling Time and Space](https://youtu.be/Agu6jipKfYw): Evan's taxonomy of FRP; off-topic except idea 19.
- [What is Success?](https://youtu.be/uGlzRt-FYto): Evan on community health, releases, API design.
- [Elm & The Future of Open Source](https://youtu.be/0SUM4869ODc): Evan interviewed (host captioned as Chris
  Jenkins, likely Kris (?)) on funding, burnout, immediacy.
- [Elm in production](https://youtu.be/XsNk5aOpqUc): Richard Feldman; about 100,000 lines and no runtime
  exceptions at No Red Ink as of March 2017 (the speaker's figures).
