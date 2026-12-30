// Throwaway checker for issue 25, second design: one open position per type.
// A type declares the order its parameters open in, and is stored curried in that
// order, so m<a> against a known type always takes the type's first open parameter
// and m<a> = f<b> always means m = f, a = b (as in Haskell). A second position is
// reached through a class over a type with two open parameters: p<v, e>.
// Copied from checker.mjs and changed; see README for what differs.

export class Problem extends Error {}

// ---- types ----------------------------------------------------------------
let nextId = 0, level = 0, wanted = []; // wanted: class constraints on a type not yet known, [class, type]
// class Functor f => Seq f: a Seq instance must open the same parameter as the type's Functor instance
const supers = { Seq: ['Functor'] };
export const tvar = (cls = []) => ({ tag: 'var', id: nextId++, ref: null, cls: new Set([...cls].flatMap(c => [c, ...(supers[c] || [])])), level });
export const tcon = (name, ...args) => ({ tag: 'con', name, args });
export const tapp = (fn, arg) => ({ tag: 'app', fn, arg }); // a type variable applied to a type: m<a>; p<v, e> is tapp(tapp(p, e), v)
export const tfun = (...ts) => ts.reduceRight((ret, param) => tcon('->', param, ret));
export const empty = { tag: 'empty' };
export const ext = (label, type, rest) => ({ tag: 'ext', label, type, rest });
export const row = (fields, tail = empty) => Object.entries(fields).reduceRight((r, [l, t]) => ext(l, t, r), tail);

// ---- types' open orders, classes and instances ------------------------------
// types[name][i] = where the i-th written parameter is stored. The last stored one opens first.
// DESIGN=written (ADR 0010): one rule for all types, the first written parameter opens first; a type gives only its
// number of parameters. DESIGN=type: the same, except that Pair declares that its second parameter opens first.
// OPEN=last is the control run for DESIGN=written: the rule broken, the last written parameter opens first.
const fixedRule = process.env.DESIGN === 'written';
const arity = { Option: 1, List: 1, Effect: 3, Result: 2, Pair: 2, Map: 2, Values: 2, Triple: 3 };
const declared = fixedRule ? {} : { Pair: [0, 1] };
const broken = fixedRule && process.env.OPEN === 'last';
const rule = n => Array.from({ length: n }, (_, i) => (broken ? i : n - 1 - i));
const types = Object.fromEntries(Object.entries(arity).map(([name, n]) => [name, declared[name] || rule(n)]));
const con = (name, ...written) => { const stored = []; types[name].forEach((at, i) => { stored[at] = written[i]; }); return tcon(name, ...stored); };
export const teff = (value, failures, services) => con('Effect', value, failures, services);
const tresult = (value, failure) => con('Result', value, failure);
const classOpens = { Seq: 1, Functor: 1, MapFailure: 2 }; // how many open parameters the class's type has
let instances = [];
const gapped = (name, gaps) => `${name}<${types[name].map((_, i) => (gaps.includes(i) ? '_' : 'abcd'[i])).join(', ')}>`;
const firstOpen = (name, n) => types[name].map((stored, i) => [stored, i]).filter(([stored]) => stored >= types[name].length - n).map(([, i]) => i).sort();
const declare = (cls, name, gaps) => { // instance Seq Result<_, b>: gaps = [0]
  const allowed = firstOpen(name, classOpens[cls]);
  if (String([...gaps].sort()) !== String(allowed)) throw new Problem(`instance ${cls} ${gapped(name, gaps)} is refused: ${fixedRule ? `a type opens its parameters in written order, so the only ${cls} instance ${name} can have is ${gapped(name, allowed)}` : `${name} is declared to open as ${gapped(name, allowed)}, so that is the only ${cls} instance it can have`}`);
  if (instances.some(i => i.cls === cls && i.name === name)) throw new Problem(`${name} already has a ${cls} instance`);
  instances.push({ cls, name });
};
const hasInstance = (cls, t) => { // t is a known type, possibly partly applied
  if (!types[t.name] || !instances.some(i => i.cls === cls && i.name === t.name)) throw new Problem(`${t.name} has no ${cls} instance`);
  if (types[t.name].length - t.args.length !== classOpens[cls]) throw new Problem(`${show(t)} has no ${cls} instance`);
};

