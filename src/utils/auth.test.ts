import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Auth, GoogleAuthProvider } from 'firebase/auth';
import { DEFAULT_PRIVACY_SETTINGS } from '../types/habit';
import * as authUtils from './authUtils';
import {
  REDIRECT_PENDING_KEY,
  createGuestUserProfile,
  formatFirebaseAuthError,
  markRedirectPending,
  peekRedirectPending,
  clearRedirectPending,
  clearRedirectState,
  hasRedirectFailedInSession,
  performGoogleLoginFlow,
  resolveRedirectOutcome,
  type GoogleRedirectSignInDeps,
} from './authUtils';

const fakeAuth = {} as Auth;
const fakeProvider = {} as GoogleAuthProvider;

function createMockSessionStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('Google Authentication Flow (Redirect Only)', () => {
  beforeEach(() => {
    const mockStorage = createMockSessionStorage();
    vi.stubGlobal('window', { sessionStorage: mockStorage });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('1. Google login always calls signInWithRedirect()', async () => {
    const signInWithRedirect = vi.fn().mockResolvedValue(undefined);
    const onBeforeRedirect = vi.fn((source) => markRedirectPending(source));
    let inFlight = false;

    const outcome = await performGoogleLoginFlow({
      auth: fakeAuth,
      googleProvider: fakeProvider,
      mode: 'auto',
      isInFlight: () => inFlight,
      setInFlight: (active) => {
        inFlight = active;
      },
      signInWithRedirect,
      onBeforeRedirect,
      onRedirectError: vi.fn(),
    });

    expect(outcome).toBe('redirecting');
    expect(signInWithRedirect).toHaveBeenCalledTimes(1);
    expect(signInWithRedirect).toHaveBeenCalledWith(fakeAuth, fakeProvider);
    expect(onBeforeRedirect).toHaveBeenCalledWith('manual');
    expect(peekRedirectPending()).not.toBeNull();
    expect(inFlight).toBe(true);
  });

  it('2. Google login never calls signInWithPopup() and removes popup decision logic', async () => {
    const signInWithPopup = vi.fn();
    const signInWithRedirect = vi.fn().mockResolvedValue(undefined);

    const outcomeAuto = await performGoogleLoginFlow({
      auth: fakeAuth,
      googleProvider: fakeProvider,
      mode: 'auto',
      signInWithPopup,
      signInWithRedirect,
      onBeforeRedirect: vi.fn(),
      onRedirectError: vi.fn(),
    } as unknown as GoogleRedirectSignInDeps);

    const outcomeRedirect = await performGoogleLoginFlow({
      auth: fakeAuth,
      googleProvider: fakeProvider,
      mode: 'redirect',
      signInWithPopup,
      signInWithRedirect,
      onBeforeRedirect: vi.fn(),
      onRedirectError: vi.fn(),
    } as unknown as GoogleRedirectSignInDeps);

    expect(outcomeAuto).toBe('redirecting');
    expect(outcomeRedirect).toBe('redirecting');
    expect(signInWithPopup).not.toHaveBeenCalled();
    expect(signInWithRedirect).toHaveBeenCalledTimes(2);
    expect((authUtils as Record<string, unknown>).shouldPreferRedirectAuth).toBeUndefined();
    expect((authUtils as Record<string, unknown>).isPopupBlockedError).toBeUndefined();
  });

  it('3. Redirect initiation returns redirecting and ignores duplicate simultaneous clicks', async () => {
    const signInWithRedirect = vi.fn().mockResolvedValue(undefined);
    let inFlight = false;

    const firstOutcome = await performGoogleLoginFlow({
      auth: fakeAuth,
      googleProvider: fakeProvider,
      mode: 'redirect',
      isInFlight: () => inFlight,
      setInFlight: (active) => {
        inFlight = active;
      },
      signInWithRedirect,
      onBeforeRedirect: (source) => markRedirectPending(source),
      onRedirectError: vi.fn(),
    });

    // Duplicate click while redirect is already in flight
    const secondOutcome = await performGoogleLoginFlow({
      auth: fakeAuth,
      googleProvider: fakeProvider,
      mode: 'redirect',
      isInFlight: () => inFlight,
      setInFlight: (active) => {
        inFlight = active;
      },
      signInWithRedirect,
      onBeforeRedirect: vi.fn(),
      onRedirectError: vi.fn(),
    });

    expect(firstOutcome).toBe('redirecting');
    expect(secondOutcome).toBe('cancelled');
    expect(signInWithRedirect).toHaveBeenCalledTimes(1);
  });

  it('4. Redirect errors are formatted and propagated cleanly', async () => {
    expect(formatFirebaseAuthError({ code: 'auth/unauthorized-domain' })).toMatch(
      /Authorized domains/i
    );
    expect(formatFirebaseAuthError({ code: 'auth/network-request-failed' })).toMatch(
      /Network error/i
    );
    expect(formatFirebaseAuthError({ code: 'auth/operation-not-allowed' })).toMatch(/disabled/i);

    let inFlight = false;
    await expect(
      performGoogleLoginFlow({
        auth: fakeAuth,
        googleProvider: fakeProvider,
        mode: 'redirect',
        isInFlight: () => inFlight,
        setInFlight: (active) => {
          inFlight = active;
        },
        signInWithRedirect: vi.fn().mockRejectedValue({ code: 'auth/unauthorized-domain' }),
        onBeforeRedirect: (source) => markRedirectPending(source),
        onRedirectError: () => clearRedirectPending(),
      })
    ).rejects.toThrow(/Authorized domains/i);

    expect(inFlight).toBe(false);
  });

  it('5. Pending redirect state is cleared correctly when redirect initiation fails', async () => {
    const signInWithRedirect = vi
      .fn()
      .mockRejectedValue({ code: 'auth/network-request-failed' });
    let inFlight = false;

    await expect(
      performGoogleLoginFlow({
        auth: fakeAuth,
        googleProvider: fakeProvider,
        mode: 'redirect',
        isInFlight: () => inFlight,
        setInFlight: (active) => {
          inFlight = active;
        },
        signInWithRedirect,
        onBeforeRedirect: (source) => markRedirectPending(source),
        onRedirectError: () => clearRedirectPending(),
      })
    ).rejects.toThrow(/Network error/i);

    expect(window.sessionStorage.getItem(REDIRECT_PENDING_KEY)).toBeNull();
    expect(peekRedirectPending()).toBeNull();
    expect(inFlight).toBe(false);
  });

  it('6. Successful redirect results restore the user and clear pending/failed flags', async () => {
    const fakeUser = { uid: 'redirect_user_1', email: 'habit@example.com' };
    const onUserSignedIn = vi.fn().mockResolvedValue(undefined);
    markRedirectPending('redirect');

    const res = await resolveRedirectOutcome({
      hadPendingRedirect: true,
      getRedirectResult: vi.fn().mockResolvedValue({ user: fakeUser }),
      getCurrentUser: () => fakeUser,
      clearPending: () => clearRedirectPending(),
      clearAllRedirectState: () => clearRedirectState(),
      markFailed: vi.fn(),
      onUserSignedIn,
    });

    expect(res).toEqual({ status: 'signed-in', errorMessage: null });
    expect(onUserSignedIn).toHaveBeenCalledTimes(1);
    expect(onUserSignedIn).toHaveBeenCalledWith(fakeUser);
    expect(peekRedirectPending()).toBeNull();
    expect(hasRedirectFailedInSession()).toBe(false);
  });

  it('7. Missing redirect results on normal page loads do not trigger errors or authenticate a user', async () => {
    const onUserSignedIn = vi.fn();

    const normalBoot = await resolveRedirectOutcome({
      hadPendingRedirect: false,
      getRedirectResult: vi.fn().mockResolvedValue(null),
      getCurrentUser: () => null,
      clearPending: () => clearRedirectPending(),
      clearAllRedirectState: () => clearRedirectState(),
      markFailed: vi.fn(),
      onUserSignedIn,
    });

    expect(normalBoot).toEqual({ status: 'none', errorMessage: null });
    expect(onUserSignedIn).not.toHaveBeenCalled();

    // Returning after redirect initiation with null user flags blocked cross-site storage clearly
    const blockedReturn = await resolveRedirectOutcome({
      hadPendingRedirect: true,
      getRedirectResult: vi.fn().mockResolvedValue(null),
      getCurrentUser: () => null,
      clearPending: () => clearRedirectPending(),
      clearAllRedirectState: () => clearRedirectState(),
      markFailed: vi.fn(),
      onUserSignedIn,
    });

    expect(blockedReturn.status).toBe('storage-blocked');
    expect(blockedReturn.errorMessage).toMatch(/cross-site storage/i);
    expect(onUserSignedIn).not.toHaveBeenCalled();
  });

  it('8. Guest demo login profile creation remains intact with strict private defaults', () => {
    const guest = createGuestUserProfile();

    expect(guest.uid).toBe('guest_user_demo');
    expect(guest.isGuest).toBe(true);
    expect(guest.email).toBe('demo@habitflow.app');
    expect(guest.privacy).toEqual(DEFAULT_PRIVACY_SETTINGS);
  });
});
