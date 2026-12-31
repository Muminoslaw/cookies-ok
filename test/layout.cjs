// The extension must not leave its own elements in a page: pages that rely on their <head> would lose their layout.
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const http=require('http'),fs=require('fs');const X=process.env.EXT||__dirname+'/../dist/cookies-ok';const NM=process.env.NM||'/tmp/t/node_modules';
const box=`<div id="b" style="position:fixed;bottom:0;left:0;right:0;background:#eee"><p>Wir verwenden Cookies für Statistik und Marketing.</p><button onclick="this.parentNode.remove();window.clicked=1">Alle akzeptieren</button></div>`;
const T={
 // writes its layout into whichever sheet is first
 firstSheet:`<html><head><title>t</title></head><body><div id="x">a</div><script>if(!document.styleSheets.length)document.head.append(document.createElement('style'));document.styleSheets[0].insertRule('#x{padding-left:77px}')</script>${box}</body></html>`,
 firstTag:`<html><head><title>t</title></head><body><div id="x">a</div><script>let s=document.querySelector('style');if(!s){s=document.createElement('style');document.head.append(s)}s.textContent+='#x{padding-left:77px}'</script></body></html>`,
 // React owns the whole document
 hydrate:`<html><head><title>t</title></head><body><div id="x">a</div><script src="/react.js"></script></body></html>`,
};
const app=`const {createElement:h}=React;function App(){return h('html',null,h('head',null,h('title',null,'t')),h('body',null,h('div',{id:'x'},'a'),h('script',{src:'/react.js'})))}
window.recovered=0;ReactDOMClient.hydrateRoot(document,h(App),{onRecoverableError(){window.recovered++}});const st=document.createElement('style');st.textContent='#x{padding-left:77px}';document.head.append(st);`;
let js='';
(async()=>{if(fs.existsSync(NM+'/react-dom')){js=require(__dirname+'/../node_modules/esbuild').buildSync({stdin:{contents:`import * as React from 'react';import * as ReactDOMClient from 'react-dom/client';${app}`,resolveDir:NM+'/..'},bundle:true,write:false,define:{'process.env.NODE_ENV':'"production"'}}).outputFiles[0].text}else delete T.hydrate;
const port=+process.env.PORT||8180;const s=http.createServer((q,r)=>{r.setHeader('content-type',q.url=='/react.js'?'text/javascript':'text/html;charset=utf-8');r.end(q.url=='/react.js'?js:'<!doctype html>'+T[q.url.slice(1)])}).listen(port);
const c=await chromium.launchPersistentContext('/tmp/t/lay'+Date.now(),{channel:'chromium',headless:true,...(process.env.EDGE?{channel:undefined,executablePath:process.env.EDGE,headless:false,ignoreDefaultArgs:['--disable-extensions']}:{}),args:['--no-first-run',...(process.env.EDGE?['--disable-features=DisableLoadExtensionCommandLineSwitch']:[]),`--disable-extensions-except=${X}`,`--load-extension=${X}`,'--host-resolver-rules=MAP * 127.0.0.1']});
c.serviceWorkers()[0]||await c.waitForEvent('serviceworker',{timeout:10000});await new Promise(r=>setTimeout(r,1200));let bad=0;
await Promise.all(Object.keys(T).map(async n=>{const p=await c.newPage();await p.goto(`http://${n.toLowerCase()}.test:${port}/${n}`);await p.waitForTimeout(6500);
const v=await p.evaluate(()=>({padding:getComputedStyle(x).paddingLeft,ours:document.querySelectorAll('style[id^=autoconsent]').length,adopted:document.adoptedStyleSheets.length,recovered:window.recovered,clicked:window.clicked}));
const ok=v.padding==='77px'&&!v.ours&&!v.recovered&&(n!='firstSheet'||v.clicked);if(!ok)bad++;console.log(ok?'ok  ':'FAIL',n,JSON.stringify(v))}));
console.log('bad',bad);await c.close();s.close()})();
