// The test programs for issue 25. Run: node programs.mjs   (GAP=last node programs.mjs for the control run)
// DESIGN=written runs ADR 0010's rule: checker-per-type.mjs with nothing declared per type; sections 4 and 7 differ.
// OPEN=last DESIGN=written node programs.mjs is its control run.
// Each program states the type it must get, or `no(...)`: it must be refused with a message matching the pattern.
// DESIGN=type runs the same programs through checker-per-type.mjs (one open position per type); only section 4 differs.
const written = process.env.DESIGN === 'written', perType = written || process.env.DESIGN === 'type';
const { check, print, v, int, text, lam, app, letIn, block, fail, handle, provide, annot, spy, main,
  tvar, tcon, teff, row, Int, Text, Config, FileSystem } = await import(perType ? './checker-per-type.mjs' : './checker.mjs');

const no = pattern => ({ refuse: pattern });
const call = (name, ...args) => app(v(name), ...args);
const read = s => call('File.read', text(s)), fetch = s => call('Net.fetch', text(s));
const parse = e => call('Config.parse', e), log = s => call('Log.info', text(s));
const pure = e => call('pure', e);

// functions written only against the classes: no annotation, no mention of Option or Effect
const zip = lam(['ma', 'mb'], block([['a', v('ma')], ['b', v('mb')]], pure(call('pair', v('a'), v('b')))));
const twice = lam(['f', 'x'], block([['a', app(v('f'), v('x'))]], app(v('f'), v('a'))));
const mapThen = lam(['f', 'ma'], block([['a', call('map', v('f'), v('ma'))]], pure(v('a'))));
const lib = body => letIn('zip', zip, letIn('twice', twice, body));

const load = block([['t', read('app.conf')]], parse(v('t')));
const dflt = handler => handle(handler, 'NotFound', '_', pure(v('defaultConfig')));
const closedLoad = annot(load, 'Effect<Config, [NotFound, Invalid], {fs}>', () => teff(Config, row({ NotFound: Text, Invalid: Text }), row({ fs: FileSystem })));
const openLoad = annot(load, 'Effect<Config, [NotFound, ..], {fs, ..}>', () => teff(Config, row({ NotFound: Text }, tvar()), row({ fs: FileSystem }, tvar())));

// a generic function over two classes that open different parameters of one type
const retag = lam(['r'], call('mapFailure', v('length'), call('bind', v('r'), lam(['x'], pure(call('add', v('x'), int(1)))))));
const pairBoth = [['Functor', 'Pair', 0, 2], ['Functor', 'Pair', 1, 2]];

const known = call('parseInt', text('1'));
const section4PerInstance = ['4. One type with instances over two different open positions', [
    ['Seq over Result<_, e>', call('bind', call('parseInt', text('1')), lam(['x'], call('Ok', call('add', v('x'), int(1))))), 'Result<Int, Text>'],
    ['MapFailure over Result<v, _>', call('mapFailure', v('length'), call('parseInt', text('1'))), 'Result<Int, Int>'],
    ['both on one known value', call('mapFailure', v('length'), block([['x', call('parseInt', text('1'))]], call('Ok', call('add', v('x'), int(1))))), 'Result<Int, Int>'],
    ['both in a function applied where it is written', app(retag, call('parseInt', text('1'))), 'Result<Int, Int>'],
    ['both in a let-bound generic function', letIn('retag', retag, call('retag', call('parseInt', text('1')))), no('must be the same type')],
    ['the same with the parameter annotated as a Result', letIn('retag', lam(['r'], app(retag, annot(v('r'), 'Result<Int, Text>', () => tcon('Result', Int, Text)))), call('retag', call('parseInt', text('1')))), 'Result<Int, Int>'],
    ['the two calls the other way round, on a known value', call('bind', call('mapFailure', v('length'), call('parseInt', text('1'))), lam(['x'], call('Ok', v('x')))), 'Result<Int, Int>'],
    ['Functor over Pair<a, _> only', call('map', v('length'), call('pair', int(1), text('a'))), 'Pair<Int, Int>', [['Functor', 'Pair', 1, 2]]],
    ['Functor over Pair<_, b> only', call('map', v('half'), call('pair', int(1), text('a'))), 'Pair<Option<Int>, Text>', [['Functor', 'Pair', 0, 2]]],
    ['one class with two instances on Pair', call('map', v('length'), call('pair', int(1), text('a'))), no('two Functor instances, Pair<_, b> and Pair<a, _>'), pairBoth],
    ['...a generic function is still inferred', lam(['x'], call('map', v('length'), v('x'))), 'Functor m => m<Text> -> m<Int>', pairBoth],
  ]];
