import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  signInWithPopup, 
  signOut as firebaseSignOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import type { User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, googleProvider, db, isFirebaseConfigured } from '../config/firebase';
import type { UserProfile, UserPrivacySettings } from '../types/habit';
import { DEFAULT_PRIVACY_SETTINGS } from '../types/habit';
import { friendsService } from '../services/friendsService';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  isFirebaseMode: boolean;
  loginWithGoogle: () => Promise<void>;
  loginAsGuest: () => void;
  logout: () => Promise<void>;
  updateUserProfile: (updates: Partial<UserProfile>) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const GUEST_STORAGE_KEY = 'habitflow_guest_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Sync user profile from Firestore or localStorage
  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
        if (firebaseUser) {
          try {
            const userRef = doc(db!, 'users', firebaseUser.uid);
            const userSnap = await getDoc(userRef);

            const googlePhotoURL = firebaseUser.photoURL || firebaseUser.providerData?.[0]?.photoURL || null;
            const googleDisplayName = firebaseUser.displayName || firebaseUser.providerData?.[0]?.displayName || 'Habit Explorer';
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
            }
          } catch (err) {
            console.error('Error fetching Firestore user profile:', err);
            const fallbackPhoto = firebaseUser.photoURL || firebaseUser.providerData?.[0]?.photoURL || null;
            const fallbackName = firebaseUser.displayName || firebaseUser.providerData?.[0]?.displayName || 'Habit Explorer';
            const fallbackEmail = firebaseUser.email || firebaseUser.providerData?.[0]?.email || null;
            setUser({
              uid: firebaseUser.uid,
              email: fallbackEmail,
              displayName: fallbackName,
              photoURL: fallbackPhoto,
              customPhotoURL: null,
              googlePhotoURL: fallbackPhoto,
              privacy: { ...DEFAULT_PRIVACY_SETTINGS },
              themePreference: 'system',
              weekStartsOn: 1,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              createdAt: new Date().toISOString(),
              isGuest: false,
            });
          }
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
        setLoading(false);
      });

      return () => unsubscribe();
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
  }, []);

  const loginWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      throw new Error(
        'Firebase Google Authentication is not configured yet. Please configure your .env credentials or use Demo Guest Login to explore immediately!'
      );
    }

    try {
      setLoading(true);
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      setLoading(false);
      console.error('Google Sign In Error:', error);
      throw error;
    }
  };

  const loginAsGuest = () => {
    const guestProfile: UserProfile = {
      uid: 'guest_user_demo',
      email: 'demo@habitflow.app',
      displayName: 'Alex Morgan',
      photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
      customPhotoURL: null,
      googlePhotoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
      privacy: { ...DEFAULT_PRIVACY_SETTINGS },
      themePreference: 'system',
      weekStartsOn: 1,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
      createdAt: new Date().toISOString(),
      isGuest: true,
    };
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(guestProfile));
    setUser(guestProfile);
  };

  const logout = async () => {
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
