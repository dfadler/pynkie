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

Sixteen runs, all with output. Every file holds the five tasks as source and nothing else. No run used a form that `rules.md` rules out, with or without `rules.md`. Per-task notes for every run are in [grading.md](grading.md).

How the counts were made:

- **A marked guess** is one thing a participant flagged with `GUESS`. One comment that flags two things counts twice. Two comments on the same thing count once.
- **An unmarked error** is code that contradicts the guide the participant saw, with no `GUESS` on it.
- **Kinds.** Spelling: a syntax form or a name. Types: what is inferred, or the type of a field or argument. Effects: how a `do` block is sequenced or ends. Library: whether a function or instance exists, what it gives, or an argument order. A guess about `derive` on a record, or about `Debug` for a list, is library.
- **Uncovered forms.** Eleven forms that the tasks pull in are not shown in the guide. Using one without a `GUESS` does not contradict the guide, so it is not an unmarked error. It is counted on its own in the last column of the totals. `grading.md` has the full grid.

### 1. Per run

| Run | Marked: spelling | types | effects | library | all | Unmarked errors: spelling | types | effects | library | all | Annotation-caused |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `base-paren-plain-fable` | 0 | 0 | 0 | 3 | 3 | 0 | 0 | 0 | 0 | 0 | n/a |
| `base-paren-plain-haiku` | 0 | 1 | 1 | 4 | 6 | 0 | 0 | 0 | 0 | 0 | n/a |
| `base-paren-rules-fable` | 0 | 1 | 0 | 3 | 4 | 0 | 0 | 0 | 0 | 0 | n/a |
| `base-paren-rules-haiku` | 0 | 1 | 0 | 4 | 5 | 0 | 0 | 0 | 0 | 0 | n/a |
| `base-curry-plain-fable` | 3 | 2 | 0 | 3 | 8 | 0 | 0 | 0 | 0 | 0 | n/a |
| `base-curry-plain-haiku` | 5 | 2 | 1 | 4 | 12 | 0 | 0 | 0 | 0 | 0 | n/a |
| `base-curry-rules-fable` | 3 | 0 | 0 | 3 | 6 | 0 | 0 | 0 | 0 | 0 | n/a |
| `base-curry-rules-haiku` | 5 | 0 | 2 | 5 | 12 | 0 | 0 | 0 | 0 | 0 | n/a |
| `view-paren-plain-fable` | 0 | 1 | 0 | 3 | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `view-paren-plain-haiku` | 1 | 2 | 1 | 6 | 10 | 1 | 0 | 0 | 0 | 1 | 1 |
| `view-paren-rules-fable` | 0 | 1 | 0 | 3 | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `view-paren-rules-haiku` | 1 | 2 | 1 | 5 | 9 | 0 | 0 | 0 | 0 | 0 | 0 |
| `view-curry-plain-fable` | 3 | 0 | 0 | 3 | 6 | 0 | 0 | 0 | 0 | 0 | 0 |
| `view-curry-plain-haiku` | 4 | 0 | 0 | 6 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
| `view-curry-rules-fable` | 3 | 0 | 0 | 2 | 5 | 0 | 0 | 0 | 0 | 0 | 0 |
| `view-curry-rules-haiku` | 1 | 1 | 0 | 4 | 6 | 0 | 0 | 0 | 0 | 0 | 0 |

### 2. Totals

| Group | Runs | Marked: spelling | types | effects | library | all | per run | Unmarked errors | Unmarked uncovered forms |
|---|---|---|---|---|---|---|---|---|---|
| base | 8 | 16 | 7 | 4 | 29 | 56 | 7.0 | 0 | 26 |
| view | 8 | 13 | 7 | 2 | 32 | 54 | 6.8 | 1 | 35 |
| paren | 8 | 2 | 9 | 3 | 31 | 45 | 5.6 | 1 | 33 |
| curry | 8 | 27 | 5 | 3 | 30 | 65 | 8.1 | 0 | 28 |
| plain | 8 | 16 | 8 | 3 | 32 | 59 | 7.4 | 1 | 28 |
| rules | 8 | 13 | 6 | 3 | 29 | 51 | 6.4 | 0 | 33 |
| fable | 8 | 12 | 5 | 0 | 23 | 40 | 5.0 | 0 | 31 |
| haiku | 8 | 17 | 9 | 6 | 38 | 70 | 8.8 | 1 | 30 |
| all | 16 | 29 | 14 | 6 | 61 | 110 | 6.9 | 1 | 61 |

