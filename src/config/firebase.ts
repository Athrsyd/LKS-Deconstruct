import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { getAI, GoogleAIBackend, type AI } from 'firebase/ai';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  ReCaptchaV3Provider,
  type AppCheck,
} from 'firebase/app-check';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId,
);

const isNewApp = getApps().length === 0;
export const app: FirebaseApp = isNewApp ? initializeApp(firebaseConfig) : getApp();

const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY?.trim() || '';
const recaptchaProviderType =
  import.meta.env.VITE_RECAPTCHA_PROVIDER?.trim().toLowerCase() || 'v3';
const debugTokenEnv = import.meta.env.VITE_APPCHECK_DEBUG_TOKEN?.trim() || '';

let appCheckInstance: AppCheck | null = null;
if (typeof window !== 'undefined' && recaptchaSiteKey) {
  if (import.meta.env.DEV && debugTokenEnv) {
    (self as unknown as Record<string, unknown>).FIREBASE_APPCHECK_DEBUG_TOKEN =
      debugTokenEnv === 'true' ? true : debugTokenEnv;
  }
  try {
    const provider =
      recaptchaProviderType === 'enterprise'
        ? new ReCaptchaEnterpriseProvider(recaptchaSiteKey)
        : new ReCaptchaV3Provider(recaptchaSiteKey);

    appCheckInstance = initializeAppCheck(app, {
      provider,
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn('App Check gagal diinisialisasi:', err);
  }
}

export const appCheck = appCheckInstance;
export const isAppCheckConfigured = Boolean(appCheckInstance);

export const auth: Auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

function createFirestoreInstance(firebaseApp: FirebaseApp): Firestore {
  if (!isNewApp || typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return getFirestore(firebaseApp);
  }
  try {
    return initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    return getFirestore(firebaseApp);
  }
}

export const db: Firestore = createFirestoreInstance(app);
export const ai: AI = getAI(app, { backend: new GoogleAIBackend() });
