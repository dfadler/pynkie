// naive non-tail map over a 1,000,000-element cons list: direct recursion on a big Worker stack vs alternatives
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
if (isMainThread) { const w = new Worker(new URL(import.meta.url), { resourceLimits: { stackSizeMb: 512 } });
  w.on('message', m => console.log(m)); w.on('error', e => console.log('ERR', String(e)));
} else {
  const N = 1e6; let xs = null; for (let i=N;i>0;i--) xs = {h:i,t:xs};
  const f = x => x+1;
  const mapRec = (f,l) => l === null ? null : {h:f(l.h), t:mapRec(f,l.t)};                 // direct, non-tail
  const mapTrmc = (f,l) => { const d={h:0,t:null}; let c=d; while(l!==null){ const n={h:f(l.h),t:null}; c.t=n; c=n; l=l.t } return d.t }; // tail-mod-cons
  const mapRev = (f,l) => { let a=null; while(l!==null){a={h:f(l.h),t:a}; l=l.t} let r=null; while(a!==null){r={h:a.h,t:r}; a=a.t} return r }; // accumulate + reverse
  const mapStack = (f,l) => { const st=[]; while(l!==null){ st.push(f(l.h)); l=l.t } let r=null; for(let i=st.length-1;i>=0;i--) r={h:st[i],t:r}; return r }; // explicit heap stack (defunctionalised continuation)
  const mapCps = (f,l) => { let k = r => r; while(l!==null){ const h=f(l.h), k0=k; k = r => k0({h, t:r}); l=l.t } // closure continuation chain, applied by a loop below would still nest; so run trampolined
    return k };
  // hybrid: direct recursion with a depth counter, spilling to the explicit-stack version when deep
  const LIM = 5000; const mapHybrid = (f,l,d) => l === null ? null : d > LIM ? mapStack(f,l) : {h:f(l.h), t:mapHybrid(f,l.t,d+1)};
  const time = (name, fn) => { for(let i=0;i<3;i++) fn(); const t=performance.now(); for(let i=0;i<10;i++) fn(); return name+': '+((performance.now()-t)/10).toFixed(1)+' ms' };
  const res = [ time('direct recursion (512MB worker stack)', () => mapRec(f,xs)), time('TRMC loop (hole mutation)', () => mapTrmc(f,xs)),
    time('accumulate+reverse', () => mapRev(f,xs)), time('explicit heap stack', () => mapStack(f,xs)), time('hybrid depth-check -> heap stack', () => mapHybrid(f,xs,0)) ];
  parentPort.postMessage(res.join('\n'));
}
