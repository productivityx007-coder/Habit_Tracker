import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  signInWithRedirect,
  getRedirectResult,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import type { Auth, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, googleProvider, db, isFirebaseConfigured } from '../config/firebase';
import type { UserProfile, UserPrivacySettings } from '../types/habit';
import { DEFAULT_PRIVACY_SETTINGS } from '../types/habit';
import { friendsService } from '../services/friendsService';
import {
  type GoogleLoginMode,
  type GoogleLoginOutcome,
  GUEST_STORAGE_KEY,
  clearRedirectPending,
  clearRedirectState,
  createGuestUserProfile,
  formatFirebaseAuthError,
  isUserCancelledAuthError,
  markRedirectFailed,
  markRedirectPending,
  peekRedirectPending,
  performGoogleLoginFlow,
} from '../utils/authUtils';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  isFirebaseMode: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithGoogle: (mode?: GoogleLoginMode) => Promise<GoogleLoginOutcome>;
  loginAsGuest: () => void;
  logout: () => Promise<void>;
  updateUserProfile: (updates: Partial<UserProfile>) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

type RedirectResolution =
  | { status: 'success'; user: FirebaseUser }
  | { status: 'none'; hadPendingRedirect: boolean }
  | { status: 'error'; error: unknown; hadPendingRedirect: boolean };

let cachedRedirectAuth: Auth | null = null;
let cachedRedirectPromise: Promise<RedirectResolution> | null = null;

function resetRedirectResolutionCache(): void {
  cachedRedirectAuth = null;
  cachedRedirectPromise = null;
}

function resolveInitialRedirectOnce(authInstance: Auth): Promise<RedirectResolution> {
  if (cachedRedirectAuth === authInstance && cachedRedirectPromise) {
    return cachedRedirectPromise;
  }

  const hadPendingRedirect = peekRedirectPending() !== null;
  cachedRedirectAuth = authInstance;

  cachedRedirectPromise = (async (): Promise<RedirectResolution> => {
    try {
      const result = await getRedirectResult(authInstance);
      clearRedirectPending();
      if (result?.user) {
        return { status: 'success', user: result.user };
      }
      return { status: 'none', hadPendingRedirect };
    } catch (error) {
      clearRedirectPending();
      return { status: 'error', error, hadPendingRedirect };
    }
  })();

  return cachedRedirectPromise;
}

