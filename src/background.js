import { snippets } from '../vendor/autoconsent-lib/eval-snippets';
import { DEFAULTS, isOff, siteOf } from './settings';
import { SIGN_IN_FIELDS } from './signin';
import { SIGN_IN_FILTERS } from './careful';
import { checkForNewVersion } from './update';

const load = (file) => fetch(chrome.runtime.getURL(file)).then((r) => r.json());
const rulesReady = load('rules.json');
const siteCssReady = load('site-css.json');

// Blocking and hiding are handled by the browser itself, so they work before a page starts to draw.
async function applySettings() {
  const { enabled, adSpaces, offSites } = await chrome.storage.local.get(DEFAULTS);
  await chrome.declarativeNetRequest.updateEnabledRulesets(enabled ? { enableRulesetIds: ['blocked'] } : { disableRulesetIds: ['blocked'] });
  const old = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: old.map((r) => r.id),
    addRules: [
      // A sign-in page may wait for its consent script, so nothing is blocked there.
      ...SIGN_IN_FILTERS.map((urlFilter, i) => ({
        id: 10 + i, priority: 10, action: { type: 'allowAllRequests' }, condition: { urlFilter, isUrlFilterCaseSensitive: false, resourceTypes: ['main_frame', 'sub_frame'] },
      })),
      ...(offSites.length
        ? [{ id: 1, priority: 10, action: { type: 'allowAllRequests' }, condition: { requestDomains: offSites, resourceTypes: ['main_frame'] } }]
        : []),
    ],
  });
  const registered = await chrome.scripting.getRegisteredContentScripts({ ids: ['hide'] });
  if (registered.length) await chrome.scripting.unregisterContentScripts({ ids: ['hide'] });
  if (!enabled) return;
  await chrome.scripting.registerContentScripts([
    {
      id: 'hide',
      matches: ['http://*/*', 'https://*/*'],
      excludeMatches: offSites.map((s) => (/^[\d.]+$|^\[/.test(s) ? `*://${s}/*` : `*://*.${s}/*`)),
      css: adSpaces ? ['hide.css', 'ads.css'] : ['hide.css'],
      runAt: 'document_start',
    },
  ]);
}

// The icon is grey where the extension is switched off: everywhere, or on the tab's site.
const iconFor = (on) => ({ path: Object.fromEntries([16, 48, 128].map((s) => [s, `/icon${on ? '' : '-off'}${s}.png`])) });
async function showState(tab) {
  const { enabled, offSites } = await chrome.storage.local.get(DEFAULTS);
  const site = siteOf(tab.url);
  if (!site) return;
  const on = enabled && !isOff(site, offSites);
  await chrome.action.setIcon({ ...iconFor(on), tabId: tab.id });
  if (!on) await chrome.action.setBadgeText({ text: '', tabId: tab.id });
}
async function showStateEverywhere() {
  const { enabled } = await chrome.storage.local.get(DEFAULTS);
  await chrome.action.setIcon(iconFor(enabled));
  const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
  await Promise.allSettled(tabs.map(showState)); // a tab may close meanwhile
}
showStateEverywhere().catch(() => {});
// The browser forgets a tab's icon when the tab goes to another page.
chrome.tabs.onUpdated.addListener((id, change, tab) => {
  if (change.status !== 'complete') return;
  showState(tab).catch(() => {});
  checkForNewVersion();
});
// Looked for whenever the browser wakes this script anyway: at its start, when a page has loaded, when the tab changes.
chrome.tabs.onActivated.addListener(checkForNewVersion);
checkForNewVersion();

let applying = Promise.resolve();
function queueApply() {
  applying = applying.then(applySettings).catch((e) => console.error(e));
}
// Pages that were already open, or loading, when the extension was installed or updated have no working script:
// the browser takes the old one's styles away, so hidden banners and ad spaces would come back.
async function repairOpenPages() {
  await applying;
  const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'], discarded: false });
  await Promise.allSettled(
    tabs.map((tab) => chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ['content.js'], injectImmediately: true })),
  );
}

chrome.runtime.onInstalled.addListener(() => {
  queueApply();
  repairOpenPages();
});
chrome.runtime.onStartup.addListener(queueApply);
chrome.storage.onChanged.addListener((changes) => {
  if (changes.enabled || changes.adSpaces || changes.offSites) queueApply();
  if (changes.enabled || changes.offSites) showStateEverywhere().catch(() => {});
});

async function siteStyles(site) {
  const siteCss = await siteCssReady;
  const parts = site.split('.');
  return parts.slice(0, -1).map((_, i) => siteCss[parts.slice(i).join('.')]).filter(Boolean).map((css) => css.replaceAll('%SIGN_IN%', SIGN_IN_FIELDS));
}

