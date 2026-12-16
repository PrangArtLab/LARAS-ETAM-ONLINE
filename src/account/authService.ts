import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getRedirectResult,
  GoogleAuthProvider,
  linkWithPopup,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updatePassword,
  updateProfile,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { getFirebaseAuth, getFirebaseAuthSafe } from './firebaseClient';
import { idbGetKv, idbPutKv } from '../editor/localDb';

export const GOOGLE_DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive.file'] as const;
const GOOGLE_IDENTITY_SCOPES = ['openid', 'email', 'profile'] as const;
const VERIFIED_SESSION_KEY = 'laras_etam_verified_session_v1';
const GIS_HOST_PREF_PREFIX = 'laras_etam_prefer_gis_v1:';
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

interface GisTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GisWindow extends Window {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          prompt?: string;
          callback: (resp: GisTokenResponse) => void;
          error_callback?: (err: { type?: string; message?: string }) => void;
        }) => GisTokenClient;
        revoke?: (token: string, done?: () => void) => void;
      };
    };
  };
}

let gisLoadPromise: Promise<void> | null = null;

export function getFirebaseProjectId(): string {
  return firebaseConfig.projectId;
}

export function getFirebaseAuthorizedDomainsUrl(): string {
  return `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;
}

export function getGoogleOAuthAudienceUrl(): string {
  return `https://console.cloud.google.com/auth/audience?project=${firebaseConfig.projectId}`;
}

export function getCurrentHostname(): string {
  if (typeof window === 'undefined') return '';
  return window.location.hostname || '';
}

export function extractFirebaseAuthCode(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const codeMatch = raw.match(/\((auth\/[a-z0-9-]+)\)/i);
  return (
    (error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '') ||
    codeMatch?.[1] ||
    ''
  ).toLowerCase();
}

export function isUnauthorizedDomainError(error: unknown): boolean {
  return extractFirebaseAuthCode(error) === 'auth/unauthorized-domain';
}

export function isPopupBlockedError(error: unknown): boolean {
  const code = extractFirebaseAuthCode(error);
  return (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment'
  );
}

function shouldFallbackToGis(error: unknown): boolean {
  const code = extractFirebaseAuthCode(error);
  return (
    code === 'auth/unauthorized-domain' ||
    code === 'auth/operation-not-allowed' ||
    code === 'auth/internal-error'
  );
}

export function shouldPreferGisFallback(): boolean {
  if (typeof window === 'undefined') return false;
  const host = getCurrentHostname();
  if (!host) return false;
  try {
    return window.sessionStorage.getItem(`${GIS_HOST_PREF_PREFIX}${host}`) === '1';
  } catch {
    return false;
  }
}

function markHostRequiresGisFallback(): void {
  if (typeof window === 'undefined') return;
  const host = getCurrentHostname();
  if (!host) return;
  try {
    window.sessionStorage.setItem(`${GIS_HOST_PREF_PREFIX}${host}`, '1');
  } catch {
    // Abaikan jika sessionStorage dibatasi
  }
}

