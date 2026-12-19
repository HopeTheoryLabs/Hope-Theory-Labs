import { GoogleAuthProvider, signInWithPopup, type User } from 'firebase/auth';
import {
  deduplicatePickedFiles,
  sanitizePickedDriveFile,
  type PickedDriveFile,
} from '../utils/driveAttachments';
import { auth, googleDriveProvider } from './firebase';

const GAPI_SCRIPT_URL = 'https://apis.google.com/js/api.js';

interface GooglePickerDocument {
  id?: string;
  name?: string;
  mimeType?: string;
  url?: string;
  sizeBytes?: number;
}

interface GooglePickerCallbackData {
  action?: string;
  docs?: GooglePickerDocument[];
}

interface GooglePickerInstance {
  setVisible: (visible: boolean) => void;
}

interface GooglePickerDocsView {
  setIncludeFolders: (include: boolean) => GooglePickerDocsView;
  setSelectFolderEnabled: (enabled: boolean) => GooglePickerDocsView;
}

interface GooglePickerBuilder {
  addView: (view: unknown) => GooglePickerBuilder;
  enableFeature: (feature: string) => GooglePickerBuilder;
  setOAuthToken: (token: string) => GooglePickerBuilder;
  setOrigin: (origin: string) => GooglePickerBuilder;
  setCallback: (cb: (data: GooglePickerCallbackData) => void) => GooglePickerBuilder;
  build: () => GooglePickerInstance;
}

interface GooglePickerNamespace {
  Action: {
    PICKED: string;
    CANCEL: string;
    ERROR?: string;
  };
  Feature: {
    MULTISELECT_ENABLED: string;
  };
  ViewId: {
    DOCS: string;
  };
  DocsView: new (viewId?: string) => GooglePickerDocsView;
  DocsUploadView: new () => unknown;
  PickerBuilder: new () => GooglePickerBuilder;
}

declare global {
  interface Window {
    gapi?: {
      load: (
        apiName: string,
        options: {
          callback: () => void;
          onerror?: () => void;
          timeout?: number;
          ontimeout?: () => void;
        },
      ) => void;
    };
    google?: {
      picker?: GooglePickerNamespace;
    };
  }
}

// Strictly in-memory OAuth access token cache (never persisted to localStorage/sessionStorage).
let cachedDriveAccessToken: string | null = null;
let cachedDriveTokenUid: string | null = null;
let pickerLoadPromise: Promise<void> | null = null;

export function getInMemoryDriveToken(uid?: string | null): string | null {
  if (!cachedDriveAccessToken) return null;
  if (uid && cachedDriveTokenUid && cachedDriveTokenUid !== uid) {
    return null;
  }
  return cachedDriveAccessToken;
}

export function setInMemoryDriveToken(token: string | null, uid?: string | null): void {
  cachedDriveAccessToken = token && token.trim() ? token.trim() : null;
  cachedDriveTokenUid = cachedDriveAccessToken && uid ? uid : null;
}

export function clearInMemoryDriveToken(): void {
  cachedDriveAccessToken = null;
  cachedDriveTokenUid = null;
}

export async function signInForGoogleDrive(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  const result = await signInWithPopup(auth, googleDriveProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken ?? null;
  setInMemoryDriveToken(accessToken, result.user.uid);
  return { user: result.user, accessToken };
}

function loadGapiScript(): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Google Picker is only available in the browser.'));
  }

  if (window.gapi) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GAPI_SCRIPT_URL}"]`,
    );
    if (existing) {
      if (window.gapi) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Could not load Google API script.')),
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GAPI_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load Google API script.'));
    document.head.appendChild(script);
  });
}

export function loadGooglePickerApi(): Promise<void> {
  if (typeof window !== 'undefined' && window.google?.picker?.PickerBuilder) {
    return Promise.resolve();
  }

  if (!pickerLoadPromise) {
    pickerLoadPromise = loadGapiScript()
      .then(
        () =>
          new Promise<void>((resolve, reject) => {
            if (!window.gapi) {
              reject(new Error('Google API client failed to initialize.'));
              return;
            }
            window.gapi.load('picker', {
              callback: () => {
                if (window.google?.picker?.PickerBuilder) {
                  resolve();
                } else {
                  reject(new Error('Google Picker library failed to initialize.'));
                }
              },
              onerror: () => reject(new Error('Failed to load Google Picker.')),
              timeout: 12000,
              ontimeout: () => reject(new Error('Timed out loading Google Picker.')),
            });
          }),
      )
      .catch((err) => {
        pickerLoadPromise = null;
        throw err;
      });
  }

  return pickerLoadPromise;
}

export async function openGoogleDrivePicker(accessToken: string): Promise<PickedDriveFile[]> {
  if (!accessToken.trim()) {
    throw new Error('AUTH_TOKEN_REQUIRED');
  }

  await loadGooglePickerApi();

  const pickerNs = window.google?.picker;
  if (!pickerNs?.PickerBuilder) {
    throw new Error('Google Picker is not available right now.');
  }

  const pickerOrigin =
    window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0
      ? window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1]
      : window.location.origin;

  return new Promise<PickedDriveFile[]>((resolve, reject) => {
    try {
      const docsView = new pickerNs.DocsView(pickerNs.ViewId.DOCS)
        .setIncludeFolders(true)
        .setSelectFolderEnabled(false);

      const picker = new pickerNs.PickerBuilder()
        .addView(docsView)
        .addView(new pickerNs.DocsUploadView())
        .enableFeature(pickerNs.Feature.MULTISELECT_ENABLED)
        .setOAuthToken(accessToken)
        .setOrigin(pickerOrigin)
        .setCallback((data: GooglePickerCallbackData) => {
          if (data.action === pickerNs.Action.PICKED) {
            const rawDocs = Array.isArray(data.docs) ? data.docs : [];
            const sanitized = rawDocs
              .map((doc) => sanitizePickedDriveFile(doc))
              .filter((item): item is PickedDriveFile => item !== null);
            resolve(deduplicatePickedFiles(sanitized));
            return;
          }
          if (data.action === pickerNs.Action.CANCEL) {
            resolve([]);
            return;
          }
          if (pickerNs.Action.ERROR && data.action === pickerNs.Action.ERROR) {
            clearInMemoryDriveToken();
            reject(new Error('AUTH_TOKEN_EXPIRED'));
          }
        })
        .build();

      picker.setVisible(true);
    } catch (err) {
      reject(err instanceof Error ? err : new Error('Could not open Google Picker.'));
    }
  });
}
