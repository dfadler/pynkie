# Talks, data-structure lane

Source: auto-captions of 7 talks. Names and numbers may be mis-heard; "unsure" marks the ones I doubt. "Inference" marks my own reasoning, not a speaker's claim. Talk keys:

- [V] https://youtu.be/e-5obm1G_FY
- [F] https://youtu.be/gRFjOo-ZgK8
- [G] https://youtu.be/jdn617M3-P4
- [S] https://youtu.be/pNhBQJN44YQ
- [N1] https://youtu.be/imrSQ82dYns
- [T] https://youtu.be/7BFF50BHPPo
- [N2] https://youtu.be/WT9kmIE3Uis

## 1. Ideas

### Dict, Set and persistent vector (ADR 0021 names them; ADR 0029 leaves maps and sets out of the first library)

1. **Decide Dict's iteration order before its structure.** A hash trie iterates in hash order [N1]; TS writers expect `Map`'s insertion order (inference, ADR "audience" rule). Keep it a trie and pay the cost: trie from key to slot, plus a persistent vector of entries in insertion order. [S] shows the vector trie serves this. If sorted order is chosen instead, a balanced tree gives it free. ADR 0021.
2. **Dict construction must not be n path-copying inserts.** Nash's persistent trie inserted about 20x slower than `unordered_set` and 4x slower than `set`, because every insert paid full persistence [N1, N2]. His fix (mutate in place when unshared) needs reference counts, which JavaScript lacks. Solve it as ADR 0021 solves `List`: a core builder (or an owner-token transient) used by `Dict.fromList`, `map`, `merge`, `groupBy`. ADR 0021.
3. **Do not assume the HAMT wins on JavaScript; measure.** Its speed in [N1, T] rests on a single popcount instruction and a fast hash per type. JavaScript has no popcount operator (inference), so the bit-twiddled version is the real one; Nash saw it drop from beating to trailing `unordered_set` on strings [N2]. Benchmark HAMT, persistent B-tree and red-black tree on Node before picking. ADR 0021.
4. **The hash is part of the design, not a detail.** An identity integer hash made the trie badly unbalanced and far slower to search [N1, N2]. So: a derivable `Hash` class that always runs a mixer, never identity. Seeding against collision flooding is my addition, and conflicts with deterministic iteration unless idea 1 is taken. ADR 0003, 0025.
5. **Collision buckets can be searched in order if keys have `Ord`.** Nash wants this and cannot, because C++ `unordered_set` only requires equality [N1]. Type classes let Pynkie use `Ord` when present. ADR 0003.
6. **Wide nodes, small.** 32-way is a search/update trade-off [T]; [N2] cites a developer for whom 64 was slower; Greenberg's buffered trees want fan-out of 100 to 200 for remote storage, not memory [G].
7. **Ship `Dict.merge` as a first-class tree merge.** Clojure's hash maps merge poorly; a radix-tree int map gave about 10x (unsure of benchmark) [T]. An `IntDict` or a merge that shares whole subtrees is cheap to offer early.

### Queues and sequences

