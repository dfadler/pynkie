# Pynkie

Pynkie is a purely functional programming language with TypeScript-flavoured syntax, inspired by Haskell and Elm. This glossary fixes the words used to describe the language and its relationship to TypeScript.

## Language

**Pynkie**:
A purely functional language with its own compiler and **TypeScript-flavoured** syntax. Pynkie code is not TypeScript, and TypeScript code is not Pynkie.
_Avoid_: variant of TypeScript, TypeScript dialect, TypeScript subset, TypeScript superset

**TypeScript-flavoured**:
Readable by a TypeScript developer on first sight because the surface syntax is familiar, while the rules underneath differ. It describes how **Pynkie** reads, and says nothing about how far Pynkie interoperates with TypeScript.
_Avoid_: TypeScript-compatible, TypeScript-based

**Effect**:
A value that describes a computation which may interact with the world, saying what it produces, which **failures** it can end in and which **services** it needs. Building an Effect does nothing; only the runtime performs it, starting from the program's `main`.
_Avoid_: IO, Task, side effect, monad

**Paren**:
The surface syntax in which a function is called as `f(a, b)`. Its files end in `.p.pnk`. It can express everything **Curry** can.
_Avoid_: starter syntax, Middle, TS-style

**Curry**:
The surface syntax in which a function is applied as `f a b`. Its files end in `.c.pnk`. It can express everything **Paren** can.
_Avoid_: Haskell-leaning syntax, Far, full syntax, advanced syntax

**View**:
A way of writing Pynkie source that spells the same programs differently and adds nothing to the language. **Paren** and **Curry** are views, and a person may define their own on top of either.
_Avoid_: dialect, DSL, custom syntax, skin

**Official syntax**:
**Paren** or **Curry**: the two **views** that ship with the compiler, and the only ones source is committed and published in.
_Avoid_: canonical syntax, default syntax, core syntax

**Hole**:
A `_` in an argument position that leaves the argument open, so the expression is a function of it.
_Avoid_: placeholder, wildcard (a `_` in a pattern)

**Placeholder**:
A `?name` standing for code not written yet. The compiler reports on it and a release build refuses it.
_Avoid_: hole, typed hole, todo

**Sum type**:
A declared, named type whose values are each exactly one of a fixed list of named cases. Code that inspects one must handle every case.
_Avoid_: union, tagged union, enum, variant type

**Record**:
A value made of named fields. Two records with the same fields and field types have the same type, whatever they are called.
_Avoid_: object, struct, interface

**Type class**:
A named set of operations that a type can be given an implementation of, so one function works across every type that has one. A type class may range over ordinary types or over type constructors such as `List`.
_Avoid_: trait, interface, typeclass, protocol

**Instance**:
The implementation of a **type class** for one type. A type has at most one instance of a given type class in a whole program.
_Avoid_: implementation, impl

**Module**:
One source file. Its name is its path, so `src/Text/Lines.p.pnk` is `Text.Lines`. A definition in a module is private unless marked `pub`.
_Avoid_: file, namespace, unit

**Package**:
A set of **modules** published and versioned together. A package says which of its modules other packages may import, and an **instance** is declared in the package that defines its type or its **type class**.
_Avoid_: library, crate, project

**Application**:
A **package** that has a `main` that nothing imports. It may expose **modules** for JavaScript and TypeScript to import. It may declare an **instance** that neither the type's package nor the type class's package provides.
_Avoid_: app, binary, executable

**Core**:
The operations no Pynkie program could write, such as adding two integers, provided by the compiler as one reserved **module** that any **package** may import. The standard library is ordinary Pynkie written over it.
_Avoid_: kernel, intrinsics, builtins, prelude

**Foreign declaration**:
A typed statement, written in Pynkie, of a function or value that exists outside Pynkie. Calling a foreign function produces an **Effect** unless the declaration carries a **trust marker**.
_Avoid_: FFI, binding, port, extern

**Trust marker**:
An explicit mark on a **foreign declaration** asserting something the compiler cannot check, such as that a foreign function is pure. Every trust marker in a program can be listed.
_Avoid_: unsafe, escape hatch

**Output target**:
What the compiler produces for a given runtime or machine. JavaScript is the first output target; others are added without changing the language.
_Avoid_: backend, compile target

**Failure**:
A declared, named way an **Effect** or a plain result can end without its value, which the program is expected to handle. Handling a failure removes it from the type.
_Avoid_: error, exception

**Crash**:
An unexpected end of a task that no type tracks, reported with a trace. Its parent can observe it; running out of stack or memory ends the program. Not a **failure**.
_Avoid_: defect, panic, exception, runtime error

**Service**:
A declared, named set of functions an **Effect** needs in order to run, such as a file system or a clock. A service is provided from outside, so a test can provide a different one.
_Avoid_: dependency, environment, context, capability

**Platform**:
A **package** that declares what an **application**'s `main` must be and provides its **services**, such as a command-line or a browser platform. Not an **output target**.
_Avoid_: runtime, host, target
