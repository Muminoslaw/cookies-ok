// Collapses spaces that a page reserved for ads and that stayed empty. A space comes back if something is put into it.

const LABEL = /^[\s\-–—•·:.|()[\]]*(reklama|reklamy|advertisement|advertisements|advertising|anzeige|anzeigen|werbung|publicidad|publicité|pubblicità|annonce|advertentie|sponsored)[\s\-–—•·:.|()[\]]*$/i;
const AD_WORD =
  /^(ads?|adv|adverts?|advertisements?|advertising|adslots?|adunits?|adbox|adspace|adbanner|adplaceholder|adcontainer|adwrapper|adwrap|adsense|adsbygoogle|adocean|adform|dfp|gpt|reklam[ay]?|werbung|anzeigen?|billboard|doublebillboard|screening)$/i;
const CANDIDATES =
  '[class*="ad" i],[id*="ad" i],[class*="reklam" i],[id*="reklam" i],[class*="werbung" i],[id*="werbung" i],[class*="anzeige" i],[id*="anzeige" i],[class*="gpt" i],[id*="gpt" i],[class*="dfp" i],[id*="dfp" i],[class*="billboard" i],[id*="billboard" i],[class*="screening" i],[id*="screening" i],ad-placeholder,ad-slot';
const MEDIA = 'img,video,audio,iframe,canvas,svg,object,embed,picture';
const CONTROLS = 'input,select,textarea,button,form';
const NOT_A_SLOT = 'html,body,main,article,nav,footer,form,button,a,h1,h2,h3,h4,h5,h6,label,li,td,th,tr,table';
const MIN_HEIGHT = 40;
const MIN_WIDTH = 100;

function namedAsAd(el) {
  const name = `${el.localName} ${el.id} ${el.getAttribute('class') || ''}`;
  return name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[^\p{L}]+/u)
    .some((word) => AD_WORD.test(word));
}

// Looks at each element's own style, so it gives the same answer for a space that is already collapsed.
function shown(el, root) {
  for (let e = el; e && e !== root; e = e.parentElement) {
    const s = getComputedStyle(e);
    if (s.display === 'none' || s.visibility === 'hidden') return false;
  }
  return true;
}

function isTiny(el) {
  const r = el.getBoundingClientRect();
  return (r.width > 0 || r.height > 0) && r.width < 5 && r.height < 5;
}

function hasPicture(el) {
  const bg = getComputedStyle(el).backgroundImage;
  return bg.includes('url(') && !/placeholder|reklam|advert|[/_-]ads?[/_.-]/i.test(bg);
}

function isEmpty(el) {
  if (el.shadowRoot || hasPicture(el)) return false;
  const inside = el.querySelectorAll('*');
  if (inside.length > 60) return false;
  for (const e of inside) {
    if (e.shadowRoot && shown(e, el)) return false;
    if ((e.matches(MEDIA) || e.matches(CONTROLS)) && !isTiny(e) && shown(e, el)) return false;
    if (hasPicture(e) && shown(e, el)) return false;
  }
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode;
    if (!text.data.trim() || LABEL.test(text.data)) continue;
    if (!text.parentElement.closest('script,style,noscript,template') && shown(text.parentElement, el)) return false;
  }
  return true;
}

// The largest box around the space that holds nothing else.
function wholeSpace(el) {
  let box = el;
  for (let up = el.parentElement; up && !up.matches(NOT_A_SLOT); up = up.parentElement) {
    const grown = up.getBoundingClientRect().height - box.getBoundingClientRect().height;
    if (grown > 150 || !isEmpty(up)) break;
    box = up;
  }
  return box;
}

const collapsed = new Map();

function collapse(el) {
  if (!el.isConnected || collapsed.has(el) || el.matches(NOT_A_SLOT) || el.closest('[contenteditable=""],[contenteditable="true"]')) return;
  const r = el.getBoundingClientRect();
  if (r.height < MIN_HEIGHT || r.width < MIN_WIDTH || !isEmpty(el)) return;
  const box = wholeSpace(el);
  collapsed.set(box, [box.style.getPropertyValue('display'), box.style.getPropertyPriority('display')]);
  box.style.setProperty('display', 'none', 'important');
}

export function collapseEmptyAds() {
  for (const [box, before] of collapsed) {
    if (!box.isConnected) collapsed.delete(box);
    else if (!isEmpty(box)) {
      collapsed.delete(box);
      box.style.setProperty('display', ...before);
    } else if (box.style.display !== 'none') {
      box.style.setProperty('display', 'none', 'important'); // the page rewrote its style
    }
  }
  for (const el of document.querySelectorAll(CANDIDATES)) if (namedAsAd(el)) collapse(el);

  const labels = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const { data, parentElement } = walker.currentNode;
    if (data.length < 40 && LABEL.test(data)) labels.push(parentElement);
  }
  for (const label of labels) {
    if (label.closest('a,button,nav,footer,h1,h2,h3,h4,h5,h6,label,li,td,th,script,style')) continue;
    // A lone word is not a reserved space; a box clearly taller than the word is.
    const lines = label.getBoundingClientRect().height;
    for (let el = label; el && !el.matches(NOT_A_SLOT); el = el.parentElement) {
      if (!isEmpty(el)) break;
      if (el.getBoundingClientRect().height >= Math.max(80, el === label ? 0 : lines + 40)) {
        collapse(el);
        break;
      }
    }
  }
}

export function watchForEmptyAds() {
  let timer = 0;
  let pause = 300;
  const run = () => {
    timer = 0;
    if (document.hidden) return;
    const start = performance.now();
    collapseEmptyAds();
    pause = Math.min(5000, Math.max(300, (performance.now() - start) * 20)); // never more than about 5 % of the time
  };
  const schedule = () => {
    timer ||= setTimeout(run, pause);
  };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('load', schedule);
  run();
}
