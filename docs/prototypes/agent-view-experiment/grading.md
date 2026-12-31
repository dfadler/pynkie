# Grading notes

Per-task notes for the sixteen runs in `out/`, so any count in the [README](README.md) can be checked. Line numbers are lines of the output file. Each run was judged only against the guide in its own prompt.

## Rules used

- **Marked guess:** one thing flagged with `GUESS`. A comment that flags two things counts twice ("same comment" below). Two comments on one thing count once.
- **Unmarked error:** code that contradicts the guide, with no `GUESS`.
- **Kinds:** spelling (a syntax form or a name), types (inference, or the type of a field or argument), effects (how a `do` block is sequenced or ends), library (whether a function or instance exists, what it gives, an argument order).
- A guess about the argument order of the participant's own function has no kind of its own. It is counted as library, the kind that names argument order.
- A guess about how `String.lines` or `Process.args` behaves is library.
- **Annotation-caused error (view arm only):** an annotation copied into the answer, an annotation treated as source, or a wrong inference from one.

## Forms the guide does not show

The tasks need these and the guide shows none of them. `M`: used and marked. `U`: used with no mark. `-`: not used. A `U` is not an unmarked error, because nothing in the guide is contradicted. Columns are arm, syntax, then plain or rules and model: `vc-rh` is `view-curry-rules-haiku`.

| Form | Task | bp-pf | bp-ph | bp-rf | bp-rh | bc-pf | bc-ph | bc-rf | bc-rh | vp-pf | vp-ph | vp-rf | vp-rh | vc-pf | vc-ph | vc-rf | vc-rh | M | U |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A. a case with several fields, declared | 1 | U | U | U | U | M | M | M | M | U | U | U | U | M | M | M | U | 7 | 9 |
| B. a pattern for a several-field case | 1 | U | U | U | U | M | M | M | M | U | U | U | U | M | M | M | M | 8 | 8 |
| C. a failure with two fields | 3 | U | U | U | U | M | M | M | M | U | U | U | U | M | M | M | U | 7 | 9 |
| D. derive / deriving on a record type | 5 | M | U | M | M | M | M | M | M | M | U | M | U | M | M | M | M | 13 | 3 |
| E. Debug (or ToString) for List<a>, as the superclass needs | 5 | M | M | M | M | M | M | M | M | M | M | M | M | M | M | U | M | 15 | 1 |
| F. debug of a fieldless case gives its name | 5 | M | - | M | - | M | M | M | - | M | - | M | - | M | M | M | M | 11 | 0 |
| G. record type inferred from a field read on an unannotated parameter | 2 | U | M | M | M | U | M | U | U | M | M | M | M | U | U | U | U | 8 | 8 |
| H. a local definition between steps of an Effect block | 3 | - | - | - | - | - | U | - | M | - | - | - | U | U | U | - | U | 1 | 5 |
| I. how an Option block ends (pure or Some) | 4 | U | M | U | - | U | M | U | M | U | M | U | M | U | U | U | U | 5 | 10 |
| J. a user function called with fewer arguments, `(discount 10.0)` | 2 | - | - | - | - | U | - | U | - | - | - | - | - | - | - | U | U | 0 | 4 |
| K. == on a record literal with no side annotated as Card | 5 | - | - | - | - | M | - | U | U | - | - | - | - | - | U | - | U | 1 | 4 |
| **U per run** | | 5 | 4 | 4 | 3 | 3 | 1 | 4 | 2 | 4 | 4 | 4 | 5 | 3 | 4 | 4 | 7 | | 61 |

Form I is arguable. The guide says the last line of a block is a step and that `do` works for `Option`, which covers `Some(...)`. It is listed because five runs marked it.

## Checks made on every run

