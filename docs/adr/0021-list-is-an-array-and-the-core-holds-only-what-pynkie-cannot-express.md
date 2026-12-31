# A `List` is an immutable array, and the core holds only what Pynkie cannot express

A `List` is a compiler-known type over the target's contiguous array, used immutably, and it crosses to TypeScript as `readonly A[]` with no conversion. The compiler-known core holds only the operations no Pynkie program could write, in one reserved module that any package may import, and every standard library function has a Pynkie definition that is its specification. We chose the array because it is the sequence a TypeScript writer expects, with constant-time length and indexing, and the small core because it gives one meaning on every output target while leaving a target free to be fast.

This fills in ADR 0005's "small, documented compiler-known core" and the types ADR 0012 did not cover, and it names the first standard library. It amends ADR 0011 (a fixed list of modules and names is in scope with no import).

## Decisions

**`List`**

- **Form:** a compiler-known type over the target's contiguous array. On JavaScript it is an array that Pynkie never mutates after building it. Length and lookup by position are constant-time.
- **Other structures:** persistent structures (`Dict`, `Set`, a persistent vector) are separate types, not `List`.
- **Building:** the core has a builder, so every list function in the standard library is linear.
- **First-and-rest recursion:** where the compiler recognises a function that takes the first element and recurses on the rest, it compiles the recursion as a walk by position, with no copy. A pattern it cannot rewrite that copies on each step, such as building by repeated prepend, gets a warning that names the linear form.
- **In `.d.ts`:** `readonly A[]` (ADR 0019).
- **Crossing in:** an incoming array is copied during the boundary check's walk (ADR 0005), so a JavaScript caller cannot later change a list Pynkie holds.
- **Crossing out:** a list is shared, not copied. The `.d.ts` type is what tells the caller not to mutate it.

**The core**

- **Contents:** only operations that cannot be Pynkie source: arithmetic, comparison and conversion on `Int`, the sized integers and the floats; on `String` and `Char`, the next scalar from a position, a slice, building, equality, ordering by scalar value, and a scalar to and from its number; on `Bytes`, the count, the byte at a position, slice and build; on `List`, the count, the element at a position and the builder; an explicit crash and a hole (ADR 0007). `Effect`'s own operations belong to ADRs 0006 and 0013.
- **Faster replacements:** every standard library function has a Pynkie definition, and that definition is its specification. A target may substitute a faster implementation of a function. The test suite runs the replacement against the Pynkie definition on generated inputs, and a difference is a defect in the replacement. Which functions a target replaces is that target's detail and never appears in the language.
- **Exposure:** the core is one reserved module that the compiler provides, with no source. Any package may import it, so the standard library has no private capability (ADR 0005). The standard library's functions are ordinary Pynkie that call it.

**Built-in types**

- **`Unit`:** a compiler-known type with one value. Its runtime form is the target's "nothing": `undefined` on JavaScript, and `void` in `.d.ts`, so an exported `Effect<Unit>` gives a `Promise<void>`.
- **`Bool`:** a primitive type with the literals `true` and `false`. It is the target's boolean, and `boolean` in `.d.ts`.
- **Tuples:** a compiler-known structural family of every length. A tuple is an array at run time and TypeScript's own tuple in `.d.ts`, `readonly [string, number]`. Type-class instances at each length come from deriving (ADR 0003). A tuple crosses the boundary as a list does: copied in, shared out.
- **`Option` and `Result`:** ordinary declarations in the standard library and nothing else, `type Option<a> = None | Some(a)` and `type Result<a, e> = Ok(a) | Err(e)`. The compiler does not know them by name. A core operation that can fail returns a core-level form, and the standard library wraps it in one line of Pynkie.

**In scope with no import**

- A fixed list of standard library modules is imported qualified in every file, so `List.map` and `String.lines` need no import line. The common types and cases are in scope unqualified: `List`, `Option`, `Some`, `None`, `Result`, `Ok`, `Err`, `Bool` and `Unit`. This amends ADR 0011, whose rule stays as it is for every other module.

**The first standard library**

