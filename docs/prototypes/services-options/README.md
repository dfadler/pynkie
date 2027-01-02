# Services, main and foreign code: option sheet

Prepared for [Services, main and foreign code: the rest of working with effects](https://github.com/dfadler/pynkie/issues/38). It lays out thirteen decisions and chooses none. The ticket asks five questions and its comment adds the crash questions carried over from ADR 0012; decisions 11 to 13 are ones the sheet found the ticket also needs.

| Ticket question | Decisions |
|---|---|
| How a service is defined and named | 1, 11, 12 |
| What `main` receives from the platform | 2, 3, 4 |
| What a foreign declaration says about services | 5 |
| What a failure carries about where it happened | 6 |
| Limiting "never used" warnings | 7 |
| What a crash is, whether the runtime observes it, boundary checks (ADR 0012) | 8, 9 |
| How tests substitute services (ADR 0006) | 10 |
| Debug output from pure code (found in `docs/research/elm-lessons-for-pynkie.md`) | 13 |

Every claim about another language links to the page it was read on, on 2026-12-29. A sentence tagged *(memory)* is unverified recall; one tagged *(inference)* is this sheet's own reasoning and no language was found doing it. Both kinds are gathered under [Not verified](#not-verified).

## What the sheet rests on

| claim | source | status |
|---|---|---|
| `Effect<Value, Failures, Services>`; failures and services inferred and merged; `main` refused while a failure case is unhandled or a service unprovided; a service name has one type within an effect; tests substitute by providing | ADR 0006, read this session | verified |
| Crashes are a second, untyped channel with a trace; cleanup always runs; a crash during cleanup is reported beside the original | ADR 0006 | verified |
| A foreign function returns `Effect` unless trust-marked; a declaration says whether a `throw` is a typed failure or a crash; values are checked at the boundary and a mismatch names the binding; foreign declarations are per target; the standard library uses no capability a user package lacks; behaviour is the same in every build mode | ADR 0005 | verified |
| `effect provide { ... }` and `effect handle { ... }` are postfix forms; `name <- effect` is a step | ADR 0008 | verified |
| Every diagnostic has a code and an applicable fix; a development build can record effects and replay them in place of the services; the test runner is part of the compiler | ADR 0007 | verified |
| The closed crash list: stack or memory exhaustion, a target's size limit, explicit crash, a hole in a development build, integer overflow, integer division or remainder by zero | ADR 0012 on `origin/adr-0012-built-in-types` (unmerged) | verified |
| The row checker reported "service never used" at `main` when the platform offered four services and the program used two | [effect-failures prototype](https://github.com/dfadler/pynkie/blob/prototype/effect-failures/docs/prototypes/effect-failures/README.md), read this session | verified |
| `pynkie run` exits with the program's own exit code | [cli-options sheet](https://github.com/dfadler/pynkie/blob/prototype/cli-options/docs/prototypes/cli-options/README.md), an assumption there, not a decision | unverified |
| What other languages do | the linked pages; Effect links are to its v3 docs, which the site now labels a previous version | as each sentence states |

## Conventions in the samples

- Each sample shows Paren first, then Curry. `//` and `--` comments, `fn`, `pub`, `type`, `service`, `foreign`, `fail`, `crash` and every library name are placeholders. Spelling them is not part of this ticket except where a decision says so.
- `Effect<V, F, S>` is written the same in both syntaxes, as ADR 0008 shows it. A failure set is written `[NotFound, Denied]` and a set of services `{ fs: FileSystem }`; `..e` and `..r` mark the open part. That notation is the effect-failures prototype's and is not decided.
- The running example is the first program: a line counter that prints `notes.txt: 12 lines` and exits non-zero when the file is missing.

## 1. How a service is defined and named

The question has two halves: what kind of thing a service is, and what tells apart two services of one shape, such as an application log and an audit log.

### 1A. A record type; the field name in the services record is the service's name

```text
// Paren
type Logger = { write: String -> Effect<Unit> }
fn save(order: Order): Effect<Unit, [Denied], { audit: Logger, log: Logger }> = ...
pub main = app provide { audit: fileLogger("audit.log"), log: stderrLogger }

-- Curry
type Logger = { write : String -> Effect<Unit> }
save : Order -> Effect<Unit, [Denied], { audit : Logger, log : Logger }>
pub main = app provide { audit: fileLogger "audit.log", log: stderrLogger }
```

- Optimises: nothing new in the language. This is what ADR 0006 and the row checker already have, and `provide` already takes a record. Two services of one shape differ by field name.
- Costs: field names are one flat namespace across every package. Two libraries that both ask for `log` with different types cannot be sequenced (ADR 0006: one type per name), and two that ask for `log` with the same type silently share one logger. A service has no definition to jump to or document.
- How others answer: PureScript's `run` names effects by row label and selects one with a label proxy ([README](https://github.com/natefaubion/purescript-run)). ZIO keys the environment by type, so a second service of the same type replaces the first, and its docs reach for a map with a key when several are wanted ([ZEnvironment](https://zio.dev/reference/contextual/zenvironment/#providing-multiple-instance-of-the-same-interface)). To pay the cost here: a renaming form at `provide` (`provide { log as audit: ... }`) and a convention of package-prefixed labels *(inference)*.

### 1B. A `service` declaration: a named thing that belongs to a module

```text
// Paren
pub service Logger { write: String -> Effect<Unit> }
pub service Audit = Logger                      // same shape, a second name
fn save(order: Order): Effect<Unit, [Denied], { Audit, Logger }> = ...
pub main = app provide { Audit: fileLogger("audit.log"), Logger: stderrLogger }

-- Curry
pub service Logger { write : String -> Effect<Unit> }
pub service Audit = Logger
save : Order -> Effect<Unit, [Denied], { Audit, Logger }>
pub main = app provide { Audit: fileLogger "audit.log", Logger: stderrLogger }
```

- Optimises: a service is declared before use exactly as a failure case is (ADR 0006), so the two rows of an `Effect` follow one rule. Names resolve through imports (ADR 0011), so two packages cannot collide. There is a definition to jump to, document and list (ADR 0007). Decision 11's accessors and decision 5B need a declaration to hang on.
- Costs: one more declaration form, in both syntaxes. Two services of one shape need a second declaration. A service cannot be invented inline in a test.
- How others answer: Effect declares a service as a class carrying a string identifier, and the identifier, not the shape, is what the runtime matches on ([Services](https://effect.website/docs/requirements-management/services/#creating-a-service); v4 renames the form but keeps the identifier, [v4 Services](https://effect.website/docs/v4/requirements-management/services#creating-a-service)). Unison keeps two structurally identical declarations apart by adding a generated identifier when one is marked `unique` ([unique types](https://www.unison-lang.org/docs/language-reference/unique-types/); the page speaks of types, not abilities). Haskell's `effectful` wraps an effect in `Labeled` so several of one effect coexist ([Effectful.Labeled](https://hackage.haskell.org/package/effectful-core/docs/Effectful-Labeled.html)). Koka declares a `named effect`, binds each handler instance to a value, and calls the operation on that value (`f1.read-line()`, `f2.read-line()`), so the instance is chosen by an ordinary name ([sample `named/file.kk`](https://github.com/koka-lang/koka/blob/dev/samples/handlers/named/file.kk)).

### 1C. A type class describes the service; the services parameter carries the instance

```text
// Paren
class FileSystem<s> { read: String -> Effect<String, [NotFound, Denied], s> }
fn load(path: String): Effect<Config, [NotFound, Denied, BadSyntax], s> where FileSystem<s> = ...

-- Curry
class FileSystem s { read : String -> Effect<String, [NotFound, Denied], s> }
load : FileSystem s => String -> Effect<Config, [NotFound, Denied, BadSyntax], s>
```

- Optimises: no third kind of declaration beside types and type classes (ADR 0003), and the optimiser can specialise a service call away.
- Costs: one instance per type per type class (ADR 0003) means a test substitutes by choosing a different `s`, not by providing a value, which amends ADR 0006. Two services of one shape need a wrapper type each. `provide` no longer removes a name from a record, so the built-in form of ADR 0008 has nothing to do.
- How others answer: `effectful` lists effects in a type-level list with a membership constraint and supplies an implementation with `interpret` ([Effectful.Dispatch.Dynamic](https://hackage.haskell.org/package/effectful-core/docs/Effectful-Dispatch-Dynamic.html#v:interpret)). Haskell's `rio` library puts application code in `RIO env`, which it describes as a reader over `IO`, and has a function ask for one part of the environment through a `Has...` type class on `env` instead of naming a concrete environment ([rio README](https://github.com/commercialhaskell/rio)).

Sub-questions for any option: whether a service function's failure set is closed (the effect-failures prototype found a named record type has nowhere to put the open part, so the library function widens it once), and whether a service function may itself need services (decision 12).

## 2. What `main` is, and how arguments and environment reach it

### 2A. `main` is an effect; arguments and environment are services

```text
// Paren
pub main: Effect<Unit, [], Cli.Services> = {
  args <- Args.list()
  home <- Env.get("HOME")
  ...
}

-- Curry
pub main : Effect<Unit, [], Cli.Services>
pub main = { args <- Args.list; home <- Env.get "HOME"; ... }
```

- Optimises: `main` has one shape on every platform. A test provides fake arguments like any other service. A function that reads the environment says so in its type.
- Costs: any function, at any depth, can ask for the arguments, so parsing them is not confined to `main`.
- How others answer: Haskell reads them with an action anywhere in `IO` ([System.Environment](https://hackage.haskell.org/package/base/docs/System-Environment.html#v:getArgs)). ZIO makes them a service, `ZIOAppArgs` ([ZIOApp](https://zio.dev/reference/core/zioapp/#accessing-command-line-arguments)). Unison's `getArgs` needs the `IO` ability ([running programs](https://www.unison-lang.org/docs/usage-topics/running-programs/#running-a-main-function)). Koka's `get-args` carries the non-determinism effect ([std/os/env](https://koka-lang.github.io/koka/doc/std_os_env.html#get_args)). Effect reads configuration from environment variables through a default provider that can be swapped ([Configuration](https://effect.website/docs/configuration/#basic-configuration-types)). PureScript's Node binding has `argv :: Effect (Array String)` and `lookupEnv :: String -> Effect (Maybe String)` ([Node.Process](https://github.com/purescript-node/purescript-node-process/blob/master/src/Node/Process.purs)).

### 2B. `main` is a function of a start record the platform fills in

```text
// Paren
pub fn main(start: Cli.Start): Effect<Unit, [], Cli.Services> = ...
// Cli.Start = { args: List<String>, env: Map<String, String>, cwd: Path }

-- Curry
pub main : Cli.Start -> Effect<Unit, [], Cli.Services>
pub main start = ...
```

- Optimises: start-up data is plain data that only `main` holds and passes on, so a pure argument parser is tested with no service at all.
- Costs: the data is passed down by hand, and `main`'s parameter type differs per platform.
- How others answer: Roc's command-line platform gives `main!` the argument list, without the program name ([basic-cli `platform/main.roc`](https://github.com/roc-lang/basic-cli/blob/main/platform/main.roc)). Elm passes flags from the host into `init`, including for a headless `Platform.worker` ([flags](https://guide.elm-lang.org/interop/flags.html), [Platform, elm/core 1.0.5](https://package.elm-lang.org/packages/elm/core/1.0.5/Platform)).

### 2C. A platform is a package that declares what `main` must be

```text
// Paren: in package @pynkie/cli
pub platform Cli {
  main: Start -> Effect<Unit, [Exit], Services>
  services: { fs: FileSystem, console: Console, clock: Clock, env: Env }
}
// the application's manifest names the platform; a browser platform declares init, update and view

-- Curry
pub platform Cli {
  main : Start -> Effect<Unit, [Exit], Services>
  services : { fs : FileSystem, console : Console, clock : Clock, env : Env }
}
```

- Optimises: a command-line tool, a server, a browser application and a worker each get an entry point that fits (ADR 0002 is general-purpose; ADR 0005 runs on Node, browsers, Deno and Bun). Nothing in the language assumes a process, arguments or an exit code, which is what ADR 0005 asks of a native target. 2A and 2B become choices each platform makes.
- Costs: the largest design. A library that names a platform's services is tied to that platform.
- How to pay: service declarations live in ordinary packages and a platform only supplies implementations, so a library depends on `FileSystem`, not on `Cli` *(inference)*. A platform must be an ordinary package of foreign declarations, or it breaks ADR 0005's rule that the standard library has no private capability.
- How others answer: in Roc an application has exactly one platform, which supplies every I/O primitive and states what the application must provide; some platforms ask for entry points other than `main!` ([Platforms](https://www.roc-lang.org/platforms)).

## 3. Which services are provided by default, and whether they show in types

### 3A. None. `main` provides the platform's services itself

```text
// Paren
pub main = run(start) provide Cli.services

-- Curry
pub main = run start provide Cli.services
```

- Optimises: no special case. `main` is the one place a reader sees what the program is given.
- Costs: a line every program repeats, and it is the line that set off the "service never used" warning in the checker (decision 7).

### 3B. The runtime provides the platform's set to `main`; every use still shows in types

```text
// Paren
pub main: Effect<Unit, [], Cli.Services> = ...    // closed: these and no others
fn count(path: String): Effect<Int, [NotFound, Denied], { fs: FileSystem, ..r }> = ...

-- Curry
pub main : Effect<Unit, [], Cli.Services>
count : String -> Effect<Int, [NotFound, Denied], { fs : FileSystem, ..r }>
```

- Optimises: no boilerplate, and a type still says which code reads the clock or the disk, which ADR 0007 counts on for deterministic checks.
- Costs: types of deep functions grow with each default service they touch.
- How to pay: the hover summary of ADR 0006 folds platform services into one word, and the expanded-type command shows the rest.
- How others answer: Roc, where the platform is the only source of effects ([Platforms](https://www.roc-lang.org/platforms)).

### 3C. A small ambient set that never appears in types

```text
// Paren
fn stamp(line: String): Effect<String> = { now <- Clock.now(); pure("${now} ${line}") }

-- Curry
stamp : String -> Effect<String>
stamp line = { now <- Clock.now; pure "${now} ${line}" }
```

- Optimises: short types for the services nearly every program uses.
- Costs: `Effect<String>` no longer means "needs nothing". Substituting an ambient service needs a second mechanism beside `provide`.
- How others answer: Effect has five default services (clock, configuration provider, console, random, tracer) that leave the requirements parameter empty ([Default Services](https://effect.website/docs/requirements-management/default-services/)). ZIO 2 has four (console, clock, random, system) that never appear in the environment type; they are replaced with `withClock` and its siblings, and providing a clock layer does not change what the clock functions use ([Built-in services](https://zio.dev/reference/services/#replacing-a-built-in-service)).

## 4. How the exit code is set

ADR 0006 refuses `main` while a failure case is unhandled, so "missing file exits 1" must be written somewhere.

### 4A. `main` produces the exit code as its value

```text
// Paren
pub main: Effect<ExitCode, [], Cli.Services> = {
  result <- count(path) handle { NotFound(_) -> pure(None) }    // sketch
  match result { Some(n) -> ok(n); None -> pure(ExitCode(1)) }
}

-- Curry
pub main : Effect<ExitCode, [], Cli.Services>
```

- Optimises: no new idea; the code is a value like any other. ADR 0006 stands as written.
- Costs: every early exit has to be threaded back to `main`'s last expression, and printing the message is separate from choosing the code.

### 4B. The platform names the failure cases `main` may end in

```text
// Paren
pub fn main(start: Cli.Start): Effect<Unit, [Exit], Cli.Services> = {
  text <- File.read(path) handle { NotFound(_) -> fail(Exit(1, "${path}: no such file")) }
  ...
}

-- Curry
pub main : Cli.Start -> Effect<Unit, [Exit], Cli.Services>
pub main start = {
  text <- File.read path handle { NotFound _ -> fail (Exit 1 "${path}: no such file") }
  ...
}
```

- Optimises: an early exit from any depth is an ordinary typed failure, cleanup runs, and a test can assert on `Exit(1, _)`.
- Costs: amends ADR 0006's wording, from "no unhandled case at `main`" to "only the cases the platform declares". A library can fail with `Exit` and so decide the program's exit code.
- How to pay: `Exit` belongs to the platform package, so a library that names it has declared a dependency on that platform.
- How others answer: Roc's `basic-cli` types `main!` as ending in `Exit(code)`, `Interrupted` or anything else; success exits 0, `Exit` exits with its code, and any other error is printed to standard error and exits 1 ([`platform/main.roc`](https://github.com/roc-lang/basic-cli/blob/main/platform/main.roc)). Effect's `runMain` logs the error and exits 1 for a failure by default, with the code adjustable ([Runtime](https://effect.website/docs/platform/runtime/#running-your-main-program-with-runmain)).

### 4C. An effect that ends the program

```text
// Paren
NotFound(_) -> Process.exit(1)      // Process.exit: Int -> Effect<Never, [], { process: Process }>

-- Curry
NotFound _ -> Process.exit 1
```

- Optimises: familiar, and usable where no failure type reaches `main`.
- Costs: a third way for a task to end, beside finishing and failing. It must still run cleanup (ADR 0006), which makes it a failure in all but name. Called in a child task, it needs a rule.
- How others answer: Haskell implements `exitWith` as throwing an exception, so cleanup handlers see it, and outside the main thread it does not end the process ([System.Exit](https://hackage.haskell.org/package/base/docs/System-Exit.html#v:exitWith)). ZIO's `exit(code)` ends the process at once on the JVM, so the finalizers of `run` do not run; a `run` that succeeds exits 0 whatever value it returns, and one that fails logs the cause and exits 1 ([`ZIOApp.scala`](https://github.com/zio/zio/blob/series/2.x/core/shared/src/main/scala/zio/ZIOApp.scala)). PureScript's Node binding has both shapes: `exit' :: Int -> Effect a`, and `setExitCode :: Int -> Effect Unit`, which lets the program finish normally ([Node.Process](https://github.com/purescript-node/purescript-node-process/blob/master/src/Node/Process.purs)). `setExitCode` is a fourth shape to weigh: it needs no change to ADR 0006 and skips no cleanup, at the cost of hidden state.

Sub-questions: which code a crash exits with (decision 8), and the code for an interrupt signal, which Roc maps to 128 plus the signal number on Unix (same file as above).

## 5. What a foreign declaration says about services

### 5A. Nothing. A foreign function needs no service; services are built from foreign functions in Pynkie

```text
// Paren
foreign js "node:fs/promises" readFile(path: String): Effect<String, [NotFound, Denied]>
pub nodeFs: FileSystem = { read: readFile }

-- Curry
foreign js "node:fs/promises" readFile : String -> Effect<String, [NotFound, Denied]>
pub nodeFs : FileSystem
pub nodeFs = { read: readFile }
```

- Optimises: the smallest foreign declaration, and the binding generator of ADR 0005 emits it unchanged.
- Costs: any package may call `readFile` directly. Its type says it needs nothing, a test cannot substitute it, and the promise of ADR 0006 ("the function under test is unchanged") holds only for code that went through the service.
- How to pay: a command that lists every foreign call reachable outside a service implementation, beside the trust-marker list of ADR 0007 *(inference)*. Recording (ADR 0007) happens at the foreign boundary in any case.
- How others answer: this is the common design. Effect's constructors for wrapping outside code leave the requirements empty ([Creating Effects](https://effect.website/docs/getting-started/creating-effects/#sync)), ZIO's `attempt` imports a call that may throw with no environment ([ZIO](https://zio.dev/reference/core/zio/#synchronous)), and PureScript types a side-effecting import with `Effect` and tells the author the type is theirs to get right ([FFI guide](https://github.com/purescript/documentation/blob/master/guides/FFI.md)). Koka's `extern` states an effect in its signature and gives a body per target (`c`, `cs`, `js`), which is the shape ADR 0005 describes ([`std/os/env.kk`](https://github.com/koka-lang/koka/blob/dev/lib/std/os/env.kk)).

### 5B. A foreign declaration is always the implementation of a declared service

```text
// Paren
pub service FileSystem { read: String -> Effect<String, [NotFound, Denied]> }
foreign js "./fs.node.js" nodeFs: FileSystem        // each field is checked at the boundary
foreign native "fs.o" nativeFs: FileSystem

-- Curry
pub service FileSystem { read : String -> Effect<String, [NotFound, Denied]> }
foreign js "./fs.node.js" nodeFs : FileSystem
foreign native "fs.o" nativeFs : FileSystem
```

- Optimises: every outside effect is named in types and substitutable in tests. "Foreign declarations are per target" (ADR 0005) becomes one service with an implementation per target, and a platform (2C) is a set of them.
- Costs: binding one npm function needs a service around it, and the binding generator has to invent a service per package or module. Needs 1B.
- How to pay: the generator emits one service per `.d.ts` module, named after it, and a trust-marked pure foreign function stays outside the rule *(inference)*.
- How others answer: Roc, where an application can do no I/O its platform does not offer ([Platforms](https://www.roc-lang.org/platforms)). Unison's planned foreign interface is described as exposing foreign APIs as abilities, and as early work ([FAQ](https://www.unison-lang.org/docs/usage-topics/general-faqs/)).

### 5C. Every unwrapped foreign call needs one catch-all service

```text
// Paren
foreign js "node:fs/promises" readFile(path: String): Effect<String, [NotFound, Denied]>
// inferred: Effect<String, [NotFound, Denied], { foreign: Foreign }>
test("counts", count("a.txt") provide { fs: fakeFs })     // refused if anything still needs `foreign`

-- Curry
foreign js "node:fs/promises" readFile : String -> Effect<String, [NotFound, Denied]>
test "counts" (count "a.txt" provide { fs: fakeFs })
```

- Optimises: declarations as short as 5A, with honest types. A test that provides no `Foreign` cannot reach the outside world, and the compiler says so.
- Costs: coarse: the type says "something foreign", not what. One more service that is always present at `main`. A service implementation has to discharge `foreign` so it does not leak into every caller; that needs a rule for who may provide it.
- How others answer: PureScript's removed `Eff` rows were the fine-grained version of this and were dropped; the repository's own note records that ([PureScript pain points](https://github.com/dfadler/pynkie/blob/prototype/cli-options/docs/research/purescript-pain-points-and-criticism.md)) *(memory for the reasons)*.

## 6. What a failure carries about where it happened

ADR 0006 already gives a crash a trace. This is about typed failures.

### 6A. Nothing: a failure is its value

```text
// Paren
fail(NotFound(path))        // a handler sees NotFound(path) and no more

-- Curry
fail (NotFound path)
```

- Optimises: zero cost. Failures are plain values: comparable, serialisable, and identical on every target.
- Costs: "which of the six reads raised this `NotFound`" has no answer at run time.
- How to pay: the recording of ADR 0007 replays the run to the failing step.
- How others answer: Unison's `Failure` holds a type link, a message and a payload ([error handling](https://www.unison-lang.org/docs/fundamentals/abilities/error-handling/)); Koka's exception holds a message and an info value ([std/core/exn](https://koka-lang.github.io/koka/doc/std_core_exn.html#throw)). Neither page mentions a trace. Elm's and Roc's result values carry only what the program puts in them *(memory)*.

### 6B. A trace kept beside the value: where it was raised and the steps it passed

```text
// Paren
text <- File.read(path)
// when the failure reaches main unhandled, or a tool asks:
//   NotFound("notes.txt")
//     raised  Std.File.read          File.p.pnk:41
//     through Lines.countFile        Lines.p.pnk:12
//     through Main.main              Main.p.pnk:6

-- Curry
text <- File.read path
```

- Optimises: every failure can be located with no code written. The Haskell lessons note in this repository asks for exactly this, on the grounds that it is cheap to design in and hard to retrofit.
- Costs: memory and time per failure, including failures used as ordinary control flow. If a program could read the trace, two builds would have to produce the same one (ADR 0005).
- How to pay: the trace is not part of the value: `handle` arms and equality never see it; only the runtime's report and the tools do. Each raise site and each `<-` step has a location known at compile time, so a failing step appends one constant and a succeeding step pays nothing *(inference)*.
- How others answer: ZIO attaches a stack trace, with method, file and line, to each failure, defect and interruption in a cause ([Cause](https://zio.dev/reference/core/cause/#traces-and-log-context)). Its methods take an implicit `Trace` that encodes a location, a file and a line ([`Trace.scala`](https://github.com/zio/zio/blob/series/2.x/core/shared/src/main/scala/zio/Trace.scala)); that a compile-time macro fills it in is *(memory)*. Haskell's `HasCallStack` is the opt-in version: a function asks for it in its type, it is never inferred, and the stack stops at the first function that did not ask ([GHC user guide](https://ghc.gitlab.haskell.org/ghc/doc/users_guide/exts/callstack.html)), which is why this option captures always.

### 6C. Spans: named regions that a failure records, shared with tracing

```text
// Paren
fn countFile(path: String) = span("count file", { path }) {
  text <- File.read(path)
  pure(Lines.count(text))
}

-- Curry
countFile path = span "count file" { path } {
  text <- File.read path
  pure (Lines.count text)
}
```

- Optimises: one mechanism gives failure location, timing and distributed tracing, with names a person chose.
- Costs: someone has to place and name spans, and entering and leaving a span costs on the success path.
- How to pay: the compiler opens a span per exported function, named from the function, and the tracer is a service whose default does nothing, so the cost is a call that can be removed *(inference)*.
- How others answer: Effect adds a span with `withSpan`; a failure inside it marks the span as an error and records the exception ([Tracing](https://effect.website/docs/observability/tracing/#span-capturing-an-error)), and its tracer is one of the default services (decision 3C). In Effect v4, `Effect.fn("name")` wraps a function so each call opens a span of that name and captures its call site, and `Effect.fnUntraced` does neither ([`Effect.ts`](https://github.com/Effect-TS/effect/blob/main/packages/effect/src/Effect.ts)), which is the compiler-placed span above done by hand. ZIO's cause carries the active log spans as well as the trace (link above). 6B and 6C combine.

## 7. How "never used" warnings are limited

Two warnings exist in the checker: a `provide` of a service the effect does not need, and a `handle` arm for a case the effect cannot end in. The first fired at `main`.

### 7A. Warn only where the record or the arms are written out in place

```text
// Paren
app provide Cli.services                      // a named value: never warned
app provide { fs: fakeFs, clock: fixed }      // written out: warned if `clock` is not needed

-- Curry
app provide Cli.services
app provide { fs: fakeFs, clock: fixed }
```

- Optimises: one rule, no annotation. It is the limit the prototype itself proposed.
- Costs: moving a record into a `let` silences the warning. A shared test fixture is a named value, so its unused services are never reported.

### 7B. Warn everywhere, with a written "may be unused" on the provider

```text
// Paren
app provide ..Cli.services                    // `..` reads: whichever of these are needed
app provide { fs: fakeFs, ..testDefaults }

-- Curry
app provide ..Cli.services
app provide { fs: fakeFs, ..testDefaults }
```

- Optimises: the reader sees which provisions are exact and which are a pool to draw from.
- Costs: new syntax in a form ADR 0008 has just settled, and under 3B the platform's provision is implicit, so there is nothing to mark.
- How others answer: ZIO's automatic layer wiring reports an unused layer as a compile-time warning, and the program still compiles ([automatic layer construction](https://zio.dev/reference/di/automatic-layer-construction/#compile-time-errors-and-warnings)). GHC's warning for a constraint a function does not use is not in its default or `-Wall` groups, and the documented way to keep one deliberately is a dead binding that uses it ([using warnings](https://ghc.gitlab.haskell.org/ghc/doc/users_guide/using-warnings.html#ghc-flag-Wredundant-constraints)).

### 7C. Split them: an impossible handler arm is an error, an unused service is a warning under 7A

```text
// Paren
pure(1) handle { NotFound(_) -> pure(0) }     // error: this effect cannot end in NotFound
count(p) handle { NotFound(_) -> pure(0) }    // fine, even when the failure set is open

-- Curry
pure 1 handle { NotFound _ -> pure 0 }
count p handle { NotFound _ -> pure 0 }
```

- Optimises: the dangerous slip. The effect-failures prototype found a wrong arm is caught only by this note, so it is made an error; cases are declared (ADR 0006), so the arm is known to be impossible and not merely misspelt. Over-providing is harmless and stays quiet.
- Costs: generic code whose failure set is open must never be reported, so the rule is "known not to contain the case", which needs stating precisely. Deleting a failing call can turn a handler into a compile error.
- How to pay: the diagnostic carries the fix that removes the arm (ADR 0007).
- How others answer: Effect's language service has a diagnostic for handling errors on an effect that cannot fail (`catchUnfailableEffect`) and lists none for services that are not needed ([language-service README](https://github.com/Effect-TS/language-service#diagnostics)).

## 8. What a crash is at run time, and whether the runtime can observe one

ADR 0006 fixes three things: crashes are untyped, they carry a trace, and cleanup runs. Open: how far a crash reaches, and who can see it.

### 8A. A crash ends the program

```text
// Paren
total = a + b          // overflow: cleanup runs, the trace is printed, the process exits with a fixed code

-- Curry
total = a + b
```

- Optimises: one meaning on every target. No program logic can depend on a crash, so the compiler may reorder or merge checks, and a native target can abort.
- Costs: a server stops for one request's overflow. The test runner cannot be written in Pynkie without a private capability (ADR 0005 forbids one), since a crashing test would end the run.
- How others answer: Roc's `crash` cannot be caught and the platform decides what follows; overflow and integer division by zero are crashes there too ([tutorial](https://www.roc-lang.org/tutorial#crashing)). Elm's `Debug.todo` raises an error no Elm code can catch ([Debug, elm/core 1.0.5](https://package.elm-lang.org/packages/elm/core/1.0.5/Debug)). In Koka the question does not arise for arithmetic: integers are arbitrary precision and division by zero is defined ([std/core/int](https://koka-lang.github.io/koka/doc/std_core_int.html#divmod)). Elm's kernel crashes on `modBy 0` and computes integer division as `(a / b) | 0`, which gives 0 for a zero divisor ([`Kernel/Basics.js`](https://github.com/elm/core/blob/master/src/Elm/Kernel/Basics.js); the 0 is read from the code, the docs do not state it).

### 8B. A crash ends the task it happened in; the parent observes it at the task boundary

```text
// Paren
outcome <- Task.await(child)           // Outcome<a, f> = Done(a) | Failed(f) | Crashed(CrashReport)
match outcome { Crashed(report) -> respond(500, report.summary); ... }

-- Curry
outcome <- Task.await child
match outcome { Crashed report -> respond 500 report.summary; ... }
```

- Optimises: servers, supervisors and the test runner are ordinary libraries. `handle` still sees only typed failures, so crashes do not become a control-flow channel inside a task.
- Costs: stack and memory exhaustion happen at different points on different targets, so a program that observes them behaves differently per target, against ADR 0005 and ADR 0012.
- How to pay: split the closed list. Overflow, division by zero, explicit crash, holes and size limits are deterministic and observable at the boundary; stack and memory exhaustion are fatal and end the program as in 8A. The stack-safety prototype's rerun-on-overflow may remove stack exhaustion from what a program can meet at all.
- How others answer: ZIO has exactly this split. A defect can be caught at an edge, and its docs advise doing so only at boundaries such as a plugin host; a fatal error (the JVM's stack overflow and out-of-memory family) is caught by no operator, and the runtime prints the trace and exits without running finalizers ([defects](https://zio.dev/reference/error-management/recovering/catching#catching-defects), [fatal errors](https://zio.dev/reference/error-management/types/fatals/)). Effect gives the same advice for its defects ([unexpected errors](https://effect.website/docs/error-management/unexpected-errors/#catching-all-defects)).

### 8C. Any effect can be asked for its outcome, crashes included

```text
// Paren
outcome <- Effect.outcome(parse(input))        // anywhere, not only at a task boundary

-- Curry
outcome <- Effect.outcome (parse input)
```

- Optimises: the most control, with no task needed to contain a risky call.
- Costs: crashes become a second way to signal expected problems, untyped. Which of two crashing sub-expressions is reported becomes observable, which fixes evaluation order against the optimiser.
- How others answer: Effect's `sandbox` and `exit` and ZIO's `sandbox` expose the whole cause anywhere ([sandboxing](https://effect.website/docs/error-management/sandboxing/#sandbox--unsandbox)). Haskell lets pure code throw and `IO` code catch, and its documentation warns that catching everything is rarely what is wanted, since it also swallows interrupts ([Control.Exception](https://hackage.haskell.org/package/base/docs/Control-Exception.html)). PureScript is the same shape: `unsafeCrashWith` crashes from pure code, `try :: Effect a -> Effect (Either Error a)` catches any JavaScript exception in `Effect`, and the stack is a `Maybe String` ([Partial.Unsafe](https://github.com/purescript/purescript-partial/blob/master/src/Partial/Unsafe.purs), [Effect.Exception](https://github.com/purescript/purescript-exceptions/blob/master/src/Effect/Exception.purs)). Its `Aff` has one channel fixed to the JavaScript `Error` type, and a forked fiber's error is rethrown where the fiber is joined ([Effect.Aff](https://github.com/purescript-contrib/purescript-aff/blob/main/src/Effect/Aff.purs)).

Sub-questions for any option: on JavaScript a crash is a thrown value, so foreign code calling back into Pynkie could catch it unless the boundary rethrows; a foreign `throw` declared as a crash (ADR 0005) joins the same channel; and whether a crash in one child stops its siblings.

## 9. A failed foreign boundary check: crash or typed failure

### 9A. A crash that names the binding

```text
// Paren
foreign js "./cfg.js" port(): Effect<Int>         // JavaScript returns "8080": crash at binding `port`

-- Curry
foreign js "./cfg.js" port : Effect<Int>
```

- Optimises: the declared type is the truth and signatures stay as written. A wrong declaration is a bug, and bugs are what crashes are for (ADR 0006).
- Costs: data the author never controlled (a response body, a parsed file) crashes instead of failing. Under 8A that ends the program.
- How to pay: untrusted data enters as an opaque foreign value and is decoded in Pynkie, where a bad shape is a typed failure.
- How others answer: Elm reports mismatched flags as an error on the JavaScript side, and its guide suggests taking a raw JSON value and decoding it when the program wants to recover ([flags](https://guide.elm-lang.org/interop/flags.html#verifying-flags)).

### 9B. A typed failure on every checked foreign function

```text
// Paren
foreign js "./cfg.js" port(): Effect<Int>         // inferred: Effect<Int, [BoundaryMismatch, ..e]>

-- Curry
foreign js "./cfg.js" port : Effect<Int>
```

- Optimises: nothing from outside can stop the program unhandled.
- Costs: every foreign call adds a case that reaches `main`, which is then refused until it is handled. Programs will convert it to a crash by habit. Turning the check off for release (a setting, ADR 0005) would change the type.
- How to pay: the case is always in the type, checked or not, so the setting changes only whether it can occur *(inference)*.
- How others answer: Effect's schema decoding of an unknown value returns an effect whose failure type is a parse error, so a wrong shape is a typed failure ([`Schema.ts`, v3](https://github.com/Effect-TS/effect/blob/v3/packages/effect/src/Schema.ts)). It is opt-in per call, which is closer to 9C.

### 9C. The declaration says which, as it already does for `throw`

```text
// Paren
foreign js "./cfg.js" port(): Effect<Int>                          // mismatch crashes (default)
foreign js "./api.js" fetchUser(id: Int): Effect<User, [BadShape]> // mismatch fails with BadShape
  mismatch -> BadShape

-- Curry
foreign js "./cfg.js" port : Effect<Int>
foreign js "./api.js" fetchUser : Int -> Effect<User, [BadShape]>
  mismatch -> BadShape
```

- Optimises: one rule for the two ways a foreign call goes wrong. Trusted bindings stay clean and untrusted data gets a typed case.
- Costs: one more clause per declaration, and the binding generator needs a default.

Sub-question: a JavaScript caller that passes a wrong argument to an exported Pynkie function (ADR 0012 checks parameters) has no `Effect` to fail in when the export is synchronous; what it receives is open.

## 10. How tests substitute services

ADR 0006 settles the mechanism: provide a different one. Open: what the test runner supplies.

### 10A. Tests provide everything themselves

```text
// Paren
test("counts lines", {
  n <- countFile("a.txt") provide { fs: FileSystem.unimplemented with { read: _ -> pure("a\nb\n") } }
  expect(n == 2)
})

-- Curry
test "counts lines" {
  n <- countFile "a.txt" provide { fs: FileSystem.unimplemented with { read: _ -> pure "a\nb\n" } }
  expect (n == 2)
}
```

- Optimises: nothing hidden. A test that leaves a service unprovided is refused, so no test can reach the real disk by accident.
- Costs: a fake for a service with thirty functions is thirty fields.
- How to pay: the compiler derives `unimplemented` for any service, each function crashing with its own name, and `with` (ADR 0008) overrides the ones a test uses *(inference)*.
- How others answer: Effect's docs provide a test implementation with `provideService` or a layer named with a `Test` suffix ([Layers](https://effect.website/docs/requirements-management/layers/#avoiding-requirement-leakage)). Unison swaps the handler, and its FAQ gives a pure test handler for a hardware ability as the example ([FAQ](https://www.unison-lang.org/docs/usage-topics/general-faqs/)). Haskell's `effectful` reinterprets an effect with private in-memory state (link in 1C).

### 10B. The runner provides a deterministic test platform; tests override parts

```text
// Paren
test("stamps the line", {
  Clock.set(Time.at("2026-01-01T00:00:00Z"))       // the test clock moves only when told
  line <- stamp("hello")
  expect(line == "2026-01-01T00:00:00Z hello")
})

-- Curry
test "stamps the line" {
  Clock.set (Time.at "2026-01-01T00:00:00Z")
  line <- stamp "hello"
  expect (line == "2026-01-01T00:00:00Z hello")
}
```

- Optimises: no set-up for the common services, and every run is reproducible from its seed (ADR 0007).
- Costs: the standard library ships and maintains fakes (clock, random, console, an in-memory file system), and a test can pass against a fake that differs from the real thing.
- How to pay: one conformance suite per service, run against the fake and every real implementation *(inference)*.
- How others answer: ZIO's test framework provides test versions of its four built-in services automatically ([test services](https://zio.dev/reference/test/services/)). Effect's `TestClock` advances only when the test adjusts it ([TestClock](https://effect.website/docs/testing/testclock/#how-testclock-works)).

### 10C. A recorded run stands in for the services

```text
// Paren
test("counts the fixture", replay("fixtures/count-notes.rec", main(start)))

-- Curry
test "counts the fixture" (replay "fixtures/count-notes.rec" (main start))
```

- Optimises: realistic fakes at no writing cost, from a mechanism ADR 0007 already requires.
- Costs: a recording breaks when effects are reordered, has to be reviewed like code, and can capture secrets.
- How to pay: match recorded effects by service and arguments, not by position; redact at record time by service *(inference)*.
- How others answer: `elm-program-test` has the program return a description of each effect and lets the test answer it with a simulated response ([simulating effects](https://elm-program-test.netlify.app/cmds#simulating-effects)), which is the scripted cousin of a recording. Roc's docs describe no way to fake a platform's effects in a test ([langref](https://www.roc-lang.org/docs/stable/langref), searched and not found).

10A, 10B and 10C combine; the decision is which ones the first release ships.

## 11. How code asks for a service

### 11A. A step that yields the service value

```text
// Paren
fn countFile(path: String) = {
  fs <- service(FileSystem)
  text <- fs.read(path)
  pure(Lines.count(text))
}

-- Curry
countFile path = {
  fs <- service FileSystem
  text <- fs.read path
  pure (Lines.count text)
}
```

- Optimises: one primitive, and the service is an ordinary value that can be passed on.
- Costs: two lines for every use, or a hand-written wrapper per function, which is what the effect-failures prototype's library did.
- How others answer: ZIO asks with `ZIO.service` ([service pattern](https://zio.dev/reference/service-pattern/#4-zlayer-constructor)).

### 11B. A service declaration also defines one function per field that asks and calls

```text
// Paren
fn countFile(path: String) = {
  text <- FileSystem.read(path)      // Effect<String, [NotFound, Denied], { FileSystem, ..r }>
  pure(Lines.count(text))
}

-- Curry
countFile path = {
  text <- FileSystem.read path
  pure (Lines.count text)
}
```

- Optimises: user code has no plumbing, which suits a reader, and an agent, that knows only the guide (ADR 0007).
- Costs: `FileSystem.read` now names a field and a function. Needs a declaration to generate from, so 1B.
- How others answer: ZIO has such accessors and its docs now call them not recommended ([contextual types](https://zio.dev/reference/contextual/#service-member-accessors)); the reasons were not read. Roc code calls platform functions directly (`Stdout.line!`) ([tutorial](https://www.roc-lang.org/tutorial#platforms)).

## 12. Services that need other services, set-up or cleanup

### 12A. A service is built by an ordinary effect and provided as a value

```text
// Paren
pub main = {
  db <- Db.connect(url)              // cleanup is registered in main's scope (ADR 0006)
  app provide { db, log: stderrLogger }
}

-- Curry
pub main = {
  db <- Db.connect url
  app provide { db, log: stderrLogger }
}
```

- Optimises: nothing new: effects, scopes and `provide`.
- Costs: the order of construction is written by hand in `main` and grows with the program.

### 12B. A first-class recipe that says what it provides and what it needs

```text
// Paren
pub dbLayer: Layer<{ db: Db }, [Unreachable], { config: Config, log: Logger }> = ...
pub main = app provide layers(dbLayer, configLayer, logLayer)     // ordered, shared, released in reverse

-- Curry
pub dbLayer : Layer<{ db : Db }, [Unreachable], { config : Config, log : Logger }>
pub main = app provide layers dbLayer configLayer logLayer
```

- Optimises: large programs. Each service states its own needs, and the compiler orders construction and reports what is missing.
- Costs: a second vocabulary beside effects, and errors about a graph.
- How to pay: a layer is an effect that produces a record, so 12B can be a library over 12A if `provide` accepts an effect-built record whose fields are known *(inference; the row checker refuses a record of unknown shape)*.
- How others answer: Effect's `Layer` has exactly these three parts and may fail while building ([Layers](https://effect.website/docs/requirements-management/layers/#creating-layers)). ZIO wires layers at compile time: a missing layer, two layers for one type and a cycle are errors ([automatic layer construction](https://zio.dev/reference/di/automatic-layer-construction/#compile-time-errors-and-warnings)).

## 13. Debug output from pure code

The Elm lessons note in this repository asks for this decision: Pynkie has no escape from purity (ADR 0002) and requires both build modes to behave alike (ADR 0005).

### 13A. None. Printing is a service

```text
// Paren
fn isCounted(line: String): Bool = not(String.isBlank(line))     // to print here, the type must change

-- Curry
isCounted line = not (String.isBlank line)
```

- Optimises: no exception to purity, anywhere.
- Costs: looking at a value inside a pure function means changing its type and every caller's.
- How to pay: the evaluate-one-expression command and holes of ADR 0007 answer most "what is this value" questions without running the program.

### 13B. A `dbg` form allowed in pure code; a release build refuses it

```text
// Paren
fn isCounted(line: String): Bool = not(String.isBlank(dbg(line)))

-- Curry
isCounted line = not (String.isBlank (dbg line))
```

- Optimises: the fastest loop for a person and for an agent.
- Costs: output order exposes evaluation order. It is a second thing, beside a hole, that a release build refuses.
- How to pay: output goes to the tool's channel, never to the program's standard output, so no program can depend on it; refusing it in release keeps ADR 0005, since a program that builds in both modes contains none *(inference)*.
- How others answer: Roc allows `dbg` in pure functions and warns on each one in an optimised build ([langref, statements](https://www.roc-lang.org/docs/stable/langref/statements/#dbg)). Elm's `Debug.log` is unavailable with `--optimize` and barred from published packages ([Debug, elm/core 1.0.5](https://package.elm-lang.org/packages/elm/core/1.0.5/Debug)).

### 13C. Tracepoints set from the tool, not written in source

```text
pynkie trace Text.Lines.isCounted -- run notes.txt       # prints each call's arguments and result
```

- Optimises: source never changes, and the same data serves the debugger through the source-map scopes of ADR 0005.
- Costs: the compiler has to keep or rebuild instrumented code, and a tracepoint inside an inlined function needs care.

## The line counter under two combinations

### Combination X: least new machinery (1A, 2A, 3A, 4A, 5A, 6A, 8A, 9A, 11A)

```text
// src/Main.p.pnk
import Text.Lines
pub main: Effect<ExitCode, [], {}> = run provide Cli.services
run = {
  args <- service(_.args)
  fs <- service(_.fs)
  console <- service(_.console)
  match List.first(args.list) {
    None -> { _ <- console.error("usage: lines FILE"); pure(ExitCode(2)) }
    Some(path) -> {
      (text <- fs.read(path); _ <- console.print("${path}: ${Lines.count(text)} lines"); pure(ExitCode(0)))
        handle {
          NotFound(_) -> { _ <- console.error("${path}: no such file"); pure(ExitCode(1)) }
          Denied(_) -> { _ <- console.error("${path}: permission denied"); pure(ExitCode(1)) }
        }
    }
  }
}

-- src/Main.c.pnk: the same, with `service _.args`, `fs.read path`, `pure (ExitCode 1)`
```

### Combination Y: declared services and a platform (1B, 2C with 2B, 3B, 4B, 5B, 6B, 8B, 9C, 11B)

```text
// src/Main.p.pnk
import Text.Lines
pub fn main(start: Cli.Start): Effect<Unit, [Exit], Cli.Services> = {
  path <- List.first(start.args) |> Option.orFail(Exit(2, "usage: lines FILE"))
  text <- FileSystem.read(path) handle {
    NotFound(_) -> fail(Exit(1, "${path}: no such file"))
    Denied(_) -> fail(Exit(1, "${path}: permission denied"))
  }
  Console.print("${path}: ${Lines.count(text)} lines")
}

-- src/Main.c.pnk
import Text.Lines
pub main : Cli.Start -> Effect<Unit, [Exit], Cli.Services>
pub main start = {
  path <- List.first start.args |> Option.orFail (Exit 2 "usage: lines FILE")
  text <- FileSystem.read path handle {
    NotFound _ -> fail (Exit 1 "${path}: no such file")
    Denied _ -> fail (Exit 1 "${path}: permission denied")
  }
  Console.print "${path}: ${Lines.count text} lines"
}
```

X needs nothing beyond what the ADRs record. Y needs a `service` declaration, a `platform` declaration and one amendment to ADR 0006, and is the shorter program.

## Summary

| # | Decision | Options | Depends on |
|---|---|---|---|
| 1 | What a service is and how it is named | A record and field name · B `service` declaration · C type class | 5B and 11B need B; C amends ADR 0006 |
| 2 | What `main` is; arguments and environment | A effect, services · B function of a start record · C platform package declares it | C contains A or B |
| 3 | Default services | A none, `main` provides · B runtime provides, shown in types · C ambient, hidden from types | A triggers 7; C needs a second substitution mechanism |
| 4 | Exit code | A `main`'s value · B platform-declared failure cases · C an exit effect | B amends ADR 0006's wording |
| 5 | Foreign declarations and services | A none · B always a service implementation · C one catch-all service | B needs 1B |
| 6 | What a failure carries | A nothing · B a trace beside the value · C spans | B and C combine |
| 7 | Limiting "never used" | A only where written out · B everywhere, with a marker · C arms are errors, services as A | 3A, 3B |
| 8 | Crashes at run time | A ends the program · B ends the task, seen at its boundary · C observable anywhere | B splits ADR 0012's list in two |
| 9 | Failed boundary check | A crash · B typed failure always · C the declaration says | 8 |
| 10 | What the test runner supplies | A nothing · B a test platform · C replay of a recording | combine; B fits 3B, C needs ADR 0007's recorder |
| 11 | Asking for a service | A a step yielding the value · B generated functions | B needs 1B |
| 12 | Services with needs and cleanup | A built by an effect · B layers | B can be a library over A |
| 13 | Debug output in pure code | A none · B `dbg`, refused in release · C tool tracepoints | ADR 0005 build modes |

## Conflicts and tensions with recorded ADRs

Options that would amend an ADR:

- **1C amends ADR 0006 and ADR 0008.** A service becomes a type class instance, not a named value, and `provide` loses its meaning.
- **4B amends ADR 0006.** "`main` is refused while any failure case is unhandled" becomes "any case the platform does not declare".
- **3C weakens ADR 0006.** An `Effect` with an empty services part would no longer mean "needs nothing".
- **8B and 8C extend ADR 0006,** which says crashes are untyped and traced but not that anything can observe one. 8B also divides ADR 0012's closed list into deterministic and fatal crashes.

Tensions an option must answer:

- **ADR 0005, no private capability.** Under 8A the test runner and any supervisor need one. Under 2C a platform must be buildable from foreign declarations alone.
- **ADR 0005, same behaviour in both build modes.** 6B holds only if a program cannot read the trace. 9B holds only if the failure case stays in the type when the check is switched off. 13B holds only because release refuses the program.
- **ADR 0005, nothing assumes JavaScript.** 2A and 4C put arguments, environment and a process exit into the language's picture of a program; 2C keeps them in one platform package.
- **ADR 0005, binding generator.** 5B needs it to invent services; 9C needs it to pick a default.
- **ADR 0006, one type per service name.** Under 1A that rule is the only thing between two packages' `log` services, and it turns a naming accident into a type error far from either package.
- **ADR 0007, replay.** 5A leaves foreign calls that no service names; a recording made at the foreign boundary still catches them, one made at the service boundary does not.
- **ADR 0011.** Whether a test suite counts as an application is open there; 10A's inline fakes and 1B's "declared in a module" both touch it.

## Not verified

- **Koka's `main`.** Neither the tour nor the specification, in the parts read, says which effects `main` may have or whether default handlers are supplied. The sheet makes no claim.
- **The ReaderT design pattern post itself** (1C): its host does not resolve. The sheet cites the `rio` README instead, which describes the pattern without that name.
- **ZIO's `Trace` being filled in by a compile-time macro** (6B): the type and the implicit parameter were read; the macro was not found.
- **Elm incoming ports with a wrong type:** the guide's ports and limits pages do not say; left out. **Elm integer division by zero giving 0** is read from kernel code, not from documentation.
- **Elm and Roc results carrying no location** (6A): from memory.
- **Why PureScript removed `Eff` rows** (5C): the repository's note records the removal; no primary page giving reasons was found.
- **GHC's `-Wredundant-constraints` being off by default** is read from its absence in the documented groups, not from a sentence saying so.
- **Effect versions.** Docs links are to v3, which the site labels a previous version; only the services page was also read in v4. `Effect.fn` was read in v4 source and schema decoding in v3 source.
- **Sources read as files, not rendered docs:** PureScript's four packages, Koka's sample and `env.kk`, ZIO's `ZIOApp.scala` and `Trace.scala`, Elm's kernel. Each is the default branch on the day read, not a tagged release.
- **Every sentence tagged *(inference)*:** renaming at `provide` (1A), services outside the platform (2C), listing unwrapped foreign calls (5A), one service per `.d.ts` module (5B), constant-cost traces (6B), compiler-placed spans (6C), the always-present mismatch case (9B), derived `unimplemented` (10A), conformance suites (10B), matching recordings by arguments (10C), layers as a library (12B), `dbg` on the tool's channel (13B). None was found in another language or tested.
- **No checker run backs this sheet.** The samples were not parsed or type-checked; the row checker on `prototype/effect-rows-stack-safety` covers `provide`, `handle` and merging only.
