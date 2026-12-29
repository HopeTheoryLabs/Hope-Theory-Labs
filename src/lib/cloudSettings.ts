// These are public client identifiers. Never place server credentials in VITE_*.
export const firebaseEnabled = Boolean(
  import.meta.env.VITE_FIREBASE_PROJECT_ID &&
  import.meta.env.VITE_FIREBASE_API_KEY &&
  import.meta.env.VITE_FIREBASE_APP_ID &&
  import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
);