- **The six functions the first program calls:** `String.lines`, `List.length`, `List.drop`, `List.first`, `Option.toResult` and `Int.toString`. `List.first` returns an `Option`.
- **Size:** the smallest coherent set, about 120 functions, in which a function's obvious neighbours exist: `List`, `String`, `Int`, `Float`, `Bool`, `Char`, `Option`, `Result`, `Tuple`, `Bytes` and `Function`, and the classes for equality, ordering, printing, mapping, sequencing, appending and numbers. The option sheet lists them.
- **Left out on purpose:** anything that needs Unicode data tables (grapheme counting, case mapping, `words`), maps and sets, and JSON.

**Bytes that are not valid UTF-8**

- `String.fromUtf8` returns a `Result` whose failure carries the byte offset of the first invalid byte. `String.fromUtf8Lossy` never fails: each maximal invalid sequence becomes one U+FFFD.
- A platform's text read is strict and fails the same way. A lossy read exists and is named as lossy.
- The decoder keeps a leading byte order mark. A named function strips it.

**How the standard library ships**

- **Two layers.** A base has the compiler's version and holds the core and the types that appear in everyone's signatures: `Option`, `Result`, `List`, `Bool`, `Unit` and the central classes. Above it, `@pynkie/std` is an npm package with its own version.
- **With no project:** the compiler embeds one pinned release of the upper layer, which is what `pynkie run file.p.pnk` uses (ADR 0015). A project that declares `@pynkie/std` gets the version it declares.

## Considered Options

- **A cons list declared in the standard library:** the core would hold no list primitive, but `length` and lookup by position are linear, an element costs 40 bytes against 8 in the option sheet's measurement, and crossing to TypeScript converts or exposes cells.
- **A persistent vector as `List`:** no quadratic way to build at the end, but it converts at the boundary and is the most library code to write first.
- **Two types, `List` and `Array`:** each job gets its fast form, at the cost of two vocabularies and a conversion wherever they meet.
- **Slice views for `drop`:** constant-time, but the value is no longer a plain array and must be copied when it crosses, and a small view keeps a large buffer alive.
- **In-place update when a list has one owner:** JavaScript has no reference counts, so it needs a static ownership analysis first.
- **Copying a list on the way out, or trusting it on the way in:** the first adds a cost where nothing walks the value today; the second lets a caller change a value Pynkie treats as immutable.
- **A core that also holds what the host does faster:** the host's `split` and `trim` would become the specification by accident, and every target would reimplement them exactly.
- **A core of irreducible operations with no replacements:** `String.lines` measured about twice the host's `split` on Node.
- **Ordinary foreign declarations, or marked declarations in ordinary modules:** the first gives the standard library a per-target part; the second couples the compiler to marker names that no interface states.
- **A reserved module only the standard library may import:** the surface stays free to change, but the standard library gains a private capability.
- **`Unit` as the empty tuple, the empty record or an ordinary sum type:** each has a runtime form other than `undefined`, so every foreign function that returns nothing needs a rule or a wrapper.
- **`Bool` declared as `False | True`, marked or not:** capitalised cases are not a TypeScript writer's guess, and the unmarked form is an object where a caller expects `boolean`.
- **`Option` and `Result` marked for the compiler, or provided by it:** not examples a user can read and copy, and a user's own optional-like type would be less capable.
- **`Ok` and `Error`, or `Left` and `Right`:** `Error` is JavaScript's exception class and ADR 0019's `PynkieFailure` is one; `Left` and `Right` say nothing.
- **Tuples with a maximum length, or as library types:** a limit met in generated code, or an object where TypeScript has a tuple.
- **Nothing in scope, or a replaceable prelude:** four or five import lines in nearly every file, or unqualified `map` and `length` with no visible origin, which ADR 0011 refused for dependencies.
- **`List.head`, `Result.fromOption`, `Int.toText`:** `first` is the plain word; one name is enough for the conversion and `Option.toResult` reads left to right in a pipe; the text type is `String`, and JavaScript calls it `toString`.
- **`List.first` returning a `Result` with an `EmptyList` failure:** it sequences straight into an effect block, at the cost of a failure case for every such function.
- **About 25 functions, or a ported surface of about 200:** the first is shaped by one program; the second has no type classes and differs where ADR 0012 has decided.
- **A typed failure only, or replacement only:** a tool that only counts lines refuses files it could process, or a file read and written back is silently changed.
- **A lossy text read by default, or a read that returns `Bytes` only:** the first is what Node does and changes data without saying so; the second adds a step to every program.
- **The standard library bundled, as one npm package, or as one package embedded and overridable:** a fix waits for a compiler release, or two major versions installed together give two `Option` types and two instances of one class, against ADR 0003.

