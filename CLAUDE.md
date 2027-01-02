## Private sources

This repository is public. Ask before committing, pushing or posting anything derived from the private `pynkie-sources` material (notes, summaries, reports).

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues on `dfadler/pynkie`, using the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, created when first needed. See `docs/agents/domain.md`.

### Research

Before researching, or adding to `reports/` or `docs/research/`, load the `research` skill (`.claude/skills/research/SKILL.md`). Every report ends with an `## Outcomes` table; CI checks it.
