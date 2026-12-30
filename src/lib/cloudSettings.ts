import appletConfig from '../../firebase-applet-config.json';

export interface FirebaseClientConfig {
  projectId: string;
  apiKey: string;
  authDomain: string;
  appId: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

const env = import.meta.env ?? {};

// Public client identifiers only. Env overrides take precedence over firebase-applet-config.json.
export const resolvedFirebaseConfig: FirebaseClientConfig = {
  projectId: (env.VITE_FIREBASE_PROJECT_ID || appletConfig.projectId || '').trim(),
  apiKey: (env.VITE_FIREBASE_API_KEY || appletConfig.apiKey || '').trim(),
  authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN || appletConfig.authDomain || '').trim(),
  appId: (env.VITE_FIREBASE_APP_ID || appletConfig.appId || '').trim(),
  firestoreDatabaseId:
    (env.VITE_FIREBASE_DATABASE_ID || appletConfig.firestoreDatabaseId || '').trim() || undefined,
  storageBucket: (appletConfig.storageBucket || '').trim() || undefined,
  messagingSenderId: (appletConfig.messagingSenderId || '').trim() || undefined,
};

export const firebaseEnabled = Boolean(
  resolvedFirebaseConfig.projectId &&
    resolvedFirebaseConfig.apiKey &&
    resolvedFirebaseConfig.appId &&
    resolvedFirebaseConfig.authDomain,
);
