import type { Auth, GoogleAuthProvider } from 'firebase/auth';

export type GoogleLoginOutcome = 'signed-in' | 'redirecting' | 'cancelled';

export type GoogleLoginMode = 'auto' | 'popup' | 'redirect';

export interface RedirectPendingState {
  startedAt: number;
  source: 'mobile' | 'popup-blocked' | 'manual';
}

export const REDIRECT_PENDING_KEY = 'habitflow_auth_redirect_pending';
export const REDIRECT_FAILED_KEY = 'habitflow_auth_redirect_failed';
const REDIRECT_PENDING_TTL_MS = 5 * 60 * 1000;

const MOBILE_UA_REGEX = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;
const IN_APP_WEBVIEW_REGEX = /FBAN|FBAV|Instagram|Line\/|MicroMessenger|\bwv\b/i;

/**
 * Determines whether redirect-based OAuth should be preferred over a popup
 * (mobile browsers, iPadOS Safari, in-app WebViews, or standalone PWAs).
 */
export function shouldPreferRedirectAuth(
  userAgent?: string,
  maxTouchPoints?: number,
  isStandalone?: boolean
): boolean {
  const ua =
    userAgent !== undefined
      ? userAgent
      : typeof navigator !== 'undefined'
        ? navigator.userAgent || ''
        : '';

  const touchPoints =
    maxTouchPoints !== undefined
      ? maxTouchPoints
      : typeof navigator !== 'undefined'
        ? navigator.maxTouchPoints || 0
        : 0;

  const standalone =
    isStandalone !== undefined
      ? isStandalone
      : typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(display-mode: standalone)').matches;

  if (standalone) {
    return true;
  }

  if (MOBILE_UA_REGEX.test(ua) || IN_APP_WEBVIEW_REGEX.test(ua)) {
    return true;
  }

  // iPadOS Safari often reports a desktop Macintosh UA with multi-touch support
  if (/Macintosh/i.test(ua) && touchPoints > 1) {
    return true;
  }

  return false;
}

export function getFirebaseErrorCode(error: unknown): string | null {
  if (!error || typeof error !== 'object') return null;
  const maybeCode = (error as { code?: unknown }).code;
  return typeof maybeCode === 'string' ? maybeCode : null;
}

export function isPopupBlockedError(error: unknown): boolean {
  return getFirebaseErrorCode(error) === 'auth/popup-blocked';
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
    return 'Google redirect sign-in could not complete because your browser blocked cross-site storage. Try popup sign-in instead, or ensure Firebase Auth is configured for your domain.';
  }

  const code = getFirebaseErrorCode(error);

  switch (code) {
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was cancelled before completion.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Google Sign-In. Add this hostname under Firebase Console > Authentication > Settings > Authorized domains.';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is currently disabled for this Firebase project.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Google Sign-In. Check your internet connection and try again.';
    case 'auth/web-storage-unsupported':
      return 'Browser storage is disabled or unsupported. Enable cookies/site storage for authentication to work.';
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

export function markRedirectPending(source: RedirectPendingState['source'], now = Date.now()): void {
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
      source: parsed.source || 'manual',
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

export interface GoogleSignInDeps<TCredential extends { user: TUser }, TUser> {
  auth: Auth;
  googleProvider: GoogleAuthProvider;
  mode: GoogleLoginMode;
  preferRedirect: boolean;
  redirectFailedInSession: boolean;
  signInWithPopup: (auth: Auth, provider: GoogleAuthProvider) => Promise<TCredential>;
  signInWithRedirect: (auth: Auth, provider: GoogleAuthProvider) => Promise<never | void>;
  onPopupSuccess: (user: TUser) => Promise<void>;
  onBeforeRedirect: (source: RedirectPendingState['source']) => void;
  onRedirectError: () => void;
}

/**
 * Coordinates Google popup vs. redirect authentication synchronously from the click call stack.
 * Zero awaits happen before signInWithPopup/signInWithRedirect so browser user activation is preserved.
 */
export async function performGoogleLoginFlow<TUser, TCredential extends { user: TUser }>(
  deps: GoogleSignInDeps<TCredential, TUser>
): Promise<GoogleLoginOutcome> {
  const {
    auth,
    googleProvider,
    mode,
    preferRedirect,
    redirectFailedInSession,
    signInWithPopup,
    signInWithRedirect,
    onPopupSuccess,
    onBeforeRedirect,
    onRedirectError,
  } = deps;

  const useRedirect =
    mode === 'redirect' || (mode === 'auto' && preferRedirect && !redirectFailedInSession);

  if (useRedirect) {
    const source: RedirectPendingState['source'] = mode === 'redirect' ? 'manual' : 'mobile';
    onBeforeRedirect(source);
    try {
      await signInWithRedirect(auth, googleProvider);
      return 'redirecting';
    } catch (error) {
      onRedirectError();
      throw new Error(formatFirebaseAuthError(error));
    }
  }

  try {
    const credential = await signInWithPopup(auth, googleProvider);
    await onPopupSuccess(credential.user);
    return 'signed-in';
  } catch (error: unknown) {
    if (isUserCancelledAuthError(error)) {
      return 'cancelled';
    }

    if (isPopupBlockedError(error)) {
      if (mode !== 'popup' && !redirectFailedInSession) {
        onBeforeRedirect('popup-blocked');
        try {
          await signInWithRedirect(auth, googleProvider);
          return 'redirecting';
        } catch (redirectError) {
          onRedirectError();
          throw new Error(formatFirebaseAuthError(redirectError));
        }
      }

      throw new Error(
        formatFirebaseAuthError(error, {
          redirectFailedThirdPartyStorage: redirectFailedInSession,
        })
      );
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
