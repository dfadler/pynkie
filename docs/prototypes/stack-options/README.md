# Option sheet: stack safety (issue 37)

Prepared for the maintainer to decide from. Nothing here is decided. It builds on
[the stack-safety report](../../../reports/Wasm%20and%20stack%20safety%20for%20Pynkie.md), its
[notes](../../../research_notes/Wasm%20and%20stack%20safety%20for%20Pynkie/stack_safety_techniques.md) and
`nontail-bench.mjs` beside them, and on the earlier prototype on branch `prototype/effect-rows-stack-safety`.

**Terms.** *Direct* code is ordinary recursion on the engine's stack. A *twin* is a second compiled
version of a function that keeps its frames on a heap array and is run by a *driver* loop, so its depth is
bounded by memory. *Spilling* is a direct function handing a call to the callee's twin once a depth
counter passes the *limit*. *Routing* a call means entering the callee's twin through the driver instead
of calling it natively.

## Claims this sheet rests on

| Claim | Source | Status |
|---|---|---|
| A depth check in direct code costs 0 to 16% while shallow; spilling to a twin completes recursion a million deep | report; `nontail-node.txt`, `nontail-bun.txt` | verified by the report's runs, one machine; shallow cost re-measured here at -5% to +23% on different workloads |
| One driver holding every function in one `switch` stops scaling between 100 and 5,000 functions | `scale-bench.mjs`, `results.txt` here | verified, one machine, Node 24 and Bun 1.3.9 |
| Routing calls to unknown functions through a flat-stack driver costs about the same as calling them natively | same | verified for leaf functions and one recursive callback; closures with captured variables and partial application not measured |
| The cause of the single-switch cliff is an engine limit on the size of functions it will optimise | inference from the timing | unverified. `node --allow-natives-syntax scale-bench.mjs` prints V8's status word, but the driver runs under on-stack replacement, so the word was inconclusive |
| Engine stack depth varies with optimisation tier (15,535 to 124,343 frames for one function on Node) | report's notes, section 4 | verified by the report, not re-run |
| One JavaScriptCore bug aborted the process on overflow instead of throwing | report's notes (WebKit bug 307229, read as a search summary) | unverified |
| Firefox and Safari behave like Node and Bun | none | unverified; nothing here ran in either |
| What other languages do (js_of_ocaml, Elm, PureScript, Gleam, GHC, Gambit, Hoot, Koka, OCaml, Stopify) | report's notes, with links there | as marked there; statements below tagged "from memory" were not sourced by anyone |

## New measurements

Script [`scale-bench.mjs`](scale-bench.mjs), raw output in [`raw/`](raw/), spread in
[`results.txt`](results.txt) (made by `summarize.mjs`). Apple M3 Pro, Node 24.21.0 and Bun 1.3.9, five
process runs per engine, each cell a median of 7 after 5 warm-ups. Figures below are **minimum to maximum
across the five runs**, in nanoseconds per call. Other sessions were using the machine, so run-to-run
spread is wide (often 30%, sometimes 2x). Function bodies are a few operations long.

### Gap 1: the driver at program size

`fib(30)` (2.7 million calls, depth 30) spread over N generated functions, H of which are ever called.

| Encoding of the twin | N=4 | N=1,000, 4 hot | N=5,000, 4 hot | N=1,000, all hot | N=5,000, all hot |
|---|---|---|---|---|---|
| **Node** one driver, one `switch` | 4.3-5.4 | 6.5-8.9 | **48-75** | **48-62** | **49-61** |
| Node one driver per 64 functions | 6.8-8.7 | 6.5-7.7 | 6.6-10.8 | 6.3-8.5 | 6.5-8.9 |
| Node function table (`pc = pc()`) | 9.1-14.7 | 9.0-15.4 | 11.9-19.4 | 9.1-10.6 | 9.5-16.5 |
| Node frame records | 12.6-18.8 | 12.0-22.3 | 12.5-25.0 | 20.0-29.7 | 21.1-29.5 |
| **Bun** one driver, one `switch` | 3.4-4.2 | **25-32** | **28-36** | **29-37** | **27-34** |
| Bun one driver per 64 functions | 3.7-4.1 | 3.7-4.5 | 3.8-4.6 | 4.0-5.4 | 3.7-6.4 |
| Bun function table | 8.4-9.5 | 8.6-13.2 | 8.7-11.0 | 8.7-11.5 | 8.3-13.7 |
| Bun frame records | 5.8-8.3 | 6.0-8.6 | 6.3-9.1 | 14.2-17.0 | 13.7-20.0 |

