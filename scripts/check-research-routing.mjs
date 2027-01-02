#!/usr/bin/env node
// Every research report must say what happened to its findings (.claude/skills/research/SKILL.md).
// It checks that findings are accounted for, not that the outcomes are good ones.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const DIRS = ["reports", "docs/research"];
const BACKLOG = "scripts/research-routing-backlog.txt";

// outcome -> what the "where" cell must contain
const RULES = {
  defect: [/#\d+|\/(issues|pull)\/\d+/, "an issue number"],
  ticket: [/#\d+|\/(issues|pull)\/\d+/, "an issue number"],
  fog: [/#2\b/, "the map (#2)"],
  decided: [/ADR \d{4}|#\d+|\/(issues|pull|adr)\//, "an ADR, issue or PR"],
  rejected: [/\S.*\s.*\S/, "a reason"],
};

export function problems(text) {
  const section = text.split(/^## Outcomes\s*$/m)[1]?.split(/^## /m)[0];
  if (section === undefined) return ["no '## Outcomes' section"];
  const rows = section
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .slice(2) // header and separator
    .map((line) => line.split(/(?<!\\)\|/).slice(1, -1).map((cell) => cell.trim()));
  if (rows.length === 0) return ["'## Outcomes' has no rows"];
  return rows.flatMap(([finding = "", outcome = "", where = ""]) => {
    if (!finding) return ["a row has no finding"];
    if (!Object.hasOwn(RULES, outcome)) {
      return [`'${finding}': outcome '${outcome}' is not one of ${Object.keys(RULES).join(", ")}`];
    }
    const [pattern, needed] = RULES[outcome];
    return pattern.test(where) ? [] : [`'${finding}': ${outcome} needs ${needed}`];
  });
}

export function check(root) {
  const backlog = new Set(
    readFileSync(join(root, BACKLOG), "utf8")
      .split("\n")
      .filter((line) => line && !line.startsWith("#")),
  );
  const reports = DIRS.filter((dir) => existsSync(join(root, dir))).flatMap((dir) =>
    readdirSync(join(root, dir))
      .filter((name) => name.endsWith(".md"))
      .map((name) => `${dir}/${name}`),
  );
  const errors = [...backlog]
    .filter((path) => !reports.includes(path))
    .map((path) => `${BACKLOG}: '${path}' does not exist; remove the line`);
  for (const path of reports) {
    const found = problems(readFileSync(join(root, path), "utf8"));
    if (!backlog.has(path)) errors.push(...found.map((problem) => `${path}: ${problem}`));
    else if (found.length === 0) errors.push(`${BACKLOG}: '${path}' is routed; remove the line`);
  }
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = check(process.cwd());
  for (const error of errors) console.error(error);
  process.exit(errors.length ? 1 : 0);
}
