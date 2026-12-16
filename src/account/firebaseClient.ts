import { getApps, initializeApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

function hasValidFirebaseConfig(): boolean {
  return Boolean(
    firebaseConfig &&
      typeof firebaseConfig.apiKey === 'string' &&
      firebaseConfig.apiKey.trim().length > 0 &&
      typeof firebaseConfig.projectId === 'string' &&
      firebaseConfig.projectId.trim().length > 0
  );
}

export function getFirebaseAppSafe(): FirebaseApp | null {
  if (cachedApp) return cachedApp;
  if (!hasValidFirebaseConfig()) return null;
  try {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    return cachedApp;
  } catch {
    return null;
  }
}

export function getFirebaseApp(): FirebaseApp {
  const app = getFirebaseAppSafe();
  if (!app) {
    throw new Error('Konfigurasi atau layanan Firebase tidak dapat diinisialisasi di lingkungan ini.');
  }
  return app;
}

export function getFirebaseAuthSafe(): Auth | null {
  if (cachedAuth) return cachedAuth;
  const app = getFirebaseAppSafe();
  if (!app) return null;
  try {
    cachedAuth = getAuth(app);
    return cachedAuth;
  } catch {
    return null;
  }
}

export function getFirebaseAuth(): Auth {
  const auth = getFirebaseAuthSafe();
  if (!auth) {
    throw new Error('Layanan autentikasi Firebase tidak tersedia di peramban ini.');
  }
  return auth;
}
