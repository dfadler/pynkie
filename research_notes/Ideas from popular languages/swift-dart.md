# Ideas from Swift, Dart/Flutter and Objective-C

What these three languages, their tools and their documented mistakes suggest for Pynkie. Sources were read through a summarising fetch tool or search excerpts, so check a page before resting an ADR on its detail. "(unverified)" marks memory or inference. Labels were checked against `docs/adr` and the map.

## 1. Generated bindings need a hand-written overlay that survives regeneration

Takeaway: never make a person edit generated declarations; layer refinements beside them.

- Objective-C headers are refined for Swift by annotations that rename (`NS_SWIFT_NAME`) or hide a raw declaration behind a wrapper (`NS_REFINED_FOR_SWIFT`). [Apple](https://developer.apple.com/documentation/swift/improving-objective-c-api-declarations-for-swift)
- Clang API notes apply the same refinements from a side file, without touching the header. [APINotes](https://rocm.docs.amd.com/projects/llvm-project/en/docs-6.4.1/LLVM/clang/html/APINotes.html)
- Nullability annotations are not enforced by Objective-C itself. [WWDC20 notes, third party](https://wwdcnotes.com/documentation/wwdc20-10680-refine-objectivec-frameworks-for-swift/)
- Dart plans augmentations, one declaration spread over files, to make generated code easier to work with. [Flutter 2026 roadmap](https://flutter.dev/blog/flutter-darts-2026-roadmap)

**For Pynkie** (EXTENDS ADR 0005 and the map's "generated or hand-refined"): the binding generator writes `x.gen.p.pnk` and never anything else. A person or agent writes an overlay naming only what differs: rename, narrow a type, add `mismatch`, `sync`, `trust`, group into a smaller service, hide. The generator reapplies it, and an overlay line matching nothing is an error. `pynkie ts check` (ADR 0037) checks the merged result. Overlays can be published as their own packages, as community type packages are.

```
refine Fs from "fs.gen" {
  readFileSync as read { sync, throws NotFound }
  hide exists
}
```

## 2. Package authors ship their own codemods, tested with golden files

Takeaway: renaming an API should migrate callers, for any package and not only std.

- Dart packages put transforms in `lib/fix_data.yaml`, applied by `dart fix`; authors add them at deprecation time, before removal. Tests are old and `.expect` file pairs run with `--compare-to-golden`. [data-driven fixes](https://dart.dev/tools/pub/data-driven-fixes), [dart fix](https://dart.dev/tools/dart-fix)
- Swift's `@available` carries `deprecated`, `renamed`, `obsoleted` and a message, and `renamed` gives a fix-it. [Swift book](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/attributes/)

**For Pynkie** (EXTENDS the map's editions rule "a release removes something only with a codemod", and ADR 0007's applicable fixes): a replacement written in Pynkie, type-checked by the compiler, not a string in YAML. Holes already express argument reordering.

```
/** @deprecated */
pub oldJoin(sep, xs) replacedBy Text.join(sep, xs)
```

`pynkie fix` applies it, and the old body can be dropped because the replacement is the definition. The same mechanism carries edition migrations.

## 3. A command that diffs a package's public API, including failures and services

Takeaway: inferred failure and service sets are API, so show when they change.

- Swift's typed-throws proposal warns that widening a declared error type breaks clients, and advises against typed errors as a default for that reason. [SE-0413](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0413-typed-throws.md)
- SwiftPM has `diagnose-api-breaking-changes` against a git baseline. A December 2026 user report found no JSON output and one exit code for both a break and a tool failure. [report](https://github.com/rule-codes/Issues/issues/126)

**For Pynkie** (NEW; uses ADRs 0006, 0011, 0015): `pynkie api diff <ref|version>` lists each change to exposed modules as major, minor or patch: a new failure case, a new service, a new sum-type case, a removed instance. JSON output, distinct exit codes, and a publish check against the version number. Exhaustiveness makes a new case breaking, so also let a library declare a sum type or failure set open (callers must keep a fallback arm); Swift has `@unknown default` for this (unverified).

## 4. State-preserving reload, with types deciding when it is safe

Takeaway: purity lets Pynkie avoid most of Flutter's hot reload caveats, and the checker can decide the rest.

- Flutter keeps state and does not rerun `main` or `initState`. Changed static initializers are not reflected, enum/class conversion and generic-parameter changes force failure or restart, and behaviour can differ from a fresh start. [hot reload](https://docs.flutter.dev/tools/hot-reload)
- Dart dropped macros partly to keep stateful hot reload fast. [update](https://dart.dev/language/macros)

**For Pynkie** (NEW; touches tickets #122 and #123): constants are pure, so a reload can always recompute them. State lives in values the runtime holds (the UI model, `Ref`s). On reload, compare each held value's old and new type: same, keep; changed compatibly, run a developer-written or derived `migrate`; otherwise restart and say which field forced it, as JSON too. Functions stored in state need to resolve by name to new code. Make this a requirement of the dev-server output now, since ADR 0019's module layout decides whether it is possible.

## 5. Collection `if` and `for` in list literals, in place of a builder DSL

Takeaway: conditional and repeated children are most of what UI DSLs need, and Dart gets them with no transform.

- Dart list literals allow spread, `if`/`else`, `for` and `?value` (omit when null). [collections](https://dart.dev/language/collections)
- Swift result builders solve the same problem with a type-directed rewrite that forbids `return`, `break` and `defer`, types each statement separately, and needs `buildX` methods per construct. [SE-0289](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0289-result-builders.md)

**For Pynkie** (EXTENDS ADR 0026; serves the map's UI-library acceptance test):

```
[
  header(title),
  if (user.isAdmin) adminLink(),
  ...for (item in items) row(item),
  ?footer,            // Option<Html>: omitted when None
]
```

Spellings to be decided. An `if` with no `else` is legal only as a list element. Curry gets the same elements. This is ordinary list building (ADR 0021's builder), so hover, errors and `view` code need no second model.

## 6. Dot shorthand for cases when the expected type is known

Takeaway: `.Some`-style shorthand removes repeated type names without unqualified imports.

- Dart 3.10 resolves `.name` against the context type; a statement may not start with `.`, and in `==` only the right side qualifies. [dot shorthands](https://dart.dev/language/dot-shorthands)
- Swift's implicit member expression does the same (unverified). Dart also had to state rules for nullable and `FutureOr` contexts.

**For Pynkie** (NEW; interacts with ADR 0011 qualified imports): `paint(.Red)` and `{ mode: .Strict }` in place of `Colour.Red`. To keep full inference, resolve only where the type is already known from an annotation or a function signature; otherwise report it and offer the qualified name. Never let shorthand choose a type. ADR 0008 treats a line starting with `.` as a continuation, so a line-initial shorthand must be an error with a fix.

## 7. Atomic `Ref` updates, because reentrancy is the actor mistake to design around

Takeaway: data-race freedom does not stop logic races across a suspension point.

- Swift actors are reentrant: state can change across an `await`. Non-reentrancy was rejected over deadlocks and stalls. [SE-0306](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0306-actors.md)

**For Pynkie** (EXTENDS ADR 0006 state references): make `Ref.update(f, ref)` and `Ref.modify` (returns a result with the new state) the primary operations; `f` is pure, so no step can interleave. Report a `get` followed, after another step, by a `set` derived from it, with a fix to `update`. For updates needing effects, ship a serialising `Lock`/queue whose deadlock the runtime reports with both traces. The deterministic test runtime can explore task interleavings and print the seed.

## 8. Name the failure modes of structured concurrency in the rules

Takeaway: write down what happens to every child outcome and every cancellation.

- Swift cancellation does nothing unless code checks. Its proposal also records that child errors arriving after a group body returns are ignored, unlike the accepted text. [SE-0304](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0304-structured-concurrency.md)

**For Pynkie** (EXTENDS ADR 0006): a child's failure that nobody awaits still appears in the parent's inferred failure set, never silently dropped. ADR 0006 stops tasks only between steps, so a long pure computation cannot be cancelled and freezes a browser: let the compiler's per-fiber machinery (ADR 0013) poll and yield inside long loops, with a way to hand work to a worker.

## 9. Deterministic type-checking budgets, and blame for the slow part

Takeaway: count solver work, test the counts, and never answer "too complex" alone.

- Swift's cost comes mainly from type-based overloading, overloaded literals and operators. Invalid code is often the worst case, so users get a timeout and no error. [roadmap](https://forums.swift.org/t/roadmap-for-improving-the-type-checker/82952)
- Swift 6.4 work added tests with exact operation counts, and notes that diagnostic mode does not yet use the new optimisations. [June 2026](https://forums.swift.org/t/recent-improvements-to-the-type-checker/87048)

**For Pynkie** (EXTENDS the map's compile-time budget): the benchmark corpus asserts operation counts per case, so regressions fail on any machine. It includes ill-typed programs, long operator chains, large literals and deep record and effect rows. The explanation path has the same budget as the success path. A definition over budget names the sub-expression and the annotation that would settle it. No overloading by type, and no user-defined literal conversions (confirms ADR 0027's operator-as-alias rule).

## 10. Publish API naming rules that show effect from pure at the call site

Takeaway: a short guideline plus a lint keeps an ecosystem readable by people and agents.

- Swift's rules: judge names at the use site; side-effecting calls are verbs, others nouns; participle pairs (`sort`/`sorted`); label arguments that cannot otherwise be told apart; booleans read as assertions; if it is hard to document, redesign it. [API Design Guidelines](https://www.swift.org/documentation/api-design-guidelines/)

**For Pynkie** (EXTENDS ADR 0029's JavaScript names): `Effect`-returning functions are verbs (`readFile`); pure ones are nouns or participles (`sorted`, `trimmed` where JavaScript's name does not mislead); booleans start `is`/`has`. `pynkie check` offers these as optional lints, and `guide` (ADR 0007) prints them.

## 11. Checked argument names at call sites

Takeaway: labels stop swapped same-typed arguments; Pynkie can have them without making them mandatory.

- Swift labels are part of the design guidance above. A maintainer suggested labels over hidden priority attributes for complex overload sets. [thread](https://forums.swift.org/t/recent-improvements-to-the-type-checker/87048)
- Swift's multiple trailing closures drop the first label, a rule its authors say API names must be designed around. [SE-0279](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0279-multiple-trailing-closures.md)

**For Pynkie** (NEW; ADR 0018 already has optional parameter names in types): allow `copy(from: a, to: b)` in Paren, checked against the declared names, never reordering or changing the type; `from a b` views are unaffected. The formatter keeps them, the editor can show them, and a lint asks for them where adjacent parameters share a type. Records remain the way to get any order and defaults. `f(x: 1)` is not a TypeScript guess, so nothing is misread.

## 12. Derivation stays inspectable and cheap; no macros by accident

Takeaway: both macro systems paid in build time.

- Dart cancelled macros: semantic introspection regressed editing and incremental compilation. [update](https://dart.dev/language/macros)
- Swift macros run sandboxed, can be unit tested and their expansion shown. [SE-0382](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0382-expression-macros.md) Building swift-syntax became the best known cost, later eased by prebuilts. [Point-Free](https://www.pointfree.co/blog/posts/171-mitigating-swiftsyntax-build-times)

**For Pynkie** (EXTENDS ADR 0003 and 0030): deriving from a generic type description avoids both. Keep it demand-driven per type, never able to add names that other code's type checking depends on, shown by `pynkie query expand`, timed per `derive`, and tested with the golden cases of ADR 0034. For JSON codecs, the motivating case for Dart, make this the acceptance test: renamed keys, optional fields and versioned shapes without code generation.

## 13. "Why not" explanations

Takeaway: when the compiler declines to do something a person expected, say why.

- Dart reports why a variable was not type-promoted, including a pointer to the `await` that broke it. [non-promotion reasons](https://dart.dev/tools/non-promotion-reasons)

**For Pynkie** (EXTENDS ADR 0007): explain why a function got a twin, why a recursion missed the loop rewrite (ADR 0013), why a class call was not specialised, why a service or failure case is still present (the chain of calls that brought it in). The last is the most useful: `pynkie query why Failure.NotFound at main`.

## 14. Documentation that fails the build when it rots

Takeaway: resolve every symbol link, and reject documentation attached to nothing.

- Projects gate DocC with `--warnings-as-errors` so broken symbol links fail CI. [example](https://github.com/diamirio/Endpoints/issues/40) DocC has dropped a file with a non-matching symbol header without warning. [issue](https://github.com/swiftlang/swift-docc/issues/560) DocC also offers articles and tutorials beside the reference. [DocC](https://www.swift.org/documentation/docc/)

**For Pynkie** (EXTENDS ADR 0017 and ticket #127; `@example` running is already decided): `{@link}` is resolved by the compiler, updated by rename, and an error when broken. Guide pages live in the package, their code blocks checked like examples, and are served by `guide` to agents as well as rendered as HTML.

## 15. Warning groups, so a compiler upgrade does not break CI

- Swift puts each warning in a named group; groups may grow but not shrink, and each can be made an error or kept a warning. [SE-0443](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0443-warning-control-flags.md)

**For Pynkie** (EXTENDS ADR 0007 codes and ADR 0024, which has no warning field): decide that warnings never fail a dependency's build, that `check` can deny by group, and that an edition lists which warnings it turns into errors.

## 16. A public "commonly rejected" list

- Swift keeps a list of rejected ideas and asks that a revisit bring new information, not preference. It also requires a working implementation before review. [list](https://github.com/swiftlang/swift-evolution/blob/main/commonly_proposed.md), [process](https://github.com/swiftlang/swift-evolution/blob/main/process.md)

**For Pynkie** (NEW): generate the list from the ADRs' "Considered Options", and have the error for a rejected spelling link to it. When outside proposals start: pitch, prototype branch, corpus cases, ADR. The existing prototype-then-ADR habit already matches.

## 17. A "transferable" property before there are threads or workers

- Swift added `Sendable` to say which values may cross concurrency domains. [SE-0306](https://github.com/swiftlang/swift-evolution/blob/main/proposals/0306-actors.md)

**For Pynkie** (NEW): immutable data is safe to share by construction, but functions, `Ref`s, services and foreign handles cannot be structured-cloned to a JavaScript worker (unverified detail per kind). Derive the property structurally, invisible until a worker or native-thread API requires it, so no annotation burden arrives early.

## Traps to avoid

- **Dialects by setting.** Swift has upcoming-feature flags and a per-module default actor isolation that changes what unannotated code means. [SE process](https://github.com/swiftlang/swift-evolution/blob/main/process.md), [vision](https://github.com/swiftlang/swift-evolution/blob/main/visions/approachable-concurrency.md). Confirms "one language per edition".
- **Strictness first, ergonomics later.** That same vision says concurrency checking made simple single-threaded programs awkward. Confirms progressive disclosure as an acceptance test.
- **An unsound in-between mode.** Dart ran mixed and sound null safety for years and removed VM support in 3.5. [breaking changes](https://dart.dev/resources/breaking-changes). Never offer a mode where a type's guarantee is conditional on dependencies.
- **Removing the migration tool.** Dart 3 dropped the null-safety `dart migrate`; old code must first run under 2.19. [archive](https://github.com/dart-community/migrate-to-null-safety/blob/main/docs/index.md). Every edition codemod should stay in the current binary.
- **Several generations of interop.** Dart is retiring `dart:html`, `dart:js`, `js_util` and `package:js` for one static interop that also works on Wasm. [Dart 4 migration](https://dart.dev/resources/dart-4-migration). Check foreign declarations (ADR 0028) against a Wasm or native target before they are widely used.
- **Silent no-ops.** Messaging `nil` returns nil or zero, so failures travel far before showing. [Apple](https://developer.apple.com/library/archive/documentation/Cocoa/Conceptual/ProgrammingWithObjectiveC/WorkingwithObjects/WorkingwithObjects.html). Confirms explicit `Option` and crashing on impossible cases.
- **Trusted annotations.** Objective-C nullability is a promise nobody checks. Confirms ADR 0005's boundary check.
- **Dependency code at build time.** Xcode asks users to trust macros, and the CI workaround skips validation. [thread](https://developer.apple.com/forums/thread/739347). Let no Pynkie dependency execute code during a build.
- **A documented rule that was never implemented** (idea 8). Make each ADR behaviour a corpus case.

## Not covered

- SwiftUI previews, Swift Playgrounds, DartPad (relevant to tickets #125 and #126), Flutter DevTools and the widget inspector.
- Flutter's error-message layout: the page fetched did not describe it.
- Swift ownership, noncopyable types, ABI stability and macros of the attached kind.
- pub.dev scoring and Swift Package Index in depth. [pub points](https://pub.dev/help/scoring) scores documented API share, analysis and platform support, which fits the map's package-page item.
- DocC's tutorial format and documentation coverage.
