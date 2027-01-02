# Every fix says whether it is safe to apply

A diagnostic's fix carries one of three grades, `safe`, `maybe` or `incomplete`, and only `safe` fixes are applied unless asked. We chose to grade the fix and not the diagnostic because an agent or a script must know, without reading prose, which edits it may make unattended (ADR 0007).

## Decisions

- **`safe`:** the edit keeps the meaning of an accepted program, or writes in Pynkie the one thing a refused construct can only have meant, as `->` for `=>`.
- **`maybe`:** the edit gives a program that is likely, but not certainly, what was meant, as `<-` for `=`.
- **`incomplete`:** the edit leaves something for the author, such as a `?name` placeholder.
- **Applying:** `pynkie check --fix` applies `safe` fixes. `--fix=all` also applies `maybe` and `incomplete`.
- **In structured output** each fix has an `applicability` field with the grade.
- **A diagnostic may offer several fixes.** At most one is `safe`.
- **Tested:** for each `safe` fix in the corpus (ADR 0034), applying it must remove its diagnostic and add none; where the program was already accepted, the emitted JavaScript must be unchanged.

## Considered Options

- **No grades, and every offered fix applied:** one wrong guess changes a program unattended.
- **Two grades:** an edit that leaves a placeholder and an edit that may be wrong need different handling.
- **Rust's four, with `Unspecified`:** a fix with no grade is the case grades exist to remove.

## Consequences

- Grading a fix `safe` is a promise the corpus checks only for the cases it holds.
- "What the construct can only have meant" is a judgment for each diagnostic's author.
- `--fix` joins `pynkie check`'s flags (ADR 0015).
- Rust's levels are from memory.
- Not decided here: an interactive way to choose among `maybe` fixes outside the editor.

Decided on 2027-01-01. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [141](https://github.com/dfadler/pynkie/issues/141).
