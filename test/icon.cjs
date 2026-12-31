// The toolbar icon must be grey where the extension is off. The browser has no way to read an icon back, so calls are recorded.
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const http=require('http');const X=__dirname+'/../dist/cookies-ok';
const s=http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end('<h1>x</h1>')}).listen(process.env.PORT||8170);
(async()=>{const c=await chromium.launchPersistentContext('/tmp/t/icon'+Date.now(),{channel:'chromium',headless:true,...(process.env.EDGE?{channel:undefined,executablePath:process.env.EDGE,headless:false,ignoreDefaultArgs:['--disable-extensions']}:{}),args:['--no-first-run',...(process.env.EDGE?['--disable-features=DisableLoadExtensionCommandLineSwitch']:[]),`--disable-extensions-except=${X}`,`--load-extension=${X}`,'--host-resolver-rules=MAP * 127.0.0.1']});
const sw=c.serviceWorkers()[0]||await c.waitForEvent('serviceworker',{timeout:10000});const wait=t=>new Promise(r=>setTimeout(r,t));await wait(1200);
await sw.evaluate(()=>{globalThis.icons={};globalThis.fails=[];const real=chrome.action.setIcon.bind(chrome.action);chrome.action.setIcon=async o=>{try{await real(o);icons[o.tabId??'all']=o.path[16].includes('off')?'off':'on'}catch(e){fails.push(e.message)}}});
const a=await c.newPage(),b=await c.newPage();await a.goto('http://a.test:'+(process.env.PORT||8170)+'/');await b.goto('http://b.test:'+(process.env.PORT||8170)+'/');await wait(500);
const st=()=>sw.evaluate(async()=>{const t=await chrome.tabs.query({url:'http://*/*'});return [...t.map(x=>new URL(x.url).hostname[0]+':'+icons[x.id]).sort(),'all:'+(icons.all??'on')].join(' ')});
const set=async v=>{await sw.evaluate(v=>chrome.storage.local.set(v),v);await wait(500)};let bad=0;const is=async(n,e)=>{const v=await st();if(v!==e)bad++;console.log(v===e?'ok  ':'FAIL',n,v)};
await is('start','a:on b:on all:on');await set({offSites:['a.test']});await is('site off','a:off b:on all:on');await a.reload();await wait(500);await is('reload','a:off b:on all:on');
await b.goto('http://a.test:'+(process.env.PORT||8170)+'/2');await wait(500);await is('other tab goes there','a:off a:off all:on');await b.goto('http://b.test:'+(process.env.PORT||8170)+'/');await wait(500);await is('and leaves','a:off b:on all:on');
await set({enabled:false});await is('all off','a:off b:off all:off');await set({enabled:true,offSites:[]});await is('on again','a:on b:on all:on');
console.log('bad',bad,await sw.evaluate(()=>fails));await c.close();s.close()})();
