# Elm lessons for Pynkie

This maps the findings in [Elm pain points and criticism](../../reports/Elm%20pain%20points%20and%20criticism.md) onto Pynkie's recorded decisions (ADRs 0001 to 0005, the glossary). It adds to [Haskell lessons for Pynkie](../../reports/Haskell%20lessons%20for%20Pynkie.md) and [PureScript lessons for Pynkie](../../reports/PureScript%20lessons%20for%20Pynkie.md) and does not repeat them; where they overlap, this file says only what the Elm evidence changes.

The Elm side is sourced in that report, which says its quotations were relayed through a summarising tool and lists what it could not verify. The Pynkie side is my reasoning from the ADRs, not researched or prototyped. Nothing here proposes cutting a feature; every exposure is answered with a requirement or a decision to make early.

## Why Elm is the opposite warning

Haskell and PureScript warn about what too much freedom costs: dialects, competing libraries, unfinished tooling. Elm warns about the other direction. Its critics rarely say it fails in production. They say it leaves no way out when it does not fit, because each escape hatch was removed on purpose and only one person can restore it.

Pynkie has already taken the opposite side of Elm's biggest choices: full type classes (ADR 0003), typed foreign declarations that any package may contain, and a standard library with no capability a user package lacks (ADR 0005). So most of Elm's headline complaints do not transfer. What transfers is subtler, and the Elm report names it: **asymmetry and process generated more lasting resentment than the restrictions themselves.** A compiler-privileged built-in that proves a need while denying users the mechanism is the pattern to hunt for.

That gives a third test beside the two the earlier files set: **wherever the compiler or the standard library does something for the user, can the user do the same thing themselves?**

## Summary

| Elm pain point | Pynkie today | Status |
|---|---|---|
| Closed, compiler-only constraints stand in for type classes | Full type classes (ADR 0003) | Avoided; one privileged spot remains (1) |
| Custom types cannot be dictionary keys | Any type with an ordering instance can | Avoided |
| JSON codecs by hand; positional field hazard | Derivation on request for four classes (ADR 0003) | Exposed (2) |
| The compiler generates decoders for ports but users cannot call that | Foreign values checked at the boundary (ADR 0005) | Exposed (2) |
| No sequencing sugar; nested `andThen` | Sequencing syntax for any suitable type (ADRs 0002, 0004) | Avoided |
| Features removed in a release; a year-long migration | Editions per package, codemods (ADRs 0003, 0005) | Avoided if codemods ship with every removal (3) |
| Official packages keep operators users lost | Standard library has no extra capability (ADR 0005) | Avoided; apply it to operators (3) |
| "No runtime exceptions" is a priority, not a guarantee | Crashes untracked (ADR 0002); closed list proposed | Open (4) |
| No debugging output in optimised builds | Not decided; no unsafe escape (ADR 0002) | Open (4) |
| No foreign function interface; ports only | Typed foreign declarations (ADR 0005) | Avoided; Elm's reasons still need answers (5) |
| JavaScript code restricted to official organisations | Any package may contain foreign declarations (ADR 0005) | Avoided |
| Packages cannot ship a JavaScript half | npm packages (ADR 0005) | Avoided; say so explicitly (5) |
| One hardcoded registry; core packages cannot be patched | npm | Avoided if the standard library is an ordinary package (6) |
| No components; message plumbing at scale | Architecture as a library (ADR 0002); none chosen | Open (7) |
| Virtual DOM crashes under browser extensions; no server rendering | No UI library yet | Open (7) |
| No code splitting | Configurable code splitting (ADR 0005) | Avoided |
| One maintainer, no contribution process, a seven-year release gap | One maintainer; decisions recorded as ADRs | Exposed (8) |
| Companies leave over two stacks, not defects | Two-way interop and a converter (ADR 0005) | Addressed in intent; untested (9) |
| Browser only until a fork added other platforms | General-purpose from the start (ADR 0002) | Avoided |

## 1. The one privileged spot: instances for records

Elm's `comparable` is a type class only the compiler may implement. Pynkie has real type classes, so a user can make any declared type orderable, printable or a dictionary key.

The exception is structural records. ADR 0003 puts an instance beside the type or the class, and a record type has no declaration to sit beside. The Haskell file proposed that the compiler supply equality, ordering, printing and encoding for records structurally, with a named wrapper for anything else. That is Elm's pattern in miniature: the compiler demonstrates that instances over records are useful, for exactly the classes it chose, and users cannot add a fifth.

- **Make the mechanism available, not just its results.** Let a user-defined class say how to build an instance for any record from instances for its fields. The compiler's own record instances are then written with the same feature, and the standard library needs no privilege.
- This needs a design and probably a prototype: it is instance resolution over rows, which interacts with the one-instance rule.

