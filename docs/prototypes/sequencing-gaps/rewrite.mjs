// Throwaway prototype for issue 49: can a compiler turn recursion through bind into a call of the
// sequencing type class's loop operation, for any instance? A tiny expression language, compiled to JavaScript
// closures (ADR 0005) with the type class passed as a dictionary `$m` = { pure, bind, loop }.
//
//   loop : (a -> m<Step<a, b>>) -> a -> m<b>        Step<a, b> = Loop(a) | Done(b)
//
// compile(groups, mode):
//   direct  every definition as written
//   loop    a recursive group whose recursive calls are all in tail position through bind becomes one loop call
//   stack   the same, and a recursive call that is the first argument of bind is allowed: what remains to do after
//           it is kept as a list of closures in the loop's state
// A group that does not fit is compiled as written and the reason is returned in `notes`.

// ---- expressions --------------------------------------------------------------
export const num = value => ({ tag: 'num', value });
export const v = name => ({ tag: 'var', name });
export const call = (fn, ...args) => ({ tag: 'call', fn, args });
export const iff = (cond, then, other) => ({ tag: 'if', cond, then, other });
export const letIn = (name, value, body) => ({ tag: 'let', name, value, body });
export const bind = (m, param, body) => ({ tag: 'bind', m, param, body }); // param <- m; body
export const pure = value => ({ tag: 'pure', value });
export const handle = (body, param, handler) => ({ tag: 'handle', body, param, handler }); // the language form of ADR 0006
export const def = (name, params, body) => ({ name, params, body });

export const show = x => {
  switch (x.tag) {
    case 'num': return String(x.value);
    case 'var': return x.name;
    case 'call': return `${x.fn}(${x.args.map(show).join(', ')})`;
    case 'if': return `if ${show(x.cond)} then ${show(x.then)} else ${show(x.other)}`;
    case 'let': return `let ${x.name} = ${show(x.value)}; ${show(x.body)}`;
    case 'bind': return `{ ${x.param} <- ${show(x.m)}; ${show(x.body)} }`;
    case 'pure': return `pure(${show(x.value)})`;
    case 'handle': return `${show(x.body)} handle { ${x.param} -> ${show(x.handler)} }`;
  }
};
export const showDef = d => `${d.name}(${d.params.join(', ')}) = ${show(d.body)}`;

const parts = x => ({ num: [], var: [], call: x.args, if: [x.cond, x.then, x.other], let: [x.value, x.body], bind: [x.m, x.body], pure: [x.value], handle: [x.body, x.handler] })[x.tag];
// ponytail: names are assumed not to be shadowed; a real compiler works on resolved names
const mentions = (x, names) => (x.tag === 'call' && names.includes(x.fn)) || (x.tag === 'var' && names.includes(x.name)) || parts(x).some(p => mentions(p, names));

// ---- as written -----------------------------------------------------------------
const E = x => {
  switch (x.tag) {
    case 'num': return String(x.value);
    case 'var': return x.name;
    case 'call': return `${x.fn}(${x.args.map(E).join(', ')})`;
    case 'if': return `(${E(x.cond)} ? ${E(x.then)} : ${E(x.other)})`;
    case 'let': return `((${x.name}) => ${E(x.body)})(${E(x.value)})`;
    case 'bind': return `$m.bind(${E(x.m)}, (${x.param}) => ${E(x.body)})`;
    case 'pure': return `$m.pure(${E(x.value)})`;
    case 'handle': return `handle(${E(x.body)}, (${x.param}) => ${E(x.handler)})`;
  }
};
const direct = group => group.map(d => `const ${d.name} = (${d.params.join(', ')}) => ${E(d.body)};`).join('\n');