// ---- unification ------------------------------------------------------------
const prune = t => { while (t.tag === 'var' && t.ref) t = t.ref; return t; };
// m<a> where m is already known to be Effect<_, f, s> is just Effect<a, f, s>
const norm = t => {
  t = prune(t);
  if (t.tag === 'app') {
    const f = norm(t.fn);
    if (f.tag === 'con' && types[f.name] && f.args.length < types[f.name].length) return tcon(f.name, ...f.args, t.arg);
  }
  return t;
};
const children = t => (t.tag === 'con' ? t.args : t.tag === 'app' ? [t.fn, t.arg] : t.tag === 'ext' ? [t.type, t.rest] : []);
const occursAdjust = (v, t) => {
  t = prune(t);
  if (t === v) throw new Problem('a type would have to contain itself');
  if (t.tag === 'var') t.level = Math.min(t.level, v.level);
  children(t).forEach(c => occursAdjust(v, c));
};
const bindVar = (v, t) => {
  occursAdjust(v, t);
  if (v.cls.size) {
    if (t.tag === 'var') v.cls.forEach(c => t.cls.add(c));
    else if (t.tag === 'con') v.cls.forEach(c => hasInstance(c, t));
    else if (t.tag === 'app') v.cls.forEach(c => wanted.push([c, t])); // Seq of p<_, e>, p not yet known
    else throw new Problem(`${show(t)} has no ${[...v.cls].join(' or ')} instance`);
  }
  v.ref = t;
};
const rewrite = (r, label, forbidden) => { // find `label` in row r, growing an open tail if needed
  r = prune(r);
  if (r.tag === 'ext') {
    if (r.label === label) return [r.type, r.rest];
    const [t, rest] = rewrite(r.rest, label, forbidden);
    return [t, ext(r.label, r.type, rest)];
  }
  if (r.tag === 'var') {
    if (r === forbidden) throw new Problem('a row would have to contain itself');
    const t = tvar(), rest = tvar();
    bindVar(r, ext(label, t, rest));
    return [t, rest];
  }
  throw new Problem(`${label} is not allowed here: the type is closed and does not list it`);
};
const tailOf = r => { r = prune(r); return r.tag === 'ext' ? tailOf(r.rest) : r; };
const isRow = t => t.tag === 'ext' || t.tag === 'empty';
const unify1 = (a, b) => {
  a = norm(a); b = norm(b);
  if (a === b) return;
  if (a.tag === 'var') return bindVar(a, b);
  if (b.tag === 'var') return bindVar(b, a);
  if (a.tag === 'app' && b.tag === 'app') { unify1(a.fn, b.fn); return unify1(a.arg, b.arg); }
  if (a.tag === 'app' || b.tag === 'app') {
    const [ap, k] = a.tag === 'app' ? [a, b] : [b, a];
    if (k.tag !== 'con' || !types[k.name] || !k.args.length) {
      const m = prune(ap.fn);
      if (k.tag === 'con' && k.name !== '->' && m.tag === 'var' && m.cls.size) throw new Problem(`${show(k)} has no ${[...m.cls][0]} instance`);
      throw new Problem(`expected ${show(ap)} but found ${show(k)}`);
    }
    unify1(ap.fn, tcon(k.name, ...k.args.slice(0, -1))); // the last stored argument is the open one
    return unify1(ap.arg, k.args[k.args.length - 1]);
  }
  if (isRow(a) && isRow(b)) {
    if (a.tag === 'empty' && b.tag === 'empty') return;
    if (a.tag === 'empty') [a, b] = [b, a];
    const [t, rest] = rewrite(b, a.label, tailOf(a.rest));
    unify1(a.type, t);
    return unify1(a.rest, rest);
  }
  if (a.tag !== b.tag || a.name !== b.name || a.args.length !== b.args.length) throw new Problem(`expected ${show(a)} but found ${show(b)}`);
  a.args.forEach((x, i) => unify1(x, b.args[i]));
};
const settle = () => { // check the waiting class constraints whose type has become known
  wanted = wanted.filter(([cls, t]) => { const n = norm(t); if (n.tag === 'app') return true; hasInstance(cls, n); return false; });
};
export const unify = (a, b) => { unify1(a, b); settle(); };