8. **A `Queue` type belongs in `@pynkie/std`.** `List` is an array, so removing from the front copies (ADR 0021). Use two arrays plus a read index (banker's queue [S]). Warning (inference): [S] relies on laziness for the amortised bound. Strict Pynkie, reusing an old queue value, can repeat the reversal each time; either document the bound as single-use or use a scheduled or real-time variant.
9. **Avoid a finger tree as the deque.** Best bounds on paper, very slow in practice from pointer-chasing [S]. A ring of chunks or a persistent vector with offset is the better general sequence.
10. **Persistent vector: plan the relaxed (RRB) form or say concat is linear.** Clojure's vector neither concatenates nor slices efficiently, and `subvec` keeps the original alive [T]. This supports ADR 0021 rejecting slice views.

### Language and tooling

11. **Dev runs that continue past type errors.** Feldman: Roc reports the error, still builds, and crashes only if that path runs, which gives dynamic-style experiments without giving up types [F]. Pynkie already has `?name` placeholders (ADR 0017) and release refusal of them (ADR 0014). Extending that to a type-errored definition in `pynkie run`/`test` would suit agents too: run the tests that do not touch the broken part. ADR 0007, 0014.
12. **Or-patterns with guards.** Feldman took `A | B | C if cond` from Rust because it removes nesting and helpers [F]. ADR 0017 has guards; I found no decision on or-patterns.
13. **Optional record fields with defaults, instead of default arguments.** Elm's "default config, then update it" is clumsy; Roc lets a record omit fields the function defaults. Feldman found default arguments made library APIs worse about nine times in ten [F]. TS writers will reach for `?:`. I found no ADR on it.
14. **Active patterns** (user-defined views in a match) were raised by an audience member about F# [F]. Worth an option sheet, mainly for matching into `Dict` and foreign values. ADR 0017.
15. **One-screen answer to "`map` is not async".** A JavaScript audience member read `map` as non-blocking, and the speaker could not answer [V]. In Pynkie, `List.map` with an effectful function yields a list of unrun effects. Give that a diagnostic with a fix, and name sequential and concurrent traversal distinctly. ADR 0002, 0007, 0022.

## 2. Pain points, and whether Pynkie avoids them

| Pain point | Talk | Pynkie |
|---|---|---|
| `this` binding and shared mutation surprise JS learners | [V] | Avoided (ADR 0001, 0002). |
| Copy-on-write is linear per update | [V, S, G] | Partly. `List` still copies; ADR 0021 warns and rewrites common walks. `Dict`, vector not yet built. |
| Persistent libraries in JS (Mori, Immutable.js) are a separate world from native arrays | [V] | Avoided for `List` (`readonly A[]`). Open for `Dict`: what is it in `.d.ts`, and how does a `Map` cross? ADR 0019, 0021. |
| Untyped JS made large redesigns slow; tests were thrown away each time | [F] | Avoided (types). Idea 11 covers the prototype-speed cost. |
| Typed languages are slower for prototypes under about a month | [F] | Not yet. Idea 11. |
| Breaking compiler upgrade (Elm 0.18 to 0.19) was the top cost | [F] | Mostly avoided: per-package editions (ADR 0005). Library API breaks still need a codemod story. |
| Package versions lie about breakage | [F] (praising Elm) | Avoided: publish-time API diff (ADR 0005, 0011). |
| Small ecosystem; every SaaS tool (error tracking, APM) needs a hand-written client | [F] | Mitigated by typed npm foreign code (ADR 0005, 0028, 0037). Cost per binding remains. |
| Too few types usable as dictionary keys | [F] | Avoided if `Dict` keys go by derived instances (ADR 0003). |
| Chaining file, HTTP, file errors needs a wrapper error type | [F] | Avoided: open failure cases (ADR 0006). |
| Haskell: poor errors, four formatters, replace the standard prelude, many library choices | [F] | Avoided on errors by intent, one binary (ADR 0015), small std. |
| No good book for professionals building a service in Haskell | [F] | Not addressed by any ADR I read. |
| Back-end incremental adoption is much harder than front-end | [F] | Helped: compiles to JS and calls in both directions, so one process, no service split (ADR 0005). |
| Rails app too brittle to make incremental scaling changes | [F] | Types help; see opportunity 2. |
| Balanced-tree code is unreadable and deletion is the hard part | [T, N1] | Library's job. Test it by differential property tests (ADR 0021, 0025). |
| Interfaces can be declared but laws like FIFO cannot | [T] | Partly: contracts as test functions (ADR 0037). Extend the same pattern to collection laws. |
| Persistent trees hit cache misses; behaviour depends on the VM's layout | [S, N1, N2] | Arrays help `List`. Benchmark trees on V8 and JavaScriptCore both. |
| Deep recursion (e.g. red-black, trie walks) | [S] (implicit) | Avoided (ADR 0013). |

## 3. Opportunities

1. **Immutable collections that look native to TypeScript.** [V] sends JS users to Mori or Immutable.js, which speak their own API. A `Dict` exported as `ReadonlyMap<K, V>`, with no conversion on the way out, would be a library TypeScript users could adopt alone. Cost to solve: a structure that implements the `ReadonlyMap` interface. ADR 0019.
2. **"Port one brick, prove it behaves the same."** NoRedInk escaped a database limit by rewriting chunks with identical behaviour, then changing them [F]. Pynkie could ship this: run a TypeScript function and its Pynkie port on generated inputs and report differences. ADR 0021 already needs that harness for faster core replacements; expose it to users (ADR 0025, 0037).
3. **Typed SQL and typed wire, checked end to end.** Queries checked against the live schema plus generated client codecs meant a column change failed a front-end test [F]. Client and server in one language removes the generator; checked SQL is the missing half.
4. **Cheap snapshots as a product feature.** Nash held a 3-to-4-dimensional grid of scenario variants sharing data [N2]; Greenberg snapshots a map in Redis for free and survives restarts (hitchhiker trees, datacrypt) [G]. A `Dict` with stable node identity could support fast diff, undo, UI change detection and dev-reload state.
5. **Batching as a library type.** Hitchhiker trees buffer writes and flush when the caller chooses: fewer than one IO per insert, at the price of a longer pause [G]. A persistent on-disk or KV store over effects is a gap in the JS ecosystem (inference).
6. **A component gap is felt early.** Elm users had no calendar picker with the needed traits and fell back to interop [F]. Typed bindings to React components matter more than their count.
7. **Hiring and niche appeal.** Feldman ranks ease of hiring as Elm's top benefit [F]. TS-first syntax lowers Haskell-style onboarding cost (he saw boot-camp hires learn Elm in a week, not Haskell).

## 4. Disagreements

- **Persistent structures or opportunistic mutation.** [S, T, N1, N2, G] build on structural sharing; Feldman says Roc uses flat arrays plus compile-time in-place update and expects copying to be rare, unproven at scale [F]. ADR 0021 deferred the latter because JS has no reference counts.
- **Reference counting.** Nash finds it what enables in-place update; an audience member reports atomic counts getting costlier on newer hardware (captions unclear) [N2].
- **Red-black trees.** [S, T] call them a fine, fast default; [N1, N2] say depth and recolouring copies make a 32-way trie better; an audience member asks why not B-trees [N2].
- **Finger trees.** "Ideal" in theory, bad in practice, and Haskell reportedly has special support (claim doubtful) [S].
- **Is `log32 n` constant?** [S] says effectively yes; [N2] keeps it as logarithmic but small.
- **Paradigms.** Vakil: none is better in general [V]. Feldman: all-in on pure FP paid off, though mostly because of types for the first switch, and TypeScript would have been chosen today [F].
- **Default arguments.** Elixir has them; Feldman thinks they worsen its library [F].

## 5. Talks read

- [V] Anjana Vakil, "Learning Functional Programming with JavaScript" https://youtu.be/e-5obm1G_FY : beginner introduction; mostly off-topic beyond JS learner pain.
- [F] Richard Feldman, "Millions of Users, Purely Functional Code" https://youtu.be/gRFjOo-ZgK8 : adoption of Elm and Haskell, Roc design Q&A; the richest talk here.
- [G] David Greenberg, "Hitchhiker Trees" https://youtu.be/jdn617M3-P4 : write-buffered persistent B+ trees for remote storage.
- [S] Daniel Spiewak, "Functional Data Structures in Scala" https://youtu.be/pNhBQJN44YQ : list, banker's queue, finger tree, red-black, vector trie, cache locality.
- [N1] Phil Nash, CppCon 2017, persistent HAMT https://youtu.be/imrSQ82dYns : short version with benchmarks.
- [T] Mohit Thatte, Clojure data structures https://youtu.be/7BFF50BHPPo : tries to HAMT to vectors, limits of each.
- [N2] Phil Nash, C++Now 2017, same topic, longer https://youtu.be/WT9kmIE3Uis : code, concurrency by atomic root swap (mostly C++ specific).

Unsure: "data.int-map" author (Zach Tellman), "datacrypt" spelling, the micro-benchmark tool ("nonius"), Nash's insert ratios (captions).
