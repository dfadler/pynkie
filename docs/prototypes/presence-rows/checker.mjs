// ADR 0050 (presence marks) on a copy of ../sequencing-class/checker-per-type.mjs. Changed: row unification, handle,
// provide, the "never used" check, and printing (present names only). MARK=literal (default) is the ADR as read: handle
// and provide give their own entry the mark "absent" unless an arm forces "present". MARK=free is the proposed
// correction: that mark is left undetermined, and "never used" looks for an input mark that came from handle and was
// never forced present. Control runs:
// SABOTAGE=keep: handle's output keeps the input's mark. SABOTAGE=arm: the output's mark ignores what the arm raises.
// The original header follows.
// Throwaway checker for issue 25, second design: one open position per type.
// A type declares the order its parameters open in, and is stored curried in that
// order, so m<a> against a known type always takes the type's first open parameter
// and m<a> = f<b> always means m = f, a = b (as in Haskell). A second position is
// reached through a class over a type with two open parameters: p<v, e>.
// Copied from checker.mjs and changed; see README for what differs.

export class Problem extends Error {}

// ---- types ----------------------------------------------------------------
let nextId = 0, level = 0, wanted = []; // wanted: class constraints on a type not yet known, [class, type]
// Issue 60 (docs/prototypes/sequencing-gaps): how a Result or Option step joins an Effect block. check(..., { lift }):
//   none      ADR 0010 as it stands: one bind, nothing lifted
//   implicit  the checker lifts a step whose type is known to be Result or Option when the block is known to be Effect
//   class     every step goes through lift : n<a> -> m<a> of a class Lift n m; the last line fixes m
//   class-all the same, and the last line is lifted too
//   alias     Result<a, e> is Effect<a, e, s> for any services s
let liftMode = 'none', lifts = [], liftPairs = []; // lifts: waiting { from, to } pairs; liftPairs: declared Lift instances, "Result>Effect"
// class Functor f => Seq f: a Seq instance must open the same parameter as the type's Functor instance
const supers = { Seq: ['Functor'] };
export const tvar = (cls = []) => ({ tag: 'var', id: nextId++, ref: null, cls: new Set([...cls].flatMap(c => [c, ...(supers[c] || [])])), level, lacks: new Set(), handled: false });
export const tcon = (name, ...args) => ({ tag: 'con', name, args });
export const tapp = (fn, arg) => ({ tag: 'app', fn, arg }); // a type variable applied to a type: m<a>; p<v, e> is tapp(tapp(p, e), v)
export const tfun = (...ts) => ts.reduceRight((ret, param) => tcon('->', param, ret));
export const empty = { tag: 'empty' };
// A set: each name once, with a mark (present, absent, or a variable). The tail is empty or a variable that lacks
// every name listed in front of it.
const PRESENT = tcon('present'), ABSENT = tcon('absent');
const sabotage = process.env.SABOTAGE;
export const ext = (label, type, rest, mark = PRESENT) => {
  const tail = tailOf(rest);
  if (tail.tag === 'var') tail.lacks.add(label);
  return { tag: 'ext', label, type, rest, mark };
};
export const row = (fields, tail = empty) => Object.entries(fields).reduceRight((r, [l, t]) => ext(l, t, r), tail);

