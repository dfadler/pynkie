// Round 1: the laws one would write first. Written before seeing mutants.ts.
// A law gets the implementation under test and one random input, and returns true when it holds.
import type { Api } from './signatures.ts';

export type Gen = { list(): number[]; int(): number; size(): number; text(): string };
type Law<K extends keyof Api> = { name: string; holds: (f: Api[K], g: Gen) => boolean };
export type Laws = { [K in keyof Api]: Law<K>[] };

export const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const asc = (xs: number[]) => xs.every((x, i) => i === 0 || xs[i - 1] <= x);
const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);

export const laws: Laws = {
  sort: [
    { name: 'output is ascending', holds: (f, g) => asc(f(g.list())) },
    { name: 'keeps length', holds: (f, g) => { const xs = g.list(); return f(xs).length === xs.length; } },
  ],
  reverse: [
    { name: 'twice is identity', holds: (f, g) => { const xs = g.list(); return eq(f(f(xs)), xs); } },
    { name: 'keeps length', holds: (f, g) => { const xs = g.list(); return f(xs).length === xs.length; } },
  ],
  dedupe: [
    { name: 'no repeats', holds: (f, g) => { const r = f(g.list()); return new Set(r).size === r.length; } },
    { name: 'same members', holds: (f, g) => { const xs = g.list(); return eq(sorted([...new Set(f(xs))]), sorted([...new Set(xs)])); } },
  ],
  maximum: [
    { name: 'at least every element', holds: (f, g) => { const xs = g.list(); const m = f(xs); return xs.every((x) => m !== null && m >= x); } },
    { name: 'null on empty', holds: (f) => f([]) === null },
  ],
  clamp: [
    { name: 'result within bounds', holds: (f, g) => { const [lo, hi] = sorted([g.int(), g.int()]); const r = f(lo, hi, g.int()); return lo <= r && r <= hi; } },
  ],
  chunk: [
    { name: 'concatenation is the input', holds: (f, g) => { const xs = g.list(); return eq(f(g.size(), xs).flat(), xs); } },
    { name: 'no piece longer than n', holds: (f, g) => { const n = g.size(); return f(n, g.list()).every((c) => c.length <= n); } },
  ],
  merge: [
    { name: 'output is ascending', holds: (f, g) => asc(f(sorted(g.list()), sorted(g.list()))) },
    { name: 'length is the sum', holds: (f, g) => { const a = sorted(g.list()), b = sorted(g.list()); return f(a, b).length === a.length + b.length; } },
  ],
  search: [
    { name: 'a found index holds x', holds: (f, g) => { const xs = sorted(g.list()), x = g.int(); const i = f(xs, x); return i === -1 || xs[i] === x; } },
  ],
  runLength: [
    { name: 'expanding gives the input', holds: (f, g) => { const xs = g.list(), r = f(xs); return r.reduce((t, p) => t + Math.max(0, p[1]), 0) === xs.length && eq(r.flatMap(([v, n]) => Array(Math.max(0, n)).fill(v)), xs); } },
  ],
  parseInt10: [
    { name: 'round-trips printed integers', holds: (f, g) => { const n = g.int(); return f(String(n)) === n; } },
  ],
};
