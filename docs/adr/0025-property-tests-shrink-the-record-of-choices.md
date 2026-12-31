# Property tests shrink the record of choices, not the value

A generator is a pure function that reads choices from a source. The test runner records the choices a failing run made, makes that record smaller, and runs the generator again on it, so every shrunk input is one the generator produces. We chose this over a `shrink` function per type (QuickCheck) and over a tree of smaller values built by the generator (Hedgehog) because a dependent generator in Pynkie is a `<-` block (ADR 0010), which is where tree shrinking is weakest; because the tree designs rely on laziness that a strict language does not have for free (ADR 0002); and because the compiler then derives one thing per type, the generator (ADRs 0003, 0007).

This amends ADR 0007's "a failing run prints the seed that reproduces it": a failing run reports the seed and the shrunk record.

## Decisions

- **The record:** a flat sequence of typed choices (a bounded integer, a float, a piece of text), with the start and end of every generator call marked in it. It is plain data and the same on every target (ADR 0005).
- **Shrinking:** the runner edits the record (delete a marked span, lower a choice, sort or swap choices), runs the generator and the property on the result, and keeps an edit that still fails and is smaller. Smaller means shorter first, then lower choice by choice. Passes run in a fixed order, so a run is reproducible. An edited record the generator cannot read is rejected, never reinterpreted.
- **No shrink method:** the generator type class has no shrinking operation, and a user never writes one for a type.
- **Derived generators:** deriving (ADR 0003) writes the generator from the type's generic description in the shapes the record shrinks well: constructors in declared order, so the choice shrinks toward the first; one continue-or-stop choice before each element of a collection; recursive positions sized so generation ends.
- **Hand-written generators:** a generator is an ordinary value and an instance of the sequencing class, so `<-` works and a collection generator uses the class's `loop` (ADR 0022). A property may be given a generator explicitly; the type's instance is the default when none is given. A second distribution for a type is a second value, not a wrapper type, so ADR 0003's one instance per type costs nothing here.
- **A choice between generators** draws the selector first and runs only the chosen branch. No library or derived generator draws a value and discards it.
- **`filter`** retries a bounded number of times and then discards the run. A high discard rate is a diagnostic with a stable code (ADR 0007) that names the filter.
- **Spellings** follow fast-check where it has one (`map`, `filter`, `chain`), since that is what a TypeScript writer already knows. `chain` and `<-` are the same operation.
- **A failure reports** the seed, the shrunk record as a short string, and the counterexample printed as Pynkie source. All three are fields of the test event in structured output (ADR 0015). `pynkie test` accepts the seed, which repeats the search, or the record, which runs the shrunk case directly.
- **A stored record that no longer reads or no longer fails** is reported and dropped. The durable form of a failure is the counterexample as source, pinned as an explicit example that runs first and is not shrunk.
- **Generated functions** are a finite table from a hash of the arguments to a generated result, with a default. The table's size is a choice that shrinks, and a failure prints only the entries the failing run called.
- **Command sequences** for model-based tests are ordinary generators that check each command's precondition against the model as they draw it, so a shrunk sequence is valid by construction.

## Considered Options

- **A `shrink` function per type, derived beside the generator (QuickCheck, PureScript, Rust quickcheck):** a shrunk value can be one the generator never produces, so a person or an agent debugs an input that cannot occur. Two derived things must agree, and every second distribution for a type needs a wrapper type with its own shrinker. In the one measured comparison found (Haskell Symposium 2026) this was usually the fastest and no design was best on result quality, which is why cost appears under Consequences and not as a reason here.
- **The generator returns a lazy tree of smaller values (Hedgehog, test.check, proptest; fast-check's value with a context):** shrunk values keep the generator's invariants, but a generator that depends on an earlier value shrinks poorly, and that is what `<-` writes. Hedgehog's remedy is an applicative instance that disagrees with bind, which one lawful sequencing class rules out. The tree is lazy.
- **Shrink an infinite lazy tree of samples (falsify):** each generator owns a subtree, so shrinking one cannot change what another reads, and infinite values can be generated. Every level relies on laziness, and a generator whose result may go unused must be written through a separate selective interface. This decision takes its two rules that survive in a strict language: sub-generators are isolated (the marked spans) and nothing is drawn and discarded.
- **Enumerate small values first and do not shrink (SmallCheck, LeanCheck):** no shrinker to write, but only values up to a small size are ever tried. Not ruled out as an addition for small finite types.

## Consequences

- The generator runs again for every shrink candidate. Elm's test library made this same change in a strict, pure language on JavaScript, and the only figure for it is informal: about 7% slower in one profile. Because generators are pure, results can be cached by record, and the record can be a typed array. Neither is measured for Pynkie.
- How well a value shrinks depends on how its generator spends choices. Derived instances and the standard library's generators carry the known-good shapes; a hand-written generator can shrink badly, so the runner needs a way to check a generator's shrinking and report one whose smaller records give larger values.
- The result is a local minimum, as it is in QuickCheck and fast-check.
- An edit can still shift choices from one generator to another when a whole span is deleted. The span marks limit this; they do not remove it.
- A stored record means something only for the generator that wrote it. Changing a generator, a derived instance's layout or the order of shrink passes invalidates stored records, which is why the counterexample as source is the durable form.
- `chain` shrinks fully here, which it does not in fast-check. This is the one place the behaviour departs from what a fast-check user expects, and it departs in their favour.
- A table cannot represent every function.
- If measurement shows derived instances shrinking slower than a structural shrinker would, the runner can add passes shaped like the value (delete a subterm's span, replace a term's span with a subterm's). They stay valid because the generator runs again.
- Not decided here: the names of the generator type class and type; how a property is written, and whether a test body may draw values itself; the flag names and the text encoding of the record; whether failing records are kept in a file and whether it is committed; whether the default seed is random or derived from the test's name; the budgets for cases, shrinking, discards and record size, and where each is set; whether a generator may attach a hand-written shrinker; whether a property may be an `Effect` and with which services; a type class over argument types as the other design for generated functions; the shape of the model-based test API; which of the record format, the derived layout and the pass order are compatibility surfaces; and exhaustive checking of small finite types.
- Not built or measured: no prototype exists. How a replayed record that runs out of choices is handled (fail the candidate or supply the smallest choice) is open.

Drafted on 2026-12-31 and accepted by the project owner the same day. ADR 0033 names the test library's functions, changes `chain` to `flatMap`, and prints a counterexample with `Debug`. Issue: [89](https://github.com/dfadler/pynkie/issues/89). Research: [shrinking approaches](../../research_notes/Property%20testing%20and%20shrinking%20for%20Pynkie/shrinking_approaches.md).