## 2. Derivation and boundary checks must be things users can call

Two Elm complaints share a cause. Decoders are written by hand, and applied by position, so swapping two fields of the same type is not caught. Meanwhile the compiler already generates decoders for ports, and users cannot invoke that machinery.

Pynkie is about to build the same hidden machinery twice. ADR 0003 derives instances for four classes on request. ADR 0005 checks every foreign value against its declared type at the boundary, which is a compiler-generated validator for arbitrary types.

- **Derivation is open to user classes**, through the mechanism in item 1 extended to sum types. JSON encoding and decoding are then a library, derived by field name and never by position.
- **The boundary check is an ordinary function.** Whatever validates a foreign value against a type is exposed so a program can validate any untyped value the same way: a parsed JSON body, a message from a worker, a row from a database.
- The Elm author's objection, that language-level support for one interchange format ages badly, is answered by not building in a format. The compiler provides the structural walk; formats are libraries.

## 3. Removal needs a codemod, and operators need symmetry

Elm 0.19 removed user-defined operators, a form of record update and several functions in one release. Culture Amp's migration took about a year of volunteer effort. The removals had published reasons; the resentment came from two things Pynkie can rule out.

- **No removal without a shipped codemod.** ADR 0003 already promises editions and codemods for the class hierarchy. Extend it to a rule: a release may remove or change something only in a new edition, and only with a codemod that performs the migration. ADR 0005's per-package editions mean dependencies never have to move.
- **A fixed operator set binds the standard library too.** The Haskell file proposed a fixed set of operators backed by type classes. Elm did that and then let `elm/parser` and `elm/url` keep their own operators. ADR 0005's rule that the standard library has no extra capability should name operators explicitly, so a parsing library in the standard library uses the same fixed set everyone else has.

## 4. Say exactly what can crash, and give pure code a way to print

Elm's slogan is "no runtime exceptions". Its own tracker lists division by zero in one of two functions, an unfinished-code marker, equality on functions, malformed regular expressions and stack overflow.

- **Publish the closed list of crashes and claim nothing stronger.** The Haskell file proposed one. Elm shows the cost of a slogan that outruns it.
- **Function equality is a compile error.** Functions simply have no equality instance. Type classes give Pynkie this for free; Elm and its descendant Roc both wanted it.
- **One rule for division by zero** across every integer operation.
- **Debugging output needs a decision.** Elm allows printing from pure code and then refuses to build optimised output while any remains. Pynkie has no unsafe escape (ADR 0002) and requires development and release builds to behave the same (ADR 0005), so the Elm approach is not available as it stands. Options to weigh: a compiler-known trace that is an error in release builds, or a debugger that inspects values without the program asking. This is open and should not be discovered late.

## 5. Elm's reasons for refusing a foreign interface still need answers

ADR 0005 chose typed foreign declarations and cites Elm's ports as the lasting grievance it avoids. Elm's guide gives four reasons for its refusal. Choosing the other side does not make them wrong; each needs an answer.

- **Guarantees.** Answered: foreign functions return an `Effect` unless marked trusted, and the compiler lists every trust marker.
- **A flood of thin wrappers.** The binding generator makes wrappers cheap, so expect many. Package documentation should show how much of a package is foreign code, how many trust markers it has, and whether its bindings are generated or hand-refined.
- **Security.** An Elm package cannot run arbitrary JavaScript; a Pynkie package can. Offer the Elm guarantee as a project setting: a policy naming which dependencies may contain foreign code or trust markers, enforced at build time, with a command that reports the current state. Teams that want Elm's property can have it without everyone paying for it.
- **Freedom to change generated code.** ADR 0005 fixes the runtime form of every sum type and record. That is a deliberate trade and should be recorded as one: representation changes are edition-level or target-level changes from now on.

Also state plainly that a Pynkie package can ship its JavaScript half in the same npm package. Elm users could not, and worked around it by patching browser prototypes.

## 6. Keep every layer patchable

Elm hardcodes one registry, and a core package cannot be forked and patched, so a core bug waits for one person. Compiler forks exist mainly to make accumulated fixes usable.

- npm gives configurable registries, private packages and dependency overrides. ADR 0005 gets these for free.
- **The standard library must be an ordinary package** that a project can override or patch, with only the small compiler-known core excepted. The Haskell file asked for this split for upgrade reasons; Elm adds the reason that it keeps users unblocked when the maintainer is busy.

## 7. Whatever user-interface library is blessed inherits Elm's test cases

ADR 0002 says an Elm-style architecture can be a library. The PureScript file asks for blessed libraries to be named early. Elm supplies the acceptance tests for one:

- Composing nested parts without hand-written message conversion between parent and child.
- Surviving browser extensions that change the page underneath it.
- Server rendering and hydration.