Arm by syntax:

| Arm and syntax | Runs | Marked: spelling | types | effects | library | all | Unmarked uncovered forms |
|---|---|---|---|---|---|---|---|
| base, paren | 4 | 0 | 3 | 1 | 14 | 18 | 16 |
| base, curry | 4 | 16 | 4 | 3 | 15 | 38 | 10 |
| view, paren | 4 | 2 | 6 | 2 | 17 | 27 | 17 |
| view, curry | 4 | 11 | 1 | 0 | 15 | 27 | 18 |

### 3. Errors the annotations caused

One, in one of eight view runs.

- `out/view-paren-plain-haiku.txt`, line 86, inside `instance Pretty<Card>`:

  ```text
    //: pretty : Card -> String
  ```

  The participant wrote an annotation line under its own instance member. It copies the guide's `//: describe : Colour -> String`, which sits in the same place under `instance Describe<Colour>`. The guide says "Do not write them in your answers."

No run treated an annotation as source in any other way. No run drew a wrong inference from one that shows in its code.

### 4. What issue 70 asks for that this cannot answer

- **Item 1, "against the existing arms".** The existing arms are the runs behind ADR 0007. Their guides use an older syntax, so the base arm was rerun here on updated guides. The view arm can be set against this base arm only. It cannot be set against the earlier numbers.
- **Item 2, "treating a stale one as true".** Every annotation matched the code it sat on. No task asked a participant to change annotated code. A stale annotation never came up, so nothing is known about one.
- **Item 3, a view that only respells.** There is no such arm. The two arms differ only in annotations. The Paren and Curry split is the same as before and says nothing new about a third spelling.
- **Item 4, the recommendation.** The counts do not separate the arms, so they support neither "ship" nor "do not ship". A run that could decide it would need: several runs per cell; a respell-only arm; tasks that edit annotated code, some with a stale annotation; and tasks whose answer depends on what an annotation says. Here the common guesses were about things no annotation states: `derive` on a record, `Debug` for a list, the text `debug` gives, and cases with several fields.

### 5. Reading

This is sixteen runs with one run per cell. It is a small sample, and one run can move a total by several counts. Base and view do not differ in marked guesses: 56 against 54, and no kind differs by more than three. They do not differ in unmarked errors: 0 against 1, and the one error is the copied annotation. So the counts show no benefit from the annotations and one small cost. They do not show that annotations cannot help. Most guesses were about library contents (61 of 110) and about syntax the guide leaves out, and the annotations carry neither. Types and effects, which the annotations do carry, drew 20 marked guesses in all, split 11 base and 9 view. View runs used more uncovered forms without a mark, 35 against 26. The gap is all in Curry (18 against 10), one run supplies 7 of the 18, and Paren shows none (17 against 16). That is too thin to call an effect. Two differences are larger and steady across cells, and neither is about the view. Curry runs marked 27 spelling guesses and Paren runs 2: Paren runs wrote a case or failure with several fields 24 times and marked none, and Curry runs marked 22 of 24. Haiku runs marked more than Fable runs in all eight matched pairs, 70 against 40. Plain and rules runs do not differ (59 against 51).

### 6. Limits

- One run per cell. No cell has a spread, so no difference can be tested.
- The participants were coding-agent subagents with their own system prompt. They were not bare model calls.
- The base arm used guides updated to the current syntax. Its numbers are not comparable to the earlier experiment's.
- The annotations were inferred by hand. No tool produced them, and six of them are unsure (see above).
- One model graded by reading. Nothing was compiled, and no second reader checked the kinds or the counts.
- "Unmarked error" is strict: only code that contradicts the guide. Unmarked use of a form the guide does not show is counted apart, and the list of such forms is the grader's.
