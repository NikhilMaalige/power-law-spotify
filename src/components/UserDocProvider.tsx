'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { createUserDoc, getUserDoc } from '@/lib/firestore';
import { UserProfile } from '@/lib/types';

interface UserDocContextValue {
  user: ReturnType<typeof useUser>['user'];
  profile: UserProfile | null;
  loading: boolean;
  isSignedIn: boolean;
  updateCoinsLocally: (newCoins: number) => void;
  refreshProfile: () => Promise<void>;
}

const UserDocContext = createContext<UserDocContextValue | null>(null);

export function UserDocProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoaded, isSignedIn } = useUser();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const syncUser = useCallback(async () => {
    if (!isLoaded) return;
    if (!isSignedIn || !user) {
      setProfile(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      let userDoc = await getUserDoc(user.id);
      if (!userDoc) {
        const primaryEmail = user.primaryEmailAddress?.emailAddress || 'user@example.com';
        const fullName = user.fullName || user.username || primaryEmail.split('@')[0];
        userDoc = await createUserDoc(user.id, primaryEmail, fullName);
      }
      setProfile(userDoc);
    } catch (err) {
      console.error('Error syncing user profile:', err);
      setProfile({
        id: user.id,
        email: user.primaryEmailAddress?.emailAddress || '',
        name: user.fullName || 'Collector',
        coins: 1000,
        createdAt: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  }, [user, isLoaded, isSignedIn]);

  useEffect(() => {
    syncUser();
  }, [syncUser]);

  const updateCoinsLocally = useCallback((newCoins: number) => {
    setProfile((prev) => (prev ? { ...prev, coins: newCoins } : null));
  }, []);

  return (
    <UserDocContext.Provider
      value={{
        user,
        profile,
        loading: loading || !isLoaded,
        isSignedIn: Boolean(isSignedIn),
        updateCoinsLocally,
        refreshProfile: syncUser,
      }}
    >
      {children}
    </UserDocContext.Provider>
  );
}

export function useUserDoc() {
  const ctx = useContext(UserDocContext);
  if (!ctx) {
    throw new Error('useUserDoc must be used inside UserDocProvider');
  }
  return ctx;
}
