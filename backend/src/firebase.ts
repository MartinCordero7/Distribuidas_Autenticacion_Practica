import { readFileSync } from 'node:fs';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export function readFirebaseConfig(env: NodeJS.ProcessEnv = process.env) {
  const mode = env.AUTH_MODE;
  const projectId = env.FIREBASE_PROJECT_ID;
  const emulator = env.FIREBASE_AUTH_EMULATOR_HOST;
  const credentials = env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!projectId || !/^[a-z][a-z0-9-]{4,29}$/.test(projectId)) {
    throw new Error('Configura un FIREBASE_PROJECT_ID válido.');
  }
  if (mode === 'emulator' && projectId.startsWith('demo-') && emulator &&
      /^[a-z0-9.-]+:[0-9]+$/i.test(emulator) && !credentials) {
    return { mode, projectId } as const;
  }
  if (mode === 'real' && !projectId.startsWith('demo-') && emulator === undefined && credentials) {
    return { mode, projectId, credentials } as const;
  }
  throw new Error('La configuración de Firebase no coincide con AUTH_MODE.');
}

export function initializeFirebase() {
  const config = readFirebaseConfig();
  if (config.mode === 'emulator') return getAuth(initializeApp({ projectId: config.projectId }));

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(readFileSync(config.credentials, 'utf8'));
    if (serviceAccount.type !== 'service_account' || serviceAccount.project_id !== config.projectId) {
      throw new Error();
    }
    return getAuth(initializeApp({ projectId: config.projectId, credential: cert(serviceAccount) }));
  } catch {
    throw new Error('Verifica el archivo privado de la cuenta de servicio y su proyecto.');
  }
}
