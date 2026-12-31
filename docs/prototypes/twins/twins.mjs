// Throwaway prototype for issue 86: ADR 0013's twins, built far enough to run the recursion that the loop rewrite
// (../sequencing-gaps/rewrite.mjs) leaves as written. A third compile mode beside that file's:
//
//   compile(groups, 'twin')   every definition and every `x -> body` of a bind is emitted twice:
//     direct  as written, plus a depth check on entry
//     twin    the same code with every call of a Pynkie function turned into a request to the driver, so the
//             work left after a call is a frame on a heap stack and not a JavaScript frame
//
// A Pynkie function value is a JavaScript function `f` (its direct code) with `f.t` (its twin). A direct call past
// the depth limit continues in the twin: it starts the driver, and nothing run by the driver calls direct code.
//
// ponytail: frames are closures on one array (the "frame records" encoding of the stack option sheet), not the flat
// stack with a switch per recursive group that ADR 0013 chose. Depth behaviour is the same; the cost is not. Build the
// switch encoding when the number that matters is speed.
import { compile as base } from '../sequencing-gaps/rewrite.mjs';

// ---- runtime -----------------------------------------------------------------
let limit = 1000, depth = 0, spills = 0, deepest = 0;
export const setLimit = n => { limit = n; };
export const reset = () => { depth = 0; spills = 0; deepest = 0; }; // before each top-level call: an overflow leaves depth wrong
export const stats = () => ({ spills, deepest });

// What a twin returns in place of making a call: call fn with args, then give the result to k (no k: a tail call).
export class Call { constructor(fn, args, k) { this.fn = fn; this.args = args; this.k = k; } }

// The driver: one loop, one heap stack of frames. A function with no twin is foreign and is called natively, as a leaf.
export const run = (fn, args) => {
  spills++;
  const stack = [];
  let r = new Call(fn, args);
  for (;;) {
    if (r instanceof Call) {
      if (r.k !== undefined) { stack.push(r.k); if (stack.length > deepest) deepest = stack.length; }
      const f = r.fn;
      r = f.t === undefined ? f(...r.args) : f.t(...r.args);
    } else if (stack.length === 0) return r;
    else r = stack.pop()(r);
  }
};

// A function that can be deep: direct code behind a depth check, and its twin.
export const fn = (direct, twin) => {
  const f = (a, b, c) => { // ponytail: three parameters at most, to keep rest arguments off the measured path
    if (depth >= limit) return run(f, [a, b, c]);
    depth++;
    const r = direct(a, b, c);
    depth--;
    return r;
  };
  f.t = twin;
  return f;
};
// A function proved shallow (it calls no Pynkie function): no check, and it is its own twin.
export const leaf = f => { f.t = f; return f; };

// ---- the compiler ------------------------------------------------------------
const native = ['eq', 'lt', 'add', 'sub']; // foreign leaf functions, called natively in both versions
// ponytail: every other call is routed through the driver in the twin, including `pure` and `step`, which a real
// compiler would prove shallow for a known instance and call natively.

// direct code: as rewrite.mjs writes it, except that a bind's function is a pair
const D = x => {
  switch (x.tag) {
    case 'num': return String(x.value);
    case 'var': return x.name;
    case 'call': return `${x.fn}(${x.args.map(D).join(', ')})`;
    case 'if': return `(${D(x.cond)} ? ${D(x.then)} : ${D(x.other)})`;
    case 'let': return `((${x.name}) => ${D(x.body)})(${D(x.value)})`;
    case 'bind': return `$m.bind(${D(x.m)}, ${lambda(x)})`;
    case 'pure': return `$m.pure(${D(x.value)})`;
    default: throw new Error(`twin mode does not compile ${x.tag}`); // handle is the Effect runtime's (ADR 0013)
  }
};
// ponytail: a nested function is emitted once per enclosing version, so code size doubles per nesting level.
// A real compiler lifts each function out and emits it twice in total.
const lambda = x => `$fn((${x.param}) => ${D(x.body)}, (${x.param}) => ${T(x.body, null)})`;

// twin code, in continuation-passing style: k turns the JavaScript for x's value into the JavaScript for the rest of
// the function, and is null in tail position. The result is an expression that gives a value or a Call.
let fresh = 0;
const T = (x, k) => {
  const value = e => (k ? k(e) : e);
  const request = (f, args) => {
    if (!k) return `new $Call(${f}, [${args.join(', ')}])`;
    const r = `$r${fresh++}`;
    return `new $Call(${f}, [${args.join(', ')}], (${r}) => ${k(r)})`; // this closure is the frame
  };
  const each = (xs, done, got = []) => (got.length === xs.length ? done(got) : T(xs[got.length], e => each(xs, done, [...got, e])));
  switch (x.tag) {
    case 'num': case 'var': return value(D(x));
    case 'call': return each(x.args, args => (native.includes(x.fn) ? value(`${x.fn}(${args.join(', ')})`) : request(x.fn, args)));
    case 'if': return T(x.cond, c => `(${c} ? ${T(x.then, k)} : ${T(x.other, k)})`);
    case 'let': return T(x.value, e => `((${x.name}) => ${T(x.body, k)})(${e})`);
    case 'bind': return T(x.m, m => request('$m.bind', [m, lambda(x)]));
    case 'pure': return T(x.value, e => request('$m.pure', [e]));
    default: throw new Error(`twin mode does not compile ${x.tag}`);
  }
};

const env = ['$m', 'step', 'stop', 'fork', ...native];
const compileTwin = groups => {
  fresh = 0;
  const defs = groups.flat();
  const body = defs.map(d => `const ${d.name} = $fn((${d.params.join(', ')}) => ${D(d.body)},\n  (${d.params.join(', ')}) => ${T(d.body, null)});`).join('\n');
  const source = `({ ${env.join(', ')} }, $fn, $Call) => {\n${body}\nreturn { ${defs.map(d => d.name).join(', ')} };\n}`;
  const make = (0, eval)(source);
  return { source, notes: [], instantiate: instance => make(instance, fn, Call) };
};

export const compile = (groups, mode = 'direct') => (mode === 'twin' ? compileTwin(groups) : base(groups, mode));