const section4PerType = ['4. One open position per type; the second position through a two-parameter class', [
  ['Seq over Result, at its first open parameter', call('bind', known, lam(['x'], call('Ok', call('add', v('x'), int(1))))), 'Result<Int, Text>'],
  ['mapFailure, a class over the two-parameter type', v('mapFailure'), 'MapFailure m => (a -> b) -> m<c, a> -> m<c, b>'],
  ['mapFailure at Result', call('mapFailure', v('length'), known), 'Result<Int, Int>'],
  ['both on one known value', call('mapFailure', v('length'), block([['x', known]], call('Ok', call('add', v('x'), int(1))))), 'Result<Int, Int>'],
  ['both in a function applied where it is written', app(retag, known), 'Result<Int, Int>'],
  ['both in a generic function: now inferred', retag, 'MapFailure m, Seq m<_, Text> => m<Int, Text> -> m<Int, Int>'],
  ['...let-bound and used at Result', letIn('retag', retag, call('retag', known)), 'Result<Int, Int>'],
  ['...let-bound and used at two failure types', letIn('swap', lam(['f', 'r'], call('mapFailure', v('f'), call('bind', v('r'), lam(['x'], pure(v('x')))))), call('pair', call('swap', v('length'), known), call('swap', v('half'), call('Err', int(4))))), 'Pair<Result<Int, Int>, Result<a, Option<Int>>>'],
  ['the two calls the other way round, on a known value', call('bind', call('mapFailure', v('length'), known), lam(['x'], call('Ok', v('x')))), 'Result<Int, Int>'],
  ['mapFailure on a type without the two-parameter instance', call('mapFailure', v('length'), read('a')), no('Effect has no MapFailure instance')],
  ['the generic function used at a type that lacks one of the two instances', letIn('retag', retag, call('retag', call('pair', text('a'), int(1)))), no('Pair has no Seq instance'), [['MapFailure', 'Pair', [0, 1]]]],
  ['Functor over Pair at the position Pair declares', call('map', v('length'), call('pair', int(1), text('a'))), 'Pair<Int, Int>', [['Functor', 'Pair', [1]]]],
  ['a Functor instance at Pair\'s other position', call('map', v('half'), call('pair', int(1), text('a'))), no('instance Functor Pair<_, b> is refused: Pair is declared to open as Pair<a, _>'), [['Functor', 'Pair', [0]]]],
  ['two instances of one class on Pair', call('map', v('length'), call('pair', int(1), text('a'))), no('instance Functor Pair<_, b> is refused'), [['Functor', 'Pair', [1]], ['Functor', 'Pair', [0]]]],
  ['the two-parameter class at Pair', call('mapFailure', v('half'), call('pair', int(1), text('a'))), 'Pair<Option<Int>, Text>', [['MapFailure', 'Pair', [0, 1]]]],
  ['a generic function over one class', lam(['x'], call('map', v('length'), v('x'))), 'Functor m => m<Text> -> m<Int>'],
]];

