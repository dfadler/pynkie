// node --import ./redirect.mjs <earlier program file>: the earlier file, unchanged, against ./checker.mjs
import { registerHooks } from 'node:module';
const mine = new URL('./checker.mjs', import.meta.url).href;
registerHooks({ resolve: (spec, ctx, next) => (spec.endsWith('sequencing-class/checker-per-type.mjs') || spec === './checker-per-type.mjs' ? { url: mine, shortCircuit: true } : next(spec, ctx)) });