// ---- types' open orders, classes and instances ------------------------------
// types[name][i] = where the i-th written parameter is stored. The last stored one opens first.
// DESIGN=written (ADR 0010): one rule for all types, the first written parameter opens first; a type gives only its
// number of parameters. DESIGN=type: the same, except that Pair declares that its second parameter opens first.
// OPEN=last is the control run for DESIGN=written: the rule broken, the last written parameter opens first.
const fixedRule = process.env.DESIGN === 'written';
const arity = { Option: 1, List: 1, Effect: 3, Result: 2, Pair: 2, Map: 2, Values: 2, Triple: 3, Parser: 1 };
const declared = fixedRule ? {} : { Pair: [0, 1] };
const broken = fixedRule && process.env.OPEN === 'last';
const rule = n => Array.from({ length: n }, (_, i) => (broken ? i : n - 1 - i));
const types = Object.fromEntries(Object.entries(arity).map(([name, n]) => [name, declared[name] || rule(n)]));
const con = (name, ...written) => { const stored = []; types[name].forEach((at, i) => { stored[at] = written[i]; }); return tcon(name, ...stored); };
export const teff = (value, failures, services) => con('Effect', value, failures, services);
export const tresult = (value, failure) => (liftMode === 'alias' ? teff(value, failure, tvar()) : con('Result', value, failure));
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
const children = t => (t.tag === 'con' ? t.args : t.tag === 'app' ? [t.fn, t.arg] : t.tag === 'ext' ? [t.type, t.rest, t.mark] : []);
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
  if (t.tag === 'var') { v.lacks.forEach(l => t.lacks.add(l)); t.handled ||= v.handled; }
  else if (isRow(t) && v.lacks.size) {
    const { entries, tail } = flat(t);
    for (const l of v.lacks) if (entries.has(l)) absent(l, entries.get(l).mark);
    if (tail.tag === 'var') v.lacks.forEach(l => tail.lacks.add(l));
  }
  v.ref = t;
};
const tailOf = r => { r = prune(r); return r.tag === 'ext' ? tailOf(r.rest) : r; };
const isRow = t => t.tag === 'ext' || t.tag === 'empty';
const flat = r => { // the entries of a set by name, and its tail
  const entries = new Map();
  for (r = prune(r); r.tag === 'ext'; r = prune(r.rest)) if (!entries.has(r.label)) entries.set(r.label, r);
  return { entries, tail: r };
};
const refused = l => new Problem(`${l} is not allowed here: the type is closed and does not list it`);
const absent = (l, m) => { // force a mark to absent
  m = prune(m);
  if (m.tag === 'var') bindVar(m, ABSENT); else if (m.name === 'present') throw refused(l);
};
const unifyRows = (a, b) => {
  const A = flat(a), B = flat(b);
  const can = (tail, l) => tail.tag === 'var' && !tail.lacks.has(l);
  const toB = [], toA = []; // entries one side lists and the other side's tail may still take
  for (const [l, x] of A.entries) {
    const y = B.entries.get(l);
    if (!y) { if (can(B.tail, l)) toB.push(x); else absent(l, x.mark); continue; }
    const m = prune(x.mark), n = prune(y.mark);
    if (m.tag === 'con' && n.tag === 'con' && m.name !== n.name) throw refused(l);
    unify1(m, n);
    if (prune(m).name !== 'absent') unify1(x.type, y.type);
  }
  for (const [l, y] of B.entries) if (!A.entries.has(l)) { if (can(A.tail, l)) toA.push(y); else absent(l, y.mark); }
  const ta = prune(A.tail), tb = prune(B.tail);
  const chain = (list, tail) => list.reduceRight((r, e) => ext(e.label, e.type, r, e.mark), tail);
  if (ta === tb) { if (toA.length || toB.length) throw new Problem('a row would have to contain itself'); return; }
  if (ta.tag === 'empty' && tb.tag === 'empty') return;
  if (ta.tag === 'empty') return bindVar(tb, chain(toB, empty));
  if (tb.tag === 'empty') return bindVar(ta, chain(toA, empty));
  if (!toA.length && !toB.length) return bindVar(ta, tb);
  const rest = tvar();
  for (const l of [...ta.lacks, ...tb.lacks]) rest.lacks.add(l);
  bindVar(ta, chain(toA, rest));
  bindVar(tb, chain(toB, rest));
};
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
  if (isRow(a) && isRow(b)) return unifyRows(a, b);
  if (a.tag !== b.tag || a.name !== b.name || a.args.length !== b.args.length) throw new Problem(`expected ${show(a)} but found ${show(b)}`);
  a.args.forEach((x, i) => unify1(x, b.args[i]));
};
// what a declared Lift instance does to the types; a pair not listed here only passes the value type across
const liftTypes = {
  'Result>Effect': (n, k) => { const a = tvar(), e = tvar(); unify1(n, con('Result', a, e)); unify1(k, teff(a, e, tvar())); },
  'Option>Effect': (n, k) => { const a = tvar(); unify1(n, tcon('Option', a)); unify1(k, teff(a, ext('NoValue', Unit, tvar()), tvar())); },
};
const known = t => t.tag === 'con' && t.name !== '->' && (!types[t.name] || t.args.length === types[t.name].length);
const solveLifts = () => { // decide each waiting lift once both its step and its block are known types
  for (let again = true; again;) {
    again = false;
    for (const l of [...lifts]) {
      const n = norm(l.from), k = norm(l.to);
      if (known(n) && !types[n.name]) throw new Problem(`${show(n)} has no Seq instance`);
      if (!known(n) || !known(k)) continue;
      lifts = lifts.filter(x => x !== l); again = true;
      if (n.name === k.name) unify1(n, k);
      else if (!liftPairs.includes(`${n.name}>${k.name}`)) throw new Problem(`a step of type ${n.name} cannot join a block of type ${k.name}: there is no Lift instance from ${n.name} to ${k.name}`);
      else (liftTypes[`${n.name}>${k.name}`] || ((a, b) => unify1(a.args[a.args.length - 1], b.args[b.args.length - 1])))(n, k);
    }
  }
};
const settle = () => { // check the waiting class constraints whose type has become known
  solveLifts();
  wanted = wanted.filter(([cls, t]) => { const n = norm(t); if (n.tag === 'app') return true; hasInstance(cls, n); return false; });
};
export const unify = (a, b) => { unify1(a, b); settle(); };

