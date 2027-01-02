# The compiler is a library, and it rechecks groups of definitions

The compiler is a library that does no input or output of its own, and it rechecks the smallest group of definitions that a change can reach. The command line, the language server, the bundler adapters, watch mode, the REPL and the playground are all hosts of that one library. We chose this because a browser, a synchronous bundler hook and a sandboxed agent cannot depend on a background service, and because these properties are costly to add to a compiler later.

## Decisions

**The library**

- **No host dependencies:** no file system, network, clock, process or required thread. The host supplies what it needs through interfaces. Every library crate builds for `wasm32` in CI from the first commit.
- **Engine:** chosen by a spike before any query code. It compares our own store of traced results with Salsa plus a history table, and we lean towards our own.
- **Cancel:** the compiler checks in bounded steps and the host stops asking, so nothing depends on unwinding. In a browser the host yields between steps.
- **Trial edits:** a private overlay of changed inputs and new results over the shared store. Dropping it is the undo.
- **Persistence:** our own write-once files with an index: temporary file, rename, verify on read.
- **Threads:** every stored key and value is `Send + Sync` from the first type.
- **Correctness:** a mode that recomputes and compares, and CI that holds random sequences of edits, cancels and trial edits equal to a clean check, from the first query.

**What a change rechecks**

- **Unit:** a group of definitions that call each other, not a module.
- **Two fingerprints:** a definition's type is tracked separately from its failure cases and services, so a new case deep down does not recheck callers that never inspect it.
- **Instance members:** the failure cases and services that an instance adds are written in the instance head, and callers read the head and never the body. This amends ADR 0006.
- **No positions:** stored results refer to definitions and nodes, never to lines or offsets. Adding a comment or switching syntax rechecks nothing.

**Budgets for the spike**

- 100 ms to diagnostics after a body edit.
- 1 s after a widely used signature or set changes.
- 200 ms for a fresh command with a warm disk cache.

**Playground**

- It compiles in the browser by default and on a server for programs that need real files, network, processes or a server platform. Both use the same library.
- Each server request runs in its own disposable sandboxed process.
- It ships after the first working compiler.

## Considered Options

- **A background service as the shared layer:** warm answers, but unusable in a browser page, in synchronous hooks and in some sandboxes. A service can still host the library.
- **Salsa alone:** it cannot fork, a revert reruns the work, and its cancel traps on stable `wasm32`.
- **Rechecking whole modules:** simpler, but applications carry no annotations and cycles make the unit large.
- **One fingerprint per definition:** one new failure case in a leaf rechecks every caller.
- **Inferring an instance's sets from its body:** less to write, but checking a caller then depends on instance bodies.
- **Browser compile only:** free to host, but Pynkie is not a browser language.

## Consequences

- Building an engine means owning durability levels, sharing of in-flight work, cycles, eviction and diagnostic collection. Nothing yet shows that this is affordable to keep correct; the spike and the correctness gate are how we find out.
- Writing an instance's sets in its head needs syntax for tying them to the class, which ADR 0027 leaves open. It is not designed.
- The budgets are targets. No compiler exists, and the measurements so far are of a toy model.
- The server side of the playground has abuse limits and a running cost that are not designed.

Decided with the project owner on 2027-01-01; no issue was opened. Research: [query engine](../research/tooling/query-engine.md), [playground](../research/tooling/playground.md), [shared needs](../research/tooling/00-shared.md) and [experiments](../research/tooling/experiments.md).
