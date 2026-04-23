import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { 
  initializeFirestore, 
  doc, 
  getDocFromServer, 
  setDoc, 
  enableMultiTabIndexedDbPersistence,
  setLogLevel
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Suppress benign Firestore debug/warning logs like "Failed to obtain primary lease"
setLogLevel('error');

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Initialize Firestore with settings for better offline experience
export const db = initializeFirestore(app, {}, firebaseConfig.firestoreDatabaseId);

// Persistence must be enabled separately
enableMultiTabIndexedDbPersistence(db).catch((err) => {
    if (err.code === 'failed-precondition') {
        // Multiple tabs open, persistence can only be enabled
        // in one tab at a time.
        console.warn('Firestore persistence failed: multiple tabs open');
    } else if (err.code === 'unimplemented') {
        // The current browser does not support all of the
        // features required to enable persistence
        console.warn('Firestore persistence is not supported by this browser');
    }
});

export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/drive.file');

// Test connection
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn("Application is running in offline-first mode (Firebase client is offline).");
    }
  }
}
testConnection();

export let googleAccessToken: string | null = null;

export const loginWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    googleAccessToken = credential?.accessToken || null;
    
    // After login, ensure user profile exists in Firestore
    const user = result.user;
    try {
      const userDoc = await getDocFromServer(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        // Default to staff, first user trinhhoc279abc1@gmail.com becomes admin
        const role = user.email === 'trinhhoc279abc1@gmail.com' ? 'admin' : 'staff';
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: user.email,
          name: user.displayName || 'Nhân viên mới',
          role: role
        });
      }
    } catch (dbError: unknown) {
      const err = dbError as Error & { code?: string };
      if (err?.code === 'resource-exhausted' || (err?.message || '').includes('Quota') || (err?.message || '').includes('offline')) {
        console.warn('Skipped profile check due to quota/offline. Auth successful.');
      } else {
        console.error('Failed to sync profile to DB', dbError);
      }
    }
    return user;
  } catch (error) {
    console.error("Login failed:", error);
    throw error;
  }
};

export const logout = () => signOut(auth);

// Firestore Error Interface
export interface FirestoreErrorInfo {
  error: string;
  operationType: 'create' | 'update' | 'delete' | 'list' | 'get' | 'write';
  path: string | null;
  authInfo: {
    userId: string;
    email: string;
    emailVerified: boolean;
    isAnonymous: boolean;
    providerInfo: { providerId: string; displayName: string; email: string; }[];
  }
}

export const handleFirestoreError = (error: unknown, operation: string, path: string | null = null): void => {
  const err = error as Error & { code?: string };
  // Suppress specific Firebase errors to allow graceful offline/quota limit fallback
  const msg = err?.message || '';
  if (
    err?.code === 'resource-exhausted' || 
    msg.includes('Quota') || 
    msg.includes('offline') ||
    msg.includes('network')
  ) {
    console.warn(`Firestore connection paused (${operation}). Operating in local-first mode.`);
    return;
  }

  const user = auth.currentUser;
  const errorInfo: FirestoreErrorInfo = {
    error: msg || String(error),
    operationType: operation as FirestoreErrorInfo['operationType'],
    path,
    authInfo: {
      userId: user?.uid || 'anonymous',
      email: user?.email || 'none',
      emailVerified: user?.emailVerified || false,
      isAnonymous: user?.isAnonymous ?? true,
      providerInfo: user?.providerData.map(p => ({
        providerId: p.providerId,
        displayName: p.displayName || '',
        email: p.email || ''
      })) || []
    }
  };
  throw new Error(JSON.stringify(errorInfo));
};
