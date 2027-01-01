import { DEFAULTS, isOff, siteOf } from './settings';
import { LANGUAGES, languageFor, loadTexts } from './texts';

// Browsers keep some pages closed to every extension: their own pages, the extension store and Edge's new tab page.
// Asking the page is the only sure way to tell, because Edge's new tab page can also have an ordinary address.
async function siteOfTab(tab) {
  if (!siteOf(tab?.url)) return null;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => true });
    return siteOf(tab.url);
  } catch {
    return null;
  }
}

const $ = (id) => document.getElementById(id);

async function main() {
  document.title = $('name').textContent = chrome.runtime.getManifest().name;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const site = await siteOfTab(tab);
  $('closed').hidden = !!site;

  const names = await Promise.all(LANGUAGES.map(async (l) => [l, (await loadTexts(l)).languageName.message]));
  $('language').append(new Option('', 'auto'), ...names.map(([l, name]) => new Option(name, l)));

  async function render() {
    const s = await chrome.storage.local.get(DEFAULTS);
    const language = languageFor(s);
    const texts = await loadTexts(language);
    document.documentElement.lang = language;
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = texts[el.dataset.i18n].message;
    $('coffee').title = texts.coffee.message;
    $('language').options[0].text = texts.auto.message;
    $('language').value = s.language;
    $('enabled').checked = s.enabled;
    $('adSpaces').checked = s.adSpaces;
    $('adSpaces').disabled = !s.enabled;
    $('siteOn').checked = !!site && !isOff(site, s.offSites);
    $('siteOn').disabled = !site || !s.enabled;
    $('site').textContent = site || texts.unsupported.message;
    $('count').textContent = s.count;
  }

  async function save(change) {
    await chrome.storage.local.set(change);
    await render();
    if (site) $('reload').hidden = false;
  }

  $('enabled').addEventListener('change', (e) => save({ enabled: e.target.checked }));
  $('adSpaces').addEventListener('change', (e) => save({ adSpaces: e.target.checked }));
  $('siteOn').addEventListener('change', async (e) => {
    const { offSites } = await chrome.storage.local.get(DEFAULTS);
    const others = offSites.filter((x) => !isOff(site, [x]));
    await save({ offSites: e.target.checked ? others : [...others, site] });
  });
  $('language').addEventListener('change', async (e) => {
    await chrome.storage.local.set({ language: e.target.value });
    await render();
  });
  $('reload').addEventListener('click', () => {
    chrome.tabs.reload(tab.id);
    window.close();
  });
  await render();
}
main();
