import {
  Component,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, isAdminEmail, testFirestoreConnection } from '../lib/firebase';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signingIn: boolean;
  authError: string | null;
  signInAdmin: () => Promise<boolean>;
  signOutAdmin: () => Promise<void>;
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
            <button
              type="button"
              className="btn-primary"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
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

  useEffect(() => {
    void testFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const isAdmin = isAdminEmail(user?.email, user?.emailVerified);

  const signInAdmin = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const signedUser = result.user;
      if (!isAdminEmail(signedUser.email, signedUser.emailVerified)) {
        await signOut(auth);
        setAuthError(
          'Signed-in Google account is not authorized as a Hope Theory Labs studio admin.',
        );
        return false;
      }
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

  const signOutAdmin = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const contextValue = useMemo<FirebaseContextValue>(
    () => ({
      user,
      authReady,
      isAdmin,
      signingIn,
      authError,
      signInAdmin,
      signOutAdmin,
      clearAuthError,
    }),
    [user, authReady, isAdmin, signingIn, authError, signInAdmin, signOutAdmin, clearAuthError],
  );

  return (
    <FirestoreErrorBoundary>
      <FirebaseContext.Provider value={contextValue}>{children}</FirebaseContext.Provider>
    </FirestoreErrorBoundary>
  );
}

export function useFirebaseAuth(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) throw new Error('useFirebaseAuth must be used inside <FirebaseProvider>');
  return ctx;
}
