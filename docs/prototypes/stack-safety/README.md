# Prototype: stack safety

Throwaway. Open `index.html` in a browser (no build, no server) and press the buttons; timings are measured in that browser.

## Question

Can compiled Pynkie run at full speed while recursion is shallow and never overflow when it is deep, including recursion that passes through a callback given to a library function such as `map`?

## Verdict

Yes, including through callbacks, provided every compiled function and every higher-order library function carries a second, heap-based entry point that a driver loop can find.

Measured on Node 24 (V8), best of three, one machine. Headless Chromium gave the same pattern.

| Workload | Plain | Depth counter | Retry on overflow | Always on the heap | Hand-tuned loop |
|---|---|---|---|---|---|
| List, 1,000,000 deep | overflow | 114 ms | 105 ms | 98 ms | 1.4 ms |
| Tree via `map` callback, 1,000,000 deep | overflow | 256 ms | 381 ms | 337 ms | 24 ms |
| `fib(30)`, shallow | 5.7 ms | 6.7 ms | 5.9 ms | 106 ms | 3.7 ms |
| Wide shallow tree, 349,525 items | 2.5 ms | 3.1 ms | 2.8 ms | 36 ms | 3.3 ms |

Plain recursion overflowed at about 10,200 deep for the list and about 4,000 deep for the tree.

## Findings

- **Retry on overflow is the better trigger.** It costs 4 to 12% on shallow code against 18 to 24% for the counter, and has no limit to tune. It is sound only because Pynkie code is pure, so a call can be run again.
- **A fixed depth limit is fragile.** The tree overflowed at a limit of 5,000 in a cold run and passed at 8,000 once the engine had optimised the code. The safe limit depends on frames per counted call, the engine and its optimisation state.
- **Running everything on the heap is 14 to 18 times slower** on shallow code, so it cannot be the default.
- **Generators are a poor heap representation.** The hand-tuned loop is about 70 times faster than the generator version at a million deep. The compiler should emit loops where it can and explicit state machines otherwise.

## Not tested

- Safari and Firefox. Firefox reports overflow with a different error type; the code allows for it but it has not been run there.
- Recursion through a foreign JavaScript callback, which has no heap entry point and stays unprotected.
- Code-size growth from emitting two versions of each function.
- Worst-case repeated work under retry, which should be bounded by the always-on-the-heap cost.
