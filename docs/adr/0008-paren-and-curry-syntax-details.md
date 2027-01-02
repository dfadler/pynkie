# Paren and Curry: the details of the two syntaxes

ADR 0004 fixed two surface syntaxes over one language. This records what they are called, what their files end in, and the spellings they share. The rule behind most choices: where one spelling can serve both syntaxes it does, so the formatter converts between them with as few rules as possible and a reader moving between them relearns as little as possible.

## Decisions

- **Names.** The syntax with `f(a, b)` calls is **Paren**. The syntax with `f a b` application is **Curry**. Each name says what is visible on the page and neither ranks above the other.
- **File extensions.** `.p.pnk` for Paren and `.c.pnk` for Curry. Tools that key on the last extension see one language. A module may not exist in both forms, and a bare `.pnk` file is an error.
- **Line ends.** A line break ends a statement in both syntaxes. A statement continues onto the next line while a bracket is open, when the line ends in an operator, comma or arrow, or when the next line starts with `.`, a pipe, or one of the postfix keywords `with`, `provide` and `handle`. `;` separates two statements on one line. Indentation never means anything. This amends ADR 0004, which said whitespace is never significant.
- **Sequencing.** A step is written `name <- effect` in both syntaxes. A step nested inside an expression is `(<- effect)`.
- **The optional type** is `Option`, with cases `Some` and `None`, in both syntaxes. The names appear in exported `.d.ts` types.
- **Operators.** Programs may define operators in both syntaxes. Each operator is an alias of a named function, so every use can be searched for and converted. ADR 0027 gives the definition: `operator <> = append like +`.
- **`Effect`'s parameters** are written value first, then failures, then services, in both syntaxes: `Effect<String, AppError, FileSystem>`. `Effect<String>` cannot fail and needs nothing.
- **Record update** is `record with { field: value }` in both syntaxes, and nests: `c with { address with { city } }`. An update may change a field's type. It may not add a field, so a mistyped field name is an error.
- **Tuples** are written with parentheses in both syntaxes: `("ada", 36)`.
- **A type supplied at a call**, in the rare case nothing else fixes it, is marked with `@` in both syntaxes: `decode(@User, body)` and `decode @User body`. `<` never begins a type inside an expression.
- **Supplying services** is a postfix keyword taking a record: `effect provide { fs: realFs }`. The keys are services' declared names, `provide { FileSystem: nodeFs }` (amended by ADR 0026).
- **Handling failures** is a postfix keyword with match arms: `effect handle { NotFound(_) -> ... }`. Cases left out stay in the type.
- **Parameter count.** A function has a declared number of parameters. Supplying all of them is one call, written `f(a, b)` in Paren and `f a b` in Curry. A function that returns a function is a different type from a two-parameter function, and is called `f(a)(b)` in Paren and `(f a) b` in Curry. ADR 0005's uncurried output rests on this.
- **Argument order.** A function has one parameter order, shown by both syntaxes. Library functions take the data last (`List.map(f, xs)`, `List.map f xs`), and a pipe fills the last argument.
- **Holes.** `_` in an argument position leaves that argument open, in both syntaxes: `f(_, b)` and `f _ b` are both the function `x -> f(x, b)`. Operator sections and field access use the same hole: `_ + 1`, `_.total`. A hole reaches to the nearest enclosing call argument or parentheses. Leaving off trailing arguments is written by omission in Curry (`f a`) and with holes in Paren (`f(a, _)`), and the formatter prints each that way. A Paren call with fewer arguments than the function declares is an error that suggests the holes. (ADR 0048: the arguments beside a hole are evaluated once.)

## Considered Options

- **Required semicolons, or no terminators at all:** semicolons were the maintainer's to drop. No terminators keeps ADR 0004 as written but a line starting with `(` is misread as a call, and one missing bracket swallows the lines after it, which hurts error messages.
- **Postfix `?`, a prefix keyword, or `let!` for sequencing in Paren:** each makes sequencing a second thing to learn and adds a conversion rule.
- **`Maybe`, `Just`, `Nothing`:** familiar to Haskell and Elm readers only.
- **A fixed operator set:** the standard library would then be able to do what users cannot.
- **Value last in `Effect`:** needs no new type-system feature, but every `Effect` must name all three parts.
- **`Starter` and `Full` as names, `.pnk` and `.pnkh` as extensions:** both make one syntax the default, which ADR 0004 denies.
- **Spread, or field paths, for record update:** spread repeats the path at every level of a nested update; paths add a third kind of field key.
- **`[a, b]` or `#(a, b)` for tuples in Paren:** the first collides with list literals; the second is a sigil neither audience expects.
- **`decode<User>(body)` in Paren:** the one place `<` would mean a type inside an expression, which collides with user-defined operators.
- **`try` and `catch` for handling:** promises throwing and unwinding, which Pynkie does not have (ADR 0002).
- **Every function takes one argument (Haskell, PureScript):** Curry needs no parameter count, but Paren's `f(a, b)` becomes sugar for two calls, a forgotten argument is not an error in either syntax, and the output is one function per argument unless the optimiser recovers the count.
- **Data first in library functions:** partial application in Curry would then fix the data, not the function.
- **Holes in Paren only, or in neither:** with holes in Paren only, Curry prints `f(_, b)` as a lambda with a name the formatter invents, and converting back does not give the original file. With no holes, Paren has no way to write Curry's `f a` except a lambda, with the same loss. Letting Paren's `f(a)` mean a partial application hides a forgotten argument until the result is used.

## Consequences

- Value-first `Effect` needs type-class instances over a type whose open parameter is not the last one. The open position belongs to the type or its instance, not to the syntax. ADR 0003 does not record this feature. One checker run supports it; a type with instances over two different open positions is untested.
- Parentheses mean two things across the syntaxes: `f(a, b)` is a two-argument call in Paren, and `f (a, b)` passes one tuple in Curry. The formatter converts correctly; a reader can misread.
- In Curry, `(f a) b` and `f a b` are different calls, and the parentheses are kept by the formatter. A reader from Haskell expects them to be the same.
- `with`, `provide` and `handle` are reserved words in both syntaxes.
- `_` means a wildcard in a pattern and a hole in an expression. An expression that is only `_` is an error.
- Editors must choose a grammar from a two-part file ending. Not checked against any editor.
- Converting a file changes its extension and nothing else in its name.

Decided in [Syntax details](https://github.com/dfadler/pynkie/issues/22). Prototype: [option sheets for the two syntaxes](https://github.com/dfadler/pynkie/blob/prototype/syntax-details/docs/prototypes/syntax-details/README.md), written before the line-end decision, so its samples show `;`.
