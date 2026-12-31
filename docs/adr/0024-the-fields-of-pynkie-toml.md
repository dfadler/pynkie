# `pynkie.toml` has nine fields, and an unknown key is an error

The project file holds nine top-level fields, most of them one word, and a package that takes every default writes three or four of them. A key the compiler does not know is an error that names the nearest known key. We chose short camelCase keys because the file sits beside `package.json` and a TypeScript writer's other config file is `tsconfig.json`, and strictness because a misspelt key that is silently ignored can publish a package with nothing exposed.

ADR 0015 decided that the file exists, where it lives and what it holds, and left its fields open. This names them. It also settles a question ADRs 0011 and 0014 left open: a package's test suite counts as an application.

## Decisions

**The file as a whole**

- **Key style:** one-word keys where a word is enough, and camelCase where two are needed.
- **Unknown keys:** an error that names the nearest known key. Nothing is ignored and nothing is only a warning.

**The fields**

| Field | Value | When absent |
|---|---|---|
| `edition` | a year as a string, `"2027"` | an error; `pynkie init` writes it |
| `source` | one directory, the source root | `"src"` |
| `entry` | a list of module names, `["Main"]` | no entry modules; the package is a library |
| `exposed` | a list of module names, `["Text.Lines"]` | nothing is exposed |
| `platform` | the platform package's npm name | an error when `entry` is not empty |
| `target` | the output target | `"javascript"` |
| `runtime` | `"node"`, `"bun"` or `"deno"`, the same words as `--runtime` (ADR 0015) | `"node"` |
| `foreign` | a list of dependency names that may hold foreign code | no dependency may |
| `boundaryChecks` | `false` turns the boundary check off in both build modes (ADR 0023) | on |

- **Modules are listed by name,** not by file path. A name is the module's path under the source root (ADR 0011) and does not change when `pynkie convert` renames a file from one syntax to the other.
- **One platform per package** (ADR 0014).
- **Foreign code:** a dependency that contains a foreign declaration or a trust marker and is not listed in `foreign` is a build error that names the line to add. The package's own foreign code needs no entry. First-party packages get no exemption, so an application lists its platform package.

**Tests**

- A package's test suite counts as an application: nothing depends on it, so it may declare an instance that neither the type's package nor the type class's package provides (ADR 0011). Such an instance exists only in the test build.

The line counter's file, with the platform package's name still a placeholder:

```toml
edition = "2027"
entry = ["Main"]
exposed = ["Text.Lines"]
platform = "@pynkie/cli-platform"
foreign = ["@pynkie/cli-platform"]
```

## Considered Options

- **kebab-case or snake_case keys:** what `Cargo.toml` and `gleam.toml` use, but neither is what the file's neighbours use.
- **No `source` field, or a list of directories:** a project that keeps Pynkie beside TypeScript could not move it; a list makes a module's name depend on which root it is found under.
- **Modules listed by file path:** the path changes when a file is converted.
- **An edition written as a counting number, or optional:** a number says nothing about when it was current; an optional one changes a package's meaning when the compiler is upgraded, against ADR 0005.
- **An unknown key as a warning, or ignored:** a misspelt `exposd` publishes a package with nothing exposed.
- **A platform per entry module:** needed only by a package with a command-line entry and a browser entry, which the first slice does not have.
- **`target` and `runtime` required:** two lines in every file to state the only target and the stated Node floor (ADR 0016).
- **First-party packages exempt from the `foreign` list:** a shorter file, but the standard library and platforms would gain a privilege a user package lacks, against ADR 0005.
- **Foreign code allowed unless a deny list names it:** nothing to write, and nothing that stops a new dependency from bringing foreign code in unnoticed.
- **A `[checks]` table for the boundary setting:** worth it only once there are several such switches.
- **Tests following the package's own rule:** a test with a fake service could not supply an instance the package does not ship.

## Consequences

- The year in `edition` is a placeholder until editions are designed. What an edition may change, and how two coexist in one program, are still open on the map.
- A package with a command-line entry and a browser entry cannot be one package under "one platform per package". Lifting that needs a per-entry form later.
- Nearly every application lists its platform package under `foreign`. `pynkie init` writes the line, and the build error names it when it is missing.
- The compiler must know, for every dependency, whether it contains foreign code. With ADR 0019's rule that applications compile dependencies from source, it reads that from the source.
- `pynkie check` now has more to compare: ADR 0016's derived `package.json` fields follow from `exposed`, and ADR 0019's `bin` from `entry`.
- An instance declared in a test build can make a test pass that the shipped package would fail without it. The instances-in-scope query of ADR 0007 must say when an instance comes from the tests.
- Adding a field later is safe for old files. Renaming one is not, because an unknown key is an error; a rename needs a new edition and a codemod.
- Not decided here: where test files live (since decided by ADR 0032), the values `target` may take beyond `"javascript"`, a per-entry platform, whether one export can opt out of the boundary check, settings for the formatter and the editor service, and the lockfile.

Decided with the project owner on 2026-12-31 in [issue 84](https://github.com/dfadler/pynkie/issues/84). Survey of other tools' project files: [package manifest research](https://github.com/dfadler/pynkie/blob/research/package-manifest/docs/research/package-manifest.md), section 3.
