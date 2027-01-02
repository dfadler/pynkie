# The compiler is tested through a corpus of small projects

The compiler's tests are a corpus: a directory of small Pynkie projects, each with the output it must produce, run by driving the `pynkie` binary and reading its structured output. We chose this over tests written against the compiler's Rust internals because ADR 0009 requires the corpus to outlive the Rust compiler, and a case that only names source in and output out can check any compiler that speaks the same commands.

ADR 0009 says the test corpus and the error-message corpus do not depend on the host language, and ADR 0003 gives error messages their own corpus. Neither says what a case is. This does.

## Decisions

- **Where:** `corpus/` at the repository root. Each case is a directory holding a small project and a `case.toml` that names its kind and what to expect. Expected output is in files beside it, so a diff shows a change.
- **Kinds of case:**
  - `check`: the diagnostics the project must produce. Expected as structured output (code, position, fields; ADR 0007) and as rendered text in both syntaxes. A case that expects none asserts the project is accepted. This is the error-message corpus of ADR 0003.
  - `build`: the emitted `.js` and `.d.ts` files, and the serialized middle stage (ADR 0009), as snapshots.
  - `run`: arguments and input in; standard output, standard error and exit code out. Run in both build modes (ADR 0005).
  - `fmt` and `convert`: the formatted or converted source.
  - `consume`: a TypeScript file that imports the built package and must type-check and run.
- **Both syntaxes, always.** A case's source is written in one syntax, or in both. For every case the runner also converts the source to the other syntax and requires the same diagnostics by code and the same emitted JavaScript (ADR 0019), and that converting back gives the original text.
- **Snapshots** are diagnostics, the middle stage and emitted output. The syntax tree and inferred types have no snapshot of their own: `pynkie query type-at` cases cover types where they matter.
- **Updating:** the runner has a flag that rewrites expected files from actual output. The change is then reviewed as a diff in the pull request, like any other.
- **Engines:** `run` and `consume` cases run on Node on every pull request, and on Node, Bun and Deno nightly and before a release.
- **Rust unit tests** are for code with no behaviour a Pynkie program can show, such as a data structure's invariants or the source map encoder. Behaviour a program can show is tested in the corpus.
- **Generated tests,** run nightly, not on every pull request: the parser never panics on arbitrary bytes; formatting twice equals formatting once; converting to the other syntax and back is the identity.
- **Every pull request runs:** the build, the Rust unit tests, the lints, and the whole corpus on Node in both build modes.

## Considered Options

- **Tests written in Rust against the compiler's internal types:** fastest to write, and thrown away with the Rust compiler.
- **One file per case with expectations in comments:** compact, but a case that needs two modules, a `pynkie.toml` or a TypeScript consumer does not fit, and the first slice has all three.
- **Snapshots of the syntax tree and of every inferred type:** they change with every internal refactor and nobody reads the diffs.
- **Every engine on every pull request:** three times the run cases on each push, for differences that have so far been in error codes only (ADR 0016).
- **Only hand-written cases, with no automatic conversion:** the two syntaxes would be compared only where someone remembered to write both.
- **Fuzzing on every pull request:** a failure unrelated to the change under review blocks it.

## Consequences

- The first slice's acceptance test is corpus cases: the line counter in both syntaxes as a `run` case with its expected output and exit codes, a `consume` case for the TypeScript file that imports `count`, and one `check` case per broken variant.
- A defect in the binary's structured output or its command line breaks every case at once, which is a strong test of both and a single point of failure.
- A Bun or Deno difference is found up to a day after it lands.
- The corpus needs a TypeScript compiler and three JavaScript runtimes installed where it runs.
- Rewriting snapshots with one flag makes it easy to accept a wrong output. The review of the diff is the only guard.
- This also gives library authors nothing: a user's own "this must be refused" test is a separate question, still open.
- Not decided here: the fields of `case.toml`, the serialized form of the middle stage, how a case states a time limit, and generating well-typed programs for differential tests between build modes.

Decided on 2026-12-31. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [112](https://github.com/dfadler/pynkie/issues/112).