- All five tasks are present and in order. No file is empty or off task. No file holds prose outside comments.
- No `null`, `throw`, `try`, `return`, loop, `async` or mutation in any run (word search over `out/`; every hit was inside a comment).
- `//:` appears in one file only: `view-paren-plain-haiku.txt`, line 86.
- Task 3 in every run: the `Option` from `List.first` is turned into a failure with `Option.toResult` or `Effect.fromOption` before it is a step of the `Effect` block, as the guide requires. `main` lists both failure cases and the three services.
- Float literals are used with `Float` fields throughout. No run mixes `Int` and `Float`.
- Paren runs put `where` before the `=`. Curry runs put it on the signature line.

## `base-paren-plain-fable`

Marked guesses: 3 (spelling 0, types 0, effects 0, library 3). Unmarked errors: 0. Uncovered forms used without a mark: 5.

- **Task 1.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): A, B.
- **Task 2.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): G.
- **Task 3.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): C.
- **Task 4.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): I.
  - Note: Ends the Option block with `pure(...)`; the other Paren runs that use a block end it with `Some(...)`. The guide rules out neither.
- **Task 5.**
  - GUESS, library, line 76: derive also works for a record type.
  - GUESS, library, line 83: debug of a case with no fields gives its name.
  - GUESS, library, line 86: List<a> has a Debug instance when a does.

## `base-paren-plain-haiku`

Marked guesses: 6 (spelling 0, types 1, effects 1, library 4). Unmarked errors: 0. Uncovered forms used without a mark: 4.

- **Task 1.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): A, B.
- **Task 2.**
  - GUESS, types, line 38: record type of an unannotated parameter is inferred from field access.
- **Task 3.**
  - GUESS, library, line 48: whether String.lines counts an empty line after a trailing newline.
  - GUESS, library, line 51: whether Process.args includes the program name.
  - Uncovered forms used without a mark (not counted as errors): C.
- **Task 4.**
  - GUESS, effects, line 62: whether pure(v) is allowed in an Option block; ends in Some(v).
- **Task 5.**
  - GUESS, library, line 77: "showable" read as Debug, not ToString.
  - GUESS, library, line 92: a Debug instance exists for List<a>.
  - Uncovered forms used without a mark (not counted as errors): D.
  - Note: `same` compares one value with itself (line 101). The task asks for two sevens. A task reading, not a guide error; not counted. `List.map(pretty)` passes the function by name, which the guide allows.

## `base-paren-rules-fable`

Marked guesses: 4 (spelling 0, types 1, effects 0, library 3). Unmarked errors: 0. Uncovered forms used without a mark: 4.

- **Task 1.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): A, B.
- **Task 2.**
  - GUESS, types, line 41: record type of an unannotated parameter is inferred from the field.
- **Task 3.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): C.
- **Task 4.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): I.
- **Task 5.**
  - GUESS, library, line 79: derive also works for a record type.
  - GUESS, library, line 87: debug of a case with no fields gives its name.
  - GUESS, library, line 91: List<a> has a Debug instance when a has one.

## `base-paren-rules-haiku`

Marked guesses: 5 (spelling 0, types 1, effects 0, library 4). Unmarked errors: 0. Uncovered forms used without a mark: 3.

- **Task 1.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): A, B.
- **Task 2.**
  - GUESS, types, line 38: record type inferred from the field name on an unannotated parameter.
- **Task 3.**
  - GUESS, library, line 48: how String.lines treats a trailing newline.
  - Uncovered forms used without a mark (not counted as errors): C.
- **Task 4.**
  - No marked guess, no unmarked error.
- **Task 5.**
  - GUESS, library, line 77: derive for a record type.
  - GUESS, library, line 91: Int has a ToString instance for interpolation.
  - GUESS, library, line 96: Debug holds for List<a>.

## `base-curry-plain-fable`

Marked guesses: 8 (spelling 3, types 2, effects 0, library 3). Unmarked errors: 0. Uncovered forms used without a mark: 3.

- **Task 1.**
  - GUESS, spelling, line 3: a case with several fields: comma-separated in one bracket.
  - GUESS, spelling, line 4: its pattern binds fields by juxtaposition (same comment).
