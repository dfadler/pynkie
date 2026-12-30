# The package manifest: what npm, Node, TypeScript and six other languages fix in advance

Research for the two items [ADR 0011](../adr/0011-modules-and-packages.md) left open: the manifest's file and format, and how an optional dependency is stated to npm. [ADR 0005](../adr/0005-javascript-first-with-pluggable-targets-and-typed-foreign-code.md) fixes that Pynkie packages are npm packages. This file lays out facts and options and does not choose.

**Sourcing.** Every link below was fetched on 2026-12-29 unless the sentence is tagged *(memory)*, which means it rests on recall and is unverified, or *(inference)*, which means it follows from the cited text but the text does not say it. Most pages were read through a summarising fetch tool, so quotations are short and were not all re-checked character by character; the Node errors page, the spago README and the PureScript registry spec were read as raw text. Sentences tagged *(run)* were checked on the same day by running Node 24.21.0, or TypeScript 5.3.3, 5.9.3 and 7.0.2, on a throwaway package. No fetched page contained text addressed to AI agents; the Deno and Bun pages carry "Ask AI" interface labels, which were not followed.

## Summary

- **`exports` is the whole public surface of an npm package, and Node enforces it.** A subpath not listed fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`. This is the same guarantee ADR 0011 gives the exposed-modules list.
- **One `*` pattern can expose a whole module tree**, because `*` matches across `/`. A `null` target hides a subfolder. A pattern exposes everything it matches, so it cannot express "these five modules and no others" as tightly as an explicit list.
- **TypeScript finds a `.d.ts` that sits beside its `.js` by extension substitution.** It reads `exports` only under `node16`, `nodenext` and `bundler` resolution. The top-level `types` field and `typesVersions` are not read when `exports` is read.
- **npm has two ways to say "optional", and they are opposites for the consumer.** `optionalDependencies` are installed by default and tolerated if they fail. An optional peer (`peerDependenciesMeta`) is never installed automatically. npm, pnpm and Bun agree on this; Yarn's documentation says it never installs any peer.
- **A module that imports an absent package fails only when that module is imported**, with `ERR_MODULE_NOT_FOUND`. Other subpaths of the same package still load.
- **Of the six languages surveyed, only Kotlin/JS generates `package.json`.** ReScript uses `package.json` for versions and its own file for build settings. Elm, PureScript and Gleam have their own registries and leave npm dependencies to the user.
- **A custom top-level key in `package.json` is common practice but not something npm's documentation permits or forbids.** The registry keeps such keys in a version's full metadata and leaves them out of the abbreviated metadata installers read.
- **npm decides versions from the dependency fields of `package.json` and the lockfile.** `package-lock.json` is never published and is ignored outside the root project, so a library's lockfile governs nothing for its consumers.

## 1. Entry points

### What Node reads

- **`main`** is the entry when the package is imported by name. When both are present, "the `exports` field takes precedence over `main`" ([Node, packages: main](https://nodejs.org/api/packages.html#main)). `exports` arrived in Node 12.7.0 ([history table](https://nodejs.org/api/packages.html#packagejson-and-file-extensions)).
- **Encapsulation.** "When the `exports` field is defined, all subpaths of the package are encapsulated", and an unlisted subpath throws `ERR_PACKAGE_PATH_NOT_EXPORTED` ([main entry point export](https://nodejs.org/api/packages.html#main-entry-point-export)). A package whose `exports` has no `"."` key cannot be imported by its bare name *(run)*.
- **Subpath exports.** One key per subpath, such as `"./submodule.js": "./src/submodule.js"` ([subpath exports](https://nodejs.org/api/packages.html#subpath-exports)). Targets "must be relative URL strings starting with `./`" ([targets](https://nodejs.org/api/packages.html#targets-must-be-relative-urls)).
- **Subpath patterns.** `*` is a plain string substitution that matches "including if it contains any `/` separators", with no special handling of file extensions. A `null` target excludes a subfolder: `"./features/private-internal/*": null` ([subpath patterns](https://nodejs.org/api/packages.html#subpath-patterns)).
- **Conditional exports.** Node's own conditions are `node-addons`, `node`, `import`, `require`, `module-sync`, `worker` and `default`. "Within the `exports` object, key order is significant", and `default` "should always come last" ([conditional exports](https://nodejs.org/api/packages.html#conditional-exports)). `types` is a community condition that Node ignores; Node's page says it "should always be included first" ([community conditions](https://nodejs.org/api/packages.html#community-conditions-definitions)).
- **`"type": "module"`** makes `.js` files in the package ES modules. Without it, "`.js` files are treated as CommonJS" ([package.json and file extensions](https://nodejs.org/api/packages.html#packagejson-and-file-extensions)). ADR 0005 emits modules only, so the field or the `.mjs` extension is needed.
- **`imports`** defines package-private specifiers that "must always start with `#`" and may map to external packages ([subpath imports](https://nodejs.org/api/packages.html#subpath-imports)).

### What npm adds

npm's own page describes `exports` briefly and sends the reader to Node's documentation. Of `type` it says "This field is not used by npm". It has no entry for `types`. `files` is the list of patterns that go into the tarball ([npm, package.json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json)).

### What TypeScript requires