// DESIGN=written (ADR 0010): no type declares an order, so Pair opens its first parameter. Five programs of the
// per-type section relied on Pair opening its second; they are replaced here, under the old program's name.
const P = call('pair', int(1), text('a'));
const rewritten = {
  'the generic function used at a type that lacks one of the two instances': ['the generic function used at a type that lacks one of the two instances (rewritten: pair(1, "a"), was pair("a", 1))', letIn('retag', retag, call('retag', P)), no('Pair has no Seq instance'), [['MapFailure', 'Pair', [0, 1]]]],
  'Functor over Pair at the position Pair declares': ['Functor over Pair at its first parameter (rewritten: was the second, by declaration)', call('map', v('half'), P), 'Pair<Option<Int>, Text>', [['Functor', 'Pair', [0]]]],
  'a Functor instance at Pair\'s other position': ['a Functor instance at Pair\'s second parameter (rewritten: was the first)', call('map', v('length'), P), no('instance Functor Pair<a, _> is refused: a type opens its parameters in written order, so the only Functor instance Pair can have is Pair<_, b>'), [['Functor', 'Pair', [1]]]],
  'two instances of one class on Pair': ['two instances of one class on Pair (rewritten: the refused one is now the second parameter\'s)', call('map', v('half'), P), no('instance Functor Pair<a, _> is refused'), [['Functor', 'Pair', [0]], ['Functor', 'Pair', [1]]]],
  'the two-parameter class at Pair': ['the two-parameter class at Pair (rewritten: p<v, e> is now Pair<v, e>, so it maps the second parameter)', call('mapFailure', v('length'), P), 'Pair<Int, Int>', [['MapFailure', 'Pair', [0, 1]]]],
};
const section4Written = ['4. Written order for every type; the second position through a two-parameter class', section4PerType[1].map(p => rewritten[p[0]] || p)];

