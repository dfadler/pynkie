# Validating

Open the report with a table: `| claim | source | status |`, status `verified`, `unverified` or `contradicted`.

- "No ADR says X": search `docs/adr/` and `GLOSSARY.md`, then read the related ADRs. Check open pull requests (`gh pr diff`) before calling anything undecided.
- "ADR N does Y": read ADR N on a freshly fetched `main`.
- Language or runtime behaviour: run it and record the command and version.
- A finding from one reader of one source stays `unverified` until someone opens the source again.
