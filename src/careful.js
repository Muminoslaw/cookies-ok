// Pages where people sign in. A banner that is only hidden, or whose script is blocked, has not been answered, and a page may
// keep its form locked until it is. So here nothing is hidden or blocked: banners are only answered, and stay visible until then.
// The attribute switches off hide.css, ads.css (see build.mjs).
const FREE = 'c-ok';

const WORDS = [
  'login', 'log-in', 'log_in', 'logon', 'signin', 'sign-in', 'sign_in', 'signup', 'sign-up', 'sign_up', 'register', 'registration', 'auth', 'oauth', 'oauth2', 'sso',
  'anmelden', 'anmeldung', 'einloggen', 'registrieren', 'registrierung', 'zaloguj', 'logowanie', 'rejestracja', 'connexion', 'inscription', 'iniciar-sesion', 'acceso', 'accedi',
];
const HOSTS = ['login', 'log-in', 'signin', 'sign-in', 'account', 'accounts', 'auth', 'sso'];
// The same pages for the browser's own blocking list, where one long pattern would be over its limit.
export const SIGN_IN_FILTERS = [...WORDS.flatMap((w) => [`/${w}^`, `/${w}.`]), '-login.', '_login.', '-login^', '_login^', ...HOSTS.map((h) => `||${h}.`)];
const SIGN_IN_PAGE = new RegExp(`^https?://(([a-z0-9-]+\\.)*(${HOSTS.join('|')})\\.|[^?#]*(/(${WORDS.join('|')})|[_-]login)([/?#.:]|$))`, 'i');

// A plain e-mail field is not enough: newsletters have one too.
const SIGN_IN_FIELD = 'input[type="password"],input[autocomplete*="username"],input[autocomplete*="one-time-code"],input[autocomplete*="webauthn"]';
const isShown = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';

let free = false;
const waiting = [];
export const isFree = () => free;
export const onFree = (run) => (free ? run() : waiting.push(run));

export function setFree() {
  if (free) return;
  free = true;
  document.documentElement.setAttribute(FREE, '');
  waiting.splice(0).forEach((run) => run());
}

export function checkForSignIn() {
  if (!free && [...document.querySelectorAll(SIGN_IN_FIELD)].some(isShown)) setFree();
}

const TEXT_FIELD = 'input:not([type="hidden"],[type="button"],[type="submit"],[type="checkbox"],[type="radio"],[type="image"],[type="range"]),textarea';

// Something the person can't see that lies over the field, or a page that ignores the mouse altogether.
function isUnseenLock(top, field) {
  if (!top || top === document.body || top === document.documentElement) return true;
  if (top.contains(field) || field.contains(top)) return false;
  for (let el = top; el && el !== document.body; el = el.parentElement) {
    if (Number(getComputedStyle(el).opacity) < 0.05) return true;
  }
  const box = top.getBoundingClientRect();
  return getComputedStyle(top).position === 'fixed' && box.width >= innerWidth * 0.9 && box.height >= innerHeight * 0.9 && !top.textContent.trim();
}

// The page still ignores the mouse although nothing is hidden any more: it probably waits for a script that was not loaded.
// Nobody could have typed anything yet, so it is loaded once more with nothing blocked.
function reloadIfLocked(field) {
  setTimeout(() => {
    const r = field.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const empty = [...document.querySelectorAll(TEXT_FIELD)].every((f) => f.value === f.defaultValue);
    if (field.isConnected && isShown(field) && empty && (top === document.body || top === document.documentElement)) {
      chrome.runtime.sendMessage({ type: 'unblock' }).catch(() => {});
    }
  }, 2500);
}

// Whatever the page is, a field that doesn't react to a click means something hidden is in the way.
function rescue(e) {
  if (!e.isTrusted) return;
  const { clientX: x, clientY: y } = e;
  const field = [...document.querySelectorAll(TEXT_FIELD)].find((f) => {
    const r = f.getBoundingClientRect();
    return !f.disabled && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && isShown(f);
  });
  if (!field) return;
  const top = document.elementFromPoint(x, y);
  if (top !== field) {
    if (!isUnseenLock(top, field)) return;
    setFree();
    if (window === window.top) reloadIfLocked(field);
    return;
  }
  if (free) return;
  // The page may push the focus back into its hidden banner.
  setTimeout(() => {
    const now = document.activeElement;
    if (field.isConnected && (!now || now === document.body || !now.getClientRects().length)) setFree();
  }, 150);
}

export function watchForSignIn() {
  if (SIGN_IN_PAGE.test(location.href)) setFree();
  window.addEventListener('pointerdown', rescue, { capture: true, passive: true });
}
