# Ideas from Python, Ruby, PHP, Lua and Perl

Research date: 2027-01-01. Primary sources where found; paraphrased. "(unverified)" marks memory or inference. "NEW" means a grep of `docs/adr` and the map found no decision. ADRs numbered 0030, 0031, 0033 to 0036, 0039 and 0040 are not in this worktree; claims about them rest on the map's one-line summaries. Ideas are in rough order of value.

## 1. Suggest the Pynkie name for a guessed library name

**Takeaway:** when someone writes another language's name for a function, the error should give Pynkie's name.

- Python 3.15 answers `[].push(4)` with "Did you mean '.append'?", `toUpperCase` with `.upper`, and `dict.put` with the indexing form ([What's New in 3.15](https://docs.python.org/3/whatsnew/3.15.html)).
- Python 3.14 suggests corrections for misspelled keywords and gives dedicated messages for mistakes such as `elif` after `else` ([What's New in 3.14](https://docs.python.org/3/whatsnew/3.14.html)).

**For Pynkie (EXTENDS 0007, 0029):** ADR 0007 has a table for missing TypeScript *constructs*, and found that most agent guesses were about library *contents*. Extend the table to members: JavaScript, Python, Ruby and Haskell spellings of each library function.

```
error[E0210]: `List` has no `push`
  List.push(x, xs)
  Did you mean `List.append`?          // structured form carries the edit, argument order fixed
```

- Keep the aliases as data in std, beside each function's documentation, so packages can declare their own (`formerly` / `alsoSearchedAs`). The same data records renames across editions.
- Alias names are never callable, so there is still one spelling.
- Feed `pynkie query` search with the same table. (`List.append` above is illustrative; ADR 0029 fixes the real names.)

## 2. Interpolation that can build more than `String`

**Takeaway:** let the expected type decide what `"... ${x}"` builds, so SQL and HTML are safe by default.

- Python added t-strings because f-strings give no way to intercept values before they are joined, which invites SQL injection and XSS ([PEP 750](https://peps.python.org/pep-0750/)). A `t"..."` literal yields a `Template` that keeps static parts and values apart ([3.14](https://docs.python.org/3/whatsnew/3.14.html)).
- PEP 750 rejected arbitrary JavaScript-style tag prefixes as too general, and did not add a template "kind" (same source).

**For Pynkie (EXTENDS 0017, which interpolates only into `String`):** no new spelling. A type class says how a type is built from literal parts and values. With no other constraint the literal is a `String`.

```
let q: Sql = "select * from users where name = ${name}"   // name becomes a bound parameter
let h: Html = "<li>${title}</li>"                          // title is escaped
let s = "no such file: ${path}"                            // String, as today
```

- Each target type picks its value type class (`SqlValue`, `Html`), so splicing a raw `String` as SQL syntax is a type error.
- Static parts are known at compile time: a library can validate or precompile them.
- Cost: inference and errors. Default to `String`, and have the type-mismatch message name both types. Needs a prototype against ADR 0003's inference.

## 3. A reactive notebook and REPL, not a Jupyter clone

**Takeaway:** purity makes the reactive notebook exact, which Python can only approximate.

- A study of GitHub notebooks found about 24% of attempted executions ran without error and about 4% reproduced their saved results ([Pimentel et al., extended version](https://link.springer.com/article/10.1007/s10664-021-09961-9); figures taken from a search summary, full text not read).
- marimo re-runs dependent cells by static analysis, removes a deleted cell's variables, and requires each global to be defined once. It cannot see in-place mutation ([marimo reactivity](https://docs.marimo.io/guides/reactivity/)).
- Python 3.13 and 3.14 rebuilt the stock REPL, adding highlighting and import completion ([3.14](https://docs.python.org/3/whatsnew/3.14.html)).

**For Pynkie (NEW; map ticket 125 "a REPL"):** no mutation and no rebinding means the dependency graph is complete.

- A notebook file is an ordinary `.p.pnk` module with cell markers in comments, so it diffs, type-checks and tests like code. No JSON document, no stored hidden state.
- Pure cells re-run automatically. Effect cells run only on request, and the type says which is which. Their results are recorded and replayed (ADR 0007's recording), so editing a chart does not refetch data.
- The REPL is the same engine with one cell per line. Redefining a name re-runs dependents rather than leaving old closures.
- Agents: `pynkie run` already evaluates one expression; add the same cell engine to `pynkie mcp`.

## 4. Decide named arguments deliberately, before a standard library exists

**Takeaway:** nothing decides them, and every language surveyed that added them later paid for it.

- Ruby 3.0 separated keyword arguments from a trailing hash after years of ambiguous calls and broken delegation ([ruby-lang.org](https://www.ruby-lang.org/en/news/2019/12/12/separation-of-positional-and-keyword-arguments-in-ruby-3-0/)).
- PHP added them later and notes that parameter names thereby become public API; its comparison with options arrays lists untyped and silently ignored options ([RFC](https://wiki.php.net/rfc/named_params)).
- Python added keyword-*only* parameters to stop options being picked out of `**kwargs` by hand ([PEP 3102](https://peps.python.org/pep-3102/)).

**For Pynkie (NEW; touches 0008, 0018):** TypeScript users will write an options record, which structural records already type. The gap is defaults and readable booleans. Proposal:

```
// options record with defaults: no new language feature
Http.get(url, Http.defaults with { retries: 3 })

// optional call-site labels, checked against the declared parameter names
String.split(separator: ",", line)
```

- Labels are checked, never reorder, and never change types (matches ADR 0018). A wrong label is an error, so swapped arguments are caught.
- Labels only on direct calls of a named function. The publish-time API diff treats a parameter rename as breaking.
- Curry needs a spelling (`f (separator: ",") line` is a candidate), and conversion must keep labels.
- Do not add positional defaults or variadics: both fight `_` holes and data-last partial application (inference, unverified by prototype).

## 5. Migrate editions through an overlap that both editions accept

**Takeaway:** the thing that carried Python 2 to 3 was code valid in both, not the converter.

- The core team expected projects to switch in one step. Instead many wrote a shared 2/3 subset, and the team says it will not break that abruptly again ([Brett Cannon](https://nothingbutsnark.silvrback.com/why-python-3-exists)).
- Perl dropped an incompatible Perl 7 after heated debate; old code keeps running and new behaviour is opted into with `use v5.36` ([Perl Steering Council](https://blogs.perl.org/users/psc/2022/05/what-happened-to-perl-7.html)). Bundles switch features on and remove old ones ([perlfeature](https://perldoc.perl.org/feature)).
- Rails keeps old defaults after an upgrade until `load_defaults` is raised, with a generated file to adopt new ones one at a time ([upgrade guide](https://guides.rubyonrails.org/upgrading_ruby_on_rails.html)).
- Python distinguishes soft deprecation (documented, no removal, no warning) from scheduled removal with at least two years' notice ([PEP 387](https://peps.python.org/pep-0387/)).
- Rector applies deterministic PHP upgrade rules with a dry run and incremental levels ([getrector.com](https://getrector.com/documentation)).

**For Pynkie (EXTENDS 0005, 0024; map "Language editions and codemods"):**

- Rule: every replacement form is accepted in the old edition before the old form is removed. A migration is then a series of small commits that each build.
- `pynkie migrate --dry-run`, then `--step <change>`, run by the shipped codemods; the edition number changes last. This gives Rails's gradualness without per-project feature flags, which the map rules out.
- Soft deprecation as a library annotation: hidden from completion and guides, still compiles, no warning.
- Behaviour changes that type-check both ways (what Rails's defaults are for) are the dangerous ones: require the codemod to mark each site or rewrite it to keep the old meaning.

## 6. Dependency policy in the client from the first release

**Takeaway:** cooldown, explain commands and deny-by-default for code that runs at build time.

- uv supports a duration cooldown stored in the lockfile, and `lowest-direct` resolution to test declared lower bounds ([uv resolution](https://docs.astral.sh/uv/concepts/resolution/)).
- Bundler added opt-in cooldown in 4.0.13 and extended it in [4.0.18](https://blog.rubygems.org/2026/08/05/4.0.18-released.html) (version history from a search summary); Bundler 4 writes [checksums into new lockfiles](https://blog.rubygems.org/2025/12/03/upgrade-to-rubygems-bundler-4.html).
- Composer runs no plugin unless `allow-plugins` names it, and blocks versions with advisories by default ([config](https://getcomposer.org/doc/06-config.md)). `why`, `why-not`, `check-platform-reqs` and `audit` are built in ([CLI](https://getcomposer.org/doc/03-cli.md)).
- PEP 751's lock file is readable TOML with hashes, installable without resolving ([PEP 751](https://peps.python.org/pep-0751/)).

**For Pynkie (EXTENDS 0015, which designs Pynkie's own client; 0005):**

- A default cooldown (configurable, zero allowed, security fixes exempt), recorded in the lockfile.
- `pynkie why` and `pynkie why-not`, structured for agents.
- Never run npm install scripts unless the project names the package (alongside the map's "which dependencies may hold foreign code").
- Publishing CI tests the lowest declared versions.

## 7. Single-file scripts: a comment header, an adjacent lock

**Takeaway:** ADR 0015 promises in-file dependencies and leaves the syntax open; Python has the worked design.

- PEP 723 puts TOML in a `# /// script` comment block. It rejected inferring dependencies from imports, and a language-syntax variable that every tool would need a parser for ([PEP 723](https://peps.python.org/pep-0723/)).
- uv adds `uv add --script`, an `exclude-newer` date, `uv lock --script` writing `file.py.lock`, and a shebang form ([uv scripts](https://docs.astral.sh/uv/guides/scripts/)).

**For Pynkie (EXTENDS 0015):**

```
#!/usr/bin/env -S pynkie run
// /// script
// edition = "2027"
// dependencies = { "@pynkie/cli" = "^1" }
// ///
```

Same TOML keys as `pynkie.toml` where they overlap; `pynkie add --script`; optional `file.p.pnk.lock`. The shebang line needs a lexer rule (NEW), and `.p.pnk` already selects the syntax.

## 8. Running untrusted Pynkie: the type system as the sandbox

**Takeaway:** Lua's niche is embedding. Pynkie can offer capability-checked plugins that Lua gets by deleting libraries.

- Luau sandboxes by removing `io`, `package`, most of `os` and `debug` and bytecode loading, adds host interrupts for runaway loops, and imposes no memory limit by default ([Luau sandbox](https://luau.org/sandbox)).
- Lua's host supplies the allocator and a chunk's environment ([Lua 5.4 manual](https://www.lua.org/manual/5.4/manual.html)).

**For Pynkie (NEW; EXTENDS 0005, 0014):** a package with no foreign declarations and no trust markers can only do what the provided services allow.

- `pynkie build --sandbox` refuses any foreign declaration in the whole dependency graph and lists the services the entry needs. A host supplies exactly those.
- The type does not bound time or memory. Offer an instrumented build with a step budget (the runner already counts steps, map ADR 0036) and an allocation budget; run in a worker for a hard stop.
- A `platform` is then the embedding API: an application declares a plugin platform, and plugin authors get typed services.

## 9. Generators that return a plan

**Takeaway:** keep Rails's generate, preview and undo, and make preview free by having generators return data.

- `rails generate` creates code with tests, `--pretend` previews, and `destroy` reverses it ([Rails command line](https://guides.rubyonrails.org/command_line.html)). `app:update` walks through diffs on upgrade ([upgrade guide](https://guides.rubyonrails.org/upgrading_ruby_on_rails.html)).

**For Pynkie (NEW; `pynkie init` exists in 0015):** a package may expose a generator: a pure function from arguments and a read-only project view to a list of edits. The tool prints the diff, applies it, and records it so it can be reverted. No arbitrary effects means a third-party generator is safe to run. Codemods (idea 5) use the same type, so one mechanism serves `init`, `generate`, `migrate` and diagnostic fixes. Generate only what cannot be a function or a derived instance.

## 10. Warn when an effect or result is built and thrown away

**Takeaway:** in Pynkie an unused `Effect` is silently never run.

- PHP 8.5's `#[\NoDiscard]` warns on an ignored return value, with an explicit `(void)` to opt out ([PHP 8.5](https://www.php.net/releases/8.5/en.php)).

**For Pynkie (NEW):** in a pure language every unused non-`Unit` value is suspect, so no annotation is needed. An unused `Effect` or `Result` binding is an error that suggests `<-`; `let _ =` is the explicit discard.

## 11. Resources: visible scope, no control flow from cleanup

**Takeaway:** ADRs 0006 and 0014 already decide the model; what is left is the spelling and its errors.

- PEP 343 narrowed an earlier design because a construct that could loop or swallow `break` hid control flow ([PEP 343](https://peps.python.org/pep-0343/)).
- Python 3.14 warns on `return`, `break` or `continue` leaving a `finally` ([PEP 765](https://docs.python.org/3/whatsnew/3.14.html)). Lua 5.4 added `<close>` locals, but a coroutine that never resumes does not close them without `coroutine.close` ([manual](https://www.lua.org/manual/5.4/manual.html)).

**For Pynkie (CONFIRMS 0006, EXTENDS 0014):** one library shape, usable as a step, whose scope is a visible block, and `provide`-like in the type.

```
Resource.scoped(do {
  file <- Resource.acquire(Files.open(path), Files.close)
  Files.readAll(file)
})
```

Lint a handle that escapes its scope. (Names are illustrative; the scope operation's signature is undesigned.)

## 12. Crashes that point at the expression and can be replayed

**Takeaway:** line numbers are not enough for pipelines.

- Python 3.11 underlines the failing subexpression; column data grew the standard library's compiled files about 22%, with an opt-out ([PEP 657](https://peps.python.org/pep-0657/)). Ruby's ErrorHighlight does the same but only for single-line fragments ([docs](https://docs.ruby-lang.org/en/3.4/ErrorHighlight.html)).
- pdb offers `breakpoint()`, post-mortem inspection and, since 3.14, attaching to a process ([pdb](https://docs.python.org/3/library/pdb.html)). PHP 8.5 added backtraces to fatal errors ([PHP 8.5](https://www.php.net/releases/8.5/en.php)).

**For Pynkie (EXTENDS 0005, 0007):** the crash report underlines the expression, multi-line included, using source maps. A development run saves the effect recording on crash and prints `pynkie replay <file>`: post-mortem debugging by re-execution, which purity makes exact. A `Debug.trace` or debugger statement for pure code is undecided (NEW).

## 13. Documented examples

**Takeaway:** ADR 0040 (every `@example` runs) covers doctest; two lessons remain.

- The doctest docs warn about set ordering, object addresses, float noise, blank lines and over-matching ellipses, and offer `testfile` for prose documents ([doctest](https://docs.python.org/3/library/doctest.html)).

**For Pynkie (EXTENDS 0040 per the map):** guarantee a deterministic `Debug` order for maps and sets; no wildcard matching; also run fenced examples in Markdown guides and README, and in the language guide of ADR 0007.

## 14. Comprehensions: not needed, if the sequencing block covers guards

**Takeaway:** a second list syntax is avoidable.

- Python's rationale was concision over `map`, `filter` and nested loops ([PEP 202](https://peps.python.org/pep-0202/)). 3.15 added `*` unpacking inside them ([PEP 798](https://docs.python.org/3/whatsnew/3.15.html)), a later patch to the second syntax.

**For Pynkie (CONFIRMS 0010):** `do` over `List` already nests. Check that a filter has a plain spelling (`[] / [x]`, or a `List` guard) and that nested blocks compile to one builder (EXTENDS 0021's spread rewrite).

## Traps to avoid

- **A second name.** Perl 6 became a separate language, Raku, in 2019 after long confusion about succession ([rename plan](https://github.com/Raku/problem-solving/blob/18890dc9f416330897f536b177974cc6ec12b071/solutions/language/Path-to-Raku.md)). If a redesign is not a migration path, do not give it the same name.
- **Per-file modes whose effect is decided by the caller.** PHP's `strict_types` governs calls made *from* the file, not functions declared in it, and only scalars ([manual](https://www.php.net/manual/en/language.types.declarations.php)). Pynkie editions should govern the source they are declared for, nothing else.
- **Incompatible minor versions in an embedded language.** Lua versions may break API, ABI and bytecode ([versions](https://www.lua.org/versions.html)). The LuaJIT split from PUC-Lua that followed is (unverified) here. A second Pynkie output target must not become a dialect.
- **Global by default.** Lua 5.5, decades in, adds global declarations ([versions](https://www.lua.org/versions.html)). Pynkie already has none; keep notebooks and the REPL from adding an implicit mutable namespace.
- **Automatic conversion between argument styles** (Ruby, above).
- **Convention that cannot be asked about.** Rails autoloading and generated magic are hard to trace (unverified). Every convention should be visible through `pynkie query`.
- **Build-time code that runs by default** (Composer's `allow-plugins` exists to stop it).
- **Two comprehension or string syntaxes**, each growing features separately.

## Not covered

- Python typing and its deferred annotations, free threading and lazy imports (3.15): Pynkie's type system is its own; lazy loading may matter for output chunks.
- IRB, Pry, YARD, RDoc, php.net's user comments, POD and `perldoc -f`: relevant to the documentation generator (ticket 127), not researched.
- CPAN Testers (running a release against many environments) and Rust-crater-style runs: worth a look for edition testing (unverified).
- Composer autoloading and PSR standards, Ruby refinements, Perl taint mode.
- Perl's `-n`/`-p` one-liners as a model for `pynkie run` on expressions (unverified, not checked).
