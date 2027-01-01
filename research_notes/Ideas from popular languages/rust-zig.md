# Ideas from Rust and Zig

Gathered 2027-01-01 from official docs, release notes and a few maintainer or practitioner posts. Labels compare each idea with `docs/adr/` and the project map. Pages were read through a summarising fetcher, so wording is paraphrased. "(unverified)" marks memory or a search snippet. Code sketches are proposals, not decided syntax.

Zig's current release is 0.17.x (0.17.0 on 2026-10-02, per a [search of ziglang.org](https://ziglang.org/news/)); ADR 0009's remark that Zig is pre-1.0 still holds (unverified for 1.0 status).

## 1. Every fix says how safe it is to apply

Takeaway: a fix needs an applicability grade, so a command or an agent can apply the safe ones unattended.

- rustc grades suggestions `MachineApplicable`, `HasPlaceholders`, `MaybeIncorrect`, `Unspecified`, and asks authors to grade conservatively. It also separates `help` (a change to make) from `note` (context). [rustc dev guide](https://rustc-dev-guide.rust-lang.org/diagnostics.html)
- The same guide: lowercase messages, no "illegal", one diagnostic per error, smallest span, error codes only where an explanation adds something.

For Pynkie: EXTENDS ADR 0007 ("a fix is offered as an edit"). Put `applicability` in the structured form from the first version, since that form is a compatibility surface. `pynkie check --fix` applies only `safe`; `--format=json` carries all grades. Each `safe` fix is tested in the corpus by applying it and re-checking.

## 2. Libraries write their own type errors

Takeaway: a class or instance author knows what the user meant better than the solver does.

- `#[diagnostic::on_unimplemented(message, label, note)]` sits on a trait and replaces the "not implemented" error, with `{Self}` and type-parameter placeholders. `#[diagnostic::do_not_recommend]` stops a broad blanket impl being suggested. Unknown or malformed `diagnostic::` attributes only warn, so older compilers keep working. [Reference](https://doc.rust-lang.org/reference/attributes/diagnostics.html)

For Pynkie: EXTENDS ADR 0007 and 0027; supports the map's rule on explaining failed class searches. Also answers ADR 0003's rule that errors never mention kinds the user did not write. The standard library must use the same mechanism (map: "the user can do the same"). Text must be syntax-neutral, so types go in placeholders and are rendered per reader (ADR 0015).

```text
/** @missing "{a} cannot be sorted: it has no order"
    @hint "write `derive Ord for {a}`" */
class Ord<a> extends Eq<a> { ... }
```

## 3. A lint system with levels, reasons and expectations

Takeaway: suppressions should state why and should complain when they stop being needed.

- Levels are `allow`, `expect`, `warn`, `deny`, `forbid`; every one takes `reason = "..."`; `expect` warns when its lint no longer fires. [Reference](https://doc.rust-lang.org/reference/attributes/diagnostics.html)
- Clippy sorts 800+ lints into groups with different default levels; `pedantic`, `restriction` and `nursery` are off, and `restriction` is not meant to be enabled whole. [Clippy docs](https://doc.rust-lang.org/clippy/)
- Cargo shares lint settings across a workspace. [Workspaces](https://doc.rust-lang.org/cargo/reference/workspaces.html)

For Pynkie: NEW (no ADR or map entry decides lints or suppression). Built into the one binary, so no second tool like Clippy. `// @expect <code> "reason"` reuses the shape of ADR 0039's `@expect-error`. Lint levels live in `pynkie.toml` (ADR 0024 needs a new field). New lints arrive off or as warnings, and become errors only in an edition. Libraries could later ship lints about their own API through the queries the compiler already has.

## 4. Edition migration rules learned from Rust

Takeaway: the codemod is a product with known failure modes; design them out.

- Editions are per crate, interoperate fully, and differ only at the surface: everything lowers to one internal representation. [Edition guide](https://doc.rust-lang.org/edition-guide/editions/index.html)
- `cargo fix --edition` first rewrites into code valid in both old and new editions, then you flip the field; if the result fails to compile it backs out. Its limits: one `cfg`/feature/target configuration per run, proc macros never, cross-crate macros not reliably, documentation tests not at all, generated code not at all. [Advanced migrations](https://doc.rust-lang.org/edition-guide/editions/advanced-migrations.html)
- rustfmt promised never to change its own output, which froze the style; style editions (RFC 3338) unfroze it. Editors calling `rustfmt` directly defaulted to 2015 and disagreed with `cargo fmt`. [Style editions](https://doc.rust-lang.org/edition-guide/rust-2024/rustfmt-style-edition.html)

For Pynkie: EXTENDS the map's Editions entries and ADR 0024.

- Require each codemod's output to compile in the old and new edition, and verify that the emitted JavaScript is byte-identical (ADR 0019 already makes byte comparison meaningful).
- The codemod covers `@example` blocks (ADR 0040), tests, snapshots, every target's foreign declarations, and user view definitions (ADR 0020).
- Formatter style is part of the edition, read from `pynkie.toml` by `fmt`, `lsp` and `convert` alike. No separate style setting.
- No macros and no conditional compilation means the Rust limits mostly do not arise. Keep it that way, and say this is why.

## 5. Evolvable public types, and a publish check with witnesses

Takeaway: exhaustive matching turns every added case into a breaking change unless the author can opt out in advance.

- `#[non_exhaustive]` lets a library add variants in a minor release; adding the attribute later is itself major. Sealed traits similarly keep room to add members. [Cargo SemVer](https://doc.rust-lang.org/cargo/reference/semver.html)
- Rust's written principle: a change is minor only if any breakage is shallow and could have been prevented in advance by the user. [RFC 1105](https://raw.githubusercontent.com/rust-lang/rfcs/master/text/1105-api-evolution.md)
- cargo-semver-checks lints rustdoc JSON against the last release; some lints generate "witnesses", small downstream programs that compile before and fail after. It lists real coverage gaps, notably type changes. [README](https://github.com/obi1kenobi/cargo-semver-checks)

For Pynkie: EXTENDS ADR 0005 (publish-time API diff) and ADR 0003.

- An `open` marker on a `pub type` or `pub class`: other packages must write a `_` arm, or may not declare instances. NEW.

```text
pub open type ParseError { BadHeader, Truncated }
```

- The publish check reports each major change with a witness program that breaks, which makes the refusal self-explaining and testable.
- Write down the classification table (what is major, minor, patch) before the first release. Include failure-case sets, service sets and instances, which have no direct Rust analogue. Because Pynkie owns the checker, it can diff inferred published types exactly, where Rust's tool works from documentation output.

## 6. Resolver defaults that resist supply-chain attacks

Takeaway: refuse brand-new releases by default and run no package code at build time.

- Cargo 1.100 stabilised `min-publish-age` (`"7 days"`, per registry), with too-new versions denied unless already locked. The default age is `0`. [Config](https://doc.rust-lang.org/cargo/reference/config.html), [stabilisation note](https://doc.rust-lang.org/cargo/reference/unstable.html)
- In August 2026 a hijacked `arrayref` release pulled in a crate whose build script fetched a payload. [Rust blog](https://blog.rust-lang.org/2026/08/20/supply-chain-attack-on-arrayref/)
- Build scripts are ordinary processes; the docs describe no sandbox. [Build scripts](https://doc.rust-lang.org/cargo/reference/build-scripts.html)
- Yanked versions stay usable from an existing lockfile; the resolver prefers versions matching the declared compiler floor. [Resolver](https://doc.rust-lang.org/cargo/reference/resolver.html)
- crates.io added an option to require Trusted Publishing, disabling API tokens. [Blog](https://blog.rust-lang.org/2026/01/21/crates-io-development-update/)

For Pynkie: NEW for the undecided registry client (ADR 0015, map).

- A non-zero default minimum age, overridable per command. Rust ships it off; Pynkie can start on.
- Never run npm lifecycle scripts for a Pynkie install; list dependencies that ask for them. (npm behaviour: unverified.)
- `pynkie add` reports what the new package brings: foreign declarations, trust markers, services needed (extends the map's "Controls on foreign code" and ADR 0024's `foreign` list). Purity makes this report much stronger than anything Cargo can say.
- `publish` uses npm trusted publishing and provenance by default (unverified for npm specifics).

## 7. No build scripts: compile-time evaluation that is pure by construction

Takeaway: Zig shows one language can serve for runtime and compile time; Pynkie can do it without the hazards.

- Zig generics are functions that run at compile time and return types; reflection is `@typeInfo`. [Overview](https://ziglang.org/learn/overview/) Compile-time evaluation is capped at 1000 backward branches unless raised with `@setEvalBranchQuota`. [Language reference](https://ziglang.org/documentation/master/)
- `build.zig` is a program that declares a step graph; options generate `--help`; generators are steps with declared inputs and outputs; the docs say scripts must not hardcode output paths. [Build system](https://ziglang.org/learn/build-system/)
- 0.17 had to split configuring from running, and now marks a configuration "poisoned" when the script has side effects the cache cannot see. [0.17 notes](https://ziglang.org/download/0.17.0/release-notes.html) That is the cost of an impure build language.

For Pynkie: NEW (neither compile-time evaluation nor code generation is on the map).

- Any pure expression can be forced at compile time, under a step budget counted like ADR 0036's. A crash or `Failure` there is a compile error. No new sublanguage.
- Codegen (from SQL, OpenAPI, CSS) is a Pynkie function `Bytes -> Source` with no services. It cannot do I/O, so it is sandboxed and cacheable by its type. This replaces `build.rs`, and gives users what the compiler's deriving has.
- Type-level reflection stays with ADR 0003's generic description; do not copy Zig's types-as-values, which ends full inference (unverified reasoning).

```text
const routes: Router = static Router.parse(Routes.text)
```

## 8. Cancellation must be visible and safe by default

Takeaway: a language with structured tasks can still lose data at every wait point.

- Tokio's `select!` drops losing branches; `write_all`, `read_exact` and lock acquisition lose data or queue position when dropped. [select! docs](https://docs.rs/tokio/latest/tokio/macro.select.html)
- Oxide's guidance: split a wait from its commit (`reserve` then `send`), clean up at the start as well as the end, keep unsafe work in tasks the caller cannot drop, prefer joins that do not abort siblings on the first error. [RFD 400](https://rfd.shared.oxide.computer/rfd/400)
- Zig 0.16 returns `error.Canceled` from blocking operations; code propagates it, re-arms it, or explicitly protects a region. `checkCancel` adds points in CPU loops. [0.16 notes](https://ziglang.org/download/0.16.0/release-notes.html)

For Pynkie: EXTENDS ADR 0006 ("stopped only between steps") and ADR 0028.

- A "step" that is a foreign promise needs a stated rule: abandoned, or signalled through `AbortSignal`, or waited for. Make it a clause on the foreign field, with "wait for it" as the safe default.
- An `Effect.uninterruptible` region for acquire and commit pairs.
- `race`, `timeout` and "first error" parallel operations say in name and docs what happens to losers; the default parallel traversal lets started side effects finish.
- The test runner can cancel at each step boundary in turn and run cleanup assertions (see idea 9).

## 9. Failure-injection sweeps over services

Takeaway: every outside call can be made to fail once, automatically.

- Zig's `std.testing.checkAllAllocationFailures` counts allocations, then reruns the test failing each one in turn. [0.10 release notes](https://ziglang.org/download/0.10.0/release-notes.html) (mechanism details from a search summary). Zig 0.16 ships `Io.failing`, an I/O implementation supporting nothing. [0.16 notes](https://ziglang.org/download/0.16.0/release-notes.html)

For Pynkie: EXTENDS ADR 0038 (fakes) and 0025. NEW as a sweep. Every effect goes through a declared service and failures are in types, so the runner knows what each call may fail with. No foreign code, no allocator threading.

```text
test.faults "saving never leaves half a file" = ...
// runs once per service call, per declared failure, and once cancelled there
```

## 10. Check everything, for every target, from one machine

Takeaway: code the compiler skips is code that is broken and nobody knows.

- Zig analyses only referenced declarations, so errors in unused functions go unreported; the community workaround is `std.testing.refAllDecls`, which covers only `pub` items. [Ziggit thread](https://ziggit.dev/t/lazy-compilation-causing-no-compile-errors-within-unused-functions-is-a-headache/11821) (search summary)
- Rust's `cfg` means one check or one migration sees one configuration. [Advanced migrations](https://doc.rust-lang.org/edition-guide/editions/advanced-migrations.html)

For Pynkie: EXTENDS ADR 0005 (per-target foreign declarations) and 0013. State as a guarantee: `pynkie check` checks every definition, used or not, and every target's foreign declarations, without that target's toolchain. Incremental queries (ADR 0009) make this affordable. Lazy loading may speed `run`, never decide what is checked.

## 11. Cross-compilation as a zero-setup default

Takeaway: the target is a string, and the compiler carries what it needs.

- Zig ships libc sources (glibc, musl, mingw) and builds what a target needs on demand, cached; the triple can name a libc version, as in `x86_64-linux-gnu.2.25`. [Andrew Kelley](https://andrewkelley.me/post/zig-cc-powerful-drop-in-replacement-gcc-clang.html) (2020; bundled versions have since moved).

For Pynkie: EXTENDS the map's native-target and pluggable-target entries.

- Targets carry their floor: `--target=node24`, `--target=linux-x64-gnu.2.28`. A target supplied by a package states its floor the same way, and `check` refuses an API above it.
- The native backend should ship or fetch (hash-pinned) its linker and libc, so `pynkie build --target=...` needs no system SDK. Zig itself is a candidate linker for this.

## 12. Dependency identity, patching and duplicates

Takeaway: plan for "I need to fix a bug in a dependency now" and "two copies of one package".

- Cargo allows semver-incompatible copies side by side, and their types are distinct. `cargo tree --duplicates` finds them. [Resolver](https://doc.rust-lang.org/cargo/reference/resolver.html) The "expected `X`, found `X`" confusion is well known (unverified).
- `build.zig.zon` identifies packages by content hash (the URL is just a mirror), has a never-changing `fingerprint`, and an explicit `paths` list that is also what gets hashed. [build.zig.zon](https://raw.githubusercontent.com/ziglang/zig/0.14.0/doc/build.zig.zon.md)
- Zig 0.16 puts dependencies in a visible `zig-pkg/` and adds `--fork=<path>` to override a package anywhere in the tree, offline. [0.16 notes](https://ziglang.org/download/0.16.0/release-notes.html)

For Pynkie: NEW for the client and lockfile (ADR 0015); EXTENDS ADR 0011 (one instance per program).

- Decide what two versions of one package mean for one-instance-per-type. Recommendation: allowed only when no type or class of theirs crosses between the two dependents, which the compiler can prove from exposed types; otherwise an error naming both dependency paths. ADR 0019 raises this only for the standard library.
- `pynkie run --patch name=../dir` as a temporary, never-committed override, so an agent can test a fix in a dependency.
- A command that prints a dependency's source (`show --as` already covers most of this, ADR 0015).

## 13. One workspace story, and single-file scripts

Takeaway: monorepos and scripts are where package tools get retrofitted.

- A Cargo workspace shares one lockfile and output directory, and members inherit versions, editions and lints from the root. Workspace dependencies cannot be optional. [Workspaces](https://doc.rust-lang.org/cargo/reference/workspaces.html)
- Cargo's unstable single-file scripts put a manifest in a `---cargo` frontmatter block and keep the lockfile in a cache. [Unstable features](https://doc.rust-lang.org/cargo/reference/unstable.html)

For Pynkie: EXTENDS ADR 0015/0024. npm workspaces handle versions, but `edition`, `foreign` and lint levels need one inheritable place in `pynkie.toml` (NEW). For in-file dependencies (undecided), use a frontmatter block containing the same keys as the project file, exact versions only, so no hidden lockfile is needed.

## 14. Run the ecosystem before releasing the compiler

Takeaway: the "old editions keep compiling" promise needs a machine check.

- Crater builds and tests nearly every crates.io crate to measure breakage; it still misses unpublished code and non-Linux-x86 targets. [rustc dev guide](https://rustc-dev-guide.rust-lang.org/tests/crater.html)

For Pynkie: NEW; EXTENDS ADR 0005's compatibility promise and 0034. Pynkie packages publish source (ADR 0005), so a release gate can compile every npm package with a `pynkie.toml`, and compare emitted bytes with the previous compiler. Start it at the first published package.

## Confirms

- CONFIRMS ADR 0006/0014: no function colouring. Rust's async fn in traits still cannot express `Send` bounds or `dyn` ([2023 post](https://blog.rust-lang.org/2023/12/21/async-fn-rpit-in-traits/)); `Pin` leaked to users, which a designer of the feature regrets ([boats](https://without.boats/blog/why-async-rust/)). Zig removed its `async` keywords (unverified) and passes an `Io` value instead ([0.16](https://ziglang.org/download/0.16.0/release-notes.html)), which is a service passed by hand.
- CONFIRMS ADR 0014's failure traces: Zig error return traces show where one error was swapped for another, which a stack trace cannot, at small cost ([reference](https://ziglang.org/documentation/master/)). Add to Pynkie: keep the chain when a `handle` arm raises a new failure (EXTENDS 0014, check whether intended).
- CONFIRMS ADR 0006 inferred failure sets. Zig warns what they cost: inferred error sets are incompatible with recursion and make a function generic ([reference](https://ziglang.org/documentation/master/)). Keep recursion in the Pynkie corpus for inferred rows.
- CONFIRMS ADR 0040: Rust doctests add `compile_fail`, `no_run` and hidden lines ([rustdoc](https://doc.rust-lang.org/rustdoc/write-documentation/documentation-tests.html)). `no_run` and hidden set-up lines are worth adding to `@example` (EXTENDS 0040).
- CONFIRMS ADR 0011: Rust's orphan rule keeps upstream additions safe ([reference](https://doc.rust-lang.org/reference/items/implementations.html)); people there ask for an application-level exemption ([internals thread](https://internals.rust-lang.org/t/allow-disabling-orphan-rules-for-applications/22172)), which Pynkie already grants.
- CONFIRMS ADR 0007: error codes with long explanations (example, cause, fixes in order: [E0382](https://doc.rust-lang.org/error_codes/E0382.html)); use that page shape for the explanations.

## Traps to avoid

- **Unused things as hard errors in development.** Zig rejects unused locals; users report that commenting code in and out is painful, and editor tooling inserts `_ =` discards that then hide the warning forever ([issue 335](https://github.com/ziglang/zig/issues/335), [thread](https://ziggit.dev/t/dealing-with-getting-the-same-compiler-errors-over-and-over-again/5202), search summaries). Warn in `check`; refuse at publish and under `--deny`, as ADR 0007 does for holes.
- **Specialisation as an afterthought.** Rust's is still unsound and unstable ([tracking issue](https://github.com/rust-lang/rust/issues/31844), search summary). Keep specialisation an invisible optimisation, never a way to pick a different instance.
- **Features that change meaning by being unified.** Cargo unions features across the graph and had to add resolver 2 to stop dev and build features leaking ([resolver](https://doc.rust-lang.org/cargo/reference/resolver.html)). ADR 0016's optional-peer instances are similar: installing a package must only add instances, never change which one is chosen or how code infers. Test that as an invariant.
- **Adding a name breaks a glob import** ([SemVer](https://doc.rust-lang.org/cargo/reference/semver.html)). ADR 0011 already prevents it.
- **Silently discarded results.** Rust needs `#[must_use]` opt-in per item. In Pynkie every unused pure value is dead and an `Effect` bound with `=` never runs; warn on both by default, with no annotation (EXTENDS 0002; nothing decides this warning).
- **Shipping incremental compilation with miscompiles.** Zig's is still opt-in with known miscompilations ([0.16](https://ziglang.org/download/0.16.0/release-notes.html)). Extend ADR 0005's "both modes behave the same" test to incremental against clean builds.
- **Churn without codemods.** Zig 0.17 removed or redefined several features; only one rename is auto-migrated by `zig fmt`, and a changed `@bitCast` can alter behaviour silently ([0.17](https://ziglang.org/download/0.17.0/release-notes.html)). Never change behaviour under unchanged syntax.
- **A build language that can do anything** makes caching and editor support guesswork (idea 7). ZLS did not yet work with 0.17.0, which overhauled the build system (that this is the cause is inference).

## Not covered

- Borrow checking, lifetimes and `unsafe`: no counterpart in Pynkie.
- Rust macros in depth, `dyn` dispatch, const generics.
- rust-analyzer's architecture (ADR 0009 already chose incremental queries and lossless trees).
- rustdoc intra-doc links and docs.rs hosting: relevant to [issue 127](https://github.com/dfadler/pynkie/issues/127), memory only (unverified): compiler-checked links in doc comments and automatic doc hosting for every published version.
- Zig `translate-c`, allocator design, Rust and Zig Wasm targets (see the Wasm report).
- Whether `zig fmt` trailing-comma layout control is worth copying: not researched.
