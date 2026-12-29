import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID,
};
if (!firebaseConfig.projectId || !firebaseConfig.apiKey || !firebaseConfig.appId) {
  throw new Error('Firebase is not configured for this build.');
}

export const ADMIN_EMAIL = 'hopetheorylabs@gmail.com';
export const GOOGLE_PICKER_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
] as const;

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(
  app,
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || '(default)',
);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const googleDriveProvider = new GoogleAuthProvider();
for (const scope of GOOGLE_PICKER_SCOPES) {
  googleDriveProvider.addScope(scope);
}
googleDriveProvider.setCustomParameters({ prompt: 'select_account' });

export function isAdminEmail(email?: string | null, emailVerified?: boolean | null): boolean {
  return Boolean(email && emailVerified && email.toLowerCase() === ADMIN_EMAIL);
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleFirestoreError(
  _error: unknown, operationType: OperationType, _path: string | null,
): never {
  throw new Error('Firestore operation failed: ' + operationType);
}

export function emailToSubscriberDocId(normalizedEmail: string): string {
  let hash = 2166136261;
  for (let i = 0; i < normalizedEmail.length; i++) {
    hash ^= normalizedEmail.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0');
  const slug = normalizedEmail
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `sub-${slug || 'reader'}-${hex}`;
}
