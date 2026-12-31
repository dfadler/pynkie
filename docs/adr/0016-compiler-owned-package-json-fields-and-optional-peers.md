# The compiler owns three `package.json` fields; an optional dependency is an optional peer

The compiler writes `type`, `exports` and `engines` into the committed `package.json` from the project file, and nothing else in that file is its to change. A dependency a package can work without is stated as an optional peer, and a module that imports from one is used only when that package is installed. We chose this so that a Pynkie package is an ordinary npm package to every JavaScript tool (ADR 0005), with one list of exposed modules (ADR 0011) and no second place to state it.

This settles what ADR 0011 left open about npm, and it builds on ADR 0015's project file `pynkie.toml`, which shares no field with `package.json`.

## Decisions

**What the compiler writes into `package.json`**

- **Fields:** `"type": "module"`, `exports`, and `"engines": { "node": ">=24" }`. `pynkie build` writes them. Name, version, dependencies and every other field stay the author's (ADR 0015). ADR 0019 adds a fourth compiler-owned field, `bin`.
- **Where:** the committed `package.json`, not only the published tarball. `pynkie check` fails when the three fields differ from what `pynkie.toml` implies, and names the command that fixes them.
- **`exports`:** one entry per exposed module and no others. Module `Text.Lines` becomes `"./Text/Lines": "./dist/Text/Lines.js"`. There is no pattern entry, no `main`, and no entry for the bare package name.
- **Types for TypeScript:** each `.js` file has its `.d.ts` beside it under the same name. The entries are plain strings with no `types` condition.
- **Module format:** ES modules only. There is no CommonJS build. A CommonJS caller uses `require()`, which every supported Node version allows for an ES module.
- **Node versions:** Node 24 and later. Older lines, including Node 22, are not supported.

**Optional dependencies**

- **Statement:** an optional dependency is listed in `peerDependencies` and marked `"optional": true` under `peerDependenciesMeta`. The author writes both, because dependency versions live in `package.json`. `optionalDependencies` is not used for this.
- **Conditional modules:** a module is conditional on a package when it imports from that package and the package is an optional peer. A module that imports a conditional module of its own package is conditional on the same packages. Nothing in `pynkie.toml` marks it; the compiler infers it from the imports and reports the list.
- **Publishing:** a conditional module is compiled and published like any other module. The package that publishes it must have the optional peer installed to build, as a development dependency.
- **Instance index:** each instance head in the package's index (ADR 0011) records the packages its module is conditional on.
- **Consuming:** the compiler brings a conditional instance into scope, and emits the import of its module, only when every package it is conditional on is installed for the application. Otherwise the instance does not exist for that program.

## Considered Options

- **Derived fields only in the published tarball:** nothing derived is committed, but a package linked from a workspace, or read by a tool before publishing, has no `exports`.
- **A `./*` pattern with `null` exclusions:** shorter, but it exposes by directory. A new file under the source root becomes public unless someone remembers to exclude it, which is what ADR 0011's list exists to prevent.
- **A `types` condition on every entry:** needed only when declaration files live apart from the JavaScript. Three TypeScript versions and two editor servers found the sibling file without it.
- **A dual CommonJS and ES module package:** two builds of every module, to serve Node versions that are no longer supported.
- **A `main` field as a fallback:** with `exports` present it is read only by Node versions older than 12.7 and by TypeScript's `node10` resolution, neither of which is supported.
- **`optionalDependencies`:** npm installs these for everyone by default. It means "tolerate a failed install", so the conditional module would almost always be present.
- **Building the conditional module in the consuming project from published source:** every package would have to ship source, and every application build would compile its dependencies' modules.
- **Listing conditional modules in `pynkie.toml`:** a second statement of what the imports already say, which can disagree with them.

## Consequences

- `package.json` holds three fields a person should not edit by hand. ADR 0015's line that the two files cannot disagree now holds for the fields the author writes; the three derived fields can go stale, and `pynkie check` is what catches it.
- On Node, `import "@scope/text"` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`, as does any module not in the exposed list. A package is always imported by module path.
- Bun 1.3.9 and Deno 2.9.7 agree with Node 24 on all of this, for `import` and for `require()`: an exposed module loads, an unlisted module and the bare package name are refused, and a conditional module fails only when it is imported without its optional package. The error codes differ: Bun reports `ERR_MODULE_NOT_FOUND` for an unlisted path. `engines` names Node only and says nothing to the other two. Deno gives the same results through `npm:` specifiers.
- JSR is not covered. It does not read `package.json`: publishing there needs a `jsr.json` that repeats the name, version and exposed modules, and it rejects a conditional module's import of a package that is not a declared dependency, so the optional peer has no counterpart there.
- A TypeScript project sees the types only when its module resolution reads `exports`: `node16`, `nodenext` or `bundler`. The older `node10` setting reports the module as not found.
- An editor with no `tsconfig.json` resolves the types on TypeScript 5.4 and later. On older TypeScript it reports the import as not found.
- Emitted modules must not use top-level `await`. Node's `require()` loads only an ES module that is fully synchronous, so one top-level `await` would cut off every CommonJS caller.
- A JavaScript caller that imports a conditional module's path without the optional package installed gets `ERR_MODULE_NOT_FOUND` at import. Nothing fails if the path is never imported.
- npm, pnpm, Yarn and Bun do not install an optional peer on their own, and under pnpm and Yarn Plug'n'Play a package can import only what it declares. The optional peer entry is therefore required, not advisory.
- Whether an instance exists now depends on what the application installed. Adding or removing a dependency can add or remove instances, and the instances-in-scope command of ADR 0007 must say which package brought each one in.
- The application's single copy of the optional package is shared by both packages, so the type class and the instance agree on one definition.
- Not decided here: the remaining fields of `pynkie.toml`, the lockfile, whether a package may state a higher Node floor, whether a conditional module may hold anything other than instances, and whether Pynkie packages are published to JSR at all.

Decided with the project owner on 2026-12-30; no issue was opened. Research: [package manifest](https://github.com/dfadler/pynkie/blob/research/package-manifest/docs/research/package-manifest.md).
