# One `pynkie` binary: its names, commands, project file and output

The toolchain is one binary called `pynkie` with five everyday verbs (`build`, `run`, `check`, `fmt`, `test`), a project file `pynkie.toml` beside `package.json`, and structured output on every command. We chose names that match what comparable tools already use, so a person or a coding agent (ADR 0007) guesses them correctly, and one spelling for each thing, so transcripts and documentation never show two.

## Decisions

**Names**

- **Binary:** `pynkie` only. No second command is installed; the documentation shows a one-line shell alias for people who want one.
- **npm:** `pynkie` unscoped for the compiler, and `@pynkie/*` for the per-platform binaries, the standard library and first-party packages. If the `@pynkie` scope cannot be obtained, the scope is `@pynkie-lang` and nothing else changes.
- **Crates:** `pynkie_<part>` with underscores, published, so the crate name is the name Rust code imports.

**Commands**

- **Core verbs:** `build`, `run`, `check`, `fmt`, `test`.
- **Syntax conversion:** `pynkie convert --to=curry <path>` rewrites and renames the file. `pynkie show --as=curry <path>` prints the other syntax and changes nothing, so any code, including a dependency, can be read in either syntax (ADR 0004).
- **Servers:** `pynkie lsp` and `pynkie mcp`.
- **New project:** `pynkie init [dir]`, and a `create-pynkie` package so `npm create pynkie` works before anything is installed. The template's syntax is a flag (`--syntax=paren|curry`).
- **Dependencies:** `pynkie add`, `remove`, `install` and `publish`. The design is Pynkie's own client for the npm registry, with its own resolver, lockfile and integrity checks. The first slice hands these commands to the project's package manager, found from its lockfile; the command names do not change when the client arrives.
- **Running one file with no project:** `pynkie run file.p.pnk` may reach the standard library, modules imported by relative path, and dependencies declared in the file. A file inside a project may not declare dependencies. Output goes to a cache. `--runtime=node|bun|deno` picks the JavaScript runtime. Arguments follow the file name, or follow `--` when no file is named.
- **Other required commands:** everyday verbs stay at the top level; the queries of ADR 0007 sit under `pynkie query <what>`, and the binding generator and TypeScript converter under `pynkie ts <bind|convert>`.

**Files**

- **Project file:** `pynkie.toml` beside `package.json`, and its presence marks the project root. It holds what npm does not know: edition, entry modules, exposed modules (ADR 0011), target, default runtime, and which dependencies may hold foreign code. Name, version and dependency versions live only in `package.json`.
- **Output:** a hidden cache `.pynkie/`, and shipped output in `dist/`. Every command takes `--out-dir`.

**Output for people and programs**

- **Diagnostics syntax:** types, expected forms and examples follow the reader: `--syntax=paren|curry`, then `PYNKIE_SYNTAX`, then a user setting, then the project file, then the file's own syntax. Source excerpts and fixes stay in the file's syntax. Structured output carries both renderings.
- **Machine output:** `--format=json` writes one JSON object per line as events happen, each carrying the rendered text; `--format=sarif` writes SARIF. Structured output goes to standard output and human text to standard error. `PYNKIE_FORMAT` sets the format once.
- **Exit codes:** 0 success; 1 the program has problems (errors, failing tests, a file `fmt --check` would change); 2 the command was wrong (bad flag, no project, unreadable project file); 3 the compiler itself failed. `pynkie run` exits with the program's own code.

## Considered Options

- **A short second command (`pnk`, `pnky`):** `pnk` is a PyPI tool that installs a `pnk` command, and any alias puts two spellings into everything an agent learns from.
- **Everything under a scope (`@pynkie/cli`); `@pynkie-lang/*`:** a longer install line, or a longer scope in every first-party import.
- **Hyphenated or unpublished crates:** the name differs from the import, or `cargo install pynkie` stops working and nobody can build on the parser.
- **`format`, or both spellings:** against the habit of most comparable tools, or two spellings.
- **Conversion as a flag on `fmt`:** `fmt` would rename files.
- **`serve lsp`; `language-server`:** match no editor configuration in use.
- **`new` and `init`:** two commands for nearly one job.
- **No dependency commands; always hand off:** a second tool in every tutorial, or the compiler never owns resolution and cannot enforce ADR 0005's foreign-code controls at install time.
- **A projectless run limited to one file, or to relative imports:** the first slice's two-module program needs imports, and single-file scripts that use packages need in-file dependencies.
- **A `pynkie` key in `package.json`; `pynkie.json`; a generated `package.json`:** no comments in a file every JavaScript tool rewrites; no comments; or every tool that edits `package.json` writes to an output, with a mismatch check to maintain.
- **One `build/` directory; JavaScript beside the source:** caches inside the published directory, or generated files in reviews.
- **Diagnostics follow the file:** breaks ADR 0004's promise to the reader who prefers the other syntax.
- **One JSON document per run:** nothing arrives until a long test run ends.
- **Exit codes 0 or 1; a code per kind of problem:** a script must parse output to tell a program error from a compiler failure, or more codes to keep stable for what structured output already says.
- **Flat verbs; flags on existing verbs:** a crowded top level, or commands that do not show in the command list.

## Consequences

- A message can show a source excerpt in one syntax and a type in the other.
- The exit-code table, the event stream's shape and the SARIF mapping are compatibility surfaces and need a format version (ADR 0007).
- `pynkie.toml` and `package.json` share no field, so they cannot disagree. `exports` in `package.json` is derived from the exposed-modules list (ADR 0011).
- Dependencies can be stated in two places, `package.json` and a single file's own declaration, never both for one file.
- Owning the registry client means owning a lockfile format and its interplay with npm, pnpm, Yarn and Bun lockfiles in mixed projects.
- Before the names are fixed in a release: confirm who holds the `@pynkie` npm scope, and whether npm's similarity rule accepts `pynkie`.
- Not decided here: the list under `pynkie query`, the fields of `pynkie.toml` (since decided by ADR 0024), the syntax of in-file dependencies, the lockfile, the event stream's schema, and the split of the workspace into crates beyond the naming rule.

Decided in [Command line](https://github.com/dfadler/pynkie/issues/39). Options and name checks: [command line option sheet](https://github.com/dfadler/pynkie/blob/prototype/cli-options/docs/prototypes/cli-options/README.md). Research: [package manifest](https://github.com/dfadler/pynkie/blob/research/package-manifest/docs/research/package-manifest.md).
