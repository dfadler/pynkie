// Throwaway checker for issue 25: Hindley-Milner with let-generalisation, row
// unification, and single-parameter type classes over a partly applied type whose
// open position is chosen by the instance. No parser: programs are built with the
// expression constructors at the bottom. Soundness is not proved.

export class Problem extends Error {}

// ---- types ----------------------------------------------------------------
let nextId = 0, level = 0, deferred = [];
// class Functor f => Seq f: a Seq instance must open the same parameter as the type's Functor instance
const supers = { Seq: ['Functor'] };
export const tvar = (cls = []) => ({ tag: 'var', id: nextId++, ref: null, cls: new Set([...cls].flatMap(c => [c, ...(supers[c] || [])])), level });
export const tcon = (name, ...args) => ({ tag: 'con', name, args });
export const tapp = (fn, arg) => ({ tag: 'app', fn, arg }); // a type variable applied to a type: m<a>
export const tfun = (...ts) => ts.reduceRight((ret, param) => tcon('->', param, ret));
export const empty = { tag: 'empty' };
export const ext = (label, type, rest) => ({ tag: 'ext', label, type, rest });
export const row = (fields, tail = empty) => Object.entries(fields).reduceRight((r, [l, t]) => ext(l, t, r), tail);
export const teff = (value, failures, services) => tcon('Effect', value, failures, services); // value first (ADR 0008)

// ---- classes and instances --------------------------------------------------
// An instance names a type and which of its parameters is the open one.
// GAP=last ignores that and takes the last parameter, as Haskell would.
let instances = [];
const inst = (cls, name, hole, arity) => ({ cls, name, hole: process.env.GAP === 'last' ? arity - 1 : hole, arity });
const gaps = i => `${i.name}<${Array.from({ length: i.arity }, (_, k) => (k === i.hole ? '_' : 'abcd'[k])).join(', ')}>`;
const holeFor = (cls, name) => {
  const found = instances.filter(i => i.cls === cls && i.name === name);
  if (!found.length) throw new Problem(`${name} has no ${cls} instance`);
  if (found.length > 1) throw new Problem(`${name} has two ${cls} instances, ${found.map(gaps).join(' and ')}, and nothing here says which one is meant`);
  return found[0].hole;
};

// ---- unification ------------------------------------------------------------
const prune = t => { while (t.tag === 'var' && t.ref) t = t.ref; return t; };
// m<a> where m is already known to be Effect<_, e, s> is just Effect<a, e, s>
const norm = t => {
  t = prune(t);
  if (t.tag === 'app') {
    const f = prune(t.fn);
    if (f.tag === 'pcon') { const args = [...f.args]; args.splice(f.hole, 0, t.arg); return tcon(f.name, ...args); }
  }
  return t;
};
const children = t => (t.tag === 'con' || t.tag === 'pcon' ? t.args : t.tag === 'app' ? [t.fn, t.arg] : t.tag === 'ext' ? [t.type, t.rest] : []);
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
    else if (t.tag === 'pcon') v.cls.forEach(c => { if (holeFor(c, t.name) !== t.hole) throw new Problem(`${show(t)} has no ${c} instance`); });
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
  if (a.tag === 'app' && b.tag === 'app') {
    const f = prune(a.fn), g = prune(b.fn);
    // m<a> = f<b> means m = f only if one class (superclasses included) fixes the open
    // position for both. Otherwise (Result<_, e> against Result<v, _>) wait until one is known.
    if (f !== g && ![...f.cls].some(c => g.cls.has(c))) { deferred.push([a, b]); return; }
    unify1(f, g);
    return unify1(a.arg, b.arg);
  }
  if (a.tag === 'app' || b.tag === 'app') {
    const [ap, k] = a.tag === 'app' ? [a, b] : [b, a];
    const m = prune(ap.fn);
    if (k.tag !== 'con' || k.name === '->') throw new Problem(`expected ${show(ap)} but found ${show(k)}`);
    if (!m.cls.size) throw new Problem(`cannot tell which parameter of ${k.name} is the open one: no class is involved`);
    const hole = holeFor([...m.cls][0], k.name); // bindVar checks the other classes agree
    bindVar(m, { tag: 'pcon', name: k.name, hole, args: k.args.filter((_, i) => i !== hole) });
    return unify1(ap.arg, k.args[hole]);
  }
  if (isRow(a) && isRow(b)) {
    if (a.tag === 'empty' && b.tag === 'empty') return;
    if (a.tag === 'empty') [a, b] = [b, a];
    const [t, rest] = rewrite(b, a.label, tailOf(a.rest));
    unify1(a.type, t);
    return unify1(a.rest, rest);
  }
  if (a.tag !== b.tag || a.name !== b.name || a.args.length !== b.args.length || a.hole !== b.hole) throw new Problem(`expected ${show(a)} but found ${show(b)}`);
  a.args.forEach((x, i) => unify1(x, b.args[i]));
};
const settle = () => { // retry the equations that were waiting for a type to become known
  for (let progress = true; progress;) {
    progress = false;
    const pending = deferred; deferred = [];
    for (const [a, b] of pending) { const n = deferred.length; unify1(a, b); if (deferred.length === n) progress = true; }
  }
};
export const unify = (a, b) => { unify1(a, b); settle(); };
const stuck = () => {
  if (!deferred.length) return;
  const [a, b] = deferred[0];
  throw new Problem(`${show(a)} and ${show(b)} must be the same type, and that cannot be written in an inferred type: the two classes open different parameters`);
};

