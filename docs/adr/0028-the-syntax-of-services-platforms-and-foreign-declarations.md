# The syntax of services, platforms and foreign declarations

A service's body is a record type's fields, a platform states its contract in one `platform` declaration, and a foreign declaration binds each field to the JavaScript export of the same name, with clauses in braces for everything else. We chose these forms so that an existing JavaScript module can be bound with no shim file where its functions already fit, and so that what a platform asks and gives can be read in one place (ADR 0007).

ADR 0014 decided what these three things are and left their syntax open; ADR 0017 left the rest of a foreign declaration open; ADR 0018 said the boundary adapts JavaScript's `() => T` "by a fixed rule" without writing it. This writes all three down.

## Decisions

**Services**

- The body of a `service` is a record type's fields, the same text in both syntaxes, as ADR 0014 wrote it. A field may name its parameters, as any function type may (ADR 0018): `pub service FileSystem { readBytes: (path: String) -> Effect<Bytes, NotFound> }`.

**Platforms**

- A platform package states its contract in a `platform` declaration in one module. It holds the type `main` must have, a `provides` record of the implementation behind each service, keyed as `provide` is (ADR 0026), and a start template per target (ADR 0019).

```text
pub platform Cli {
  main: Start -> Effect<Unit, only [Exit], only [FileSystem, Console, Clock, Env]>
  provides { FileSystem: nodeFs, Console: nodeConsole, Clock: systemClock, Env: nodeEnv }
  start js "./start.node.js"
}
```

**Foreign declarations**

- **Fields and exports:** each field of the service is bound to the module's export of the same name. A clause renames one: `readBytes = "readFile"`.
- **The module** is whatever JavaScript's `import` accepts: a relative path, a package name, or a built-in such as `"node:fs/promises"`.
- **Promises:** the boundary awaits whatever a foreign function returns, and a value that is not a promise passes through. A `sync` clause claims a function never returns a promise; returning one is then a mismatch. A rejected promise is treated as a `throw` and goes through the field's `throws` function (ADR 0017).
- **Functions of no arguments.** This is the fixed rule ADR 0018 assumed:
  - a field whose type is an `Effect`, not a function, calls its export with no arguments each time it runs;
  - an `Effect` passed to JavaScript is a function of no arguments that returns a promise (ADR 0019);
  - a function of `Unit` passed to JavaScript takes no arguments, and a JavaScript `() => T` received as a pure function is a function of `Unit`;
  - a `value` clause reads an export as a plain value without calling it: `argv value`.
- **The trust marker** is a clause that begins with `trust`. `trust pure` declares a foreign function pure. `trust unchecked` after a field's name skips that field's boundary check (ADR 0005).
- **A pure foreign function** implements no service (ADR 0014). It is declared as each syntax writes a function with no body, after `foreign js` and the module: `foreign js "./math.js" fn hypot(a: Float, b: Float): Float { trust pure }` in Paren, and a signature line in Curry.
- **Clauses** are separated by line ends, with `;` for two on one line, as statements are (ADR 0008).

```text
foreign js "node:fs/promises" nodeFs: FileSystem {
  readBytes = "readFile"
  readBytes throws missing
}
```

- **Fixed arguments:** a clause cannot supply one. A JavaScript function whose arguments do not line up with the field's gets a JavaScript shim.

## Considered Options

- **Service members in each syntax's definition form, as a type class's are:** a service is a record and a class is not, so the likeness would mislead.
- **A platform found by conventional exported names, or by keys in its `pynkie.toml`:** nothing in the source says the module is special, or the contract is split between two files.
- **One exported object per declaration, or the default export:** every binding needs a shim file, even for one function that already fits.
- **Awaiting always, with no `sync` clause:** the compiler could never prove ADR 0005's synchronous export for code that touches a foreign function.
- **An `async` or `sync` clause required on every field, or every foreign function must return a promise:** a clause on every line, or shims for `Date.now` and `console.log`.
- **The fixed rule with no `value` clause, or no rule at all:** a plain value such as `process.argv` needs a shim, or every callback does.
- **A keyword in front of the declaration, or an annotation, for the trust marker:** it cannot say which of the two claims is made or mark one field of several; and annotations are a feature Pynkie does not have.
- **A pure foreign function as a name and a type in both syntaxes:** unlike every other function declaration in Paren.
- **Commas between clauses:** the braces would read as a record.
- **A call shape in the rename clause, `read = "readFile"(path, "utf8")`:** a small expression language of its own, better designed with real bindings in hand. The first program does not need it.

## Consequences

- The line counter's file read binds Node's own `readFile` with no shim, as bytes. ADR 0021 makes a platform's text read strict with a byte offset, which no host decoder reports, so the text read is Pynkie code over `readBytes` and `String.fromUtf8`.
- A value that is itself a promise cannot be returned from a foreign function as a value; it is always awaited.
- A `sync` claim is checked only when the function runs. A function that returns a promise on a rare path is a mismatch on that path.
- `trust` is the one word to search for. The compiler's list of trust markers (ADR 0005) is the list of `trust` clauses.
- `platform`, `provides`, `start`, `sync`, `value` and `trust` have meaning only inside these declarations. Whether they are reserved everywhere is not decided here.
- Binding a function that needs a fixed argument or a different argument order costs a JavaScript file. This is the first thing real bindings will press on.
- That `readFile` rejects with a `code` of `ENOENT`, and that `await` passes a plain value through, are from memory and were not run.
- Nothing here was parsed, and no boundary was built.
- Not decided here: fixed arguments in a clause, `span` syntax, the call-back marker of ADR 0013, how a failure is raised by hand, the specifier of a native target, and what a browser platform's declaration holds in place of `main`.

Decided with the project owner on 2026-12-31 in [issue 81](https://github.com/dfadler/pynkie/issues/81). Option sheet: [service and foreign syntax options](https://github.com/dfadler/pynkie/blob/prototype/service-foreign-syntax-options/docs/prototypes/service-foreign-syntax-options/README.md).
