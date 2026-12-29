// like depth.mjs but warms both functions first (so optimised-tier frames are measured) and probes from 1/4 JS depth
const bytes = new Uint8Array([0,0x61,0x73,0x6d,1,0,0,0, 1,6,1,0x60,1,0x7f,1,0x7f, 3,2,1,0, 7,5,1,1,0x66,0,0,
 0x0a,0x17,1,0x15,0,0x20,0,0x45,4,0x7f,0x41,0,5,0x20,0,0x41,1,0x6b,0x10,0,0x41,1,0x6a,0x0b,0x0b]);
const wf = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports.f;
function js(n){ return n === 0 ? 0 : 1 + js(n-1); }
for (let i=0;i<20000;i++){ js(500); wf(500); }
function maxDepth(f){ let lo=1, hi=1;
  for(;;){ try{ f(hi); lo=hi; hi*=2; if(hi>2**30) return '>2^30' }catch(e){ break } }
  while(hi-lo>1){ const m=(lo+hi)>>1; try{ f(m); lo=m }catch(e){ hi=m } }
  return lo; }
const out = { jsWarm: maxDepth(js), wasmWarm: maxDepth(wf) };
const q = Math.floor(out.jsWarm/4);
function burn(n){ if(n===0){ out.wasmFromQuarterJs = maxDepth(wf); return 0 } return 1 + burn(n-1); }
try { burn(q) } catch(e){ out.burnErr=String(e) }
console.log(JSON.stringify(out));
