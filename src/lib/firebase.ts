import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  memoryLocalCache,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createDb(): Firestore {
  const databaseId = firebaseConfig.firestoreDatabaseId;
  try {
    let localCache;
    try {
      localCache = persistentLocalCache({ tabManager: persistentMultipleTabManager() });
    } catch {
      localCache = memoryLocalCache();
    }
    return initializeFirestore(
      app,
      {
        // Force short-lived HTTP long-polling so buffering proxies, mobile networks, and embedded WebViews do not stall WebChannel streams for 10s
        experimentalForceLongPolling: true,
        localCache,
      },
      databaseId
    );
  } catch {
    // Fallback if Firestore was already initialized for this app (e.g. module reload)
    return getFirestore(app, databaseId);
  }
}

// CRITICAL: Always bind to the named Firestore database ID
export const db = createDb();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function isOfflineError(error: unknown): boolean {
  const code = (error as { code?: string })?.code;
  if (code === 'unavailable') return true;
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    message.includes('the client is offline') ||
    message.includes('client is offline') ||
    message.includes('could not reach cloud firestore') ||
    message.includes('failed to get document because the client is offline') ||
    message.includes('network-request-failed')
  );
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
        auth.currentUser?.providerData?.map((provider) => ({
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

let connectionTested = false;

export async function testConnection(force = false): Promise<boolean> {
  if (connectionTested && !force) return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (isOfflineError(error)) {
      console.warn('Firestore client is offline. Verify Firebase configuration and network.');
      return false;
    }
    // Non-offline responses (e.g. permission-denied) confirm the backend is reachable
    return true;
  }
}
