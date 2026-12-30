# Recursion depth is bounded only by memory, on every output target

Recursion through Pynkie code never overflows the stack: a tree walk or a `foldr` over any amount of data runs until memory runs out. Every function that can be deep is compiled twice, once as direct code and once as a twin that keeps its frames on a heap stack, and a call past a depth limit continues in the twin. We chose this so that a program means the same thing on every target and in both build modes (ADR 0005), and so that structural recursion is safe for a person or a coding agent (ADR 0007) to write without knowing the input's size.

## Decisions

- **Promise:** depth is unbounded through everything the compiler compiles, on every target. Foreign frames are the one exception: each re-entry from foreign code into Pynkie gets a fresh depth budget on top of the native stack the foreign frames used, so recursion that alternates Pynkie and foreign frames many thousands deep can still overflow.
- **Twin encoding:** a flat heap stack with one switch driver per module or recursive group, and a shared outer loop between drivers. Both build modes use it. The encoding is not observable, so a release build may regroup functions and a later compiler may change it.
- **Depth limit:** one fixed, conservative limit in counted calls, the same on every runtime. It affects speed only, never results, effects or errors. Tests may lower it to exercise twins.
- **Engine overflow:** the counter is the trigger. If the engine overflows anyway, pure code restarts in the twin, effectful code gets a defined Pynkie error, and a development build reports it as a compiler defect.
- **Targets:** the guarantee is target-neutral and each target picks its mechanism: twins on JavaScript and WebAssembly, a growable stack on native. The middle stage records that a call is non-tail and may be deep; it does not contain twins.
- **Effects:** pure and effectful code share one heap stack per fiber, so recursion that mixes pure calls and effect steps has one depth budget. The sequencing class's stack-safe loop (ADR 0010) stays a required operation, and the compiler puts recursive effectful definitions onto it; users do not call it by hand. A prototype must confirm this for user-defined sequencing types.
- **Foreign calls:**
  - a foreign function is called natively, as a leaf, and a Pynkie function passed to foreign code is wrapped so each re-entry starts a nested driver;
  - the common higher-order functions (`map`, `reduce`, `sort` with a comparator and similar) are Pynkie implementations with twins, not the host's;
  - a foreign declaration states whether the function can call back into Pynkie. The compiler trusts it, as it trusts foreign types, and wraps only where it can.
- **Code size:** a function proved shallow gets no twin and is called natively. "Shallow" is inferred and exported in module interfaces, so per-module builds and higher-order code are as precise as a whole-program build.

## Considered Options

- **A documented limit with a reportable overflow (Elm, Gleam, PureScript):** the failure this decision removes, and no honest limit exists on JavaScript, where measured depth for one function varied eightfold with the engine's optimisation tier.
- **A guarantee on JavaScript only:** a library tested there can overflow elsewhere, so portable code is written for the weakest target.
- **A heap stack for all code, always (GHC, Gambit, Hoot):** every call pays the driver, 3 to 5 times direct code at best here.
- **Different encodings per build mode; a function table (`pc = pc()`):** two generators to keep in agreement, or 1.4 to 2.5 times slower than the switch inside one driver.
- **A limit probed at start-up, weighted by frame size, or raisable by the host:** timings vary per machine, the estimate is not the engine's frame, or a raised limit on the wrong runtime is an overflow again.
- **Restart on overflow as the only trigger, or for proved-pure code without a counter:** depends on every engine reporting overflow catchably.
- **The class's loop for effects and twins for pure code, kept apart:** two depth budgets, and users must know to write effectful recursion through the loop (`tailRecM`).
- **Twins for everything; twins loaded lazily:** the largest output, or a spill that a browser's synchronous code cannot wait for.
- **Twins expressed in the middle stage:** native targets carry twins and depth checks they do not need.

## Consequences

- While shallow, the cost is the depth check, measured at 0 to 23% on call-heavy code; past the limit, about 1 to 2 times direct code.
- Recursion that crosses module drivers on every call is the slow case (12 to 28 ns per call against 3.6 to 10.8 inside one driver). A release build may regroup to avoid it.
- Changing a function from shallow to recursive changes its module's interface and recompiles its dependants.
- A wrong call-back declaration on a foreign function can overflow; nothing checks it.
- The effect runtime and the code generator share the heap stack's layout, so ADR 0006's runtime and the twin encoding change together.
- If the prototype shows the compiler cannot put effectful recursion onto the loop for user-defined sequencing types, those types' users call the loop themselves; `Effect` is unaffected.
- Stack exhaustion stays on the crash list for the foreign-frame exception and for a native stack that cannot grow.
- Not decided here: the limit's value, the list of Pynkie-implemented higher-order functions, the syntax of the call-back declaration, and loading twins lazily on servers.

Decided in [Stack safety](https://github.com/dfadler/pynkie/issues/37). Options and measurements: [stack option sheet](https://github.com/dfadler/pynkie/blob/prototype/stack-options/docs/prototypes/stack-options/README.md).