// ---- printing ---------------------------------------------------------------
const labels = r => [...flat(r).entries.values()].filter(e => prune(e.mark).name === 'present').map(e => e.label); // present names only
export const show = (type, constraints = [], pending = []) => {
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
  for (const l of pending) { const c = `Lift ${go(l.from)} ${go(l.to)}`; if (!cons.includes(c)) cons.push(c); } // a lift whose step or block is still unknown
  return (cons.length ? `${cons.join(', ')} => ` : '') + body;
};

// ---- inference --------------------------------------------------------------
const freeVars = (t, out = new Set()) => { t = prune(t); if (t.tag === 'var') out.add(t); children(t).forEach(c => freeVars(c, out)); return out; };
const generalize = type => {
  const isNew = v => v.level > level, vars = [...freeVars(type)].filter(isNew);
  const mine = wanted.filter(([, t]) => [...freeVars(t)].some(isNew)); // constraints that travel with the type
  wanted = wanted.filter(w => !mine.includes(w));
  for (const [, t] of mine) for (const v of freeVars(t)) if (isNew(v) && !vars.includes(v)) vars.push(v);
  const mineL = lifts.filter(l => [...freeVars(l.from), ...freeVars(l.to)].some(isNew)); // waiting lifts travel with the type too
  lifts = lifts.filter(l => !mineL.includes(l));
  for (const l of mineL) for (const v of [...freeVars(l.from), ...freeVars(l.to)]) if (isNew(v) && !vars.includes(v)) vars.push(v);
  return { vars, type, wanted: mine, lifts: mineL };
};
const instantiate = ({ vars, type, wanted: carried = [], lifts: carriedL = [] }) => {
  const fresh = new Map(vars.map(q => [q, Object.assign(tvar(q.cls), { lacks: new Set(q.lacks), handled: q.handled })]));
  const go = t => {
    t = prune(t);
    switch (t.tag) {
      case 'var': return fresh.get(t) || t;
      case 'con': return { ...t, args: t.args.map(go) };
      case 'app': return tapp(go(t.fn), go(t.arg));
      case 'ext': return ext(t.label, go(t.type), go(t.rest), go(t.mark));
      default: return t;
    }
  };
  for (const [cls, t] of carried) wanted.push([cls, go(t)]);
  for (const l of carriedL) lifts.push({ from: go(l.from), to: go(l.to) });
  return go(type);
};
const asEffect = (t, form) => {
  t = norm(t);
  if (t.tag === 'con' && t.name !== 'Effect') throw new Problem(`${form} works on an Effect, but this is ${show(t)}`);
  return t;
};
const within = (what, f) => { try { return f(); } catch (e) { if (e instanceof Problem) e.message = `${what}: ${e.message}`; throw e; } };
const bound = (env, name, type) => new Map(env).set(name, { vars: [], type });

