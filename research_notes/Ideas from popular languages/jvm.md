# Ideas from Java, Kotlin, Scala and the JVM toolchain

Checked against `GLOSSARY.md`, `docs/adr/` and the wayfinder map on 2027-01-01. Findings are paraphrased. Anything marked (unverified) rests on memory or inference. openjdk.org JEP pages returned HTTP 403, so Java findings come from Oracle docs, Amber design notes and list archives. Code sketches use made-up names.

Ordered roughly by strength.

## 1. The runtime keeps an always-on flight recorder

**Takeaway:** keep a bounded ring of runtime events, and write it out when a task crashes.

- JFR keeps recording data in a circular buffer, bounded by age or size, and can be dumped later; events have thresholds and disabled events are cheap. [Oracle JFR guide](https://docs.oracle.com/en/java/javase/25/jfapi/why-use-jfr-api.html) (the page read covers only the motivation; the buffer and threshold details are (unverified)).
- Virtual threads ship with named runtime events, some on by default with a threshold, some off. [Oracle virtual threads](https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html)

**For Pynkie** (EXTENDS ADR 0014, 0007): every effect already passes through the runtime, so the recorder needs no instrumentation by the author. Events: task start and end, service call, failure raised and handled, span, crash. The crash report carries the last N events as JSON lines in the ADR 0015 stream format. Cost answers: a fixed-size ring holding references and site numbers, with rendering only at dump time; values recorded only in development builds, so production dumps carry no user data. This is distinct from ADR 0007's replay recording, which is opt-in and complete.

## 2. The live task tree can be dumped

**Takeaway:** "what is my program waiting on?" should be one command.

- `jcmd Thread.dump_to_file -format=json` lists each task scope with a parent pointer, so the nesting can be rebuilt. [Oracle structured concurrency](https://docs.oracle.com/en/java/javase/25/core/structured-concurrency.html)
- Kotlin can dump every live coroutine with state and stack. Capturing creation stacks is expensive and discouraged in production; probes without them cost single-digit percent. [kotlinx-coroutines-debug](https://github.com/Kotlin/kotlinx.coroutines/blob/master/kotlinx-coroutines-debug/README.md)

**For Pynkie** (EXTENDS ADR 0006, 0014): child tasks are already scoped, so the tree exists. `pynkie query tasks` (or a signal) prints the tree: task name, current span, the service call it is waiting on, its age. Creation sites are free because ADR 0019 already numbers sites, which avoids Kotlin's creation-stack cost (inference).

## 3. A small set of structured concurrency forms, with timeouts as typed failures

**Takeaway:** decide the names for "all", "first success", "all outcomes" and "timeout" now.

- Java's scopes take a joiner policy: all succeed or throw, first success, await all; timeout is scope configuration. [Oracle](https://docs.oracle.com/en/java/javase/25/core/structured-concurrency.html)
- Use a semaphore to bound concurrency; do not pool cheap tasks. [Oracle](https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html)
- The API went through several incompatible preview rounds before settling (unverified).

**For Pynkie** (NEW: ADR 0006 scopes child tasks but names no combinator): plain functions, no user-written joiner protocol. The failure row shows what can go wrong.

```
Effect.all([a, b, c])            // first failure stops the rest
Effect.allSettled(tasks)         // List<Result<...>>, JavaScript's name
Effect.any(mirrors)              // first success
Effect.map_parallel({ limit: 10 }, fetch, urls)   // name illustrative
Effect.timeout(seconds(2), a)    // adds failure TimedOut
```

JavaScript's `Promise.all`, `allSettled`, `any` are the TypeScript guess (ADR 0017's rule), with the difference that losers are stopped.

## 4. Interruption can never be caught by accident (keep it that way)

- In Kotlin, cancellation is an ordinary exception, so a broad `catch` or `runCatching` swallows it, and cleanup that suspends needs `NonCancellable`. [Cancellation docs](https://kotlinlang.org/docs/cancellation-and-timeouts.html) (page body came back empty; (unverified)).

**For Pynkie** (CONFIRMS ADR 0006, 0014): interruption is not a failure case and `handle` never sees it. Add to the record: cleanup runs uninterruptible, and a catch-all `handle` arm, if one is ever added, excludes interruption. Also state when a pure CPU-bound loop can be stopped, since "only between steps" means it cannot (inference). The step budget of ADR 0036 covers tests only.

## 5. A dropped `Effect` is a diagnostic

**Takeaway:** in a language of effect values, a forgotten `<-` silently does nothing.

- Kotlin added an unused return value checker, with markers for must-use and ignorable functions and `val _ =` to discard. [Docs](https://kotlinlang.org/docs/unused-return-value-checker.html)

**For Pynkie** (NEW: ADR 0022 and 0026 do not decide it): purity makes this simpler than Kotlin. No annotations: any unused binding of type `Effect`, or `Effect` values collected in a `List` that is never sequenced, is an error with a fix. `_ <- e` means run and discard; `_ = e` means deliberately not run. A `do` step whose result is a non-`Unit` value is fine to require `_ <-` or not; decide it explicitly.

## 6. Deprecation carries a machine-applicable replacement

**Takeaway:** editions plus codemods should be usable by library authors, not only the compiler.

- Kotlin's `@Deprecated` has a `replaceWith` code fragment and levels WARNING, ERROR, HIDDEN. [API](https://kotlinlang.org/api/core/kotlin-stdlib/kotlin/-deprecated/)
- Kotlin's evolution principles: announce in version A with tool-assisted migration, apply in B. [Principles](https://kotlinlang.org/docs/kotlin-evolution-principles.html)

**For Pynkie** (EXTENDS the map's "Language editions and codemods" and ADR 0007's fix edits; ADRs name no deprecation form):

```
/** @deprecated use List.sortBy
 *  @replaceWith (key, xs) -> List.sortBy(key, xs) */
pub fn sortOn(key, xs) = ...
```

The replacement is type-checked against the old signature at publish (Kotlin's is an unchecked string, (unverified)). `pynkie migrate` applies all of them. Purity makes inlining a replacement behaviour-preserving, argument duplication aside. This satisfies the map's "user can do what the compiler does" test.

## 7. Libraries can ship unstable APIs that callers must accept

- `@RequiresOptIn` marks an API; users opt in per declaration or file; if the marked type appears in your signature the requirement propagates. [Docs](https://kotlinlang.org/docs/opt-in-requirements.html)

**For Pynkie** (NEW): a stability mark on an export, an allow list in `pynkie.toml`, transitive use listed by a query, like trust markers. Without it every `0.x` design experiment is a major bump.

## 8. Decide how a language feature is trialled before it is permanent

- Java preview features are off by default, need a flag at compile and run time, are stamped into class files, and may change or vanish. [Oracle](https://docs.oracle.com/en/java/javase/25/language/preview-language-and-vm-features.html)
- It works as a safety net: string templates previewed twice and were then withdrawn for lack of consensus on a redesign. [amber-spec-experts](https://www.mail-archive.com/amber-spec-experts@openjdk.org/msg00629.html)
- Kotlin requires opt-in for pre-stable features and marks revoked ones. [Principles](https://kotlinlang.org/docs/kotlin-evolution-principles.html)

**For Pynkie** (CHALLENGES the map's "no extension flags, ever", which is not an ADR): with no trial channel, the first real-world test of a feature is its permanent form. Solution that keeps one language per edition: a separate `next` compiler build that accepts proposals; `pynkie publish` refuses packages built with it, so no dialect reaches the ecosystem. Each proposal ships its codemod out again.

## 9. Conditional and repeated children in list literals (the DSL builder need)

**Takeaway:** Pynkie's UI and config story needs nesting with conditions, without mutable builders.

- Kotlin's type-safe builders use lambdas with receivers; `@DslMarker` was needed because outer receivers leak into inner blocks. [Docs](https://kotlinlang.org/docs/type-safe-builders.html)

**For Pynkie** (EXTENDS ADR 0026): no receivers, so the leak cannot happen. The tree is data. The gap is that `if` requires `else`, so optional children need `...(if (admin) [link] else [])`. Options: an element `if (c) x` allowed only inside a list literal, or `Option` spread `...Option.when(admin, link)`.

```
div([cls("card")], [
  h1([], [text(title)]),
  if (admin) editButton,
  ...List.map(row, items),
])
```

The element form is additive syntax; check it in both Paren and Curry against the map's UI acceptance test.

## 10. Library authors can write the error message

- Scala has `@implicitNotFound` for a custom message when no instance is found. [API](https://www.scala-lang.org/api/3.x/scala/annotation/implicitNotFound.html) (parameters (unverified)).

**For Pynkie** (NEW; supports the map rule that a failed class search is explained in the user's terms): a documentation tag on a class, with the type variable substituted, appended to the compiler's own message, never replacing it, keeping the stable code.

```
/** @missing ${a} cannot be sent to the browser. Derive Encode for it. */
class Encode<a> { ... }
```

## 11. Opaque exports and decoding through the constructor

**Takeaway:** decide how a module keeps an invariant, and make derived codecs respect it.

- Java serialization acts as a hidden public constructor that skips validation; the proposed repair sends reconstruction through constructors, with explicit versioned forms. [Towards better serialization](https://raw.githubusercontent.com/openjdk/amber-docs/master/site/design-notes/towards-better-serialization.md)

**For Pynkie** (NEW: no ADR found for exporting a type without its cases; checked by grep): allow `pub opaque type Email { Email(text: String) }`. Then `derive` for codecs, generators (ADR 0025, 0033) and the map's foreign-value check must use a named validating function or be refused. Purity and no reflection already remove the gadget-chain half of Java's problem.

## 12. A committed public-API file

- Kotlin's binary compatibility validator writes a readable `.api` file that is committed and checked in CI; data classes are fragile in public APIs because adding a field changes generated signatures; inferred return types can drift. [Backward compatibility](https://kotlinlang.org/docs/api-guidelines-backward-compatibility.html)

**For Pynkie** (EXTENDS ADR 0011, which has annotations at publish and an API diff): `pynkie api` writes `api.pnki`, so the diff shows in review before publish, not at it. Include failure and service sets: an inferred or widened `Effect` row is a breaking change TypeScript users will not expect. Closed-versus-open records and adding a case to a public sum type need a stated rule.

## 13. Match diagnostics: dead arms, guards, and one-case tests

- Java rejects a case dominated by an earlier one, does not count guarded cases toward exhaustiveness, and has nested record patterns. [Record patterns](https://docs.oracle.com/en/java/javase/25/language/record-patterns.html); dominance rules (unverified, the page fetched did not contain them). A sealed type that gains a case under separate compilation throws `MatchException` at run time (unverified).

**For Pynkie** (EXTENDS ADR 0017): unreachable arm is an error with a removal fix, matching ADR 0026's handling of dead `handle` arms; guarded arms never count. Applications compile dependencies from source (ADR 0019), which avoids Java's runtime gap; say what a library's JavaScript output throws on an unknown `tag`. TypeScript users narrow with `if`: consider a pattern test that binds, `if (user is Some(u)) ... else ...`, or make the guess an error naming `match` (NEW).

## 14. Answer `?.` and `??`

- Kotlin's null safety is `?.`, `?:` and `!!`; Java-origin values are unchecked "platform types" until annotated. [Nullability guide](https://kotlinlang.org/docs/java-to-kotlin-nullability-guide.html). JSpecify adds an explicit "unspecified" state. [JSpecify](https://jspecify.dev/docs/user-guide/)
- Kotlin's rich errors proposal (in review) reuses `?.` to propagate typed errors. [KEEP-0441](https://github.com/Kotlin/KEEP/blob/main/proposals/KEEP-0441-rich-errors-motivation.md)

**For Pynkie** (NEW: no ADR mentions either operator): these are the first things a TypeScript writer types on an `Option`. Per ADR 0017 they are either defined (`user?.address?.city` maps or binds over `Option`; `x ?? fallback` is `Option.getOr`) or errors naming the fix. Defining them is the ambitious answer; `!!` should stay absent. Foreign side: the binding generator marks unknown nullability as `Option` and lists it for hand refinement, never a silent platform type (EXTENDS ADR 0005).

## 15. Dependencies: immutable, verified, never silently picked

- Maven Central never modifies or removes a published component. [Immutability](https://central.sonatype.org/publish/requirements/immutability/)
- Maven picks the nearest version in the graph, then first declared, so an older version can win. [Dependency mechanism](https://maven.apache.org/guides/introduction/introduction-to-dependency-mechanism.html)
- Scala build tools evict all but one version; breaks then surface late, and library authors run MiMa. [Guide](https://docs.scala-lang.org/overviews/core/binary-compatibility-for-library-authors.html)
- Gradle offers checksum and signature verification. [Docs](https://docs.gradle.org/current/userguide/dependency_verification.html)
- Version catalogs are requests, not guarantees. [Docs](https://docs.gradle.org/current/userguide/version_catalogs.html)

**For Pynkie** (EXTENDS ADR 0015 "own resolver"; conflict rule not found in ADRs): one version of each Pynkie package per program (which one instance per type needs anyway); highest compatible wins, and an incompatible pair is an error naming both paths; `pynkie why <pkg>`; integrity hashes in the lockfile; registry provenance shown.

## 16. The build is data, never code

- Gradle's configuration cache needs code changes and bytecode rewriting to learn what arbitrary build scripts read. [Docs](https://docs.gradle.org/current/userguide/configuration_cache.html)

**For Pynkie** (CONFIRMS ADR 0024). EXTENDS it: state that compiling a Pynkie dependency never runs its code or npm install scripts, and that code generation, if added, is a declared step with declared inputs and outputs so it can be cached.

## 17. In-file dependencies: comments, and one file only

- Scala CLI writes `//> using dep ...` comments, but directives in any file affect the whole scope, which the docs warn is hard to maintain; old spellings are being removed. [Using directives](https://scala-cli.virtuslab.org/docs/guides/introduction/using-directives/)

**For Pynkie** (EXTENDS ADR 0015, syntax undecided): prefer a real top-of-file form that both syntaxes parse and `fmt` checks, not a magic comment, and keep ADR 0015's rule that projects cannot declare them.

```
use "npm:zod@^4"
```

## 18. Scala 3's migration, as a checklist for editions

- Scala 3 reads 2.13 libraries, and a TASTy reader let 2.13 read Scala 3 ones as a temporary bridge; it could not represent newer features and ended at 3.8, when the standard library moved to Scala 3. [TASTy reader state](https://www.scala-lang.org/blog/state-of-tasty-reader.html)
- All 2.13 macros had to be rewritten. [Metaprogramming guide](https://docs.scala-lang.org/scala3/guides/migration/compatibility-metaprogramming.html) (search excerpt).
- The `given` syntax changed again in 3.6, with the old form to be phased out. [Givens](https://docs.scala-lang.org/scala3/reference/contextual/givens.html)

**For Pynkie** (EXTENDS the map's editions items): the standard library must stay buildable by the edition rules its oldest consumer understands, or the module interface needs a versioned, edition-neutral form. Source dependencies (ADR 0019) avoid most binary compatibility pain (CONFIRMS). No syntax respelling without a codemod in the same release.

## Traps to avoid

- **One mechanism, many meanings.** Scala 2 `implicit` served conversions, parameters and extensions, and was split into separate forms ([givens](https://docs.scala-lang.org/scala3/reference/contextual/givens.html); the motive is (unverified)). Keep instances and services distinct.
- **Exposing compiler internals to macros** freezes them or breaks every macro (Scala 2 to 3, above).
- **Public API signatures shaped by library machinery**, as in pre-2.13 `CanBuildFrom` (unverified). Hover types are an interface.
- **Capturing and processing coupled in one syntax** (Java string templates; [Goetz proposal as summarised](https://www.mail-archive.com/amber-spec-experts@openjdk.org/msg00629.html)). If tagged strings (SQL, HTML) come, make the literal a value that ordinary functions consume. EXTENDS ADR 0017, whose `${ }` always converts to text, so a safe SQL literal is not expressible today.
- **Thread-locals as ambient context** age badly with cheap tasks ([Oracle](https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html)). Services already cover this (CONFIRMS ADR 0014); request-scoped values should be services provided per task.
- **Records that generate positional API** (`copy`, `componentN`) break on field changes ([Kotlin](https://kotlinlang.org/docs/api-guidelines-backward-compatibility.html)). Pynkie's positional case patterns (ADR 0017) have the same hazard for public sum types: adding a field breaks every matcher. Consider allowing named patterns.
- **Debugger-invisible variables** from coroutine compilation ([Kotlin](https://kotlinlang.org/docs/debug-coroutines-with-idea.html)): test that twins (ADR 0013) keep locals inspectable.
- **Blocking hidden under cheap tasks** (pinning). The JavaScript analogue is a `sync` foreign call that blocks the event loop; the flight recorder should report long ones.

## Not covered

- Helpful NullPointerExceptions (JEP 358) and Javadoc snippets (JEP 413): pages not retrieved.
- Scala 3 `-explain` and error codes, explicit-nulls and capture checking, Scala.js and Kotlin/JS interop, Kotlin Multiplatform `expect`/`actual`, Compose, Amper, Declarative Gradle, sbt, K2 rollout method, GraalVM native image. The last two and `expect`/`actual` are worth a pass for the native target.