function buildFallbackProfile(firebaseUser: FirebaseUser): UserProfile {
  const fallbackPhoto = firebaseUser.photoURL || firebaseUser.providerData?.[0]?.photoURL || null;
  const fallbackName = firebaseUser.displayName || firebaseUser.providerData?.[0]?.displayName || 'Habit Explorer';
  const fallbackEmail = firebaseUser.email || firebaseUser.providerData?.[0]?.email || null;
  return {
    uid: firebaseUser.uid,
    email: fallbackEmail,
    displayName: fallbackName,
    photoURL: fallbackPhoto,
    customPhotoURL: null,
    googlePhotoURL: fallbackPhoto,
    privacy: { ...DEFAULT_PRIVACY_SETTINGS },
    themePreference: 'system',
    weekStartsOn: 1,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    createdAt: new Date().toISOString(),
    isGuest: false,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const authInFlightRef = useRef<boolean>(false);
  const redirectResetTimerRef = useRef<number | null>(null);
  const profileSyncMapRef = useRef<Map<string, Promise<UserProfile>>>(new Map());

  const clearRedirectResetTimer = useCallback(() => {
    if (redirectResetTimerRef.current !== null) {
      window.clearTimeout(redirectResetTimerRef.current);
      redirectResetTimerRef.current = null;
    }
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const syncFirebaseUserProfile = useCallback(async (firebaseUser: FirebaseUser): Promise<UserProfile> => {
    const existingSync = profileSyncMapRef.current.get(firebaseUser.uid);
    if (existingSync) {
      return existingSync;
    }

    const syncPromise = (async (): Promise<UserProfile> => {
      try {
        const userRef = doc(db!, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userRef);

        const googlePhotoURL = firebaseUser.photoURL || firebaseUser.providerData?.[0]?.photoURL || null;
        const googleDisplayName =
          firebaseUser.displayName || firebaseUser.providerData?.[0]?.displayName || 'Habit Explorer';
        const googleEmail = firebaseUser.email || firebaseUser.providerData?.[0]?.email || null;

        if (userSnap.exists()) {
          const existingData = userSnap.data() as UserProfile;
          // Preserve user-edited displayName, only fallback to Google displayName
          const resolvedDisplayName = existingData.displayName || googleDisplayName;
          // Custom photo takes precedence; fallback to Google photo or existing photo
          const customPhotoURL = existingData.customPhotoURL || null;
          const resolvedPhotoURL = customPhotoURL || googlePhotoURL || existingData.photoURL || null;

          // Ensure private defaults for any missing privacy fields
          const privacy: UserPrivacySettings = {
            ...DEFAULT_PRIVACY_SETTINGS,
            ...(existingData.privacy || {}),
          };

          const updatedProfile: UserProfile = {
            ...existingData,
            displayName: resolvedDisplayName,
            photoURL: resolvedPhotoURL,
            customPhotoURL: customPhotoURL,
            googlePhotoURL: googlePhotoURL || existingData.googlePhotoURL || null,
            email: googleEmail || existingData.email,
            privacy,
          };

          // Sync Google profile updates without overwriting custom user fields
          const updatesToSync: Partial<UserProfile> = {};
          if (googlePhotoURL && existingData.googlePhotoURL !== googlePhotoURL) {
            updatesToSync.googlePhotoURL = googlePhotoURL;
            if (!customPhotoURL) {
              updatesToSync.photoURL = googlePhotoURL;
            }
          }
          if (!existingData.privacy) {
            updatesToSync.privacy = DEFAULT_PRIVACY_SETTINGS;
          }
          if (Object.keys(updatesToSync).length > 0) {
            setDoc(userRef, updatesToSync, { merge: true }).catch(console.error);
          }

          setUser(updatedProfile);
          return updatedProfile;
        } else {
          // New User: Defaults strictly PRIVATE
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            email: googleEmail,
            displayName: googleDisplayName,
            photoURL: googlePhotoURL,
            customPhotoURL: null,
            googlePhotoURL: googlePhotoURL,
            privacy: { ...DEFAULT_PRIVACY_SETTINGS },
            themePreference: 'system',
            weekStartsOn: 1, // Monday default
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
            createdAt: new Date().toISOString(),
            isGuest: false,
          };
          await setDoc(userRef, newProfile);
          setUser(newProfile);
          return newProfile;
        }
      } catch (err) {
        console.error('Error fetching Firestore user profile:', err);
        const fallback = buildFallbackProfile(firebaseUser);
        setUser(fallback);
        return fallback;
      } finally {
        profileSyncMapRef.current.delete(firebaseUser.uid);
      }
    })();

    profileSyncMapRef.current.set(firebaseUser.uid, syncPromise);
    return syncPromise;
  }, []);

  // Reset in-flight guard when returning via browser back/forward cache or tab focus
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        clearRedirectResetTimer();
        authInFlightRef.current = false;
        clearRedirectPending();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      clearRedirectResetTimer();
    };
  }, [clearRedirectResetTimer]);

  // Sync user profile from Firestore / handle redirect result / localStorage
  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      let isMounted = true;
      let authObserverSettled = false;
      let redirectCheckSettled = false;

      const maybeFinishInitialLoad = () => {
        if (isMounted && authObserverSettled && redirectCheckSettled) {
          setLoading(false);
        }
      };

      resolveInitialRedirectOnce(auth)
        .then(async (outcome) => {
          if (!isMounted) return;

          if (outcome.status === 'success') {
            clearRedirectState();
            setAuthError(null);
            await syncFirebaseUserProfile(outcome.user);
          } else if (outcome.status === 'error') {
            if (!isUserCancelledAuthError(outcome.error)) {
              markRedirectFailed();
              setAuthError(formatFirebaseAuthError(outcome.error));
            }
          } else if (outcome.status === 'none' && outcome.hadPendingRedirect && !auth?.currentUser) {
            markRedirectFailed();
            setAuthError(formatFirebaseAuthError(null, { redirectFailedThirdPartyStorage: true }));
          }
        })
        .catch((err) => {
          console.error('Unexpected redirect resolution failure:', err);
        })
        .finally(() => {
          redirectCheckSettled = true;
          maybeFinishInitialLoad();
        });

      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
        if (!isMounted) return;

        if (firebaseUser) {
          clearRedirectState();
          setAuthError(null);
          await syncFirebaseUserProfile(firebaseUser);
        } else {
          const savedGuest = localStorage.getItem(GUEST_STORAGE_KEY);
          if (savedGuest) {
            try {
              const parsed = JSON.parse(savedGuest);
              // Ensure privacy defaults on guest load
              parsed.privacy = { ...DEFAULT_PRIVACY_SETTINGS, ...(parsed.privacy || {}) };
              setUser(parsed);
            } catch {
              setUser(null);
            }
          } else {
            setUser(null);
          }
        }

        authObserverSettled = true;
        maybeFinishInitialLoad();
      });

      return () => {
        isMounted = false;
        unsubscribe();
      };
    } else {
      const savedGuest = localStorage.getItem(GUEST_STORAGE_KEY);
      if (savedGuest) {
        try {
          const parsed = JSON.parse(savedGuest);
          parsed.privacy = { ...DEFAULT_PRIVACY_SETTINGS, ...(parsed.privacy || {}) };
          setUser(parsed);
        } catch {
          setUser(null);
        }
      }
      setLoading(false);
    }
  }, [syncFirebaseUserProfile]);

  const loginWithGoogle = async (mode: GoogleLoginMode = 'redirect'): Promise<GoogleLoginOutcome> => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      throw new Error(
        'Firebase Google Authentication is not configured yet. Please configure your .env credentials or use Demo Guest Login to explore immediately!'
      );
    }

    const firebaseAuth = auth;
    const provider = googleProvider;

    try {
      const outcome = await performGoogleLoginFlow({
        auth: firebaseAuth,
        googleProvider: provider,
        mode,
        isInFlight: () => authInFlightRef.current,
        setInFlight: (active) => {
          authInFlightRef.current = active;
          clearRedirectResetTimer();
          if (active && typeof window !== 'undefined') {
            redirectResetTimerRef.current = window.setTimeout(() => {
              authInFlightRef.current = false;
              redirectResetTimerRef.current = null;
            }, 10000);
          }
        },
        signInWithRedirect,
        onBeforeRedirect: (source) => {
          markRedirectPending(source);
          resetRedirectResolutionCache();
        },
        onRedirectError: () => {
          clearRedirectPending();
        },
      });

      if (outcome !== 'redirecting') {
        clearRedirectResetTimer();
        authInFlightRef.current = false;
      }
      return outcome;
    } catch (error: unknown) {
      clearRedirectResetTimer();
      authInFlightRef.current = false;
      const message = error instanceof Error ? error.message : formatFirebaseAuthError(error);
      setAuthError(message);
      console.error('Google Redirect Sign In Error:', error);
      throw new Error(message);
    }
  };

  const loginAsGuest = () => {
    clearRedirectResetTimer();
    authInFlightRef.current = false;
    clearRedirectState();
    setAuthError(null);
    const guestProfile = createGuestUserProfile();
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(guestProfile));
    setUser(guestProfile);
  };

  const logout = async () => {
    clearRedirectResetTimer();
    authInFlightRef.current = false;
    clearRedirectState();
    resetRedirectResolutionCache();
    setAuthError(null);
    if (isFirebaseConfigured && auth && user && !user.isGuest) {
      await firebaseSignOut(auth);
    }
    localStorage.removeItem(GUEST_STORAGE_KEY);
    setUser(null);
  };

  const updateUserProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return;

    // Properly merge nested privacy object if provided
    const mergedPrivacy = updates.privacy
      ? { ...(user.privacy || DEFAULT_PRIVACY_SETTINGS), ...updates.privacy }
      : user.privacy;

    // Recompute effective photoURL if customPhotoURL is explicitly modified
    let effectivePhotoURL = user.photoURL;
    if ('customPhotoURL' in updates) {
      effectivePhotoURL = updates.customPhotoURL || user.googlePhotoURL || null;
    }

    const finalUpdates: Partial<UserProfile> = {
      ...updates,
      ...(updates.privacy ? { privacy: mergedPrivacy } : {}),
      ...('customPhotoURL' in updates ? { photoURL: effectivePhotoURL } : {}),
    };

    const updated: UserProfile = {
      ...user,
      ...finalUpdates,
    };
    setUser(updated);

    if (isFirebaseConfigured && db && !user.isGuest) {
      try {
        const userRef = doc(db, 'users', user.uid);
        await setDoc(userRef, finalUpdates, { merge: true });
      } catch (err) {
        console.error('Failed to update Firestore profile:', err);
        throw err;
      }
    } else {
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(updated));
    }

    // Sync public profile directory for social discovery
    friendsService.syncPublicProfile(updated).catch((err) => {
      console.warn('Failed to sync public profile:', err);
    });
  };

  const deleteAccount = async () => {
    if (!user) return;
    localStorage.removeItem(`habitflow_habits_${user.uid}`);
    localStorage.removeItem(`habitflow_completions_${user.uid}`);
    localStorage.removeItem(GUEST_STORAGE_KEY);
    await logout();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isFirebaseMode: isFirebaseConfigured,
        authError,
        clearAuthError,
        loginWithGoogle,
        loginAsGuest,
        logout,
        updateUserProfile,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
