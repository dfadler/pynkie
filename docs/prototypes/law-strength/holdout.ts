// Held-out wrong implementations: each is plausible and differs from the spec on some valid input.
import type { Api } from './signatures.ts';

const asc = (xs: number[]): number[] => [...xs].sort((a, b) => a - b);

const uniq = (xs: number[]): number[] => [...new Set(xs)];

const max = (xs: number[]): number | null =>
  xs.length === 0 ? null : xs.reduce((m, x) => (x > m ? x : m));

const clamp = (lo: number, hi: number, x: number): number => (x < lo ? lo : x > hi ? hi : x);

const chunk = (n: number, xs: number[]): number[][] => {
  const out: number[][] = [];
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n));
  return out;
};

const merge = (a: number[], b: number[]): number[] => {
  const out: number[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) out.push(b[j]! < a[i]! ? b[j++]! : a[i++]!);
  return out.concat(a.slice(i), b.slice(j));
};

// Binary search returning some index of x.
const search = (xs: number[], x: number): number => {
  let l = 0;
  let r = xs.length - 1;
  while (l <= r) {
    const m = (l + r) >> 1;
    if (xs[m] === x) return m;
    if (xs[m]! < x) l = m + 1;
    else r = m - 1;
  }
  return -1;
};

const runLength = (xs: number[]): [number, number][] => {
  const out: [number, number][] = [];
  for (const x of xs) {
    const last = out[out.length - 1];
    if (last && last[0] === x) last[1]++;
    else out.push([x, 1]);
  }
  return out;
};

const parse = (s: string): number | null => (/^-?[0-9]+$/.test(s) ? Number(s) : null);

