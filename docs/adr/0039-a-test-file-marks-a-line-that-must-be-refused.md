# A test file marks a line that must be refused, by diagnostic code

In a test file, the comment `// @expect-error <code>` says that the next line must be refused with that diagnostic code. The test or definition that holds it is checked and not run, and it passes when the compiler reports exactly the codes the comments name. We chose the comment because it is the form a TypeScript writer already uses (`// @ts-expect-error`), and we require a code because a mark that accepts any error passes when the line is wrong for a different reason.

ADR 0034 gives the compiler its own corpus of refused projects and notes that it gives library authors nothing. This is the author's form.

## Decisions

- **The mark:** `// @expect-error <code>` on its own line, in both syntaxes. It applies to the next line, and the diagnostic's position must be on that line. Several codes on one mark mean the line must produce each of them.
- **Only in a test file.** Anywhere else the mark is an error, so shipped code holds no suppressed diagnostics.
- **A `test` that holds a mark is a refusal test.** Its body is checked and never run. It passes when every mark in it matched and the body produces no other diagnostic. `pynkie test` reports it with the kind `refused`.
- **A mark above a top-level definition** in a test file, such as an instance that must not be allowed, makes that definition a refusal check of its own. The definition is left out of the test build, and the check is reported under the file with the line.
- **A failed mark fails that test, not the build.** A line that compiles after all, or is refused with another code, is a failing test with exit 1 (ADR 0015), and the other tests still run. Any diagnostic that no mark expects stays a compile error, as now.
- **The match is on code and line.** The rendered message is not compared: codes are a compatibility surface and wording is not (ADR 0007). The compiler's own corpus keeps the wording (ADR 0034).
- **`// @ts-expect-error`** and a mark with no code are errors that name the fix (ADR 0017).
- **Refusal is the same in both build modes,** so a refusal test is checked once.
- **"This must compile" needs no form.** Code that compiles in a test file is that assertion, and a type is asserted with an annotation.

```text
test "a count cannot be made from text" = do {
  // @expect-error E0412
  let count = Count.fromInt("three")
  pure(Unit)
}
```

## Considered Options

- **A `test.refused` statement whose body is the refused expression:** named and explicit, but it cannot hold a definition that must be refused, and it is a form nobody guesses.
- **Accepting any error, as `// @ts-expect-error` does:** a typo in the line is also an error, so the test passes and proves nothing. Vitest's guide warns of this.
- **Matching the rendered message, as Rust's `trybuild` matches standard error:** every rewording of a message would fail a library's tests.
- **One file per refused case, with its expected output beside it:** right for the compiler's corpus, heavy for one misused call.
- **The refused source in a text literal:** no editor support, and the text would not follow its file when the syntax is converted (ADR 0020).

## Consequences

- This is the first comment the compiler gives meaning to.
- The compiler has to go on checking a test file after an expected error and leave out only the definition that holds it. ADR 0007 already asks for every independent error in one run.
- `pynkie convert` must keep a mark on the line above the code it applied to, since converting can move line ends.
- A mark is tied to the compiler's codes. Rust kept the equivalent off its stable channel because its codes may change; Pynkie's codes are a surface, so splitting or retiring one is a breaking change for these tests too.
- No ADR shows what a diagnostic code looks like. `E0412` in the example is made up.
- Refusal tests are compiled only by `pynkie test`, like the files they are in (ADR 0032).
- Nothing here was parsed or built.
- Not decided here: marking an error that spans several lines by its end, and a mark for a warning.

Decided on 2026-12-31. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [111](https://github.com/dfadler/pynkie/issues/111).
