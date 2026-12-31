# Snapshots are written only on request, and documentation examples are tests

A snapshot test compares a value's `Debug` text with text kept in a file beside the test, and `pynkie test --update` is the only thing that writes that file. Every `@example` in a documentation comment is compiled and run by `pynkie test`, and a line ending `// => value` asserts its result. We chose writing only on request because the runner behaves the same everywhere (ADR 0036), and we chose `// =>` because it is what JavaScript documentation already writes.

## Decisions

### Snapshots

- **Three functions,** named after Vitest's matchers, with the value last (ADR 0033):
  - `Test.matchSnapshot(actual)` keeps the expected text in the test file's snapshot file.
  - `Test.matchInlineSnapshot(expected, actual)` keeps it in the test's source, as a `"""` literal.
  - `Test.matchFileSnapshot(path, text)` keeps a `String` as it is, in a file of its own at a path relative to the test file. This is the one for rendered output such as HTML.
- **What is stored:** the value's `Debug` text, laid out over several lines. `matchFileSnapshot` stores the text unquoted.
- **Where:** one snapshot file for each test file, beside it, named `Lines.test.snap`. An entry is keyed by the test's name and the order of the call within the test. The file is plain text, meant to be read in a diff, and committed.
- **Writing:** `pynkie test --update` writes missing snapshots, rewrites ones that differ and removes entries no test asks for. For an inline snapshot it rewrites the literal in the source, as a fix applied as an edit (ADR 0007). Paths and `--name` limit what it touches.
- **Without `--update`** a missing snapshot fails the test, a differing one fails with a diff, and an entry no test asked for fails the run when every test of that file ran. Nothing is written, on any machine.
- **Review is the diff.** After `--update` the change is read in version control, as for the compiler's corpus (ADR 0034).
- **Not in a property.** A snapshot call in a test that draws (ADR 0033) is an error with a stable code, because each case gives another value.
- **Both build modes share one snapshot.** A difference between them is a compiler bug (ADR 0005).
- **Not a file of past failures.** ADR 0035 keeps none; a snapshot is expected output the author wrote and reviews.

### Documentation examples

- **An example is an `@example` block** in a `/** */` comment (ADR 0017: TSDoc form) holding a fenced block of Pynkie. `pynkie test` compiles and runs each one, in both build modes, and reports it with the kind `example`, named by the definition it documents.
- **What it sees:** what a user of the module sees. The module's `pub` names are in scope, as are imports the block writes itself.
- **The expected result:** a line `expression // => value` asserts the two are equal, by `Eq`, and shows both with `Debug` when they are not. A line without `// =>` must compile.
- **An example whose value is an `Effect`** is type-checked and not run, since it would need its services.
- **Opting out:** a fenced block marked `text` is not compiled.
- **Syntax:** an example is in its file's syntax and is converted with the file (ADR 0020), so documentation follows the reader's syntax (ADR 0004).
- **Markdown:** the package's `README.md`, and any Markdown file named on the command line, are checked the same way for their fenced Pynkie blocks.
- **The guide and the standard-library reference** (ADR 0007) are held to this: every example in them is compiled and run by the compiler's own tests.
- **Selecting:** a module's path selects its examples with its tests, and `<file>:<line>` selects one (ADR 0036).

````text
/**
 * Counts the lines of a text.
 *
 * @example
 * ```
 * Lines.count("a\nb\n") // => 2
 * Lines.count("") // => 0
 * ```
 */
pub fn count(text: String): Int = ...
````

## Considered Options

- **Writing a missing snapshot on the first run, as Vitest does outside continuous integration:** convenient, but behaviour then depends on the environment, and a test run on a new machine records whatever it produced.
- **Pending files and an interactive review, as Rust's `insta` has:** a second set of files and a command that needs a terminal. An agent and a script read a diff.
- **A name given to each snapshot by the author:** survives reordering the calls, at the price of a name for every call. A key from the test's name and the call's order needs nothing written.
- **Results stated by assertions only, as Rust and Deno do:** an example would show `Test.equal` where a reader wants to see the call and its value.
- **`-->` for the expected value, as Elm's tool uses,** or printed output as Python's `doctest` compares: neither is what a JavaScript reader has seen.
- **Running examples only on request:** documentation would go stale between requests.

## Consequences

- The layout of derived `Debug` text becomes a compatibility surface. A release that changes it changes every snapshot, so it needs the same care as the diagnostic codes.
- Inserting a snapshot call before others in a test shifts their keys. The next run fails them, and `--update` rewrites them, with a larger diff to review.
- `--update` makes it easy to accept a wrong value, the cost ADR 0034 names for its own expected files.
- An inline snapshot depends on how a `"""` literal treats indentation, which ADR 0017 does not say.
- The compiler writes documentation into the emitted `.d.ts` (ADR 0017). An example there is Pynkie, which a JavaScript caller cannot paste.
- `pynkie test` now reads comments and Markdown, so a broken example fails a run that changed no code.
- Nothing here was parsed or built.
- Not decided here: the snapshot file's exact format, an example that needs hidden set-up lines, and the JavaScript form of an example in `.d.ts`.

Decided on 2026-12-31. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [108](https://github.com/dfadler/pynkie/issues/108).
