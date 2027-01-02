# Tooling talks

Source: seven auto-captioned YouTube talks. Names and numbers may be mis-heard; doubtful ones are marked (?). None is about functional languages, so every Pynkie link below is my inference.

Talk keys: [NV] https://youtu.be/nzRnWUjGJl8 · [TS] https://youtu.be/Jes3bD6P0To · [LH] https://youtu.be/tISy7EJQPzI · [CE] https://youtu.be/kIoZDUd5DKw · [GO] https://youtu.be/YPQ-aFjJX5Q · [CD] https://youtu.be/5HIyAXj1YNQ · [SG] https://youtu.be/l2R1PTGcwrE

## 1. Ideas

### Editor and code intelligence

1. **A user's view will be mis-highlighted outside the language server.** A file in a view keeps the official ending (ADR 0020), so a tree-sitter or regex grammar for Paren/Curry will parse it wrongly. Highlighting, folding, structural selection and text objects all hang off that tree [TS, NV]. Fix: generate a tree-sitter grammar from each view definition (views are already data templates), with LSP semantic tokens as the fallback. A first-line-marker check can switch grammars. ADR 0020, 0008.
2. **Generate the official Paren and Curry grammars from the same templates**, and test them against the compiler on the ADR 0020 corpus. Brunsfeld's grammars can be defined as extensions of another grammar [TS], which matches "a view is a list of changes on a base". ADR 0020.
3. **Answer the open error-recovery question in ADR 0020 with fork-and-compare recovery.** Tree-sitter forks the parse stack at an error, tries several repairs (skip one token or another) and keeps the one that survives lookahead [TS]. Because views are data, Pynkie's engine can do this once for every view. Braces and "no indentation meaning" give extra resync points. Mismatched braces remain clangd's admitted weak spot [CD], so put them in the error corpus. ADR 0020, 0009.
4. **Publish a symbol index with every package** (names, kinds, signatures, instance heads, doc line, use count). clangd splits knowledge into exact facts for the open file and a possibly stale project index, with fresh files overlaid on it [CD]. Pynkie's dependencies never change in place, so their index is never stale; only the workspace needs the overlay. Extends the instance index of ADR 0011, 0016.
5. **Complete unimported names and add the import**, including operations found through instances [CD]. Offer the same as `pynkie query search`, since agents have no completion popup. ADR 0007, 0011, 0015.
6. **Rank completions and query results by fit, not only name**: clangd multiplies match quality by usage count [CD]. Pynkie also knows the expected type and the allowed services and failure cases (ADR 0007 holes), so it can rank candidates that type-check in this effect context first. ADR 0006, 0007.
7. **Index-time facts per module, stitched at query time.** Stack graphs compute each file in isolation and reuse unchanged files; reported medians are about 5 s to index and 50 ms to query (?) [SG]. Pynkie's module-equals-path rule and lack of re-exports (ADR 0011) remove their two hardest cases, so a per-module index keyed by content hash is cheap. ADR 0009, 0011.
8. **Ship a structural "what changed" command**: list definitions added, removed or changed, as GitHub does on pull requests [TS]. Pynkie can add what a syntax diff cannot: changed effect services, failure cases, trust markers, exports. This is the ADR 0005 publish-time API diff run on any two commits. It is a reviewer's tool for agent-written code. ADR 0005, 0007.
9. **Rename must work on unsaved, multi-file state.** The demo showed a false error after a rename until every buffer was saved [NV]. Check the LSP overlay covers all edited buffers, and give `pynkie` a rename command that applies atomically. ADR 0007, 0009.
10. **Run and debug the test under the cursor** from the LSP or a command. The speaker lacks it and wants it next; he also has not set up visual debugging [NV]. A code lens plus `pynkie test <file>:<line>`. ADR 0015, 0032.
11. **Print complete diagnostics.** Inline messages were cut off and needed a second keystroke [NV]. Put the key fact first in the first line, so truncation keeps it. ADR 0003, 0007.
12. **Start with no setup, and say what is missing.** clangd needs a generated compile database, and the speaker stops it attaching without one to avoid a screen of false errors [NV, CD]. `pynkie.toml` should suffice; a missing dependency install should produce one diagnostic, never a cascade (clang gives up on an unresolved include [CD]). ADR 0007, 0015, 0024.

