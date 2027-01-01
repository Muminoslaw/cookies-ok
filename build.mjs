import { build } from 'esbuild';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import postcss from 'postcss';
import { rules as siteRules, commons } from './vendor/isdcac/rules.js';
const out = 'dist/cookies-ok';
fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
// Only the accepting side of each rule is shipped.
const rules = JSON.parse(fs.readFileSync('vendor/rules.json', 'utf8')).autoconsent.flatMap((r) => {
  const optIn = r.optIn?.length ? r.optIn : r.cosmetic ? r.optOut : null;
  if (!optIn?.length) return []; // no way to accept: the text heuristic handles these sites
  const { name, cosmetic, intermediate, runContext, prehideSelectors, detectCmp, detectPopup, minimumRuleStepVersion } = r;
  return [{ name, cosmetic, intermediate, runContext, prehideSelectors, detectCmp, detectPopup, minimumRuleStepVersion, optIn, optOut: [] }];
});
const json = JSON.stringify(rules, (k, v) => (k === 'comment' || k === '_metadata' ? undefined : v));
fs.writeFileSync(`${out}/rules.json`, json);

// Consent and "turn off your ad blocker" scripts that are never loaded.
fs.copyFileSync('vendor/isdcac/rules.json', `${out}/blocked.json`);

// Banners hidden from the first moment. Those the accepting rules know are left out: a hidden banner can't be accepted.
const known = new Set();
const learn = (v) => {
  if (typeof v === 'string') v.split(',').forEach((s) => known.add(s.trim()));
  else if (v && typeof v === 'object') Object.values(v).forEach(learn);
};
rules.filter((r) => !r.runContext?.urlPattern && !r.cosmetic).forEach((r) => [r.prehideSelectors, r.detectPopup].forEach(learn));
const css = postcss.parse(fs.readFileSync('vendor/isdcac/common.css', 'utf8'));
let left = 0;
css.walkRules((rule) => {
  const keep = rule.selectors.filter((s) => !known.has(s));
  left += rule.selectors.length - keep.length;
  keep.length ? (rule.selectors = keep) : rule.remove();
});
// None of it applies on sign-in pages (src/careful.js). ":where" keeps the weight of the selectors as it was.
const unlessFree = (sheet) => {
  sheet.walkRules((rule) => {
    if (rule.selector !== ':root') rule.selectors = rule.selectors.map((s) => (/^(html|:root)\b/.test(s) ? s.replace(/^(html|:root)/, '$1:where(:not([c-ok]))') : `:where(:root:not([c-ok])) ${s}`));
  });
  return sheet.toString();
};
fs.writeFileSync(`${out}/hide.css`, unlessFree(postcss.parse(`${css.toString()}\n${fs.readFileSync('src/extra.css', 'utf8')}`)));
fs.writeFileSync(`${out}/ads.css`, unlessFree(postcss.parse(fs.readFileSync('src/ads.css', 'utf8'))));
// The per-site styles often hide every window of a site ('.modal', '.popup'), its sign-in window included. Those with a
// sign-in form stay visible. %SIGN_IN% is filled in by the background script, to keep the file small.
const HIDES = /display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?![.\d])|(?:left|top|height|width)\s*:\s*(?:-\d{3,}|0(?![.\d]))|clip/i;
let broken = 0;
function spareSignIn(text) {
  let sheet;
  try {
    sheet = postcss.parse(text);
  } catch {
    broken++;
    return text; // a few source rules have a stray brace; browsers cope with it
  }
  sheet.walkRules((rule) => {
    if (!rule.nodes.some((d) => d.type === 'decl' && HIDES.test(`${d.prop}:${d.value}`))) return;
    rule.selectors = rule.selectors.map((s) => (/::|:(before|after)$|%$|^(from|to|html|body)$/.test(s) ? s : `${s}:not(:has(%SIGN_IN%))`));
  });
  return sheet.toString();
}
const siteCss = {};
for (const [host, r] of Object.entries(siteRules)) {
  const text = [r.s, r.c === undefined ? '' : commons[r.c]].filter(Boolean).join(' ');
  if (text) siteCss[host] = spareSignIn(text);
}
fs.writeFileSync(`${out}/site-css.json`, JSON.stringify(siteCss));
console.log(Object.keys(siteCss).length, 'site styles;', left, 'selectors left to the accepting rules;', broken, 'styles with stray braces');

fs.cpSync('static', out, { recursive: true });
fs.copyFileSync('vendor/LICENSE-autoconsent.txt', `${out}/LICENSE-autoconsent.txt`);
fs.copyFileSync('vendor/isdcac/LICENSE', `${out}/LICENSE`);

// Edge, Chrome, Opera and other Chromium browsers share one package. Firefox needs a few other manifest keys.
const firefox = 'dist/firefox';
fs.cpSync(out, firefox, { recursive: true });
const manifest = JSON.parse(fs.readFileSync(`${out}/manifest.json`, 'utf8'));
delete manifest.minimum_chrome_version;
manifest.background = { scripts: [manifest.background.service_worker] };
manifest.browser_specific_settings = {
  gecko: { id: 'cookies-ok@peter-kubin', strict_min_version: '140.0', data_collection_permissions: { required: ['none'] } },
};
fs.writeFileSync(`${firefox}/manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);

// Banners the generic rules can accept: invisible from the first moment, before the background script has answered.
const early = (inThisFrame) => [...new Set(rules.filter((r) => !r.runContext?.urlPattern && inThisFrame(r.runContext ?? {})).flatMap((r) => r.prehideSelectors ?? []))].join(',');
const earlyHidden = JSON.stringify({ main: early((c) => c.main ?? true), frame: early((c) => c.frame ?? false) });

for (const [outdir, adSpaces] of [[out, 'true'], [firefox, 'false']]) {
  await build({
    entryPoints: ['src/background.js', 'src/content.js', 'src/popup.js', 'src/note.js'],
    define: { __AD_SPACES__: adSpaces, __EARLY_HIDDEN__: earlyHidden },
    bundle: true, format: 'iife', target: 'es2022', outdir, legalComments: 'inline', charset: 'utf8',
  });
}
// Lets a copy loaded from a folder see that a new version has been copied completely (src/update.js).
// Pictures only have to be there: file storage may add information about their origin to them, which changes the checksum.
const files = Object.fromEntries(
  fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => {
    const file = `${f.parentPath}/${f.name}`;
    return [file.slice(out.length + 1), file.endsWith('.png') ? '' : createHash('sha256').update(fs.readFileSync(file)).digest('hex')];
  }).sort(([a], [b]) => (a < b ? -1 : 1)),
);
fs.writeFileSync(`${out}/files.json`, `${JSON.stringify({ version: manifest.version, files }, null, 1)}\n`);
console.log(rules.length, 'rules', json.length, 'bytes');