// ---- printing ---------------------------------------------------------------
const labels = r => { r = prune(r); return r.tag === 'ext' ? [r.label, ...labels(r.rest)] : []; };
export const show = (type, constraints = []) => {
  const names = new Map(), cons = [];
  const name = v => {
    if (!names.has(v)) {
      const pool = v.cls.size ? 'mfgh' : 'abcdeuvwxyz', used = [...names.values()];
      names.set(v, [...pool].find(c => !used.includes(c)) || `t${v.id}`);
      const implied = [...v.cls].flatMap(c => supers[c] || []);
      cons.push(...[...v.cls].filter(c => !implied.includes(c)).sort().map(c => `${c} ${names.get(v)}`));
    }
    return names.get(v);
  };
  const rowText = (r, open, close) => {
    const tail = tailOf(r);
    return open + [...labels(r), ...(tail.tag === 'var' ? ['..'] : [])].join(', ') + close;
  };
  let pad = [];
  const go = (t, nested = false) => {
    t = norm(t);
    switch (t.tag) {
      case 'var': return name(t);
      case 'app': { const args = []; while (t.tag === 'app') { args.push(go(t.arg)); t = norm(t.fn); } return `${go(t)}<${[...pad, ...args].join(', ')}>`; }
      case 'empty': case 'ext': return rowText(t, '[', ']');
      case 'con':
        if (t.name === '->') { const s = `${go(t.args[0], true)} -> ${go(t.args[1])}`; return nested ? `(${s})` : s; }
        if (t.name === 'Effect') { const [val, f, s] = types.Effect.map(at => t.args[at]); return `Effect<${val ? go(val) : '_'}, ${f ? rowText(f, '[', ']') : '_'}, ${s ? rowText(s, '{', '}') : '_'}>`; }
        if (types[t.name]) return `${t.name}<${types[t.name].map(stored => (stored < t.args.length ? go(t.args[stored]) : '_')).join(', ')}>`;
        return t.args.length ? `${t.name}<${t.args.map(x => go(x)).join(', ')}>` : t.name;
    }
  };
  const body = go(type);
  const implied = (cls, t) => constraints.some(([c, u]) => u === t && (supers[c] || []).includes(cls));
  for (const [cls, t] of constraints) if (!implied(cls, t)) { pad = Array(classOpens[cls]).fill('_'); const c = `${cls} ${go(t)}`; pad = []; if (!cons.includes(c)) cons.push(c); } // the same constraint can be wanted twice (by bind and by pure); print it once
  return (cons.length ? `${cons.join(', ')} => ` : '') + body;
};

// ---- inference --------------------------------------------------------------
const freeVars = (t, out = new Set()) => { t = prune(t); if (t.tag === 'var') out.add(t); children(t).forEach(c => freeVars(c, out)); return out; };
const generalize = type => {
  const isNew = v => v.level > level, vars = [...freeVars(type)].filter(isNew);
  const mine = wanted.filter(([, t]) => [...freeVars(t)].some(isNew)); // constraints that travel with the type
  wanted = wanted.filter(w => !mine.includes(w));
  for (const [, t] of mine) for (const v of freeVars(t)) if (isNew(v) && !vars.includes(v)) vars.push(v);
  return { vars, type, wanted: mine };
};
const instantiate = ({ vars, type, wanted: carried = [] }) => {
  const fresh = new Map(vars.map(q => [q, tvar(q.cls)]));
  const go = t => {
    t = prune(t);
    switch (t.tag) {
      case 'var': return fresh.get(t) || t;
      case 'con': return { ...t, args: t.args.map(go) };
      case 'app': return tapp(go(t.fn), go(t.arg));
      case 'ext': return ext(t.label, go(t.type), go(t.rest));
      default: return t;
    }
  };
  for (const [cls, t] of carried) wanted.push([cls, go(t)]);
  return go(type);
};
const asEffect = (t, form) => {
  t = norm(t);
  if (t.tag === 'con' && t.name !== 'Effect') throw new Problem(`${form} works on an Effect, but this is ${show(t)}`);
  return t;
};
const within = (what, f) => { try { return f(); } catch (e) { if (e instanceof Problem) e.message = `${what}: ${e.message}`; throw e; } };
const bound = (env, name, type) => new Map(env).set(name, { vars: [], type });

