# OCaml lane: six Jane Street videos

Source: YouTube auto-captions. Only two talks are about languages ("Why FP doesn't matter", "Why OCaml").
Speaker names and numbers may be mis-heard. "ADR n" points to `docs/adr/`.

Talk keys:
- [FPM](https://youtu.be/kZ1P8cHN3pY) Why Functional Programming Doesn't Matter
- [OCAML](https://youtu.be/v1CmGbOGb2I) Why OCaml
- [ML](https://youtu.be/139UPjoq7Kw) Horace He, ML systems
- [GPU](https://youtu.be/pHqcHzxx6I8) GPU training performance
- [CHAT](https://youtu.be/UExgCSJdIn4) Trading at the speed of chat

## Ideas

1. **Make Pynkie's rewrites part of the programming model, not best-effort** (ADR 0021, 0013; amends both).
   He's argument: an optimisation that can silently fail forces users to learn the compiler; one that always
   applies under a stated rule is a language feature ([ML](https://youtu.be/139UPjoq7Kw)). FPM values OCaml because
   small edits do not move performance much, unlike Haskell ([FPM](https://youtu.be/kZ1P8cHN3pY)).
   ADR 0021's list walk is exactly the fragile kind: a closure capture or a second use switches to slicing, and
   a caller in another module depends on an interface flag. Actions:
   - Write the qualifying rule in the language guide as a promise.
   - Every fallback to copying or to a twin gets a diagnostic with a stable code and the reason.
   - A command lists, per function, "walks / copies because ..., loops / deepens because ...".
   - The publish-time API diff (ADR 0011) reports a parameter that stops qualifying or stops being "shallow".
2. **Guaranteed fusion of pure list pipelines** (ADR 0021; none decides it). Fusion is called the most important
   ML compiler optimisation: load once, do all the work, store once
   ([ML](https://youtu.be/139UPjoq7Kw), [GPU](https://youtu.be/pHqcHzxx6I8)). Purity lets Pynkie fuse adjacent
   `map`/`filter`/`reduce` stages into one loop, which a TypeScript compiler cannot do safely. State it as a rule
   (which stages, when it stops). Open point: fusion changes which of two crashes happens first.
3. **A guaranteed kernel the user fills in.** Flex Attention's win: users write a small mask function and always
   get the fused kernel, so they invent variants the authors never planned ([ML](https://youtu.be/139UPjoq7Kw)).
   For Pynkie: a few standard library combinators with a documented cost contract (one pass, no intermediates)
   beat many special-case functions that grow flags.
4. **Float operations are never contracted or reordered, and say so** (ADR 0012, 0021). A fused multiply-add
   applied to one of two identical computations produced NaN ([ML](https://youtu.be/139UPjoq7Kw)). This matters
   once a native or WebAssembly target exists; the differential harness for replacements should compare bits,
   including -0 and NaN.
5. **A three-case merge in the future `Dict`** (ADR 0029 leaves maps out). `Dict.merge` should hand its function
   `Left(a) | Right(b) | Both(a, b)`, not two options, so the impossible neither case does not exist
   ([FPM](https://youtu.be/kZ1P8cHN3pY)). Design this before `Dict` ships.
6. **Report wildcard arms** (ADR 0003, 0008). Both talks sell exhaustiveness as "add a case, the compiler lists
   every place to change" ([FPM](https://youtu.be/kZ1P8cHN3pY), [OCAML](https://youtu.be/v1CmGbOGb2I)). A `_` arm
   over a sum type silently absorbs the new case. Offer a command "what does this new case fall into?", and a
   warning with an expand-the-cases fix for `_` over a sum type of the same package.
7. **Heavy-tailed generators by default** (ADR 0025, still a draft). Random sampling under-tests rare, huge values
   of the kind financial data has ([OCAML](https://youtu.be/v1CmGbOGb2I)). Default `Int`/`Float` generators
   should mix edge values and orders of magnitude, not sample uniformly over a size bound.
8. **A scrutiny report computed from types** (ADR 0007, 0014, 0028). The desk has authors write a document of
   what their generated app does, and an LLM skill rates how much review it needs; another idea floated is a
   small human-reviewed spec with enforced guards ([CHAT](https://youtu.be/UExgCSJdIn4)). Pynkie can derive this
   instead of trusting prose: services used, failure cases, new `foreign` and `trust` clauses, and the change in
   each since the last commit. One command with structured output, usable as a CI gate.
9. **Split platform services into read and write halves** (ADR 0014, 0028). "Read-only dashboard" was the test
   for what is safe to generate unread ([CHAT](https://youtu.be/UExgCSJdIn4)). If `FileSystem` (and later HTTP)
   is two services, `only [FileRead]` on `main` proves read-only. Cheaper to do before the names harden.
10. **Timed effect traces** (ADR 0007). The GPU talk finds hidden stalls by looking at a timeline; one `if` on a
    tensor forced a sync nobody saw ([GPU](https://youtu.be/pHqcHzxx6I8)). The recorded effect log could carry
    start and end times and flag sequential effects whose results are unused by the next step, which could run
    concurrently. Effects as values make the dependency visible.

## Pain points

| Pain | Talk | Does Pynkie avoid it? |
|---|---|---|
| Null and missing-key crashes | [FPM](https://youtu.be/kZ1P8cHN3pY), [OCAML](https://youtu.be/v1CmGbOGb2I) | Yes: `Option`, exhaustive matching, boundary checks (ADR 0003, 0005) |
| State fields valid only in some states | [FPM](https://youtu.be/kZ1P8cHN3pY) | Yes: sum types with per-case data (ADR 0003) |
| Laziness makes performance unpredictable on unusual days | [FPM](https://youtu.be/kZ1P8cHN3pY) | Yes: strict (ADR 0002) |
| Forced purity adds complexity | [FPM](https://youtu.be/kZ1P8cHN3pY) | Partly: `dbg`, tracepoints, trust marker (ADR 0014, 0005). No local mutation; cost falls on the optimiser (idea 1) |
| Recursion costs stack frames; readable form is the slow form | [OCAML](https://youtu.be/v1CmGbOGb2I) | Yes for depth (ADR 0013); speed depends on idea 1 |
| Verbose sum types in Java | [OCAML](https://youtu.be/v1CmGbOGb2I) | Yes |
| Confusing inference errors | [OCAML](https://youtu.be/v1CmGbOGb2I) | Partly: diagnostic corpus, exported annotations at publish (ADR 0003, 0011). Long inferred `Effect`s remain a risk |
| Minority language: weak tools, missing libraries, "you own it" | [OCAML](https://youtu.be/v1CmGbOGb2I) | Partly: one binary, LSP, MCP (ADR 0007, 0015); typed foreign code (ADR 0005). Libraries remain the gap |
| Tool adoption fails if it adds a compile wait | [OCAML](https://youtu.be/v1CmGbOGb2I) | Incremental queries in Rust (ADR 0009); set a latency budget. The talk says Facebook's Hack checker finished about 20 ms after git |
| Compiler optimisations that silently stop applying after an edit or upgrade | [ML](https://youtu.be/139UPjoq7Kw) | Not yet (idea 1) |
| A monolithic library call accumulates flags and still misses cases | [ML](https://youtu.be/139UPjoq7Kw) | Open: a standard library design rule (idea 3) |
| Unit mix-ups, e.g. pence vs pounds, a factor of 100 | [CHAT](https://youtu.be/UExgCSJdIn4) | Not checked: no zero-cost wrapper type is decided in the ADRs I searched; a one-case sum type is presumably a tagged object (ADR 0019) |
| Rubber-stamping output that is right 95% of the time | [CHAT](https://youtu.be/UExgCSJdIn4) | Partly: the compiler checks what it can; idea 8 shrinks what a person must read |
| More generated code than reviewers can read | [CHAT](https://youtu.be/UExgCSJdIn4) | Partly, same |

## Opportunities

- **Predictable performance in a pure language.** FPM gives unpredictability as a reason to avoid Haskell
  techniques; nobody in these talks has a pure language whose costs are stated and queryable. Ideas 1 to 3.
- **Type-checked permission manifest for agent-written tools.** The desk has sandboxing for web pages but says it
  lacks good answers for other generated programs ([CHAT](https://youtu.be/UExgCSJdIn4)). `main`'s closed
  service set is most of the answer; ideas 8 and 9 finish it. Caveat: it covers only what goes through services,
  so `foreign` and `trust pure` must be in the report.
- **The cheap end of formal methods.** Jane Street is hiring for formal methods to raise confidence
  ([CHAT](https://youtu.be/UExgCSJdIn4)). Purity lets properties, then proofs, attach to ordinary functions.
  A place to state a property beside a definition would leave room for a stronger checker later.
- **Small internal tools with instant deploy.** Their "webs" tool (name as heard) is a shared spreadsheet-like
  computation graph with views, where edits go live at once ([CHAT](https://youtu.be/UExgCSJdIn4)). Pure
  functions plus declared inputs give incremental recomputation almost free: an `Incremental` instance of the
  sequencing class (ADR 0010) or a browser platform (ADR 0014) could serve this. Untested whether one class fits.
- **One language across script, config and large system.** Praised as OCaml's "dynamic range"
  ([OCAML](https://youtu.be/v1CmGbOGb2I)). ADR 0015's single-file `pynkie run` is the start; a startup-time
  budget for it keeps the script end usable.
- **Parsing at the edge with a deterministic echo.** LLM-parsed requests are checked by sending back an
  unambiguous string generated by plain code, not the model ([CHAT](https://youtu.be/UExgCSJdIn4)). A library
  pattern: decode into a sum type, render from the typed value, round-trip test both.

## Disagreements

- **How much purity matters.** FPM ranks static types first, higher-order functions second, purity as useful but
  not to be forced, laziness last ([FPM](https://youtu.be/kZ1P8cHN3pY)), against Hughes's paper. Why OCaml argues
  harder for immutability (side channels, races), while saying effects are what programs are for and a language
  should be judged on how it helps with them ([OCAML](https://youtu.be/v1CmGbOGb2I)). For Pynkie the FPM critique
  is the one to answer: measure where purity forces contortions.
- **Compiler or programming model.** He likes compilers but wants guarantees from the model
  ([ML](https://youtu.be/139UPjoq7Kw)); the GPU talk reaches for `torch.compile` first and hand-written kernels
  when it fails (about 20 ms to 30 us on one case, as heard) ([GPU](https://youtu.be/pHqcHzxx6I8)).
- **Interview style** (off-topic): broad repeated reads vs one read per skill ([CHAT](https://youtu.be/UExgCSJdIn4)).

## Talks read

- [Why Functional Programming Doesn't Matter](https://youtu.be/kZ1P8cHN3pY): a Jane Street developer's reply to
  Hughes; types over purity and laziness. Main source.
- [Mock interview with Grace and Nolen](https://youtu.be/V8DGdPkBBxg): unit-conversion graph search in Python.
  Off-topic. Nothing used above.
- [Horace He, ML systems](https://youtu.be/139UPjoq7Kw): PyTorch compilers, fusion, programming models. Off-topic
  for FP, strong on compiler design.
- [Why OCaml](https://youtu.be/v1CmGbOGb2I): an older talk on why the firm chose OCaml (speaker not named in the
  batch). Main source.
- [Making GPUs Actually Fast](https://youtu.be/pHqcHzxx6I8): CPU/GPU pipelines and CUDA kernels. Mostly off-topic.
- [Trading at the speed of chat](https://youtu.be/UExgCSJdIn4): podcast on sales tooling, LLM parsing, generated
  UIs, hiring. Partly off-topic.
