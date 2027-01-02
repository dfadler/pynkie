# Services are declared, a platform defines `main`, and foreign code implements services

A service is a declaration in a module, a platform is a package that says what `main` must be and provides its services, and every foreign declaration that has an effect is the implementation of a declared service. We chose this so that every outside effect has a name in types that a test can replace (ADR 0006), so that nothing in the language assumes a process, arguments or an exit code (ADR 0005), and so that a person or a coding agent (ADR 0007) can find what a program touches from its declarations.

## Decisions

- **Service:** `pub service Logger { write: String -> Effect<Unit> }` declares a service in a module, as a failure case is declared. The services part of an `Effect` lists service names, which resolve through imports (ADR 0011). A second service of the same shape is a second declaration (`pub service Audit = Logger`).
- **Asking for a service:** a service declaration defines one function per field that asks for the service and calls it (`FileSystem.read(path)`). A step that yields the service as a value (`fs <- service(FileSystem)`) is also available, for passing a service on.
- **Platform:** a platform is an ordinary package that declares the type `main` must have and the services it provides. The application's manifest names its platform. A command-line platform's `main` is a function of a start record (arguments, environment, working directory); a browser platform declares a different entry point.
- **Default services:** the runtime provides the platform's services to `main`. Every use of one still shows in the type of the code that uses it.
- **Exit code:** a platform declares the failure cases `main` may end in. The command-line platform declares `Exit(code, message)`, so an early exit from any depth is a typed failure and cleanup runs.
- **Foreign declarations:** a foreign declaration is the implementation of a declared service, one per target (`foreign js "./fs.node.js" nodeFs: FileSystem`). A foreign function carrying a trust marker for purity stays outside this rule.
- **Failure location:**
  - every failure keeps a trace beside its value: where it was raised and the steps it passed. A program cannot read the trace; `handle` arms and equality never see it, only the runtime's report and the tools do;
  - spans are named regions that a failure records and that tracing shares. The tracer is a service whose default does nothing.
- **"Never used" reports:** a `handle` arm for a case the effect is known not to end in is an error, with a fix that removes the arm. An open failure set is never reported. A `provide` of a service the effect does not need is a warning, and only where the record is written out in place.
- **Crashes:** a crash ends the task it happened in, and the parent observes it at the task boundary as `Crashed(report)`. `handle` still sees only typed failures. Stack and memory exhaustion are fatal and end the program.
- **Failed boundary check:** the foreign declaration says what a type mismatch becomes. It is a crash unless the declaration names a failure case (`mismatch -> BadShape`).
- **Tests:** a test provides its services itself, and a test that leaves one unprovided is refused. The compiler derives `unimplemented` for every service, each function crashing with its own name, and `with` overrides the functions a test uses.
- **Services with needs and cleanup:** a service is built by an ordinary effect and provided as a value; cleanup is registered in the scope that built it. Layers, which state what a service provides and needs and order construction, are a first-party library over this and not a language form.
- **Debug output:** `dbg(value)` is allowed in pure code, writes to the tool's channel and never to the program's output, and is refused by a release build. Tracepoints set from the tool (`pynkie trace Text.Lines.isCounted`) print a function's arguments and results with no change to source.

## Considered Options

- **A service as a record field name:** field names are one namespace across all packages, so two libraries asking for `log` either cannot be sequenced or silently share one logger. **As a type class:** a test substitutes by choosing a type, not by providing a value, and `provide` has nothing to do.
- **Arguments and environment as services:** any function at any depth can ask for the arguments, and the language's picture of a program includes a process.
- **`main` provides the platform's services itself:** a line every program repeats. **An ambient set hidden from types:** an `Effect` with no services no longer means "needs nothing".
- **The exit code as `main`'s value:** every early exit is threaded back to `main`'s last expression. **An exit effect:** a third way for a task to end, which must run cleanup and so is a failure in all but name.
- **Foreign functions that need no service:** any package can reach the disk with a type that says it needs nothing, and a test cannot replace the call. **One catch-all service:** the type says "something foreign", not what.
- **A failure that is only its value:** "which of the six reads raised this `NotFound`" has no answer at run time.
- **A marker to silence "never used":** new syntax in a form ADR 0008 has just settled, and nothing to mark where the platform provides.
- **A crash always ends the program:** a server stops for one request, and the test runner needs a private capability (ADR 0005). **A crash observable anywhere:** an untyped second channel for expected problems, and evaluation order becomes observable.
- **A failed check always crashes:** data the author never controlled crashes. **Always a typed failure:** every foreign call adds a case that reaches `main`.
- **A test platform of first-party fakes; tests that replay a recording:** not chosen. Neither is ruled out, and both can be added over tests that provide their own services.
- **Layers as a language form:** a second vocabulary beside effects.
- **No debug output in pure code:** looking at a value means changing a function's type and every caller's.

## Consequences

- This amends ADR 0006 twice. "`main` is refused while any failure case is unhandled" becomes "while any case its platform does not declare is unhandled". And a crash, still untyped and traced, can be observed at a task boundary.
- This divides ADR 0012's crash list. Integer overflow, integer division and remainder by zero, an explicit crash, a hole and a size limit are observable at a task boundary; stack and memory exhaustion are not.
- The services part of an `Effect` holds declared names, not record fields with types. ADR 0006's rule of one type per service name is met by declaration.
- A library that names `Exit` depends on the platform that declares it. A library that needs a file system depends on the package declaring `FileSystem`, not on a platform.
- A platform is built from foreign declarations alone (ADR 0005: no private capability), and so are the test runner and a supervisor.
- Binding one foreign function needs a service around it. The binding generator emits one service per `.d.ts` module and picks crash as the mismatch default.
- A release build now refuses two things: a hole and `dbg`.
- Deleting a failing call can turn a handler arm into a compile error.
- A fake for a large service is written per test or shared by hand until a test platform exists.
- The layers library needs `provide` to accept a record built by an effect when its fields are known. The row checker has not been run against that, or against any sample behind this decision.
- Not decided here: the syntax of `service`, `platform`, `mismatch` and `span` (all but `span` since decided by ADRs 0017 and 0028); whether the compiler opens a span per exported function; the contents of a crash report; what a JavaScript caller receives when it passes a wrong argument to a synchronous exported function (since decided by ADR 0023); whether an `Exit` raised in a child task ends the program; and whether a test suite counts as an application (open in ADR 0011). (ADR 0042 answers the `Exit` question: it does.)

Decided in [Services, main and foreign code](https://github.com/dfadler/pynkie/issues/38). Options: [services option sheet](https://github.com/dfadler/pynkie/blob/prototype/services-options/docs/prototypes/services-options/README.md).