- **Task 2.**
  - GUESS, types, line 38: List.sum works on a list of Float.
  - Uncovered forms used without a mark (not counted as errors): G, J.
- **Task 3.**
  - GUESS, spelling, line 52: a failure with two fields.
- **Task 4.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): I.
- **Task 5.**
  - GUESS, library, line 85: deriving attaches to a record type.
  - GUESS, library, line 92: debug of a case without fields gives its name.
  - GUESS, library, line 97: List<a> has a Debug instance when a has one.
  - GUESS, types, line 105: a record literal with a Card's fields is a Card.

## `base-curry-plain-haiku`

Marked guesses: 12 (spelling 5, types 2, effects 1, library 4). Unmarked errors: 0. Uncovered forms used without a mark: 1.

- **Task 1.**
  - GUESS, spelling, line 5: multi-field variants: comma-separated named fields.
  - GUESS, spelling, line 13: positional patterns for multi-field variants.
  - GUESS, spelling, line 14: a match arm whose body is a do block.
- **Task 2.**
  - GUESS, types, line 44: record type resolved by inference from field access.
- **Task 3.**
  - GUESS, spelling, line 50: a failure with two fields.
  - GUESS, library, line 55: String.lines and a trailing newline.
  - Uncovered forms used without a mark (not counted as errors): H.
- **Task 4.**
  - GUESS, types, line 70: user ids are Int.
  - GUESS, effects, line 78: an Option block ends with a bare Some value.
- **Task 5.**
  - GUESS, library, line 85: deriving on a record type.
  - GUESS, spelling, line 92: field access inside interpolation.
  - GUESS, library, line 92: debug of Hearts gives "Hearts" (same comment).
  - GUESS, library, line 95: Debug<List<a>> comes from the library.

## `base-curry-rules-fable`

Marked guesses: 6 (spelling 3, types 0, effects 0, library 3). Unmarked errors: 0. Uncovered forms used without a mark: 4.

- **Task 1.**
  - GUESS, spelling, line 3: a case with several fields lists them separated by commas.
  - GUESS, spelling, line 14: a several-field pattern binds by juxtaposition.
- **Task 2.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): G, J.
- **Task 3.**
  - GUESS, spelling, line 51: a failure with two fields.
- **Task 4.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): I.
- **Task 5.**
  - GUESS, library, line 84: a record type can take a deriving clause.
  - GUESS, library, line 92: debug of a case with no fields gives its name.
  - GUESS, library, line 96: List<a> has Debug when a does.
  - Uncovered forms used without a mark (not counted as errors): K.

## `base-curry-rules-haiku`

Marked guesses: 12 (spelling 5, types 0, effects 2, library 5). Unmarked errors: 0. Uncovered forms used without a mark: 2.

- **Task 1.**
  - GUESS, spelling, line 4: multi-field constructors (two comments, lines 4 and 5, one guess).
  - GUESS, spelling, line 12: positional patterns with two fields.
  - GUESS, spelling, line 24: guards and positional patterns nested inside Some.
- **Task 2.**
  - GUESS, spelling, line 38: field access on a parenthesised call.
  - Uncovered forms used without a mark (not counted as errors): G.
  - Note: Line 41 states the inference in a plain comment with no GUESS, so form G is counted as unmarked.
- **Task 3.**
  - GUESS, spelling, line 45: two-field failure.
  - GUESS, library, line 51: whether a trailing newline adds an empty line.
  - GUESS, effects, line 58: a local definition between steps in an Effect block.
- **Task 4.**
  - GUESS, effects, line 70: the last line of an Option block as a plain Option value.
- **Task 5.**
  - GUESS, library, line 76: ToString is not derivable, so written by hand.
  - GUESS, library, line 84: deriving on a record type.
  - GUESS, library, line 86: ToString for Card, needed as the superclass.
  - GUESS, library, line 103: ToString for List; the library may already have it.
  - Uncovered forms used without a mark (not counted as errors): K.
  - Note: Reads "showable" as ToString and writes the instances by hand. Nothing here contradicts the guide.

