const http=require('http');
const px='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
// [html, should #x be visible]
const T={
 tvn:[`<style>.ad-ph{display:block;padding:8px;background:#eee url("/_i/placeholders/ad_placeholder.svg")}</style><div class="topBar"><ad-placeholder class="ad-ph" id="x"><div style="height:150px"></div></ad-placeholder></div>`,0],
 label:[`<div id="x" style="height:250px;background:#eee"><span>REKLAMA</span></div>`,0],
 labelDe:[`<section id="x" style="min-height:250px"><p>- Anzeige -</p><div style="height:200px"></div></section>`,0],
 slot:[`<div id="x" class="articleAdSlot" style="height:250px"></div>`,0],
 abp:[`<div id="x" class="ad-box" style="height:250px"><small>Werbung</small><iframe style="display:none!important" src="about:blank"></iframe></div>`,0],
 sticky:[`<div id="x" class="sticky-ad" style="position:fixed;bottom:0;left:0;right:0;height:300px;background:#ccc"></div>`,0],
 fills:[`<div id="x" class="ad-slot" style="height:250px"></div><script>setTimeout(()=>{x.innerHTML='<img src="${px}" width=300 height=250>'},1500)</script>`,1],
 late:[`<script>setTimeout(()=>{document.body.insertAdjacentHTML('beforeend','<div id="x" style="height:250px">Reklama</div>')},2000)</script>`,0],
 Kreal:[`<div id="x" class="ad" style="height:250px"><a href="#">Buty -50%</a></div>`,1],
 Kheader:[`<div id="x" class="header loading shadow" style="height:120px"></div>`,1],
 Kmenu:[`<footer><ul><li style="height:90px"><a id="x" href="#">Reklama</a></li></ul></footer>`,1],
 Kheading:[`<div style="padding:60px"><h1 id="x">Reklama</h1></div><p>Cennik reklam w naszym portalu.</p>`,1],
 Kimg:[`<div id="x" class="ads-hero" style="height:250px;background-image:url(/hero.jpg)"></div>`,1],
 Kform:[`<div id="x" class="ad-form" style="height:120px"><input></div>`,1],
 Karticle:[`<div id="x" style="height:300px"><p>Reklama</p><p>Tekst artykułu</p></div>`,1],
};
const s=http.createServer((q,r)=>{r.setHeader('content-type','text/html;charset=utf-8');r.end('<!doctype html><html><body><p>Tekst strony</p>'+(T[q.url.slice(1)]?.[0]||'')+'<p>koniec</p></body></html>')}).listen(8140);

module.exports={T,s};
