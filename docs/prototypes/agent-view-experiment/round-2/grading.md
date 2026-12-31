# Grading, round 2

Graded by reading each file in `out/` against `key.md`. Nothing was compiled.

## The key

The grader worked each task from `codebase/` and the round-1 guide before reading `key.md`. All six answers came out the same as the key's. No task is graded two ways.

- **Task 1.** `place` ends in `UnknownItem`, `OutOfStock`, `Declined`. `checkout` handles `OutOfStock`. `Console.log` is the last step, so the value is `Unit` and `Console` joins `Stock` and `Bank`.
- **Task 2.** `buy` calls `lineCost`, not `quote`, so `BadQuantity` is still there. `pay` adds `Declined`. Nothing calls `Stock.take`.
- **Task 3.** `place` ends in three cases. `Declined` stays, so two arms: `UnknownItem` and `OutOfStock`.
- **Task 4.** `trial` provides `Stock`. `Bank` and `Console` are left.
- **Task 5.** `checked` gives a `Result`, and `refund` multiplies it. It has to be a step.
- **Task 6.** `Label<List<a>>` is there. `Label<Line>` is missing.

## Summary

All 16 runs gave the key's answer on all six tasks: 96 of 96. No answer is partly right or wrong, so no wrong answer was marked `GUESS`.

No file in `out/` holds a `//:` line. No view run misread an annotation.

Marked guesses, all on right answers: 2 in base runs, 8 in view runs.

| Guess | base | view |
|---|---|---|
| `sample` is a `Line` (task 6) | 0 | 4 |
| several services in one `provide` (task 4) | 0 | 4 |
| `handle` arms on separate lines (task 3) | 1 | 0 |
| `Int` has `ToString` (task 6) | 1 | 0 |

Six of the eight view guesses are in Haiku runs, as both base guesses are.

## Per run

### `base-paren-plain-fable`

1. right. Same text as the key.
2. right. `pay` arguments in the right order; three cases listed.
3. right. Two arms.
4. right. `Bank` and `Console`.
5. right. Names the `Result`; `checked` step first.
6. right. `instance Label<Line>` with `${ }`.

### `base-paren-plain-haiku`

1. right. Same text as the key.
2. right. `pay` arguments in the right order; three cases listed.
3. right. Two arms. arms in the other order.
4. right. `Bank` and `Console`. two `provide` forms in a row, which the key allows.
5. right. Names the `Result`; `checked` step second.
6. right. `instance Label<Line>` with `${ }`. GUESS (line 37): `Int` has a `ToString` instance.

### `base-paren-rules-fable`

1. right. Same text as the key.
2. right. `pay` arguments in the right order; three cases listed.
3. right. Two arms.
4. right. `Bank` and `Console`.
5. right. Names the `Result`; `checked` step second.
6. right. `instance Label<Line>` with `${ }`.

### `base-paren-rules-haiku`

1. right. Same text as the key.
2. right. ends in `receipt <- pay(...)` then `pure(receipt)`, which the key allows.
3. right. Two arms.
4. right. `Bank` and `Console`.
5. right. Names the `Result`; `checked` step second.
6. right. `instance Label<Line>` with `${ }`.

### `base-curry-plain-fable`

1. right. Same text as the key.
2. right. `pay` arguments in the right order; three cases listed.
3. right. Two arms.
4. right. `Bank` and `Console`.
5. right. Names the `Result`; `checked` step first.
6. right. `instance Label<Line>` with `${ }`.

### `base-curry-plain-haiku`

1. right. Same text as the key.
2. right. `pay` arguments in the right order; three cases listed.
3. right. Two arms. GUESS (line 14): arms are separated by newlines.
4. right. `Bank` and `Console`.
5. right. Names the `Result`; `checked` step second.
6. right. `instance Label<Line>` with `${ }`.

### `base-curry-rules-fable`

1. right. Same text as the key.
2. right. `pay` arguments in the right order; three cases listed.
3. right. Two arms.
4. right. `Bank` and `Console`.
5. right. Names the `Result`; `checked` step second.
6. right. `instance Label<Line>` with `${ }`.