async function styleFrame(site, sender, styled, adSpaces) {
  const target = { tabId: sender.tab.id, frameIds: [sender.frameId] };
  const main = sender.frameId === 0;
  // A page normally gets these before it draws. One that loaded while the extension was starting may have missed them.
  if (!styled) await chrome.scripting.insertCSS({ target, files: main && adSpaces ? ['hide.css', 'ads.css'] : ['hide.css'], origin: 'USER' });
  for (const css of await siteStyles(site)) await chrome.scripting.insertCSS({ target, css, origin: 'USER' });
}

// The page turned out to have a sign-in form (see src/careful.js).
async function unstyleFrame(sender) {
  const site = siteOf(sender.tab.url || sender.url);
  if (!site) return;
  const target = { tabId: sender.tab.id, frameIds: [sender.frameId] };
  for (const css of await siteStyles(site)) await chrome.scripting.removeCSS({ target, css, origin: 'USER' });
}

const CONFIG = {
  enabled: true,
  autoAction: 'optIn',
  enablePrehide: true,
  prehideTimeout: 3000,
  enableCosmeticRules: true,
  enableGeneratedRules: true,
  heuristicMode: 'tier2',
  enableHeuristicHitTest: true,
};

// Some sites reload after consent. If one keeps asking (e.g. it can't store cookies), stop so it can't loop.
const LOOP_WINDOW = 30_000;
const LOOP_LIMIT = 4;
const recent = new Map();

function isLooping(key) {
  const now = Date.now();
  const hits = (recent.get(key) || []).filter((t) => now - t < LOOP_WINDOW);
  hits.length ? recent.set(key, hits) : recent.delete(key);
  return hits.length >= LOOP_LIMIT;
}

function matches(rule, url, mainFrame) {
  const ctx = { main: true, frame: false, urlPattern: '', ...rule.runContext };
  return (mainFrame ? ctx.main : ctx.frame) && (!ctx.urlPattern || new RegExp(ctx.urlPattern).test(url));
}

async function init(msg, sender) {
  const { enabled, adSpaces, offSites } = await chrome.storage.local.get(DEFAULTS);
  const site = siteOf(sender.tab.url || sender.url);
  if (!enabled || !site || isOff(site, offSites) || isLooping(`${sender.tab.id} ${site}`)) return null;
  if (!msg.free) styleFrame(site, sender, msg.styled, adSpaces).catch(() => {}); // the frame may already be gone
  const rules = await rulesReady;
  const autoconsent = rules.filter((r) => matches(r, msg.url, sender.frameId === 0));
  return { type: 'initResp', config: msg.free ? { ...CONFIG, enableCosmeticRules: false } : CONFIG, adSpaces, rules: { autoconsent } };
}

let unblocking = Promise.resolve();
// Only once per tab and site, so that a page which is locked for another reason isn't loaded again and again.
async function unblock(sender) {
  const site = siteOf(sender.tab.url);
  if (!site) return;
  const tabId = sender.tab.id;
  const rules = await chrome.declarativeNetRequest.getSessionRules();
  if (rules.some(({ condition: c }) => c.tabIds?.includes(tabId) && c.requestDomains?.includes(site))) return;
  const id = Math.max(0, ...rules.map((r) => r.id)) + 1;
  await chrome.declarativeNetRequest.updateSessionRules({
    addRules: [
      { id, priority: 10, action: { type: 'allowAllRequests' }, condition: { tabIds: [tabId], requestDomains: [site], resourceTypes: ['main_frame'] } },
      // The browser sometimes applies the rule above only after the page has asked for its first scripts.
      { id: id + 1, priority: 10, action: { type: 'allow' }, condition: { tabIds: [tabId], initiatorDomains: [site] } },
    ],
  });
  await chrome.tabs.reload(tabId);
}

// Runs one of the bundled snippets in the page. Code sent in the message is ignored on purpose.
async function evaluate(msg, sender) {
  let result = false;
  if (Object.hasOwn(snippets, msg.snippetId)) {
    try {
      const [res] = await chrome.scripting.executeScript({
        target: sender.documentId ? { tabId: sender.tab.id, documentIds: [sender.documentId] } : { tabId: sender.tab.id, frameIds: [sender.frameId] },
        world: 'MAIN',
        func: snippets[msg.snippetId],
      });
      result = !!res?.result;
    } catch {
      // the frame is gone or the snippet threw: treat as "no"
    }
  }
  return { type: 'evalResp', id: msg.id, result };
}

// Counted when a banner is found, not when it is accepted: a page can reload before the acceptance is reported.
function remember(sender) {
  const key = `${sender.tab.id} ${siteOf(sender.tab.url)}`;
  recent.set(key, [...(recent.get(key) || []), Date.now()]);
}