// what the fixed rule makes awkward. names : Map<Int, Text>; Values<v, k> wraps Map<k, v>; values and toMap convert.
const viaValues = [['Functor', 'Values', [0]], ['Seq', 'Values', [0]]];
const idBind = e => call('bind', e, lam(['x'], pure(v('x'))));
const both = lam(['r'], idBind(call('mapFailure', v('length'), idBind(v('r')))));
const section7 = ['7. What the written-order rule makes awkward', [
  // a type whose useful parameter is not first
  ['map on a Map reaches its keys, not its values', call('map', v('length'), v('names')), no('expected Text but found Int'), [['Functor', 'Map', [0]]]],
  ['an instance over a Map\'s values is refused where it is declared', call('map', v('length'), v('names')), no('instance Functor Map<a, _> is refused: a type opens its parameters in written order'), [['Functor', 'Map', [1]]]],
  ['the values reached through a wrapper type written value first', call('toMap', call('map', v('length'), call('values', v('names')))), 'Map<Int, Int>', viaValues],
  ['...as a function: it is a Map function, not a generic one', lam(['m'], call('toMap', call('map', v('length'), call('values', v('m'))))), 'Map<a, Text> -> Map<a, Int>', viaValues],
  ['a generic helper used at the wrapper', lib(call('toMap', call('zip', call('values', v('names')), call('values', v('names'))))), 'Map<Int, Pair<Text, Text>>', viaValues],
  ['a wrapped step and an unwrapped step in one block', block([['x', call('values', v('names'))], ['y', v('names')]], pure(v('y'))), no('Map has no Seq instance'), viaValues],
  ['a block over the wrapper used where a Map is wanted, without toMap', call('mapFailure', v('length'), block([['x', call('values', v('names'))]], pure(v('x')))), no('Values has no MapFailure instance'), [...viaValues, ['MapFailure', 'Map', [0, 1]]]],
  ['the values reached with no wrapper, through the two-parameter class', call('mapFailure', v('length'), v('names')), 'Map<Int, Int>', [['MapFailure', 'Map', [0, 1]]]],
  // a two-parameter class
  ['a two-parameter class instance with only one parameter open', call('mapFailure', v('length'), P), no('instance MapFailure Pair<a, _> is refused: a type opens its parameters in written order, so the only MapFailure instance Pair can have is Pair<_, _>'), [['MapFailure', 'Pair', [1]]]],
  ['the two-parameter class at a three-parameter type takes the first two', call('mapFailure', v('length'), call('triple', int(1), text('a'), v('unit'))), 'Triple<Int, Int, Unit>', [['MapFailure', 'Triple', [0, 1]]]],
  ['a one-parameter class at a three-parameter type takes the first', call('map', v('half'), call('triple', int(1), text('a'), v('unit'))), 'Triple<Option<Int>, Text, Unit>', [['Functor', 'Triple', [0]]]],
  ['no instance of either class reaches the third parameter', call('map', v('length'), call('triple', int(1), text('a'), text('b'))), no('instance Functor Triple<a, b, _> is refused'), [['Functor', 'Triple', [2]]]],
  ['...nor a two-parameter instance over the last two', call('mapFailure', v('length'), call('triple', int(1), text('a'), text('b'))), no('instance MapFailure Triple<a, _, _> is refused'), [['MapFailure', 'Triple', [1, 2]]]],
  // a partly applied constraint in an inferred type
  ['the fixed parameter of the constraint is a type variable', lam(['f', 'r'], call('mapFailure', v('f'), idBind(v('r')))), 'MapFailure m, Seq m<_, a> => (a -> b) -> m<c, a> -> m<c, b>'],
  ['sequencing after the failure is mapped: the constraint names the new failure', lam(['r'], idBind(call('mapFailure', v('length'), v('r')))), 'MapFailure m, Seq m<_, Int> => m<a, Text> -> m<a, Int>'],
  ['sequencing before and after: two partly applied constraints on one variable', both, 'MapFailure m, Seq m<_, Text>, Seq m<_, Int> => m<a, Text> -> m<a, Int>'],
  ['...let-bound and used at Result: both are discharged', letIn('both', both, call('both', known)), 'Result<Int, Int>'],
  ['...used at a three-parameter type: the constraint is on Triple<_, Text, Unit>', letIn('both', both, call('both', call('triple', int(1), text('a'), v('unit')))), 'Triple<Int, Int, Unit>', [['MapFailure', 'Triple', [0, 1]], ['Seq', 'Triple', [0]], ['Functor', 'Triple', [0]]]],
  ['...used at a type with the two-parameter instance only', letIn('both', both, call('both', v('names'))), no('Map has no Seq instance'), [['MapFailure', 'Map', [0, 1]]]],
  ['the same with Functor in place of Seq', lam(['r'], call('mapFailure', v('length'), call('map', v('half'), v('r')))), 'MapFailure m, Functor m<_, Text> => m<Int, Text> -> m<Option<Int>, Int>'],
  ['a partly applied constraint and a whole one from a second variable', lam(['r', 'o'], block([['x', v('o')]], pure(call('mapFailure', v('length'), idBind(v('r')))))), 'MapFailure m, Seq f, Seq m<_, Text> => m<a, Text> -> f<b> -> f<m<a, Int>>'],
]];