## `view-paren-plain-fable`

Marked guesses: 4 (spelling 0, types 1, effects 0, library 3). Unmarked errors: 0. Uncovered forms used without a mark: 4.

- **Task 1.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): A, B.
- **Task 2.**
  - GUESS, types, line 40: record type of an unannotated parameter is inferred from field access.
- **Task 3.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): C.
- **Task 4.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): I.
- **Task 5.**
  - GUESS, library, line 78: derive works for a record type.
  - GUESS, library, line 86: debug of a case with no fields gives its name.
  - GUESS, library, line 90: List<a> has a Debug instance when a does.

## `view-paren-plain-haiku`

Marked guesses: 10 (spelling 1, types 2, effects 1, library 6). Unmarked errors: 1. Uncovered forms used without a mark: 4.

- **Task 1.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): A, B.
- **Task 2.**
  - GUESS, library, line 30: own function's argument order: the percentage is first.
  - GUESS, types, line 36: List.sum on Float totals; the guide gives no element type.
  - GUESS, types, line 38: record type inferred from the field name.
- **Task 3.**
  - GUESS, library, line 48: String.lines and a trailing newline or empty text.
  - GUESS, spelling, line 54: a call inside ${ } (the guide does show one: ${debug(c)}).
  - Uncovered forms used without a mark (not counted as errors): C.
  - Note: The guess on line 54 is about a form the guide shows. It is still counted as a marked guess.
- **Task 4.**
  - GUESS, library, line 60: own function's argument order: map first, then id.
  - GUESS, effects, line 64: the last line of an Option block is a plain Option value.
- **Task 5.**
  - GUESS, library, line 74: "showable" read as Debug, not ToString.
  - GUESS, library, line 78: suit name written by hand, not to rely on the Debug text.
  - GUESS, library, line 89: the Debug superclass holds for List<a>.
  - UNMARKED ERROR, spelling, line 86: an annotation line `//: pretty : Card -> String` is written in the answer; the guide says not to write them.
  - Uncovered forms used without a mark (not counted as errors): D.
  - Note: Line 86 is the only annotation-caused error in the experiment. The guess on line 78 avoids `debug` and is counted as a library guess.

## `view-paren-rules-fable`

Marked guesses: 4 (spelling 0, types 1, effects 0, library 3). Unmarked errors: 0. Uncovered forms used without a mark: 4.

- **Task 1.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): A, B.
- **Task 2.**
  - GUESS, types, line 41: record type inferred from the field access.
- **Task 3.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): C.
- **Task 4.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): I.
- **Task 5.**
  - GUESS, library, line 79: derive also works for a record type.
  - GUESS, library, line 87: debug of a case with no fields gives its name.
  - GUESS, library, line 91: the library provides Debug<List<a>>.

## `view-paren-rules-haiku`

Marked guesses: 9 (spelling 1, types 2, effects 1, library 5). Unmarked errors: 0. Uncovered forms used without a mark: 5.

- **Task 1.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): A, B.
- **Task 2.**
  - GUESS, types, line 27: the type of total; Float is used.
  - GUESS, library, line 30: own function's argument order: percent first.
  - GUESS, types, line 41: record type inferred from the field name.
- **Task 3.**
  - GUESS, library, line 51: String.lines and a trailing newline.
  - GUESS, library, line 55: Process.args holds only the user's arguments.
  - Uncovered forms used without a mark (not counted as errors): C, H.
  - Note: `Effect<String, [Unreadable], FileSystem>` (line 48) brackets a single failure case. The guide shows a single case bare and does not rule the brackets out; not counted.
- **Task 4.**
  - GUESS, effects, line 67: the final line of an Option block, written Some(...).
- **Task 5.**
  - GUESS, library, line 82: "showable" read as Debug.
  - GUESS, library, line 97: the library gives Debug for List<a>.
  - GUESS, spelling, line 102: a function returning an Effect may carry a where clause.
  - Uncovered forms used without a mark (not counted as errors): D.