export function preloadGoogleIdentityServices(): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve();
  }
  const gw = window as GisWindow;
  if (gw.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`
    );
    if (existing) {
      if ((window as GisWindow).google?.accounts?.oauth2) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Gagal memuat layanan masuk Google.')),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Gagal memuat layanan masuk Google.'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export interface CachedVerifiedSession {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: true;
  authMethod?: 'firebase' | 'google_gis';
  cachedAt: string;
}

// Token akses Google Drive HANYA disimpan di memori (bukan localStorage/sessionStorage).
let cachedDriveAccessToken: string | null = null;

export function getCachedDriveAccessToken(): string | null {
  return cachedDriveAccessToken;
}

export function clearCachedDriveAccessToken(): void {
  cachedDriveAccessToken = null;
}

function persistVerifiedSessionPayload(payload: CachedVerifiedSession): void {
  try {
    window.localStorage.setItem(VERIFIED_SESSION_KEY, JSON.stringify(payload));
  } catch {
    // Abaikan jika penyimpanan dibatasi
  }
  void idbPutKv(VERIFIED_SESSION_KEY, payload);
}

export function saveVerifiedSessionCache(user: User): void {
  if (!user.emailVerified) return;
  const payload: CachedVerifiedSession = {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    emailVerified: true,
    authMethod: 'firebase',
    cachedAt: new Date().toISOString(),
  };
  persistVerifiedSessionPayload(payload);
}

export function loadVerifiedSessionCache(): CachedVerifiedSession | null {
  try {
    const raw = window.localStorage.getItem(VERIFIED_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedVerifiedSession>;
    if (parsed && typeof parsed.uid === 'string' && parsed.emailVerified === true) {
      return parsed as CachedVerifiedSession;
    }
    return null;
  } catch {
    return null;
  }
}

export async function hydrateVerifiedSessionCache(): Promise<CachedVerifiedSession | null> {
  const sync = loadVerifiedSessionCache();
  if (sync) return sync;
  try {
    const fromIdb = await idbGetKv<CachedVerifiedSession>(VERIFIED_SESSION_KEY);
    if (fromIdb && fromIdb.uid && fromIdb.emailVerified) {
      return fromIdb;
    }
  } catch {
    // Abaikan
  }
  return null;
}

export function clearVerifiedSessionCache(): void {
  try {
    window.localStorage.removeItem(VERIFIED_SESSION_KEY);
    window.dispatchEvent(new Event('laras-etam-session-cleared'));
  } catch {
    // Abaikan
  }
  void idbPutKv(VERIFIED_SESSION_KEY, null);
}

function buildGoogleDriveProvider(forceConsent = false): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  for (const scope of GOOGLE_DRIVE_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({
    prompt: forceConsent ? 'consent select_account' : 'select_account',
    include_granted_scopes: 'true',
  });
  return provider;
}

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  const auth = getFirebaseAuthSafe();
  if (!auth) {
    queueMicrotask(() => callback(null));
    return () => {};
  }
  try {
    return onAuthStateChanged(auth, (user) => {
      if (user?.emailVerified) {
        saveVerifiedSessionCache(user);
      }
      callback(user);
    });
  } catch {
    queueMicrotask(() => callback(null));
    return () => {};
  }
}

export interface GoogleSignInOutcome {
  user: User | null;
  session: CachedVerifiedSession;
}

function makeCodedError(code: string, message: string): Error & { code: string } {
  const err = new Error(message) as Error & { code: string };
  err.code = code;
  return err;
}

async function requestGisAccessToken(
  scopes: readonly string[],
  prompt: 'select_account' | '' = 'select_account'
): Promise<string> {
  const clientId = (firebaseConfig as { oAuthClientId?: string }).oAuthClientId;
  if (!clientId) {
    throw new Error('Konfigurasi Google OAuth belum tersedia.');
  }
  await preloadGoogleIdentityServices();
  const oauth2 = (window as GisWindow).google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Layanan masuk Google tidak tersedia di peramban ini.');
  }

  return new Promise<string>((resolve, reject) => {
    let settled = false;
    const tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: scopes.join(' '),
      prompt: prompt || undefined,
      callback: (resp) => {
        if (settled) return;
        settled = true;
        if (resp.error || !resp.access_token) {
          if (resp.error === 'access_denied') {
            reject(
              makeCodedError(
                'auth/popup-closed-by-user',
                'Izin masuk Google dibatalkan sebelum selesai.'
              )
            );
            return;
          }
          reject(
            new Error(resp.error_description || resp.error || 'Gagal mendapatkan izin Google.')
          );
          return;
        }
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        if (settled) return;
        settled = true;
        if (err.type === 'popup_closed') {
          reject(
            makeCodedError(
              'auth/popup-closed-by-user',
              'Jendela masuk Google ditutup sebelum proses selesai.'
            )
          );
          return;
        }
        if (err.type === 'popup_failed_to_open') {
          reject(
            makeCodedError(
              'auth/popup-blocked',
              'Jendela masuk Google perlu dibuka langsung. Silakan klik tombol Masuk dengan Google sekali lagi.'
            )
          );
          return;
        }
        reject(new Error(err.message || 'Gagal membuka jendela masuk Google.'));
      },
    });

    tokenClient.requestAccessToken({ prompt });
  });
}

async function fetchGoogleUserInfo(accessToken: string): Promise<CachedVerifiedSession> {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error('Gagal membaca profil akun Google Anda.');
  }
  const info = (await res.json()) as {
    sub?: string;
    email?: string;
    name?: string;
    picture?: string;
  };
  const uid = info.sub ? `google_${info.sub}` : `google_${Date.now()}`;
  const session: CachedVerifiedSession = {
    uid,
    email: info.email ?? null,
    displayName: info.name ?? info.email ?? 'Pengguna Google',
    photoURL: info.picture ?? null,
    emailVerified: true,
    authMethod: 'google_gis',
    cachedAt: new Date().toISOString(),
  };
  persistVerifiedSessionPayload(session);
  return session;
}

export async function signInWithGoogleGis(): Promise<GoogleSignInOutcome> {
  const accessToken = await requestGisAccessToken(GOOGLE_IDENTITY_SCOPES, 'select_account');
  cachedDriveAccessToken = accessToken;
  const session = await fetchGoogleUserInfo(accessToken);
  return { user: null, session };
}

export async function signInWithGoogle(): Promise<GoogleSignInOutcome> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  const session: CachedVerifiedSession = {
    uid: cred.user.uid,
    email: cred.user.email,
    displayName: cred.user.displayName,
    photoURL: cred.user.photoURL,
    emailVerified: true,
    authMethod: 'firebase',
    cachedAt: new Date().toISOString(),
  };
  if (cred.user.emailVerified) {
    saveVerifiedSessionCache(cred.user);
  }
  return { user: cred.user, session };
}

export async function signInWithGoogleBasic(): Promise<GoogleSignInOutcome> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  const session: CachedVerifiedSession = {
    uid: cred.user.uid,
    email: cred.user.email,
    displayName: cred.user.displayName,
    photoURL: cred.user.photoURL,
    emailVerified: true,
    authMethod: 'firebase',
    cachedAt: new Date().toISOString(),
  };
  if (cred.user.emailVerified) {
    saveVerifiedSessionCache(cred.user);
  }
  return { user: cred.user, session };
}

export async function signInWithGoogleRedirect(): Promise<void> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithRedirect(auth, provider);
}

export async function completeGoogleRedirectSignIn(): Promise<User | null> {
  const auth = getFirebaseAuthSafe();
  if (!auth) return null;
  const result = await getRedirectResult(auth);
  if (!result) return null;
  const oauthCred = GoogleAuthProvider.credentialFromResult(result);
  if (oauthCred?.accessToken) {
    cachedDriveAccessToken = oauthCred.accessToken;
  }
  if (result.user.emailVerified) {
    saveVerifiedSessionCache(result.user);
  }
  return result.user;
}

export async function connectGoogleDrive(user: User | null): Promise<string | null> {
  if (!user) {
    await signInWithGoogle();
    return cachedDriveAccessToken;
  }
  const provider = buildGoogleDriveProvider(true);
  const hasGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  const result = hasGoogle
    ? await reauthenticateWithPopup(user, provider)
    : await linkWithPopup(user, provider);
  const oauthCred = GoogleAuthProvider.credentialFromResult(result);
  if (oauthCred?.accessToken) {
    cachedDriveAccessToken = oauthCred.accessToken;
    return cachedDriveAccessToken;
  }
  throw new Error(
    'Izin akses Google Drive belum diterima. Pastikan kotak izin Google Drive dicentang saat jendela konfirmasi muncul.'
  );
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  if (cred.user.emailVerified) {
    saveVerifiedSessionCache(cred.user);
  }
  return cred.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  if (password.length < 8) {
    throw new Error('Kata sandi minimal 8 karakter.');
  }
  const auth = getFirebaseAuth();
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 120) });
  }
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function refreshAuthUser(user: User): Promise<User> {
  await user.reload();
  const refreshed = getFirebaseAuth().currentUser ?? user;
  if (refreshed.emailVerified) {
    saveVerifiedSessionCache(refreshed);
  }
  return refreshed;
}

export async function sendResetPassword(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function changeUserPassword(
  user: User,
  currentPassword: string,
  nextPassword: string
): Promise<void> {
  if (nextPassword.length < 8) {
    throw new Error('Kata sandi baru minimal 8 karakter.');
  }
  if (!user.email) {
    throw new Error('Akun ini tidak memiliki kredensial email.');
  }
  const cred = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, cred);
  await updatePassword(user, nextPassword);
}

export async function reauthenticateCurrentUser(
  user: User,
  passwordIfEmail?: string
): Promise<void> {
  const usesPassword = user.providerData.some((p) => p.providerId === 'password');
  if (usesPassword && user.email) {
    if (!passwordIfEmail) {
      throw new Error('Masukkan kata sandi Anda saat ini untuk konfirmasi.');
    }
    const cred = EmailAuthProvider.credential(user.email, passwordIfEmail);
    await reauthenticateWithCredential(user, cred);
    return;
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await reauthenticateWithPopup(user, provider);
}

export async function logoutUser(): Promise<void> {
  const tokenToRevoke = cachedDriveAccessToken;
  clearCachedDriveAccessToken();
  clearVerifiedSessionCache();
  if (tokenToRevoke && typeof window !== 'undefined') {
    const revoke = (window as GisWindow).google?.accounts?.oauth2?.revoke;
    if (revoke) {
      try {
        revoke(tokenToRevoke);
      } catch {
        // Abaikan error pencabutan token
      }
    }
  }
  const auth = getFirebaseAuthSafe();
  if (auth) {
    await signOut(auth).catch(() => {
      // Abaikan jika sesi aktif berasal dari Google Identity Services
    });
  }
}

export function formatFirebaseAuthError(
  error: unknown,
  fallback = 'Operasi masuk Google gagal.'
): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const code = extractFirebaseAuthCode(error);
  const activeHost = getCurrentHostname();

  switch (code) {
    case 'auth/operation-not-allowed':
      return `Masuk dengan Google belum diaktifkan pada proyek Firebase "${firebaseConfig.projectId}".`;
    case 'auth/unauthorized-domain':
      return activeHost
        ? `Domain "${activeHost}" belum terdaftar di Authorized domains proyek Firebase "${firebaseConfig.projectId}".`
        : `Domain ini belum terdaftar di Authorized domains proyek Firebase "${firebaseConfig.projectId}".`;
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Kredensial akun tidak sesuai.';
    case 'auth/email-already-in-use':
      return 'Alamat email ini sudah terdaftar.';
    case 'auth/weak-password':
      return 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter.';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/popup-closed-by-user':
      return 'Jendela masuk Google ditutup sebelum proses selesai.';
    case 'auth/popup-blocked':
      return 'Jendela masuk Google diblokir peramban. Silakan izinkan popup atau klik tombol Lanjutkan Masuk Tanpa Popup di bawah.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Tunggu beberapa saat sebelum mencoba lagi.';
    case 'auth/network-request-failed':
      return 'Koneksi jaringan gagal. Periksa koneksi internet Anda lalu coba lagi.';
    default:
      return raw || fallback;
  }
}