## Consequences

- `List`, tuples, `Bool` and `Unit` are not sum types, so ADR 0019's tagged-object form does not apply to them and needs no exception.
- Adding or removing one element copies the list. Code that builds a list one element at a time in a way the compiler cannot rewrite is quadratic, and the warning is what tells its author.
- The first-and-rest rewrite is a compiler optimisation the first slice must have. A prototype ([issue 85](https://github.com/dfadler/pynkie/issues/85), [write-up](https://github.com/dfadler/pynkie/blob/prototype/list-walk/docs/prototypes/list-walk/README.md)) confirmed it with limits, and gives the rule (amended on 2026-12-31):
  - **What qualifies:** a list parameter, or a rest bound by a match on it, is held as the array and two positions when every use is a further match, a pass to a qualifying parameter of a function the compiler can see, or one use as a value outside a closure, where it is copied once. A rest that a closure captures, or that one path uses as a value twice, is sliced as written. A rest at either end qualifies, so `[...init, last]` does too;
  - **What it does not fix:** it removes the copy of the input, not of the result. `map`, `filter` and `zip` written with a spread, `[f(x), ...map(f, rest)]`, still copy their result on every step;
  - **The second rewrite:** the compiler also rewrites a result built by a spread around the recursive call onto the core's builder. With it the prototype's `map`, `filter` and `zip` are linear. A prepend onto an accumulator, `[x, ...acc]`, is not rewritten and gets the warning;
  - **Across modules:** a module's interface records which list parameters qualify, as ADR 0013 records "shallow". Without it a call into another module copies once;
  - **Measured,** one run on one machine at 100,000 elements: 0.6 to 1.5 ns per element walked against 28,000 to 85,000 copied, for folds and searches; 2.4 to 5.6 ns for `map`, `filter` and `zip` with the second rewrite against about 80,000 to 370,000 with the walk alone;
  - **A case it makes worse:** a JavaScript callback that shortens the shared array during a walk. As written the result is unaffected; walked, later elements read as missing. It needs a caller who ignores `readonly`, which this ADR already leaves outside the guarantee;
  - **Not verified:** the rule was run on one module with list parameters marked by hand, on small-integer lists, with no mutual recursion; its validity is a paper argument plus tests; and a walked frame is larger, which lowers how deep a non-tail walk goes before ADR 0013's twins take over.
- A list or tuple handed to JavaScript can be mutated by a caller who ignores `readonly`. Immutability is the compiler's guarantee (ADR 0005), not the runtime's.
- A differential test harness is part of the first slice, and each replaced function has two implementations per target.
- The core module cannot be opened by "go to definition", and once other packages import it, changing it breaks them. It needs a version.
- A core operation that returns the core-level optional form is wrapped by the standard library, and the optimiser must remove that call.
- The list of modules and names in scope is part of the language. A replaced standard library must provide them.
- The line between the two layers has to be drawn and defended. A function in the wrong layer moves only with a compiler release.
- A program can get the standard library two ways, embedded or declared. The embedded release must be recorded where a later build can see it, or the same file behaves differently with and without a project.
- A platform's strict read gives every program that reads text one more failure case. The first program gains an arm for it or asks for the lossy read.
- With a faster replacement, the host's decoder runs first and the Pynkie validator runs only to find the offset, because no host decoder reports one.
- Not decided here (ADR 0029 has since decided the first five and the layer question): the name of the core module and its exact operations, the fixed list of modules in scope, the individual names of the roughly 120 functions beyond the six above, the spelling of the `Unit` value, the syntax of list literals and patterns, the names and levels of the numeric ladder (left open by ADR 0012), whether printing is for people or for debugging, which layer holds ADR 0019's brands and `Effect` type and under what npm name, how the base is versioned for an older edition, and where the embedded release is recorded.

Decided with the project owner on 2026-12-31 in [issue 59](https://github.com/dfadler/pynkie/issues/59). Option sheet: [the compiler-known core and the first standard library](https://github.com/dfadler/pynkie/blob/prototype/core-std-options/docs/prototypes/core-std-options/README.md).
