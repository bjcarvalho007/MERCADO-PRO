import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, browserLocalPersistence, setPersistence } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDocFromServer,
  Firestore,
} from 'firebase/firestore';
import { getAnalytics, isSupported } from 'firebase/analytics';

// Public Firebase Web Config for MercadoPro (project: mercado-pro2027).
// Prefers VITE_FIREBASE_* environment variables (used on Vercel / local .env.local),
// with fallback to the project config provided directly by the owner.
const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyACFEhsiwBqZLywhBhm7sriEIvaluA54cI',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'mercado-pro2027.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'mercado-pro2027',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'mercado-pro2027.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '804410346536',
  appId: env.VITE_FIREBASE_APP_ID || '1:804410346536:web:2e9f933eda6f5a9ab3f91d',
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || 'G-NWEZ1C44LS',
};

export const firebaseProjectId = firebaseConfig.projectId;
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Keep session persisted across reloads and browser restarts
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore persistence restrictions in strict private/iframe contexts
});

// Initialize Firestore with multi-tab offline cache so supermarket lists work without signal
let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
} catch {
  firestoreInstance = getFirestore(app);
}

export const db = firestoreInstance;

// Initialize Analytics only when supported by the browser context
if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
  isSupported()
    .then(supported => {
      if (supported) {
        getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics is optional and may be blocked by extensions/privacy settings
    });
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map(provider => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<{ ok: boolean; reason?: string }> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    // Permission denied on a non-public doc still proves Firestore is reachable and rules are active
    if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
      return { ok: true };
    }
    if (msg.includes('the client is offline')) {
      return { ok: false, reason: 'offline' };
    }
    return { ok: false, reason: msg };
  }
}

// Strip undefined properties recursively because Firestore rejects undefined field values
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(item => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        result[key] = stripUndefined(val);
      }
    }
    return result as T;
  }
  return value;
}
