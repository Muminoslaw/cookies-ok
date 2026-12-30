const {chromium}=require('/opt/node22/lib/node_modules/playwright');const {T,s}=require('./ads-pages.cjs');const X=__dirname+'/../dist/cookies-ok';
(async()=>{const c=await chromium.launchPersistentContext('/tmp/t/ads'+Date.now(),{channel:'chromium',headless:true,args:[`--disable-extensions-except=${X}`,`--load-extension=${X}`,'--host-resolver-rules=MAP *.test 127.0.0.1']});
const sw=c.serviceWorkers()[0]||await c.waitForEvent('serviceworker');await new Promise(r=>setTimeout(r,1500));const errs=[];let bad=0;
const run=async n=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(n+e.message));await p.goto('http://a.test:8140/'+n);await p.waitForTimeout(4000);const v=await p.evaluate(()=>{const e=document.getElementById('x');return +(e.getBoundingClientRect().height>0)});await p.close();return v};
await Promise.all(Object.keys(T).map(async n=>{const v=await run(n);if(v!==T[n][1])bad++;console.log(v===T[n][1]?'ok  ':'FAIL',n,v)}));
await sw.evaluate(()=>chrome.storage.local.set({adSpaces:false}));await new Promise(r=>setTimeout(r,500));console.log('setting off, tvn visible:',await run('tvn'));
const p=await c.newPage();await p.setViewportSize({width:302,height:300});await p.goto(`chrome-extension://${sw.url().split('/')[2]}/popup.html`);await p.selectOption('#language','pl');await p.waitForTimeout(200);await p.screenshot({path:'/tmp/t/pop3.png'});
console.log('bad',bad,errs);await c.close();s.close()})()
