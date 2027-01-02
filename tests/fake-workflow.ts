import type { AgentOptions, Workflow } from "../workflows/api.ts";

export interface Call {
  prompt: string;
  options: AgentOptions;
}

/** Stands in for the Workflow runtime. `reply` decides what each agent returns. */
export function fakeWorkflow<Args>(
  args: Args | undefined,
  reply: (call: Call) => unknown = () => "notes",
) {
  const calls: Call[] = [];
  const logs: string[] = [];
  const workflow: Workflow<Args> = {
    args,
    agent: async (prompt, options) => {
      calls.push({ prompt, options });
      // The real runtime checks replies against the schema; tests choose them.
      return JSON.parse(JSON.stringify(reply({ prompt, options })));
    },
    parallel: (thunks) =>
      Promise.all(thunks.map((thunk) => thunk().catch(() => null))),
    pipeline: (items, first, second, third) =>
      Promise.all(
        items.map(async (item) => {
          try {
            const a = await first(item, item);
            return await third(await second(a, item), item);
          } catch {
            return null;
          }
        }),
      ),
    phase: () => {},
    log: (message) => logs.push(message),
  };
  const labels = () => calls.map((call) => call.options.label);
  const prompt = (label: string) =>
    calls.find((call) => call.options.label === label)?.prompt ?? "";
  return { workflow, calls, logs, labels, prompt };
}
