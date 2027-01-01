import AutoConsent from '../vendor/autoconsent-lib/web';
import { AutoConsentHeuristicCMP } from '../vendor/autoconsent-lib/cmps/base';
import { getPotentialPopups } from '../vendor/autoconsent-lib/heuristics';
import { classifyButtons, hasHeuristicPatterns } from '../vendor/autoconsent-lib/heuristic-classify';
import { watchForEmptyAds } from './ads';
import { DEFAULTS, isOff, siteOf } from './settings';
import { getStyleElement, hideElements, isElementVisible, isTopFrame } from '../vendor/autoconsent-lib/utils';
import { isSignIn, mayPress } from './signin';
import { checkForSignIn, isFree, onFree, watchForSignIn } from './careful';
import { isTyping, watchTyping } from './focus';

// Never press buttons that buy or subscribe to something ("pay or accept" walls).
const PAID = /abo\b|abonn|abonam|subscri|kauf|kup\b|buy|bezahl|zahlen|zapłać|pay\b|premium|[€$£]/i;
const ALL = /\b(all|alle|allen|alles|allem|tout|tous|tutti|tutto|todo|todas|todos)\b|wszystk/i;

// Italian labels that the library doesn't know. The whole label has to match, so "Accetta selezionati" stays out.
const ACCEPT_IT = /^accett[ao]( e (continua|chiudi|prosegui))?$|^accett[ao] (tutti|tutto)( e (continua|chiudi))?$|^accett[ao] (tutti )?i cookies?$/i;

// The library's heuristic only refuses; this one picks the accepting button.
function acceptButton(popup) {
  return pick(popup.buttons, popup) || pick(plainButtons(popup.element), popup);
}

function pick(buttons, { element }) {
  const usable = buttons.filter((b) => !PAID.test(b.text) && mayPress(b, { element, buttons }, ALL.test(b.text)));
  const accept = usable.filter((b) => b.regexClassification === 'accept' || ACCEPT_IT.test(b.text.trim()));
  return accept.find((b) => ALL.test(b.text)) || accept[0] || usable.find((b) => b.regexClassification === 'acknowledge');
}

// Some sites (platform.tuya.com) build their buttons from plain elements, which the library doesn't take for buttons.
// Only elements with nothing but a short label count, and only with the hand cursor or next to a refusing or settings one.
function plainButtons(root) {
  const found = [];
  const scopes = [root];
  for (const scope of scopes) {
    if (scope.shadowRoot) scopes.push(scope.shadowRoot);
    for (const element of scope.querySelectorAll('*')) {
      if (element.shadowRoot) scopes.push(element.shadowRoot);
      if (element.childElementCount || !(element instanceof HTMLElement)) continue;
      const text = element.textContent.trim();
      if (!text || text.length > 40 || !isElementVisible(element)) continue;
      found.push({ text, element });
    }
  }
  classifyButtons(found);
  if (found.some((b) => b.regexClassification === 'reject' || b.regexClassification === 'settings')) return found;
  return found.filter((b) => getComputedStyle(b.element).cursor === 'pointer');
}

function isCookieBanner(popup) {
  if (!hasHeuristicPatterns(popup.text.trim(), 'popup') || !acceptButton(popup)) return false;
  return !isSignIn({ element: popup.element, buttons: [...popup.buttons, ...plainButtons(popup.element)] });
}

function findBanners(timeout) {
  const banners = getPotentialPopups(timeout, true).filter(isCookieBanner);
  return banners.length || !isTopFrame() ? banners : bannersOnTop();
}

// On very large pages the library's search runs out of time, and its quick look at the page's edges needs real buttons.
function bannersOnTop() {
  for (const y of [innerHeight - 90, innerHeight - 30, innerHeight / 2, 60]) {
    let el = document.elementFromPoint(innerWidth / 2, y);
    for (let depth = 0; el && el !== document.body && el !== document.documentElement && depth < 8; depth++, el = el.parentElement) {
      if (!(el instanceof HTMLElement)) continue;
      if (el.getBoundingClientRect().height > innerHeight || el.querySelector('input:not([type=checkbox], [type=button]), textarea')) break;
      const popup = { element: el, text: el.innerText || '', buttons: [] };
      if (popup.text.length < 5000 && isCookieBanner(popup)) return [popup];
    }
  }
  return [];
}

