import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { CachedArtist, UserProfile } from './types';
import { storeGet, storeSet } from './storageFallback';

export async function getUserDoc(userId: string): Promise<UserProfile | null> {
  if (isFirebaseConfigured) {
    try {
      const snap = await getDoc(doc(db, 'users', userId));
      if (snap.exists()) {
        const profile = { id: snap.id, ...snap.data() } as UserProfile;
        storeSet('users', userId, profile);
        return profile;
      }
    } catch (error) {
      console.warn('Firestore getUserDoc error (using local fallback):', error);
    }
  }
  return storeGet<UserProfile>('users', userId);
}

export async function createUserDoc(
  userId: string,
  email: string,
  name?: string
): Promise<UserProfile> {
  const newUser: UserProfile = {
    id: userId,
    email,
    name: name || email.split('@')[0],
    coins: 1000,
    createdAt: new Date().toISOString(),
  };

  storeSet('users', userId, newUser);

  if (isFirebaseConfigured) {
    try {
      await setDoc(
        doc(db, 'users', userId),
        { ...newUser, createdAt: serverTimestamp() },
        { merge: true }
      );
    } catch (error) {
      console.warn('Firestore createUserDoc warning (local fallback active):', error);
    }
  }

  return newUser;
}

export async function updateUserCoins(userId: string, newCoins: number): Promise<void> {
  const existing = storeGet<UserProfile>('users', userId);
  if (existing) {
    storeSet('users', userId, { ...existing, coins: newCoins });
  }

  if (isFirebaseConfigured) {
    try {
      await updateDoc(doc(db, 'users', userId), {
        coins: newCoins,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.warn('Firestore updateUserCoins warning:', error);
    }
  }
}

export async function getCachedArtist(artistId: string): Promise<CachedArtist | null> {
  if (isFirebaseConfigured) {
    try {
      const snap = await getDoc(doc(db, 'cachedArtists', artistId));
      if (snap.exists()) {
        const data = snap.data() as CachedArtist;
        storeSet('cachedArtists', artistId, data);
        return data;
      }
    } catch {
      // fall through
    }
  }
  return storeGet<CachedArtist>('cachedArtists', artistId);
}

export async function cacheArtist(artistData: CachedArtist): Promise<void> {
  storeSet('cachedArtists', artistData.id, artistData);
  if (isFirebaseConfigured) {
    try {
      await setDoc(doc(db, 'cachedArtists', artistData.id), artistData, { merge: true });
    } catch (error) {
      console.warn('Firestore cacheArtist warning:', error);
    }
  }
}
