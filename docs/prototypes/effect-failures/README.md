# Effect failures: four candidate rules for combining failure types

**Throwaway design prototype** for [How failure types combine when effects are sequenced](https://github.com/dfadler/pynkie/issues/19). No compiler exists; nothing here has been parsed or type-checked. It is types, programs and error messages on paper, so the candidates can be judged side by side.

Four rules, each writing the same five programs in both surface syntaxes. No winner is picked. The last two sections are a table of differences per rule and a list of what could not be illustrated without a decision that is still open.

## What this is meant to decide

1. What happens to the failure type when two `Effect` values that fail differently are sequenced.
2. What the sequencing syntax (`step?` in Middle, `x <- step` in Far) does about it.
3. How the result reads on hover and in error messages.
4. Whether `Effect` also carries the services it needs (rule 4), or stays at two parameters.

## The four rules

| | Rule | One line |
|---|---|---|
| 1 | Declared sum type | The user declares one failure type per program or module and converts at each step with `Effect.mapError`. |
| 2 | Conversion through a type class | The user declares the type; each sequencing step converts the step's failure into the block's failure type through a `From` instance. |
| 3 | Open rows of failure cases | Failure cases are tagged cases in an open row that the compiler infers and merges. Handling a case removes it from the type. |
| 4 | Three-parameter `Effect` | Rule 3 for failures, plus a record of required services that merges the same way. Tests swap the record. |

Rule 4 is proposal B of an unpublished local report by another session ("Haskell lessons for Pynkie", section "Proposed designs"). That report marks its own basis as recalled from memory and unverified; it is treated here as one candidate, not as a recommendation.

No fifth rule was added. Three were considered and left out:

- **Untagged union of failure types** (what Effect for TypeScript and ZIO on Scala 3 do, see prior art): [ADR 0003](../../adr/0003-own-type-system-with-full-type-classes.md) rules out untagged unions and subtyping. Rule 3 is the same idea without them.
- **One opaque failure type for everything** (the shape of Koka's `exn`, see prior art): the type no longer says which failures, which is the question the ticket asks.
- **Rule 3 with declared cases**: shown as a variant inside rule 3, because it changes where a case's name lives and not how types combine.

## Conventions used in every rule

These are assumptions made so the programs can be written. Each is repeated in the open list at the end.

- **Syntaxes.** Middle is as in the [syntax prototype](https://github.com/dfadler/pynkie/blob/prototype/syntax-feel/docs/prototypes/syntax-feel/README.md). Far is that prototype's Far with braces and `;` in place of layout, as [ADR 0004](../../adr/0004-two-surface-syntaxes-no-significant-whitespace.md) requires: `do { ...; ... }`, `case x of { ...; ... }`, and a `;` after each top-level declaration. That spelling is this prototype's guess.
- **Parameter order.** Middle writes the produced value first, `Effect<A, Err>`, and Far writes it last, `Effect err a`, as the syntax prototype does. Rule 4 appends the services in Middle, `Effect<A, Err, Env>`, and prepends them in Far, `Effect env err a`. Proposal B writes `Effect<Env, Err, A>`; the order is open.
- **The library the programs call.** A file read that fails with `NotFound` or `Denied`, a parse that fails with `BadSyntax`, a listener that fails with `PortInUse`, a database call that fails with `Unreachable`. `Config.parse` returns an `Effect` to keep the programs short. A real parser is pure and would return a result type; how such a step joins an `Effect` block is open.
- **Invented names.** `Effect.mapError`, `Effect.catch`, `Effect.fail`, `Effect.succeed`, `Effect.fork`, `Effect.join`, `Effect.ensuring`, `Test.effect`, `Test.equal`, `TempDir`, `Platform`. None is decided.
- **Row notation** (rules 3 and 4) is invented here to mirror the record notation of the syntax prototype: Middle `[NotFound(path: String), ..e]` beside `{ total: Float, ..r }`; Far `[ e | NotFound String ]` beside `{ r | total : Float }`. A rest arm `..rest` in a `match` binds the cases not matched above it.
- **Two language forms** (rules 3 and 4), also invented here. `handle effect { arms }` (Far: `handle effect of { arms }`) handles the failure cases its arms name and lets the others through. `provide record in effect` gives an effect some of the services it needs. Why they are forms and not library functions is in [Evidence from a row-inference checker](#evidence-from-a-row-inference-checker).
- **Hover** is shown as a comment under the definition, in the way the syntax prototype shows inferred types. Hovers show a letter for the open part of a row, as that prototype does. Error messages never do.
- **Error messages** follow three rules: a sequencing step is quoted as the user wrote it and never as the code it expands to; a mismatch between rows or records is shown as a difference of named cases or fields; no name appears that the user did not write. File names are given as a module name and a line, because file extensions are not decided.

The five programs:

- **(a)** sequence a file read with a parse;
- **(b)** handle the "not found" case and let the rest propagate;
- **(c)** use the function from (a) at two call sites that have different other failures;
- **(d)** a test that substitutes a fake for the real file service;
- **(e)** a child task, with cleanup that must run on failure.

---

## Rule 1: a declared sum type, converted at each step

The library declares its failure types. The user declares one sum type per module or program and wraps each step's failure in one of its cases.

Given by the library in this rule and in rule 2:

```text
type FileError { NotFound(path: String), Denied(path: String) }
type ParseError { BadSyntax(line: Int) }
type NetError { PortInUse(port: Int) }
type DbError { Unreachable(host: String) }
```

### (a) Sequence a read and a parse

**Middle**

```text
type ConfigError { File(FileError), Parse(ParseError) }

fn loadConfig(path: String): Effect<Config, ConfigError> = do {
  let text = Effect.mapError(File.read(path), File)?
  Effect.mapError(Config.parse(text), Parse)?
}
// Hover:
//   fn loadConfig(path: String): Effect<Config, ConfigError>
```

**Far**

```text
type ConfigError = File FileError | Parse ParseError;

loadConfig : String -> Effect ConfigError Config;
loadConfig path = do {
  text <- File.read path |> Effect.mapError File;
  Config.parse text |> Effect.mapError Parse
};
-- Hover:
--   loadConfig : String -> Effect ConfigError Config
```

### (b) Handle one case, let the rest propagate

**Middle**

```text
fn loadConfigOrDefault(path: String): Effect<Config, ConfigError> =
  loadConfig(path) |> Effect.catch(_, e -> match e {
    File(NotFound(_)) -> Effect.succeed(Config.default)
    other -> Effect.fail(other)
  })
// Hover:
//   fn loadConfigOrDefault(path: String): Effect<Config, ConfigError>
// The type still says File(NotFound(..)) can happen. Saying that it cannot
// needs a second declared type and a conversion that covers every case.
```

**Far**

```text
loadConfigOrDefault : String -> Effect ConfigError Config;
loadConfigOrDefault path =
  loadConfig path |> Effect.catch (\e -> case e of {
    File (NotFound _) -> pure Config.default;
    other -> Effect.fail other
  });
-- Hover:
--   loadConfigOrDefault : String -> Effect ConfigError Config
```

### (c) One function, two call sites

**Middle**

```text
// module Server
type ServerError { ConfigFailed(ConfigError), NetFailed(NetError) }

fn start(path: String): Effect<Listener, ServerError> = do {
  let config = Effect.mapError(loadConfig(path), ConfigFailed)?
  Effect.mapError(Net.listen(config.port), NetFailed)?
}

// module Migrate
type MigrateError { ConfigFailed(ConfigError), DbFailed(DbError) }

fn run(path: String): Effect<Unit, MigrateError> = do {
  let config = Effect.mapError(loadConfig(path), ConfigFailed)?
  Effect.mapError(Db.migrate(config.dbHost), DbFailed)?
}
// Hover on start: Effect<Listener, ServerError>
// A "not found" is now ConfigFailed(File(NotFound(path))): three levels.
```

**Far**

```text
-- module Server
type ServerError = ConfigFailed ConfigError | NetFailed NetError;

start : String -> Effect ServerError Listener;
start path = do {
  config <- loadConfig path |> Effect.mapError ConfigFailed;
  Net.listen config.port |> Effect.mapError NetFailed
};

-- module Migrate
type MigrateError = ConfigFailed ConfigError | DbFailed DbError;

run : String -> Effect MigrateError ();
run path = do {
  config <- loadConfig path |> Effect.mapError ConfigFailed;
  Db.migrate config.dbHost |> Effect.mapError DbFailed
};
```

### (d) A test with a fake service

The rule says nothing about services, so the function takes the service as an ordinary record argument.

**Middle**

```text
type Files = { read: String -> Effect<String, FileError> }

fn loadConfigWith(files: Files, path: String): Effect<Config, ConfigError> = do {
  let text = Effect.mapError(files.read(path), File)?
  Effect.mapError(Config.parse(text), Parse)?
}

let fakeFiles: Files = { read: path -> Effect.succeed("port = 8080") }

let test = Test.effect("reads the port", do {
  let config = loadConfigWith(fakeFiles, "app.conf")?
  Test.equal(config.port, 8080)?
})
// Production code calls loadConfigWith({ read: File.read }, path).
```

**Far**

```text
type alias Files = { read : String -> Effect FileError String };

loadConfigWith : Files -> String -> Effect ConfigError Config;
loadConfigWith files path = do {
  text <- files.read path |> Effect.mapError File;
  Config.parse text |> Effect.mapError Parse
};

fakeFiles : Files;
fakeFiles = { read = \path -> pure "port = 8080" };

test = Test.effect "reads the port" (do {
  config <- loadConfigWith fakeFiles "app.conf";
  Test.equal config.port 8080
});
```

### (e) A child task with cleanup

**Middle**

```text
type JobError { TempFailed(FileError), WorkFailed(WorkError) }

fn runJob(job: Job): Effect<Report, JobError> = do {
  let dir = Effect.mapError(TempDir.create, TempFailed)?
  Effect.ensuring(
    do {
      let child = Effect.fork(Effect.mapError(work(job, dir), WorkFailed))?
      Effect.join(child)?
    },
    TempDir.remove(dir)
  )?
}
// Hover: fn runJob(job: Job): Effect<Report, JobError>
// Effect.fork cannot fail, yet its step sits in a block that fails with
// JobError. See "Requires" below.
```

**Far**

```text
type JobError = TempFailed FileError | WorkFailed WorkError;

runJob : Job -> Effect JobError Report;
runJob job = do {
  dir <- TempDir.create |> Effect.mapError TempFailed;
  Effect.ensuring (TempDir.remove dir) (do {
    child <- Effect.fork (work job dir |> Effect.mapError WorkFailed);
    Effect.join child
  })
};
```

### Error messages

**Missing handler** (Middle)

```text
-- MISSING CASE ----------------------------------------- Main, line 13

This `match` on a `ConfigError` does not handle every case.

13 |   loadConfig(path) |> Effect.catch(_, e -> match e {
14 |     File(NotFound(_)) -> Effect.succeed(Config.default)
15 |     Parse(BadSyntax(_)) -> Effect.succeed(Config.default)
16 |   })

Missing:

    File(Denied(_))

Add an arm for it, or a final arm such as `other -> ...`.
```

**Mismatch** (Middle)

```text
-- FAILURE TYPES DIFFER -------------------------------- Config, line 4

This step can fail with `FileError`, but the `do` block it is in fails
with `ConfigError`.

4 |   let text = File.read(path)?
                 ^^^^^^^^^^^^^^^

The block's failure type comes from the annotation on line 3:

3 | fn loadConfig(path: String): Effect<Config, ConfigError> = do {

`ConfigError` has a case that holds a `FileError`:

    File(FileError)

so this would work:

4 |   let text = Effect.mapError(File.read(path), File)?
```

**The same mismatch in Far**

```text
-- FAILURE TYPES DIFFER -------------------------------- Config, line 5

This step can fail with `FileError`, but the `do` block it is in fails
with `ConfigError`.

5 |   text <- File.read path;
              ^^^^^^^^^^^^^^

The block's failure type comes from the annotation on line 3:

3 | loadConfig : String -> Effect ConfigError Config;

`ConfigError` has a case that holds a `FileError`:

    File FileError

so this would work:

5 |   text <- File.read path |> Effect.mapError File;
```

### Requires

- **Beyond ADR 0003:** nothing. Sum types, exhaustive matching and `Effect.mapError` are all there.
- **Amends:** no decision record. [ADR 0002](../../adr/0002-strict-with-effects-as-typed-values.md) gains one sentence stating the rule.
- **One thing it must settle:** how an effect that cannot fail is sequenced into a block that can. The syntax prototype's program (c) already does this (`Console.log(...)?` inside a block that fails with `AppError`, where `Console.log` is `Effect<Unit, Never>`). Either "cannot fail" is typed as "fails with any type you like", so it fits every block, or `Never` converts to every type by a built-in rule.

### How it reads

- **Middle:** every step is wrapped in `Effect.mapError(..., Case)`, and the `?` moves to the end of the wrapper. The step itself is no longer the first thing on the line.
- **Far:** the step stays first and the conversion trails it as `|> Effect.mapError Case`. Curried, data-last functions make this the lighter of the two.
- **Both:** hovers are short and are always a name the user wrote. Failures nest one level per module boundary crossed.

---

## Rule 2: conversion through a type class at each step

The user still declares the failure type. Each sequencing step converts its failure into the block's failure type by calling `from`, a member of a two-parameter type class. Instances are written by hand or derived.

### (a) Sequence a read and a parse

**Middle**

```text
class From<Source, Target> { fn from(source: Source): Target }

type ConfigError { File(FileError), Parse(ParseError) }
derive From for ConfigError
// The derive writes:
//   instance From<FileError, ConfigError> { fn from(e) = File(e) }
//   instance From<ParseError, ConfigError> { fn from(e) = Parse(e) }

fn loadConfig(path: String): Effect<Config, ConfigError> = do {
  let text = File.read(path)?
  Config.parse(text)?
}
// Hover, with the annotation:
//   fn loadConfig(path: String): Effect<Config, ConfigError>
// Hover, if the annotation is deleted:
//   fn loadConfig<E>(path: String): Effect<Config, E>
//     where From<FileError, E>, From<ParseError, E>
```

**Far**

```text
class From source target where { from : source -> target };

type ConfigError = File FileError | Parse ParseError
  deriving (From);

loadConfig : String -> Effect ConfigError Config;
loadConfig path = do {
  text <- File.read path;
  Config.parse text
};
-- Hover, with the annotation:
--   loadConfig : String -> Effect ConfigError Config
-- Hover, if the annotation is deleted:
--   loadConfig : (From FileError e, From ParseError e) => String -> Effect e Config
```

### (b) Handle one case, let the rest propagate

Identical to rule 1. The type class converts on the way in; it does nothing on the way out, so the type does not narrow.

**Middle**

```text
fn loadConfigOrDefault(path: String): Effect<Config, ConfigError> =
  loadConfig(path) |> Effect.catch(_, e -> match e {
    File(NotFound(_)) -> Effect.succeed(Config.default)
    other -> Effect.fail(other)
  })
// Hover:
//   fn loadConfigOrDefault(path: String): Effect<Config, ConfigError>
```

**Far**

```text
loadConfigOrDefault : String -> Effect ConfigError Config;
loadConfigOrDefault path =
  loadConfig path |> Effect.catch (\e -> case e of {
    File (NotFound _) -> pure Config.default;
    other -> Effect.fail other
  });
```

### (c) One function, two call sites

**Middle**

```text
// module Server
type ServerError { ConfigFailed(ConfigError), NetFailed(NetError) }
derive From for ServerError

fn start(path: String): Effect<Listener, ServerError> = do {
  let config = loadConfig(path)?
  Net.listen(config.port)?
}

// module Migrate
type MigrateError { ConfigFailed(ConfigError), DbFailed(DbError) }
derive From for MigrateError

fn run(path: String): Effect<Unit, MigrateError> = do {
  let config = loadConfig(path)?
  Db.migrate(config.dbHost)?
}
// Conversion is one level deep: there is no From<FileError, ServerError>,
// so File.read(path)? does not compile directly inside `start`.
```

**Far**

```text
-- module Server
type ServerError = ConfigFailed ConfigError | NetFailed NetError
  deriving (From);

start : String -> Effect ServerError Listener;
start path = do {
  config <- loadConfig path;
  Net.listen config.port
};

-- module Migrate
type MigrateError = ConfigFailed ConfigError | DbFailed DbError
  deriving (From);

run : String -> Effect MigrateError ();
run path = do {
  config <- loadConfig path;
  Db.migrate config.dbHost
};
```

### (d) A test with a fake service

As in rule 1, the service is an ordinary record argument.

**Middle**

```text
type Files = { read: String -> Effect<String, FileError> }

fn loadConfigWith(files: Files, path: String): Effect<Config, ConfigError> = do {
  let text = files.read(path)?
  Config.parse(text)?
}

let fakeFiles: Files = { read: path -> Effect.succeed("port = 8080") }

let test = Test.effect("reads the port", do {
  let config = loadConfigWith(fakeFiles, "app.conf")?
  Test.equal(config.port, 8080)?
})
// The test block has no annotation. Its failure type is whatever
// Test.effect asks for, and that type needs a From<ConfigError, ..> instance.
```

**Far**

```text
type alias Files = { read : String -> Effect FileError String };

loadConfigWith : Files -> String -> Effect ConfigError Config;
loadConfigWith files path = do {
  text <- files.read path;
  Config.parse text
};

fakeFiles : Files;
fakeFiles = { read = \path -> pure "port = 8080" };

test = Test.effect "reads the port" (do {
  config <- loadConfigWith fakeFiles "app.conf";
  Test.equal config.port 8080
});
```

### (e) A child task with cleanup

**Middle**

```text
type JobError { TempFailed(FileError), WorkFailed(WorkError) }
derive From for JobError

fn runJob(job: Job): Effect<Report, JobError> = do {
  let dir = TempDir.create?
  Effect.ensuring(
    do {
      let child = Effect.fork(work(job, dir))?
      Effect.join(child)?
    },
    TempDir.remove(dir)
  )?
}
// The inner block has no annotation. Effect.join(child)? fails with
// WorkError, and the inner block's own failure type is left to inference:
// it is either WorkError (converted by the outer `?`) or JobError
// (converted by the inner one). Both type-check.
```

**Far**

```text
type JobError = TempFailed FileError | WorkFailed WorkError
  deriving (From);

runJob : Job -> Effect JobError Report;
runJob job = do {
  dir <- TempDir.create;
  Effect.ensuring (TempDir.remove dir) (do {
    child <- Effect.fork (work job dir);
    Effect.join child
  })
};
```

### Error messages

**Missing handler** (Middle). The same message as rule 1, because the declared type is the same:

```text
-- MISSING CASE ----------------------------------------- Main, line 13

This `match` on a `ConfigError` does not handle every case.

13 |   loadConfig(path) |> Effect.catch(_, e -> match e {
14 |     File(NotFound(_)) -> Effect.succeed(Config.default)
15 |     Parse(BadSyntax(_)) -> Effect.succeed(Config.default)
16 |   })

Missing:

    File(Denied(_))
```

**Mismatch** (Middle)

```text
-- NO CONVERSION ---------------------------------------- Server, line 8

This step can fail with `DbError`, and the `do` block it is in fails with
`ServerError`. Nothing converts a `DbError` into a `ServerError`.

8 |   Db.migrate(config.dbHost)?
      ^^^^^^^^^^^^^^^^^^^^^^^^^

`ServerError` converts from:

    ConfigError    by the case ConfigFailed
    NetError       by the case NetFailed

Add a case to `ServerError` that holds a `DbError`, or convert this step
yourself with `Effect.mapError`.
```

**The same mismatch in Far**

```text
-- NO CONVERSION ---------------------------------------- Server, line 9

This step can fail with `DbError`, and the `do` block it is in fails with
`ServerError`. Nothing converts a `DbError` into a `ServerError`.

9 |   Db.migrate config.dbHost
      ^^^^^^^^^^^^^^^^^^^^^^^^

`ServerError` converts from:

    ConfigError    by the case ConfigFailed
    NetError       by the case NetFailed
```

**A third message this rule adds** (Middle): nothing fixes the block's failure type.

```text
-- FAILURE TYPE NOT DECIDED ------------------------------- Main, line 3

The steps of this `do` block fail with two different types, and nothing
says which type the block itself fails with.

3 | pub let main = do {
4 |   let text = File.read("app.conf")?        fails with FileError
5 |   let config = Config.parse(text)?         fails with ParseError

Annotate `main` with a failure type that both convert to, such as:

3 | pub let main: Effect<Unit, ConfigError> = do {
```

### Requires

- **Beyond ADR 0003:** no new kind of type. Type classes with several parameters are already in. The deriving mechanism has to be able to write one `From` instance per case that holds a single value.
- **Amends [ADR 0003](../../adr/0003-own-type-system-with-full-type-classes.md)** on one consequence: "The sequencing syntax works for any type with the right type class". A step that converts is not what the general sequencing class does. Either the sugar treats `Effect` specially, or the sequencing class itself gains a conversion that every other type (the optional type, lists) must also define.
- **Inference:** nothing needs an annotation in principle, because an unannotated block is inferred with a `From` constraint for each step (the second hover in (a)). In practice exported functions are annotated to get a readable type, and a block that nothing fixes is the third message above.
- **Instances:** one instance per pair of types in the whole program, defined beside the target type. `From<Never, T>` for every `T` covers effects that cannot fail. A block whose steps all fail with the same type is inferred with a `From` constraint too, unless `From<T, T>` is resolved eagerly.
- **Depth:** conversion is one level. Reaching `ServerError` from `FileError` takes two hops, and the compiler does not chain them.

### How it reads

- **Middle and Far:** the happy path is exactly the code of rule 3. The cost has moved to the type declarations and the `derive` line.
- **Both:** with annotations the hover is a declared name. Without them it is a list of `From` constraints, in Far's `=>` form or Middle's `where` form.
- **Both:** the step and its conversion are no longer in the same place. Reading `File.read(path)?` does not say which case the failure lands in.

---

## Rule 3: open rows of failure cases, inferred and merged

A failure is a tagged case. An effect's failure type is a row of cases with an open part. Sequencing two effects merges their rows by the same unification that makes records "any record with these fields". Handling a case with a rest arm removes it from the row.

Given by the library in this rule and in rule 4. Nothing is declared; the cases appear in the functions' types:

```text
// Middle
File.read   : (path: String) -> Effect<String, [NotFound(path: String), Denied(path: String), ..e]>
Config.parse: (text: String) -> Effect<Config, [BadSyntax(line: Int), ..e]>
Net.listen  : (port: Int)    -> Effect<Listener, [PortInUse(port: Int), ..e]>
Db.migrate  : (host: String) -> Effect<Unit, [Unreachable(host: String), ..e]>
```

### (a) Sequence a read and a parse

**Middle**

```text
fn loadConfig(path) = do {
  let text = File.read(path)?
  Config.parse(text)?
}
// Hover:
//   fn loadConfig(path: String): Effect<Config,
//     [NotFound(path: String), Denied(path: String), BadSyntax(line: Int), ..e]>
```

**Far**

```text
loadConfig path = do {
  text <- File.read path;
  Config.parse text
};
-- Hover:
--   loadConfig : String
--     -> Effect [ e | NotFound String, Denied String, BadSyntax Int ] Config
```

### (b) Handle one case, let the rest propagate

**Middle**

```text
fn loadConfigOrDefault(path) =
  handle loadConfig(path) {
    NotFound(_) -> Effect.succeed(Config.default)
  }
// Hover:
//   fn loadConfigOrDefault(path: String): Effect<Config,
//     [Denied(path: String), BadSyntax(line: Int), ..e]>
// NotFound is gone from the type. Cases with no arm pass through.
```

**Far**

```text
loadConfigOrDefault path =
  handle loadConfig path of {
    NotFound _ -> pure Config.default
  };
-- Hover:
--   loadConfigOrDefault : String
--     -> Effect [ e | Denied String, BadSyntax Int ] Config
```

### (c) One function, two call sites

**Middle**

```text
// module Server
fn start(path) = do {
  let config = loadConfig(path)?
  Net.listen(config.port)?
}
// Hover:
//   fn start(path: String): Effect<Listener,
//     [NotFound(path: String), Denied(path: String), BadSyntax(line: Int),
//      PortInUse(port: Int), ..e]>

// module Migrate
fn run(path) = do {
  let config = loadConfig(path)?
  Db.migrate(config.dbHost)?
}
// Hover:
//   fn run(path: String): Effect<Unit,
//     [NotFound(path: String), Denied(path: String), BadSyntax(line: Int),
//      Unreachable(host: String), ..e]>
```

**Far**

```text
-- module Server
start path = do {
  config <- loadConfig path;
  Net.listen config.port
};
-- Hover:
--   start : String
--     -> Effect [ e | NotFound String, Denied String, BadSyntax Int, PortInUse Int ] Listener

-- module Migrate
run path = do {
  config <- loadConfig path;
  Db.migrate config.dbHost
};
-- Hover:
--   run : String
--     -> Effect [ e | NotFound String, Denied String, BadSyntax Int, Unreachable String ] ()
```

### (d) A test with a fake service

As in rules 1 and 2, the service is an ordinary record argument. No type has to be declared for it.

**Middle**

```text
fn loadConfigWith(files, path) = do {
  let text = files.read(path)?
  Config.parse(text)?
}
// Hover:
//   fn loadConfigWith(
//     files: { read: String -> Effect<String, [BadSyntax(line: Int), ..e]>, ..r },
//     path: String
//   ): Effect<Config, [BadSyntax(line: Int), ..e]>

let fakeFiles = { read: path -> Effect.succeed("port = 8080") }

let test = Test.effect("reads the port", do {
  let config = loadConfigWith(fakeFiles, "app.conf")?
  Test.equal(config.port, 8080)?
})
// Production code calls loadConfigWith({ read: File.read }, path), and the
// row becomes [NotFound(..), Denied(..), BadSyntax(..), ..e].
```

The hover on `files` is worth a look: it says the supplied `read` may fail with `BadSyntax`, which no file read does. Both steps of the block must share one row, so the row of `files.read` and the row of `Config.parse` are the same row. It is correct and it reads oddly. Languages that merge by subtyping (Effect for TypeScript, ZIO) would show the two separately.

**Far**

```text
loadConfigWith files path = do {
  text <- files.read path;
  Config.parse text
};
-- Hover:
--   loadConfigWith : { r | read : String -> Effect [ e | BadSyntax Int ] String }
--     -> String -> Effect [ e | BadSyntax Int ] Config

fakeFiles = { read = \path -> pure "port = 8080" };

test = Test.effect "reads the port" (do {
  config <- loadConfigWith fakeFiles "app.conf";
  Test.equal config.port 8080
});
```

### (e) A child task with cleanup

**Middle**

```text
fn runJob(job) = do {
  let dir = TempDir.create?
  Effect.ensuring(
    do {
      let child = Effect.fork(work(job, dir))?
      Effect.join(child)?
    },
    TempDir.remove(dir)
  )?
}
// Hover, if `work` fails with Crashed(reason: String):
//   fn runJob(job: Job): Effect<Report,
//     [NotFound(path: String), Denied(path: String), Crashed(reason: String), ..e]>
// The child's cases reach the parent through Effect.join with no conversion.
```

**Far**

```text
runJob job = do {
  dir <- TempDir.create;
  Effect.ensuring (TempDir.remove dir) (do {
    child <- Effect.fork (work job dir);
    Effect.join child
  })
};
-- Hover:
--   runJob : Job
--     -> Effect [ e | NotFound String, Denied String, Crashed String ] Report
```

### Error messages

**Missing handler** (Middle)

```text
-- UNHANDLED FAILURE ----------------------------------- Main, line 12

`loadOrDefault` is annotated as an effect that cannot fail, but one
failure case is not handled.

12 | fn loadOrDefault(path: String): Effect<Config, []> =
13 |   handle loadConfig(path) {
14 |     NotFound(_) -> Effect.succeed(Config.default)
15 |     BadSyntax(_) -> Effect.succeed(Config.default)
16 |   }

Handled:        NotFound, BadSyntax
Not handled:    Denied(path: String)

`Denied` comes from this step of `loadConfig` (Config, line 2):

2 |   let text = File.read(path)?

Add an arm for `Denied`, or add `Denied(path: String)` to the annotation
on line 12 to let it through.
```

**Mismatch** (Middle)

```text
-- FAILURE CASES DIFFER -------------------------------- Config, line 1

The annotation on `loadConfig` lists fewer failure cases than its body
can fail with.

1 | fn loadConfig(path: String): Effect<Config, [NotFound(path: String)]> = do {
2 |   let text = File.read(path)?
3 |   Config.parse(text)?

              in the annotation     in the body
NotFound      (path: String)        (path: String)    line 2
Denied        absent                (path: String)    line 2
BadSyntax     absent                (line: Int)       line 3

Add `Denied` and `BadSyntax` to the annotation, handle them inside
`loadConfig`, or delete the annotation and let the type be inferred.
```

**The same mismatch in Far**

```text
-- FAILURE CASES DIFFER -------------------------------- Config, line 1

The annotation on `loadConfig` lists fewer failure cases than its body
can fail with.

1 | loadConfig : String -> Effect [ NotFound String ] Config;
2 | loadConfig path = do {
3 |   text <- File.read path;
4 |   Config.parse text

              in the annotation     in the body
NotFound      String                String            line 3
Denied        absent                String            line 3
BadSyntax     absent                Int               line 4
```

**A third message this rule adds** (Middle): two sources use one case name for different contents.

```text
-- ONE NAME, TWO FAILURE CASES ------------------------- Users, line 5

Two steps of this `do` block fail with a case named `NotFound`, but the
cases hold different things.

4 |   let text = File.read(path)?        NotFound(path: String)
5 |   let user = Db.find(id)?            NotFound(id: Int)

A block's failure cases are told apart by name, so these two cannot both
be called `NotFound`. Rename one where it is raised, or convert this step:

5 |   let user = Db.find(id) |> Effect.mapError(_, e -> match e {
        NotFound(id) -> UserNotFound(id)
        ..rest -> rest
      })?
```

### `handle` is a language form, and one effect in two scopes

Program (b) uses `handle`, which is a form of the language and not a library function. Removing a case from a row needs to know which case, and an ordinary function type cannot say "the row of my argument, minus whatever my other argument matches". A row-inference checker built by another session reports the same ([details below](#evidence-from-a-row-inference-checker)). Each arm removes its case from the type; a case with no arm passes through; the arms' own failures join the result. The rest arm `..rest` of an ordinary `match`, used in the third message above, is the same built-in knowledge placed in `match`. With a rest arm, `Effect.catch` can be an ordinary library function, and a run through an extended copy of the checker gives the same types for both shapes.

The checker also reports a limit. An effect that is used both inside a `handle` and outside it has to be named by `let`. As a function parameter it is refused unless the parameter carries a higher-rank annotation, which is the one place ADR 0003 already requires an annotation.

**Middle**

```text
// Accepted: the effect is named by `let`, so each use gets its own row.
let read = File.read("app.conf")

let both = do {
  let first = (handle read { NotFound(_) -> Effect.succeed("") })?
  let second = read?
  (first, second)
}
// Hover:
//   let both: Effect<(String, String),
//     [NotFound(path: String), Denied(path: String), ..e]>

// Refused: the same body with the effect as a parameter.
fn bothOf(read) = do {
  let first = (handle read { NotFound(_) -> Effect.succeed("") })?
  let second = read?
  (first, second)
}

// Accepted: the parameter says it works whatever the other failures are.
// It must list every case the argument can fail with. File.read also
// fails with Denied, so [NotFound(path: String), ..e] alone would refuse it.
fn bothOf(
  read: <e> Effect<String, [NotFound(path: String), Denied(path: String), ..e]>
) = do {
  let first = (handle read { NotFound(_) -> Effect.succeed("") })?
  let second = read?
  (first, second)
}
```

**Far**

```text
-- Accepted: the effect is named at the top level.
read = File.read "app.conf";

both = do {
  first <- handle read of { NotFound _ -> pure "" };
  second <- read;
  pure (first, second)
};

-- Refused: the same body with the effect as a parameter.
bothOf read = do {
  first <- handle read of { NotFound _ -> pure "" };
  second <- read;
  pure (first, second)
};

-- Accepted: the signature says the parameter works whatever the other
-- failures are.
bothOf : (forall e. Effect [ e | NotFound String, Denied String ] String)
  -> Effect [ f | NotFound String, Denied String ] (String, String);
```

Why it is refused: a parameter has one type for the whole function. Inside the `handle`, `NotFound` is taken out of `read`'s row; outside, the same row must still contain it. No single row is both. The Middle spelling `<e> Effect<...>` for a generic value that is not a function is this prototype's guess; the syntax prototype only shows `<T>(...) -> ...`.

**The message for the refused form** (Middle)

```text
-- ONE EFFECT, TWO SETS OF FAILURES -------------------- Main, line 2

`read` is used twice in `bothOf`, and the two uses disagree about its
failure cases.

2 |   let first = (handle read { NotFound(_) -> Effect.succeed("") })?
3 |   let second = read?

On line 2, `NotFound` is handled, so it is taken out of `read`'s failures.
On line 3, `read` is sequenced as it is, so `NotFound` has to still be there.

`read` is a parameter, and a parameter has one type for the whole
function. Either build the effect with `let` and use that name twice, or
annotate the parameter to say it works whatever the other failures are:

1 | fn bothOf(read: <e> Effect<String, [NotFound(path: String), ..e]>) = do {
```

Run through the checker (see the evidence section), the annotated body is accepted, and the call is where the cost shows. A parameter that works "whatever the other failures are" accepts only an argument whose failures are exactly the ones listed: passing `File.read("app.conf")` where `[NotFound(path: String), ..e]` is wanted is refused, because of `Denied`. So a helper of this kind cannot be written once for every effect. It is written for one known set of cases, and the suggestion at the end of the message above would need to list them all.

The checker also accepts a handler for a case that cannot happen, and suggests a warning:

```text
-- HANDLER NEVER USED ---------------------------------- Main, line 3

This arm handles `Timeout`, but nothing inside the `handle` can fail
that way.

3 |     Timeout(_) -> Effect.succeed(Config.default)
```

### Variant: rule 3 with declared cases

A failure case can be required to have a declaration, so that it has a home module, documentation and a place to hang instances, and so that a misspelt case is an unknown name and not a new case. Rows then hold declared cases. Nothing else in this rule changes.

```text
// Middle                                    -- Far
failure NotFound(path: String)               failure NotFound String;
failure Denied(path: String)                 failure Denied String;
```

This also answers "one name, two failure cases": two declarations in different modules are different cases, told apart by module as any two names are.

### Requires

- **Beyond ADR 0003:** rows of tagged cases, which are the mirror image of the record rows ADR 0003 already infers. Removing a case has to be built in, as the `handle` form, as a rest arm in `match`, or as both: a `match` with no rest arm closes the row, and a rest arm keeps it open and gives `rest` the row with the matched cases removed. A separate checker reports that inference with rows works with no annotations, within the two limits shown above and in rule 4. The programs of this rule were run through it and their inferred failure rows match the hovers shown; see the evidence section for what that does and does not establish.
- **Amends [ADR 0003](../../adr/0003-own-type-system-with-full-type-classes.md)**, which says sum types are declared and named. These cases are tagged, so the ban on untagged unions stands, but they are a second kind of sum beside the declared one. `GLOSSARY.md` needs a word for it. Whether such rows are allowed outside the failure position of `Effect` is a separate question.
- **Closed and open rows.** An inferred result row is always open, which is what lets it merge. A row a user writes in an annotation, such as `[NotFound(path: String)]`, is closed, and a closed row does not merge with a different one. Two answers: annotations in result position are read as "at least these" and stay open, or the compiler widens a closed row at a sequencing step. PureScript chose neither and needs an explicit `expand` (see prior art). This is the detail that decides whether the rule is pleasant. Run through the checker: a closed annotation that lists every case is accepted, one that lists too few is refused, and the closed result then refuses to be sequenced with `Net.listen`. Both answers work there: the "at least these" reading merges as an inferred row does, and a built-in widening step makes the closed one merge.
- **"Cannot fail"** is the empty row. An effect that cannot fail has a row with no cases and an open part, so it fits every block with no special rule.
- **Misspelt cases are silent with a rest arm.** In the checker, an arm for `NotFuond` followed by `..rest` is accepted and removes nothing; the row is unchanged and nothing is reported. The same slip in `handle` is caught only by the "handler never used" note. This is Real World OCaml's warning made concrete, and it is what declared cases or that warning are for.
- **Instances for rows.** Printing a failure at `main` needs a way to show a row of cases. This is the same undecided question as instances for undeclared records in the syntax prototype's program (i).
- **Error-message corpus:** the three messages above depend on the compiler remembering which step each case came from, and on showing rows as tables of named cases. Both are requirements on the checker, not on the type system.

### How it reads

- **Middle and Far:** the code is the shortest of the four rules. There are no failure declarations, no annotations and no conversions.
- **Both:** the cost moves to the hover, which grows with every failure a function can reach. Program (c)'s hover is four cases; a real program's could be thirty.
- **Far:** the row sits before the produced value, so the value type is at the far right of a long line. **Middle:** the produced value comes first and the row trails.
- **Both:** handling is the only place the user names cases. `handle` and the rest arm `..rest` are the only new pieces of syntax.
- **Middle:** `handle effect { arms }` reads as `match` does. **Far:** `handle effect of { arms }` reads as `case ... of` does. Used as one step of a `do` block, the form needs brackets in Middle so that `?` applies to the whole of it; in Far the bind arrow already separates them.

---

## Rule 4: three-parameter `Effect`, with a record of services

Failures are as in rule 3. `Effect` gains a third parameter, a record of the services the effect needs. Sequencing merges the records as it merges the failure rows. An effect is run by giving it the record; a test gives it a different one.

Given by the library in this rule. A service is a record of functions, and the library functions ask for it:

```text
// Middle
type FileSystem = {
  read: String -> Effect<String, [NotFound(path: String), Denied(path: String)], {}>,
  remove: String -> Effect<Unit, [], {}>
}
File.read : (path: String)
  -> Effect<String, [NotFound(path: String), Denied(path: String), ..e], { fs: FileSystem, ..r }>
Net.listen: (port: Int)
  -> Effect<Listener, [PortInUse(port: Int), ..e], { net: Network, ..r }>
Db.migrate: (host: String)
  -> Effect<Unit, [Unreachable(host: String), ..e], { db: Database, ..r }>
```

### (a) Sequence a read and a parse

**Middle**

```text
fn loadConfig(path) = do {
  let text = File.read(path)?
  Config.parse(text)?
}
// Hover:
//   fn loadConfig(path: String): Effect<Config,
//     [NotFound(path: String), Denied(path: String), BadSyntax(line: Int), ..e],
//     { fs: FileSystem, ..r }>
```

**Far**

```text
loadConfig path = do {
  text <- File.read path;
  Config.parse text
};
-- Hover:
--   loadConfig : String
--     -> Effect { r | fs : FileSystem }
--               [ e | NotFound String, Denied String, BadSyntax Int ]
--               Config
```

### (b) Handle one case, let the rest propagate

**Middle**

```text
fn loadConfigOrDefault(path) =
  handle loadConfig(path) {
    NotFound(_) -> Effect.succeed(Config.default)
  }
// Hover:
//   fn loadConfigOrDefault(path: String): Effect<Config,
//     [Denied(path: String), BadSyntax(line: Int), ..e],
//     { fs: FileSystem, ..r }>
// The failure row shrinks. The services do not.
```

**Far**

```text
loadConfigOrDefault path =
  handle loadConfig path of {
    NotFound _ -> pure Config.default
  };
-- Hover:
--   loadConfigOrDefault : String
--     -> Effect { r | fs : FileSystem } [ e | Denied String, BadSyntax Int ] Config
```

### (c) One function, two call sites

**Middle**

```text
// module Server
fn start(path) = do {
  let config = loadConfig(path)?
  Net.listen(config.port)?
}
// Hover:
//   fn start(path: String): Effect<Listener,
//     [NotFound(path: String), Denied(path: String), BadSyntax(line: Int),
//      PortInUse(port: Int), ..e],
//     { fs: FileSystem, net: Network, ..r }>

// module Migrate
fn run(path) = do {
  let config = loadConfig(path)?
  Db.migrate(config.dbHost)?
}
// Hover:
//   fn run(path: String): Effect<Unit,
//     [NotFound(path: String), Denied(path: String), BadSyntax(line: Int),
//      Unreachable(host: String), ..e],
//     { fs: FileSystem, db: Database, ..r }>
```

**Far**

```text
-- module Server
start path = do {
  config <- loadConfig path;
  Net.listen config.port
};
-- Hover:
--   start : String
--     -> Effect { r | fs : FileSystem, net : Network }
--               [ e | NotFound String, Denied String, BadSyntax Int, PortInUse Int ]
--               Listener

-- module Migrate
run path = do {
  config <- loadConfig path;
  Db.migrate config.dbHost
};
-- Hover:
--   run : String
--     -> Effect { r | fs : FileSystem, db : Database }
--               [ e | NotFound String, Denied String, BadSyntax Int, Unreachable String ]
--               ()
```

### (d) A test with a fake service

`loadConfig` from (a) is tested as it stands. Nothing was rewritten to take a parameter.

**Middle**

```text
let fakeFs: FileSystem = {
  read: path -> Effect.succeed("port = 8080"),
  remove: path -> Effect.succeed(Unit)
}

let test = Test.effect("reads the port", do {
  let config = (provide { fs: fakeFs } in loadConfig("app.conf"))?
  Test.equal(config.port, 8080)?
})
// Hover on the provided effect:
//   Effect<Config, [NotFound(path: String), Denied(path: String), BadSyntax(line: Int), ..e], {}>

// Production:
pub let main = provide Platform.services in Server.start("app.conf")
```

**Far**

```text
fakeFs : FileSystem;
fakeFs =
  { read = \path -> pure "port = 8080"
  , remove = \path -> pure ()
  };

test = Test.effect "reads the port" (do {
  config <- provide { fs = fakeFs } in loadConfig "app.conf";
  Test.equal config.port 8080
});

-- Production:
main = provide Platform.services in Server.start "app.conf";
```

### (e) A child task with cleanup

**Middle**

```text
fn runJob(job) = do {
  let dir = TempDir.create?
  Effect.ensuring(
    do {
      let child = Effect.fork(work(job, dir))?
      Effect.join(child)?
    },
    TempDir.remove(dir)
  )?
}
// Hover, if `work` fails with Crashed(reason: String) and needs a clock:
//   fn runJob(job: Job): Effect<Report,
//     [NotFound(path: String), Denied(path: String), Crashed(reason: String), ..e],
//     { fs: FileSystem, clock: Clock, ..r }>
// The child runs with its parent's services, so the child's needs appear in
// the parent's type. So do the needs of the cleanup.
```

**Far**

```text
runJob job = do {
  dir <- TempDir.create;
  Effect.ensuring (TempDir.remove dir) (do {
    child <- Effect.fork (work job dir);
    Effect.join child
  })
};
-- Hover:
--   runJob : Job
--     -> Effect { r | fs : FileSystem, clock : Clock }
--               [ e | NotFound String, Denied String, Crashed String ]
--               Report
```

### Error messages

Failure messages are those of rule 3. The two below are the ones the third parameter adds.

**Missing handler**, here a service nobody provided (Middle)

```text
-- MISSING SERVICE ------------------------------------- Main, line 20

`main` runs an effect that still needs a service.

20 | pub let main =
21 |   provide { fs: Platform.fs } in Server.start("app.conf")

Provided:    fs
Needed:      fs, net

`net` is needed by this step of `Server.start` (Server, line 4):

4 |   Net.listen(config.port)?

Add `net: Platform.net` to the record on line 21.
```

**Mismatch** (Middle)

```text
-- SERVICE DOES NOT FIT ---------------------------- ConfigTest, line 6

The `fs` given to `provide` is not the `fs` that `loadConfig`
needs. Only the fields that differ are listed.

6 |   let config = (provide { fs: fakeFs } in loadConfig("app.conf"))?

fs.read      needed    String -> Effect<String, [NotFound(path: String), Denied(path: String)], {}>
             given     String -> String
fs.remove    needed    String -> Effect<Unit, [], {}>
             given     absent

`fakeFs` is defined on line 1 of ConfigTest.
```

**The same mismatch in Far**

```text
-- SERVICE DOES NOT FIT ---------------------------- ConfigTest, line 8

The `fs` given to `provide` is not the `fs` that `loadConfig`
needs. Only the fields that differ are listed.

8 |   config <- provide { fs = fakeFs } in loadConfig "app.conf";

fs.read      needed    String -> Effect {} [ NotFound String, Denied String ] String
             given     String -> String
fs.remove    needed    String -> Effect {} [] ()
             given     absent
```

### `provide` is a language form

Program (d) uses `provide`, a form of the language. A library function cannot do this job for the reason `handle` cannot: its type would have to say "the services of my second argument, minus the fields of my first". The checker described [below](#evidence-from-a-row-inference-checker) reports that with `provide` as a form everything is inferred: each field of the record leaves the needed services, giving only some of them leaves the rest needed, and the scope is the effect after `in`, so using a service again outside needs it again.

It reports two limits. The first is that a record whose fields are not known at that point cannot be provided.

**Middle**

```text
// Refused: `services` is a parameter, so its fields are not known here.
fn runWith(services) = provide services in loadConfig("app.conf")

// Accepted: the field is named.
fn runWith(services) = provide { fs: services.fs } in loadConfig("app.conf")
// Hover:
//   fn runWith(services: { fs: FileSystem, ..r }): Effect<Config,
//     [NotFound(path: String), Denied(path: String), BadSyntax(line: Int), ..e],
//     { ..s }>
```

**Far**

```text
-- Refused: `services` is a parameter, so its fields are not known here.
runWith services = provide services in loadConfig "app.conf";

-- Accepted: the field is named.
runWith services = provide { fs = services.fs } in loadConfig "app.conf";
-- Hover:
--   runWith : { r | fs : FileSystem }
--     -> Effect { s | } [ e | NotFound String, Denied String, BadSyntax Int ] Config
```

Program (d)'s `provide Platform.services in ...` sits between the two: `Platform.services` is not a record written out in place, but it is a top-level value whose record type is known. The checker's report does not mention this case; run through the checker for this document, it is accepted. The hover's `{ ..s }` (Far `{ s | }`), an open record with no fields for "needs nothing more", is also this prototype's guess.

**The message for the refused form** (Middle)

```text
-- CANNOT TELL WHICH SERVICES ARE PROVIDED ------------- Main, line 1

`provide` takes the services it is given out of what the effect needs,
so it has to know their names here. `services` is a parameter, and
nothing says which fields it has.

1 | fn runWith(services) = provide services in loadConfig("app.conf")
                                   ^^^^^^^^

`loadConfig("app.conf")` needs:    fs

Name the fields being provided:

1 | fn runWith(services) = provide { fs: services.fs } in loadConfig("app.conf")
```

The second limit is the one shown for `handle` in rule 3: an effect used both inside a `provide` and outside it must be named by `let`, or as a parameter carry a higher-rank annotation.

**Middle**

```text
// Refused without an annotation on `step`:
fn compare(step) = do {
  let faked = (provide { fs: fakeFs } in step)?
  let real = step?
  faked == real
}

// Accepted. As with `handle`, the annotation fixes what the argument may
// need: an effect that needs `fs` and `net` is refused here.
fn compare(step: <r> Effect<String, [], { fs: FileSystem, ..r }>) = do {
  let faked = (provide { fs: fakeFs } in step)?
  let real = step?
  faked == real
}
```

**Far**

```text
-- Refused without the signature; accepted with it:
compare : (forall r. Effect { r | fs : FileSystem } [] String)
  -> Effect { s | fs : FileSystem } [] Bool;
compare step = do {
  faked <- provide { fs = fakeFs } in step;
  real <- step;
  pure (faked == real)
};
```

The checker also accepts providing a service nothing needs, and suggests a warning:

```text
-- SERVICE NEVER USED ---------------------------------- Main, line 21

`net` is provided here, but nothing inside the `provide` needs it.

21 |   provide { fs: Platform.fs, net: Platform.net } in loadConfig("app.conf")
```

### Requires

- **Beyond ADR 0003:** everything rule 3 requires. The service record itself needs nothing new for merging, because "any record with these fields" is already inferred. Taking fields out of the needed services when some are provided has to be built in, as the `provide` form. Proposal B asked for this to be prototyped ("Removing fields when an environment is provided needs a prototype"), and the checker described below is that prototype: it reports that it works by inference, within the two limits shown above, and it infers the services and failures shown in this rule's hovers when given these programs. The checker did not test the instance that makes sequencing work for an `Effect` with its services and failures filled in, which is what `?` and `<-` rest on.
- **Amends [ADR 0002](../../adr/0002-strict-with-effects-as-typed-values.md)** and the glossary's definition of `Effect` ("saying what it produces and what it can fail with"), which gain the third parameter. Amends [ADR 0003](../../adr/0003-own-type-system-with-full-type-classes.md) as rule 3 does. Touches [ADR 0005](../../adr/0005-javascript-first-with-pluggable-targets-and-typed-foreign-code.md): a foreign declaration returns an `Effect`, and has to say which services that effect needs. Proposal B's answer is none, with the standard library wrapping foreign functions as services.
- **Service types meet the closed-row question.** `FileSystem.read` above has a closed failure row, because a named record type has nowhere to put an open part without a type parameter. `File.read` then has to widen it once. This is the closed-and-open question of rule 3, met in the library and not in user code. Run through the checker, `File.read` written in the language on top of such a record is refused as it stands and accepted with a widening step, which has to be a third built-in beside `handle` and `provide`, and which needs the service's type stated before it. With that, a complete fake is accepted, a fake with a missing field or a field of the wrong type is refused, and so is a fake whose function needs a service of its own: the service type says its functions need nothing.
- **`main`.** Something has to hand `main` the real services. Proposal B has a platform package do it.
- **Error-message corpus:** messages must name the step that introduced a needed service, as they name the step that introduced a failure case.

### How it reads

- **Middle and Far:** code that only uses services is unchanged from rule 3. Only the edges change: one `provide` at `main` and one in each test.
- **Middle and Far:** `provide record in effect` is spelt the same in both, apart from the record. It puts the record before the effect it applies to, which reads well at `main` and less well inside a pipeline.
- **Both:** hovers are the longest of the four rules, with two open rows per effect. In Far the produced value is third on the line, after both.
- **Both:** program (d) is the only rule-4 program that differs in kind from the others. In rules 1 to 3 the function under test had to be rewritten to take the service; here it did not.

---

## Evidence from a row-inference checker

After this prototype was first written, another session built a small type checker for `Effect<Env, Err, A>` and reported on it. It bears on rules 3 and 4, and its two limits are shown concretely in those rules.

**Where it is.** A local branch, `prototype/effect-rows-stack-safety`, commit `0eb615f`, directory `docs/prototypes/effect-rows/` (`README.md` and `index.html`). The branch was not pushed when this was written, so there is no link.

**What it reports.** Ordinary inference with rows and no subtyping (about 250 lines, Hindley-Milner with row rewriting) works out the following with no annotations: sequencing merges needed services and merges failures; providing a service removes it, and providing a record of several removes each; providing is scoped; handling a failure removes exactly that one; `main` is refused while a service the platform lacks or any failure is outstanding; a service of the wrong type is refused; providing an unused service or handling an impossible failure is accepted, and can be warned about. Its limits: a record of unknown shape cannot be provided; one effect used in two scopes must be named by `let`, or as a parameter needs a higher-rank annotation. Its conclusions: `provide` and `handle` must be language forms or carry a built-in row constraint, and a label has one type per row. It lists as not tested the sequencing instance for a partially applied `Effect`, error-message quality, and inference speed.

**What this document did.** Read that `README.md` and the checker's code, then ran the programs of rules 3 and 4 through it with Node. The checker has no parser, so each program was built from its expression constructors by hand. The checking code was used unchanged; the copy that was run differs only in exporting more names and in having this document's library (`File.read`, `Config.parse`, `Net.listen`, `Db.migrate`, `TempDir`, `Effect.fork`, `Effect.join`, `Effect.ensuring` and so on) added to its table of known types. A step that binds a result (`let x = step?`, `x <- step`) was written with a function of the ordinary type `(Effect<Env, Err, A>, A -> Effect<Env, Err, B>) -> Effect<Env, Err, B>`, which shares one services row and one failure row as the checker's own `do` does. The harness is not in this repository.

**What it accepted and refused.** The types are the checker's output, respelt in this document's Middle notation.

| Program | Result |
|---|---|
| (a) `loadConfig` | Accepted. Needs `fs`; fails with `NotFound`, `Denied`, `BadSyntax`. Matches the hover in rule 4. |
| (b) `handle` on `NotFound` | Accepted. `NotFound` leaves the row; `Denied` and `BadSyntax` stay. Matches. |
| (b) two cases handled, as one `handle` inside another | Accepted. Only `Denied` stays. |
| (c) `Server.start` and `Migrate.run` | Accepted. Services and failures match both hovers. Used together in one program, the two merge into `fs`, `net`, `db` and five cases. |
| (d) under rules 1 to 3, `loadConfigWith(files, path)` | Accepted, and the inferred type of `files.read` does include `BadSyntax`, as the hover in rule 3 says. |
| (d) `provide { fs: fakeFs } in loadConfig("app.conf")` | Accepted. Needs nothing more. Matches. |
| (d) `provide Platform.services in Server.start("app.conf")` | Accepted, with `Platform.services` a named value of known record type. |
| (d) `provide { fs: ... } in Server.start("app.conf")` | Accepted with `net` still needed, which is what the "Missing service" message reports once it reaches `main`. |
| (d) a service of the wrong type | Refused. |
| (e) `runJob` | Accepted. Needs `fs` and `clock`; fails with `NotFound`, `Denied`, `Crashed`. Matches. The cleanup was given a failure row with no cases. |
| One effect, handled and unhandled, named by `let` | Accepted. |
| The same with the effect as a parameter | Refused. |
| One effect, provided and not provided, named by `let` | Accepted. |
| The same with the effect as a parameter | Refused. |
| `provide services in ...` with `services` a parameter | Refused. |
| `provide { fs: services.fs } in ...` | Accepted. |
| `NotFound` holding a `String` in one step and an `Int` in the next | Refused. |
| A handler for `Timeout` around `loadConfig` | Accepted, with the note that nothing inside can fail that way. |
| `provide` of a service nothing inside needs | Accepted, with the note that it is not needed. |

Two things the run showed that the report does not say:

- **The "service never used" warning fires at `main`.** Providing `Platform.services` to a program that uses two of its four services produced that note for the other two. A platform will always offer more than one program uses, so the warning has to be limited to records written out in place, or to tests.
- **The checker's own messages are not usable as they stand.** For `NotFound` with two contents it says `expected Int but found Text`, with no mention of the case or the steps. For the parameter in two scopes it says the value "needs a type annotation saying it works in any context". The messages in this document are still mock-ups, and none was produced by the checker.

**A second run, for what the first left unchecked.** The checker has no annotations, no `match`, no type applied to a type variable and no way to widen a row, so those were added to a scratch copy: a row tail that stands for "any other cases" and unifies with nothing else, a type variable applied to a type, and four expression forms (building a case, `match` with an optional rest arm, an annotation, and widening). These additions are this document's own code, about forty lines, and are less tested than the checker they extend. The 21 programs of the first run give identical results on the extended copy.

| Item | Result |
|---|---|
| Higher-rank parameter, body: handled once and used once | Accepted. |
| Higher-rank parameter, body: provided once and used once | Accepted. |
| Calling it with `File.read`, parameter annotated `[NotFound, ..e]` | **Refused**, because of `Denied`. |
| Calling it with `File.read`, parameter annotated `[NotFound, Denied, ..e]` | Accepted. |
| Calling a parameter annotated `{ fs, ..r }` with an effect needing `fs` | Accepted. |
| The same with an effect needing `fs` and `net` | **Refused**. |
| Closed annotation listing one of three cases | Refused, naming `Denied`. This is the situation of the "Failure cases differ" message. |
| Closed annotation listing all three | Accepted. |
| That closed effect sequenced with `Net.listen` | **Refused**. A closed row does not merge. |
| The same after a widening step | Accepted. |
| Annotation read as "at least these", sequenced with `Net.listen` | Accepted, merged. |
| All three cases handled, annotated `[]` | Accepted. With two handled it is refused, naming `Denied`. |
| `Effect.catch` with one arm and `..rest` re-raised | Accepted, as an ordinary function. `NotFound` leaves the row. Same result as `handle`. |
| Two arms and `..rest` in one `match` | Accepted. Only `Denied` stays. |
| `match` with no rest arm, `Denied` missing | Refused, naming `Denied`. With all three arms it is accepted and nothing remains. |
| Renaming `NotFound(id)` to `UserNotFound(id)` with a rest arm, then sequencing after `File.read` | Accepted. The fix suggested by "One name, two failure cases" type-checks. |
| A parameter caught with `..rest` in one place and used as it is in another | Refused. The two-scopes limit holds for the rest arm as for `handle`. |
| An arm for a misspelt `NotFuond` with `..rest` | **Accepted with no note**, and nothing is removed. |
| Declared cases: `File.NotFound(String)` and `Db.NotFound(Int)` in one block | Accepted, and handling one leaves the other. |
| Generic sequencing over `File.read` and `Config.parse` | Accepted, same merged type as the fixed-type function. |
| Generic sequencing over the optional type | Accepted. Mixing it with an `Effect` step is refused. |
| A function written only with generic sequencing, applied to two effects | Accepted, and their services and failures merge. Applied to two optional values it gives an optional value. |
| `handle` and `provide` around generic sequencing | Accepted, each removing what it should. |
| `File.read` written in the language over a record service, call used as it is | **Refused**: the service's function needs nothing and fails with a closed row. |
| The same with a widening step | Accepted, if the service's type is stated first. |
| A complete fake record provided | Accepted. |
| A fake whose `read` returns a plain `String`, or with no `remove` | Refused. These are the two lines of the "Service does not fit" message. |
| A fake whose `read` needs another service | Refused. |
| Needs `fs`, annotated as needing nothing | Refused. With `fs` provided it is accepted. |
| A handler that itself fails | Accepted, and its failure and service join the result. |
| A handler producing the wrong type | Refused. |
| A cleanup that can fail, given to `Effect.ensuring` | Refused. |
| `main` with failures outstanding, or with `fs` not provided | Refused. With `fs` provided and all three handled it is accepted. |

What the second run changes in this document:

- **A higher-rank parameter is not generic over the argument's other failures or services.** The two examples in rules 3 and 4 were corrected to list every case. A helper that takes "any effect that can fail with `NotFound`, among others" cannot be written under this design, with or without an annotation.
- **Widening is a third built-in**, needed wherever a closed row meets an open one: closed annotations, and service functions stored in a record.
- **The rest arm works as an ordinary `match` feature**, so `Effect.catch` can stay a library function and `handle` is then a convenience, not a necessity. It carries the silent-misspelling hazard that `handle` with its note does not.
- **The sequencing instance is not an obstacle**, in either parameter order (see the third run below). The class machinery itself was not built: there is no instance lookup here, only a type variable standing for "`Effect` with its services and failures filled in".

**A third run, for Middle's parameter order.** The runs above store `Effect` with the produced value last, which is Far's order. A further copy stores it first, as Middle writes it, `Effect<A, Err, Env>`, and lets a partly applied type record which position is left open, so that `Effect<_, Err, Env>` can stand for the type being sequenced.

- All 71 programs of the first two runs give the same verdict in this order as in the other, and the inferred types are the same with the parameters reordered.
- Generic sequencing works: the same function written only with generic sequencing merges two effects' services and failures, and still works on the optional type.
- It works because the checker was told that the open position of `Effect` is the first. Told instead to take the last, which is what plain partial application gives in Far, the four programs that sequence an `Effect` generically are refused: the services record is taken for the produced value.

So the parameter order is not an obstacle, and one thing has to be decided with it: which position of a type is the open one when the type is matched against "some sequenced type applied to a value". Both syntaxes are views of one language (ADR 0004), so the answer cannot be "the first" in Middle and "the last" in Far. It has to belong to the type or to its instance, with each syntax spelling it its own way: Middle with a gap, `Effect<_, Err, Env>`, and Far by plain partial application, `Effect env err`. This run fixed one open position per type. It did not test a type that has instances over two different positions, where the checker would have to choose between them.

**What is still not established.**

- **Soundness.** The checker's code was read, and the programs under "must be refused" were refused, but neither is a proof, and the extensions are this document's own.
- **The messages.** Every situation behind a message in rules 3 and 4 is now known to be accepted or refused as the message assumes. The wording is still a mock-up; the checker's own text for the same situations is, for example, `expected { Denied: Text, ..a } but found rigid-e`.
- **The surface spellings** of `handle`, `provide`, the rest arm and widening. Nothing here parses.
- **Type classes proper**: instance lookup, constraints in inferred types, and how they combine with rows.
- **Hover length with record services.** In the run, the inferred type of `loadConfig` printed the whole service record in place of the name `FileSystem`. Whether a hover shows the alias is a tooling question.

## Prior art

Every claim below has a link, and was read at that link on 2026-12-29 unless marked otherwise. Statements about what users report are limited to what a linked page says. Where no source was found, that is said.

### PureScript: variant rows and `run`

- [`purescript-variant`](https://github.com/natefaubion/purescript-variant) provides structural sum types over rows. Cases are handled one at a time with `on`, and a chain ends in `case_` for compiler-checked exhaustiveness or `default`. This is rule 3's shape as a library.
- [`purescript-checked-exceptions`](https://github.com/natefaubion/purescript-checked-exceptions) states the ticket's problem in its opening section: sequencing an effect failing with `HttpError` and one failing with `FsError` gives "Could not match type FsError with type HttpError", and unifying by hand "gets very tedious, very quickly, because every new exception type we introduce breaks code we've already written". Its answer is a row of cases per failure, each needing a hand-written row alias and an injection function.
- [`purescript-run`](https://github.com/natefaubion/purescript-run) builds extensible effects on the same rows: `newtype Run r a = Run (Free (VariantF r) a)`.
- **What users report.** A compiler issue, [Improve TypesDoNotUnify message for record types](https://github.com/purescript/purescript/issues/4413), says that with heavy row polymorphism a row mismatch "turns the error messages ... into a bit of a spot the differences game", and asks for the differing label to be named. The core team's thread [Upcoming changes to error messages for large records/rows](https://discourse.purescript.org/t/upcoming-changes-to-error-messages-for-large-records-rows/3696) says the fix for this was the pull request with the most interest in that year's community survey; in the same thread a user reports no improvement for their case and that the message was too long for the forum's 32,000-character limit. The pull request, [Better row unification error messages](https://github.com/purescript/purescript/pull/4421), was still open, not merged, when read.
- A `run` user's thread, [What is the easiest way to convert effect to the same effect in purescript-run?](https://discourse.purescript.org/t/what-is-the-easiest-way-to-convert-effect-to-the-same-effect-in-purescript-run/3843), shows the closed-and-open problem: the error is "Could not match type ( reader :: Reader Int ... | r6 ) with type r6", and the fix is an added `Union` constraint and an explicit `expand`. The name `r6` is the compiler's.
- The compiler's own test output, [`RowLacks.out`](https://github.com/purescript/purescript/blob/master/tests/purs/failing/RowLacks.out), shows a row error ending "where t0 is an unknown type, t1 is an unknown type ...". These are the invented names this prototype's message rules forbid.

### Effect for TypeScript

- The type is [`Effect<Success, Error, Requirements>`](https://effect.website/docs/getting-started/the-effect-type/): three parameters, value first. This is rule 4's shape.
- [Expected errors](https://effect.website/docs/error-management/expected-errors/): "if a program can fail with multiple types of errors, they are automatically tracked as a union of those error types". Handling one with `Effect.catchTag` removes it: the page's example goes from two error types to `Effect<string, ValidationError, never>`. The union is TypeScript's untagged union with a `_tag` field by convention, which ADR 0003 does not have.
- [Managing services](https://effect.website/docs/requirements-management/services/): a used service appears in the `Requirements` parameter, and `Effect.provideService` takes it out, leaving `never`.
- [Scope](https://effect.website/docs/resource-management/scope/): a finalizer "is guaranteed to run when the associated scope is closed", and finalizers run in reverse order. [Fibers](https://effect.website/docs/concurrency/fibers/) describes the interruption model as fully asynchronous, with critical sections marked uninterruptible.
- [Two types of errors](https://effect.website/docs/error-management/two-error-types/): expected errors are tracked in the type and unexpected ones are not. This is the two-channel split proposal B also makes.
- **What users report.** The project ships its own [language service plugin](https://github.com/Effect-TS/language-service) with diagnostics named `missingEffectContext` ("Reports missing service requirements in Effect context channel") and `missingEffectError`. That such diagnostics exist suggests the TypeScript compiler's own message was not judged enough; that reading is this document's inference, not a statement on the page. A web search returned community threads quoting errors of the form "Type 'SqlClient' is not assignable to type 'never'" for a missing service, [for example this one](https://www.answeroverflow.com/m/1230168448995295303); the page refused the fetch, so that wording comes from the search summary only and is **not verified**.

### ZIO (Scala)

- The type is [`ZIO[R, E, A]`](https://zio.dev/reference/core/zio/): environment, error, value.
- Failures combine by subtyping. [Model domain errors using algebraic data types](https://zio.dev/reference/error-management/best-practices/algebraic-data-types/): a common sealed supertype "helps the ZIO's combinators like flatMap to auto widen to the most specific error type", and without one a for-comprehension widens to `Exception`. On Scala 3, [union types](https://zio.dev/reference/error-management/best-practices/union-types/) give `ZIO[Any, FooError | BarError, Unit]` with no supertype. Neither mechanism is available under ADR 0003.
- Handling does not always narrow: the [core page](https://zio.dev/reference/core/zio/) says `catchSome` "cannot reduce or eliminate the error type, although it can widen" it.
- Services: the environment is a type-level map, [`ZEnvironment`](https://zio.dev/reference/contextual/zenvironment/), written as an intersection such as `AppConfig & Database`. The [dependency injection page](https://zio.dev/reference/di/) says a forgotten service is a compile error.
- ZIO changed its encoding once already: the [ZIO 2 migration guide](https://zio.dev/guides/migrate/zio-2.x-migration-guide/) says the `Has` wrapper used to combine services "has been removed and simplified for better ergonomics".
- **What users report** about error messages: no source was found. Nothing is claimed.

### Koka

- Effects appear in function types and are inferred; the [Koka book](https://koka-lang.github.io/koka/doc/book.html) gives `fun divide : (int,int) -> exn int`, where `exn` means "may raise an exception". The [paper](https://arxiv.org/abs/1406.2061) describes "polymorphic effects through row-polymorphism using duplicate labels", so two uses of one label in a row are allowed, which is one answer to rule 3's "one name, two failure cases".
- The book's `finally` takes a cleanup function and an action and runs the cleanup when the action exits, including by exception.
- The book's examples raise with `throw("oops")` under the single effect `exn`. That the type does not list individual failure cases is this document's reading of those examples, not a statement in the book.
- [ADR 0002](../../adr/0002-strict-with-effects-as-typed-values.md) already considered and declined Koka's effect rows as the effect model. Rules 3 and 4 use rows for failure cases and services only.
- **What users report** about error messages: no source was found. Nothing is claimed.

### OCaml: polymorphic variants

- The [OCaml manual](https://ocaml.org/manual/5.2/polyvariant.html) has a section "Weaknesses of polymorphic variants": they "result in a weaker type discipline", "you must be more careful about making types explicit", "for simple programs you are probably better off with core language variants", and "some idioms make trivial errors very hard to find".
- [Real World OCaml](https://dev.realworldocaml.org/variants.html) says "polymorphic variants can lead to fairly complex inferred types", and that with a catch-all arm a misspelt tag (`Floot` for `Float`) "will compile without complaint". Rule 3's rest arm `..rest`, and a `handle` that lets unnamed cases through, have the same shape as a catch-all. The declared-cases variant and the "handler never used" warning are aimed at this.
- [Composable error handling in OCaml](https://keleshev.com/composable-error-handling-in-ocaml) is the case for rule 3: the inferred type "will reflect the exact error cases", exhaustiveness is kept, and the author writes "There are no downsides to this approach that I can think of", adding that case names "should be globally distinguishable".
- **What users report.** [Real world composable error handling in Reason](https://dev.to/hoichi/real-world-composable-error-handling-in-reason-3eah) tried it against two real libraries: neither used polymorphic variants, so their errors were wrapped by hand; making things extensible meant "you're going to have to parametrize a few things here and there"; and of one type error the author writes "I won't pretend I understood this error right off the bat".

### Rust: `?` and `From`

- [The Rust book](https://doc.rust-lang.org/book/ch09-02-recoverable-errors-with-result.html): error values that have `?` called on them "go through the from function, defined in the From trait", and are "converted into the error type defined in the return type of the current function". This is rule 2, with the target fixed by a mandatory return annotation.
- The compiler reports a failed conversion in terms of what was written. Its test output, [`bad-interconversion.stderr`](https://github.com/rust-lang/rust/blob/master/tests/ui/try-trait/bad-interconversion.stderr), reads "`?` couldn't convert the error to `u8`" and notes "the question mark operation (`?`) implicitly performs a conversion on the error value using the `From` trait". The same output then lists library instances and macro expansion notes.
- The ecosystem derives the instances: [`thiserror`](https://github.com/dtolnay/thiserror) generates a `From` impl for each case marked `#[from]`. Rule 2's `derive From` is the same idea.
- **What users report.** The Rust error handling project group's [statement of goals](https://blog.rust-lang.org/inside-rust/2021/07/01/What-the-error-handling-project-group-is-working-towards/) names its first problem as "it's easy to lose context accidentally when reporting errors", including when converting. No source was found for how users feel about writing `From` instances by hand; the existence of `thiserror` is the only evidence cited.

### Elm

- Elm is rule 1. [`Task.andThen`](https://package.elm-lang.org/packages/elm/core/latest/Task#andThen) has type `(a -> Task x b) -> Task x a -> Task x b`: both sides share one failure type `x` and nothing converts. [`Task.mapError`](https://package.elm-lang.org/packages/elm/core/latest/Task#mapError) is `(x -> y) -> Task x a -> Task y a`, and its documentation example declares `type Error = Http Http.Error | WebGL WebGL.Error` and wraps each task with `mapError Http` and `mapError WebGL` ([source](https://github.com/elm/core/blob/1.0.5/src/Task.elm)).
- **What users report.** Elm's article [Compiler errors for humans](https://elm-lang.org/news/compiler-errors-for-humans) could not be read (the page is rendered by script), so nothing is quoted from it. No source was found for user sentiment about wrapping failures with `mapError`. Nothing is claimed.

### What the prior art bears on

- **Rule 1** is Elm's rule and ZIO's Scala 2 advice.
- **Rule 2** is Rust's rule. Rust requires the annotation that Pynkie would only recommend.
- **Rule 3** is OCaml's polymorphic variants and PureScript's variant rows. The error-message complaints found are all about this family, and the PureScript ones are about exactly the three things the message rules above forbid: long rows printed whole, differences left for the reader to find, and compiler-invented names.
- **Rule 4** is the shape of Effect for TypeScript and ZIO. Both merge by subtyping, which Pynkie does not have, so neither is evidence that merging by row unification reads as well.

## Differences per rule

| | 1. Declared sum type | 2. Type-class conversion | 3. Open rows | 4. Three-parameter `Effect` |
|---|---|---|---|---|
| What the user declares | One failure type per module | One failure type per module, plus `derive From` | Nothing (or one `failure` line per case in the variant) | Nothing for failures; a record type per service |
| What a step looks like (Middle) | `Effect.mapError(File.read(path), File)?` | `File.read(path)?` | `File.read(path)?` | `File.read(path)?` |
| What a step looks like (Far) | `text <- File.read path \|> Effect.mapError File;` | `text <- File.read path;` | `text <- File.read path;` | `text <- File.read path;` |
| Hover on program (a) | A declared name | A declared name; a list of `From` constraints if unannotated | Three cases and an open part | Three cases, an open part, and a record of services |
| Hover grows with the program | No | No | Yes, one case per reachable failure | Yes, cases and services |
| Annotations | Needed where a declared type is wanted, in practice every function | Optional in principle, needed in practice | None | None |
| Handling one case narrows the type | No | No | Yes | Yes |
| Program (c): a "not found" as seen by the caller | `ConfigFailed(File(NotFound(path)))` | `ConfigFailed(File(NotFound(path)))` | `NotFound(path)` | `NotFound(path)` |
| A library adds a failure case | Every exhaustive `match` on that type stops compiling | The same | Only code that closed the row stops compiling | The same as 3 |
| A misspelt case in a handler | Unknown name, refused | Unknown name, refused | Accepted silently with a rest arm; a warning with `handle`; refused with declared cases | The same as 3 |
| Two modules name a case alike | No clash; cases belong to their types | No clash | Clash, unless cases are declared or rows allow duplicates | The same as 3 |
| Program (d): substituting a service | Rewrite the function to take a record | Rewrite the function to take a record | Rewrite the function to take a record | `provide` with a different record; function unchanged |
| Program (e): child failure reaching the parent | Converted before `fork` | Converted by a step; which step is left to inference | Merged | Merged, and the child's services appear in the parent's type |
| "Cannot fail" sequenced into a failing block | Needs a rule for `Never` | `From<Never, T>` | The empty open row; no rule | The same as 3 |
| Sequencing sugar stays general (ADR 0003) | Yes | No, or the general class gains a conversion | Yes | Yes |
| New in the type system | Nothing | Nothing; deriving must write `From` | Rows of tagged cases; removing a case from a row | Rule 3, plus removing fields from the needed services |
| New language forms | None | None | A rest arm in `match`, or `handle`, or both; widening if annotations are closed | The same, plus `provide`, and widening for service records |
| Where a higher-rank annotation is needed | Nowhere new | Nowhere new | A parameter that is an effect handled in one place and used unhandled in another; the annotation must list every case the argument has | The same, and for an effect provided in one place and not in another; it must list every service |
| Evidence that inference works | Ordinary inference | Ordinary inference with constraints | Programs (a) to (e), annotations, the rest arm and declared cases run through a checker and give the rows shown; soundness not proved | The same, for services, record services and generic sequencing, in both parameter orders; type classes proper not built |
| Decision records amended | None (ADR 0002 gains a sentence) | ADR 0003, the sequencing consequence | ADR 0003, declared sum types; glossary | ADR 0002 and the glossary's `Effect`; ADR 0003 as rule 3; ADR 0005 on foreign declarations |
| Distinctive error messages | "Failure types differ" | "No conversion", "Failure type not decided" | "Unhandled failure", "Failure cases differ", "One name, two failure cases", "One effect, two sets of failures" | Rule 3's, plus "Missing service", "Service does not fit", "Cannot tell which services are provided" |
| Message quality depends on | Ordinary type mismatch and exhaustiveness | Reporting a missing instance as a missing conversion | Tracking which step each case came from; printing rows as tables | The same as 3, for services too |
| Closest prior art | Elm; ZIO on Scala 2 | Rust | OCaml polymorphic variants; PureScript variant rows | Effect for TypeScript; ZIO |
| Reported pain in that prior art | None sourced | Losing context on conversion (Rust project group) | Row error messages (PureScript issue and survey); complex inferred types and silent typos (OCaml manual, Real World OCaml) | Not sourced for row-based merging; both precedents merge by subtyping |

## What could not be illustrated without an open decision

**About failures (the ticket itself)**

- **Closed and open rows** (rules 3 and 4). Whether a row written in an annotation is closed, and if so how it is sequenced with a different one. The programs avoid the question by having no annotations; the "Failure cases differ" message assumes annotations are closed. The checker run shows both readings can be made to work, so this is a choice and not an obstacle.
- **Helpers that take an effect and both deal with it and pass it on** (rules 3 and 4). They work only for a fixed list of cases or services. Whether that is acceptable, or needs a further type-system feature, is not shown.
- **Declared or undeclared cases** (rules 3 and 4). The programs use undeclared cases; the variant with a `failure` declaration is shown once and not carried through.
- **One case name with two contents** (rules 3 and 4). Shown as an error. Koka's duplicate labels and declared cases are two other answers.
- **How "cannot fail" is typed** (every rule). `Never`, a failure type left open, or an empty row. The syntax prototype writes `Effect<Unit, Never>` and sequences it into a failing block, which only some of these allow.
- **What `main` may fail with, and how a failure that reaches the runtime is printed.** Under rules 3 and 4 this needs printing for a row of cases, which meets the undecided rule for instances on undeclared records (syntax prototype, program (i)).
- **Where rows of cases are allowed** (rules 3 and 4): only in the failure position of `Effect`, or anywhere a type can go.
- **A pure step that can fail inside an `Effect` block.** `Config.parse` is written as an effect here. Whether a result type sequences into an `Effect` block, and by which of these four rules its own failures combine, is not shown.
- **Whether `From` conversion applies to other sequenced types** (rule 2), such as the optional type.

**About services (rule 4)**

- **When the "service never used" warning applies.** It fired at `main` in the checker run, where the platform offers more than the program uses.
- **Which position of a type is open for sequencing.** Generic sequencing over `Effect` works in the checker run in Middle's order and in Far's, given a rule for which parameter is the produced value. Where that rule lives (the type, the instance), how each syntax spells it, and what happens when one type has instances over two different positions, are not decided.
- **Widening.** Where it is written, whether the compiler inserts it, and whether service functions are instead given open rows through a type parameter.
- **What `main` receives and from where.** `Platform.services` is a placeholder.
- **Parameter order.** Middle `Effect<A, Err, Env>` here; proposal B writes `Effect<Env, Err, A>`; Far is forced to put the value last.
- **How a service is defined and how its functions' failure rows stay open.** `FileSystem` is written with closed rows and one widening in the library.
- **What a foreign declaration says about services** (ADR 0005).
- **Whether rules 1 to 3 would get a blessed way to pass services at all.** Program (d) uses a plain record argument under those rules. A type class per service is the other known route and is not shown.

**About concurrency and cleanup (program (e))**

- **The whole task vocabulary.** `Effect.fork`, `Effect.join` and `Effect.ensuring` are placeholders. No decision record covers child tasks, scopes, cancellation or when a finalizer runs.
- **Whether cleanup may fail**, and if so how its failures combine with the failure that triggered it. `TempDir.remove` is written as unable to fail.
- **Crashes.** ADR 0002 leaves crashes untracked. Whether a crash in a child runs the parent's cleanup, and whether it is a second channel beside typed failure, is not shown.
- **Whether a child may be given different services from its parent** (rule 4).

**About presentation**

- **Far's braces and separators.** ADR 0004 fixes that Far has them and not how they are spelt.
- **Row notation in both syntaxes**, the `..rest` arm, and how the open part of a row is shown on hover. All invented here.
- **The spelling of `handle` and `provide`**, whether `handle` and the rest arm both exist or only one (the checker run shows either is enough), and how a higher-rank annotation is written in Middle for a value that is not a function.
- **File extensions**, so messages name a module and a line.
- **The test vocabulary.** `Test.effect` and `Test.equal` are placeholders.
- **Hover length.** Whether long rows are abbreviated, folded behind an alias, or shown whole is a tooling decision that would change how rules 3 and 4 feel more than anything in this file.