let spied, arms, params, markMode;
const ownMark = m => { // the mark handle and provide give their own entry in the output
  m = prune(m);
  if (m.tag !== 'var') return;
  if (markMode === 'literal') bindVar(m, ABSENT); else m.handled = true;
};
const neverUsed = () => {
  const shared = new Set(); // marks a parameter's type also holds: a caller can still make them present
  params.forEach(p => freeVars(p, shared));
  for (const [label, mark] of arms) {
    const m = prune(mark);
    if (m.tag === 'var' ? m.handled && !shared.has(m) : m.name === 'absent') throw new Problem(`the arm for ${label} is never used`);
  }
};
const infer = (x, env) => {
  switch (x.tag) {
    case 'var': {
      const found = env.get(x.name);
      if (!found) throw new Problem(`unknown name ${x.name}`);
      return typeof found === 'function' ? found() : instantiate(found);
    }
    case 'int': return Int;
    case 'text': return Text;
    case 'lam': { const p = tvar(); params.push(p); return tfun(p, infer(x.body, bound(env, x.param, p))); }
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
      if (liftMode === 'implicit' || liftMode.startsWith('class')) return inferLiftedBlock(x, env);
      if (x.at) return infer(annot(block(x.steps, x.last), x.at, () => teff(tvar(), tvar(), tvar())), env); // do Effect { ... }
      const go = ([step, ...rest]) => (step ? app(v('bind'), step[1], lam([step[0]], go(rest))) : x.last);
      return infer(go(x.steps), env);
    }
    case 'fail': return teff(tvar(), ext(x.label, infer(x.payload, env), tvar()), tvar());
    case 'handle': { // e handle { Label(p) -> handler }
      const a = tvar(), rest = tvar(), services = tvar(), payload = tvar(), raised = tvar(), was = tvar(), will = tvar();
      unify(asEffect(infer(x.body, env), 'handle'), teff(a, ext(x.label, payload, rest, was), services));
      const out = ext(x.label, raised, rest, will); // same tail, its own mark and payload type
      const arm = sabotage === 'arm' ? ext(x.label, raised, rest, tvar()) : out;
      unify(infer(x.handler, bound(env, x.param, payload)), teff(a, arm, services));
      ownMark(will);
      arms.push([x.label, was]);
      return teff(a, sabotage === 'keep' ? ext(x.label, payload, rest, was) : out, services);
    }
    case 'provide': { // e provide { name: value }
      const a = tvar(), failures = tvar(), rest = tvar();
      let needed = rest, left = rest;
      for (const [label, value] of [...x.fields].reverse()) {
        const will = tvar();
        needed = ext(label, infer(value, env), needed, tvar());
        left = ext(label, tvar(), left, will);
        ownMark(will);
      }
      const body = asEffect(infer(x.body, env), 'provide');
      within('provide', () => unify(body, teff(a, failures, needed)));
      return teff(a, failures, left);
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

// A block under the lifting options of issue 60. Each step is inferred on its own first, then joined to the block.
const inferLiftedBlock = (x, env) => {
  const steps = [];
  for (const [name, expr] of x.steps) { const t = infer(expr, env), a = tvar(); steps.push([t, a]); env = bound(env, name, a); }
  const last = infer(x.last, env), b = tvar();
  if (liftMode !== 'implicit') { // class Lift n m: every step is lift(step) : m<a>; the block's m comes from its last line
    const m = tvar(['Seq']);
    if (x.at) unify(tapp(m, tvar()), teff(tvar(), tvar(), tvar()));
    for (const [t, a] of steps) lifts.push({ from: t, to: tapp(m, a) });
    if (liftMode === 'class-all') lifts.push({ from: last, to: tapp(m, b) }); else unify(last, tapp(m, b));
    settle();
    return tapp(m, b);
  }
  const is = (t, name) => { t = norm(t); return t.tag === 'con' && t.name === name; };
  if (!x.at && ![...steps.map(s => s[0]), last].some(t => is(t, 'Effect'))) { // no step is known to be an Effect: the plain rule
    const m = tvar(['Seq']);
    for (const [t, a] of steps) unify(t, tapp(m, a));
    unify(last, tapp(m, b));
    return tapp(m, b);
  }
  const failures = tvar(), services = tvar(); // an Effect block: a step known to be a Result or an Option is lifted
  const join = (t, a) => {
    if (is(t, 'Result')) unify(t, con('Result', a, failures));
    else if (is(t, 'Option')) { unify(t, tcon('Option', a)); unify(failures, ext('NoValue', Unit, tvar())); }
    else unify(t, teff(a, failures, services));
  };
  for (const [t, a] of steps) join(t, a);
  join(last, b);
  return teff(b, failures, services);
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
  // used by the issue 60 programs (docs/prototypes/sequencing-gaps): failure cases in a Result, as ADR 0006 allows
  args: () => tcon('List', Text),
  drop: () => { const a = tvar(); return tfun(Int, tcon('List', a), tcon('List', a)); },
  head: () => { const a = tvar(); return tfun(tcon('List', a), tcon('Option', a)); },
  orNoPath: () => { const a = tvar(); return tfun(tcon('Option', a), tresult(a, ext('NoPath', Unit, tvar()))); }, // Result.fromOption(NoPath)
  parseRow: () => tfun(Text, tresult(Int, ext('BadRow', Text, tvar()))),
  closedRow: () => tfun(Text, tresult(Int, ext('BadRow', Text, empty))), // annotated closed: Result<Int, [BadRow]>
  fromResult: () => { const a = tvar(), e = tvar(); return tfun(tresult(a, e), teff(a, e, tvar())); }, // the explicit lifting function
  fromOption: () => { const a = tvar(); return tfun(tcon('Option', a), teff(a, ext('NoValue', Unit, tvar()), tvar())); },
  print: () => tfun(Text, teff(Unit, tvar(), tvar())),
  item: () => tcon('Parser', Text), // a user-defined sequencing type
  showInt: () => tfun(Int, Text),
  defaultConfig: () => Config,
  realFs: () => FileSystem, fakeFs: () => FileSystem, realNet: () => Network, logger: () => Logger,
  // every library effect is open in both rows: "at least this failure, at least this service"
  'File.read': () => tfun(Text, teff(Text, ext('NotFound', Text, tvar()), ext('fs', FileSystem, tvar()))),
  'Config.parse': () => tfun(Text, teff(Config, ext('Invalid', Text, tvar()), tvar())),
  'Net.fetch': () => tfun(Text, teff(Text, ext('Timeout', Unit, tvar()), ext('net', Network, tvar()))),
  'Log.info': () => tfun(Text, teff(Unit, tvar(), ext('log', Logger, tvar()))),
}));

