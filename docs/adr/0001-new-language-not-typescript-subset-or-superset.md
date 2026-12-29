# Pynkie is a new language, not a subset or superset of TypeScript

Pynkie is a new language with its own compiler and TypeScript-flavoured syntax, because purity has to be a guarantee the compiler enforces. A superset would admit all of TypeScript's mutation, classes and loops, and a subset could not add the syntax that sum types and pattern matching need; in both, the guarantee is only as strong as a separate checker, and imported TypeScript sits outside it.

## Considered Options

- **Strict subset of TypeScript:** every Pynkie file is valid TypeScript, so editors, bundlers and npm come free. Rejected because TypeScript has no effect tracking and is not sound, so purity would be a convention.
- **Superset of TypeScript:** existing TypeScript is valid Pynkie, so adoption is incremental. Rejected because purity could then apply only to opted-in regions.

## Consequences

- `tsc`, TypeScript editor support and ESLint do not work on Pynkie files. Pynkie needs its own tooling.
- JavaScript and TypeScript libraries are not usable for free. How Pynkie interoperates with them is an open decision, tracked in [Compile target and JavaScript interop](https://github.com/dfadler/pynkie/issues/8).

Decided in [Relationship to TypeScript: new language, subset or superset](https://github.com/dfadler/pynkie/issues/5). Research: [prior art](https://github.com/dfadler/pynkie/blob/research/prior-art/docs/research/prior-art-ts-adjacent-languages.md).
