// Sign-in windows: they must stay visible and nobody may press their buttons. Pages starting with C_ are cookie banners that must still go away.
const http=require('http');
const dlg=(inner,cls='',tag='div')=>`<${tag} id="b" class="${cls}" role="dialog" aria-modal="true" style="position:fixed;top:120px;left:300px;width:420px;background:#fff;padding:20px;border:1px solid">${inner}</${tag}>`;
const pass='<input type="email" name="email"><input type="password" name="pass">';
const pages={
 plAgree:dlg(`<h2>Zaloguj się</h2>${pass}<p>Logując się, akceptujesz politykę prywatności. Używamy plików cookie, aby utrzymać sesję.</p><button>Akceptuję i loguję się</button><button>OK</button>`),
 deAgree:dlg(`<h2>Anmelden</h2><input type="email"><p>Wir verwenden Cookies, um dich angemeldet zu halten. Mehr in der Datenschutzerklärung.</p><button>Zustimmen und weiter</button>`),
 enAgree:dlg(`<h2>Sign in</h2>${pass}<p>We use cookies to keep you signed in. By continuing you agree to our Privacy Policy and Cookie Policy.</p><button>Accept and continue</button><button>Cancel</button>`),
 social:dlg('<h2>Log in or sign up</h2><button>Continue with Google</button><button>Continue with Apple</button><p>By continuing, you agree to our Terms and Cookie Policy. We use cookies to improve your experience.</p><button>I agree</button>'),
 plSocial:dlg('<h2>Zaloguj się</h2><button>Zaloguj się przez Google</button><p>Ta strona używa plików cookie w celu świadczenia usług.</p><button>Zgadzam się</button>'),
 late:`<script>setTimeout(()=>{document.body.insertAdjacentHTML('beforeend',${JSON.stringify(dlg(`<h2>Zaloguj się</h2>${pass}<p>Używamy plików cookie, aby utrzymać sesję.</p><button>Akceptuję</button>`))});hook()},3000)</script>`,
 shadow:`<div id="b" role="dialog" style="position:fixed;top:120px;left:300px;width:420px;background:#fff"></div><script>b.attachShadow({mode:'open'}).innerHTML='<h2>Zaloguj</h2><input type="password"><p>Ta strona używa plików cookie w celu świadczenia usług.</p><button onclick="window.clicked=this.textContent">Akceptuję</button>'</script>`,
 'bosw.pl':dlg(`<h2>Zaloguj się</h2>${pass}<button>Zaloguj</button>`,'popup'),
 'daf.nl':dlg('<h2>Inloggen</h2><input name="username" autocomplete="username"><button>Inloggen</button>','cc modal-backdrop'),
 'allegro.pl':`<div id="dialog-content">${dlg(`<h2>Zaloguj się</h2>${pass}<button>Zaloguj</button>`)}</div>`,
 'luna.amazon.com':dlg(`<h2>Sign in</h2>${pass}<button>Sign in</button>`,'ReactModal__Overlay'),
 'www.daf.nl':dlg('<div class="frc-captcha">Anti-Roboter-Verifizierung</div>','modal-backdrop'),
 captcha:dlg('<div class="frc-captcha">Anti-Roboter-Verifizierung</div><p>Wir verwenden Cookies, siehe Datenschutzerklärung.</p><button>Akzeptieren</button>'),
 'win:oauth':dlg('<h2>MyShop wants to access your account</h2><p>This will share your name and email. We use cookies, see our Privacy Policy.</p><button>Accept</button><button>Cancel</button>'),
 'win:password':dlg(`<h2>Sign in</h2>${pass}<p>We use cookies to keep you signed in.</p><button>Accept and continue</button>`),
 'C_win:banner':dlg('<p>Wir verwenden Cookies für Analyse und Marketing.</p><button>Einstellungen</button><button>Alle akzeptieren</button>'),
 C_plain:dlg('<p>Ta strona używa plików cookie w celu świadczenia usług. Szczegóły w polityce prywatności.</p><button>Ustawienia</button><button>Akceptuję wszystkie</button>'),
 C_search:dlg('<p>We use cookies to personalise content and ads.</p><input type="search" placeholder="Search vendors"><button>Reject all</button><button>Accept all cookies</button>'),
 C_loginLink:dlg('<p>Mit Werbung und Cookies weiterlesen. Wir und unsere Partner verwenden Cookies.</p><button>Akzeptieren und weiter</button><a href="#">Bereits Abonnent? Anmelden</a>'),
 C_onLogin:`<form>${pass}<button type="button">Zaloguj się</button></form>`+dlg('<p>Wir verwenden Cookies für Analyse und Marketing.</p><button>Ablehnen</button><button>Alle akzeptieren</button>'),
 'C_bosw.pl':dlg('<p>Ta strona używa ciasteczek</p>','popup'),
};
// The same windows with buttons made of plain elements, as on platform.tuya.com.
const plain=(h)=>h.replace(/<button([^>]*)>/g,'<div class="pb" style="cursor:pointer"$1>').replace(/<\/button>/g,'</div>');
for(const n of ['plAgree','deAgree','enAgree','social','plSocial','late','shadow','captcha','win:oauth','win:password','C_win:banner','C_plain','C_onLogin'])pages[n+'Div']=plain(pages[n]).replace(/style="cursor:pointer"/g,n==='late'?"style='cursor:pointer'":'$&').replace(/class="pb"/g,n==='late'?"class='pb'":'$&');
const srv=http.createServer((q,r)=>{const n=decodeURIComponent(q.url.slice(1));r.setHeader('content-type','text/html;charset=utf-8');
 if(n.startsWith('open:'))return r.end(`<!doctype html><button id="go" onclick="open('http://signin.test:8150/${n.slice(5)}','w','width=900,height=700')">Zaloguj</button>`);
 r.end(`<!doctype html><html><body><h1>Sklep</h1><p>${'Treść strony. '.repeat(200)}</p><script>window.clicked=null;window.hidden_=0;function hook(){document.querySelectorAll('#b button,#b .pb').forEach(x=>x.onclick=()=>{window.clicked=x.textContent;b.remove()})}
 (function f(){const e=document.getElementById('b');if(e){let o=1;for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x);o*=s.opacity;if(s.display=='none'||s.visibility=='hidden')o=0}if(o<.05)hidden_++}requestAnimationFrame(f)})()</script>${pages[n]||''}<script>hook()</script></body></html>`)}).listen(8150);
module.exports={pages,srv};
