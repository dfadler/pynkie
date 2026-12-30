// Issue 60, question 1: a Result or Option step in an Effect block, under each lifting option.
// Run: node lift-programs.mjs          prints every program under every option and checks the results recorded below
//      node lift-programs.mjs --table  prints the Markdown table used in README.md
// The checker is ../sequencing-class/checker-per-type.mjs with ADR 0010's written-order rule; `lift` picks the option.
process.env.DESIGN = 'written';
const { check, print, v, int, text, lam, app, letIn, block, handle, provide, annot, spy, main, tvar, tresult, row, Int, Text } =
  await import('../sequencing-class/checker-per-type.mjs');

const call = (name, ...args) => app(v(name), ...args);
const read = e => call('File.read', e), pure = e => call('pure', e), say = e => call('print', e);
const path = call('orNoPath', call('head', call('drop', int(2), v('args')))); // List.drop(2, args) |> List.head |> Result.fromOption(NoPath)
const row1 = call('parseRow', text('1'));

// the line counter's `run` (slice inventory), with the argument step written four ways
const run = step => lam(['args'], block([['path', step], ['t', read(v('path'))]], say(v('t'))));
const both = lam(['ma', 'mb'], block([['a', v('ma')], ['b', v('mb')]], pure(call('pair', v('a'), v('b')))));
const viaParam = lam(['r'], block([['x', v('r')], ['t', read(v('x'))]], say(v('t'))));
const closed = () => tresult(Int, row({ BadRow: Text }));

const programs = [
  ['1 line counter, step written bare', run(path)],
  ['2 the same, step written fromResult(...)', run(call('fromResult', path))],
  ['3 the whole main: handle NoPath and NotFound, provide fs', main(provide(handle(handle(app(run(path), v('args')), 'NoPath', '_', say(text('usage'))), 'NotFound', 'p', say(v('p'))), { fs: v('realFs') }))],
  ['4 Result step after the Effect step', block([['t', read(text('a'))], ['n', call('parseRow', v('t'))]], say(call('showInt', v('n'))))],
  ['5 Result step last', block([['t', read(text('a'))]], call('parseRow', v('t')))],
  ['6 Result and Effect steps, block ends in pure', block([['n', row1], ['t', read(text('a'))]], pure(v('n')))],
  ['7 the same, block written `do Effect`', block([['n', row1], ['t', read(text('a'))]], pure(v('n')), 'Effect')],
  ['8 Result steps only', block([['a', row1], ['b', call('parseRow', text('2'))]], pure(call('add', v('a'), v('b'))))],
  ['9 Result steps only, then used as a step of an Effect block', letIn('sum', block([['a', row1]], pure(v('a'))), block([['n', v('sum')]], say(call('showInt', v('n')))))],
  ['10 let-bound generic helper given a Result and an Effect', letIn('both', both, call('both', row1, read(text('a'))))],
  ['11 the same helper, its result used as a step before print', letIn('both', both, block([['p', call('both', row1, read(text('a')))]], say(text('ok'))))],
  ['12 step is a parameter; the function is then given a Result', app(viaParam, call('orNoPath', call('head', v('args'))))],
  ['13 the same, bound with let first', letIn('f', viaParam, call('f', call('orNoPath', call('head', v('args')))))],
  ['14 Option step in an Effect block', block([['x', call('head', v('args'))], ['t', read(v('x'))]], say(v('t')))],
  ['15 List step in an Effect block', block([['x', call('single', text('a'))], ['t', read(v('x'))]], say(v('t')))],
  ['16 Effect step in a block whose last line is a Result, annotated Result', annot(block([['t', read(text('a'))]], call('parseRow', v('t'))), 'Result<Int, [BadRow, ..]>', () => tresult(Int, row({ BadRow: Text }, tvar())))],
  ['17 Result step in a block of a user-defined type Parser', block([['c', v('item')], ['n', call('parseRow', v('c'))]], v('item')), [['Seq', 'Parser', [0]], ['Functor', 'Parser', [0]]]],
  ['18 the same, with `instance Lift Result Parser` declared', block([['c', v('item')], ['n', call('parseRow', v('c'))]], v('item')), [['Seq', 'Parser', [0]], ['Functor', 'Parser', [0]]], ['Result>Parser']],
  ['19 hover on the Result step of program 1', app(lam(['args'], block([['path', spy('step', path)], ['t', read(v('path'))]], say(v('t')))), v('args'))],
  ['20 a Result annotated closed, in a block that fails another way', block([['n', annot(call('closedRow', text('1')), 'Result<Int, [BadRow]>', closed)], ['t', read(text('a'))]], say(v('t')))],
  ['21 the same, written fromResult(...)', block([['n', call('fromResult', annot(call('closedRow', text('1')), 'Result<Int, [BadRow]>', closed))], ['t', read(text('a'))]], say(v('t')))],
];
const modes = ['none', 'implicit', 'class', 'class-all', 'alias'];
const results = {};
for (const [name, expr, extra, liftInstances] of programs) {
  results[name] = {};
  for (const lift of modes) {
    const r = check(expr, extra, { lift, liftInstances });
    results[name][lift] = (!r.ok ? `REFUSED: ${r.error}` : r.type.includes('Lift ') ? `AMBIGUOUS: ${r.type}` : r.type) + (r.spied || []).map(([l, t]) => `   [hover ${l} : ${t}]`).join('');
  }
}

if (process.argv.includes('--table')) {
  const cell = s => (s.startsWith('REFUSED') ? `refused: ${s.slice(9)}` : s.startsWith('AMBIGUOUS') ? `ambiguous: \`${s.slice(11)}\`` : `\`${s}\``).replace(/\|/g, '\\|');
  for (const [name, expr] of programs) {
    console.log(`\n**${name}**\n\n\`\`\`text\n${print(expr)}\n\`\`\`\n`);
    for (const m of modes) console.log(`- ${m}: ${cell(results[name][m])}`);
  }
} else {
  const { default: expected } = await import('./lift-expected.mjs').catch(() => ({ default: null }));
  let failed = 0, count = 0;
  for (const [name, expr] of programs) {
    console.log(`\n${name}\n    ${print(expr)}`);
    for (const m of modes) {
      count++;
      const want = expected?.[name]?.[m], pass = want === results[name][m];
      if (!pass) failed++;
      console.log(`  ${pass ? 'ok  ' : 'FAIL'} ${m.padEnd(9)} => ${results[name][m]}${pass ? '' : `\n       recorded: ${want}`}`);
    }
  }
  if (process.argv.includes('--record')) { (await import('node:fs')).writeFileSync(new URL('./lift-expected.mjs', import.meta.url), `// Results recorded from lift-programs.mjs and read through by hand; README.md explains each.\nexport default ${JSON.stringify(results, null, 2)};\n`); console.log('\nrecorded'); }
  else { console.log(`\n${count - failed} of ${count} results are as recorded`); process.exitCode = failed ? 1 : 0; }
}
