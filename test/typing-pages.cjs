// Sign-in pages with a cookie banner: the person must always be able to type into the form.
// Every page is usable without the extension once the banner has been answered.
const http=require('http');
const form='<main id="app"><h1>Sign in</h1><form><input id="mail" type="email" autocomplete="username"><input id="pw" type="password"><button type="button">Continue</button></form></main>';
const text='<p>We use cookies to improve your experience and for analytics. Read our Cookie Policy.</p>';
const box='position:fixed;left:200px;bottom:20px;width:500px;background:#fff;border:1px solid;padding:20px;z-index:99';
const accept='<button id="ok">Accept all cookies</button><button id="set">Cookie settings</button>';
const page=(banner,script='')=>`${form}${banner}<script>window.done=0;const $=i=>document.getElementById(i);const close_=()=>{window.done++;$('b')&&$('b').remove();document.querySelectorAll('.bd').forEach(e=>e.remove());$('app').inert=false};$('ok')&&($('ok').onclick=close_);${script}</script>`;
// HIDDEN is an id the extension's own styles hide; "b" boxes are only known by their text.
const H=process.env.HIDDEN||'cookieOverlay';
const pages={
 plain:page(''),
 banner:page(`<div id="b" style="${box}">${text}${accept}</div>`),
 // hidden by the styles, page stays locked
 inertHidden:page(`<div id="${H}" style="${box}">${text}${accept}</div>`,`$('app').inert=true;`),
 dialogHidden:page(`<dialog id="${H}">${text}${accept}</dialog>`,`$('${H}').showModal();$('ok').onclick=()=>$('${H}').close();`),
 trapHidden:page(`<div id="${H}" style="${box}">${text}${accept}</div>`,`const d=$('${H}');let on=1;$('ok').onclick=()=>{on=0;d.remove()};for(const t of ['mousedown','pointerdown'])addEventListener(t,e=>{if(on&&!d.contains(e.target)){e.preventDefault();e.stopImmediatePropagation()}},true);addEventListener('focusin',e=>{if(on&&!d.contains(e.target)){e.stopImmediatePropagation();e.target.blur();$('ok').focus()}},true);`),
 backdropHidden:page(`<div class="bd" style="position:fixed;inset:0;z-index:98"></div><div id="${H}" style="${box}">${text}${accept}</div>`),
 // accepted by text, but the button does nothing for a while / forever
 deadButton:page(`<div id="b" style="${box};left:0;right:0;top:0;bottom:0;width:auto">${text}${accept}</div>`,`$('ok').onclick=null;$('set').onclick=close_;`),
 deadFocus:page(`<div id="b" style="${box}">${text}${accept}</div>`,`$('ok').onclick=()=>$('ok').focus();`),
 // the consent script is on the block list and the form waits for it
 sdkInert:page('',`$('app').inert=true;window.ready_=()=>{$('app').inert=false};`)+'<script src="/cookielaw.js"></script>',
 sdkBanner:page('',`$('app').inert=true;window.ready_=()=>{document.body.insertAdjacentHTML('beforeend',${JSON.stringify(`<div id="onetrust-consent-sdk"><div class="onetrust-pc-dark-filter bd" style="position:fixed;inset:0"></div><div id="onetrust-banner-sdk" style="${box}">${text}<button id="onetrust-accept-btn-handler">Accept All Cookies</button></div></div><style id="onetrust-style"></style>`)});$('onetrust-accept-btn-handler').onclick=()=>{$('onetrust-consent-sdk').remove();$('app').inert=false}};`)+'<script src="/cookielaw.js"></script>',
};
// No password field: nothing says that this is a sign-in page, so only the click on the dead field can tell.
for(const n of ['inertHidden','dialogHidden','trapHidden','backdropHidden'])pages[n+'2']=pages[n].replace(' autocomplete="username"','').replace('<input id="pw" type="password">','');
const srv=http.createServer((q,r)=>{if(q.url==='/cookielaw.js'){r.setHeader('content-type','text/javascript');return r.end('ready_()')}
 const n=new URL(q.url,'http://x').searchParams.get('p');r.setHeader('content-type','text/html');r.end('<!doctype html><title>Sign in</title><body>'+(pages[n]||''))}).listen(process.env.PORT||8160);
module.exports={pages,srv};
