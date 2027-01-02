import { describe, expect, it } from "vitest";
import { main, meta, type Args } from "../workflows/tooling-verify.ts";
import { fakeWorkflow, type Call } from "./fake-workflow.ts";

const report = ({ options }: Call) =>
  options.schema ? { changed: [], stillOpen: [] } : "five lines";

describe("tooling-verify", () => {
  it("requires dir", async () => {
    await expect(main(fakeWorkflow<Args>(undefined).workflow)).rejects.toThrow(
      "args.dir",
    );
  });

  it("checks every brief and the three cross-cutting jobs, then condenses", async () => {
    const fake = fakeWorkflow<Args>({ dir: "/briefs" }, report);
    const result = await main(fake.workflow);

    expect(fake.labels()).toHaveLength(10);
    expect(fake.labels().at(-1)).toBe("sheet");
    expect(result.done).toHaveLength(9);
    expect(result.failed).toEqual([]);
  });

  it("declares every phase its agents use", async () => {
    const fake = fakeWorkflow<Args>({ dir: "/briefs" }, report);
    await main(fake.workflow);

    const declared = meta.phases.map((phase) => phase.title);
    for (const { options } of fake.calls)
      expect(declared).toContain(options.phase);
  });

  it("tells the condenser which checks were not done", async () => {
    const fake = fakeWorkflow<Args>({ dir: "/briefs" }, (call) =>
      call.options.label === "prior-art" ? null : report(call),
    );
    const result = await main(fake.workflow);

    expect(result.failed).toEqual(["prior-art"]);
    expect(fake.prompt("sheet")).toContain('["prior-art"]');
    expect(fake.logs).toContain("Not checked: prior-art");
  });
});
