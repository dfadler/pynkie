// Round 2: tightened after reading the round 1 survivors, so score it on holdout.ts, not mutants.ts.
import { eq, type Laws } from './laws.ts';

const asc = (xs: number[]) => xs.every((x, i) => i === 0 || xs[i - 1] <= x);
const count = (xs: number[], v: number) => xs.filter((x) => x === v).length;
const sameBag = (a: number[], b: number[]) => a.length === b.length && a.every((v) => count(a, v) === count(b, v));

export const laws: Laws = {
  sort: [{ name: 'ascending permutation', holds: (f, g) => { const xs = g.list(), r = f(xs); return asc(r) && sameBag(r, xs); } }],
  reverse: [
    { name: 'singleton unchanged', holds: (f, g) => { const x = g.int(); return eq(f([x]), [x]); } },
    { name: 'reverses concatenation', holds: (f, g) => { const a = g.list(), b = g.list(); return eq(f([...a, ...b]), [...f(b), ...f(a)]); } },
  ],
  dedupe: [
    { name: 'empty stays empty', holds: (f) => eq(f([]), []) },
    { name: 'appending adds only new values, at the end', holds: (f, g) => { const xs = g.list(), x = g.int(); return eq(f([...xs, x]), xs.includes(x) ? f(xs) : [...f(xs), x]); } },
  ],
  maximum: [
    { name: 'null exactly on empty, else a largest element', holds: (f, g) => { const xs = g.list(), m = f(xs); return xs.length === 0 ? m === null : m !== null && xs.includes(m) && xs.every((x) => m >= x); } },
  ],
  clamp: [
    { name: 'x, lo or hi by position', holds: (f, g) => { const [lo, hi] = [g.int(), g.int()].sort((a, b) => a - b), x = g.int(); return f(lo, hi, x) === (x < lo ? lo : x > hi ? hi : x); } },
  ],
  chunk: [
    { name: 'concatenation is the input', holds: (f, g) => { const n = g.size(), xs = g.list(); return eq(f(n, xs).flat(), xs); } },
    { name: 'full pieces, then one of 1..n', holds: (f, g) => { const n = g.size(), r = f(n, g.list()); return r.every((c, i) => (i < r.length - 1 ? c.length === n : c.length >= 1 && c.length <= n)); } },
  ],
  merge: [{ name: 'ascending, same elements as both', holds: (f, g) => { const a = g.list().sort((x, y) => x - y), b = g.list().sort((x, y) => x - y), r = f(a, b); return asc(r) && sameBag(r, [...a, ...b]); } }],
  search: [{ name: 'finds x exactly when present', holds: (f, g) => { const xs = g.list().sort((a, b) => a - b), x = g.int(), i = f(xs, x); return xs.includes(x) ? xs[i] === x : i === -1; } }],
  runLength: [
    { name: 'expanding gives the input', holds: (f, g) => { const xs = g.list(), r = f(xs); return r.reduce((t, p) => t + Math.max(0, p[1]), 0) === xs.length && eq(r.flatMap(([v, n]) => Array(Math.max(0, n)).fill(v)), xs); } },
    { name: 'runs are non-empty and maximal', holds: (f, g) => { const r = f(g.list()); return r.every(([v, n], i) => n >= 1 && (i === 0 || r[i - 1][0] !== v)); } },
  ],
  parseInt10: [
    { name: 'round-trips printed integers', holds: (f, g) => { const n = g.int(); return f(String(n)) === n; } },
    { name: 'a number only for digit strings', holds: (f, g) => { const s = g.text(), r = f(s); return r === null || (/^-?\d+$/.test(s) && r === Number(s)); } },
  ],
};
