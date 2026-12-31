const {chromium}=require('/opt/node22/lib/node_modules/playwright');const {pages,srv}=require('./login-pages.cjs');const EXT=process.env.EXT||__dirname+'/../dist/cookies-ok';
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/t/login'+Date.now(),{channel:'chromium',headless:true,args:[`--disable-extensions-except=${EXT}`,`--load-extension=${EXT}`,'--host-resolver-rules=MAP * 127.0.0.1']});
 ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker');await new Promise(r=>setTimeout(r,1500));let bad=0;
 await Promise.all(Object.keys(pages).filter(n=>!process.argv[2]||process.argv[2].split(',').includes(n)).map(async n=>{
  let p=await ctx.newPage();const bare=n.replace(/^C_/,'');
  if(bare.startsWith('win:')){await p.goto(`http://shop.test:8150/${encodeURIComponent('open:'+n)}`);const w=p.waitForEvent('popup');await p.click('#go');p=await w}
  else await p.goto(`http://${bare.includes('.')?bare:bare.toLowerCase()+'.test'}:8150/${n}`);
  await p.waitForTimeout(6500);
  const v=await p.evaluate(()=>{const e=document.getElementById('b');return{clicked:window.clicked,hiddenFrames:hidden_,shown:!!e&&e.getBoundingClientRect().height>0&&getComputedStyle(e).opacity>.05}});
  const ok=n.startsWith('C_')?!v.shown:v.shown&&!v.clicked&&v.hiddenFrames<4;if(!ok)bad++;console.log(ok?'ok  ':'FAIL',n.padEnd(16),JSON.stringify(v))}));
 console.log('bad',bad);await ctx.close();srv.close()})();