let spied;
const infer = (x, env) => {
  switch (x.tag) {
    case 'var': {
      const found = env.get(x.name);
      if (!found) throw new Problem(`unknown name ${x.name}`);
      return typeof found === 'function' ? found() : instantiate(found);
    }
    case 'int': return Int;
    case 'text': return Text;
    case 'lam': { const p = tvar(); return tfun(p, infer(x.body, bound(env, x.param, p))); }
    case 'app': {
      let f = infer(x.fn, env);
      for (const arg of x.args) { const r = tvar(); unify(f, tfun(infer(arg, env), r)); f = r; }
      return f;
    }
    case 'let': {
      level++;
      let t;
      try { t = infer(x.value, env); settle(); } finally { level--; }
      return infer(x.body, new Map(env).set(x.name, generalize(t)));
    }
    case 'block': { // { a <- e1; b <- e2; last }  is  bind(e1, a -> bind(e2, b -> last))
      const go = ([step, ...rest]) => (step ? app(v('bind'), step[1], lam([step[0]], go(rest))) : x.last);
      return infer(go(x.steps), env);
    }
    case 'fail': return teff(tvar(), ext(x.label, infer(x.payload, env), tvar()), tvar());
    case 'handle': { // e handle { Label(p) -> handler }: removes Label from the failures
      const a = tvar(), rest = tvar(), services = tvar(), payload = tvar();
      unify(asEffect(infer(x.body, env), 'handle'), teff(a, ext(x.label, payload, rest), services));
      unify(infer(x.handler, bound(env, x.param, payload)), teff(a, rest, services));
      return teff(a, rest, services);
    }
    case 'provide': { // e provide { name: value }: removes name from the services
      const a = tvar(), failures = tvar(), rest = tvar();
      const needed = x.fields.reduceRight((r, [label, value]) => ext(label, infer(value, env), r), rest);
      const body = asEffect(infer(x.body, env), 'provide');
      within('provide', () => unify(body, teff(a, failures, needed)));
      return teff(a, failures, rest);
    }
    case 'annot': { const t = infer(x.value, env); within('annotation', () => unify(t, x.type())); return t; }
    case 'spy': { const t = infer(x.value, env); spied.push([x.label, t]); return t; }
    case 'main': {
      const t = asEffect(infer(x.body, env), 'main');
      unify(t, teff(tvar(), tvar(), tvar()));
      const [, failures, services] = types.Effect.map(at => norm(t).args[at]), f = labels(failures), s = labels(services);
      if (f.length || s.length) throw new Problem(`main is refused: ${[f.length && `unhandled failures ${f.join(', ')}`, s.length && `unprovided services ${s.join(', ')}`].filter(Boolean).join('; ')}`);
      unify(failures, empty); unify(services, empty);
      return t;
    }
  }
  throw new Error(`unknown expression ${x.tag}`);
};

// ---- the standard library the programs use -----------------------------------
export const Int = tcon('Int'), Text = tcon('Text'), Unit = tcon('Unit'), Config = tcon('Config');
export const FileSystem = tcon('FileSystem'), Network = tcon('Network'), Logger = tcon('Logger');
const coreInstances = [
  ...['Seq', 'Functor'].flatMap(c => [[c, 'Option', [0]], [c, 'List', [0]], [c, 'Effect', [0]], [c, 'Result', [0]]]),
  ['MapFailure', 'Result', [0, 1]], // both parameters open: the second position is reached through this
];
const prelude = new Map(Object.entries({
  // class Seq m:  pure : a -> m<a>;  bind : m<a> -> (a -> m<b>) -> m<b>
  pure: () => { const m = tvar(['Seq']), a = tvar(); return tfun(a, tapp(m, a)); },
  bind: () => { const m = tvar(['Seq']), a = tvar(), b = tvar(); return tfun(tapp(m, a), tfun(a, tapp(m, b)), tapp(m, b)); },
  // class Functor f:  map : (a -> b) -> f<a> -> f<b>
  map: () => { const f = tvar(['Functor']), a = tvar(), b = tvar(); return tfun(tfun(a, b), tapp(f, a), tapp(f, b)); },
  // class MapFailure p:  mapFailure : (e -> x) -> p<v, e> -> p<v, x>     (p has two open parameters)
  mapFailure: () => { const p = tvar(['MapFailure']), e = tvar(), x = tvar(), val = tvar(); return tfun(tfun(e, x), tapp(tapp(p, e), val), tapp(tapp(p, x), val)); },
  Some: () => { const a = tvar(); return tfun(a, tcon('Option', a)); },
  None: () => tcon('Option', tvar()),
  Ok: () => { const a = tvar(); return tfun(a, tresult(a, tvar())); },
  Err: () => { const e = tvar(); return tfun(e, tresult(tvar(), e)); },
  single: () => { const a = tvar(); return tfun(a, tcon('List', a)); },
  pair: () => { const a = tvar(), b = tvar(); return tfun(a, b, con('Pair', a, b)); },
  // used by the DESIGN=written programs: a type whose useful parameter is second, its wrapper, and a three-parameter type
  names: () => con('Map', Int, Text),
  values: () => { const k = tvar(), val = tvar(); return tfun(con('Map', k, val), con('Values', val, k)); }, // type Values<v, k> = Values(Map<k, v>)
  toMap: () => { const k = tvar(), val = tvar(); return tfun(con('Values', val, k), con('Map', k, val)); },
  triple: () => { const a = tvar(), b = tvar(), c = tvar(); return tfun(a, b, c, con('Triple', a, b, c)); },
  add: () => tfun(Int, Int, Int),
  length: () => tfun(Text, Int),
  half: () => tfun(Int, tcon('Option', Int)),
  parseInt: () => tfun(Text, tresult(Int, Text)),
  unit: () => Unit,
  defaultConfig: () => Config,
  realFs: () => FileSystem, fakeFs: () => FileSystem, realNet: () => Network, logger: () => Logger,
  // every library effect is open in both rows: "at least this failure, at least this service"
  'File.read': () => tfun(Text, teff(Text, ext('NotFound', Text, tvar()), ext('fs', FileSystem, tvar()))),
  'Config.parse': () => tfun(Text, teff(Config, ext('Invalid', Text, tvar()), tvar())),
  'Net.fetch': () => tfun(Text, teff(Text, ext('Timeout', Unit, tvar()), ext('net', Network, tvar()))),
  'Log.info': () => tfun(Text, teff(Unit, tvar(), ext('log', Logger, tvar()))),
}));

