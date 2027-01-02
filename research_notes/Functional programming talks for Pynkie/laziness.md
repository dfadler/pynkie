# Talks: the laziness lane

Source: YouTube auto-captions, so names and numbers may be mis-heard. The batch has little
sustained argument about laziness. Its value is in memoisation, streaming, debugging
evaluation order, and invariant testing.

Talk keys: [nix](https://youtu.be/wwV1204mCtE), [stg](https://youtu.be/-MFk7PIKYsg),
[scala-hs](https://youtu.be/vreGxw6tbYU), [chimera](https://youtu.be/fIFVAJYex7E),
[validity](https://youtu.be/cPE577X4kIY), [streams](https://youtu.be/r8afw5e2Pzo),
[filodb](https://youtu.be/xbUk2vojGBk), [rust](https://youtu.be/meEXag1XCFw),
[tsoding](https://youtu.be/BhaBzbzEbKg).

## 1. Ideas

1. **A validity class that the deriver, the test runner and the JS boundary all use.**
   A type states its own invariant once, and the derived instance checks its parts. A
   second operation names which part broke which invariant ("third element: not prime").
   Generators then come in two kinds: every representable value, invalid ones included,
   and valid ones only. That gives free properties: "fails on every invalid input", "every
   success is valid", "these two agree on valid inputs". [validity](https://youtu.be/cPE577X4kIY)
   For Pynkie the same check could run where foreign data enters, so a `Prime` or `Email`
   from JavaScript is checked for meaning as well as shape. Touches ADRs 0025, 0023, 0037.
   Cost to solve: a costly or rare predicate makes generate-and-filter slow, so a type must
   be able to supply its own valid generator (ADR 0025's `filter` already reports discards).
2. **Law and round-trip suites generated from one line per type.** The library shown builds a
   whole test suite for ordering, functor and JSON instances, including "decoding junk returns
   an error and does not crash". Extends `Seq.checkLaws` (ADRs 0022, 0029) to every derivable
   class and codec. [validity](https://youtu.be/cPE577X4kIY)
   The speaker's stated aim, that testing be cheaper than not testing, suits agents (ADR 0007):
   `pynkie test` could list instances that have no law check.
3. **Dynamic programming without laziness: a builder that can read earlier entries.**
   `List.build(n, (i, sofar) -> ...)` covers Fibonacci and Catalan by swapping recursive calls
   for lookups, with constant-time access. The speaker stresses that this mechanical rewrite
   needs no cleverness, which an agent can also follow. [chimera](https://youtu.be/fIFVAJYex7E)
   Touches ADRs 0002, 0021.
4. **`memo` as a core operation, observationally pure.** For sparse or unknown argument sets,
   the builder above is not enough. The talk's structure is a vector of doubling chunks
   (chunk k holds 2^k entries), allocated on first use, with lookup by bit length; signed
   arguments are interleaved (zig-zag) so neighbours stay near. An audience member's objection
   is the real cost: a global cache lives forever. Solve it by tying the cache to the returned
   function value, so it is collected with it, and keying structurally.
   [chimera](https://youtu.be/fIFVAJYex7E) ADRs 0002, 0029; none decides memoisation.
5. **An explicit `Lazy<A>` (run once on demand) in the library.** A strict language still
   needs per-argument deferral: Scala's by-name `=>` is the model shown, where an unused
   argument never runs. [scala-hs](https://youtu.be/vreGxw6tbYU) In Pynkie the same question
   hits fallbacks such as `unwrapOr(expensive())`: check that each such function has a
   thunk-taking sibling with a guessable name. ADRs 0002, 0029.
6. **`dbg` output needs a depth limit, line breaks and a complete shallow-or-deep rule.**
   Nix users choose among a matrix of trace functions (value, sequenced, depth-N, pretty)
   because the default prints nested data unreadably or shows unevaluated placeholders.
   Pynkie's one `dbg` should be multi-line, depth-capped with an elision marker, and the cap
   settable from the tool. Same for `pynkie trace`. [nix](https://youtu.be/wwV1204mCtE) ADR 0014.
7. **An effect stepper.** The STG interpreter shows each step, what is on the stack and heap,
   and a help line per step, and treats a bad error message as a bug. ADR 0007's recorded
   runs could drive the same view: step forward and back through performed effects, as text
   or JSON for agents. [stg](https://youtu.be/-MFk7PIKYsg)
8. **Check foreign names at build, not at first call.** GHCi accepted a binding with no
   implementation and failed only on use. A `pynkie check` that resolves every foreign name
   against the installed package would avoid it. [tsoding](https://youtu.be/BhaBzbzEbKg)
   ADRs 0028, 0037; I did not find whether this is already decided.
9. **Keep generated code when it fails.** An error pointed into a generated C file in a temp
   folder that had already been deleted. Any Pynkie error that comes from emitted JS, `.d.ts`
   or a bundler step should name a file that still exists. [tsoding](https://youtu.be/BhaBzbzEbKg)
   ADR 0019.

## 2. Pain points

| Pain | Talk | Pynkie already avoids it? |
|---|---|---|
| Traces silently do not fire because the value is never demanded; needs a strict flag | [nix](https://youtu.be/wwV1204mCtE) | Yes: strict (0002), `dbg` (0014). |
| "Mostly lazy": list length and record keys are forced, elements are not; shallow vs deep forcing | [nix](https://youtu.be/wwV1204mCtE) | Yes: one rule, strict. Keep it so if `Lazy` is added. |
| Accumulator builds a thunk chain, then overflows on forcing; laziness far lazier than expected | [stg](https://youtu.be/-MFk7PIKYsg) | Yes (0002, 0013). |
| Linked lists scatter over the heap; linear indexing makes quadratic code | [stg](https://youtu.be/-MFk7PIKYsg), [chimera](https://youtu.be/fIFVAJYex7E) | Yes: `List` is an array (0021). The flip side: check `[first, ...rest]` recursion does not copy per step (0021 has a rule, noted there as partly unverified). |
| Naive recursion is exponential; the fast fix is a clever self-referential list | [chimera](https://youtu.be/fIFVAJYex7E) | No. See ideas 3 and 4. |
| A large upload must stream; hand-written buffer loops mix plumbing with logic, block, and lack back-pressure | [streams](https://youtu.be/r8afw5e2Pzo) | No. No stream type is decided in the ADRs. |
| Iteratees: hard to maintain, one-directional, tied to one backend | [streams](https://youtu.be/r8afw5e2Pzo) | Not yet relevant; a design warning. |
| Left-to-right inference forces annotating a lambda's argument | [scala-hs](https://youtu.be/vreGxw6tbYU) | Largely (0003 infers); worth a corpus case. |
| "No implicit found" names the wrong missing instance when a dependency of it is missing | [scala-hs](https://youtu.be/vreGxw6tbYU) | Unchecked. The error should print the whole chain down to the missing leaf. |
| Multi-parameter classes need a stack of language extensions, and inference degrades | [scala-hs](https://youtu.be/vreGxw6tbYU) | Check 0003/0027; editions avoid per-file flags. |
| Errors appear only for some enum cases, at run time | [nix](https://youtu.be/wwV1204mCtE) | Yes: `match` over sum types. |
| No types and undocumented library functions; argument order is guesswork | [nix](https://youtu.be/wwV1204mCtE) | Yes: types plus a printed reference (0007). |
| Awkward group-then-transform pipelines; `concatMapStringsSep`-style names | [nix](https://youtu.be/wwV1204mCtE) | Check 0029 has `groupBy` and `partition` with obvious neighbours (0021). |
| Toolchain of several installers and package managers; configure-and-make install | [tsoding](https://youtu.be/BhaBzbzEbKg) | Yes: one binary (0015). |
| Build litter beside sources | [tsoding](https://youtu.be/BhaBzbzEbKg) | Yes: `dist/` (0019). |
| C structs by value cannot be passed; hand-written byte marshalling | [tsoding](https://youtu.be/BhaBzbzEbKg) | Yes on JS: records are plain objects (0019), bindings from `.d.ts` (0005). Returns for a Wasm or native target. |
| No obvious loop with an exit; `forever` cannot stop | [tsoding](https://youtu.be/BhaBzbzEbKg) | `Seq.loop` (0022). Make its name and example the error text for `while`. |
| Nested state update is painful | [tsoding](https://youtu.be/BhaBzbzEbKg) | Yes: nested `with` (0008). |
| Slow compiles break the loop; months to learn ownership | [rust](https://youtu.be/meEXag1XCFw) | No ownership. Compile speed is not promised by any ADR I read. |
| Trace context passed by hand through every future | [filodb](https://youtu.be/xbUk2vojGBk) | Yes: spans and failure traces (0014). |

## 3. Opportunities

1. **One stream type from the start, with back-pressure, over `Effect`.** The talk shows
   several incompatible JVM stream libraries and then a standard to join them. Pynkie can ship
   one pull-based `Stream` in the first-party library that converts to and from Web Streams and
   async iterables, with scoped cleanup (0006, 0014) and test fakes (0038). Pull-based means
   back-pressure needs no protocol, and it gives the useful part of laziness (infinite,
   on-demand sequences) without lazy evaluation. [streams](https://youtu.be/r8afw5e2Pzo)
2. **Invariants that hold at the boundary and in tests from one declaration** (idea 1). The
   validity talk reaches only tests; checking foreign data with the same code goes further.
   [validity](https://youtu.be/cPE577X4kIY)
3. **A fast reload loop for people.** The one thing praised without reservation was GHCi:
   edit, reload, run, including a graphics program. ADR 0007 gives a one-shot evaluate
   command; a `pynkie run --watch` that re-checks and reruns would serve the human side.
   [tsoding](https://youtu.be/BhaBzbzEbKg) ADR 0015.
4. **Interactive programs in a pure language without ending up imperative.** The speaker's
   game loop drifted to mutable refs and effects everywhere once input arrived. A
   library shape of `init`, `update` (pure), `view`, input events as data, over `Seq.loop`
   would keep the pure core and be testable with command sequences (0025).
   [tsoding](https://youtu.be/BhaBzbzEbKg)
5. **Idempotent retry as a library primitive.** "Exactly once" taught as at-least-once plus an
   idempotent key, with ack, timeout and resend built by hand. A `retry` that requires an
   idempotency key in its type for write effects would be uncommon and useful.
   [filodb](https://youtu.be/xbUk2vojGBk) Library only; none.

## 4. Disagreements

- **Constant time or not.** The chimera speaker calls a 64-way bound constant time; an
  audience member says the same argument makes the binary tree constant too.
  [chimera](https://youtu.be/fIFVAJYex7E)
- **More expressive types vs better inference.** The speaker defends Scala's weaker inference
  as the price of subtyping and power, and prefers the compiler's strictness to team
  convention. [scala-hs](https://youtu.be/vreGxw6tbYU)
- **Is Haskell good for real programs.** Tsoding praises the compiler and FFI, then finds
  real code is just imperative code in `do` blocks with more ceremony.
  [tsoding](https://youtu.be/BhaBzbzEbKg) The STG speaker treats laziness as a small, teachable
  design choice; Nix users treat it as a debugging obstacle.
  [stg](https://youtu.be/-MFk7PIKYsg), [nix](https://youtu.be/wwV1204mCtE)

## 5. Talks read

- [The Nix Hour #1](https://youtu.be/wwV1204mCtE): live PR review; laziness, forcing and trace tools.
- [Low-level Haskell: a tour through the STG](https://youtu.be/-MFk7PIKYsg): how thunks, stack and heap work.
- [Scala and Haskell, Anler Hernandez](https://youtu.be/vreGxw6tbYU): comparison, including evaluation control; captions very garbled.
- [Lazy streams with constant-time access, Andrew Lelechenko](https://youtu.be/fIFVAJYex7E): memoisation structures (`chimera` package).
- [Validity based testing](https://youtu.be/cPE577X4kIY): invariants drive generators and suites; speaker not named in captions.
- [Streams on top of Scala, Quentin Adam](https://youtu.be/r8afw5e2Pzo): iteratees, scalaz-stream, Akka Streams (names partly inferred).
- [High-performance database in Scala, Evan Chan](https://youtu.be/xbUk2vojGBk): FiloDB; mostly off-topic for laziness.
- [Lambda expressions in Java](https://youtu.be/tj5sLSFjVj4): beginner tutorial; off-topic.
- [Why everyone's switching to Rust](https://youtu.be/meEXag1XCFw): survey; off-topic apart from compile time and learning cost.
- [StreamFire and SportsFire alternatives](https://youtu.be/xENB9wce734): TV sideloading promotion; off-topic.
- [Haskell is Back!, Tsoding](https://youtu.be/BhaBzbzEbKg): live coding; toolchain, FFI and state pain.
