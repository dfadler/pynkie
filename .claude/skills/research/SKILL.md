---
name: research
description: Run research for Pynkie from question to routed outcomes. Use when researching, surveying or mining sources, when adding or editing a file in reports/ or docs/research/, and when turning findings into issues or map updates. Not for a fact one search settles, or for deciding a design question (use grilling).
---

# Research

## Contract

- **Input:** a question to research, or a report whose findings need routing.
- **Output:** notes, a report with a claim table and an `## Outcomes` table, and the issues and map edits those outcomes name.
- **Does not:** file an issue or edit the map before the maintainer approves the list, or decide a design question.

## Steps

1. Write the question and the ticket or map line it serves. If none exists, say so to the maintainer and agree the question first. Done when the report's first paragraph names both.
2. Read and take notes: follow [reading.md](reading.md). Done when every source has a note that lists what was read and skipped.
3. Validate: follow [validating.md](validating.md). Done when every claim a recommendation rests on is in the claim table with a status.
4. Write the report in `reports/` (a synthesis) or `docs/research/` (one topic): claim table, findings, coverage limits. Put notes in `research_notes/<topic>/`.
5. Route every finding: follow [routing.md](routing.md). Done when `node scripts/check-research-routing.mjs` exits 0.