AutoConsentHeuristicCMP.prototype.detectCmp = async function () {
  await new Promise((resolve) => setTimeout(resolve, 0));
  this.popups = findBanners(100);
  this.name = 'HEURISTIC-ACCEPT';
  return this.popups.length > 0;
};
// The banner can be on screen before the page has wired up its buttons, so press again if it is still there.
AutoConsentHeuristicCMP.prototype.optIn = async function () {
  const { element } = acceptButton(this.popups[0]);
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt && isTyping()) return false;
    await this.clickElement(element);
    await this.wait(700);
    if (!element.isConnected || !isElementVisible(element)) return true;
  }
  return false;
};

const HOLD_TIME = 7000;

class Accepter extends AutoConsent {
  async _start() {
    // The library tries button texts only on every second attempt. Start on such an attempt, so banners go away sooner.
    this.state.findCmpAttempts = 1;
    const result = await super._start();
    // A rule recognised the site but saw no banner (e.g. the site changed): look for one by its text.
    if (this.state.detectedCmps.length && !this.state.detectedPopups.length) return this.tryByText();
    return result;
  }

  // The library shows the banner again right after its first click, although that click may have come too early.
  // Keep it hidden until it's really gone, or until HOLD_TIME has passed so the person can answer.
  async handlePopup(cmp) {
    this.holding = (this.holding || 0) + 1;
    const release = () => {
      this.holding = 0;
      this.undoPrehide();
    };
    const timer = setTimeout(release, HOLD_TIME);
    try {
      return await this.accept(cmp);
    } finally {
      clearTimeout(timer);
      if (this.holding && --this.holding === 0) release();
    }
  }

  undoPrehide() {
    if (!this.holding) super.undoPrehide();
  }

  async accept(cmp) {
    const result = await super.handlePopup(cmp);
    if (cmp instanceof AutoConsentHeuristicCMP) return result;
    if (!result) return this.tryByText();
    if (!cmp.isIntermediate) await this.repeatIfStillOpen(cmp);
    return true;
  }

  // A click that came before the page was ready does nothing, although the rule reports success.
  async repeatIfStillOpen(cmp) {
    for (let attempt = 0; attempt < 2; attempt++) {
      await this.domActions.wait(1200);
      if (isTyping()) return;
      if (!(await cmp.detectPopup().catch(() => false))) return;
      await cmp.optIn().catch(() => false);
    }
  }

  async tryByText() {
    if (!isTopFrame()) return false;
    const heuristic = new AutoConsentHeuristicCMP(this, 'tier2');
    return (await heuristic.detectCmp()) ? this.handlePopup(heuristic) : false;
  }
}

// Keep banners that no rule knows invisible from the moment they appear until they are accepted.
// If that doesn't work out, they are shown again so the person can answer.
const CLOAK_TIME = 7000;
const WATCH_TIME = 15_000;
const cloaked = new WeakSet();
const uncloak = new Set();

function cloakBanners() {
  checkForSignIn();
  if (isFree()) return;
  for (const popup of findBanners(15)) {
    const el = popup.element;
    if (cloaked.has(el) || el === document.body) continue;
    cloaked.add(el);
    const before = [el.style.getPropertyValue('opacity'), el.style.getPropertyPriority('opacity')];
    el.style.setProperty('opacity', '0', 'important');
    const show = () => {
      el.style.setProperty('opacity', ...before);
      uncloak.delete(show);
    };
    uncloak.add(show);
    setTimeout(show, CLOAK_TIME);
  }
}