### Change over time

13. **Let a library ship its migration with its breaking change.** Winters' policy: no API break without a tool that rewrites callers, applied first, old API removed later [LH]. Pynkie can make the tool a data file (old name or call shape to new, like a view template) run by `pynkie upgrade`, and have `publish` require one when its API diff finds a break. Data, not code, so installing a library runs nothing. ADR 0005, 0015.
14. **Replace "semver major" with per-caller impact.** A major bump may touch nothing a given user calls [LH]. With published symbol indexes, `pynkie add` can say which of your call sites a new version breaks. It does not replace version numbers; it tells you when the bump is safe. ADR 0005, 0011.
15. **Write a compatibility promise per edition that names what users must not rely on**: trap cases in C++ include taking a library function's address and argument-dependent lookup [LH]. Pynkie candidates: failure tags and service names containing the package name, structural records, completion of `?name` holes, diagnostic text versus codes. ADR 0019, 0024.
16. **Adding a library instance or export can break an application.** ADR 0011 already notes the instance case and offers an edit. Put it in that promise, and have `publish` report it. ADR 0011.
17. **Let moved or upstreamed types be the same type, not a copy.** Abseil's pre-adopted types become aliases of the standard ones, so callers migrate one file at a time [LH]. Pynkie has no re-exports, so moving a type between packages is hard today; a narrow "moved to" alias declaration would solve it without general re-export. ADR 0011.
18. **Record fields over rolling deploys.** Required fields in a wire format broke staggered upgrades; Google settled on optional plus validation higher up [LH]. Pynkie's boundary checks (ADR 0005) and derived decoders should state what an extra or missing field does, and support defaults. I did not check whether this is already decided.
19. **Numbered, permanent guidance notes.** Google's "tip of the week" entries are cited by number in review, about 25,000 times a month (?) [LH]. Pynkie's diagnostic codes can be the same thing: stable, linkable, never renumbered, including idiom advice that is not an error. ADR 0007.

### Playground and output

20. **Playground that runs entirely in the browser.** Compiler Explorer's hard parts are 250 GB of compilers, slow node startup and sandboxing hostile code [CE]. A Rust compiler built to WebAssembly plus JavaScript output needs no server to compile or run. ADR 0009, 0005.
21. **Show source beside emitted JavaScript with linked line colours, plus a diff pane** [CE]. The source maps already exist. Add a toggle between Paren, Curry and a pasted view: the best demonstration of ADR 0020. ADR 0019, 0020.
22. **Permalinks that never rot.** Compiler Explorer never removes a compiler because old links name it [CE]. Store the compiler version in the link and load that WebAssembly build. Put the source in the URL fragment so nothing is stored. ADR 0020, 0024.
23. **Agent-facing "what did this compile to"**: `pynkie show --js <definition>`, including whether a class call was specialised and a tail call became a loop. People use Compiler Explorer to learn the cost of a new feature before adopting it [CE]. ADR 0005, 0007.
24. **Treat the compiler and language server as an attack surface.** C++ compilers could be made to read system files and load plugins [CE]. Pynkie views are data (good). State that `check`, `lsp` and `mcp` never execute project or dependency code, and test it. ADR 0007, 0020.
25. **Make features findable.** Godbolt regularly answers requests for features that already exist [CE]. Diagnostics should name the command that helps ("run `pynkie query ...`"). ADR 0007.

## 2. Pain points reported, and Pynkie's position

