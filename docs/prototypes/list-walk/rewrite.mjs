// Throwaway prototype for issue 85: can a compiler turn first-and-rest recursion over an array List into a walk
// by position? A tiny expression language with list patterns, compiled to JavaScript in three modes.
//
//   copy   as written: every `[first, ...rest]` and `[...init, last]` slices, as a naive compile would
//   walk   a qualifying list parameter becomes the original array plus two positions (lo, hi); `rest` is lo + 1
//          and `init` is hi - 1, with no slice
//   build  walk, and a function whose result is `[e, ...self(args)]` pushes `e` onto one array and loops
//
// All three modes turn a self tail call into a loop, which is ADR 0005's tail-call removal, so copy and walk
// differ only in the slices. A list that is in view form (array, lo, hi) is called a *view* below.
//
// The rule (see `uses` and `verdict`):
//   a view may be   matched again, or passed whole to a qualifying parameter of a function in the program: free
//                   used as a value at most once on any path, outside a closure (returned, stored, passed anywhere else):
//                   materialised at that use, one copy, or none when the view is the whole array
//   it is not a view if a closure mentions it, or it is used as a value more than once on one path:
//                   a `rest` or `init` is then sliced at the match as written; a parameter does not qualify

// ---- expressions --------------------------------------------------------------
export const num = value => ({ tag: 'num', value });
export const v = name => ({ tag: 'var', name });
export const call = (fn, ...args) => ({ tag: 'call', fn, args });
export const iff = (cond, then, other) => ({ tag: 'if', cond, then, other });
export const letIn = (name, value, body) => ({ tag: 'let', name, value, body });
export const lam = (params, body) => ({ tag: 'lam', params, body });
export const list = (...items) => ({ tag: 'list', items });
export const spread = value => ({ tag: 'spread', value });
// arms: { nil: expr, cons: [first, rest, expr] } or { nil: expr, snoc: [init, last, expr] }; the scrutinee is a variable
export const match = (name, arms) => ({ tag: 'match', name, ...arms });
// lists: the parameters whose type is List. A real compiler reads this from the types.
export const def = (name, params, lists, body) => ({ name, params, lists, body });

export const show = x => {
  switch (x.tag) {
    case 'num': return String(x.value);
    case 'var': return x.name;
    case 'call': return `${x.fn}(${x.args.map(show).join(', ')})`;
    case 'if': return `if ${show(x.cond)} then ${show(x.then)} else ${show(x.other)}`;
    case 'let': return `let ${x.name} = ${show(x.value)}; ${show(x.body)}`;
    case 'lam': return `(${x.params.join(', ')}) => ${show(x.body)}`;
    case 'list': return `[${x.items.map(show).join(', ')}]`;
    case 'spread': return `...${show(x.value)}`;
    case 'match': return `match ${x.name} { ${x.nil ? `[] -> ${show(x.nil)}; ` : ''}${x.cons ? `[${x.cons[0]}, ...${x.cons[1]}] -> ${show(x.cons[2])}` : `[...${x.snoc[0]}, ${x.snoc[1]}] -> ${show(x.snoc[2])}`} }`;
  }
};
export const showDef = d => `${d.name}(${d.params.join(', ')}) = ${show(d.body)}`;

const parts = x => ({
  num: [], var: [], call: x.args, if: [x.cond, x.then, x.other], let: [x.value, x.body], lam: [x.body], list: x.items, spread: [x.value],
  match: [x.nil, x.cons?.[2], x.snoc?.[2]].filter(Boolean),
})[x.tag];
const any = (x, test) => test(x) || parts(x).some(p => any(p, test));
// the expressions in tail position
const tails = x => x.tag === 'if' ? [...tails(x.then), ...tails(x.other)] : x.tag === 'let' ? tails(x.body) : x.tag === 'match' ? parts(x).flatMap(tails) : [x];

