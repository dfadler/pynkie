import type { Api } from './signatures.ts';

const asc = (xs: number[]) => [...xs].sort((a, b) => a - b);
const uniq = (xs: number[]) => [...new Set(xs)];
const pieces = (n: number, xs: number[]) =>
  Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
const runs = (xs: number[]) => {
  const out: [number, number][] = [];
  for (const x of xs) {
    const last = out[out.length - 1];
    if (last && last[0] === x) last[1]++;
    else out.push([x, 1]);
  }
  return out;
};
const digits = (s: string) => (/^-?[0-9]+$/.test(s) ? Number(s) : null);

export const mutants: { [K in keyof Api]: { name: string; impl: Api[K] }[] } = {
  sort: [
    { name: 'identity', impl: (xs) => [...xs] },
    { name: 'always empty', impl: () => [] },
    { name: 'lexicographic default sort', impl: (xs) => [...xs].sort() },
    { name: 'drops duplicates', impl: (xs) => asc(uniq(xs)) },
    { name: 'single bubble pass', impl: (xs) => {
      const r = [...xs];
      for (let i = 0; i + 1 < r.length; i++) if (r[i] > r[i + 1]) [r[i], r[i + 1]] = [r[i + 1], r[i]];
      return r;
    } },
    { name: 'leaves last element unsorted', impl: (xs) => [...asc(xs.slice(0, -1)), ...xs.slice(-1)] },
  ],
  reverse: [
    { name: 'identity', impl: (xs) => [...xs] },
    { name: 'always empty', impl: () => [] },
    { name: 'sorts descending', impl: (xs) => asc(xs).reverse() },
    { name: 'swaps only first and last', impl: (xs) =>
      xs.length < 2 ? [...xs] : [xs[xs.length - 1], ...xs.slice(1, -1), xs[0]] },
    { name: 'drops original first element', impl: (xs) => xs.slice(1).reverse() },
    { name: 'rotates by one', impl: (xs) => [...xs.slice(-1), ...xs.slice(0, -1)] },
  ],
  dedupe: [
    { name: 'identity', impl: (xs) => [...xs] },
    { name: 'always empty', impl: () => [] },
    { name: 'adjacent repeats only', impl: (xs) => xs.filter((x, i) => i === 0 || x !== xs[i - 1]) },
    { name: 'keeps last occurrences', impl: (xs) => xs.filter((x, i) => xs.lastIndexOf(x) === i) },
    { name: 'sorts the result', impl: (xs) => asc(uniq(xs)) },
    { name: 'keeps only values occurring once', impl: (xs) =>
      xs.filter((x) => xs.indexOf(x) === xs.lastIndexOf(x)) },
  ],
  maximum: [
    { name: 'always null', impl: () => null },
    { name: 'first element', impl: (xs) => (xs.length ? xs[0] : null) },
    { name: 'last element', impl: (xs) => (xs.length ? xs[xs.length - 1] : null) },
    { name: 'starts from zero', impl: (xs) => (xs.length ? xs.reduce((m, x) => (x > m ? x : m), 0) : null) },
    { name: 'skips last element', impl: (xs) =>
      xs.length ? xs.slice(0, -1).reduce((m, x) => (x > m ? x : m), xs[0]) : null },
    { name: 'zero for empty', impl: (xs) => (xs.length ? Math.max(...xs) : 0) },
  ],
  clamp: [
    { name: 'returns x', impl: (_lo, _hi, x) => x },
    { name: 'returns lo', impl: (lo) => lo },
    { name: 'lower bound only', impl: (lo, _hi, x) => Math.max(lo, x) },
    { name: 'upper bound only', impl: (_lo, hi, x) => Math.min(hi, x) },
    { name: 'out of range goes to lo', impl: (lo, hi, x) => (x < lo || x > hi ? lo : x) },
    { name: 'treats zero bound as absent', impl: (lo, hi, x) => {
      if (lo && x < lo) return lo;
      if (hi && x > hi) return hi;
      return x;
    } },
  ],
  chunk: [
    { name: 'always empty', impl: () => [] },
    { name: 'whole list as one chunk', impl: (_n, xs) => (xs.length ? [[...xs]] : []) },
    { name: 'drops short last chunk', impl: (n, xs) => pieces(n, xs).filter((c) => c.length === n) },
    { name: 'empty list gives one empty chunk', impl: (n, xs) => (xs.length ? pieces(n, xs) : [[]]) },
    { name: 'trailing empty chunk on exact multiple', impl: (n, xs) =>
      xs.length && xs.length % n === 0 ? [...pieces(n, xs), []] : pieces(n, xs) },
    { name: 'n chunks instead of length n', impl: (n, xs) =>
      xs.length ? pieces(Math.ceil(xs.length / n), xs) : [] },
  ],
  merge: [
    { name: 'concatenation', impl: (a, b) => [...a, ...b] },
    { name: 'returns first list', impl: (a) => [...a] },
    { name: 'drops duplicates', impl: (a, b) => asc(uniq([...a, ...b])) },
    { name: 'forgets remaining tails', impl: (a, b) => {
      const out: number[] = [];
      let i = 0, j = 0;
      while (i < a.length && j < b.length) out.push(a[i] <= b[j] ? a[i++] : b[j++]);
      return out;
    } },
    { name: 'interleaves alternately', impl: (a, b) => {
      const out: number[] = [];
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        if (i < a.length) out.push(a[i]);
        if (i < b.length) out.push(b[i]);
      }
      return out;
    } },
    { name: 'empty when either is empty', impl: (a, b) => (a.length && b.length ? asc([...a, ...b]) : []) },
  ],
  search: [
    { name: 'always -1', impl: () => -1 },
    { name: 'always 0', impl: () => 0 },
    { name: 'binary search never checks last slot', impl: (xs, x) => {
      let lo = 0, hi = xs.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (xs[mid] === x) return mid;
        if (xs[mid] < x) lo = mid + 1;
        else hi = mid;
      }
      return -1;
    } },
    { name: 'insertion point when absent', impl: (xs, x) => {
      const i = xs.findIndex((v) => v >= x);
      return i === -1 ? xs.length : i;
    } },
    { name: 'misses index zero', impl: (xs, x) => {
      const i = xs.indexOf(x);
      return i > 0 ? i : -1;
    } },
    { name: 'first element not less than x', impl: (xs, x) => xs.findIndex((v) => v >= x) },
  ],
  runLength: [
    { name: 'always empty', impl: () => [] },
    { name: 'every element count one', impl: (xs) => xs.map((x): [number, number] => [x, 1]) },
    { name: 'global counts', impl: (xs) =>
      uniq(xs).map((v): [number, number] => [v, xs.filter((x) => x === v).length]) },
    { name: 'drops final run', impl: (xs) => runs(xs).slice(0, -1) },
    { name: 'pair order swapped', impl: (xs) => runs(xs).map(([v, c]): [number, number] => [c, v]) },
    { name: 'counts capped at two', impl: (xs) => runs(xs).map(([v, c]): [number, number] => [v, Math.min(c, 2)]) },
  ],
  parseInt10: [
    { name: 'always null', impl: () => null },
    { name: 'builtin parseInt', impl: (s) => {
      const n = parseInt(s, 10);
      return Number.isNaN(n) ? null : n;
    } },
    { name: 'Number coercion', impl: (s) => {
      const n = Number(s);
      return Number.isNaN(n) ? null : n;
    } },
    { name: 'no negatives', impl: (s) => (/^[0-9]+$/.test(s) ? Number(s) : null) },
    { name: 'unanchored match', impl: (s) => {
      const m = s.match(/-?[0-9]+/);
      return m ? Number(m[0]) : null;
    } },
    { name: 'zero treated as failure', impl: (s) => digits(s) || null },
  ],
};