export const mutants: { [K in keyof Api]: { name: string; impl: Api[K] }[] } = {
  sort: [
    { name: 'default string sort when any value >= 1000', impl: (xs) => (xs.some((x) => Math.abs(x) >= 1000) ? [...xs].sort() : asc(xs)) },
    { name: 'dedupes long lists', impl: (xs) => (xs.length > 20 ? asc(uniq(xs)) : asc(xs)) },
    { name: 'insertion sort with capped passes', impl: (xs) => {
      const a = [...xs];
      for (let p = 0; p < 32; p++)
        for (let i = 0; i + 1 < a.length; i++) if (a[i]! > a[i + 1]!) [a[i], a[i + 1]] = [a[i + 1]!, a[i]!];
      return a;
    } },
    { name: 'sorts via Int32Array for integer input', impl: (xs) => (xs.every(Number.isInteger) ? Array.from(Int32Array.from(xs).sort()) : asc(xs)) },
    { name: 'comparator rounds away small differences', impl: (xs) => [...xs].sort((a, b) => Math.trunc(a - b)) },
    { name: 'only sorts first 100', impl: (xs) => asc(xs.slice(0, 100)).concat(xs.slice(100)) },
  ],
  reverse: [
    { name: 'truncates beyond 50', impl: (xs) => xs.slice(0, 50).reverse() },
    { name: 'sorts descending when input already ascending-looking check fails on ends', impl: (xs) =>
      xs.length > 2 && xs[0]! < xs[xs.length - 1]! ? asc(xs).reverse() : [...xs].reverse() },
    { name: 'long lists reversed in blocks', impl: (xs) => chunk(64, xs).flatMap((c) => c.reverse()) },
    { name: 'swaps one step too many on long even lists', impl: (xs) => {
      const a = [...xs];
      const half = a.length > 16 && a.length % 2 === 0 ? a.length / 2 + 1 : a.length >> 1;
      for (let i = 0; i < half; i++) [a[i], a[a.length - 1 - i]] = [a[a.length - 1 - i]!, a[i]!];
      return a;
    } },
    { name: 'drops zeros at the end of input', impl: (xs) => {
      const r = [...xs].reverse();
      if (r.length > 1 && r[0] === 0) r.shift();
      return r;
    } },
    { name: 'int32 coercion', impl: (xs) => xs.map((x) => (Number.isInteger(x) ? x | 0 : x)).reverse() },
  ],
  dedupe: [
    { name: 'only removes adjacent repeats on long lists', impl: (xs) => (xs.length > 30 ? runLength(xs).map((p) => p[0]) : uniq(xs)) },
    { name: 'keeps last occurrence when more than 8', impl: (xs) => (xs.length > 8 ? uniq([...xs].reverse()).reverse() : uniq(xs)) },
    { name: 'seen-window of 16', impl: (xs) => {
      const out: number[] = [];
      for (const x of xs) if (!out.slice(-16).includes(x)) out.push(x);
      return out;
    } },
    { name: 'identifies x and -x beyond 100', impl: (xs) => {
      const seen = new Set<number>();
      return xs.filter((x) => {
        const k = Math.abs(x) > 100 ? Math.abs(x) : x;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    } },
    { name: 'hash buckets mod 1e6+3', impl: (xs) => {
      const seen = new Set<number>();
      return xs.filter((x) => {
        const k = x % 1000003;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    } },
    { name: 'sorted output for long lists', impl: (xs) => (xs.length > 12 ? asc(uniq(xs)) : uniq(xs)) },
  ],
  maximum: [
    { name: 'starts from 0 for long lists', impl: (xs) => (xs.length > 5 ? xs.reduce((m, x) => Math.max(m, x), 0) : max(xs)) },
    { name: 'only looks at first 100', impl: (xs) => max(xs.slice(0, 100)) },
    { name: 'starts from MIN_SAFE_INTEGER', impl: (xs) => (xs.length ? xs.reduce((m, x) => Math.max(m, x), Number.MIN_SAFE_INTEGER) : null) },
    { name: 'zero max treated as empty', impl: (xs) => max(xs) || null },
    { name: 'skips last element of long odd list', impl: (xs) => max(xs.length > 10 && xs.length % 2 ? xs.slice(0, -1) : xs) },
    { name: 'int32 comparison', impl: (xs) => (xs.length ? xs.reduce((m, x) => ((x | 0) > (m | 0) ? x : m)) : null) },
  ],
  clamp: [
    { name: 'falsy lo bound ignored', impl: (lo, hi, x) => (lo && x < lo ? lo : x > hi ? hi : x) },
    { name: 'falsy hi bound ignored', impl: (lo, hi, x) => (x < lo ? lo : hi && x > hi ? hi : x) },
    { name: 'int32 result', impl: (lo, hi, x) => {
      const r = clamp(lo, hi, x);
      return Number.isInteger(r) ? r | 0 : r;
    } },
    { name: 'rounds x when range is wide', impl: (lo, hi, x) => clamp(lo, hi, hi - lo > 1000 ? Math.round(x) : x) },
    { name: 'swaps bounds by string order', impl: (lo, hi, x) => {
      const [a, b] = [lo, hi].sort();
      return clamp(a!, b!, x);
    } },
    { name: 'huge x treated as missing', impl: (lo, hi, x) => (Math.abs(x) > 1e9 ? lo : clamp(lo, hi, x)) },
  ],
  chunk: [
    { name: 'drops short tail on long lists', impl: (n, xs) => {
      const c = chunk(n, xs);
      return xs.length > 20 ? c.filter((p) => p.length === n) : c;
    } },
    { name: 'at most 100 chunks', impl: (n, xs) => chunk(n, xs).slice(0, 100) },
    { name: 'caps n at 32', impl: (n, xs) => chunk(Math.min(n, 32), xs) },
    { name: 'merges singleton tail when n > 2', impl: (n, xs) => {
      const c = chunk(n, xs);
      if (n > 2 && c.length > 1 && c[c.length - 1]!.length === 1) {
        const t = c.pop()!;
        c[c.length - 1]!.push(...t);
      }
      return c;
    } },
    { name: 'pads tail with zeros when n >= 5', impl: (n, xs) => chunk(n, xs).map((p) => (n >= 5 ? p.concat(Array(n - p.length).fill(0)) : p)) },
    { name: 'oversized n gives no chunks', impl: (n, xs) => (n > xs.length + 1 ? [] : chunk(n, xs)) },
  ],
  merge: [
    { name: 'drops cross-list duplicates on long input', impl: (a, b) => (a.length + b.length > 20 ? uniq(merge(a, b)) : merge(a, b)) },
    { name: 'default sort', impl: (a, b) => [...a, ...b].sort() },
    { name: 'loses rest of longer tail after 10', impl: (a, b) => {
      const out = merge(a, b);
      if (a.length === 0 || b.length === 0) return out;
      const cut = Math.min(a[a.length - 1]!, b[b.length - 1]!);
      const head = out.filter((x) => x <= cut);
      return head.concat(out.slice(head.length, head.length + 10));
    } },
    { name: 'concat shortcut ignores empty-check of overlap', impl: (a, b) =>
      a.length && b.length && a[0]! <= b[0]! && a[a.length - 1]! <= b[b.length - 1]! && a.length > 6 ? a.concat(b) : merge(a, b) },
    { name: 'zero ends a list', impl: (a, b) => {
      const out: number[] = [];
      let i = 0;
      let j = 0;
      while (a[i] && b[j]) out.push(b[j]! < a[i]! ? b[j++]! : a[i++]!);
      return out.concat(a.slice(i), b.slice(j));
    } },
    { name: 'stops interleaving after 64', impl: (a, b) => merge(a.slice(0, 64), b.slice(0, 64)).concat(a.slice(64), b.slice(64)) },
  ],
  search: [
    { name: 'iteration cap of 7', impl: (xs, x) => {
      let l = 0;
      let r = xs.length - 1;
      for (let k = 0; k < 7 && l <= r; k++) {
        const m = (l + r) >> 1;
        if (xs[m] === x) return m;
        if (xs[m]! < x) l = m + 1;
        else r = m - 1;
      }
      return -1;
    } },
    { name: 'linear scan of first 100', impl: (xs, x) => xs.slice(0, 100).indexOf(x) },
    { name: 'never checks final candidate on long lists', impl: (xs, x) => {
      if (xs.length <= 4) return xs.indexOf(x);
      let l = 0;
      let r = xs.length - 1;
      while (l < r) {
        const m = (l + r) >> 1;
        if (xs[m] === x) return m;
        if (xs[m]! < x) l = m + 1;
        else r = m - 1;
      }
      return -1;
    } },
    { name: 'interpolation guard rejects negatives', impl: (xs, x) => (x < 0 && xs.length > 3 ? -1 : search(xs, x)) },
    { name: 'near match within relative tolerance', impl: (xs, x) => xs.findIndex((y) => Math.abs(y - x) <= Math.abs(x) * 1e-9) },
    { name: 'returns 0 for absent below range', impl: (xs, x) => (xs.length > 5 && x < xs[0]! ? 0 : search(xs, x)) },
  ],
  runLength: [
    { name: 'count saturates at 255', impl: (xs) => runLength(xs).map(([v, c]) => [v, Math.min(c, 255)]) },
    { name: 'splits runs longer than 9', impl: (xs) => runLength(xs).flatMap(([v, c]) =>
      chunk(9, Array<number>(c).fill(v)).map((p): [number, number] => [v, p.length])) },
    { name: 'global counts on long lists', impl: (xs) => {
      if (xs.length <= 15) return runLength(xs);
      return uniq(xs).map((v): [number, number] => [v, xs.filter((x) => x === v).length]);
    } },
    { name: 'drops final run of one on long lists', impl: (xs) => {
      const r = runLength(xs);
      if (xs.length > 10 && r[r.length - 1]![1] === 1) r.pop();
      return r;
    } },
    { name: 'joins values equal by magnitude', impl: (xs) => {
      const out: [number, number][] = [];
      for (const x of xs) {
        const last = out[out.length - 1];
        if (last && Math.abs(last[0]) === Math.abs(x)) last[1]++;
        else out.push([x, 1]);
      }
      return out;
    } },
    { name: 'near-equal large numbers merged', impl: (xs) => {
      const out: [number, number][] = [];
      for (const x of xs) {
        const last = out[out.length - 1];
        if (last && Math.abs(last[0] - x) <= Math.abs(x) * 1e-9) last[1]++;
        else out.push([x, 1]);
      }
      return out;
    } },
  ],
  parseInt10: [
    { name: 'Number after trim', impl: (s) => parse(s.trim()) },
    { name: 'multiline anchors', impl: (s) => (/^-?\d+$/m.test(s) ? parseInt(s, 10) : null) },
    { name: 'int32 conversion', impl: (s) => {
      const n = parse(s);
      return n === null ? null : n | 0;
    } },
    { name: 'rejects leading zeros', impl: (s) => (/^-?0\d/.test(s) ? null : parse(s)) },
    { name: 'rejects beyond safe integer', impl: (s) => {
      const n = parse(s);
      return n === null || !Number.isSafeInteger(n) ? null : n;
    } },
    { name: 'unicode digits accepted loosely', impl: (s) => (/^-?\p{Nd}+$/u.test(s) ? parseInt(s.normalize('NFKC'), 10) : null) },
  ],
};