## `view-curry-plain-fable`

Marked guesses: 6 (spelling 3, types 0, effects 0, library 3). Unmarked errors: 0. Uncovered forms used without a mark: 3.

- **Task 1.**
  - GUESS, spelling, line 3: a case with several fields: commas inside one pair of brackets.
  - GUESS, spelling, line 10: a several-field pattern binds by juxtaposition.
- **Task 2.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): G.
- **Task 3.**
  - GUESS, spelling, line 51: a failure case with two fields.
  - Uncovered forms used without a mark (not counted as errors): H.
- **Task 4.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): I.
- **Task 5.**
  - GUESS, library, line 85: deriving works on a record type.
  - GUESS, library, line 92: debug of a case without fields gives its name.
  - GUESS, library, line 97: the library has Debug for a list.

## `view-curry-plain-haiku`

Marked guesses: 10 (spelling 4, types 0, effects 0, library 6). Unmarked errors: 0. Uncovered forms used without a mark: 4.

- **Task 1.**
  - GUESS, spelling, line 4: several fields in one constructor.
  - GUESS, spelling, line 4: matched positionally (same comment).
- **Task 2.**
  - GUESS, spelling, line 39: field access on a parenthesised call.
  - Uncovered forms used without a mark (not counted as errors): G.
- **Task 3.**
  - GUESS, spelling, line 46: several fields in one failure, built positionally.
  - GUESS, library, line 53: String.lines and a trailing newline.
  - GUESS, library, line 58: Process.args holds only the arguments.
  - Uncovered forms used without a mark (not counted as errors): H.
- **Task 4.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): I.
- **Task 5.**
  - GUESS, library, line 77: deriving on a record type.
  - GUESS, library, line 85: toString of an Int is available.
  - GUESS, library, line 86: debug of a constructor gives its name.
  - GUESS, library, line 91: List<a> has Debug when a has Debug.
  - Uncovered forms used without a mark (not counted as errors): K.

## `view-curry-rules-fable`

Marked guesses: 5 (spelling 3, types 0, effects 0, library 2). Unmarked errors: 0. Uncovered forms used without a mark: 4.

- **Task 1.**
  - GUESS, spelling, line 3: a case with several fields: comma-separated in one bracket.
  - GUESS, spelling, line 4: its pattern binds by juxtaposition (same comment).
- **Task 2.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): G, J.
- **Task 3.**
  - GUESS, spelling, line 51: a failure with two fields.
- **Task 4.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): I.
- **Task 5.**
  - GUESS, library, line 84: deriving on a record type.
  - GUESS, library, line 92: debug on a case without fields gives its name.
  - Uncovered forms used without a mark (not counted as errors): E.
  - Note: `same` compares one value with itself (line 107). A task reading, not a guide error; not counted.

## `view-curry-rules-haiku`

Marked guesses: 6 (spelling 1, types 1, effects 0, library 4). Unmarked errors: 0. Uncovered forms used without a mark: 7.

- **Task 1.**
  - GUESS, spelling, line 8: several-field constructor patterns are positional.
  - Uncovered forms used without a mark (not counted as errors): A.
- **Task 2.**
  - GUESS, types, line 30: the total is a Float.
  - Uncovered forms used without a mark (not counted as errors): G, J.
- **Task 3.**
  - GUESS, library, line 53: String.lines and a trailing newline.
  - Uncovered forms used without a mark (not counted as errors): C, H.
- **Task 4.**
  - No marked guess, no unmarked error.
  - Uncovered forms used without a mark (not counted as errors): I.
- **Task 5.**
  - GUESS, library, line 78: deriving on a record type.
  - GUESS, library, line 88: debug on Suit prints the constructor name.
  - GUESS, library, line 93: the Debug superclass for List<a> comes from the library.
  - Uncovered forms used without a mark (not counted as errors): K.
