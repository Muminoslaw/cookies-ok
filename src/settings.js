// Mozilla wants anything beyond an add-on's main job to be switched on by the person, so there it starts off.
export const DEFAULTS = { enabled: true, adSpaces: __AD_SPACES__, offSites: [], count: 0, language: 'auto' };

export function isOff(site, offSites) {
  return offSites.some((off) => site === off || site.endsWith(`.${off}`));
}

export function siteOf(url) {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? u.hostname.replace(/^www\./, '') : null;
  } catch {
    return null;
  }
}