// check a program; extra = instances declared by the program itself
export const check = (expr, extra = [], { lift = 'none', liftInstances = [], mark = process.env.MARK || 'literal' } = {}) => {
  nextId = 0; level = 0; wanted = []; spied = []; instances = []; arms = []; params = []; markMode = mark;
  liftMode = lift; lifts = []; liftPairs = ['Result>Effect', 'Option>Effect', ...liftInstances];
  try {
    // in the control run the library's instances follow the broken rule, so programs fail in the checking, not here
    for (const [cls, name, gaps] of coreInstances) declare(cls, name, broken ? firstOpen(name, classOpens[cls]) : gaps);
    for (const i of extra) declare(...i);
    const t = infer(expr, prelude);
    settle();
    neverUsed();
    return { ok: true, type: show(t, wanted, lifts), spied: spied.map(([label, s]) => [label, show(s)]) };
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
export const block = (steps, last, at) => ({ tag: 'block', steps, last, at });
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
    case 'block': return `${x.at ? `do ${x.at} ` : ''}{ ${[...x.steps.map(([n, e]) => `${n} <- ${print(e)}`), print(x.last)].join('; ')} }`;
    case 'fail': return `fail(${x.label}(${print(x.payload)}))`;
    case 'handle': return `${print(x.body)} handle { ${x.label}(${x.param}) -> ${print(x.handler)} }`;
    case 'provide': return `${print(x.body)} provide { ${x.fields.map(([l, e]) => `${l}: ${print(e)}`).join(', ')} }`;
    case 'annot': return `(${print(x.value)} : ${x.shown})`;
    case 'spy': return print(x.value);
    case 'main': return `main = ${print(x.body)}`;
  }
};
