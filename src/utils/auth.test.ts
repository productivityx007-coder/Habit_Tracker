import { describe, it, expect, vi } from 'vitest';
import type { Auth, GoogleAuthProvider } from 'firebase/auth';
import {
  shouldPreferRedirectAuth,
  isPopupBlockedError,
  isUserCancelledAuthError,
  formatFirebaseAuthError,
  performGoogleLoginFlow,
  resolveRedirectOutcome,
} from './authUtils';

const fakeAuth = {} as Auth;
const fakeProvider = {} as GoogleAuthProvider;

describe('Google Authentication Flow & Popup Fallback', () => {
  it('prefers popup on desktop browsers and redirect on mobile/PWA/WebViews', () => {
    expect(
      shouldPreferRedirectAuth(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36',
        0,
        false
      )
    ).toBe(false);

    expect(
      shouldPreferRedirectAuth(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
        5,
        false
      )
    ).toBe(true);

    expect(
      shouldPreferRedirectAuth(
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36',
        5,
        false
      )
    ).toBe(true);

    // iPadOS Safari reporting desktop Macintosh UA with touchpoints
    expect(
      shouldPreferRedirectAuth(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15',
        5,
        false
      )
    ).toBe(true);

    // Installed PWA standalone window
    expect(
      shouldPreferRedirectAuth(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0',
        0,
        true
      )
    ).toBe(true);
  });

  it('completes Google login directly via popup on desktop when allowed', async () => {
    const fakeUser = { uid: 'user_123', email: 'alex@example.com' };
    const signInWithPopup = vi.fn().mockResolvedValue({ user: fakeUser });
    const signInWithRedirect = vi.fn();
    const onPopupSuccess = vi.fn().mockResolvedValue(undefined);
    const onBeforeRedirect = vi.fn();

    const outcome = await performGoogleLoginFlow({
      auth: fakeAuth,
      googleProvider: fakeProvider,
      mode: 'auto',
      preferRedirect: false,
      redirectFailedInSession: false,
      signInWithPopup,
      signInWithRedirect,
      onPopupSuccess,
      onBeforeRedirect,
      onRedirectError: vi.fn(),
    });

    expect(outcome).toBe('signed-in');
    expect(signInWithPopup).toHaveBeenCalledTimes(1);
    expect(signInWithPopup).toHaveBeenCalledWith(fakeAuth, fakeProvider);
    expect(onPopupSuccess).toHaveBeenCalledWith(fakeUser);
    expect(signInWithRedirect).not.toHaveBeenCalled();
    expect(onBeforeRedirect).not.toHaveBeenCalled();
  });

  it('falls back to redirect when auth/popup-blocked occurs on desktop', async () => {
    const popupBlockedErr = { code: 'auth/popup-blocked', message: 'Firebase: Error (auth/popup-blocked).' };
    expect(isPopupBlockedError(popupBlockedErr)).toBe(true);

    const signInWithPopup = vi.fn().mockRejectedValue(popupBlockedErr);
    const signInWithRedirect = vi.fn().mockResolvedValue(undefined);
    const onBeforeRedirect = vi.fn();

    const outcome = await performGoogleLoginFlow({
      auth: fakeAuth,
      googleProvider: fakeProvider,
      mode: 'auto',
      preferRedirect: false,
      redirectFailedInSession: false,
      signInWithPopup,
      signInWithRedirect,
      onPopupSuccess: vi.fn(),
      onBeforeRedirect,
      onRedirectError: vi.fn(),
    });

    expect(outcome).toBe('redirecting');
    expect(signInWithPopup).toHaveBeenCalledTimes(1);
    expect(onBeforeRedirect).toHaveBeenCalledWith('popup-blocked');
    expect(signInWithRedirect).toHaveBeenCalledWith(fakeAuth, fakeProvider);
  });

  it('prevents redirect loops when popup is blocked after a failed redirect in the same session', async () => {
    const popupBlockedErr = { code: 'auth/popup-blocked' };
    const signInWithPopup = vi.fn().mockRejectedValue(popupBlockedErr);
    const signInWithRedirect = vi.fn();

    await expect(
      performGoogleLoginFlow({
        auth: fakeAuth,
        googleProvider: fakeProvider,
        mode: 'auto',
        preferRedirect: true, // mobile prefers redirect, but prior redirect failed -> tries popup directly instead of looping!
        redirectFailedInSession: true,
        signInWithPopup,
        signInWithRedirect,
        onPopupSuccess: vi.fn(),
        onBeforeRedirect: vi.fn(),
        onRedirectError: vi.fn(),
      })
    ).rejects.toThrow(/blocked cross-site storage/i);

    expect(signInWithPopup).toHaveBeenCalledTimes(1);
    expect(signInWithRedirect).not.toHaveBeenCalled();
  });

  it('returns cancelled cleanly when user closes the popup without triggering redirect or error', async () => {
    const closedErr = { code: 'auth/popup-closed-by-user' };
    const dupErr = { code: 'auth/cancelled-popup-request' };
    expect(isUserCancelledAuthError(closedErr)).toBe(true);
    expect(isUserCancelledAuthError(dupErr)).toBe(true);

    const signInWithRedirect = vi.fn();
    const outcome = await performGoogleLoginFlow({
      auth: fakeAuth,
      googleProvider: fakeProvider,
      mode: 'auto',
      preferRedirect: false,
      redirectFailedInSession: false,
      signInWithPopup: vi.fn().mockRejectedValue(closedErr),
      signInWithRedirect,
      onPopupSuccess: vi.fn(),
      onBeforeRedirect: vi.fn(),
      onRedirectError: vi.fn(),
    });

    expect(outcome).toBe('cancelled');
    expect(signInWithRedirect).not.toHaveBeenCalled();
  });

  it('prefers redirect authentication immediately on mobile browsers when no prior failure exists', async () => {
    const signInWithPopup = vi.fn();
    const signInWithRedirect = vi.fn().mockResolvedValue(undefined);
    const onBeforeRedirect = vi.fn();

    const outcome = await performGoogleLoginFlow({
      auth: fakeAuth,
      googleProvider: fakeProvider,
      mode: 'auto',
      preferRedirect: true,
      redirectFailedInSession: false,
      signInWithPopup,
      signInWithRedirect,
      onPopupSuccess: vi.fn(),
      onBeforeRedirect,
      onRedirectError: vi.fn(),
    });

    expect(outcome).toBe('redirecting');
    expect(signInWithPopup).not.toHaveBeenCalled();
    expect(onBeforeRedirect).toHaveBeenCalledWith('mobile');
    expect(signInWithRedirect).toHaveBeenCalledWith(fakeAuth, fakeProvider);
  });

  it('handles returning from a successful redirect sign-in without errors', async () => {
    const fakeUser = { uid: 'redirect_user_1' };
    const onUserSignedIn = vi.fn().mockResolvedValue(undefined);
    const clearPending = vi.fn();
    const clearAllRedirectState = vi.fn();
    const markFailed = vi.fn();

    const res = await resolveRedirectOutcome({
      hadPendingRedirect: true,
      getRedirectResult: vi.fn().mockResolvedValue({ user: fakeUser }),
      getCurrentUser: () => fakeUser,
      clearPending,
      clearAllRedirectState,
      markFailed,
      onUserSignedIn,
    });

    expect(res).toEqual({ status: 'signed-in', errorMessage: null });
    expect(clearPending).toHaveBeenCalledTimes(1);
    expect(clearAllRedirectState).toHaveBeenCalledTimes(1);
    expect(onUserSignedIn).toHaveBeenCalledWith(fakeUser);
    expect(markFailed).not.toHaveBeenCalled();
  });

  it('detects third-party storage blocking when redirect returns null without an active user', async () => {
    const clearPending = vi.fn();
    const markFailed = vi.fn();

    const res = await resolveRedirectOutcome({
      hadPendingRedirect: true,
      getRedirectResult: vi.fn().mockResolvedValue(null),
      getCurrentUser: () => null,
      clearPending,
      clearAllRedirectState: vi.fn(),
      markFailed,
      onUserSignedIn: vi.fn(),
    });

    expect(res.status).toBe('storage-blocked');
    expect(res.errorMessage).toMatch(/cross-site storage/i);
    expect(clearPending).toHaveBeenCalledTimes(1);
    expect(markFailed).toHaveBeenCalledTimes(1);
  });

  it('formats unauthorized-domain and other auth errors clearly', () => {
    expect(formatFirebaseAuthError({ code: 'auth/unauthorized-domain' })).toMatch(
      /Authorized domains/i
    );
    expect(formatFirebaseAuthError({ code: 'auth/network-request-failed' })).toMatch(/Network error/i);
  });
});