Worst case for split drivers, where every call and every return crosses from one driver to another
(N=5,000, all hot): one driver per 64 functions 19.9-28.2 (Node), 12.1-15.0 (Bun); function table
9.5-12.4, 8.2-9.7; frame records 20.5-22.6, 13.1-14.8.

- **The report's fastest encoding does not survive program size.** One `switch` for the whole program
  is about 10 times slower once it holds 5,000 functions on Node, and about 7 times slower from 1,000 on
  Bun, even when only four functions run.
- **Splitting the driver fixes it.** One driver per 64 functions costs the same at 5,000 functions as at
  4. A call that leaves its driver costs about 3 to 4 times a call that stays, so how functions are grouped
  (by recursive group, then by module) matters.
- **A function table is size-independent and grouping-independent**, at 1.4 to 2.5 times the split
  switch. It needs no whole-program numbering.
- **Frame records get 1.7 to 2.9 times slower when many functions are live**, because the driver's
  `resume` call sees many classes.
- Plain recursion ran at 0.5-1.0 here because the engines inline calls between distinct small
  functions; self-recursive `fib` in the report ran at 2.1 (Node) and 1.3 (Bun). Against the report's
  baseline the split switch is 3 to 5 times direct code and frame records up to 15 times; against the
  inlined rows here every twin is 5 to 40 times. This workload is the worst case: nothing but calls.

### Gap 2: calls to unknown functions

`foldr f z xs` where `foldr` does not know `f`. K different functions are passed to the same `foldr`.
In the report's flat twin, `f` was called natively, which is unsound unless `f` is shallow. "Routed"
enters `f`'s twin through the driver (`op = f.op`). ns per list element, min to max.

| Case | plain | direct + depth | flat, native call | flat, routed | frames, routed |
|---|---|---|---|---|---|
| Node, leaf `f`, 1,000 long, K=1 | 9.3-14.5 | 8.7-12.9 | 5.9-9.0 | 6.1-8.3 | 16.7-22.1 |
| Node, leaf `f`, 1,000 long, K=100 | 12.0-16.3 | 12.3-16.5 | 9.2-12.4 | 7.0-8.7 | 16.2-18.1 |
| Node, leaf `f`, 1,000,000 deep | overflow | 8.0-10.6 (spills) | 7.1-11.7 | 8.3-19.4 | 24.4-33.8 |
| Node, recursive `f`, 1,000 long | 80-113 | 92-119 | unsound | 162-368 | 336-546 |
| Node, recursive `f`, 100,000 deep | overflow | 163-261 (spills) | unsound | 160-271 | 349-491 |
| Bun, leaf `f`, 1,000 long, K=1 | 6.2-8.8 | 6.3-8.1 | 5.4-11.1 | 6.0-9.4 | 8.6-12.3 |
| Bun, leaf `f`, 1,000 long, K=100 | 8.7-13.5 | 9.3-14.1 | 7.2-13.9 | 5.5-9.8 | 11.9-25.3 |
| Bun, leaf `f`, 1,000,000 deep | overflow | 6.4-10.9 (spills) | 5.8-7.5 | 6.4-9.8 | 8.1-18.1 |
| Bun, recursive `f`, 1,000 long | 55-119 | 62-117 | unsound | 115-209 | 187-416 |
| Bun, recursive `f`, 100,000 deep | overflow | 118-215 (spills) | unsound | 119-185 | 195-417 |

