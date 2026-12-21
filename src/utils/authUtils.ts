import type { Auth, GoogleAuthProvider } from 'firebase/auth';
import type { UserProfile } from '../types/habit';
import { DEFAULT_PRIVACY_SETTINGS } from '../types/habit';

export type GoogleLoginOutcome = 'redirecting' | 'cancelled';

export type GoogleLoginMode = 'auto' | 'redirect';

export interface RedirectPendingState {
  startedAt: number;
  source: 'redirect' | 'manual';
}

export const REDIRECT_PENDING_KEY = 'habitflow_auth_redirect_pending';
export const REDIRECT_FAILED_KEY = 'habitflow_auth_redirect_failed';
export const GUEST_STORAGE_KEY = 'habitflow_guest_user';
const REDIRECT_PENDING_TTL_MS = 5 * 60 * 1000;

export function getFirebaseErrorCode(error: unknown): string | null {
  if (!error || typeof error !== 'object') return null;
  const maybeCode = (error as { code?: unknown }).code;
  return typeof maybeCode === 'string' ? maybeCode : null;
}

export function isUserCancelledAuthError(error: unknown): boolean {
  const code = getFirebaseErrorCode(error);
  return code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request';
}

export function formatFirebaseAuthError(
  error: unknown,
  options?: { redirectFailedThirdPartyStorage?: boolean }
): string {
  if (options?.redirectFailedThirdPartyStorage) {
    return 'Google redirect sign-in could not complete because your browser blocked cross-site storage or cookies. Allow site storage for this domain and try again.';
  }

  const code = getFirebaseErrorCode(error);

  switch (code) {
    case 'auth/popup-blocked':
    case 'auth/web-storage-unsupported':
      return 'Browser storage or cookies are restricted. Allow site storage for authentication to complete and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was cancelled before completion.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Google Sign-In. Add this hostname under Firebase Console > Authentication > Settings > Authorized domains.';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is currently disabled for this Firebase project.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Google Sign-In. Check your internet connection and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with the same email using a different sign-in method.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Google sign-in could not be completed. Please try again.';
  }
}

function getSessionStorageSafe(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.sessionStorage ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

export function markRedirectPending(
  source: RedirectPendingState['source'] = 'redirect',
  now = Date.now()
): void {
  const storage = getSessionStorageSafe();
  if (!storage) return;
  try {
    const payload: RedirectPendingState = { startedAt: now, source };
    storage.setItem(REDIRECT_PENDING_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function peekRedirectPending(now = Date.now()): RedirectPendingState | null {
  const storage = getSessionStorageSafe();
  if (!storage) return null;
  try {
    const raw = storage.getItem(REDIRECT_PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RedirectPendingState>;
    if (typeof parsed.startedAt !== 'number' || now - parsed.startedAt > REDIRECT_PENDING_TTL_MS) {
      storage.removeItem(REDIRECT_PENDING_KEY);
      return null;
    }
    return {
      startedAt: parsed.startedAt,
      source: parsed.source === 'manual' ? 'manual' : 'redirect',
    };
  } catch {
    return null;
  }
}

export function clearRedirectPending(): void {
  const storage = getSessionStorageSafe();
  if (!storage) return;
  try {
    storage.removeItem(REDIRECT_PENDING_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function markRedirectFailed(): void {
  const storage = getSessionStorageSafe();
  if (!storage) return;
  try {
    storage.setItem(REDIRECT_FAILED_KEY, '1');
  } catch {
    // Ignore storage access errors
  }
}

export function hasRedirectFailedInSession(): boolean {
  const storage = getSessionStorageSafe();
  if (!storage) return false;
  try {
    return storage.getItem(REDIRECT_FAILED_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearRedirectState(): void {
  const storage = getSessionStorageSafe();
  if (!storage) return;
  try {
    storage.removeItem(REDIRECT_PENDING_KEY);
    storage.removeItem(REDIRECT_FAILED_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export interface GoogleRedirectSignInDeps {
  auth: Auth;
  googleProvider: GoogleAuthProvider;
  mode?: GoogleLoginMode;
  isInFlight?: () => boolean;
  setInFlight?: (active: boolean) => void;
  signInWithRedirect: (auth: Auth, provider: GoogleAuthProvider) => Promise<never | void>;
  onBeforeRedirect: (source: RedirectPendingState['source']) => void;
  onRedirectError: () => void;
}

/**
 * Initiates redirect-only Google authentication synchronously from the click call stack.
 * Always calls signInWithRedirect and never uses popup authentication or pre-redirect awaits.
 */
export async function performGoogleLoginFlow(
  deps: GoogleRedirectSignInDeps
): Promise<GoogleLoginOutcome> {
  const {
    auth,
    googleProvider,
    mode = 'redirect',
    isInFlight,
    setInFlight,
    signInWithRedirect,
    onBeforeRedirect,
    onRedirectError,
  } = deps;

  if (isInFlight?.()) {
    return 'cancelled';
  }

  setInFlight?.(true);
  const source: RedirectPendingState['source'] = mode === 'redirect' ? 'redirect' : 'manual';
  onBeforeRedirect(source);

  try {
    await signInWithRedirect(auth, googleProvider);
    return 'redirecting';
  } catch (error) {
    onRedirectError();
    setInFlight?.(false);
    if (isUserCancelledAuthError(error)) {
      return 'cancelled';
    }
    throw new Error(formatFirebaseAuthError(error));
  }
}

export async function resolveRedirectOutcome<TUser, TCredential extends { user: TUser }>(params: {
  hadPendingRedirect: boolean;
  getRedirectResult: () => Promise<TCredential | null>;
  getCurrentUser: () => TUser | null;
  clearPending: () => void;
  clearAllRedirectState: () => void;
  markFailed: () => void;
  onUserSignedIn: (user: TUser) => Promise<void>;
}): Promise<{
  status: 'signed-in' | 'none' | 'storage-blocked' | 'error';
  errorMessage: string | null;
}> {
  const {
    hadPendingRedirect,
    getRedirectResult,
    getCurrentUser,
    clearPending,
    clearAllRedirectState,
    markFailed,
    onUserSignedIn,
  } = params;

  try {
    const result = await getRedirectResult();
    clearPending();

    if (result?.user) {
      clearAllRedirectState();
      await onUserSignedIn(result.user);
      return { status: 'signed-in', errorMessage: null };
    }

    if (hadPendingRedirect && !getCurrentUser()) {
      markFailed();
      return {
        status: 'storage-blocked',
        errorMessage: formatFirebaseAuthError(null, { redirectFailedThirdPartyStorage: true }),
      };
    }

    return { status: 'none', errorMessage: null };
  } catch (error) {
    clearPending();
    if (isUserCancelledAuthError(error)) {
      return { status: 'none', errorMessage: null };
    }
    markFailed();
    return {
      status: 'error',
      errorMessage: formatFirebaseAuthError(error),
    };
  }
}

export function createGuestUserProfile(): UserProfile {
  return {
    uid: 'guest_user_demo',
    email: 'demo@habitflow.app',
    displayName: 'Alex Morgan',
    photoURL:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    customPhotoURL: null,
    googlePhotoURL:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    privacy: { ...DEFAULT_PRIVACY_SETTINGS },
    themePreference: 'system',
    weekStartsOn: 1,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
    createdAt: new Date().toISOString(),
    isGuest: true,
  };
}
