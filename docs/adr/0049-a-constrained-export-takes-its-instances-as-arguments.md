# A constrained export takes its instances as arguments

An exported function with a `where` clause is declared in `.d.ts` with the instances it needs as its first parameters, and the instances are exported as values to pass. We chose this so that every export can be called from TypeScript, with nothing hidden that a JavaScript caller cannot supply.

ADR 0019 says what `.d.ts` holds for sums, records, brands and effects, and nothing about type classes.

## Decisions

- **A class** over a plain type is emitted as a TypeScript interface of its members, `Ord<A>`, extending its superclass's.
- **A constrained export** takes one instance for each constraint, in the order of the `where` clause, before its own parameters: `sort(ordInt, list)`. Pynkie callers pass nothing; the compiler does it.
- **Instances** are exported under the class and type, `ordInt`, `showList`. An exposed module exports every instance its own constrained exports can use. This amends ADR 0019's "JavaScript callers do not import instances".
- **A class over a type constructor** cannot be written as a TypeScript interface. Its instances are opaque types, and an export constrained by it gets one overload for each instance the package can see, with the concrete types written in.
- **Where no instance is visible** the export is left out of `.d.ts` and the compiler warns, naming it.
- **An instance argument** from JavaScript is checked at the boundary like any foreign value (ADR 0023).

## Considered Options

- **Leaving constrained exports out of `.d.ts`:** much of a generic library would be unreachable.
- **One concrete export per type, with no instance argument:** no way to use it with a type of the caller's.
- **Finding the instance from the value at run time:** values carry no type (ADR 0019).
- **An encoding of higher-kinded types in TypeScript:** error messages a caller cannot read.

## Consequences

- A TypeScript caller writes an argument that a Pynkie caller does not.
- Overloads grow with the number of instances, and a type of the caller's own gets none for a class over a constructor.
- Emitted instance names are now public surface: renaming a class or type breaks callers.
- No `.d.ts` was generated or type-checked. That TypeScript has no higher-kinded types is from memory.
- Not decided here: how two instances with the same emitted name are told apart.

Decided on 2027-01-02. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [180](https://github.com/dfadler/pynkie/issues/180).
