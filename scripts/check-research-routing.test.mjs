import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { check, problems } from "./check-research-routing.mjs";

const table = (...rows) =>
  `# R\n\n## Outcomes\n\n| finding | outcome | where |\n|---|---|---|\n${rows.join("\n")}\n`;

test("accepts one row of each outcome", () => {
  const text = table(
    "| a | defect | #5 |",
    "| b | ticket | #6 |",
    "| c | fog | #2 Not yet specified |",
    "| d | decided | ADR 0042 |",
    "| e | rejected | contradicts ADR 0002 |",
  );
  assert.deepEqual(problems(text), []);
});

test("refuses a missing section, an empty table and bad rows", () => {
  assert.equal(problems("# R\n").length, 1);
  assert.equal(problems(table()).length, 1);
  for (const row of [
    "| a | later | x |",
    "| a | defect | new |",
    "| a | fog | somewhere |",
    "| a | rejected | |",
    "| | decided | #1 |",
    "| a | constructor | x |",
  ]) {
    assert.equal(problems(table(row)).length, 1, row);
  }
});

test("the backlog excuses a report only while it is unrouted", () => {
  const root = mkdtempSync(join(tmpdir(), "routing-"));
  mkdirSync(join(root, "reports"));
  mkdirSync(join(root, "scripts"));
  const backlog = (text) => writeFileSync(join(root, "scripts/research-routing-backlog.txt"), text);
  const report = (text) => writeFileSync(join(root, "reports/a.md"), text);

  report("# R\n");
  backlog("");
  assert.equal(check(root).length, 1);
  backlog("reports/a.md\n");
  assert.deepEqual(check(root), []);
  report(table("| a | decided | #1 |"));
  assert.equal(check(root).length, 1);
  backlog("reports/gone.md\n");
  assert.equal(check(root).length, 1);
});