const sections = [
  ['1. One generic function, used at Option and at Effect', [
    ['zip, written with <- and pure only', zip, 'Seq m => m<a> -> m<b> -> m<Pair<a, b>>'],
    ['twice', twice, 'Seq m => (a -> m<a>) -> a -> m<a>'],
    ['zip at Option', lib(call('zip', call('Some', int(1)), call('Some', text('a')))), 'Option<Pair<Int, Text>>'],
    ['zip at Effect', lib(call('zip', read('a'), fetch('u'))), 'Effect<Pair<Text, Text>, [NotFound, Timeout, ..], {fs, net, ..}>'],
    ['both in one program', lib(call('pair', call('zip', call('Some', int(1)), v('None')), call('zip', read('a'), log('hi')))), 'Pair<Option<Pair<Int, a>>, Effect<Pair<Text, Unit>, [NotFound, ..], {fs, log, ..}>>'],
    ['zip at List and at Result', lib(call('pair', call('zip', call('single', int(1)), call('single', text('a'))), call('zip', call('Ok', int(1)), call('parseInt', text('2'))))), 'Pair<List<Pair<Int, Text>>, Result<Pair<Int, Int>, Text>>'],
    ['twice at Option and at Effect', lib(call('pair', call('twice', v('half'), int(8)), call('twice', v('File.read'), text('a')))), 'Pair<Option<Int>, Effect<Text, [NotFound, ..], {fs, ..}>>'],
    ['the <- sugar directly at Option', block([['x', call('Some', int(1))], ['y', call('half', v('x'))]], pure(call('add', v('x'), v('y')))), 'Option<Int>'],
    ['pure on its own stays generic', pure(int(1)), 'Seq m => m<Int>'],
    ['a function using two classes', mapThen, 'Seq m => (a -> b) -> m<a> -> m<b>'],
    ['...at Option and at Effect', letIn('mapThen', mapThen, call('pair', call('mapThen', v('length'), call('Some', text('a'))), call('mapThen', v('length'), read('a')))), 'Pair<Option<Int>, Effect<Int, [NotFound, ..], {fs, ..}>>'],
  ]],
  ['2. Steps with different failures and services merge', [
    ['four steps, four different types', block([['t', read('a')], ['c', parse(v('t'))], ['u', fetch('u')], ['_', log('done')]], pure(v('c'))), 'Effect<Config, [NotFound, Invalid, Timeout, ..], {fs, net, log, ..}>'],
    ['a function of two steps', lam(['path'], block([['t', call('File.read', v('path'))]], parse(v('t')))), 'Text -> Effect<Config, [NotFound, Invalid, ..], {fs, ..}>'],
    ['the same service twice is listed once', block([['a', read('a')], ['b', read('b')]], pure(call('pair', v('a'), v('b')))), 'Effect<Pair<Text, Text>, [NotFound, ..], {fs, ..}>'],
    ['a step that cannot fail adds no failure', block([['_', log('a')]], log('b')), 'Effect<Unit, [..], {log, ..}>'],
    ['a generic helper applied to a two-step function', lib(call('twice', lam(['p'], block([['t', call('File.read', v('p'))], ['_', fetch('u')]], pure(v('t')))), text('a'))), 'Effect<Text, [NotFound, Timeout, ..], {fs, net, ..}>'],
    ['a user failure in a generic block', block([['t', read('a')]], fail('Empty', v('t'))), 'Effect<a, [NotFound, Empty, ..], {fs, ..}>'],
    ['what a hover on the first step shows', block([['t', spy('File.read("a")', read('a'))]], parse(v('t'))), 'Effect<Config, [NotFound, Invalid, ..], {fs, ..}>'],
  ]],
  ['3. handle and provide inside generically sequenced code', [
    ['handle around a block', dflt(load), 'Effect<Config, [Invalid, ..], {fs, ..}>'],
    ['handle on one step inside a block', block([['t', handle(read('a'), 'NotFound', '_', pure(text('')))]], parse(v('t'))), 'Effect<Config, [Invalid, ..], {fs, ..}>'],
    ['provide around a block', provide(load, { fs: v('realFs') }), 'Effect<Config, [NotFound, Invalid, ..], {..}>'],
    ['provide on one step; a later step needs the service again', block([['t', provide(read('a'), { fs: v('fakeFs') })], ['u', fetch('u')]], read('b')), 'Effect<Text, [NotFound, Timeout, ..], {net, fs, ..}>'],
    ['provide on one step; nothing else needs it', block([['t', provide(read('a'), { fs: v('fakeFs') })]], fetch('u')), 'Effect<Text, [NotFound, Timeout, ..], {net, ..}>'],
    ['handle around a call to a generic helper', lib(handle(call('zip', read('a'), fetch('u')), 'Timeout', '_', pure(call('pair', text(''), text(''))))), 'Effect<Pair<Text, Text>, [NotFound, ..], {fs, net, ..}>'],
    ['a handler that sequences and fails itself', handle(load, 'NotFound', 'p', block([['_', log('missing')]], fail('NoConfig', v('p')))), 'Effect<Config, [Invalid, NoConfig, ..], {fs, log, ..}>'],
    ['a helper that handles is an Effect function, not a generic one', lam(['ma', 'd'], handle(block([['a', v('ma')]], pure(v('a'))), 'NotFound', '_', pure(v('d')))), 'Effect<a, [NotFound, ..], {..}> -> a -> Effect<a, [..], {..}>'],
    ['main with everything handled and provided', main(provide(handle(handle(block([['c', load], ['_', log('ok')]], pure(v('unit'))), 'NotFound', '_', pure(v('unit'))), 'Invalid', '_', pure(v('unit'))), { fs: v('realFs'), log: v('logger') })), 'Effect<Unit, [], {}>'],
  ]],
  written ? section4Written : perType ? section4PerType : section4PerInstance,
  ['5. A let-bound generic helper used at two row types', [
    ['zip at two different rows; handling one use leaves the other alone', lib(call('pair', provide(handle(call('zip', read('a'), read('b')), 'NotFound', '_', pure(call('pair', text(''), text('')))), { fs: v('realFs') }), call('zip', fetch('u'), fetch('w')))), 'Pair<Effect<Pair<Text, Text>, [..], {..}>, Effect<Pair<Text, Text>, [Timeout, ..], {net, ..}>>'],
    ['a let-bound effect, handled in one place and sequenced in another', letIn('r', read('a'), call('pair', handle(v('r'), 'NotFound', '_', pure(text(''))), block([['t', v('r')]], fetch('u')))), 'Pair<Effect<Text, [..], {fs, ..}>, Effect<Text, [NotFound, Timeout, ..], {fs, net, ..}>>'],
    ['a let-bound Effect helper at two row types', letIn('orElse', lam(['ma', 'd'], handle(v('ma'), 'NotFound', '_', pure(v('d')))), call('pair', call('orElse', read('a'), text('')), call('orElse', load, v('defaultConfig')))), 'Pair<Effect<Text, [..], {fs, ..}>, Effect<Config, [Invalid, ..], {fs, ..}>>'],
    ['the helper passed as a parameter instead: both uses get the union', app(lam(['z'], call('pair', call('z', read('a'), read('b')), call('z', fetch('u'), fetch('w')))), zip), 'Pair<Effect<Pair<Text, Text>, [NotFound, Timeout, ..], {fs, net, ..}>, Effect<Pair<Text, Text>, [NotFound, Timeout, ..], {fs, net, ..}>>'],
    ['a parameter handled in one place and used in another: accepted, but the handled copy keeps the other failures', lam(['e'], call('pair', handle(v('e'), 'NotFound', '_', pure(text(''))), block([['t', v('e')]], fetch('u')))), 'Effect<Text, [NotFound, Timeout, ..], {net, ..}> -> Pair<Effect<Text, [Timeout, ..], {net, ..}>, Effect<Text, [NotFound, Timeout, ..], {net, ..}>>'],
    ['the refused program of section 6 with the effect bound by let', letIn('e', read('a'), block([['a', handle(v('e'), 'NotFound', '_', pure(text('')))], ['b', v('e')]], pure(v('b')))), 'Effect<Text, [NotFound, ..], {fs, ..}>'],
    ['main over two uses of one helper', lib(main(provide(handle(handle(block([['a', call('zip', read('a'), read('b'))], ['b', call('zip', fetch('u'), log('x'))]], pure(v('unit'))), 'NotFound', '_', pure(v('unit'))), 'Timeout', '_', pure(v('unit'))), { fs: v('realFs'), net: v('realNet'), log: v('logger') }))), 'Effect<Unit, [], {}>'],
  ]],
  ['6. Programs that must be refused', [
    ['an Option step and an Effect step in one block', block([['x', call('Some', int(1))], ['t', read('a')]], pure(v('x'))), no('expected Option<a> but found Effect<Int, [NotFound, ..], {fs, ..}>')],
    ['a generic helper given an Option and an Effect', lib(call('zip', call('Some', int(1)), read('a'))), no('expected Option<a> but found Effect<Text, [NotFound, ..], {fs, ..}>')],
    ['sequencing something that is not sequenceable', block([['x', int(1)]], pure(v('x'))), no('Int has no Seq instance')],
    ['a type with no instance', block([['x', call('pair', int(1), int(2))]], pure(v('x'))), no('Pair has no Seq instance')],
    ['a last line that is not in the block\'s type', block([['x', call('Some', int(1))]], v('x')), no('expected Option<a> but found Int')],
    ['main with a failure left', main(provide(load, { fs: v('realFs') })), no('main is refused: unhandled failures NotFound, Invalid')],
    ['main with a service left', main(dflt(handle(load, 'Invalid', '_', pure(v('defaultConfig'))))), no('main is refused: unprovided services fs')],
    ['main that is not an Effect', main(call('Some', int(1))), no('main works on an Effect, but this is Option<Int>')],
    ['providing a service of the wrong type', provide(load, { fs: v('realNet') }), no('provide: expected FileSystem but found Network')],
    ['handle on an Option block', handle(block([['x', call('Some', int(1))]], call('half', v('x'))), 'NotFound', '_', v('None')), no('handle works on an Effect, but this is Option<Int>')],
    ['provide on a List', provide(call('single', int(1)), { fs: v('realFs') }), no('provide works on an Effect, but this is List<Int>')],
    ['a closed annotation, then a step that fails another way', block([['c', closedLoad]], fetch('u')), no('is not allowed here: the type is closed')],
    ['the same annotation written open is accepted', block([['c', openLoad]], fetch('u')), 'Effect<Text, [NotFound, Invalid, Timeout, ..], {fs, net, ..}>'],
    ['a generic helper with the wrong value type', lib(call('twice', v('half'), text('a'))), no('expected Int but found Text')],
    ['a helper passed as a parameter, used at Option and Effect', app(lam(['z'], call('pair', call('z', call('Some', int(1)), v('None')), call('z', read('a'), read('b')))), zip), no('expected Option<Int> but found Effect<Text, [NotFound, ..], {fs, ..}>')],
    ['a parameter handled in one step and sequenced unhandled in the next', lam(['e'], block([['a', handle(v('e'), 'NotFound', '_', pure(text('')))], ['b', v('e')]], pure(v('b')))), no('would have to contain itself')],
  ]],
  ...(written ? [section7] : []),
];

let failed = 0, count = 0;
for (const [title, programs] of sections) {
  console.log(`\n## ${title}\n`);
  for (const [name, expr, expected, extra] of programs) {
    count++;
    const r = check(expr, extra);
    const got = r.ok ? r.type : `REFUSED: ${r.error}`;
    const pass = expected.refuse ? !r.ok && r.error.includes(expected.refuse) : r.ok && r.type === expected;
    if (!pass) failed++;
    console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}`);
    console.log(`       ${print(expr)}`);
    console.log(`       => ${got}`);
    for (const [label, type] of r.spied || []) console.log(`       hover ${label} : ${type}`);
    if (!pass) console.log(`       wanted: ${expected.refuse ? `refusal mentioning "${expected.refuse}"` : expected}`);
  }
}
console.log(`\n${count - failed} of ${count} programs behave as stated${(process.env.GAP === 'last' ? ' (control run: open position forced to the last parameter)' : '') + (written ? ` (design: every type opens in written order${process.env.OPEN === 'last' ? '; control run: the last parameter forced open first' : ''})` : perType ? ' (design: one open position per type)' : '')}`);
process.exitCode = failed ? 1 : 0;
