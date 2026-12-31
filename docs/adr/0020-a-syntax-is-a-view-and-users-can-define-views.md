# A syntax is a view of one tree, and users can define views

ADR 0004 fixed the surface syntaxes at two and ruled out user-defined ones, because every codebase would read differently. This replaces that rule. A syntax is a **view**: a respelling of the one shared tree that adds no construct and no meaning. Paren and Curry stay the only **official syntaxes**, and a person may define a view of their own on top of either. The dialect problem does not arise because source is always committed and published in an official syntax, and a person's view exists only in their own working copy and tools.

## Decisions

### What a view is

- **A view respells; it does not extend.** It may change anything ADRs 0008, 0017 and 0018 fixed as a spelling: arrows, the lambda form, comment markers, keywords, statement ends, how a type is applied. It may not change a name or a meaning: identifiers, library names, argument order, parameter count.
- **Indentation never means anything,** in any view.
- **The official set stays at two.** Paren and Curry are built with the same public mechanism a user's view gets, with no private access to the compiler.
- **A user's view is a list of changes on top of Paren or Curry.** It inherits a spelling for whatever a later edition adds.
- **A view is data, never code:** a template for each kind of tree node, read in both directions. The parser, printer, guide and error text for a view all come from it.
- **A view may show derived information** such as inferred types, the expanded `Effect`, and the services and failure cases in scope. It is written between marks the view declares, ignored when the text is read, and produced fresh on the next conversion.

### The guarantee

- **Every conversion is checked.** When a file is shown in a view, the text is read back and the two trees compared. A file a view cannot convert is shown in its official syntax with a report that names the view's fault. No file is converted wrongly.
- **A view is tested when it is defined,** on generated programs and the compiler's own corpus, and rejected if it fails. This is early warning, not the guarantee.
- **The round trip keeps the tree and the comments.** Layout is produced by the formatter on every conversion, so a committed file is always formatter output.
- **A name or operator that clashes with a view's own spelling is shown escaped** in that view. The language reserves no pool of words for views.

### Where a view lives

- **Commits are always in an official syntax.** A view is switched on per checkout, and a file in a view names it on its first line. Fresh clones, CI and agents' worktrees are official.
- **Choosing a view is layered configuration:** built-in, then the project's suggestion, then the person, then the checkout. A project may suggest a view and ship its definition. Nothing can require one.
- **What is committed is the project's to set.** The official syntax a new file commits as is a project setting, and an existing file converts back to the official syntax it already has.
- **A view is shared as an npm package of data.**

### Who reads what

- **Official:** published packages, the structured form of diagnostics, and what an agent reads unless its own worktree has switched a view on.
- **The reader's view:** error text and documentation.
- **An agent view, if there is one, is an ordinary view** with no rule of its own. Whether to ship one is decided by rerunning ADR 0007's experiment with such a view as an extra arm ([issue 70](https://github.com/dfadler/pynkie/issues/70)).
  - The experiment was run twice on 2026-12-31 (amended). Annotations of types, effects and scope showed no benefit: agents marked 56 guesses without them and 54 with them on prose tasks, and got 48 of 48 right in both arms on tasks over an 85-line program, which is a ceiling. No agent view ships in the first slice. The question reopens when a compiler can generate the annotations for a real multi-module codebase.

### Order of work

- **The first compiler slice builds Paren and Curry through the mechanism.** Views defined by users are switched on in a later release.

## Considered Options

- **Keep ADR 0004's two hand-written front ends:** nothing to build, but taste beyond the formatter stays a linter's job, and the two syntaxes can drift apart with nothing to hold them to one tree.
- **Views that add constructs or meanings:** this is the dialect problem ADR 0004 turned down. A reader could no longer convert a file to their own syntax.
- **A view as code, a parser and a printer:** it can express anything, but the guide and error text must be written by hand for each view and a shared view runs code on install.
- **The author's syntax is committed, or a view only in the editor:** the first brings back reading other people's taste at review. The second keeps files official on disk but needs a projection built into every editor.
- **A project may require a view:** nothing downstream can see a person's view, so the rule could not be checked.
- **The language reserves a pool of words for views, a view refuses a file with a clash, or an operator is shown as its named function:** the first takes names from every program, the second leaves some files unreadable in a view, and the third reads back as a call, which is a different tree.
- **A view is proven to convert every program when it is defined:** this was the first answer. No fixed number of tokens of lookahead tells `(a, b) -> e` (ADR 0018) from the tuple `(a, b)` (ADR 0008), and ruling out an overlap between two alternatives is not decidable in general, so the prototype found no class of templates that gives the proof for the official syntaxes.
- **Annotations that are checked when read:** it would catch a wrong belief, but an edit would fail on text nobody wrote.
- **A complete definition per edition:** every view would need updating for each edition before it could be used again.

## Consequences

- This replaces ADR 0004's "the set is fixed at two and ships with the compiler; users cannot add a syntax". The official set is still fixed at two. ADR 0004's two front ends become one engine reading two definitions.
- ADR 0007 turned down a syntax designed for agents partly because ADR 0004 fixed the set. That ground is gone. The guide and reference the compiler prints for an agent (ADR 0007) stay in an official syntax unless the agent's worktree has switched a view on.
- ADR 0017 says the reserved words are one set in both syntaxes, so a name never changes when a file is converted. That holds between Paren and Curry. In a user's view a name may be shown escaped.
- The errors that name a fix (ADRs 0017 and 0018) belong to a view. A spelling that a view uses, such as `=>`, is not an error in that view.
- A file in a view keeps its official file ending (ADR 0008). The first line says which view it is in.
- Printing a call in a view built on Paren needs the function's declared parameter count, to write its trailing holes (ADR 0008). Showing derived information needs the type checker. A file that does not resolve is shown without them, or in its official syntax.
- The text inside `${ }` in a string is an expression and is converted like any other, so a string is not copied whole.
- The order of a view's templates carries meaning, and a view built on a base inherits it.
- The working-copy conversion uses Git's clean and smudge filters, which change a file's content and not its name, and which ask for the same properties the round trip has.
- The quality of error recovery and of error messages from a parser built from templates is not known. The prototype did not test either.
- Not decided here: the spelling of the escape, of the first-line marker and of the annotation marks; the format of a template; the names of the configuration files; and whether a class of templates exists for which the round trip can be proven. The last is an open question, not planned work.

Decided in [Revisit ADR 0004](https://github.com/dfadler/pynkie/issues/68#issuecomment-8245258778). Prototype: [Paren and Curry as view definitions](https://github.com/dfadler/pynkie/blob/prototype/syntax-views/docs/prototypes/syntax-views/README.md), with its verdict and a correction on [issue 69](https://github.com/dfadler/pynkie/issues/69#issuecomment-8246132211). The prototype covers part of the language, and its round trip was tested on five programs, not proven.
