export const LANGUAGES = ['en', 'pl', 'de', 'es', 'fr', 'it'];

// chrome.i18n always follows the browser's language, so a chosen language is read from its file.
export async function loadTexts(language) {
  const file = await fetch(chrome.runtime.getURL(`_locales/${language}/messages.json`));
  return file.json();
}

export function languageFor(settings) {
  if (LANGUAGES.includes(settings.language)) return settings.language;
  const code = chrome.i18n.getUILanguage().split('-')[0];
  return LANGUAGES.includes(code) ? code : 'en';
}
