import {
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { TrackedArtist } from './types';
import { storeDelete, storeGet, storeQueryByUserId, storeSet } from './storageFallback';

function trackId(userId: string, artistId: string) {
  return `${userId}_${artistId}`;
}

function normalizeDate(val: unknown): string {
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function trackArtist(
  userId: string,
  artist: {
    id: string;
    name: string;
    imageUrl?: string;
    discoveryScore?: number;
    price?: number;
    percentChange?: number;
    badgeLabel?: string;
  }
): Promise<TrackedArtist> {
  const id = trackId(userId, artist.id);
  const tracked: TrackedArtist = {
    id,
    userId,
    artistId: artist.id,
    artistName: artist.name,
    imageUrl: artist.imageUrl,
    discoveryScore: artist.discoveryScore,
    price: artist.price,
    percentChange: artist.percentChange,
    badgeLabel: artist.badgeLabel,
    trackedAt: new Date().toISOString(),
  };

  storeSet('trackedArtists', id, tracked);
  if (isFirebaseConfigured) {
    try {
      await setDoc(
        doc(db, 'trackedArtists', id),
        { ...tracked, trackedAt: serverTimestamp() },
        { merge: true }
      );
    } catch (e) {
      console.warn('Firestore trackArtist warning:', e);
    }
  }
  return tracked;
}

export async function untrackArtist(userId: string, artistId: string): Promise<void> {
  const id = trackId(userId, artistId);
  storeDelete('trackedArtists', id);
  if (isFirebaseConfigured) {
    try {
      await deleteDoc(doc(db, 'trackedArtists', id));
    } catch (e) {
      console.warn('Firestore untrackArtist warning:', e);
    }
  }
}

export async function getTrackedArtists(userId: string): Promise<TrackedArtist[]> {
  const local = storeQueryByUserId<TrackedArtist>('trackedArtists', userId);
  if (isFirebaseConfigured) {
    try {
      const q = query(collection(db, 'trackedArtists'), where('userId', '==', userId));
      const snap = await getDocs(q);
      const remote: TrackedArtist[] = [];
      snap.forEach((d) => {
        const raw = d.data();
        const data: TrackedArtist = {
          ...(raw as TrackedArtist),
          id: raw.id || d.id,
          trackedAt: normalizeDate(raw.trackedAt),
        };
        storeSet('trackedArtists', data.id, data);
        remote.push(data);
      });
      if (remote.length > 0) {
        return remote.sort(
          (a, b) => new Date(b.trackedAt).getTime() - new Date(a.trackedAt).getTime()
        );
      }
    } catch (e) {
      console.warn('Firestore getTrackedArtists warning:', e);
    }
  }
  return local.sort(
    (a, b) => new Date(b.trackedAt).getTime() - new Date(a.trackedAt).getTime()
  );
}

export async function isArtistTracked(userId: string, artistId: string): Promise<boolean> {
  const id = trackId(userId, artistId);
  if (storeGet('trackedArtists', id)) return true;
  if (isFirebaseConfigured) {
    try {
      const snap = await getDoc(doc(db, 'trackedArtists', id));
      return snap.exists();
    } catch {
      return false;
    }
  }
  return false;
}