"Recursive `f`" is `f t acc = acc + sum t` over a 15-node tree, so one element is 33 calls.

- **Routing an unknown call costs nothing measurable in a flat-stack twin**: medians within -26% to
  +16% of the unsound native call, and faster once the call site sees several functions, because a
  `switch` on an integer does not degrade the way a native call to many targets does.
- **A whole computation run in the flat twin, callback included, costs about 2 times direct code**
  (medians 174-198 against 87-90 on Node, 119-124 against 60-61 on Bun). Frame records cost 3.3 to 4.4
  times.
- **Passing the depth through an unknown call costs -5% to +23% while shallow** (medians), in line with
  the report.

### Still open

- Realistic function bodies. Every figure is a tiny body where call overhead dominates; real code
  should show smaller ratios, and that is not measured.
- Firefox (SpiderMonkey) and Safari. Bun stands in for JavaScriptCore.
- Closures that capture variables, partial application, and calls with the wrong number of arguments,
  which a routed call must also handle.
- How well a compiler can group functions into drivers on a real call graph.
- Code size on real code. On the generated `fib` functions the twin's source is 4.1 to 4.8 times the
  direct function's (188, 197 and 223 characters against 46 with whitespace removed, for switch,
  function table and frame record), so direct plus twin is 5 to 6 times. That is one tiny function
  with two call sites, not a size estimate.

## Decisions