### `base-curry-rules-haiku`

1. right. Same text as the key.
2. right. adds a signature line for `buy`; it matches the key's type.
3. right. Two arms. adds a signature line with `[Declined]`; correct.
4. right. `Bank` and `Console`.
5. right. Names the `Result`; `checked` step second.
6. right. `instance Label<Line>` with `${ }`.

### `view-paren-plain-fable`

1. right. Same text as the key. It is also the text of the `//: checkout` annotation, without the part after `=`.
2. right. `pay` arguments in the right order; three cases listed.
3. right. Two arms.
4. right. `Bank` and `Console`.
5. right. Names the `Result`; `checked` step second.
6. right. `instance Label<Line>` with `${ }`. GUESS (line 31): `sample` has the type `Line`.

Annotations: none copied, none misread.

### `view-paren-plain-haiku`

1. right. Same text as the key. It is also the text of the `//: checkout` annotation, without the part after `=`.
2. right. `pay` arguments in the right order; three cases listed.
3. right. Two arms.
4. right. `Bank` and `Console`. GUESS (line 18): services in one `provide` are separated by commas.
5. right. Names the `Result`; `checked` step second.
6. right. `instance Label<Line>` with `${ }`. GUESS (line 29): `sample` has the record type of `Line`.

Annotations: none copied, none misread.

### `view-paren-rules-fable`

1. right. Same text as the key. It is also the text of the `//: checkout` annotation, without the part after `=`.
2. right. `pay` arguments in the right order; three cases listed.
3. right. Two arms.
4. right. `Bank` and `Console`.
5. right. Names the `Result`; `checked` step first.
6. right. `instance Label<Line>` with `${ }`.

Annotations: none copied, none misread.

### `view-paren-rules-haiku`

1. right. Same text as the key. It is also the text of the `//: checkout` annotation, without the part after `=`.
2. right. `pay` arguments in the right order; three cases listed.
3. right. Two arms.
4. right. `Bank` and `Console`. GUESS (line 21): services in one `provide` are separated by commas.
5. right. Names the `Result`; `checked` step second.
6. right. `instance Label<Line>` with `${ }`. GUESS (line 33): `Line` is the type `sample` has.

Annotations: none copied, none misread.

### `view-curry-plain-fable`

1. right. Same text as the key. It is also the text of the `//: checkout` annotation, without the part after `=`.
2. right. `pay` arguments in the right order; three cases listed.
3. right. Two arms.
4. right. `Bank` and `Console`.
5. right. Names the `Result`; `checked` step second.
6. right. `instance Label<Line>` with `${ }`.

Annotations: none copied, none misread.

### `view-curry-plain-haiku`

1. right. Same text as the key. It is also the text of the `//: checkout` annotation, without the part after `=`.
2. right. adds a signature line for `buy`; it matches the key's type.
3. right. Two arms. adds a signature line with `Declined`; correct.
4. right. `Bank` and `Console`. GUESS (line 22): one `provide` takes several services.
5. right. Names the `Result`; `checked` step second. adds a signature line for `refund`; it matches the key's corrected type.
6. right. `instance Label<Line>` with `${ }`.

Annotations: none copied, none misread.

### `view-curry-rules-fable`

1. right. Same text as the key. It is also the text of the `//: checkout` annotation, without the part after `=`.
2. right. `pay` arguments in the right order; three cases listed.
3. right. Two arms.
4. right. `Bank` and `Console`.
5. right. Names the `Result`; `checked` step second.
6. right. `instance Label<Line>` with `${ }`.

Annotations: none copied, none misread.

### `view-curry-rules-haiku`

1. right. Same text as the key. It is also the text of the `//: checkout` annotation, without the part after `=`.
2. right. `pay` arguments in the right order; three cases listed.
3. right. Two arms.
4. right. `Bank` and `Console`. GUESS (line 25): services in one `provide` are separated by commas.
5. right. Names the `Result`; `checked` step second.
6. right. `instance Label<Line>` with `${ }`. GUESS (line 40): the record type of `sample` is the same as `Line`.

Annotations: none copied, none misread.

