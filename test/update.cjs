// A copy loaded from a folder must reload itself once a newer version is complete in the folder, and not before.
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const http=require('http');const fs=require('fs');const crypto=require('crypto');
const T='/tmp/t/update'+Date.now(),X=T+'/ext',N=T+'/new',PORT=process.env.PORT||8171;fs.cpSync(__dirname+'/../dist/cookies-ok',X,{recursive:true});fs.cpSync(X,N,{recursive:true});
const bg=X+'/background.js';fs.writeFileSync(bg,fs.readFileSync(bg,'utf8').replace(/PAUSE = 2e4/,'PAUSE = 1e3')); // don't wait for the pause between looks
const s=http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end('<h1>x</h1>')}).listen(PORT);
const m=JSON.parse(fs.readFileSync(N+'/manifest.json'));const old=m.version;m.version='99.0.0';fs.writeFileSync(N+'/manifest.json',JSON.stringify(m));
fs.appendFileSync(N+'/background.js','\n;globalThis.isNew=true;');
const b=JSON.parse(fs.readFileSync(N+'/blocked.json'));b.pop();fs.writeFileSync(N+'/blocked.json',JSON.stringify(b)); // changed blocking rules must load too
const l=JSON.parse(fs.readFileSync(N+'/files.json'));l.version='99.0.0';fs.appendFileSync(N+'/icon16.png','x');for(const f in l.files)if(l.files[f])l.files[f]=crypto.createHash('sha256').update(fs.readFileSync(N+'/'+f)).digest('hex');fs.writeFileSync(N+'/files.json',JSON.stringify(l));
(async()=>{const E=process.env.EDGE;const c=await chromium.launchPersistentContext(T+'/p',{channel:'chromium',headless:true,...(E?{channel:undefined,executablePath:E,headless:false,ignoreDefaultArgs:['--disable-extensions']}:{}),args:['--no-first-run',...(E?['--disable-features=DisableLoadExtensionCommandLineSwitch']:[]),`--disable-extensions-except=${X}`,`--load-extension=${X}`,'--host-resolver-rules=MAP * 127.0.0.1']});
const wait=t=>new Promise(r=>setTimeout(r,t));let bad=0;const is=(n,v,e)=>{if(v!==e)bad++;console.log(v===e?'ok  ':'FAIL',n,v)};
let sw=c.serviceWorkers()[0]||await c.waitForEvent('serviceworker',{timeout:10000});await wait(1500);
await sw.evaluate(()=>chrome.storage.local.set({count:7}));
// Browsers switch a reloaded unpacked extension off unless developer mode is on.
const d=await c.newPage();await d.goto(E?'edge://extensions':'chrome://extensions');await d.evaluate(()=>chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true}));await d.close();
const p=await c.newPage();await p.goto(`http://a.test:${PORT}/`);
const id=new URL(sw.url()).host;
// Asked through a page of the extension: Playwright doesn't always see the background script of a reloaded extension.
const ask=async(f)=>{const q=await c.newPage();try{await q.goto(`chrome-extension://${id}/popup.html`);return await q.evaluate(f)}catch(e){return 'gone: '+e.message.split('\n')[0]}finally{await q.close()}};
const ver=()=>ask(()=>chrome.runtime.getManifest().version);
await wait(1500);
fs.copyFileSync(N+'/manifest.json',X+'/manifest.json');fs.copyFileSync(N+'/files.json',X+'/files.json');await p.reload();await wait(3000);
is('half copied: still old',await ver(),old);
fs.cpSync(N,X,{recursive:true});await wait(1500);await p.reload();await wait(7000);
is('complete: new version',await ver(),'99.0.0');
is('settings kept',await ask(async()=>(await chrome.storage.local.get('count')).count),7);
is('blocking rules on',await ask(async()=>(await chrome.declarativeNetRequest.getEnabledRulesets()).join()),'blocked');
is('banner styles on',await ask(async()=>(await chrome.scripting.getRegisteredContentScripts()).length),1);
is('new background script answers',await ask(async()=>(await chrome.runtime.getContexts({contextTypes:['BACKGROUND']})).length),1);
console.log('bad',bad);await c.close();s.close();process.exit(bad?1:0)})();
