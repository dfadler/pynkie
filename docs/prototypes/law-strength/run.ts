// node run.ts [laws-file] [mutants-file]   Which wrong implementations pass every law?
import type { Api } from './signatures.ts';
import type { Gen, Laws } from './laws.ts';
import { eq } from './laws.ts';
const { mutants } = (await import(process.argv[3] ?? './mutants.ts')) as typeof import('./mutants.ts');

const file = process.argv[2] ?? './laws.ts';
const { laws } = (await import(file)) as { laws: Laws };
const TRIALS = 2000;
const WIDE = process.env.WIDE === '1';

// narrow: lists up to 8, numbers within 1000. wide: adds long lists, long runs, big numbers, odd strings.
function gen(seed: number, wide: boolean): Gen {
  let s = seed;
  const below = (n: number) => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 8) % n; };
  const pick = <T>(xs: T[]) => xs[below(xs.length)];
  const int = () => {
    if (wide && below(10) === 0) return pick([0, 1e10, -1e10, 2 ** 31, Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER, below(2_000_001) - 1_000_000]);
    return below(5) === 0 ? below(2001) - 1000 : below(11) - 5;
  };
  const list = () => {
    if (wide && below(20) === 0) {
      if (below(4) === 0) return [...Array(250 + below(50)).fill(int()), int()];
      return Array.from({ length: 9 + below(300) }, int);
    }
    return Array.from({ length: below(9) }, int);
  };
  const alphabet = '0123456789-+ .ax' + (wide ? '\n\u0661' : '');
  const text = () => {
    if (wide && below(4) === 0) return pick(['', '-']) + pick(['0', '00', '']) + String(Math.abs(int())) + pick(['', ' ', '\n', '\n1', '0000000000']);
    return below(2) ? String(int()) : Array.from({ length: below(5) }, () => alphabet[below(alphabet.length)]).join('');
  };
  return { int, list, text, size: () => (wide && below(10) === 0 ? 1 + below(200) : 1 + below(4)) };
}

// Reference implementations: used only to check the laws and to confirm each mutant really is wrong.
const asc = (xs: number[]) => [...xs].sort((a, b) => a - b);
const ref: Api = {
  sort: asc,
  reverse: (xs) => [...xs].reverse(),
  dedupe: (xs) => [...new Set(xs)],
  maximum: (xs) => (xs.length ? Math.max(...xs) : null),
  clamp: (lo, hi, x) => Math.min(hi, Math.max(lo, x)),
  chunk: (n, xs) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n)),
  merge: (a, b) => asc([...a, ...b]),
  search: (xs, x) => xs.indexOf(x),
  runLength: (xs) => xs.reduce<[number, number][]>((r, x) => { const l = r.at(-1); if (l && l[0] === x) l[1]++; else r.push([x, 1]); return r; }, []),
  parseInt10: (s) => (/^-?\d+$/.test(s) ? Number(s) : null),
};

const args: { [K in keyof Api]: (g: Gen) => Parameters<Api[K]> } = {
  sort: (g) => [g.list()], reverse: (g) => [g.list()], dedupe: (g) => [g.list()], maximum: (g) => [g.list()],
  clamp: (g) => { const [lo, hi] = asc([g.int(), g.int()]); return [lo, hi, g.int()]; },
  chunk: (g) => [g.size(), g.list()],
  merge: (g) => [asc(g.list()), asc(g.list())],
  search: (g) => [asc(g.list()), g.int()],
  runLength: (g) => [g.list()],
  parseInt10: (g) => [g.text()],
};

// A duplicated element's index may legitimately be any of its positions.
const agrees = (k: keyof Api, a: any[], out: any) =>
  k === 'search' ? (out === -1 ? !a[0].includes(a[1]) : a[0][out] === a[1]) : eq(out, (ref[k] as any)(...a));

// Returns the name of the first law that fails or throws, else null.
function firstFailure(k: keyof Api, impl: any): string | null {
  for (const law of laws[k]) {
    const g = gen(1, WIDE);
    for (let i = 0; i < TRIALS; i++) {
      try { if (!law.holds(impl, g)) return law.name; } catch { return law.name + ' (threw)'; }
    }
  }
  return null;
}

function counterexample(k: keyof Api, impl: any): string | null {
  const g = gen(2, true);
  for (let i = 0; i < 20000; i++) {
    const a = args[k](g) as any[];
    const shown = JSON.stringify(a);
    const out = impl(...a);
    if (!agrees(k, a, out)) return `${shown} -> ${JSON.stringify(out)}`;
  }
  return null;
}

let wrong = 0, survived = 0;
for (const k of Object.keys(ref) as (keyof Api)[]) {
  const broken = firstFailure(k, ref[k]);
  if (broken) throw new Error(`law "${broken}" rejects the reference ${k}`);
  for (const m of mutants[k]) {
    const ce = counterexample(k, m.impl);
    if (!ce) { console.log(`UNCONFIRMED ${k}/${m.name}: never differed from the reference`); continue; }
    wrong++;
    if (!firstFailure(k, m.impl)) { survived++; console.log(`SURVIVED ${k}/${m.name}: ${ce}`); }
  }
}
console.log(`${file} ${WIDE ? 'wide' : 'narrow'}: ${survived} of ${wrong} wrong implementations passed every law`);
