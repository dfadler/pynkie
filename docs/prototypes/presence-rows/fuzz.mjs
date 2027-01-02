// Soundness search: random closed programs, type-checked, and every accepted one run on every outcome of its library
// calls. Unsound = a run ends in a case, or asks for an unprovided service, that the program's type does not list.
//   node fuzz.mjs [programs per rule, default 100000] [seed]
import { check, print, v, int, text, lam, app, letIn, block, fail, handle, provide, annot, teff, tvar, row, empty, Int, Text } from './checker.mjs';

const total = Number(process.argv[2] || 100000);
let seed = Number(process.argv[3] || 1);
const rand = n => { seed = (seed * 48271) % 2147483647; return seed % n; };
const pick = list => list[rand(list.length)];

const call = (name, ...args) => app(v(name), ...args);
const zero = call('pure', int(0));
const LIB = { 'File.read': ['NotFound', 'fs'], 'Net.fetch': ['Timeout', 'net'], 'Log.info': [null, 'log'], parseRow: ['BadRow', null] };
const CASES = ['C', 'D', 'NotFound', 'Timeout', 'BadRow'];
const SERVICES = { fs: 'realFs', net: 'realNet', log: 'logger' };
const payload = l => (l === 'C' || l === 'D' ? int(1) : text('p'));
const lib = name => block([['_', call(name, text('a'))]], zero);
const closedOrOpen = e => {
  const labels = CASES.filter(() => rand(3) === 0), open = rand(3) === 0;
  return annot(e, `${open ? '' : 'only '}[${labels}]`, () => teff(Int, row(Object.fromEntries(labels.map(l => [l, l === 'C' || l === 'D' ? Int : Text])), open ? tvar() : empty), tvar()));
};

let names = 0;
// an expression of type Effect<Int, ..>. vars: effects in scope. fns: one-argument effect functions in scope.
const gen = (depth, vars, fns) => {
  const leaves = [() => zero, () => { const l = pick(CASES); return fail(l, payload(l)); }, () => lib(pick(['File.read', 'Net.fetch', 'Log.info']))];
  if (vars.length) leaves.push(() => v(pick(vars)), () => v(pick(vars)));
  if (depth <= 0) return pick(leaves)();
  const sub = (vs = vars, fs = fns) => gen(depth - 1, vs, fs);
  const fresh = p => p + names++;
  const nodes = [
    ...leaves,
    () => block([['_', sub()], ['_', sub()]], zero),
    () => handle(sub(), pick(CASES), '_', sub()),
    () => handle(sub(), pick(CASES), '_', sub()),
    () => { const s = pick(Object.keys(SERVICES)); return provide(sub(), { [s]: v(SERVICES[s]) }); },
    () => { const x = fresh('x'); return letIn(x, sub(), sub([...vars, x])); },
    () => { const f = fresh('f'), x = fresh('e'); return letIn(f, lam([x], sub([...vars, x])), sub(vars, [...fns, f])); },
    () => { const x = fresh('e'); return app(lam([x], sub([...vars, x])), sub()); },
    () => closedOrOpen(sub()),
    () => block([['_', sub()], ['_', call('parseRow', text('1'))]], zero, 'Effect'),
  ];
  if (fns.length) nodes.push(() => call(pick(fns), sub()), () => call(pick(fns), sub()));
  return pick(nodes)();
};

// ---- evaluator. An effect is { run(world) } returning null (a value) or the name of the case it ends in.
const evaluate = (x, env) => {
  switch (x.tag) {
    case 'var': return env.get(x.name);
    case 'lam': return { lam: arg => evaluate(x.body, new Map(env).set(x.param, arg)) };
    case 'let': return evaluate(x.body, new Map(env).set(x.name, evaluate(x.value, env)));
    case 'annot': return evaluate(x.value, env);
    case 'fail': return { run: () => x.label };
    case 'int': case 'text': return null;
    case 'app': {
      const name = x.fn.tag === 'var' && x.fn.name;
      if (name === 'pure') return { run: () => null };
      if (Object.hasOwn(LIB, name || '')) {
        const [label, service] = LIB[name];
        return { run: w => { if (service && !w.provided.has(service)) w.needed.add(service); return label && w.fails() ? label : null; } };
      }
      return evaluate(x.fn, env).lam(evaluate(x.args[0], env));
    }
    case 'block': return { run: w => { for (const [, e] of [...x.steps, [null, x.last]]) { const out = evaluate(e, env).run(w); if (out) return out; } return null; } };
    case 'handle': return { run: w => { const out = evaluate(x.body, env).run(w); return out === x.label ? evaluate(x.handler, env).run(w) : out; } };
    case 'provide': return { run: w => { const inner = new Set([...w.provided, ...x.fields.map(f => f[0])]); return evaluate(x.body, env).run({ ...w, provided: inner }); } };
  }
  throw new Error(x.tag);
};
const outcomes = expr => { // every case and service reachable over all choices of which library calls fail
  const cases = new Set(), needed = new Set();
  const stack = [[]];
  let runs = 0;
  while (stack.length && runs < 4096) {
    const chosen = stack.pop(); let i = 0; runs++;
    const fails = () => { if (i === chosen.length) { stack.push([...chosen, true]); chosen.push(false); } return chosen[i++]; };
    const out = evaluate(expr, new Map()).run({ provided: new Set(), needed, fails });
    if (out) cases.add(out);
  }
  return { cases, needed, cut: stack.length > 0 };
};
const listed = s => new Set(s.split(',').map(x => x.trim()).filter(x => x && x !== '..'));

let bad = 0;
for (const mark of ['literal', 'free']) {
  let accepted = 0, handled = 0, unsound = 0, cut = 0, first;
  seed = Number(process.argv[3] || 1); names = 0;
  for (let n = 0; n < total; n++) {
    const expr = gen(2 + rand(4), [], []);
    const r = check(expr, [], { mark, lift: 'implicit' });
    if (!r.ok) continue;
    const m = r.type === 'Seq m => m<Int>' ? ['', '', ''] : r.type.match(/^Effect<\w+, \[([^\]]*)\], \{([^}]*)\}>$/);
    if (!m) { if (!first) first = `unreadable type ${r.type}`; unsound++; continue; }
    accepted++;
    const shown = print(expr);
    if (shown.includes(' handle ')) handled++;
    const got = outcomes(expr); if (got.cut) cut++;
    const cases = listed(m[1]), services = listed(m[2]);
    const escaped = [...got.cases].filter(c => !cases.has(c)), unmet = [...got.needed].filter(s => !services.has(s));
    if (escaped.length || unmet.length) { unsound++; if (!first || shown.length < first.length) first = `${shown}\n    type ${r.type}; escaped ${escaped} unmet ${unmet}`; }
  }
  console.log(`MARK=${mark}: ${total} programs, ${accepted} accepted (${handled} with handle), ${unsound} unsound${cut ? `, ${cut} not run on every outcome` : ''}`);
  if (first) console.log(`  shortest: ${first}`);
  bad += unsound;
}
process.exitCode = bad ? 1 : 0;
