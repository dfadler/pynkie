import { describe, expect, it } from "vitest";
import { main, meta, type Args } from "../workflows/tooling-research.ts";
import { fakeWorkflow, type Call } from "./fake-workflow.ts";

const noGaps = ({ options }: Call) => (options.schema ? { gaps: [] } : "notes");
const one: Args = { outDir: "/out", only: ["watch"] };

describe("tooling-research", () => {
  it.each([undefined, { outDir: "" }])("requires outDir: %o", async (args) => {
    await expect(main(fakeWorkflow<Args>(args).workflow)).rejects.toThrow(
      "args.outDir",
    );
  });

  it("rejects an unknown topic", async () => {
    const fake = fakeWorkflow<Args>({ outDir: "/out", only: ["nope"] });
    await expect(main(fake.workflow)).rejects.toThrow("matched no topic");
  });

  it("declares every phase its agents use", async () => {
    const fake = fakeWorkflow(one, noGaps);
    await main(fake.workflow);

    const declared = meta.phases.map((phase) => phase.title);
    for (const { options } of fake.calls)
      expect(declared).toContain(options.phase);
  });

  it("surveys, critiques, writes and checks one topic", async () => {
    const fake = fakeWorkflow(one, noGaps);
    const result = await main(fake.workflow);

    expect(fake.labels()).toEqual([
      "watch:how",
      "watch:pain",
      "watch:agents",
      "watch:critic-1",
      "watch:write",
      "watch:check",
    ]);
    expect(result.briefs).toEqual([
      { slug: "watch", path: "/out/watch.md", check: "notes" },
    ]);
    expect(result.failed).toEqual([]);
    expect(result.shared).toBeNull();
  });

  it("stops at the round cap and tells the writer", async () => {
    const fake = fakeWorkflow({ ...one, maxRounds: 2 }, ({ options }) =>
      options.schema ? { gaps: ["why?"] } : "notes",
    );
    await main(fake.workflow);

    expect(fake.labels()).toContain("watch:fill-2");
    expect(fake.labels()).not.toContain("watch:critic-3");
    expect(fake.prompt("watch:write")).toContain("hit its round cap");
    expect(fake.logs[0]).toContain("stopped at 2 rounds");
  });

  it("records that gaps went unchecked when the critic dies", async () => {
    const fake = fakeWorkflow(one, ({ options }) =>
      options.schema ? null : "notes",
    );
    await main(fake.workflow);

    expect(fake.prompt("watch:write")).toContain("gaps were not checked");
  });

  it("reports a topic whose researchers all died", async () => {
    const fake = fakeWorkflow(one, () => null);
    const result = await main(fake.workflow);

    expect(result).toMatchObject({ briefs: [], failed: ["watch"] });
    expect(fake.logs).toContain("No brief for: watch");
  });

  it("marks claims unchecked when the checker dies", async () => {
    const fake = fakeWorkflow(one, (call) =>
      call.options.label === "watch:check" ? null : noGaps(call),
    );
    const result = await main(fake.workflow);

    expect(result.briefs[0]?.check).toBe("CLAIMS NOT CHECKED");
  });

  it("connects the briefs when there is more than one", async () => {
    const fake = fakeWorkflow<Args>(
      { outDir: "/out", only: ["watch", "repl"] },
      noGaps,
    );
    await main(fake.workflow);

    expect(fake.prompt("shared")).toContain("/out/00-shared.md");
  });
});
