# Prototype: effect rows

Throwaway. Open `index.html` in a browser (no build, no server).

## Question

If an effect's type is `Effect<Env, Err, A>`, with `Env` a row of the services it needs and `Err` a row of the ways it can fail, can ordinary inference (unification with row types, no subtyping) work everything out with no annotations?

## Verdict

Yes, with two limits. The checker in the page is about 250 lines: Hindley-Milner with row rewriting.

Inferred with no annotations:

- Sequencing steps that need different services merges the needs.
- Providing a service removes it from the type; providing a record of several removes each.
- Providing is scoped: using the service again outside needs it again.
- Failures accumulate the same way, and handling one removes exactly that one.
- `main` is refused while any service the platform lacks, or any failure, is outstanding.
- Providing the wrong type of service is refused.
- Effects passed to a helper as arguments still merge their needs at the call.
- Providing an unused service or handling an impossible failure is accepted by the types; the checker can warn.

Limits found:

1. **A record of unknown shape cannot be provided.** A helper that receives `services` and provides all of it is refused, because removing fields needs to know which fields. Naming the field (`{ db: services.db }`) works.
2. **One effect used in two scopes must be named by `let`.** A helper parameter used both inside a `provide` (or `handle`) and outside it is refused; it would need a higher-rank annotation. ADR 0003 already makes higher-rank types the one place annotations are required.

## Consequences for the design

- `provide` and `handle` must be language forms (or carry a built-in row constraint). Whole-record `provide` cannot be given an ordinary function type.
- A label means one type per row: two steps needing `db` must agree on its type.
- The compiler should warn on unused provides and handlers.

## Not tested

- The `Monad` instance for a partially applied `Effect<Env, Err>` under type classes.
- Error-message quality on real programs, and inference speed.
