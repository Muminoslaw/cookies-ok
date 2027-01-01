// Only for a copy loaded from a folder ("Load unpacked"): when a newer version has been copied into that folder, the
// extension reloads itself. Copies from a store are updated by the browser, and this does nothing there.
const PAUSE = 20_000; // at most one look at the folder in this time
const RETRY = 3000;

const read = (file) => fetch(chrome.runtime.getURL(file), { cache: 'no-store' });
const isNewer = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};

async function sha256(file) {
  const hash = await crypto.subtle.digest('SHA-256', await (await read(file)).arrayBuffer());
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// files.json lists every file of the version with its checksum (pictures without one), so a half-copied version is never loaded.
async function completeNewVersion() {
  const { version } = await (await read('manifest.json')).json();
  if (!isNewer(version, chrome.runtime.getManifest().version)) return null;
  const list = await (await read('files.json')).json();
  if (list.version !== version || !list.files['manifest.json']) return null;
  for (const [file, hash] of Object.entries(list.files)) {
    const found = await sha256(file); // fails when the file isn't there
    if (hash && found !== hash) return null;
  }
  return version;
}

async function look() {
  const version = await completeNewVersion();
  if (!version) return;
  // One try per version: if the browser keeps the old one for some reason, don't reload again and again.
  const { reloadedFor } = await chrome.storage.local.get({ reloadedFor: '' });
  if (reloadedFor === version) return;
  // A page that is just loading would show its banner for a moment, so wait for it, but not for ever.
  for (let i = 0; i < 5 && (await chrome.tabs.query({ status: 'loading', url: ['http://*/*', 'https://*/*'] })).length; i++) {
    await new Promise((done) => setTimeout(done, RETRY));
  }
  await chrome.storage.local.set({ reloadedFor: version });
  chrome.runtime.reload();
}

let unpacked;
let last = 0;
let looking = false;
export async function checkForNewVersion() {
  if (looking || Date.now() - last < PAUSE) return;
  looking = true;
  last = Date.now();
  try {
    unpacked ??= (await chrome.management.getSelf()).installType === 'development';
    if (unpacked) await look();
  } catch {
    // files are being replaced right now: the next look will find them complete
  } finally {
    looking = false;
  }
}
