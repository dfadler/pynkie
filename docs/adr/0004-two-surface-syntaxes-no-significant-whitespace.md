# Two surface syntaxes over one language, and whitespace is never significant

Pynkie has exactly two surface syntaxes, chosen per file by extension, and both are views of the same language. One, named Paren in ADR 0008, is a starter syntax that keeps TypeScript's braces and `<T>` generics but is expression-based with no `return`. The other, named Curry, is a Haskell-leaning syntax with curried functions, `f x` application and `<-` sequencing, written with braces. We chose two so that a TypeScript developer can start in something familiar and move to the more expressive notation when ready, without changing language.

Indentation is never significant in either. A line break ends a statement; this was first recorded as "whitespace is never significant" and amended by ADR 0008. Taste is handled by the formatter that ships with the compiler.

## Considered Options

- **One syntax closest to TypeScript (`const`, `=>`, `return`, `interface`):** most familiar, but full of false friends. `|` looks like a TypeScript union and `interface` and `extends` mean something else.
- **One Haskell-style syntax with layout:** the most concise, but indentation decides where blocks end, which the maintainer ruled out.
- **Any number of syntaxes, or user-defined ones:** every codebase would read differently, which is the dialect problem Haskell's language extensions created.

## Consequences

- Each syntax can express every feature of the language. Neither is a subset.
- The formatter converts any file between the two without loss, so anyone can read any code in the syntax they prefer.
- Errors and documentation are shown in the reader's chosen syntax.
- The set is fixed at two and ships with the compiler. Users cannot add a syntax. This was replaced by ADR 0020: the two stay the only official syntaxes, and a user may define a view on top of either.
- The compiler has two front ends over one shared tree, and the error-message corpus, documentation and editor tooling cover both.
- The gradual path into the language comes from the standard library's concrete names beside the general ones (ADR 0003), not from a reduced syntax.

Decided in [Syntax feel: the same programs in candidate syntaxes](https://github.com/dfadler/pynkie/issues/10). Prototype: [three candidate syntaxes](https://github.com/dfadler/pynkie/blob/prototype/syntax-feel/docs/prototypes/syntax-feel/README.md), where the starter syntax is "Middle" and the other is "Far" with braces in place of layout.