// check a program; extra = instances declared by the program itself
export const check = (expr, extra = []) => {
  nextId = 0; level = 0; wanted = []; spied = []; instances = [];
  try {
    // in the control run the library's instances follow the broken rule, so programs fail in the checking, not here
    for (const [cls, name, gaps] of coreInstances) declare(cls, name, broken ? firstOpen(name, classOpens[cls]) : gaps);
    for (const i of extra) declare(...i);
    const t = infer(expr, prelude);
    settle();
    return { ok: true, type: show(t, wanted), spied: spied.map(([label, s]) => [label, show(s)]) };
  } catch (e) {
    if (!(e instanceof Problem)) throw e;
    return { ok: false, error: e.message };
  }
};

// ---- expression constructors and a printer (Paren syntax, ADR 0008) -----------
export const v = name => ({ tag: 'var', name });
export const int = value => ({ tag: 'int', value });
export const text = value => ({ tag: 'text', value });
export const lam = (params, body) => params.reduceRight((b, param) => ({ tag: 'lam', param, body: b }), body);
export const app = (fn, ...args) => ({ tag: 'app', fn, args });
export const letIn = (name, value, body) => ({ tag: 'let', name, value, body });
export const block = (steps, last) => ({ tag: 'block', steps, last });
export const fail = (label, payload) => ({ tag: 'fail', label, payload });
export const handle = (body, label, param, handler) => ({ tag: 'handle', body, label, param, handler });
export const provide = (body, fields) => ({ tag: 'provide', body, fields: Object.entries(fields) });
export const annot = (value, shown, type) => ({ tag: 'annot', value, shown, type });
export const spy = (label, value) => ({ tag: 'spy', label, value });
export const main = body => ({ tag: 'main', body });

export const print = x => {
  switch (x.tag) {
    case 'var': return x.name;
    case 'int': return String(x.value);
    case 'text': return JSON.stringify(x.value);
    case 'lam': { const ps = []; let b = x; while (b.tag === 'lam') { ps.push(b.param); b = b.body; } return `(${ps.join(', ')}) -> ${print(b)}`; }
    case 'app': return `${x.fn.tag === 'lam' ? `(${print(x.fn)})` : print(x.fn)}(${x.args.map(print).join(', ')})`;
    case 'let': return `let ${x.name} = ${print(x.value)}; ${print(x.body)}`;
    case 'block': return `{ ${[...x.steps.map(([n, e]) => `${n} <- ${print(e)}`), print(x.last)].join('; ')} }`;
    case 'fail': return `fail(${x.label}(${print(x.payload)}))`;
    case 'handle': return `${print(x.body)} handle { ${x.label}(${x.param}) -> ${print(x.handler)} }`;
    case 'provide': return `${print(x.body)} provide { ${x.fields.map(([l, e]) => `${l}: ${print(e)}`).join(', ')} }`;
    case 'annot': return `(${print(x.value)} : ${x.shown})`;
    case 'spy': return print(x.value);
    case 'main': return `main = ${print(x.body)}`;
  }
};