Layers already settled by ADR 0005 or uncontested in the report sit under all of these: self tail calls
become loops, tail calls go through the compiler's tail-call removal, and list-building recursion is
made iterative (tail recursion modulo cons), which is faster than the naive code (Koka 1.0 to 2.1 times,
3 times in the report's JavaScript run). The decisions below concern what is left: tree walks, `foldr`
with an arbitrary function, mutual non-tail recursion, recursion through callbacks.

### 1. What the language promises about non-tail recursion depth

**1a. A language guarantee: recursion depth is bounded only by memory, on every target.**
Optimises: programs mean the same thing everywhere; structural recursion over any data is safe to
write and safe for a coding agent to generate (ADR 0007); no "works on small input" failures. Costs:
every target must implement a twin or equivalent, so the code-size and encoding decisions below become
mandatory, and the first native target inherits the obligation. Run-time cost while shallow is the
depth check (0 to 23%); past the limit, about 1 to 2 times direct code with a flat twin. Who chose it:
GHC (heap-allocated stack, including its JavaScript backend), Gambit, Guile Hoot on WebAssembly, Racket
and Go (growable stacks; from memory). They pay by owning the stack everywhere; Pynkie's twin pays only
past the limit.

**1b. A guarantee per target: the specification requires it of JavaScript and lets other targets
declare a limit.**
Optimises: ships the JavaScript guarantee without committing a future native or embedded target.
Costs: a library tested on JavaScript can overflow on another target, so portable code must be written
for the weakest one, which in practice makes the guarantee unusable for libraries. Who chose it: Scheme
in effect (the standard requires proper tail calls only; deep recursion is per implementation), Kotlin
and Scala across JVM, JavaScript and native. Their answer is "know your target".

**1c. A documented limit: at least N frames, with a catchable or reportable overflow.**
Optimises: the simplest compiler, the smallest output, ordinary debugging. Costs: the failure this
ticket exists to remove. The limit cannot be stated honestly on JavaScript, because measured depth for
one function ranged from 15,535 to 124,343 on one engine depending on optimisation tier. Who chose it:
Elm, Gleam, PureScript, OCaml before 5, js_of_ocaml in its default mode. They answer with library
tricks (Elm's `foldr` switches to reverse-then-fold after about 2,000 elements, PureScript's `foldr`
reverses first, OCaml libraries unrolled `map` then switched) and with `tailRecM`-style explicit loops,
and each still has open overflow reports.

**1d. A guarantee for everything the compiler compiles, with foreign frames as the stated exception.**
A refinement of 1a: depth is unbounded through Pynkie code, and each re-entry from foreign code (a
JavaScript function that calls back into Pynkie) gets a fresh budget on top of whatever native stack
the foreign frames used. Optimises: an honest guarantee, since no encoding can move a JavaScript frame
to the heap. Costs: recursion that alternates Pynkie and foreign frames many thousands deep can still
overflow; this needs one sentence in the specification. Who chose it: js_of_ocaml (effects cannot cross
a JavaScript frame), GHC's JavaScript backend, Stopify.

### 2. Encoding of the twin, for development and release builds

ADR 0005 requires the two build modes to behave identically, so both must be unbounded or neither. The
encodings can differ only if nothing observable differs (decision 3 covers the limit).

**2a. Different encodings: frame records in per-module development builds, split-switch flat stack in
whole-program release builds.**
Optimises: release speed (split switch 3.6-10.8 against frame records 5.8-32.2 in gap 1; 2 times
direct code against 3.3-4.4 on the recursive callback) while development builds need no cross-module
numbering. Costs: two code generators to keep in agreement, and a class of bug that appears in only one
build mode; development builds are 1.5 to 3 times slower past the limit, though only there. Who chose
it: js_of_ocaml keeps several modes (default, `cps`, `double-translation`) and tests each; their
changelog shows a steady stream of mode-specific stack fixes.

**2b. One encoding for both: flat stack with a function table (`pc = pc()`), return points pushed as
function references.**
Optimises: one code generator, identical behaviour by construction, no numbering, so it works per
module; cost independent of program size and of how functions are grouped (8.2-19.4 everywhere,
including the cross-driver worst case). Costs: 1.4 to 2.5 times the split switch when calls stay
inside one driver; one small function per return point, which is the largest of the three in source
(though whole-program builds can still merge). Who chose it: Gambit-JS (every basic block a function,
driver `while (pc) pc = pc()`) and GHC's JavaScript backend (`c = c()`); both report it as acceptable
for code that runs on it all the time, where Pynkie would use it only past the limit.

**2c. One encoding for both: flat stack with one switch driver per module (or per recursive group),
and a shared outer loop between drivers.**
Optimises: the fastest measured encoding that scales (3.6-10.8 while calls stay in one driver), with a
natural per-module unit: a module's driver is compiled with the module, and codes are a module number
plus a local number, so no whole-program pass is needed. Release builds may regroup functions across
modules for speed without changing the protocol. Costs: 12-28 when every call crosses drivers, so
recursion that ping-pongs between modules is slower than 2b; a module with thousands of functions must
be split further (the single-switch cliff: 25-75). Who chose it: no production compiler found using
exactly this; it is the report's flat stack plus the measured fix. Hoot and GHC's WebAssembly backend
are the nearest (explicit stacks, compiled per function).

**2d. No twin: heap stack for all code, always.**
Optimises: one version of every function, no depth counter, smallest output. Costs: every call pays
the driver, 3 to 5 times direct code at best on call-heavy code here, 14 to 18 times in the earlier prototype;
foreign callers need a wrapper for every exported function; debuggers show the driver, not the program.
Who chose it: Gambit, GHC, Hoot. They accept the cost because their languages need the heap stack
anyway (laziness, first-class continuations); Pynkie does not.

### 3. The depth limit

Identical behaviour across build modes means the limit must not be observable: results, effects and
errors must not depend on it, only speed.

**3a. One fixed limit in counted calls, the same on every runtime (the measurements used 2,000).**
Optimises: predictability and testability; the twin path can be exercised in tests by lowering the
limit. Costs: the limit counts calls, not bytes, and frame size varies with the function and the
engine tier. The earlier prototype overflowed at a limit of 5,000 on a cold run and passed at 8,000
once warm. A safe fixed limit must be low (js_of_ocaml bounces every 50 tail calls; Elm switches at
about 2,000 elements), which moves more code onto the 2-times-slower path. Answer to the cost: with a
flat twin, spilled code is about 1 to 2 times direct, so a conservative limit is cheap.

**3b. A limit set per runtime at start-up, by probing the stack once.**
Optimises: uses the stack actually available (Bun gave about 4 times Node's depth; a Node worker thread
can be given 1 GB). Costs: probing measures cold frames, which are larger than optimised ones, so it is
safe but not tight; start-up cost of one deliberate overflow, which itself relies on the overflow being
catchable (decision 4); behaviour is the same but timings differ per machine. Who chose it: no
JavaScript-targeting compiler found; native runtimes that read the stack bounds from the operating
system are the analogue.

**3c. A limit weighted by frame size: the compiler adds each function's estimated frame cost instead
of 1.**
Optimises: a budget in something close to bytes, so a function with forty locals and one with two are
both safe under one number. Costs: the estimate is the compiler's, the frame is the engine's; needs a
safety factor, and is only as good as 3a with a lower limit. Who chose it: native compilers with stack
probes (Go's function preamble compares the stack pointer to a limit; from memory). On a native target
this becomes exact.

**3d. A conservative fixed default (3a) that the build or the host can raise.**
Optimises: safe everywhere by default, fast on Node servers that run in a worker with a large stack.
Costs: a configuration knob, and a raised limit on the wrong runtime turns back into an engine
overflow; the knob must be per deployment, never per library. Who chose it: js_of_ocaml (`tc_depth`),
Node (`--stack-size`, worker `stackSizeMb`).

### 4. Restart on overflow

Run plain recursion with no counter; on the engine's overflow error, run the computation again in the
twin. Measured in the report: no cost while shallow, 2% to 44% more than spilling when deep.

**4a. Never. The depth counter is the only trigger.**
Optimises: soundness and portability; nothing depends on the engine reporting overflow, and nothing
runs twice. Costs: the depth check, 0 to 23% on shallow call-heavy code, and the limit of decision 3.
Who chose it: Stopify and Spock use counters; the report found no production compiler that relies on
catching the overflow alone.

**4b. Only where the compiler has proved the code pure and free of foreign calls; the counter
everywhere else.**
Optimises: zero overhead on the hot pure kernels (numeric recursion, tree folds), which the type
system already identifies because effects are values (ADR 0002). Costs: still depends on a catchable
overflow, with one JavaScriptCore abort on record (unverified); work done before the overflow is
repeated, at most once per restart; a foreign function called from pure code breaks the proof unless
foreign purity is declared and trusted; overflow depth varies with tier, so timing is less
predictable. The two build modes still behave identically, because pure code has no observable
difference between running once and running twice.

**4c. As a backstop behind the counter: counter first, and if the engine overflows anyway inside a
pure region, restart instead of crashing.**
Optimises: robustness against a limit that turned out too high (decisions 3a and 3d), at no cost on
the normal path. Costs: the catch must not hide a real compiler bug, so it should report in
development builds; in effectful code it can only turn the overflow into a defined Pynkie error, not
recover. Who chose it: wasm_of_ocaml and OCaml turn engine overflow into a language exception
(`Stack_overflow`); whether wasm_of_ocaml always does is unconfirmed in the notes.

### 5. Effects and the sequencing class's stack-safe loop

ADR 0005 makes a stack-safe loop a required operation of the sequencing class. Effects are values, so
running one is an interpreter loop in the runtime, which is a driver already.

**5a. Keep both: the class's loop for effectful code, the twin for pure code.**
Optimises: each mechanism does what it is good at; library authors of new sequencing types have an
explicit obligation the compiler can check. Costs: users still must know to write effectful recursion
through the loop operation (the `tailRecM` burden PureScript and Scala's cats carry), and a recursive
`do` block written naively builds a deep chain of binds. Answer to the cost: the effect runner keeps
its continuations on a heap stack, so a deep chain of binds is depth in the runner, not on the engine
stack; this is how Scala's cats-effect and ZIO, and PureScript's `Aff`, are stack-safe (from memory).

**5b. One mechanism: the effect runner and the twin driver share the same heap stack and loop.**
Optimises: recursion that mixes pure calls and effect steps has one depth budget and one
implementation; a pure function called from an effect step past the limit spills into the stack the
runner already owns. Costs: couples the effect runtime to the code generator's twin encoding, so
decision 2 constrains ADR 0006's effect design and the reverse; asynchronous effects suspend the
driver, so the heap stack must be per fiber, not global (the benchmark's single global stack is not
enough). Who chose it: GHC (one stack per Haskell thread, shared by pure and `IO` code), Hoot.

**5c. Demote the class's loop from "users call it" to "the compiler uses it": recursive effectful
definitions are compiled onto it automatically.**
Optimises: removes the `tailRecM` burden entirely; the class operation stays required (ADR 0005 is
unchanged) but becomes an implementation contract. Costs: the compiler must recognise recursion
through bind for any instance of the class, including user-defined ones, which only works if the
class's laws make the rewrite valid; needs a prototype. Who chose it: none found for user-defined
sequencing types; Koka and OCaml 5 avoid the problem by making effects direct-style.

### 6. Foreign calls

**6a. Foreign code is a leaf: a foreign function is called natively from both direct code and the
twin; a Pynkie function passed to foreign code is wrapped so each re-entry starts a nested driver with
a fresh depth budget.**
Optimises: ordinary JavaScript interop, no cost on foreign calls that do not call back. Costs: each
re-entry consumes native stack that cannot be reclaimed, so depth through foreign callbacks is bounded
(the exception stated in 1d). The earlier prototype named this case and left it unprotected. Who chose
it: js_of_ocaml (`wrap_callback`), GHC's JavaScript backend.

**6b. 6a plus compiler-provided replacements for the common higher-order foreign entry points.**
Array `map`, `reduce`, `sort` with a comparator and similar are bound to Pynkie implementations with
twins rather than to the host's versions, so recursion through them stays unbounded. Optimises: closes
the largest practical hole in 6a. Costs: a list of shims to maintain, and host versions may be faster
on shallow input. Who chose it: Stopify ships shims for higher-order built-ins for the same reason.

**6c. Foreign declarations state whether the function can call back, and the type checker enforces a
wrapper only where it can.**
Optimises: no wrapper cost and no depth-counter reset on foreign calls declared non-re-entrant; makes
4b's purity proof possible across foreign calls. Costs: a declaration the compiler cannot verify, in
line with ADR 0005's typed foreign code, where foreign types are already trusted.

### 7. Code size: every function compiled twice

Crude figure here: the twin's source is 4 to 5 times the direct function's on a tiny body. Published:
js_of_ocaml's CPS mode adds about 20% (search summary in the notes); Stopify, which makes every
function resumable in place, 8 times. Twins are needed only for functions that can be on the stack
when depth is exceeded.

**7a. Twins for everything; rely on minification and compression.**
Optimises: simplicity, and no analysis whose mistake would be an overflow. Costs: the largest output;
unmeasured at real size. Who chose it: js_of_ocaml `double-translation` in its first form.

**7b. No twin for functions proved shallow: a function that makes no non-tail call into a recursive
group (after tail-call removal and inlining) is called natively by the twin, as a leaf.**
Optimises: removes twins for what is most of a typical program (accessors, arithmetic, constructors,
non-recursive glue), with depth bounded by the longest non-recursive call chain, which is known at
compile time and added to the limit's safety margin. Costs: a call-graph analysis; calls to unknown
functions defeat it unless the function's type says it is shallow; per-module builds know less than
whole-program builds, so they emit more twins, which is allowed because twins are not observable. Who
chose it: js_of_ocaml now generates the second version only for functions that may run below an effect
handler (changelog entry 2441), the same idea for a different property.

**7c. 7b plus a "shallow" marker in function types or in module interfaces, inferred and exported.**
Optimises: lets higher-order code skip twins and routing when the argument is known shallow, and lets
per-module builds match whole-program precision. Costs: one more inferred property in interfaces;
changing a function from shallow to recursive changes its interface and recompiles dependants. Who
chose it: Koka's `fip` and `fbip` keywords declare bounded stack use (a stronger property); OCaml's
`[@tail_mod_cons]` is the per-function analogue.

**7d. Twins generated lazily: ship direct code, and load or generate a module's twins the first time
a spill happens.**
Optimises: start-up size for programs that never recurse deeply. Costs: a spill becomes asynchronous
on the web unless twins are already downloaded, which the driver cannot wait for; workable on servers
and command-line tools, not in a browser's synchronous code. No language found doing this.

### 8. Native and WebAssembly targets

ADR 0005 makes native a later target through a target-neutral middle stage. The report measured that
WebAssembly does not remove the limit: frames share the JavaScript stack and overflow as the same error.

**8a. The guarantee is target-neutral and each target picks its mechanism: twins on JavaScript and on
WebAssembly today, growable or segmented stacks on native.**
Optimises: one language meaning (decision 1a); native pays almost nothing, because a native runtime
owns its stack and can grow it (a guard check per call, as Go does; from memory). The middle stage must
keep "this call is non-tail and may be deep" visible rather than baking the twin in. Costs: the twin
transformation must live after the middle stage, per target.

**8b. On WebAssembly, twins now and stack switching when it ships.**
Optimises: tail calls are already free there (`return_call`), and stack switching would let a deep
call continue on a fresh stack with no twin. Costs: stack switching is at phase 3, behind a flag in
Chrome, partial in Firefox, nothing found for Safari; no language has published the
chain-of-continuations design. Who chose it: wasm_of_ocaml ships CPS today and a `native` effects mode
for engines with the flag; Hoot chose explicit stacks and does not wait.

**8c. The twin is expressed in the middle stage, once, for every target.**
Optimises: one implementation, tested once; a new target gets the guarantee for free. Costs: native
targets carry twins they do not need (code size and the depth check), and the middle stage stops being
neutral about stack layout. Who chose it: Hoot and GHC do the equivalent (their intermediate forms are
already stack-explicit).

## Summary

| # | Decision | Options | What the measurements add |
|---|---|---|---|
| 1 | What is promised | 1a language guarantee; 1b per target; 1c documented limit; 1d guarantee with foreign frames excepted | A limit cannot be stated on JavaScript (depth varied 8 times with tier); the guarantee costs 0-23% shallow, about 1-2 times past the limit |
| 2 | Twin encoding | 2a frames for development, split switch for release; 2b function table for both; 2c per-module switch for both; 2d heap stack always | Single whole-program switch fails at size (25-75 ns against 3.4-8.9); split switch 3.6-10.8, 12-28 across drivers; function table 8.2-19.4 flat; frames 5.8-32.2 |
| 3 | Depth limit | 3a fixed; 3b probed per runtime; 3c weighted by frame size; 3d fixed default, raisable | Fixed call-count limits were fragile in the earlier prototype (5,000 failed cold, 8,000 passed warm); a low limit is cheap with a flat twin |
| 4 | Restart on overflow | 4a never; 4b proved-pure code only; 4c backstop behind the counter | Zero cost shallow, 2-44% over spilling when deep (report); depends on a catchable overflow |
| 5 | Effects | 5a class loop and twin side by side; 5b one shared heap stack; 5c compiler targets the class loop | Not measured; 5b needs a stack per fiber |
| 6 | Foreign calls | 6a leaf plus wrapped callbacks; 6b plus shims for higher-order built-ins; 6c re-entrancy declared in foreign types | Routing unknown Pynkie calls is free (-26% to +16%); foreign frames cannot be routed |
| 7 | Code size | 7a twins for all; 7b none for proved-shallow functions; 7c shallow marker in interfaces; 7d lazy twins | Twin source 4-5 times a tiny direct function; real size unmeasured |
| 8 | Native and WebAssembly | 8a guarantee neutral, mechanism per target; 8b twins on WebAssembly until stack switching; 8c twin in the middle stage | WebAssembly shares the JavaScript stack (report); native not measured |

Decisions 1 and 2 gate the rest: 1c makes 2 to 8 unnecessary, and the choice in 2 fixes what 5b and
7b have to work with.
