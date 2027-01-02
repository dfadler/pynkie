// The functions under test: signature and one-line description. No laws, no implementations.
export type Api = {
  sort(xs: number[]): number[];                  // ascending order
  reverse(xs: number[]): number[];               // reverse order
  dedupe(xs: number[]): number[];                // drop repeats, keep first occurrences in order
  maximum(xs: number[]): number | null;          // largest element, null when empty
  clamp(lo: number, hi: number, x: number): number; // x limited to [lo, hi]; callers guarantee lo <= hi
  chunk(n: number, xs: number[]): number[][];    // consecutive pieces of length n (n >= 1), last may be shorter
  merge(a: number[], b: number[]): number[];     // merge two ascending lists into one ascending list
  search(xs: number[], x: number): number;       // index of x in ascending xs, -1 when absent
  runLength(xs: number[]): [number, number][];   // [value, count] for each run of equal neighbours
  parseInt10(s: string): number | null;          // whole string is an optional "-" then digits, else null
};