None of this needs compiler privilege in Pynkie, so the community can fix what the first version gets wrong. That is the difference from Elm.

## 8. Process, not only capacity

The PureScript file covers too few maintainers. Elm's complaint is different: there is no written way for an outside fix to land and no way to change that. A locked issue has held the type-class question open for eleven years. Three releases in 2026 restored activity and left this complaint intact.

- **Write the contribution process before there are contributors**, including how a decision gets reopened. Pynkie already records decisions with their rejected options, which is most of the way there.
- **Publish what is stable and what is not**, and what the path to 1.0 is. Elm's "is it dead?" question ran for four years on the absence of a statement.
- The Elm lineage shows which changes its own designers thought worth making: Gren kept the purity and changed the ergonomics and the governance.

## 9. The exit is two stacks

Published exits from Elm cite organisational fit far more than defects: duplicate design-system components across two stacks, an acquisition that brought a React codebase, colleagues who would not switch. The common path was to freeze the Elm code, and leavers still praised its reliability.

Pynkie's answer is in ADR 0005: exports are ordinary functions with accurate types, a binding generator reads existing TypeScript definitions, and a converter translates pure TypeScript. The Elm evidence turns that into a scenario worth testing end to end before claiming it:

- A TypeScript and React application consumes a Pynkie library as an ordinary npm dependency, with types, and nobody on that team needs to know it is Pynkie.
- A Pynkie application uses the company's existing TypeScript component library through generated bindings.

If both hold, Pynkie can be adopted one module at a time and never forces the two-stack choice that ended Elm at Culture Amp.

## What Elm got right and Pynkie should keep

- **Error messages** are Elm's most praised feature. ADR 0003 makes them a requirement with a test corpus.
- **Enforced semantic versioning and low dependency churn** are praised by both the company that left and the one that stayed. This supports the mechanical version check the Haskell file proposed.
- **A small language with one way to do things** is what Elm's defenders credit for code quality. ADR 0004's two syntaxes and ADR 0003's two vocabularies are deliberate departures. The formatter's lossless conversion is what keeps them from becoming Elm's opposite, so it carries more weight than a formatter usually does.

## Suggested additions to the wayfinder map

Items for "Not yet specified", in the order the Elm evidence suggests they bite:

1. User-defined instances over records and sum types, so derivation and record instances need no compiler privilege (1, 2).
2. The boundary check exposed as an ordinary function (2).
3. Debugging output from pure code (4).
4. A foreign-code policy setting and an audit command (5).
5. The removal rule: new edition plus a shipped codemod, and operators named in the no-privilege rule (3).
6. The standard library as an overridable package (6).
7. A written contribution process and a stability statement (8).
8. The two-stack scenario as an end-to-end acceptance test (9).

## Outcomes

Routed from the backlog by one agent per report group; see `.claude/skills/research/routing.md`.

| finding | outcome | where |
|---|---|---|
| Derivation open to user classes; yet compiler itself derives test library's Arbitrary, a capability user packages lack. | defect | #166 |
| Let user classes build instances for any record from field instances, as compiler does. | fog | #2 |
| Expose the foreign-value boundary check as an ordinary function on any untyped value. | fog | #2 |
| Codecs derived by field name, never position; formats are libraries. | decided | ADR 0003 |
| Remove or change only in a new edition, with a shipped codemod. | fog | #2 |
| Record that data representation changes are edition-level or target-level from now on. | fog | #2 |
| Fixed operator set, standard library included; or no user-defined operators. | decided | ADR 0027 |
| Publish a closed list of what can crash; claim nothing stronger. | decided | ADR 0012 |
| Functions have no equality instance, so comparing them is a compile error. | decided | ADR 0003 |
| One rule for division by zero across integer operations. | decided | ADR 0012 |
| Decide debugging output from pure code given release and development parity. | decided | ADR 0014 |
| Project setting naming which dependencies may hold foreign code or trust markers, enforced at build. | decided | ADR 0024 |
| Command reporting the current foreign and trust-marker state. | decided | ADR 0007 |
| Package docs show foreign share, trust marker count, generated or hand-refined bindings. | fog | #2 |
| State that a Pynkie package ships its JavaScript half in the same npm package. | decided | ADR 0005 |
| Standard library is an ordinary versioned package, patchable, only small core excepted. | decided | ADR 0021 |
| Blessed UI: compose without message plumbing, survive browser extensions, server render and hydrate. | fog | #2 |
| Write a contribution process, including how decisions reopen, before contributors arrive. | fog | #2 |
| Publish what is stable, what is not, and the path to 1.0. | fog | #2 |
| Test TypeScript app consuming Pynkie library and Pynkie app using TS component library end to end. | fog | #2 |