function watchForBanners() {
  let timer = 0;
  let next = 0;
  const look = () => {
    clearTimeout(timer);
    timer = 0;
    document.body?.getBoundingClientRect(); // the browser's own work on the page's styles doesn't count as ours
    const start = performance.now();
    if (document.body) cloakBanners();
    const end = performance.now();
    next = end + Math.min(400, Math.max(30, (end - start) * 8)); // never more than about a tenth of the time
  };
  // Runs before the browser draws the change, so a banner is invisible from its first frame.
  const observer = new MutationObserver(() => {
    if (timer) return;
    const wait = next - performance.now();
    if (wait <= 0) look();
    else timer = setTimeout(look, wait);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  // From here on banners stay visible until they are answered.
  onFree(() => [...uncloak].forEach((show) => show()));
  const stop = () => {
    observer.disconnect();
    clearTimeout(timer);
  };
  setTimeout(stop, WATCH_TIME);
  look();
  return () => {
    stop();
    for (const show of [...uncloak]) show();
  };
}

// The library hides the banners it knows only after the background script has sent the rules, which takes a while
// when the browser has just started. Hide them until then, in the same style element: the library removes it itself.
let answered = false;
const showKnownBanners = () => getStyleElement('autoconsent-prehide').remove();
function hideKnownBanners() {
  const selectors = __EARLY_HIDDEN__[isTopFrame() ? 'main' : 'frame'];
  if (!selectors) return;
  hideElements(getStyleElement('autoconsent-prehide'), selectors, 'opacity');
  setTimeout(() => answered || showKnownBanners(), 5000);
}

// A page whose banner was hidden can stay locked against scrolling.
const LOCK_CLASS = /cookie|consent|gdpr|rodo|cmp|privacy|sp-message|modal-open|no-?scroll/i;
function unlockScrolling() {
  let el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (getComputedStyle(el).position === 'fixed') return; // a real window is open
  }
  if (document.documentElement.scrollHeight <= innerHeight && document.body.scrollHeight <= innerHeight) return;
  for (const root of [document.documentElement, document.body]) {
    const locked = getComputedStyle(root).overflowY === 'hidden';
    if (locked && (/hidden/.test(root.style.overflow + root.style.overflowY) || LOCK_CLASS.test(root.className))) {
      root.style.setProperty('overflow', 'auto', 'important');
    }
  }
}

function onReady(run) {
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', run, { once: true }) : run();
}

const WANTED = new Set(['init', 'eval', 'popupFound', 'autoconsentDone']);
const hasStyles = () => getComputedStyle(document.documentElement).getPropertyValue('--cookies-ok-styles').trim() === '1';
const send = async (msg) => {
  if (!WANTED.has(msg.type)) return;
  try {
    const answer = await chrome.runtime.sendMessage(msg.type === 'init' ? { ...msg, styled: hasStyles(), free: isFree() } : msg);
    if (answer?.type === 'initResp' && isTopFrame()) {
      onReady(() => {
        if (!document.body) return;
        if (answer.adSpaces && !isFree()) watchForEmptyAds();
        for (const delay of [2500, 6000]) setTimeout(unlockScrolling, delay);
      });
    }
    if (msg.type === 'init') answer?.type === 'initResp' ? (answered = true) : showKnownBanners();
    if (answer) await consent.receiveMessageCallback(answer);
  } catch {
    // the extension was reloaded or the page is going away
  }
};

// After an update this script is put into open pages again. A copy that still works stays the only one.
let consent;
if (!globalThis.cookiesOkRunning?.()) {
  const { runtime } = chrome;
  globalThis.cookiesOkRunning = () => {
    try {
      return !!runtime.id;
    } catch {
      return false;
    }
  };
  watchTyping();
  watchForSignIn();
  // Both start before the settings are known, so that not even the first frames show a banner. Undone at once if it's off here.
  hideKnownBanners();
  if (isTopFrame()) {
    const undo = watchForBanners();
    chrome.storage.local.get(DEFAULTS).then(({ enabled, offSites }) => {
      const site = siteOf(location.href);
      if (enabled && site && !isOff(site, offSites)) return;
      undo();
      showKnownBanners();
    });
  }
  consent = new Accepter(send);
  // A banner that was hidden until now can be seen, so it can be answered, which unlocks the page.
  const wasFree = isFree();
  onFree(() => {
    if (wasFree) return;
    chrome.runtime.sendMessage({ type: 'free' }).catch(() => {});
    onReady(() => setTimeout(() => answered && consent.tryByText(), 300));
  });
}
