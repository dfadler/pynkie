# Agent view experiment

**Throwaway experiment** for [issue 70](https://github.com/dfadler/pynkie/issues/70): does an agent view change what agents get wrong?

It reruns the [agent guide experiment](../agent-guide-experiment/README.md) behind ADR 0007 with one extra arm. In the `base` arm an agent writes five programs from a one-page guide. In the `view` arm the guide's code samples are shown in a candidate agent view ([ADR 0020](../../adr/0020-a-syntax-is-a-view-and-users-can-define-views.md)), with derived information written beside the code. No compiler exists. The annotations were written by hand and the outputs are read by hand.

Sixteen runs: two arms, two syntaxes, the guide with and without `rules.md`, two models, one run each.

- `guides/paren.md`, `guides/curry.md`: the round-two guides, rewritten to the current syntax.
- `agent-view/paren.md`, `agent-view/curry.md`: the same guides with every code sample annotated.
- `rules.md`: the "what Pynkie does not have" section, unchanged. A `rules` run has it after the guide.
- `tasks.md`: the five tasks, unchanged. They are prose and hold no code, so both arms get the same text. The code an agent reads is all in the guide.
- `prompts/<arm>-<syntax>-<plain|rules>-<model>.md`: the full text given to one run: the guide, `rules.md` in a `rules` run, the tasks, and the closing instruction. The `fable` and `haiku` files of a cell are the same text.
- `runs.txt`: one line per run: prompt file, output file, model.
- `out/`: what each run wrote. Not there until the runs are done.

The closing instruction is not recorded in the earlier experiment. Its README says each agent was told to read only its guide and the tasks and to mark anything the guide did not cover with a comment starting `GUESS`. The prompts say that, in those words.

## What changed in the guides

- **ADR 0008:** the line-end rule; `Effect` written value, failures, services.
- **ADR 0014:** a service is a declaration and is called through its name. `File.read` is `FileSystem.read`, and the library's effects name their service.
- **ADR 0017:** `//` comments in Curry; one lambda form, `n -> e`; `do { }` for a pure block; `match` in Curry; a new type lists its cases in braces with named fields; `type Point = { }` in Curry; failure cases declared with `failure`; a line ending in `=` continues and `{` does not suspend line ends.
- **ADR 0018:** types are the same text in both syntaxes. Curry writes `List<Int>` and `(Float, Float) -> Float`. An effect with no parameters is a value, so `loadName` is no longer a function. Sets of failure cases and services are bracketed lists.
- **ADR 0021:** `List.head` is `List.first`; `Option.toResult` names the failure of an absent value; `Result` is listed as a type.
- **ADR 0022:** a `Result` step is written bare in an `Effect` block and an `Option` step is not. `Effect.fromResult` is in the library table.
- **ADR 0026:** `if (c) a else b`; local definitions in a block (`let` in Paren, a bare equation in Curry); a list literal; the `Unit` value.
- **ADR 0027:** `class Describe<a> extends Debug<a>`; a trailing `where`; members and instance bodies in each syntax's own form; no `<T>` list on a generic function.
- **ADR 0029:** `Show` is split. `Debug` is derived and `ToString` is what `${ }` uses. `Int.rem` is `%`. `Effect.mapError` is `mapFailure`. The operators are listed, and `+` joins strings and lists. `String.upper` is gone, because case mapping is left out of the first library, so `shout` adds `"!"`.
- **ADR 0006, 0010:** one sentence says a block's failure cases and services are those of its steps together. The round-two guides left failure sets and services out.

## The annotation form

[Issue 69](https://github.com/dfadler/pynkie/issues/69) did not settle how an annotation is marked. It says only that a view declares its marks. This experiment uses a line comment that begins `//:`, on its own line, describing the nearest line of code above it. Both syntaxes use the same marker and the same annotation text.

```text
  name <- loadName
  //: name : String
  //: step : Effect<String, [NoHome, Unreadable], FileSystem> = value String | failure cases NoHome, Unreadable | services FileSystem
```

What is annotated:

- **A definition whose type is not written in the source:** its inferred type.
- **An `Effect` definition:** the effect written out as value, failure cases and services.
- **Each step of an effect block:** the name it binds and the step's own type (ADR 0010's hover rule), written out when it is an `Effect`.
- **The start of an effect block:** the failure cases and services in scope there.

A definition whose type is fully written gets no type annotation. Lambdas, patterns and pipeline stages are not annotated.

## Guesses in the guides

Forms the guides need that no ADR fixes. Each keeps the round-two spelling unless noted.

- `Env.get("HOME")` returns an `Option` and needs no service. ADR 0014 puts the environment in the command-line platform's start record and names no fields.
- `main` is a value, not a function of the start record, and `Process.args` is an effect. `Process` and `Console` are written as services, which is new.
- `Effect<Unit, [], Console>`: an empty list for "no failure cases" when a service follows. ADR 0018 does not show it.
- `FileSystem.read` fails with `IoError`, which has a `message` field read as `e.message`. ADR 0014 gives only the call.
- `mapFailure(f, effect)` on an `Effect`, called unqualified, with `f` returning a declared failure case. ADRs 0010 and 0029 name the class and its member, not this use.
- Deriving: `derive Eq, Ord, Debug for Colour` in Paren and `deriving (Eq, Ord, Debug)` after the type in Curry. ADRs 0027 and 0029 leave deriving syntax open.
- `debug(x)` and `toString(x)` called unqualified and returning a `String`. ADR 0029 names the members and leaves signatures open.
- `Float.pi` and `Float.sqrt`. Neither is in ADR 0029's list of names.
- `Map<k, v>` and `Map.get`. ADR 0021 leaves maps out of the first library. Task 4 needs one.
- `Option.toResult(failure, option)` and `Effect.fromOption(failure, option)`: the argument order follows data-last. Signatures are open.
- Where `where` sits when a Paren function has a body: before the `=`. In Curry it is on the signature line.
- A sum type's cases on separate lines, each ending in a comma. ADR 0017 shows them on one line.
- A Curry case field is `Flashing (perMinute : Int)`, after ADR 0017's `failure NotFound (path : String)`. A case with two fields is not shown anywhere.
- How a failure is raised, how one is handled, and what `main` may end in are left out, as in round two.
- No import lines. `FileSystem`, `Console`, `Process`, `Env` and `Map` are not in ADR 0029's twelve modules in scope.

## Unsure annotations

- **`limit`, `answer`, `inc`, `isEven` as `Int`.** ADR 0012 makes a literal polymorphic, defaulting to `Int`. A checker might instead infer `isEven : a -> Bool where Divisible<a>, Eq<a>`. No ADR says which.
- **`origin : { x: Float, y: Float }`.** The tool might print `Point`. The fields are `Float` only by the default for a literal with a point.
- **"In scope".** Read as the failure cases a step at that point may end in, and the services it may use, without changing the block's written type. This follows ADR 0007's hole report. The other reading is every declared name visible there. An annotation in ADR 0006 is open, so under a strict reading anything is allowed.
- **The `mapFailure` step as `Effect<String, Unreadable, FileSystem>`.** It rests on the guess above about `mapFailure`.
- **`pure(...)` as `Effect<String>`.** `pure` is generic over the sequencing class. The annotation shows it at the block's type.
- **`describe : Option<a> -> String`** leaves out the instance's `where Describe<a>`.

## Results

Filled in after the runs.
