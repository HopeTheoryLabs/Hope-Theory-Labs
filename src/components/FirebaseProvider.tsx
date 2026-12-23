import {
  Component,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';

const ADMIN_EMAIL = 'hopetheorylabs@gmail.com';

function isAdminEmailLocal(email?: string | null, emailVerified?: boolean | null): boolean {
  return Boolean(email && emailVerified && email.toLowerCase() === ADMIN_EMAIL);
}

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signingIn: boolean;
  authError: string | null;
  activateFirebaseAuth: () => void;
  signInClient: () => Promise<User | null>;
  signInAdmin: () => Promise<boolean>;
  signInGoogleDrive: () => Promise<{ ok: boolean; accessToken: string | null; uid: string | null }>;
  signOutAdmin: () => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

class FirestoreErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown) {
    const raw = error instanceof Error ? error.message : String(error);
    return { hasError: true, message: raw };
  }

  componentDidCatch(error: unknown) {
    console.error('[FirebaseErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary-shell" role="alert">
          <div className="error-boundary-card">
            <p className="eyebrow">Hope Theory Labs</p>
            <h1>Something interrupted the workspace.</h1>
            <p>
              Please reload the page to restore your session. If this happened during an admin
              action, verify your signed-in Google account has studio admin permission.
            </p>
            <div className="error-boundary-actions">
              <button
                type="button"
                className="primary-cta"
                onClick={() => window.location.reload()}
              >
                Reload page
              </button>
              <a href="/" className="error-boundary-home-link">
                Return home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authActive, setAuthActive] = useState(false);
  const unsubRef = useRef<(() => void) | null>(null);

  const activateFirebaseAuth = useCallback(() => {
    setAuthActive(true);
  }, []);

  useEffect(() => {
    if (!authActive) return;
    let cancelled = false;

    void (async () => {
      try {
        const [{ onAuthStateChanged }, firebaseMod, pickerMod] = await Promise.all([
          import('firebase/auth'),
          import('../lib/firebase'),
          import('../lib/googlePicker'),
        ]);
        if (cancelled) return;
        void firebaseMod.testFirestoreConnection();
        unsubRef.current?.();
        unsubRef.current = onAuthStateChanged(firebaseMod.auth, (nextUser) => {
          if (cancelled) return;
          if (!nextUser) {
            pickerMod.clearInMemoryDriveToken();
          }
          setUser(nextUser);
          setAuthReady(true);
        });
      } catch {
        if (!cancelled) {
          setAuthReady(true);
        }
      }
    })();

    return () => {
      cancelled = true;
      unsubRef.current?.();
      unsubRef.current = null;
    };
  }, [authActive]);

  const isAdmin = isAdminEmailLocal(user?.email, user?.emailVerified);

  const signInClient = useCallback(async () => {
    setAuthActive(true);
    setSigningIn(true);
    setAuthError(null);
    try {
      const [{ signInWithPopup }, firebaseMod] = await Promise.all([
        import('firebase/auth'),
        import('../lib/firebase'),
      ]);
      const result = await signInWithPopup(firebaseMod.auth, firebaseMod.googleProvider);
      const signedUser = result.user;
      setUser(signedUser);
      setAuthReady(true);
      return signedUser;
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthError('Google sign-in could not complete right now. Please try again.');
      }
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signInAdmin = useCallback(async () => {
    setAuthActive(true);
    setSigningIn(true);
    setAuthError(null);
    try {
      const [{ signInWithPopup, signOut }, firebaseMod, pickerMod] = await Promise.all([
        import('firebase/auth'),
        import('../lib/firebase'),
        import('../lib/googlePicker'),
      ]);
      const result = await signInWithPopup(firebaseMod.auth, firebaseMod.googleProvider);
      const signedUser = result.user;
      if (!firebaseMod.isAdminEmail(signedUser.email, signedUser.emailVerified)) {
        await signOut(firebaseMod.auth);
        pickerMod.clearInMemoryDriveToken();
        setAuthError(
          'Signed-in Google account is not authorized as a Hope Theory Labs studio admin.',
        );
        return false;
      }
      setUser(signedUser);
      setAuthReady(true);
      return true;
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthError('Google sign-in could not complete right now. Please try again.');
      }
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signInGoogleDrive = useCallback(async () => {
    setAuthActive(true);
    setSigningIn(true);
    setAuthError(null);
    try {
      const pickerMod = await import('../lib/googlePicker');
      const { user: signedUser, accessToken } = await pickerMod.signInForGoogleDrive();
      setUser(signedUser);
      setAuthReady(true);
      return { ok: true, accessToken, uid: signedUser.uid };
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthError('Google Drive sign-in could not complete right now. Please try again.');
      }
      return { ok: false, accessToken: null, uid: null };
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    const [{ signOut }, firebaseMod, pickerMod] = await Promise.all([
      import('firebase/auth'),
      import('../lib/firebase'),
      import('../lib/googlePicker'),
    ]);
    pickerMod.clearInMemoryDriveToken();
    await signOut(firebaseMod.auth);
    setUser(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const contextValue = useMemo<FirebaseContextValue>(
    () => ({
      user,
      authReady,
      isAdmin,
      signingIn,
      authError,
      activateFirebaseAuth,
      signInClient,
      signInAdmin,
      signInGoogleDrive,
      signOutAdmin: signOutUser,
      signOutUser,
      clearAuthError,
    }),
    [
      user,
      authReady,
      isAdmin,
      signingIn,
      authError,
      activateFirebaseAuth,
      signInClient,
      signInAdmin,
      signInGoogleDrive,
      signOutUser,
      clearAuthError,
    ],
  );

  return (
    <FirestoreErrorBoundary>
      <FirebaseContext.Provider value={contextValue}>{children}</FirebaseContext.Provider>
    </FirestoreErrorBoundary>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFirebaseAuth(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) throw new Error('useFirebaseAuth must be used inside <FirebaseProvider>');
  return ctx;
}
