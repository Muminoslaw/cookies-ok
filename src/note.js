import { DEFAULTS } from './settings';
import { languageFor, loadTexts } from './texts';

// Only OK counts as read. Closing the window any other way lets the note come back on another new tab.
async function main() {
  const language = languageFor(await chrome.storage.local.get(DEFAULTS));
  const texts = await loadTexts(language);
  document.documentElement.lang = language;
  document.title = document.getElementById('name').textContent = chrome.runtime.getManifest().name;
  document.getElementById('text').textContent = texts.newTabNote.message;
  const ok = document.getElementById('ok');
  ok.addEventListener('click', async () => {
    await chrome.storage.local.set({ newTabNoteOk: true });
    window.close();
  });
  ok.focus();
  const { id } = await chrome.windows.getCurrent();
  const height = Math.ceil(document.body.getBoundingClientRect().height) + window.outerHeight - window.innerHeight;
  await chrome.windows.update(id, { height });
}
main();