- **`exports` is read only under some settings.** It is read "when `moduleResolution` is set to `node16`, `nodenext`, or `bundler`" ([modules reference: package.json exports](https://www.typescriptlang.org/docs/handbook/modules/reference.html#packagejson-exports)). `node10` does not read it; the reference notes `node10` was deprecated in TypeScript 6.0 and removed in 7.0 ([node10](https://www.typescriptlang.org/docs/handbook/modules/reference.html#node10-formerly-known-as-node)).
- **A sibling declaration file is found without a `types` condition.** A resolved `/mod.js` is looked up as `/mod.ts`, `/mod.tsx`, `/mod.d.ts`, then `/mod.js` ([file extension substitution](https://www.typescriptlang.org/docs/handbook/modules/reference.html#file-extension-substitution)). This holds for an `exports` target with no `types` condition: the importer got the declared types under `node16`, `nodenext` and `bundler`, and with the `.d.ts` removed the same import failed with TS7016 *(run)*.
- **Conditions.** "TypeScript always matches the `types` and `default` conditions if present", plus `import` or `require` by syntax, and `node` under `node16` ([supported features](https://www.typescriptlang.org/docs/handbook/modules/reference.html#supported-features)).
- **Top-level `types`, `typings` and `main`** are tried in that order, but only "if a directory's package.json `exports` field is not read" ([main and types](https://www.typescriptlang.org/docs/handbook/modules/reference.html#packagejson-main-and-types)). `typesVersions` likewise "is not read in situations when package.json `exports` are read" ([typesVersions](https://www.typescriptlang.org/docs/handbook/modules/reference.html#packagejson-typesversions)).
- **Module format of a declaration file.** A `.d.ts` is an ES module declaration if the nearest `package.json` has `"type": "module"`, otherwise CommonJS; `.d.mts` and `.d.cts` are fixed ([module format detection](https://www.typescriptlang.org/docs/handbook/modules/reference.html#module-format-detection)).
- The older publishing page still recommends a top-level `types` field and does not mention `exports` ([publishing](https://www.typescriptlang.org/docs/handbook/declaration-files/publishing.html#including-declarations-in-your-npm-package)).

### The smallest `package.json` that exposes several modules with types

With each `.d.ts` emitted beside its `.js`:

```json
{
  "name": "@scope/text",
  "version": "1.0.0",
  "type": "module",
  "exports": {
    "./Text/Lines": "./dist/Text/Lines.js",
    "./Text/Words": "./dist/Text/Words.js"
  }
}
```

The pattern form is shorter and exposes every file under `dist` except what is set to `null`:

```json
{
  "name": "@scope/text",
  "version": "1.0.0",
  "type": "module",
  "exports": {
    "./*": "./dist/*.js",
    "./Internal/*": null
  }
}
```

Both forms were run on Node 24.21.0: the listed subpaths load, `@scope/text/Internal/X` and the bare name fail with `ERR_PACKAGE_PATH_NOT_EXPORTED` *(run)*. TypeScript 5.3.3, 5.9.3 and 7.0.2 agree under `node16`, `nodenext` and `bundler`: the listed subpath is typed from its sibling `.d.ts`, and the hidden one is TS2307 *(run)*. If the declaration files lived elsewhere, each target would become an object with `types` first and `default` last.

Two limits follow from the cited text, and a third from the runs. The third concerns the module format, not the declaration lookup. From a `.cts` file the types were still found, but the import was rejected with TS1479 (a CommonJS file cannot `require` an ES module) under `node16` on all three versions and under `nodenext` on 5.3.3; `nodenext` on 5.9.3 and 7.0.2 accepted it. Node itself depends on the version *(run)*:

| Node | `require()` of the ES-module-only package | `require()` of the dual package | `import()` of either |
|---|---|---|---|
| 8.15.1, 12.16.1 | `MODULE_NOT_FOUND` (the subpath is not resolved) | `MODULE_NOT_FOUND` | Not available unflagged |
| 20.11.0 | `ERR_REQUIRE_ESM` | Loads the `.cjs` | Loads the `.js` |
| 22.9.0 | `ERR_REQUIRE_ESM`; loads with `--experimental-require-module` and a warning | Loads the `.cjs` | Loads the `.js` |
| 22.13.1, 22.22.1, 24.21.0 | Loads the `.js`, no flag, no warning | Loads the `.cjs` | Loads the `.js` |

The runs match Node's documented history. `require()` of an ES module was added behind `--experimental-require-module` in 22.0.0 and 20.17.0, left the flag in 23.0.0, 22.12.0 and 20.19.0, stopped printing an experimental warning in 23.5.0, 22.13.0 and 20.19.0, and stopped being experimental in 25.4.0 and 24.15.0. It only loads a module that "is fully synchronous (contains no top-level `await`)" ([Node, modules: loading ECMAScript modules using `require()`](https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require), read from the [page source](https://raw.githubusercontent.com/nodejs/node/main/doc/api/modules.md)). So the 20.11.0 result is specific to Node 20 before 20.19.0. A dual package removes that error: with each target written as `{ "import": "./dist/Text/Lines.js", "require": "./dist/Text/Lines.cjs" }` and a `.d.ts` beside the `.js` and a `.d.cts` beside the `.cjs`, still with no `types` condition, an ES module importer was typed from the `.d.ts` and a CommonJS importer from the `.d.cts`, with no TS1479, on all three versions under `node16` and `nodenext` (and `bundler` for the ES module importer). Node 24.21.0 loaded the matching file for `import` and for `require()`. This held for the explicit and the pattern form, and removing the `.d.cts` gave TS7016 *(run)*. ADR 0005 has the compiler emit modules only, so a dual package would be a change to that ADR, not something the manifest can add by itself.

Consumers on TypeScript's `node10` resolution do not see `exports` at all, so neither form gives them subpath types (TS2307 on 5.3.3 *(run)*). And the explicit form grows by one line per exposed module, which matters only if a person writes it; ADR 0011 has the compiler write it.

### Bun and Deno

On 2026-12-30 a fresh test package was run under Node 24.21.0, Bun 1.3.9 and Deno 2.9.7 (`deno run -A --cached-only`, resolving from `node_modules`) *(run)*. The package has `"type": "module"`, two `exports` entries, an unlisted `dist/Internal/X.js`, and a module `Text/Json` that imports an optional peer which is not installed.

| Case, by `import()` and by `require()` | Node 24.21.0 | Bun 1.3.9 | Deno 2.9.7 |
|---|---|---|---|
| Listed module | Loads | Loads | Loads |
| Unlisted module | `ERR_PACKAGE_PATH_NOT_EXPORTED` | `ERR_MODULE_NOT_FOUND` (`MODULE_NOT_FOUND` from `require()`) | Refused; the message names `ERR_PACKAGE_PATH_NOT_EXPORTED`, the code is `ERR_MODULE_NOT_FOUND` from `import()` |
| Bare package name | `ERR_PACKAGE_PATH_NOT_EXPORTED` | As the row above | As the row above |
| Module importing the absent optional peer | `ERR_MODULE_NOT_FOUND` | `ERR_MODULE_NOT_FOUND` | `ERR_MODULE_NOT_FOUND` |
| The same module once the peer is installed | Loads | Loads | Loads |

All three enforce `exports`, load the ES module through `require()`, and fail on the optional peer only when the module that imports it is itself imported. Only the error codes differ.

**Deno with `npm:` specifiers.** The same five cases were run by `import("npm:@demo/text@1.0.0/...")` in two ways: resolving from the project's `node_modules`, and with no `node_modules` or `package.json`, fetching into a fresh Deno cache from a throwaway registry served on `127.0.0.1` (`NPM_CONFIG_REGISTRY`) *(run)*. The results match the Deno column above. In the second way Deno did not fetch the optional peer on its own; the module that needs it loaded once the application imported `npm:@demo/json` itself.

**JSR.** Nothing was published. Three things were run locally *(run)*:

- `deno publish --dry-run` in the package with only `package.json` stops with "Couldn't find a deno.json, deno.jsonc, jsr.json or jsr.jsonc configuration file". JSR does not read `package.json`.
- With a `jsr.json` that repeats the name, version and `exports` map, the dry run type-checks each exposed module and fails on the one that imports the optional peer: `Import "@demo/json" not a dependency and not in import map`. Mapping the name to `npm:@demo/json@^1.0.0` in `jsr.json` moved the error to the package not being installed; the dry run was not taken further.
- Against a local mock of the registry (`JSR_URL`), `jsr:` imports load a listed module, refuse an unlisted one and the bare name (`Unknown export`), and refuse the module that imports the optional peer (`Import "@demo/json" not a dependency`). The mock's file layout was written from memory of JSR's registry and was accepted by Deno 2.9.7; it was not checked against JSR's documentation.

So a Pynkie package as ADR 0016 describes it works from npm under Deno, and would need a second manifest and a different answer for optional dependencies to be published on JSR *(inference from the runs)*.

### Editors

Editors were checked by driving `tsserver`, the language service that ships in the `typescript` package, over its own protocol, against the ES-module-only test package *(run)*. One editor window was opened afterwards, described at the end of this section.

| Project settings | TypeScript | Errors | Hover on the import | Go to definition |
|---|---|---|---|---|
| `tsconfig.json` with `node16`, `nodenext` or `bundler` | 5.3.3, 5.9.3 | None | `const count: (s: string) => number` | `dist/Text/Lines.d.ts` |
| No `tsconfig.json`, VS Code's settings for TypeScript 5.4 and later | 5.9.3 | None | Typed, from a `.ts` and from a plain `.mjs` importer | `dist/Text/Lines.d.ts` |
| No `tsconfig.json`, VS Code's settings for TypeScript before 5.4 | 5.3.3 | TS2307 | Untyped | Not found |
| No `tsconfig.json`, `tsserver`'s own defaults | 5.3.3, 5.9.3 | TS2307 in a `.ts` file; untyped and silent in a `.mjs` file | Untyped | Not found |
| `tsconfig.json` with `node16`, `nodenext` or `bundler` | 7.0.2 | None | `const count: (s: string) => number` | `dist/Text/Lines.d.ts` |
| No `tsconfig.json`, the server's own defaults | 7.0.2 | None, from a `.ts` and from a plain `.mjs` importer | Typed | `dist/Text/Lines.d.ts` |

TypeScript 7 has no `tsserver`: its `tsc` binary starts a Language Server Protocol server with `tsc --lsp -stdio`, which reported itself as `typescript-go` 7.0.2 and was driven with `initialize`, `textDocument/didOpen`, `textDocument/diagnostic`, `textDocument/hover` and `textDocument/definition` *(run)*. The client sent no compiler options, so unlike `tsserver` 5.x its own defaults read `exports` and find the sibling `.d.ts`. A control file with a wrong argument, a wrong annotation and an import of the hidden module got TS2345, TS2322 and TS2307, so the empty error lists are real.

So the sibling `.d.ts` is found in an editor exactly when the project's resolution setting reads `exports`. The case to note is a file with no `tsconfig.json`. VS Code sends `tsserver` its own options for such files: `module` `Preserve` and `moduleResolution` `Bundler` from TypeScript 5.4, `ESNext` and `Node` before that, with the `js/ts.implicitProjectConfig.module` setting (default `ESNext`) overriding `module` ([VS Code source, `tsconfig.ts`](https://github.com/microsoft/vscode/blob/main/extensions/typescript-language-features/src/tsconfig.ts), [extension `package.json`](https://github.com/microsoft/vscode/blob/main/extensions/typescript-language-features/package.json)). An editor that sends no options gets `tsserver`'s defaults, under which the subpath does not resolve.

The other editors looked up reach `tsserver` through one of two wrappers, and both carry VS Code's defaults:

| Editor | Server used by default | Options for a file with no `tsconfig.json` |
|---|---|---|
| Zed | vtsls; typescript-language-server as the alternate ([Zed docs](https://github.com/zed-industries/zed/blob/main/docs/src/languages/typescript.md)) | VS Code's: vtsls is "an LSP wrapper around TypeScript extension bundled with VSCode" ([vtsls README](https://github.com/yioneko/vtsls/blob/main/README.md)) |
| Neovim (`ts_ls` in nvim-lspconfig) | typescript-language-server ([`ts_ls.lua`](https://github.com/neovim/nvim-lspconfig/blob/master/lsp/ts_ls.lua)) | Same as VS Code, see below |
| Helix | typescript-language-server ([`languages.toml`](https://github.com/helix-editor/helix/blob/master/languages.toml)) | Same |
| Emacs (Eglot) | typescript-language-server, after `rass ts` ([`eglot.el`](https://github.com/emacs-mirror/emacs/blob/master/lisp/progmodes/eglot.el)) | Same |
| Sublime Text (LSP-typescript) | typescript-language-server ([README](https://github.com/sublimelsp/LSP-typescript/blob/master/README.md)) | Same |
| WebStorm | Its own integration with the TypeScript language service | An "Options" field holds what is passed "when the `tsconfig.json` file is not found"; its default is not stated ([WebStorm help](https://www.jetbrains.com/help/webstorm/typescript-support.html)) |

typescript-language-server's option function is marked as synced from VS Code's file and has the same rule: `Preserve` and `Bundler` from TypeScript 5.4, `ESNext` and `Node` before ([`src/utils/tsconfig.ts`](https://github.com/typescript-language-server/typescript-language-server/blob/master/src/utils/tsconfig.ts)); its `implicitProjectConfiguration.module` setting defaults to `ESNext` ([configuration](https://github.com/typescript-language-server/typescript-language-server/blob/master/docs/configuration.md)). These are the two option sets already run above, so with TypeScript 5.4 or later all of these editors but WebStorm find the sibling `.d.ts` with no `tsconfig.json`, and with an older TypeScript none does. That each wrapper sends the options on every start was read from source, not observed in the editor.

**What editors send the TypeScript 7 server.** Nothing that changes resolution, as of the `main` branch of `microsoft/typescript-go` at commit `89d5d5b2849a`, read on 2026-12-30. The server has no message through which a client can set compiler options for files without a `tsconfig.json`: its initialization options are `disablePushDiagnostics`, `codeLensShowLocationsCommandName`, `userPreferences`, `enableTelemetry`, `logVerbosity`, `runExternalCode` and `trackFlakyDiagnostics` ([`lsp_generated.go`](https://github.com/microsoft/typescript-go/blob/main/internal/lsp/lsproto/lsp_generated.go)), and the one function that sets such options is marked temporary, to be removed "when we have `handleDidChangeConfiguration`/implicit project config support" ([`server.go`](https://github.com/microsoft/typescript-go/blob/main/internal/lsp/server.go)); a search of every file in a clone of that commit found only the test client and the test harness calling it ([`lspclient.go`](https://github.com/microsoft/typescript-go/blob/main/internal/testutil/lsptestutil/lspclient.go), [`fourslash.go`](https://github.com/microsoft/typescript-go/blob/main/internal/fourslash/fourslash.go)), and `implicitProjectConfig` nowhere but that comment. With none set, the server builds the project with `module` `ESNext` and `moduleResolution` `Bundler`, plus `allowJs`, `strictNullChecks` and `resolveJsonModule` among others ([`project.go`](https://github.com/microsoft/typescript-go/blob/main/internal/project/project.go)), which is why the run above was typed.

| Client | What it passes |
|---|---|
| VS Code, the extension in the TypeScript 7 repository | `codeLensShowLocationsCommandName`, `enableTelemetry`, `logVerbosity`, `runExternalCode`, `trackFlakyDiagnostics`; no compiler options, and no `implicitProjectConfig` setting in its manifest ([`client.ts`](https://github.com/microsoft/typescript-go/blob/main/_extension/src/client.ts), [`package.json`](https://github.com/microsoft/typescript-go/blob/main/_extension/package.json)) |
| Neovim (`tsc` in nvim-lspconfig; `tsgo` is a deprecated alias) | Starts `tsc --lsp --stdio`; its settings cover inlay hints and code lenses only ([`tsc.lua`](https://github.com/neovim/nvim-lspconfig/blob/master/lsp/tsc.lua)) |
| Zed, Helix, Emacs (Eglot) | No TypeScript 7 entry in the pages and files cited in the table above |

The release itself says the same. The tag `typescript/v7.0.2` (commit `2bd066d87f5b`, dated 2026-07-07) was cloned and searched whole: the built-in options are identical ([`project.go`](https://github.com/microsoft/typescript-go/blob/typescript/v7.0.2/internal/project/project.go)); the initialization options are the first five of the list above, without `runExternalCode` and `trackFlakyDiagnostics` ([`lsp_generated.go`](https://github.com/microsoft/typescript-go/blob/typescript/v7.0.2/internal/lsp/lsproto/lsp_generated.go)); the extension sends `codeLensShowLocationsCommandName`, `enableTelemetry` and `logVerbosity` ([`client.ts`](https://github.com/microsoft/typescript-go/blob/typescript/v7.0.2/_extension/src/client.ts)); the setter carries the same "temporary" comment and its only callers are the test client and test harness ([`lspclient.go`](https://github.com/microsoft/typescript-go/blob/typescript/v7.0.2/internal/testutil/lsptestutil/lspclient.go), [`fourslash.go`](https://github.com/microsoft/typescript-go/blob/typescript/v7.0.2/internal/fourslash/fourslash.go)); and `implicitProjectConfig` appears nowhere but that comment.

So on TypeScript 7 a file with no `tsconfig.json` gets the same resolution in every editor, and that resolution reads `exports`.

**Observed in VS Code.** On 2026-12-30 the test package was opened in VS Code 1.151.1 with no `tsconfig.json`, on a machine whose settings turn on `js/ts.experimental.useTsgo` and which has the TypeScript native-preview extension 1.1.0 installed *(run)*. The process VS Code started was that extension's `tsc --lsp --stdio`, TypeScript 7.1.2. A file importing `count` from the listed subpath and assigning its result to a `string`, then importing the hidden module, showed two entries in the Problems panel: `Type 'number' is not assignable to type 'string'. ts(2322)` and `Cannot find module '@demo/text/Internal/X' or its corresponding type declarations. ts(2307)`. The first proves the sibling `.d.ts` was read; the second that `exports` hides what it does not list. The switch was then turned off for that folder alone, with `"js/ts.experimental.useTsgo": false` in its `.vscode/settings.json`. VS Code stopped the TypeScript 7 process and started `tsserver.js` from its own bundled TypeScript 6.0.3, and the Problems panel showed the same two entries, ts(2322) and ts(2307) *(run)*. So VS Code's built-in server, sending its own options for a file with no `tsconfig.json`, also reads the sibling `.d.ts`. In Restricted Mode, before the folder was trusted, no TypeScript server started and the same file showed no errors.

## 2. Optional dependencies

### npm

- **`optionalDependencies`** are for a dependency that may be used but whose absence must not stop the install: npm continues if it "cannot be found or fails to install". An entry overrides the same name in `dependencies`. `npm install --omit=optional` skips them. "It is still your program's responsibility to handle the lack of the dependency" ([optionalDependencies](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#optionaldependencies)).
- **`peerDependencies`**: "As of npm v7, peerDependencies are installed by default"; npm 3 to 6 only warned ([peerDependencies](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#peerdependencies)). A conflict resolves to the nearest non-peer specification with a warning, or fails under `--strict-peer-deps` ([npm install](https://docs.npmjs.com/cli/v11/commands/npm-install#strict-peer-deps)).
- **`peerDependenciesMeta` with `"optional": true`**: "Npm will not automatically install optional peer dependencies" ([peerDependenciesMeta](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#peerdependenciesmeta)). The page's example lists the name in both `peerDependencies` and `peerDependenciesMeta`; it does not say whether both are required, or whether npm warns when the peer is missing.

So the two fields differ in who decides. With `optionalDependencies` the package is installed for everyone unless the install fails or the consumer opts out. With an optional peer nothing is installed unless the consumer adds the dependency themselves.

### A module present only when the dependency is installed

Node resolves imports per module. A module that imports a package that is not installed fails with `ERR_MODULE_NOT_FOUND`: "a module file could not be resolved by the ECMAScript modules loader while attempting an `import` operation" ([Node errors](https://nodejs.org/api/errors.html#err_module_not_found)). In the test package, a subpath whose file imports an absent package failed with that code only when that subpath was imported; a sibling subpath loaded normally *(run)*.

npm has no field that makes a file, or an `exports` entry, conditional on another package being installed; none of the pages fetched describes one. The conditions in `exports` are chosen by the runtime and its flags, not by what is in `node_modules`. So "built only when the dependency is installed" has to be done by something other than npm: either the file is always published and simply fails to load when the peer is absent, or the consumer's compiler builds it from the published Pynkie source (ADR 0005 has libraries publish source beside compiled JavaScript).

### pnpm, Yarn and Bun

| | Regular peers | Optional peers | `optionalDependencies` | Undeclared imports |
|---|---|---|---|---|
| npm | Installed since v7 | Not installed | Installed; failure tolerated | Possible with the default hoisted layout |
| pnpm | Installed; `autoInstallPeers` defaults to true | Used only if a satisfying version is already installed | As npm *(inference)* | Root of `node_modules` holds only direct dependencies |
| Yarn | "never installs them for you" | A missing one logs no warning | Allowed a failing `postinstall` | Throws under Plug'n'Play |
| Bun | "installs `peerDependencies` by default" | Not installed; uses one already present | Installed; `install.optional` defaults to true | Not stated |

- **pnpm.** `autoInstallPeers` and `strictPeerDependencies` (default false) are documented under [peer dependency settings](https://pnpm.io/settings/peer-dependencies). `peerDependenciesMeta` may mark a name optional even when it is absent from `peerDependencies` ([pnpm, package.json](https://pnpm.io/package_json#peerdependenciesmetaoptional)). pnpm links only direct dependencies into the root of `node_modules`, where npm's flat layout gives code "access to dependencies that are not added as dependencies to the project" ([motivation](https://pnpm.io/motivation#creating-a-non-flat-node_modules-directory)).
- **Yarn.** The pages fetched are the Yarn 6 preview documentation. They define `peerDependenciesMeta.optional` as whether "to log a warning when the peer dependency can't be satisfied" ([manifest](https://yarnpkg.com/configuration/manifest#field-peerdependenciesmetanameoptional)), say of peers that "the package manager never installs them for you" ([peer dependencies](https://yarnpkg.com/concepts/peer-dependencies)), and say "accessing a ghost dependency under Plug'n'Play throws an error" ([Plug'n'Play](https://yarnpkg.com/features/pnp#how-does-plugnplay-work)).
- **Bun.** "If a peer dependency is marked optional in `peerDependenciesMeta`, Bun doesn't install it, but uses a version that's already installed if there is one" ([bun install](https://bun.sh/docs/pm/cli/install)). `--omit` takes `dev`, `optional` or `peer`.

The consequence for a module that imports an optional package: under pnpm and Yarn Plug'n'Play the import only resolves if the importing package declares the name, so an instance module must declare its optional package in one of the two fields. Under npm's hoisted layout an undeclared import can work by accident.

## 3. Other languages' manifests

| | File | Format | Registry | Holds what `package.json` cannot | Relation to `package.json` |
|---|---|---|---|---|---|
| Elm | `elm.json` | JSON | package.elm-lang.org | `exposed-modules`, `elm-version`, tested version ranges, source directories | Unrelated; neither page mentions npm |
| PureScript | `spago.yaml` (registry: `purs.json`) | YAML, JSON | PureScript Registry | Package set, compiler backend, bundle settings | Beside it; user runs npm by hand |
| Gleam | `gleam.toml` | TOML | Hex | Target, `internal_modules`, per-target settings | Beside it; "no special support for `npm`" |
| ReScript | `rescript.json` | JSON | npm | Source directories, module format, suffix, namespace, compiler flags | Beside it; names only, versions stay in `package.json` |
| Scala.js | `build.sbt` | Scala code | Not stated on pages read | The whole build | Hand-written beside it, or managed by a plugin |
| Kotlin/JS | `build.gradle.kts` | Kotlin code | Not stated on pages read | The whole build | Generated |

**Elm.** `elm.json` has a `type` of `package` or `application`, and "all the other fields are based on this choice". A package has `name`, `summary`, `license`, `version`, `exposed-modules`, `elm-version`, `dependencies` and `test-dependencies`; `exposed-modules` is a flat list, or a labelled list once there are five or more modules. Package dependencies are ranges such as `"1.0.0 <= v < 2.0.0"` and "should only express tested ranges" ([elm.json for packages](https://raw.githubusercontent.com/elm/compiler/master/docs/elm.json/package.md)). An application lists exact versions, split into direct and indirect, so the file "doubles as a lock file" ([elm.json for applications](https://raw.githubusercontent.com/elm/compiler/master/docs/elm.json/application.md)).

**PureScript.** `spago.yaml` has a `workspace` section for the project's dependencies as a whole (package set, extra packages, backend) and a `package` section (name, dependencies, test, run, bundle). `spago.lock` "tracks the exact dependency tree of a package along with other metadata, such as integrity hashes, and should be committed". `spago publish` sends a library to the PureScript Registry. On npm, the README's answer is that "you should run the appropriate package-manager for that (e.g. npm)", and it gives two reasons: transitive npm packages may be browser-only or Node-only, and JavaScript is not the only backend ([spago README](https://raw.githubusercontent.com/purescript/spago/master/README.md)). The registry's own manifest is `purs.json` (name, version, license, location, ref, and optional fields); a package with only `spago.yaml` gets a `purs.json` generated into its tarball. A `package.json` in the package root is always included in the tarball, and `package-lock.json`, `yarn.lock` and `pnpm-lock.yaml` are always excluded ([registry spec](https://raw.githubusercontent.com/purescript/registry-dev/master/SPEC.md)).

**Gleam.** `gleam.toml` is TOML 1.1 with `name`, `version`, `target`, `dependencies`, `dev_dependencies`, `internal_modules`, a compiler version requirement, and a `[javascript]` section with `typescript_declarations`, `source_maps` and `runtime` ([gleam.toml reference](https://gleam.run/documentation/gleam-toml-reference)). Resolving dependencies writes `manifest.toml` "to lock the used versions", and `gleam publish` publishes to Hex ([command line reference](https://gleam.run/documentation/command-line-reference)). "Gleam does not have any special support for `npm`"; a package whose foreign code needs an npm package is told to "clearly document any node modules that the users will need to install" ([externals](https://gleam.run/documentation/externals/)).

**ReScript.** "`rescript.json` is the single, mandatory build meta file". Its `dependencies` are names that, "just like `package.json`'s dependencies", are "searched in `node_modules`"; the page shows no version syntax. It also holds `sources`, `package-specs` (module format, in-source output), `suffix`, `namespace`, `jsx` and compiler flags ([build configuration](https://rescript-lang.org/docs/manual/build-configuration)). "ReScript libraries are just like JavaScript libraries: published & hosted on NPM" ([libraries](https://rescript-lang.org/docs/manual/libraries)). No ReScript lockfile is mentioned. This is the closest precedent to Pynkie's position: npm is the registry and the resolver, and the language's file adds only what npm does not know. The pages do not say outright that a dependency must appear in both files.

**Scala.js.** The manifest is `build.sbt` with the `sbt-scalajs` plugin ([project setup](https://www.scala-js.org/doc/project/)); Scala.js libraries are depended on with `%%%`, which adds the Scala.js version to the artifact name ([dependencies](https://www.scala-js.org/doc/project/dependencies.html)). npm is outside the core tool. The scalajs-bundler plugin states npm packages in the build (`npmDependencies in Compile += "uuid" -> "~3.1.0"`) and uses a `yarn.lock` in the project directory when Yarn is enabled ([scalajs-bundler reference](https://scalacenter.github.io/scalajs-bundler/reference.html)). The Vite tutorial instead keeps a hand-managed `package.json` beside `build.sbt` ([Scala.js with Vite](https://www.scala-js.org/doc/tutorial/scalajs-vite.html)).

**Kotlin/JS.** "The Kotlin Multiplatform Gradle plugin automatically generates `package.json` for Kotlin/JS projects during build time." Dependencies are stated in Gradle and mapped by function: `npm()` to `dependencies`, `npmDev()` to `devDependencies`, `npmOptional()` to `optionalDependencies`, `npmPeer()` to `peerDependencies`. Arbitrary fields can be added with `customField()`. Yarn is the default and its lockfile lives in `kotlin-js-store`, which the docs say to commit; a changed lockfile fails the build by default (`yarnLockMismatchReport`). Setting `kotlin.js.yarn=false` switches to npm and a `package-lock.json`. The compiler can generate TypeScript definitions ([Kotlin/JS project setup](https://kotlinlang.org/docs/js-project-setup.html)).

Three shapes appear. Kotlin/JS owns the dependency statement and generates `package.json`, and pays for it with its own lockfile location and a mismatch check. ReScript leaves versions to `package.json` and adds a build file. Elm, PureScript and Gleam run a separate registry, which ADR 0005 already rejected for Pynkie.

## 4. A custom top-level key in `package.json`

- **npm's documentation is silent.** The `package.json` page does not say whether keys it does not define are allowed, ignored or rejected. Only `name` and `version` are required, and only for publishing ([npm, package.json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#name)). That npm passes unknown keys through without a warning is *(memory)*.
- **The registry keeps them.** A version's full metadata "will also contain any other fields the package publisher chose to include". The abbreviated metadata installers use is "an allow list of fields"; it includes `peerDependenciesMeta` and the dependency maps, and does not include `exports`, `main` or custom keys ([registry package metadata](https://github.com/npm/registry/blob/main/docs/responses/package-metadata.md)).
- **Tools do it.** Prettier lists "a `prettier` key in your `package.json`" first in its order of precedence ([Prettier configuration](https://prettier.io/docs/configuration)). Jest reads "the `jest` key in the `package.json`", while recommending a dedicated file ([Jest configuration](https://jestjs.io/docs/configuration)). Browserslist reads a `browserslist` key, offered as a way "to reduce config files in project root", and Babel and Autoprefixer read it through that library ([Browserslist README](https://github.com/browserslist/browserslist#config-file)). TypeScript reads `types` and `typesVersions`, which npm's page does not define.
- **Two moved away.** "pnpm does not read settings from the `pnpm` field of `package.json`. Define settings in `pnpm-workspace.yaml` instead" ([pnpm, package.json](https://pnpm.io/package_json)). ESLint's flat-config page describes only `eslint.config.*` files ([ESLint configuration files](https://eslint.org/docs/latest/use/configure/configuration-files)); that the earlier `eslintConfig` key is gone is *(memory)*.
- **None of the six languages in section 3 uses a key in `package.json`** as its manifest on the pages read. ReScript, the one that lives on npm, uses a second file.

## 5. Lockfiles and reproducibility

- **What the lockfile is.** `package-lock.json` "is automatically generated for any operations where npm modifies" the tree or `package.json`. It records each package's version, resolved URL and integrity hash ([package-lock.json](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json)).
- **It governs the root project only.** It "cannot be published, and it will be ignored if found in any place other than the root project". `npm-shrinkwrap.json` can be published, and is "strongly discouraged for library authors" ([npm-shrinkwrap.json](https://docs.npmjs.com/cli/v11/configuring-npm/npm-shrinkwrap-json)).
- **Disagreement.** With `npm install`, if the lockfile no longer satisfies the ranges, "package.json wins and the lockfile is updated" ([npm install](https://docs.npmjs.com/cli/v11/commands/npm-install#how-npm-install-uses-package-lockjson)). `npm ci` instead "will exit with an error", and "will never write to package.json or any of the package-locks" ([npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci#description)).
- **Inputs.** The dependency fields of `package.json` (`dependencies`, `devDependencies`, `optionalDependencies`, `peerDependencies`, `overrides`) and the lockfile are the documented inputs to version selection. No page describes npm reading a second file or a custom key for dependency information; the docs do not give an exhaustive list.

What follows for a language-specific manifest *(inference from the above)*:

1. Version ranges have to be in `package.json`'s standard fields at the moment npm runs, since that is the only place npm, pnpm, Yarn and Bun look.
2. If a second file also states versions, one of the two is generated, and it must be regenerated before every install or the lockfile is computed from stale ranges. Kotlin/JS takes this route and ships a lockfile-mismatch check with it.
3. If a second file states no versions (ReScript's shape), nothing can drift, and the second file names packages at most.
4. A generated `package.json` that is not committed means the committed lockfile cannot be checked against anything until generation has run; `npm ci` would then fail or pass depending on generator output.
5. The package manager's lockfile is an application concern. A published library's lockfile is ignored, so a library's reproducibility rests on its ranges alone.

## What this means for the decision

**Supported Node versions (decided)**

On 2026-12-30 the project owner decided that only the recent Node LTS lines and later will be supported. On that date the LTS lines not yet at end of life are 22 (until 2027-04-30), 24 (until 2028-04-30) and 26 (until 2029-04-30) ([Node release schedule](https://github.com/nodejs/Release/blob/main/schedule.json)). What follows from the findings above:

- **A dual CommonJS and ES module package is not needed.** Every one of those lines, and so every supported version, loads an ES-module-only package with `require()` without a flag: from 22.12.0 on the 22 line, and in every 24 and 26 release (documented history; 22.13.1, 22.22.1 and 24.21.0 were run, 26 was not). ADR 0005's modules-only output stands as it is.
- **The floor is Node 24 (decided the same day).** A published package would state it as `"engines": { "node": ">=24" }`. This leaves out the 22 line, whose releases 22.0 to 22.11 fail with `ERR_REQUIRE_ESM` unless flagged (22.9.0 was run). Every 24 release loads an ES module with `require()` unflagged and without a warning; the feature stopped being labelled experimental in 24.15.0.
- **One condition remains.** `require()` only loads an ES module that is fully synchronous, so emitted modules must not use top-level `await` if CommonJS callers are to work.
- **`exports` is safe to rely on alone.** It arrived in Node 12.7.0, so no `main` fallback is needed for these versions.
- **The unrun Node versions (18, 20.19 and later 20.x, 23) no longer matter.** All are outside the supported set.

**Where the manifest lives**

- **A.** A key inside `package.json` (for example `"pynkie": { "exposed": [...] }`). One file, versions never duplicated, and the key survives in the registry's full metadata. The format is JSON with no comments, and the compiler would write `exports` into the same file it reads its own input from.
- **B.** A second file beside `package.json` holding no versions (ReScript's shape): exposed modules, edition, source root, target settings. Nothing can drift. Two files to find.
- **C.** A second file that is the source of truth, from which `package.json` is generated (Kotlin/JS's shape). Free choice of format and one place to edit. Needs a rule for when generation runs, whether the generated file is committed, and a mismatch check; other tools that edit `package.json` directly (`npm install <pkg>`, Dependabot-style updaters) would be writing to an output *(inference)*.
- In every option the `exports` map is derived data. Whether it is written into the committed `package.json` or only into the published tarball is a separate choice.

**How the compiler writes `exports`**

- An explicit entry per exposed module matches ADR 0011's list exactly.
- A `./*` pattern with `null` exclusions is shorter but exposes by directory, not by list.
- Sibling `.d.ts` files need no `types` condition, as run on three TypeScript versions; an explicit `types`-first condition object costs lines and is needed only if declarations live apart from the JavaScript.

**How the optional dependency is stated**

- **An optional peer** (`peerDependencies` plus `peerDependenciesMeta.optional`): never installed unless the application asks for it, which is the meaning of "built only when the type class's package is installed". Both packages then share the application's single copy.
- **`optionalDependencies`**: installed for everyone by default, so the module would almost always be present; it means "tolerate a failed install", which is a different thing.
- **Presence of the instance module** is npm's blind spot either way. Either it is published precompiled and fails at import with `ERR_MODULE_NOT_FOUND` when the peer is absent, or the consuming compiler decides from what is installed and builds it from published source. The second needs the compiler, not Node, to be what reads the instance index.
- Under pnpm and Yarn Plug'n'Play the instance module can import the optional package only if it is declared, so the declaration is required and not only advisory.

## Not verified

- **TypeScript was run on one shape only:** an ES module package with `"type": "module"` and `.d.ts` beside `.js`, imported from a `.ts`, a `.cts` and (in `tsserver` only) a `.mjs` file. A dual CommonJS and ES module package was run in one layout (`.js` with `.d.ts`, `.cjs` with `.d.cts`). Editors were checked through `tsserver` on 5.3.3 and 5.9.3 and through the TypeScript 7.0.2 language server only: one editor window was opened (VS Code 1.151.1, a `.ts` file, the Problems panel only: no hover, no go to definition, no `.mjs` file, on both the TypeScript 7.1.2 server and the built-in TypeScript 6.0.3 server), TypeScript 7's language server was run directly and not through any editor's client, what editors' clients send it was read from source on the `main` branch and not observed, the options other editors send were read from the wrappers' source and not observed in a running editor, WebStorm's default options are not stated, and vtsls's own copy of the VS Code file was not located.
- **npm's handling of unknown top-level keys** (accepted, no warning, preserved on publish) is from memory; the docs do not state it. Smallest check: `npm pack --dry-run` and `npm publish --dry-run` on a package with a custom key.
- **Whether npm warns about a missing optional peer**, and whether the name must also be in `peerDependencies`, are not stated on npm's page. pnpm's page says the name need not be.
- **Yarn** facts come from the Yarn 6 preview documentation; stable Yarn 4 pages were not read. Yarn Classic was not covered.
- **pnpm**: the version in which `autoInstallPeers` became true by default is not on the page read. That pnpm treats `optionalDependencies` as npm does is inferred from its `dependenciesMeta` wording.
- **Bun**: the version in which peers began to be installed by default, and whether Bun's layout permits undeclared imports, are not stated.
- **ReScript**: that a dependency must be listed in both `package.json` and `rescript.json`, that `rescript.json` never holds versions, and the rename from `bsconfig.json`, are not stated on the pages read. Whether libraries publish `.res` source was not stated.
- **Scala.js**: where libraries are published (Maven Central *(memory)*), whether scalajs-bundler writes a `package.json`, and whether a library can pass npm dependencies to its consumers, are not stated on the pages read.
- **Kotlin/JS**: the exact path of the generated `package.json`, how libraries are published, the stability label of TypeScript definition generation, and the Kotlin version that added npm support, are not stated on the pages read.
- **Elm**: the JSON shape of the labelled `exposed-modules` form was not shown on the page; publishing mechanics were not read.
- **ESLint**: the deprecated-configuration page returned 404, so the status of `eslintConfig` is from memory.
- **Registry**: that custom keys are absent from abbreviated metadata is inferred from the allow list in the repository document, not from a live response.
- **JSR**'s documentation was not read and nothing was published there; Deno's and Bun's own documentation was not read either. Only the runs in section 1 cover them, and the JSR runs used a dry run and a local mock registry.
- The Node behaviour marked *(run)* was observed on Node 24.21.0 only, except the `require()` table, which used the seven versions it lists; no Node 18, 20.19 or later 20.x, or 23 was installed, so the documented 20.19.0 change was not run; the TypeScript behaviour on 5.3.3, 5.9.3 and 7.0.2, using compilers already installed in other local projects.
