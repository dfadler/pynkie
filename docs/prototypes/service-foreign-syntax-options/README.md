# Option sheet: the syntax of services, platforms and foreign declarations (issue 81)

ADR 0014 decided what a service, a platform and a foreign declaration are, and wrote one example of each. It left their syntax open. The line counter declares a service and runs on the command-line platform package, whose file read wraps a JavaScript promise, so the first slice needs all three. This sheet lays out the options. It recommends nothing; the grilling does that.

Nothing here was run. What other tools do is from memory, apart from what the [services option sheet](https://github.com/dfadler/pynkie/blob/prototype/services-options/docs/prototypes/services-options/README.md) already fetched.

## Fixed already

- `pub service Logger { write: String -> Effect<Unit> }` declares a service; `pub service Audit = Logger` is a second service of the same shape. Each field defines a function that asks for the service: `FileSystem.read(path)` (ADR 0014).
- A provided service is a plain record of functions (ADR 0019), supplied as `provide { FileSystem: nodeFs }` (ADR 0026).
- A platform is an ordinary package that declares the type `main` must have, the services it provides and the failure cases `main` may end in. The application's `pynkie.toml` names it in `platform` (ADRs 0014, 0024).
- The compiler writes a start file per entry module from the platform's template; it imports `main` and the platform's start function (ADR 0019).
- A foreign declaration implements a declared service, one per target: `foreign js "./fs.node.js" nodeFs: FileSystem`. A foreign function with a trust marker for purity is outside that rule (ADR 0014).
- Clauses sit in braces after the declaration. `read throws missing` names a Pynkie function that maps a JavaScript `throw` to a failure or nothing. `mismatch -> BadShape` makes a failed check a typed failure; without it, a crash (ADRs 0014, 0017).
- Foreign values are checked on entry; skipping the check needs the trust marker (ADR 0005).
- Types are the same text in both syntaxes. `() -> T` is not a type; the boundary adapts JavaScript's `() => T` "by a fixed rule" that is not written down (ADR 0018).
- An exported `Effect` is a function returning a `Promise`; an export may be marked synchronous only if the compiler can prove the effect never waits (ADR 0005).

## Claims this sheet rests on

| Claim | Source | Status |
|---|---|---|
| ADR 0014 leaves the syntax of `service`, `platform`, `mismatch` and `span` open | ADR 0014, last consequence | read on `main`, 2026-12-31 |
| ADR 0017 leaves "renamed exports, promises, the trust marker's spelling" open | ADR 0017, last consequence | read on `main` |
| The services sheet's sample platform is `pub platform Cli { main: ..., services: ... }` | services sheet, option 2C | read on its branch; a sample, not a decision |
| `node:fs/promises` exports `readFile`, which returns a promise and rejects with an error whose `code` is `ENOENT` for a missing file | memory | unverified |
| JavaScript's `await` passes a non-promise value through unchanged | memory | unverified |
| A platform in Roc states what the application must provide | services sheet, fetched 2026-12-29 | not re-read |

## Decisions

### 1. The body of a `service`

| | Option | Example |
|---|---|---|
| 1A | A record type's fields, the same text in both syntaxes, as ADR 0014 wrote | `pub service FileSystem { read: String -> Effect<String, NotFound> }` |
| 1B | Members in each syntax's definition form, as a type class's are (ADR 0027) | Paren: `fn read(path: String): Effect<String, NotFound>`; Curry: `read : String -> Effect<String, NotFound>` |

- **1A** optimises saying what a service is: a named record type. Its implementation is a record literal with the same fields, and a test's fake is `unimplemented with { read: ... }` (ADR 0014). Types are already the same text in both syntaxes (ADR 0018).
- **1B** optimises parameter names in Paren, and one look for `class` and `service`. Cost: a service is a record and a class is not, so the likeness misleads; and the two syntaxes would differ where ADR 0014's example does not.

Under 1A a field may still name its parameters, since ADR 0018 allows optional parameter names in a function type: `read: (path: String) -> Effect<String, NotFound>`.

### 2. How a platform package states its contract

| | Option | Example |
|---|---|---|
| 2A | A `platform` declaration in one module | below |
| 2B | Conventional names: a module that exports a type `Program` and a value `services` | `pub type Program = ...`, `pub let services = { ... }` |
| 2C | Keys in the platform's `pynkie.toml` that point at ordinary definitions | `[platform] main = "Cli.Program"`, `services = "Cli.services"` |

```text
pub platform Cli {
  main: Start -> Effect<Unit, only [Exit], only [FileSystem, Console, Clock, Env]>
  provides { FileSystem: nodeFs, Console: nodeConsole, Clock: systemClock, Env: nodeEnv }
  start js "./start.node.js"
}
```

- **2A** optimises one place a person or an agent reads to learn what a platform asks and gives (ADR 0007): the type of `main`, the implementations behind each service, and the start template per target. `provides` takes the record `provide` takes. Cost: a new declaration form used by few packages.
- **2B** optimises no new syntax. Cost: the compiler finds a platform by magic names, and nothing in the source says the module is special.
- **2C** optimises keeping the language free of the concept. Cost: the contract is split between a TOML file and the modules it names, and ADR 0024's file gains a table.

### 3. How a foreign declaration's fields find their JavaScript

| | Option | Example |
|---|---|---|
| 3A | Each field is the module's export of the same name; a clause renames one | `foreign js "node:fs/promises" nodeFs: FileSystem { read = "readFile" }` |
| 3B | The module exports one object per declaration, named as the declaration is | `foreign js "./fs.node.js" nodeFs: FileSystem` needs `export const nodeFs = { read }` |
| 3C | The module's default export is the object | `export default { read }` |

- **3A** optimises binding an existing module with no shim file: the line counter's read is Node's own `readFile`. A field with no clause uses its own name. Cost: a JavaScript function whose arguments are in another order, or that needs options, still needs a shim.
- **3B** optimises a hand-written shim that mirrors the service. Cost: every binding needs a JavaScript file, even for one function that already fits.
- **3C** optimises the shortest shim. Cost: one service per file, and default exports resolve differently between module systems.

In every option the specifier is what JavaScript's `import` takes: a relative path, a package name, or a `node:` built-in.

### 4. A foreign function that returns a promise

| | Option | Example |
|---|---|---|
| 4A | The boundary awaits whatever comes back; a non-promise passes through | nothing to write |
| 4B | 4A, and a clause claims a function never returns a promise | `{ now sync }` |
| 4C | Every effectful foreign function must return a promise | a mismatch otherwise |
| 4D | The clause is required either way | `{ read async; now sync }` |

- **4A** optimises nothing to write, and behaves as `await` does. Cost: the compiler cannot know which foreign calls wait, so ADR 0005's synchronous export marker can never be proved for code that touches foreign functions.
- **4B** optimises both: the default needs nothing, and `sync` gives the compiler the fact it needs. A `sync` function that returns a promise is a mismatch, reported like any other. Cost: a clause to learn.
- **4C** optimises one shape. Cost: `Date.now` and `console.log` need shims.
- **4D** optimises no default to remember. Cost: a clause on every field.

A rejected promise is treated as a `throw` and goes through the field's `throws` function.

### 5. JavaScript functions of no arguments

ADR 0018 refuses `() -> T` and says the boundary adapts "by a fixed rule".

| | Option |
|---|---|
| 5A | A field whose type is an `Effect` and not a function calls its export with no arguments each time it runs. An `Effect` passed to JavaScript is a function of no arguments returning a promise (ADR 0019). A function of `Unit` passed to JavaScript takes no arguments, and a JavaScript `() => T` received as a pure function is a function of `Unit`. |
| 5B | 5A, and a clause reads an export as a plain value instead of calling it: `{ argv value }` |
| 5C | No rule: every such function needs a shim that takes one ignored argument |

- **5A** optimises writing down the rule ADR 0018 assumed. `now: Effect<Int>` binds `Date.now`. Cost: an export that is a value and not a function (`process.argv`) is a mismatch.
- **5B** optimises binding a value without a shim. Cost: one more clause.
- **5C** optimises no special case. Cost: a shim for the commonest callback shape in JavaScript.

### 6. The trust marker

ADR 0005 has one marker with two uses: declaring a foreign function pure, and skipping the boundary check.

| | Option | Example |
|---|---|---|
| 6A | Clauses that begin with `trust` | `foreign js "./math.js" fn hypot(a: Float, b: Float): Float { trust pure }`; `{ read trust unchecked }` |
| 6B | A keyword before the declaration | `trusted foreign js ...` |
| 6C | An annotation | `@trust(pure)` |

- **6A** optimises one searchable word, `trust`, with the claim spelt beside it, in the place every other clause sits. A pure foreign function is declared as a function is in each syntax, since it implements no service. Cost: none found.
- **6B** optimises visibility. Cost: it cannot say which of the two claims is made, or mark one field of several.
- **6C** optimises a familiar look. Cost: annotations are a feature Pynkie does not have.

### 7. Separating clauses

Clauses inside the braces are separated by line ends, with `;` for two on a line (ADR 0008's statement rule), or by commas as record fields are. The braces hold clauses, not fields, so the statement rule fits; commas would read as a record.

## The line counter's platform read, under the forms nearest ADR 0014's examples

Taking 1A, 3A, 4B and 6A:

```text
pub service FileSystem { read: (path: String) -> Effect<String, NotFound> }

foreign js "node:fs/promises" nodeFs: FileSystem {
  read = "readFile"
  read throws missing
}
```

`readFile` takes an encoding as its second argument, so this binding as written would return bytes, not text. Whether a clause can supply a fixed argument, or this one needs a shim after all, is not laid out here; it is the first thing a prototype of the boundary would find.

## Not laid out

- `span` syntax, the call-back marker of ADR 0013, and how a failure is raised by hand. The first slice's program uses none of them.
- A `native` target's specifier.
- Whether `Exit` raised in a child task ends the program (open in ADR 0014).