| Pain | Talk | Avoided? |
|---|---|---|
| A plugin per language per editor | [CD] | Yes: LSP in the binary (ADR 0015) |
| Language server needs build-system files | [NV, CD] | Yes by design (`pynkie.toml`) |
| Servers reparse whole files, spin fans | [TS] | Planned: incremental queries (ADR 0009); unmeasured |
| Regex highlighting colours types and fields inconsistently | [TS] | Not decided: no grammar plan seen in the ADRs |
| Indentation-based folding breaks | [TS] | Yes if folding uses the tree |
| Completion misses symbols not yet imported | [CD] | Not decided; cheap with idea 4 |
| Project index too big for memory (10 GB on Chromium with cquery (?)) | [CD] | Open; idea 7 keeps it on disk per module |
| Incomplete code and mismatched braces | [CD, TS] | Open (ADR 0020 says unknown) |
| Code navigation needs per-repo configuration | [SG] | Partly: easy for the compiler, absent on GitHub |
| Diamond dependencies, unsatisfiable semver | [LH] | Partly: npm allows copies, one-instance rule is stricter (ADR 0011) |
| Breaking changes with no upgrade tool | [LH] | Partly: codemods for editions (ADR 0003), not for libraries |
| Standard library is slow to change | [LH] | Editions help (ADR 0005) |
| Compiler output is hard to inspect | [CE] | Not decided; ideas 21, 23 |
| Shared links and UI unusable on phones | [CE] | No playground yet; design read-only mobile first |
| Errors handled so verbosely that people skip it, or hidden in HTTP 200 | [GO] | Yes: typed failures (ADR 0006) |
| Reflection wrappers check handler shapes only at run time | [GO] | Yes: type classes and derived instances |

## 3. Opportunities

- **Code navigation on code hosts.** GitHub needs per-language rules for its graph format [SG]. I believe that project has since been archived (from memory, unverified). Either way, Pynkie can publish an index from the compiler in a standard exchange format and host "go to definition" in its own package pages, including instance resolution, which syntax-only rules cannot do.
- **Upgrade tooling as a package-manager feature.** Winters wants library authors to ship tools and expects the tooling story to keep evolving [LH]. None of the talks shows an ecosystem that does it by default. Pynkie owns the client, the API diff and the tree (ADR 0005, 0015), so it can. Strongest opening in this batch.
- **Effect-aware review.** Syntax-level diffs list changed functions [TS]; listing changed permissions (services, trust markers) is not offered by any tool here.
- **An official server-free playground with permanent links**, doubling as the agent-free way to try views.
- **Structural editing commands for agents**: select, wrap or replace a node by tree position. Brunsfeld's field-to-getter refactor was impractical with regex [TS]. A `pynkie` rewrite command on patterns would also power idea 13. ADR 0007.
- **Service wrapping for logs, metrics and rate limits.** The Go talk builds these by stacking one handler interface [GO]. Pynkie services can be wrapped the same way; a platform should also own graceful shutdown, which Go users hand-rolled. ADR 0006, 0014.

## 4. Disagreements

- **Syntax tree or language server.** Brunsfeld says servers suit latency-tolerant features and leave editing dumb [TS]; the clangd and Neovim talks build on servers, and Neovim uses tree-sitter beside one [CD, NV]. For Pynkie: ship both.
- **Reuse the compiler, or describe name binding separately.** clangd refuses to reimplement C++ lookup and asks the compiler [CD]. Stack graphs re-encode each language's rules declaratively to get zero-config scale [SG].
- **Live at head or pinned versions.** Winters rejects semver and prebuilt binaries [LH]. Audience members raise five-year maintenance releases and want a package manager; he concedes tagging every six months or so.
- **Editor or IDE.** The Neovim speaker says IDEs are usually built around one language [NV]; Brunsfeld likes their parse-tree features but finds them slow [TS].

## 5. Talks read

- C++ Coding with Neovim, Prateek Raman, CppCon 2022, https://youtu.be/nzRnWUjGJl8. LSP and tree-sitter workflow demo.
- Tree-sitter, Max Brunsfeld, Strange Loop, https://youtu.be/Jes3bD6P0To. Incremental, error-tolerant parsing for editors.
- C++ as a "Live at Head" Language, Titus Winters, CppCon 2017, https://youtu.be/tISy7EJQPzI. Dependency management and upgrade tooling; the captions end in unrelated promotional clips.
- Compiler Explorer: Behind The Scenes, Matt Godbolt, CppCon 2019, https://youtu.be/kIoZDUd5DKw. Playground features and operations.
- Building web services in Go, Richard Crowley, GopherCon 2014, https://youtu.be/YPQ-aFjJX5Q. Mostly off-topic: HTTP handler composition, not tooling.
- Clangd: architecture of a scalable C++ language server, Ilya Biryukov, CppCon 2018, https://youtu.be/5HIyAXj1YNQ. AST plus index design and completion ranking.
- Code Nav using stack graphs, Douglas Creager, Strange Loop, https://youtu.be/l2R1PTGcwrE. Per-file, incremental name resolution built on tree-sitter.
