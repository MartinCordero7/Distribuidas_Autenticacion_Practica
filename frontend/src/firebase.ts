import { initializeApp } from 'firebase/app';
import { browserSessionPersistence, connectAuthEmulator, initializeAuth, browserPopupRedirectResolver } from 'firebase/auth';

const mode = import.meta.env.VITE_AUTH_MODE;
const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
const emulator = import.meta.env.VITE_FIREBASE_EMULATOR_URL;
const config = {
  projectId,
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

function validConfig() {
  if (mode === 'real') return Boolean(projectId && !projectId.startsWith('demo-') && !emulator &&
    config.apiKey && config.authDomain && config.appId);
  if (mode !== 'emulator' || !projectId?.startsWith('demo-') || !emulator || !config.apiKey) return false;
  const url = new URL(emulator);
  return url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
}

export const isEmulator = mode === 'emulator';
export const auth = validConfig() ? initializeAuth(initializeApp(config), {
  persistence: browserSessionPersistence,
  popupRedirectResolver: browserPopupRedirectResolver,
}) : null;
if (auth && isEmulator) connectAuthEmulator(auth, emulator, { disableWarnings: true });
