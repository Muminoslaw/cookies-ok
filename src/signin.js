// Sign-in windows often mention cookies or the privacy policy, so they can look like a cookie banner. They must be left alone.

// What only a sign-in form contains. The background script also puts this into the per-site styles (see build.mjs).
export const SIGN_IN_FIELDS = [
  'input[type="password"]',
  'input[type="email"]',
  'input[autocomplete*="username"]',
  'input[autocomplete*="one-time-code"]',
  'input[autocomplete*="webauthn"]',
  'input[name="username"]',
  'input[name="login"]',
  'iframe[src*="login"]',
  'iframe[src*="signin"]',
  'iframe[src*="oauth"]',
  'iframe[src*="//accounts."]',
  'a[href*="oauth"]',
  // "I am not a robot" checks
  'iframe[src*="captcha"]',
  '[class*="captcha"]',
  '.cf-turnstile',
].join(',');

const TITLE = /^\s*(sign|log)[ -]?(in|on|up)\b|^\s*(create (an |your )?account|register)\b|^\s*(zaloguj|zarejestruj|logowanie|rejestracja|załóż konto)|^\s*(anmeld|einloggen|registrier|konto erstellen)|^\s*(iniciar? sesión|inicia sesión|crear cuenta|regístrate)|^\s*(se connecter|connexion|connectez-vous|créer un compte|s.inscrire)|^\s*(accedi|registrati|crea (un )?account)/i;
const WITH_SERVICE = /\b(google|apple|facebook|microsoft|github|amazon|paypal|linkedin|discord|passkey|passwor[dt]|hasłem)\b/i;
const SIGN_IN_WORD = /\b(sign|log)[ -]?(in|up)\b|\bcontinue (with|as)\b|zaloguj|kontynuuj (z|przez|jako)\b|anmelden|einloggen|\b(weiter|fortfahren) (mit|als)\b|continuar con|iniciar sesión|continuer avec|se connecter|continua con|accedi/i;

function* withShadow(root) {
  yield root;
  for (const el of root.querySelectorAll('*')) if (el.shadowRoot) yield* withShadow(el.shadowRoot);
}

export function isSignIn({ element, buttons }) {
  if (buttons.some((b) => WITH_SERVICE.test(b.text) && SIGN_IN_WORD.test(b.text))) return true;
  if (TITLE.test(element.getAttribute('aria-label') || '')) return true;
  const roots = element.shadowRoot ? [element, element.shadowRoot] : [element];
  for (const start of roots) {
    for (const root of withShadow(start)) {
      if (root.querySelector(SIGN_IN_FIELDS)) return true;
      if ([...root.querySelectorAll('h1,h2,h3,[role="heading"]')].some((h) => TITLE.test(h.textContent))) return true;
    }
  }
  return false;
}

// Windows opened by another page (sign in with Google, a bank's confirmation) and permission pages: a plain "Accept" may hand
// over an account there, so only buttons that are clearly about cookies are pressed.
const isSignInWindow = () => !!window.opener || !window.toolbar.visible || /\/(oauth2?|openid[\w-]*|saml2?|sso|authorize)(\/|$)/i.test(location.pathname);
const COOKIES = /cookie|ciastecz/i;
export const mayPress = (button, popup, saysAll) =>
  !isSignInWindow() || COOKIES.test(button.text) || (saysAll && popup.buttons.some((b) => b.regexClassification === 'settings'));
