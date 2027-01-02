import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildWorkflow,
  outputPath,
  sourcePath,
  WORKFLOWS,
} from "../scripts/build-workflows.ts";
import { fakeWorkflow } from "./fake-workflow.ts";

const read = (url: URL) => readFileSync(url, "utf8");
const AsyncFunction: FunctionConstructor = Object.getPrototypeOf(
  async () => {},
).constructor;

describe("buildWorkflow", () => {
  it.each(WORKFLOWS)("%s.js is up to date (run `pnpm build`)", async (name) => {
    expect(read(outputPath(name))).toBe(
      await buildWorkflow(read(sourcePath(name))),
    );
  });

  it.each(WORKFLOWS)("%s.js runs as the tool would run it", async (name) => {
    const script = read(outputPath(name));
    expect(script.startsWith("export const meta =")).toBe(true);

    const { workflow } = fakeWorkflow(
      { outDir: "/out", dir: "/out", only: ["watch"] },
      ({ options }) => (options.schema ? { gaps: [] } : "notes"),
    );
    const run = new AsyncFunction(
      ...Object.keys(workflow),
      script.replace("export const meta", "const meta"),
    );
    await expect(run(...Object.values(workflow))).resolves.toHaveProperty(
      "failed",
    );
  });

  it.each([
    [
      "no main",
      "export const meta = {};",
      'exactly one "export async function main("',
    ],
    [
      "something before meta",
      "const a = 1;\nexport const meta = {};\nexport async function main() {}",
      "must be the first statement",
    ],
    [
      "a value import",
      'export const meta = {};\nimport a from "a";\nexport async function main() {}',
      "cannot import",
    ],
  ])("refuses %s", async (_, source, message) => {
    await expect(buildWorkflow(source)).rejects.toThrow(message);
  });
});
