# A set records whether each case it names is present

In a set of failure cases or services, each name appears at most once, with a mark for whether it is present, absent or not yet settled, and the rest of the set is a variable that cannot contain that name. We chose this so that `handle` really removes a case, and so that a handler arm may raise the same case again.

ADR 0006 says handling a failure case removes it from the type. No ADR gave a rule that makes it so. A type that allows one name twice does not: removing one copy may leave another.

## Decisions

**Sets**

- A set is a list of named entries and a tail, closed or a variable that lacks every name listed. An entry is present, absent, or undetermined until something settles it.
- A set that does not list a name and cannot gain it has that name absent.

**`handle` and `provide`**

- `handle` on a case takes an input where that case may be present, with tail `r`. The output has the same `r` and its own mark for the case: present if an arm can end in it, and otherwise undetermined, so a later step may still bring it.
- The output entry takes its payload type from the arm.
- Where an arm's set is not yet known, as when the arm is a parameter, the output mark is the arm's mark.
- `provide` works the same way on services, so a service may be used again after it was provided.

**What the user sees**

- Nothing here is written by users. Source and messages show the present names; where a parameter and a result share an undetermined mark, both show the name as "if the argument can".
- A case listed in a parameter's open annotation is one the argument may end in; its mark is not fixed.

**A "never used" arm** (ADR 0014)

- An arm is never used when its input cannot bring the case: a closed set does not list it, or it was already handled and nothing since, a parameter included, can bring it.
- It is judged on the arm as written, not at each use of a generic function. An open set is reported only for a case already handled.

## Considered Options

- **Names allowed twice (Leijen's scoped labels):** simple unification, but `handle` cannot promise a case is gone.
- **Lacks conditions with no marks:** removes a case, but an arm that raises the same case could not be typed.
- **Subtyping between sets:** the checker has none (ADR 0003).

## Consequences

- Unification of sets must carry marks as well as tails.
- The input and the output of `handle` share `r`, so the input's type may list cases that only an arm raises.
- The lacks condition did no work in any test run, because a tail is always written after the names it lacks. The marks and closed sets did.
- "Never used" through a parameter is a heuristic and may stay silent where an arm is useless.
- Not verified: a soundness proof, principal types, recursion, annotations that may not be narrowed, failure cases with type parameters, type classes with handled sets (ADR 0010), and the error messages.

**Tested in a checker.** A [prototype](https://github.com/dfadler/pynkie/blob/prototype/presence-rows/docs/prototypes/presence-rows/README.md) added the rule to a copy of the sequencing checker, which had allowed a name twice. As first written, with an output mark of absent, the rule refused 19 of 51 test programs, among them raising a case again after handling it and using a service again after `provide`. As written here it accepts or refuses all 51 as expected; the expectations and the rule were developed together, so that is not independent proof. In 200,000 random programs without recursion, no accepted program ended in a case its type did not list. Of the earlier checker's programs, 83 of 87 and 62 of 66 behave as recorded; the differences are in one ordering, two types that print less, and one program now accepted.

Decided on 2027-01-02. The project owner asked for the session's recommendations to be taken without a round of questions, and no option sheet was written; the options weighed are the ones listed above. Issue: [182](https://github.com/dfadler/pynkie/issues/182).