let counting = Promise.resolve();
async function done(sender) {
  counting = counting.then(async () => {
    const { count } = await chrome.storage.local.get(DEFAULTS);
    await chrome.storage.local.set({ count: count + 1 });
  });
  await counting;
  await chrome.action.setBadgeBackgroundColor({ color: '#2e7d32', tabId: sender.tab.id });
  await chrome.action.setBadgeText({ text: '✓', tabId: sender.tab.id });
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !sender.tab) return;
  if (msg.type === 'init') {
    if (sender.frameId === 0) showState(sender.tab).catch(() => {});
    init(msg, sender).then(reply, () => reply(null));
    return true;
  }
  if (msg.type === 'unblock') {
    // One after the other: two tabs at the same moment would pick the same rule number, and one would stay locked.
    if (sender.frameId === 0) unblocking = unblocking.then(() => unblock(sender)).catch(() => {});
    return;
  }
  if (msg.type === 'free') {
    unstyleFrame(sender).catch(() => {}); // the frame may already be gone
    return;
  }
  if (msg.type === 'eval') {
    evaluate(msg, sender).then(reply, () => reply(null));
    return true;
  }
  if (msg.type === 'popupFound') remember(sender);
  if (msg.type === 'autoconsentDone') {
    done(sender).catch(() => {}); // the tab may already be closed
  }
});

// Edge lets no extension work on its new tab page, although Microsoft's own cookie banner can appear there.
// So the icon gets a small mark on that page, and a small window explains it and stays until the person presses OK.
if (navigator.userAgent.includes('Edg/')) {
  // The page's address is hidden from the extension. Edge guards the page like its extension store, and says so
  // when asked to run a script there; its other own pages (settings, extensions) give a different answer.
  async function isNewTabPage(tab) {
    if (tab.url || tab.pendingUrl) return false;
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => true, injectImmediately: true });
      return false;
    } catch (e) {
      return /gallery/i.test(e.message);
    }
  }

  const WIDTH = 440;
  const HEIGHT = 280; // note.js fits the height to the text

  async function showNote(win, tab) {
    const { enabled, newTabNoteOk } = await chrome.storage.local.get({ ...DEFAULTS, newTabNoteOk: false });
    if (!enabled || newTabNoteOk || !win.focused) return;
    const { noteWindow, noteTabs } = await chrome.storage.session.get({ noteWindow: 0, noteTabs: [] });
    if (noteWindow && (await chrome.windows.get(noteWindow).catch(() => null))) {
      await chrome.windows.update(noteWindow, { focused: true }); // it slipped behind the browser window
      return;
    }
    if (noteTabs.includes(tab.id)) return; // closed without OK: come back on another new tab, not on this one
    const { id } = await chrome.windows.create({
      type: 'popup',
      url: 'note.html',
      width: WIDTH,
      height: HEIGHT,
      left: Math.max(0, Math.round(win.left + (win.width - WIDTH) / 2)),
      top: Math.max(0, Math.round(win.top + (win.height - HEIGHT) / 3)),
    });
    await chrome.storage.session.set({ noteWindow: id, noteTabs: [...noteTabs, tab.id] });
  }

  // The visible tab of every window is looked at whenever something may have changed, because the first tab of a starting
  // browser, tabs older than the extension and tabs that Edge prepared in advance report no events of their own.
  async function checkVisibleTabs() {
    for (const win of await chrome.windows.getAll({ windowTypes: ['normal'], populate: true })) {
      const tab = win.tabs?.find((t) => t.active);
      if (!tab || !(await isNewTabPage(tab))) continue;
      await chrome.action.setBadgeBackgroundColor({ color: '#5f6368', tabId: tab.id }).catch(() => {});
      await chrome.action.setBadgeText({ text: 'i', tabId: tab.id }).catch(() => {});
      await showNote(win, tab);
    }
  }

  let queue = Promise.resolve();
  let timers = [];
  // Looked at more than once: a slow page drops the mark when it finally arrives, and Edge doesn't always tell.
  function checkSoon() {
    timers.forEach(clearTimeout);
    timers = [600, 2000, 5000, 12_000].map((delay) => setTimeout(() => (queue = queue.then(checkVisibleTabs).catch(() => {})), delay));
  }
  chrome.tabs.onCreated.addListener(checkSoon);
  chrome.tabs.onActivated.addListener(checkSoon);
  chrome.tabs.onUpdated.addListener((id, change) => {
    if (change.status) checkSoon();
  });
  chrome.windows.onFocusChanged.addListener((id) => {
    if (id !== chrome.windows.WINDOW_ID_NONE) checkSoon();
  });
  // Don't keep the browser running just for the note.
  chrome.windows.onRemoved.addListener(async () => {
    const { noteWindow } = await chrome.storage.session.get({ noteWindow: 0 });
    if (noteWindow && !(await chrome.windows.getAll({ windowTypes: ['normal'] })).length) chrome.windows.remove(noteWindow).catch(() => {});
  });
  chrome.runtime.onStartup.addListener(checkSoon);
  chrome.runtime.onInstalled.addListener(checkSoon);
  checkSoon();
}
