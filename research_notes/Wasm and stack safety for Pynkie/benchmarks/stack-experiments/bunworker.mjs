// does Bun/Deno web Worker give a different stack depth than main thread?
const src = `function js(n){ return n === 0 ? 0 : 1 + js(n-1); }
let lo=1,hi=1; for(;;){ try{ js(hi); lo=hi; hi*=2 }catch(e){ break } }
while(hi-lo>1){ const m=(lo+hi)>>1; try{ js(m); lo=m }catch(e){ hi=m } }
postMessage(lo);`;
const w = new Worker(URL.createObjectURL(new Blob([src], {type:'text/javascript'})), {type:'module'});
w.onmessage = e => { console.log('worker jsDepth', e.data); w.terminate(); };
