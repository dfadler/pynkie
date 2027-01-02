# Modules are files named by path; packages own instances and the public surface

A module is one source file and its path is its name: `src/Text/Lines.p.pnk` is `Text.Lines`, with no header. Definitions are private unless marked `pub`, imports are qualified by default, and the package is the unit for import cycles, instance ownership and the public surface. We chose this so that a person or a coding agent (ADR 0007) can find a module from its name and a package's API from one list, and so that a dependency adding a name can never break a build.

## Decisions

- **Naming:** the path under the package's source root is the module's name. The file has no module header.
- **Exports:** a definition is private to its module unless it carries `pub`. A `pub type` exports its cases with it, so an importer may build and match them; `pub failure` and `pub service` likewise export all they declare. A way to export a type and keep its cases private is wanted and not yet decided ([issue 140](https://github.com/dfadler/pynkie/issues/140); amended on 2027-01-01).
- **Imports:** `import Text.Lines` gives qualified names (`Lines.count`). An alias and a selective list (`exposing (count, Stats)`) are available. Importing everything unqualified is allowed only from a module of the same package. A fixed list of standard library modules and names is in scope with no import (amended by ADR 0021).
- **Cycles:** modules of one package may import each other in a cycle, and the compiler checks them as one unit. Packages form no cycle.
- **Annotations:** exported definitions must carry type annotations when a package is published; the formatter writes them (ADR 0007). Applications and unpublished code stay fully inferred.
- **Instance location:** an instance may be declared in any module of the package that defines the type or the type class. Each package keeps an index of its instance heads; lookup reads the index, never a module's import list.
- **A third package joining a type class and a type** has three routes:
  - a wrapper type, which derives every instance of the wrapped type in one line;
  - an optional dependency: the type's package declares the instance in a module built only when the type class's package is installed;
  - the application, and only the application, may declare the missing instance. Nothing depends on an application, so no one downstream can break. (ADR 0019 lets an application expose modules, and forbids those modules from exporting anything that depends on such an instance.)
- **Re-exports:** `pub import Text.Lines exposing (count)` is allowed only for modules of the same package.
- **Public surface:** the package manifest lists the exposed modules. Other packages can import only those. `pub` keeps one meaning: visible to other modules.

## Considered Options

- **A module header, alone or checked against the path; a declared module tree (Rust):** a second place to state the name, or a tree to maintain.
- **One export list in a header; public by default:** the list sits away from the definition, or every helper becomes API by accident.
- **Open import from any package, or open by default (Haskell):** a dependency that adds a name can break or silently change an importer.
- **No cycles between modules:** forces file layout to follow the checker.
- **Annotations required on every export:** amends ADR 0003's inference promise for application code. **Convention only:** a body edit can change a published type unnoticed.
- **Instances only in the defining module (PureScript):** found by opening one of two files, but modules grow and a type's module imports every type class.
- **Wrapper only, or wrapper and optional dependency (Rust today):** leaves the application unable to join two packages whose maintainers have not agreed.
- **No re-exports (Elm); re-export anything:** the public shape is the file layout, or a package's API varies with the version of a dependency.
- **Visibility levels in source (`pub(package)`); the root module as the surface; a naming convention:** the surface is scattered, or flat, or not enforced.

## Consequences

- This amends ADR 0003 twice: "beside the type or the class" now means the same package, plus the application; and exported annotations are required at publish, not a convention.
- One instance per type per type class is checked from instance indexes: per package, and once per program for application instances. If a library later adds an instance the application declared, the application fails to compile until its own is removed; a tool offers that edit.
- Finding an instance needs a tool. The instances-in-scope command of ADR 0007 covers it.
- A compiled module can import a file its source never names (the module holding an instance).
- The compiler writes npm's entry points from the exposed-modules list.
- The publish-time API diff reads only the package's own source, plus the versions of dependencies whose types appear in exported signatures.
- Not decided here: the manifest's file and format, how an optional dependency is stated to npm, whether a package's test suite counts as an application for instances (it does; ADR 0024), and where an instance of a type class with several parameters may live.

Decided in [Module system](https://github.com/dfadler/pynkie/issues/35). Options: [module option sheet](https://github.com/dfadler/pynkie/blob/prototype/module-options/docs/prototypes/module-options/README.md). Research: [module systems](https://github.com/dfadler/pynkie/blob/research/module-systems/docs/research/module-systems.md).