// ---- printing ---------------------------------------------------------------
const labels = r => { r = prune(r); return r.tag === 'ext' ? [r.label, ...labels(r.rest)] : []; };
export const show = type => {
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
  const go = (t, nested = false) => {
    t = norm(t);
    switch (t.tag) {
      case 'var': return name(t);
      case 'app': return `${go(t.fn)}<${go(t.arg)}>`;
      case 'pcon': { const args = t.args.map(x => go(x)); args.splice(t.hole, 0, '_'); return `${t.name}<${args.join(', ')}>`; }
      case 'empty': case 'ext': return rowText(t, '[', ']');
      case 'con':
        if (t.name === '->') { const s = `${go(t.args[0], true)} -> ${go(t.args[1])}`; return nested ? `(${s})` : s; }
        if (t.name === 'Effect') return `Effect<${go(t.args[0])}, ${rowText(t.args[1], '[', ']')}, ${rowText(t.args[2], '{', '}')}>`;
        return t.args.length ? `${t.name}<${t.args.map(x => go(x)).join(', ')}>` : t.name;
    }
  };
  const body = go(type);
  return (cons.length ? `${cons.join(', ')} => ` : '') + body;
};

// ---- inference --------------------------------------------------------------
const freeVars = (t, out = new Set()) => { t = prune(t); if (t.tag === 'var') out.add(t); children(t).forEach(c => freeVars(c, out)); return out; };
const generalize = type => ({ vars: [...freeVars(type)].filter(v => v.level > level), type });
const instantiate = ({ vars, type }) => {
  const fresh = new Map(vars.map(q => [q, tvar(q.cls)]));
  const go = t => {
    t = prune(t);
    switch (t.tag) {
      case 'var': return fresh.get(t) || t;
      case 'con': case 'pcon': return { ...t, args: t.args.map(go) };
      case 'app': return tapp(go(t.fn), go(t.arg));
      case 'ext': return ext(t.label, go(t.type), go(t.rest));
      default: return t;
    }
  };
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
      try { t = infer(x.value, env); settle(); stuck(); } finally { level--; }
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
      const [, failures, services] = norm(t).args, f = labels(failures), s = labels(services);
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
const coreInstances = () => [
  ...['Seq', 'Functor'].flatMap(c => [inst(c, 'Option', 0, 1), inst(c, 'List', 0, 1), inst(c, 'Effect', 0, 3), inst(c, 'Result', 0, 2)]),
  inst('MapFailure', 'Result', 1, 2), // Result<v, _>: a second open position on the same type
];
const prelude = new Map(Object.entries({
  // class Seq m:  pure : a -> m<a>;  bind : m<a> -> (a -> m<b>) -> m<b>
  pure: () => { const m = tvar(['Seq']), a = tvar(); return tfun(a, tapp(m, a)); },
  bind: () => { const m = tvar(['Seq']), a = tvar(), b = tvar(); return tfun(tapp(m, a), tfun(a, tapp(m, b)), tapp(m, b)); },
  // class Functor f:  map : (a -> b) -> f<a> -> f<b>
  map: () => { const f = tvar(['Functor']), a = tvar(), b = tvar(); return tfun(tfun(a, b), tapp(f, a), tapp(f, b)); },
  // class MapFailure f:  mapFailure : (e -> x) -> f<e> -> f<x>
  mapFailure: () => { const f = tvar(['MapFailure']), a = tvar(), b = tvar(); return tfun(tfun(a, b), tapp(f, a), tapp(f, b)); },
  Some: () => { const a = tvar(); return tfun(a, tcon('Option', a)); },
  None: () => tcon('Option', tvar()),
  Ok: () => { const a = tvar(); return tfun(a, tcon('Result', a, tvar())); },
  Err: () => { const e = tvar(); return tfun(e, tcon('Result', tvar(), e)); },
  single: () => { const a = tvar(); return tfun(a, tcon('List', a)); },
  pair: () => { const a = tvar(), b = tvar(); return tfun(a, b, tcon('Pair', a, b)); },
  add: () => tfun(Int, Int, Int),
  length: () => tfun(Text, Int),
  half: () => tfun(Int, tcon('Option', Int)),
  parseInt: () => tfun(Text, tcon('Result', Int, Text)),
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
  nextId = 0; level = 0; deferred = []; spied = [];
  instances = [...coreInstances(), ...extra.map(i => inst(...i))];
  for (const i of instances) for (const sup of supers[i.cls] || []) if (holeFor(sup, i.name) !== i.hole) throw new Error(`${i.cls} and ${sup} instances of ${i.name} open different parameters`);
  try {
    const t = infer(expr, prelude);
    settle(); stuck();
    return { ok: true, type: show(t), spied: spied.map(([label, s]) => [label, show(s)]) };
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