// ---- the rule -------------------------------------------------------------------
// ponytail: names are assumed not to be shadowed, and `let ys = rest` counts as a value use; a real compiler
// works on resolved names and follows the alias
// How `name` is used inside x: how many times as a value on the worst path, and whether a closure mentions it.
// W is the set of qualifying parameters, as "function/position".
const none = { n: 0, captured: false };
const seq = rs => ({ n: rs.reduce((s, r) => s + r.n, 0), captured: rs.some(r => r.captured) });
const alt = rs => ({ n: Math.max(0, ...rs.map(r => r.n)), captured: rs.some(r => r.captured) });
const uses = (x, name, W, inLam = false) => {
  const hit = value => inLam ? { n: 0, captured: true } : { n: value ? 1 : 0, captured: false };
  const go = p => uses(p, name, W, inLam || x.tag === 'lam');
  switch (x.tag) {
    case 'var': return x.name === name ? hit(true) : none;
    case 'call': return seq(x.args.map((a, i) => a.tag === 'var' && a.name === name ? hit(!W.has(`${x.fn}/${i}`)) : go(a)));
    case 'if': return seq([go(x.cond), alt([go(x.then), go(x.other)])]);
    case 'match': return seq([x.name === name ? hit(false) : none, alt(parts(x).map(go))]);
    default: return seq(parts(x).map(go));
  }
};
const verdict = u => u.captured ? 'a closure mentions it' : u.n > 1 ? 'it is used as a value more than once on one path' : null;

// The largest set of list parameters that all pass the rule. Removing one can only add value uses elsewhere.
const qualifying = (defs, notes) => {
  const W = new Set(defs.flatMap(d => d.lists.map(p => `${d.name}/${d.params.indexOf(p)}`)));
  for (let changed = true; changed;) {
    changed = false;
    for (const d of defs) for (const p of d.lists) {
      const key = `${d.name}/${d.params.indexOf(p)}`, why = W.has(key) && verdict(uses(d.body, p, W));
      if (why) { W.delete(key); changed = true; notes.push(`${d.name}: parameter ${p} is left as written, because ${why}`); }
    }
  }
  return W;
};

// ---- to JavaScript ----------------------------------------------------------------
const env = ['add', 'sub', 'mul', 'eq', 'lt', 'pair', 'crash'];
const prelude = `const $mat = (a, lo, hi) => lo === 0 && hi === a.length ? a : a.slice(lo, hi);
const $fin = (out, tail) => { if (out.length === 0) return tail; for (let i = 0; i < tail.length; i++) out.push(tail[i]); return out; };`;
const inc = lo => lo === '0' ? '1' : `${lo} + 1`;

