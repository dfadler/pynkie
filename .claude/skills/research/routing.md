# Routing findings

End the report with `## Outcomes`, one row per finding that proposes a change or a decision:

| finding | outcome | where |
|---|---|---|
| <what should change, in one line> | ticket | #<issue> |

| outcome | use when | `where` holds |
|---|---|---|
| `defect` | an accepted ADR is wrong, contradictory or unsafe; confirm by reading it | issue number |
| `ticket` | the first compiler slice needs a decision | issue number |
| `fog` | real, but the slice does not need it | `#2` |
| `decided` | an ADR, issue or open pull request settles it | its name |
| `rejected` | not worth pursuing | the reason |

1. Search all issues, open and closed, and open pull requests before proposing a new one.
2. Show the maintainer the proposed issues and map edits; file them after a yes.
3. Issues follow `docs/agents/issue-tracker.md` ("Wayfinding operations" for a map child) and `docs/agents/triage-labels.md`.
4. A `fog` finding gets a line under "Not yet specified" in the map (#2); group related findings into one line.
5. Remove the report from `scripts/research-routing-backlog.txt` once its table passes the check.
