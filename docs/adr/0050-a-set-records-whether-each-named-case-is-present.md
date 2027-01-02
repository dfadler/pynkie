# A set records whether each case it names is present

In a set of failure cases or services, each name appears at most once, with a mark saying whether it is present, and the rest of the set is a variable that cannot contain that name. We chose this so that `handle` really removes a case, and so that a handler arm may raise the same case again.

ADR 0006 says handling a failure case removes it from the type. No ADR gave a rule that makes it so. A type that allows one name twice does not: removing one copy may leave another.

## Decisions

- **A set** is a list of named entries, each marked present or absent, and a tail: closed, or a variable that lacks every name listed.
- **`handle`** on a case takes an input where that case may be present and the tail `r`. The output has the same tail `r`, and its own mark for the case: present only if an arm can end in it. An arm may therefore wrap and raise again.
- **`provide`** works the same way on services.
- **Nothing here is written by users.** Source and messages show the present names; a mark or a lacks condition is mentioned only where it causes an error, and then in words.
- **A "never used" arm** (ADR 0014) is one whose case is marked absent.

## Considered Options

- **Names allowed twice (Leijen's scoped labels):** simple unification, but `handle` cannot promise a case is gone.
- **Lacks conditions with no marks:** removes a case, but an arm that raises the same case could not be typed.
- **Subtyping between sets:** the checker has none (ADR 0003).

## Consequences

- Unification of sets must carry marks as well as tails.
- A generic function that handles a case has a type that says how the case is treated, which hover has to present plainly.
- The row checker prototypes were not run against this rule, and soundness of rows with type classes is unproven already (ADR 0010).
- That the other rules behave as described is from memory of the literature.
- Not decided here: how a failure case with type parameters combines when two steps raise it at different types.

Decided on 2027-01-02. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [182](https://github.com/dfadler/pynkie/issues/182).