// ---- onto the loop --------------------------------------------------------------
class NoFit extends Error {}
// T: an expression in tail position of a definition of the group, of type m<b>, becomes one of type m<Step<state, b>>.
//   a call of the group in tail position           ->  pure(Loop(that call's arguments))
//   bind(e, x -> rest), e not mentioning the group ->  bind(e, x -> T(rest))
//   bind(call, r -> rest)          (stack only)    ->  pure(Loop(the call's arguments, and `r -> T(rest)` pushed))
//   if, let                                        ->  the same on their branches or body
//   e not mentioning the group                     ->  bind(e, r -> pure(Done(r)))     (or return r to the pushed closure)
const rewriteGroup = (group, stack, id) => {
  const names = group.map(d => d.name);
  let throughBind = false;
  const clean = (x, where) => { if (mentions(x, names)) throw new NoFit(`a recursive call is inside ${where}, so it is not in tail position`); return E(x); };
  const next = (x, k) => `$m.pure(Loop({ t: ${names.indexOf(x.fn)}, a: [${x.args.map(a => clean(a, 'an argument of a recursive call')).join(', ')}]${stack ? `, k: ${k}` : ''} }))`;
  const isCall = x => x.tag === 'call' && names.includes(x.fn);
  const T = (x, under) => {
    if (!mentions(x, names)) return `$m.bind(${E(x)}, ${stack ? '$ret($k)' : '$done'})`;
    if (isCall(x)) { throughBind ||= under; return next(x, '$k'); }
    switch (x.tag) {
      case 'bind':
        if (!mentions(x.m, names)) return `$m.bind(${E(x.m)}, (${x.param}) => ${T(x.body, true)})`;
        if (!isCall(x.m)) throw new NoFit('a recursive call is inside the first argument of bind without being the whole of it');
        if (!stack) throw new NoFit('a recursive call is the first argument of bind, so work remains after it returns');
        throughBind = true;
        return next(x.m, `{ fn: (${x.param}, $k) => ${T(x.body, true)}, next: $k }`);
      case 'if': return `(${clean(x.cond, 'a condition')} ? ${T(x.then, under)} : ${T(x.other, under)})`;
      case 'let': return `((${x.name}) => ${T(x.body, under)})(${clean(x.value, 'a let value')})`;
      case 'handle': throw new NoFit('a recursive call is inside handle, which is not an operation of the type class');
      default: throw new NoFit(`a recursive call is inside ${x.tag === 'pure' ? 'pure' : `an argument of ${x.fn}`}, so it is not in tail position`);
    }
  };
  const cases = group.map((d, i) => `    case ${i}: { const [${d.params.join(', ')}] = st.a; return ${T(d.body, false)}; }`);
  if (!throughBind) throw new NoFit('no recursive call is reached through bind; an ordinary tail call is ADR 0005\'s to remove');
  return [
    `const $step${id} = (st) => {`,
    ...(stack ? ['  if (st.t === -1) return st.k === null ? $m.pure(Done(st.v)) : st.k.fn(st.v, st.k.next);', '  const $k = st.k;'] : []),
    '  switch (st.t) {', ...cases, '  }', '};',
    ...group.map((d, i) => `const ${d.name} = (${d.params.join(', ')}) => $m.loop($step${id}, { t: ${i}, a: [${d.params.join(', ')}]${stack ? ', k: null' : ''} });`),
  ].join('\n');
};

// The names a compiled program takes from its environment: the dictionary and the functions the test programs call.
const env = ['$m', 'step', 'stop', 'fork', 'handle', 'eq', 'lt', 'add', 'sub'];
export const Loop = value => ({ done: false, value }), Done = value => ({ done: true, value });
const prelude = `const Loop = (value) => ({ done: false, value }), Done = (value) => ({ done: true, value });
const $done = (v) => $m.pure(Done(v));
const $ret = (k) => (v) => $m.pure(k === null ? Done(v) : Loop({ t: -1, v, k }));`;

// groups: recursive groups, each a list of definitions (the compiler already knows them: ADR 0005 removes mutual tail calls)
export const compile = (groups, mode = 'direct') => {
  const notes = [];
  const body = groups.map((group, id) => {
    const recursive = group.some(d => mentions(d.body, group.map(g => g.name)));
    if (mode === 'direct' || !recursive) return direct(group);
    try { return rewriteGroup(group, mode === 'stack', id); } catch (e) {
      if (!(e instanceof NoFit)) throw e;
      notes.push({ names: group.map(d => d.name), reason: e.message });
      return direct(group);
    }
  }).join('\n');
  const source = `({ ${env.join(', ')} }) => {\n${prelude}\n${body}\nreturn { ${groups.flat().map(d => d.name).join(', ')} };\n}`;
  return { source, notes, instantiate: (0, eval)(source) }; // one compiled program, given a dictionary per instance
};
