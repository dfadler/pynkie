// measures max recursion depth for JS and Wasm; prints JSON
const bytes = new Uint8Array([0,0x61,0x73,0x6d,1,0,0,0, 1,6,1,0x60,1,0x7f,1,0x7f, 3,2,1,0, 7,5,1,1,0x66,0,0,
 0x0a,0x17,1,0x15,0,0x20,0,0x45,4,0x7f,0x41,0,5,0x20,0,0x41,1,0x6b,0x10,0,0x41,1,0x6a,0x0b,0x0b]);
const wf = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports.f;
function js(n){ return n === 0 ? 0 : 1 + js(n-1); }
function maxDepth(f){ let lo=1, hi=1; let err='';
  for(;;){ try{ f(hi); lo=hi; hi*=2; if(hi>2**30) return {depth:'>2^30'} }catch(e){ err=e.constructor.name+': '+e.message; break } }
  while(hi-lo>1){ const m=(lo+hi)>>1; try{ f(m); lo=m }catch(e){ hi=m } }
  return {depth:lo, err}; }
const out = { js: maxDepth(js), wasm: maxDepth(wf) };
// shared stack? call wasm from deep inside JS
function deepThen(n, k){ return n===0 ? k() : 1 + deepThen(n-1,k); }
const half = Math.floor(out.js.depth/2);
try { deepThen(half, () => { out.wasmFromHalfJs = maxDepth(wf); return 0; }); } catch(e){ out.sharedErr=String(e) }
console.log(JSON.stringify(out));
