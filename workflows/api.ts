// The globals Claude Code's Workflow tool gives a script, passed to main() so tests can fake them.

export interface AgentOptions {
  label: string;
  phase?: string;
  schema?: object;
  effort?: "low" | "medium" | "high" | "xhigh" | "max";
}

type Stage<In, Item, Out> = (previous: In, item: Item) => Promise<Out>;

export interface Workflow<Args> {
  args: Args | undefined;
  /**
   * Text without a schema, the schema's object with one; null if the agent died
   * or was skipped.
   */
  agent<Result = string>(
    prompt: string,
    options: AgentOptions,
  ): Promise<Result | null>;
  /** A thunk that throws resolves to null. */
  parallel<T>(thunks: (() => Promise<T>)[]): Promise<(T | null)[]>;
  /** A stage that throws drops its item to null. */
  pipeline<Item, A, B, C>(
    items: Item[],
    first: Stage<Item, Item, A>,
    second: Stage<A, Item, B>,
    third: Stage<B, Item, C>,
  ): Promise<(C | null)[]>;
  phase(title: string): void;
  log(message: string): void;
}