export const compile = (defs, mode = 'copy') => {
  const notes = [];
  const W = mode === 'copy' ? new Set() : qualifying(defs, notes);
  const hasW = name => defs.some(d => d.name === name && d.params.some((_, i) => W.has(`${name}/${i}`)));
  let tmp = 0;

  // The arguments of a call of a function with qualifying parameters: a view is passed as its three parts.
  const expand = (x, c) => {
    const pre = [], out = [];
    x.args.forEach((a, i) => {
      if (!W.has(`${x.fn}/${i}`)) return out.push(E(a, c));
      const view = a.tag === 'var' && c.views.get(a.name);
      if (view) return out.push(view.b, view.lo, view.hi);
      const t = a.tag === 'var' ? a.name : `$t${tmp++}`;
      if (t !== a.name) pre.push(`const ${t} = ${E(a, c)};`);
      out.push(t, '0', `${t}.length`);
    });
    return { pre, out };
  };
  const inner = c => ({ ...c, loop: false, build: false }); // not in tail position of the function

  const E = (x, c) => {
    switch (x.tag) {
      case 'num': return String(x.value);
      case 'var': { const view = c.views.get(x.name); return view ? `$mat(${view.b}, ${view.lo}, ${view.hi})` : x.name; }
      case 'call': {
        const passesView = x.args.some((a, i) => W.has(`${x.fn}/${i}`) && a.tag === 'var' && c.views.has(a.name));
        if (!passesView) return `${x.fn}(${x.args.map(a => E(a, c)).join(', ')})`; // the plain entry starts at 0
        const { pre, out } = expand(x, c), js = `${x.fn}$w(${out.join(', ')})`;
        return pre.length ? `(() => { ${pre.join(' ')} return ${js}; })()` : js;
      }
      case 'if': return `(${E(x.cond, c)} ? ${E(x.then, c)} : ${E(x.other, c)})`;
      case 'lam': return `(${x.params.join(', ')}) => ${E(x.body, inner(c))}`;
      case 'list':
        if (mode !== 'copy' && c.recursive && x.items.some(i => i.tag === 'spread')) notes.push(`${c.d.name}: ${show(x)} copies a list each time it runs; build the result with the builder instead`);
        return `[${x.items.map(i => E(i, c)).join(', ')}]`;
      case 'spread': return `...${E(x.value, c)}`;
      default: return `(() => { ${S(x, inner(c))} })()`; // let, match
    }
  };

  const isSelf = (x, c) => x.tag === 'call' && x.fn === c.d.name;
  const consOnSelf = (x, c) => x.tag === 'list' && x.items.length > 0 && x.items.at(-1).tag === 'spread' && isSelf(x.items.at(-1).value, c) && x.items.slice(0, -1).every(i => i.tag !== 'spread');
  // a self tail call: assign the parameters and go round the loop
  const jump = (x, c) => {
    const { pre, out } = expand(x, c);
    const moves = c.slots.map((s, i) => [s, out[i]]).filter(([s, e]) => s !== e);
    return `${pre.join(' ')} ${moves.map(([, e], i) => `const $${i} = ${e};`).join(' ')} ${moves.map(([s], i) => `${s} = $${i};`).join(' ')} continue;`;
  };

  // S: an expression in tail position, as statements that return or continue
  const S = (x, c) => {
    switch (x.tag) {
      case 'if': return `if (${E(x.cond, c)}) { ${S(x.then, c)} } else { ${S(x.other, c)} }`;
      case 'let': return `const ${x.name} = ${E(x.value, c)}; ${S(x.body, c)}`;
      case 'match': {
        const s = c.views.get(x.name) ?? { b: x.name, lo: '0', hi: `${x.name}.length` };
        const [elem, rest, body] = x.cons ? x.cons : [x.snoc[1], x.snoc[0], x.snoc[2]];
        const view = x.cons ? { b: s.b, lo: inc(s.lo), hi: s.hi } : { b: s.b, lo: s.lo, hi: `${s.hi} - 1` };
        const why = mode === 'copy' ? 'copy' : verdict(uses(body, rest, W));
        if (!why) c.views.set(rest, view);
        else if (mode !== 'copy') notes.push(`${c.d.name}: ${rest} is copied at the match, because ${why}`);
        return `if (${s.lo} === ${s.hi}) { ${x.nil ? S(x.nil, c) : 'return crash("no match");'} } else { const ${elem} = ${s.b}[${x.cons ? s.lo : `${s.hi} - 1`}];${why ? ` const ${rest} = ${s.b}.slice(${view.lo}, ${view.hi});` : ''} ${S(body, c)} }`;
      }
    }
    if (c.loop && isSelf(x, c)) return `{ ${jump(x, c)} }`;
    if (c.build && consOnSelf(x, c)) return `{ $out.push(${x.items.slice(0, -1).map(i => E(i, c)).join(', ')}); ${jump(x.items.at(-1).value, c)} }`;
    return c.build ? `return $fin($out, ${E(x, c)});` : `return ${E(x, c)};`;
  };

  const perDef = new Map();
  for (const d of defs) {
    const wide = hasW(d.name), hasLam = any(d.body, x => x.tag === 'lam');
    const c = { d, views: new Map(), recursive: any(d.body, x => x.tag === 'call' && x.fn === d.name) };
    c.slots = d.params.flatMap((p, i) => W.has(`${d.name}/${i}`) ? [p, `${p}$lo`, `${p}$hi`] : [p]);
    d.params.forEach((p, i) => W.has(`${d.name}/${i}`) && c.views.set(p, { b: p, lo: `${p}$lo`, hi: `${p}$hi` }));
    // ponytail: a function that makes a closure is not looped, because the loop reassigns what the closure would capture
    c.build = mode === 'build' && !hasLam && tails(d.body).some(t => consOnSelf(t, c));
    c.loop = !hasLam && (c.build || tails(d.body).some(t => isSelf(t, c)));
    const body = S(d.body, c);
    const lines = [`const ${d.name}${wide ? '$w' : ''} = (${c.slots.join(', ')}) => {${c.build ? ' const $out = [];' : ''}${c.loop ? ' for (;;) {' : ''} ${body} ${c.loop ? '} ' : ''}};`];
    if (wide) lines.push(`const ${d.name} = (${d.params.join(', ')}) => ${d.name}$w(${d.params.flatMap((p, i) => W.has(`${d.name}/${i}`) ? [p, '0', `${p}.length`] : [p]).join(', ')});`);
    perDef.set(d.name, lines.join('\n'));
  }
  const source = `({ ${env.join(', ')} }) => {\n${prelude}\n${[...perDef.values()].join('\n')}\nreturn { ${defs.map(d => d.name).join(', ')} };\n}`;
  return { source, perDef, notes: [...new Set(notes)], instantiate: (0, eval)(source) };
};
