import { Worker, isMainThread, workerData } from 'node:worker_threads';
if (isMainThread) {
  for (const mb of [undefined, 4, 16, 64, 256, 1024]) {
    await new Promise(res => { const w = new Worker(new URL(import.meta.url), { workerData: mb, resourceLimits: mb ? { stackSizeMb: mb } : undefined });
      w.on('message', m => console.log('stackSizeMb', mb, m)); w.on('error', e => { console.log('stackSizeMb', mb, 'ERROR', String(e)); }); w.on('exit', c => { if (c) console.log('exit', c); res(); }); });
  }
} else {
  const { parentPort } = await import('node:worker_threads');
  function js(n){ return n === 0 ? 0 : 1 + js(n-1); }
  let lo=1,hi=1; for(;;){ try{ js(hi); lo=hi; hi*=2; if (hi > 2**28) break }catch(e){ break } }
  while(hi-lo>1){ const m=(lo+hi)>>1; try{ js(m); lo=m }catch(e){ hi=m } }
  parentPort.postMessage({ jsDepth: lo });
}
