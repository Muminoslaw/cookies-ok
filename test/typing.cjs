const {chromium}=require('/opt/node22/lib/node_modules/playwright');const {pages,srv}=require('./typing-pages.cjs');const EXT=process.env.EXT||__dirname+'/../dist/cookies-ok';
const PORT=process.env.PORT||8160;
const PATHS=(process.env.PATHS||'/id/login,/welcome').split(',');
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/t/typing'+Date.now(),{...(process.env.EDGE?{executablePath:process.env.EDGE,headless:false}:{channel:'chromium',headless:true}),args:[`--disable-extensions-except=${EXT}`,`--load-extension=${EXT}`,'--disable-features=DisableLoadExtensionCommandLineSwitch','--host-resolver-rules=MAP * 127.0.0.1']});
 ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:15000});await new Promise(r=>setTimeout(r,1500));let bad=0;
 const names=Object.keys(pages).filter(n=>!process.argv[2]||process.argv[2].split(',').includes(n));
 for(const path of PATHS)await Promise.all(names.map(async(n,i)=>{const p=await ctx.newPage();await p.goto(`http://${n.toLowerCase()}.test:${PORT}${path}?p=${n}`);
  const res=[];
  for(const wait of [1500,3000,5000]){await p.waitForTimeout(wait);
   const at=await p.evaluate(()=>{const r=mail.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);const b=[...document.querySelectorAll('button')].some(b=>/cookie/i.test(b.textContent)&&b.checkVisibility({opacityProperty:true}));mail.value='';return{x:r.x+20,y:r.y+r.height/2,banner:b,at:e===mail?'':e?e.tagName+'#'+e.id:'none'}});
   await p.mouse.click(at.x,at.y);for(const c of 'ab@c.de'){await p.keyboard.type(c);await p.waitForTimeout(100)}
   const v=await p.evaluate(()=>mail.value);res.push(v==='ab@c.de'?'typed':at.banner?'banner visible':`BLOCKED(${at.at||'focus:'+v})`)}
  // away from a sign-in address the first click may be what unlocks the page
  const ok=!(path==='/welcome'?res.slice(1):res).some(r=>/BLOCKED/.test(r));if(!ok)bad++;console.log(ok?'ok  ':'FAIL',path.padEnd(10),n.padEnd(15),res.join(' | '));await p.close()}));
 console.log('bad',bad);await ctx.close();srv.close()})();
