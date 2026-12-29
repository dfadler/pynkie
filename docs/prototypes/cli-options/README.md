# Command line: option sheet for the binary's name and its commands

Prepared for [issue 39](https://github.com/dfadler/pynkie/issues/39). It decides nothing: each numbered decision lists options, what each optimises and what it costs. "Leads on evidence" marks the option the comparable tools point to; the maintainer chooses.

Already fixed and not reopened here: the name Pynkie, the `pynkie` crate, one Cargo workspace behind one `pynkie` binary (ADR 0009), installation from npm as a prebuilt binary per platform and packages as npm packages under an org scope (ADR 0005), `.p.pnk` and `.c.pnk` files (ADR 0008), and the toolchain duties in ADR 0007 (structured output for everything, a guide, queries, a language server and a Model Context Protocol server in the one binary, a single command that runs one file with no project).

## Part 1: name checks

All lookups were read-only GET requests to public pages and APIs on 2026-12-29, with a generic client name. Nothing was created, reserved or published. **fetched** means the request was made and the answer is in the table; **unverified** means no public lookup settles it.

How each index was checked:

| Index | Lookup | Covers |
|---|---|---|
| Homebrew | `formulae.brew.sh/api/formula/<n>.json` and `/api/cask/<n>.json` | exact formula and cask names in the core taps; not third-party taps |
| Debian | `sources.debian.org/api/src/<n>/`; `packages.debian.org` exact name search; contents search for a file named exactly `<n>` in stable | source and binary package names; any installed file with that name |
| Arch | `archlinux.org/packages/search/json/?name=<n>`; AUR `rpc/v5/info` | official repositories and the AUR, exact names |
| Repology | `repology.org/api/v1/project/<n>` and `/projects/?search=` | many distribution repositories at once, by project name |
| npm | `registry.npmjs.org/<n>`; `/-/v1/search?text=` | package names; there is no public index of `bin` names |
| crates.io | `crates.io/api/v1/crates/<n>` and `?q=` | crate names (`-` and `_` are the same name there) |
| PyPI | `pypi.org/pypi/<n>/json` | project names |
| GitHub | `api.github.com/users/<n>` | account names |

### Binary names

| Name | Homebrew | Debian | Arch, AUR | Repology | npm | crates.io | PyPI | Status |
|---|---|---|---|---|---|---|---|---|
| `pynkie` | free | free | free | none | free (404) | ours, 0.0.0 placeholder | free | fetched: **clear** |
| `pnk` | free | free, no file named `pnk` | free | none | free (404) | free | **taken** | fetched: **clash** |
| `pynk` | free | free | free | none | free | free | taken (library) | fetched: minor |
| `pyn` | free | no file named `pyn`; name search unverified | free | none | taken (0.0.0, 2022) | **taken** | taken (0.0.1) | fetched: **clash** |
| `pk` | **taken** | no command named `pk`; name search unverified | free | Homebrew only | taken (1.1.0) | taken | taken | fetched: **clash** |
| `pnky`, `pkie` | free | free | free | none | free | free | free | fetched: clear |

- **`pnk` clashes with a PyPI tool.** [`pnk` 3.0.0](https://pypi.org/project/pnk/) generates permutations of subdomains for security testing and installs a `pnk` command (its `pyproject.toml` has `[project.scripts] pnk = "pnk.__main__:main"`; [source](https://github.com/storenth/pnk)). Anyone with it installed through pip has two `pnk` commands on the path. It is in no system package index checked. npm has 11 packages with "pnk" inside their names and none named `pnk`.
- **`pyn` clashes in Pynkie's own audience.** The [`pyn` crate](https://crates.io/crates/pyn) (0.6.1, about 14,000 downloads, binary `pyn`) is a wrapper for npm, pnpm and Yarn.
- **`pk`** is a [Homebrew formula](https://formulae.brew.sh/formula/pk) (a field extractor) and is taken on npm, crates.io and PyPI.
- **`pynk`** is a PyPI binding for the nuklear C library. Whether it installs a command was not checked.
- **Well-known command-line tools:** unverified. `command-not-found.com` did not answer. From memory, no widely used tool is called `pynkie` or `pnk`; the nearest names are `pnpm`, `pkl` and `pk`.
- **npm bin names:** unverified beyond packages of the same name, because the registry has no lookup by `bin`.

### npm package names and scope

| Name | Public lookup | Status |
|---|---|---|
| `pynkie` | registry 404; search for "pynkie" returns 0 packages | fetched: no such package. npm may still refuse a name it judges too similar to an existing one: unverified |
| `@pynkie/*` | `scope:pynkie` search returns 0; `@pynkie/cli`, `@pynkie/core` 404 | fetched: no public packages. Whether a user or org called `pynkie` holds the scope: **unverified**, it needs a signed-in account (`npmjs.com/org/pynkie` and `/~pynkie` returned 403 to a script) |
| `@pynkie-lang/*` | `@pynkie-lang/cli` 404 | fetched: no public packages; scope ownership unverified, as above |
| `create-pynkie`, `pynkie-cli`, `pynkie-lang`, `pynkie-std` | registry 404 | fetched: free |

One fact that bears on the scope: **the GitHub account `pynkie` exists** (a user created 2020-11-02 with no public repositories; fetched) and `pynkie-lang` does not. If the GitHub org must be `pynkie-lang`, an npm scope of `@pynkie` would differ from it.

### Crate names

`pynkie` is the only crate matching "pynkie" on crates.io. All of these returned 404 (fetched, free): `pynkie-syntax`, `-parse`, `-parser`, `-check`, `-types`, `-resolve`, `-ir`, `-codegen`, `-js`, `-fmt`, `-format`, `-diagnostics`, `-db`, `-driver`, `-cli`, `-test`, `-lsp`, `-mcp`, `-std`, `-core`, and `pnk`, `pnk-syntax`, `pnk-check`. The naming scheme is decision 3.

## Part 2: what comparable tools do

Entries marked † are from memory and were not fetched for this sheet; the rest were read from the linked page.

| Tool | Build | Run | Check | Format | Test | New project | Dependencies | Editor service | Project file | Output |
|---|---|---|---|---|---|---|---|---|---|---|
| [cargo](https://doc.rust-lang.org/cargo/commands/) | `build` | `run`† | `check`† | `fmt`† | `test`† | `new`, `init`† | `add`, `remove`† | separate program† | `Cargo.toml` | [`target/`](https://doc.rust-lang.org/cargo/commands/cargo-build.html) |
| [go](https://pkg.go.dev/cmd/go) | `build` | `run` | `vet` | `fmt` | `test` | `mod init` | `get`, `mod tidy` | separate program† | `go.mod` | binary in the current directory† |
| [deno](https://docs.deno.com/runtime/reference/cli/) | `compile`, `bundle` | `run` | `check` | `fmt` | `test` | `init` | `add`, `remove`, `install` | `lsp` | `deno.json`, reads `package.json` | none needed to run |
| [bun](https://bun.sh/docs/cli/run) | `build`† | `run`, or `bun file.ts` | none | none | `test`† | `init` | `add`, `install`† | none | `package.json`, `bunfig.toml` | `--outdir`† |
| [gleam](https://gleam.run/documentation/command-line-reference) | `build` | `run`† | `check` | `format` | `test`† | `new` | `add`, `deps` | `lsp` | `gleam.toml` | `build/`† |
| [elm](https://github.com/elm/compiler/blob/master/terminal/src/Main.hs) | `make` | none (`reactor` serves) | `make --output=/dev/null` | separate program† | separate program† | `init` | `install` | separate program† | `elm.json`† | `elm-stuff/`† and `--output` |
| [zig](https://ziglang.org/learn/build-system/) | `build` | `run`† | none | `fmt`† | `test`† | `init`† | `fetch`† | separate program† | `build.zig`, `build.zig.zon`† | `.zig-cache/` and `zig-out/` |
| [roc](https://www.roc-lang.org/tutorial) | `build` | `roc main.roc` | `check` | `fmt` | `test` | none | URLs in the file's `app` header | not checked | none: the header in the main file | beside the source |

Other facts used below, all fetched:

- **Machine output.** cargo has [`--message-format=json`](https://doc.rust-lang.org/cargo/commands/cargo-build.html) and rustc [`--error-format=json`](https://doc.rust-lang.org/rustc/json.html), whose messages carry the rendered text too. `go build` and `go test` take [`-json`](https://pkg.go.dev/cmd/go) and emit one JSON object per line. `elm make` has `--report=json`. Gleam's reference shows no JSON diagnostics flag.
- **Exit codes.** cargo: [0 or 101](https://doc.rust-lang.org/cargo/commands/cargo-build.html). ESLint: [0 clean, 1 problems found, 2 configuration or internal error](https://eslint.org/docs/latest/use/command-line-interface#exit-codes). Ruff: [the same three](https://docs.astral.sh/ruff/linter/#exit-codes), "This convention mirrors that of tools like ESLint, Prettier, and RuboCop". `go run`: ["The exit status of Run is not the exit status of the compiled binary"](https://pkg.go.dev/cmd/go).
- **Run with no project.** `go run` takes a list of `.go` files; `bun run index.ts`, `deno run` and `roc main.roc` take one file.
- **npm platform binaries.** `esbuild` with `@esbuild/darwin-arm64`, and `@biomejs/biome` with `@biomejs/cli-darwin-arm64`, all exist on the registry. The mechanism is [`optionalDependencies` with `os` and `cpu`](https://docs.npmjs.com/cli/v11/configuring-npm/package-json), and one package may install several commands through [`bin`](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#bin).
- **Published compiler crates.** `oxc_parser`, `swc_ecma_parser`, `biome_js_parser`, `ruff_python_parser` and `ra_ap_syntax` exist on crates.io with underscores; `cargo-util` and `tree-sitter-cli` with hyphens.
- **A config file beside `package.json`.** ReScript keeps compiler settings in [`rescript.json`](https://rescript-lang.org/docs/manual/build-configuration) next to `package.json`, and can write JavaScript beside each source file (`in-source`).

## Part 3: decisions

### 1. Binary name and alias

- **A. `pynkie` only.** Optimises one name to search for, document and train on; no clash found anywhere. Costs six characters on every command.
- **B. `pynkie`, with `pnk` installed as a second command.** Optimises typing, and the alias matches the `.pnk` extension. npm's `bin` field supports it. Costs a path clash with the PyPI `pnk` tool, and two spellings in every transcript an agent learns from.
- **C. `pynkie`, with a clash-free alias: `pnky` or `pkie`.** Optimises typing with no clash found. Costs a name that matches neither the language nor the extension.
- **D. `pynkie` only, and the docs show a one-line shell alias.** Optimises one official name while letting people shorten it. Costs nothing shared: scripts and agents never see the alias.

Leads on evidence: A or D. None of the eight tools ships a second name for its main binary.

### 2. npm package names and scope

- **A. `pynkie` unscoped for the compiler, `@pynkie/<os>-<arch>` for the binaries, `@pynkie/*` for the standard library and first-party packages.** The esbuild pattern. Optimises `npm install pynkie`. Costs depending on the `@pynkie` scope being obtainable, and a scope that differs from a `pynkie-lang` GitHub org.
- **B. Everything scoped: `@pynkie/cli`, `@pynkie/cli-<os>-<arch>`, `@pynkie/std`.** The Biome pattern. Optimises one owner for every name. Costs a longer install line; the unscoped `pynkie` should still be held to stop squatting.
- **C. `pynkie` unscoped plus `@pynkie-lang/*`.** Optimises matching the GitHub org and not depending on `@pynkie`. Costs a longer scope in every import of a first-party package.

Leads on evidence: A, if the scope can be had. Confirming it needs the maintainer's signed-in npm account.

### 3. Workspace crate names

Proposed split, whichever spelling is chosen: `syntax` (lossless trees and both parsers), `db` (incremental queries), `resolve` (modules and names), `check` (types, classes, effects), `ir` (the target-neutral middle stage), `js` (the JavaScript target), `fmt` (formatter and syntax converter), `diagnostics`, `test`, `ts` (TypeScript parsing for the binding generator and converter), `lsp`, `mcp`, and the `pynkie` binary crate.

- **A. `pynkie-<part>` with hyphens, published.** Optimises reading like the binary's name. All are free. Costs a mismatch with the `pynkie_syntax` identifier Rust code imports.
- **B. `pynkie_<part>` with underscores, published.** The oxc, swc, Biome and Ruff convention. Optimises the crate name equalling the import name. Costs nothing found; crates.io treats the two spellings as one name.
- **C. Short unprefixed names (`syntax`, `check`) with `publish = false`.** Optimises short paths inside the workspace. Costs `cargo install pynkie` from crates.io, since a published crate cannot depend on unpublished ones, and others cannot build on the parser.

Leads on evidence: B.

### 4. The five core verbs

- **A. `build`, `run`, `check`, `fmt`, `test`.** cargo, go, deno, zig and roc spell the formatter `fmt`. Optimises matching what Rust and Deno users and agents already type. Costs one abbreviation among full words.
- **B. `build`, `run`, `check`, `format`, `test`.** Gleam's spelling. Optimises every verb being a whole word. Costs muscle memory from five of the eight tools.
- **C. `format` with `fmt` accepted as a second spelling.** Optimises nobody ever being told "unknown command". Costs two spellings in docs and in what agents learn.

`build`, `run`, `check` and `test` are near-universal and are offered without alternatives. Leads on evidence: A.

### 5. Converting a file between Paren and Curry

- **A. A flag on the formatter: `pynkie fmt --to=curry <path>`.** ADR 0004 says the formatter converts. Optimises one command and one code path. Costs surprise: `fmt` normally leaves a file where it is, and this renames `x.p.pnk` to `x.c.pnk`.
- **B. Its own verb: `pynkie convert --to=curry <path>`.** Optimises an honest name for a command that renames files. Costs one more verb.
- **C. Either of those, plus a read-only view: `pynkie show --as=curry <path>` prints the other syntax and changes nothing.** Optimises ADR 0004's promise that anyone can read any code in their preferred syntax, including dependencies they cannot rewrite. Costs a third entry point.

No surveyed tool has two syntaxes. The nearest precedents are from memory: Reason's `refmt` converting to and from OCaml syntax, and `cargo fix --edition`. No option leads.

### 6. Editor service and agent server

- **A. `pynkie lsp` and `pynkie mcp`.** `gleam lsp` and `deno lsp` are exact matches; ESLint exposes `--mcp`. Optimises the names editors' configuration already expects. Costs two acronyms a newcomer must know.
- **B. `pynkie serve lsp` and `pynkie serve mcp`.** Optimises grouping the long-running modes. Costs a word, and matches no surveyed tool.
- **C. `pynkie language-server` and `pynkie agent-server`.** Optimises plain words. Costs length in every editor config, and "agent server" is not what the protocol is called.

Leads on evidence: A.

### 7. Creating a project

- **A. `pynkie new <dir>` and `pynkie init` in the current directory.** cargo has both. Optimises both starting points. Costs two commands doing nearly one thing.
- **B. `pynkie init [dir]` only.** deno, bun, elm and zig use `init`. Optimises one verb. Costs the `new` that cargo and gleam users reach for.
- **C. A or B, plus a `create-pynkie` package so `npm create pynkie` works before anything is installed.** Optimises the JavaScript newcomer's first minute. `create-pynkie` is free. Costs one more package to publish in step with the compiler.

In every option the template's syntax is a flag (`--syntax=paren|curry`), never only a prompt, so an agent can run it. Leads on evidence: B with C.

### 8. Dependencies, given distribution through npm

- **A. No dependency commands.** People use npm, pnpm, Yarn or Bun, and the compiler reads `node_modules`, as TypeScript and ReScript do. Optimises zero duplicated machinery and every existing lockfile and workspace feature. Costs a second tool in every tutorial and an agent needing to know which one a project uses.
- **B. `pynkie add`, `remove` and `install` hand off to the project's package manager, found from its lockfile.** Optimises one tool to learn while keeping npm's machinery. Costs tracking four managers' flags.
- **C. `pynkie add`, `remove` and `install` talk to the npm registry themselves, as deno and bun do.** Optimises needing no Node installation and letting the compiler own resolution, including the foreign-code controls of ADR 0005. Costs writing a resolver, a lockfile and integrity checks.

`pynkie publish` is needed in every option, because ADR 0005 has the compiler compare exported types with the last release. Leads on evidence: B for the first slice, with C reachable later behind the same command names.

### 9. `pynkie run file.p.pnk` with no project file

ADR 0007 already requires a single command that runs one file with no project. The open part is how much that file may reach.

- **A. The file and the standard library only.** Optimises a rule with no surprises. Costs the first slice: its main module imports a second module.
- **B. The file, the standard library and modules it imports by relative path.** What `go run`, `deno run` and `bun run` do. Optimises running the line counter with no project file. Costs defining where an implicit project's root is.
- **C. B, plus dependencies declared in the file.** Roc's `app` header does this, and so do Deno's `npm:` imports (from memory). Optimises single-file scripts that use packages. Costs a second place dependencies can live.

Two details in every option: build output for a projectless run goes to a cache, not beside the source; and the JavaScript runtime is `--runtime=node|bun|deno`, defaulting to a project setting and then to the first found. Arguments follow the file name (`pynkie run main.p.pnk notes.txt`), and follow `--` when no file is named (`pynkie run -- notes.txt`), as with cargo. How arguments reach `main` is issue 38. `pynkie eval '<expression>'` covers ADR 0007's one-expression case, as `deno eval` does. Leads on evidence: B.

### 10. The project file

ADR 0005 makes every Pynkie package an npm package, so a `package.json` exists regardless. The question is where Pynkie's own settings live: edition, entry modules, target, default runtime, which dependencies may hold foreign code.

- **A. `pynkie.toml` beside `package.json`.** The `Cargo.toml` and `gleam.toml` format. Optimises comments, and a file whose presence marks a project root. Costs two files, with a rule that name, version and dependencies live only in `package.json`.
- **B. A `"pynkie"` key inside `package.json`.** Optimises one file. Costs no comments, and sharing a file every JavaScript tool rewrites.
- **C. `pynkie.json` beside `package.json`.** The `deno.json`, `elm.json` and `rescript.json` choice. Optimises a format every JavaScript tool and agent already parses and edits safely. Costs comments, unless comments are allowed and then plain JSON tools break.
- **D. `pynkie.toml` is the only file a person writes, and the compiler writes `package.json`.** Optimises one source of truth. Costs fighting package managers that expect to own `package.json`.

No option leads: cargo, gleam and bun's `bunfig.toml` use TOML; deno, elm and ReScript use JSON.

### 11. Output directory

- **A. One `build/` holding `dev/` and `release/`.** Gleam's name, cargo's shape. Optimises one line in `.gitignore`. Costs publishing: the package's shipped JavaScript sits inside a directory that also holds caches.
- **B. A hidden cache `.pynkie/` and shipped output in `dist/`.** Zig splits the same way (`.zig-cache/`, `zig-out/`), and `dist/` is what npm packages conventionally ship. Optimises a clean directory to publish and a cache that is safe to delete. Costs two directories to ignore.
- **C. JavaScript written beside each source file.** ReScript's `in-source`. Optimises imports from hand-written JavaScript with no path mapping. Costs generated files mixed into the source tree and into reviews.

Every option takes `--out-dir`. Leads on evidence: B.

### 12. How diagnostics choose the reader's syntax

ADR 0004 says errors are shown in the reader's chosen syntax. A source excerpt can only be shown as written, and a fix is an edit to the file, so both stay in the file's syntax under every option. The choice is about types, expected forms and examples in the message.

- **A. Follow the file.** Everything in a message uses the syntax of the file it points at; there is no setting. Optimises one consistent syntax per message and nothing to configure. Costs the reader who prefers the other syntax, which ADR 0004 promises to serve.
- **B. Follow the reader.** `--syntax=paren|curry`, then a `PYNKIE_SYNTAX` environment variable, then a user setting, then the project file, then the file's own syntax. Optimises ADR 0004 as written. Costs messages that can show an excerpt in one syntax and a type in the other.
- **C. B for text, and structured output carries both renderings of every type and suggestion.** Optimises editors and agents switching views without re-running. Costs payload size and a larger compatibility surface.

No surveyed tool has this problem. No option leads.

### 13. Machine-readable output

ADR 0007 requires a structured form for every diagnostic, with a format version.

- **A. `--format=json` on every command, one JSON document per run.** `elm make --report=json` works this way. Optimises the simplest thing to parse. Costs nothing arriving until the run ends, which hurts long test runs.
- **B. `--format=json` as one JSON object per line, emitted as events happen.** cargo and go work this way. Optimises streaming of diagnostics, test results and built files. Costs readers handling a stream of mixed event kinds.
- **C. B, plus `--format=sarif` for code-scanning services.** Optimises continuous integration that already reads SARIF. Costs a second format to keep in step.

In every option structured output goes to standard output and human text to standard error, each object carries the rendered text as rustc's does, and a `PYNKIE_FORMAT` environment variable lets an agent's harness set the format once. Leads on evidence: B.

### 14. Exit codes

- **A. 0 or 1.** What most command-line tools do (from memory, not fetched). Optimises simplicity. Costs a script or agent telling "your program has errors" from "the compiler broke" only by reading output.
- **B. A small fixed table: 0 success; 1 the program has problems (errors, failing tests, a file `fmt --check` would change); 2 the command was wrong (bad flag, no project, unreadable project file); 3 the compiler itself failed.** ESLint and Ruff separate the first two classes; cargo marks its own failure with 101. Optimises a script branching without parsing. Costs a table that becomes a compatibility surface.
- **C. B, with a separate code per kind of problem (type errors, test failures, formatting).** Optimises one-glance triage in CI. Costs more codes to keep stable, for information the structured output already carries.

`pynkie run` exits with the program's own code in every option, unlike `go run`; how a program sets it is issue 38. Leads on evidence: B.

### 15. Commands the other ADRs already require

ADRs 0005 and 0007 call for: the guide and library reference, an explanation by error code, applying offered fixes, the type at a position, the expanded form of an `Effect`, instances in scope, holes, the trust-marker list, a foreign-code audit, the binding generator, the TypeScript converter, and record and replay. Their names are open.

- **A. Flat verbs: `pynkie guide`, `explain E0123`, `fix`, `type-at`, `expand`, `instances`, `holes`, `trust`, `audit`, `bind`, `from-ts`, `replay`.** deno's command list is flat. Optimises short commands. Costs a long `--help` and a crowded top level.
- **B. Grouped: everyday verbs at the top, the rest under `pynkie query <what>` and `pynkie ts <bind|convert>`.** Optimises a top level a newcomer can read, and one obvious place where the language server's queries appear as commands. Costs a word per query.
- **C. Flags on existing verbs where one fits (`check --holes`, `check --fix`, `build --record`), verbs for the rest.** Optimises few names. Costs discoverability, since flags do not show in the command list.

Leads on evidence: B, weakly; go groups its module commands under `go mod`.

## Part 4: the first slice under the leading options

The line counter of [issue 33](https://github.com/dfadler/pynkie/issues/33): a pure module and a main module, once in Paren and once in Curry. ADR 0008 forbids one module in both forms, so the two versions are two projects. File and module names are illustrative; the options used are 1A, 4A, 5B, 8B, 9B, 10A, 11B and 14B.

```text
line-counter/
  paren/  package.json  pynkie.toml  src/count.p.pnk  src/main.p.pnk
  curry/  package.json  pynkie.toml  src/count.c.pnk  src/main.c.pnk
  consumer.ts
```

```sh
cd paren
pynkie check                                   # types only; exit 0
pynkie build                                   # writes dist/count.js, count.d.ts, main.js, source maps

node dist/main.js notes.txt                    # prints the line count; exit 0
bun dist/main.js notes.txt
deno run --allow-read dist/main.js notes.txt
node dist/main.js missing.txt                  # prints the handled failure; exit code per issue 38

pynkie run -- notes.txt                        # build, then run on the default runtime
pynkie run --runtime=deno -- notes.txt

cd ../curry && pynkie build
diff -r ../paren/dist dist                     # the two syntaxes must produce identical JavaScript

cd .. && pynkie run curry/src/main.c.pnk notes.txt     # no project file needed (9B)
pynkie convert --to=curry paren/src/count.p.pnk --stdout | diff - curry/src/count.c.pnk
tsc --noEmit consumer.ts                       # the TypeScript consumer checks against dist/count.d.ts
pynkie check --format=json                     # one JSON object per diagnostic for an agent
```

## Summary

| # | Decision | Options | Leads on evidence |
|---|---|---|---|
| 1 | Binary name and alias | `pynkie` only; plus `pnk`; plus `pnky` or `pkie`; documented shell alias | `pynkie` only (`pnk` clashes on PyPI) |
| 2 | npm names and scope | `pynkie` + `@pynkie/*`; all `@pynkie/*`; `pynkie` + `@pynkie-lang/*` | `pynkie` + `@pynkie/*`, scope unverified |
| 3 | Crate names | `pynkie-x`; `pynkie_x`; unpublished short names | `pynkie_x` |
| 4 | Core verbs | `fmt`; `format`; both | `build` `run` `check` `fmt` `test` |
| 5 | Syntax conversion | `fmt --to`; `convert --to`; plus read-only `show --as` | none |
| 6 | Editor and agent servers | `lsp`, `mcp`; `serve lsp`; long names | `lsp`, `mcp` |
| 7 | Creating a project | `new` + `init`; `init` only; plus `create-pynkie` | `init`, plus `create-pynkie` |
| 8 | Dependencies | none; hand off to the package manager; own installer | hand off, own installer later |
| 9 | Run with no project | file only; plus relative imports; plus in-file dependencies | plus relative imports |
| 10 | Project file | `pynkie.toml`; key in `package.json`; `pynkie.json`; generated `package.json` | none |
| 11 | Output directory | `build/`; `.pynkie/` + `dist/`; beside the source | `.pynkie/` + `dist/` |
| 12 | Diagnostics syntax | follow the file; follow the reader; both in structured output | none |
| 13 | Machine output | one JSON document; JSON lines; plus SARIF | JSON lines |
| 14 | Exit codes | 0/1; 0/1/2/3; a code per problem kind | 0/1/2/3 |
| 15 | Other required commands | flat; grouped under `query` and `ts`; flags | grouped, weakly |

Unverified and worth settling before the names are fixed: who holds the `@pynkie` npm scope (needs a signed-in account), whether npm's similarity rule accepts `pynkie`, and clashes with tools that are in no package index.
