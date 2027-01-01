const {chromium}=require('/opt/node22/lib/node_modules/playwright');const {pages,hits,srv}=require('./pages.cjs');const EXT=__dirname+'/../dist/cookies-ok';
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/t/prof'+Date.now(),{channel:'chromium',headless:true,args:[`--disable-extensions-except=${EXT}`,`--load-extension=${EXT}`,'--host-resolver-rules=MAP *.test 127.0.0.1,MAP fundingchoicesmessages.google.com 127.0.0.1,MAP hi-tec.com.pl 127.0.0.1']});
 let sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker');await new Promise(r=>setTimeout(r,1500));
 const errs=[];
 const vis=p=>p.evaluate(()=>({seenFrames:window.seen,clicked:window.clicked,scroll:getComputedStyle(document.body).overflowY,now:!!([...document.querySelectorAll('#b,.klaro .cookie-notice,.klaro .cookie-modal,.cc-window,#cc-main .cm,#tarteaucitronAlertBig')].find(b=>{const s=getComputedStyle(b);return b.getBoundingClientRect().height>0&&s.visibility!='hidden'&&s.opacity>.05})),cookie:document.cookie.slice(0,110)}));
 const run=async(n,w=7000)=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));p.on('console',m=>/error|warn/.test(m.type())&&errs.push(n+' console: '+m.text().slice(0,200)));await p.goto(`http://${n=='siteCss'?'hi-tec.com.pl':n.toLowerCase().replace('_','')+'.test'}:8123/${n}`);await p.waitForTimeout(w);const v=await vis(p);if(process.env.SHOT)await p.screenshot({path:'/tmp/t/'+n+'.png'});await p.close();return v};
 const names=process.argv[2]?process.argv[2].split(','):Object.keys(pages);
 const res=await Promise.all(names.map(async n=>[n,await run(n,n=='tuyaLate'?32000:7000)]));
 for(const [n,v] of res)console.log(n.padEnd(10),JSON.stringify(v));
 console.log('count',await sw.evaluate(()=>chrome.storage.local.get()));
 if(!process.argv[2]){
 await sw.evaluate(()=>chrome.storage.local.set({offSites:['de.test']}));await new Promise(r=>setTimeout(r,500));await sw.evaluate(()=>chrome.storage.local.set({offSites:['de.test','nag.test']}));await new Promise(r=>setTimeout(r,500));console.log('nag, site off:',JSON.stringify(await run('nag',2500)));console.log('site off:',JSON.stringify(await run('de',4000)));
 await sw.evaluate(()=>chrome.storage.local.set({offSites:[],enabled:false}));console.log('global off:',JSON.stringify(await run('de',4000)));
 await sw.evaluate(()=>chrome.storage.local.set({enabled:true}));await new Promise(r=>setTimeout(r,500));console.log('nag, on again:',JSON.stringify(await run('nag',2500)));
 const id=sw.url().split('/')[2];const q=await ctx.newPage();q.on('pageerror',e=>errs.push('popup '+e.message));await q.setViewportSize({width:302,height:260});await q.goto(`chrome-extension://${id}/popup.html`);await q.waitForTimeout(300);await q.screenshot({path:'/tmp/t/popup.png'});}
 console.log('nag script loads',hits.length,'ERR',errs);await ctx.close();srv.close();process.exit()})();
