import {
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { BuiltPlaylist, SavedPlaylist } from './types';
import { storeDelete, storeQueryByUserId, storeSet } from './storageFallback';

function normalizeDate(val: unknown): string {
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function savePlaylist(
  userId: string,
  playlist: BuiltPlaylist
): Promise<SavedPlaylist> {
  const id = `pl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const saved: SavedPlaylist = {
    id,
    userId,
    title: playlist.title,
    mood: playlist.mood,
    genres: playlist.genres,
    tracks: playlist.tracks,
    source: playlist.source,
    investedArtists: playlist.investedArtists,
    createdAt: new Date().toISOString(),
  };

  storeSet('savedPlaylists', id, saved);
  if (isFirebaseConfigured) {
    try {
      await setDoc(doc(db, 'savedPlaylists', id), {
        ...saved,
        createdAt: serverTimestamp(),
      });
    } catch (e) {
      console.warn('Firestore savePlaylist warning:', e);
    }
  }
  return saved;
}

export async function getSavedPlaylists(userId: string): Promise<SavedPlaylist[]> {
  const local = storeQueryByUserId<SavedPlaylist>('savedPlaylists', userId);
  if (isFirebaseConfigured) {
    try {
      const q = query(collection(db, 'savedPlaylists'), where('userId', '==', userId));
      const snap = await getDocs(q);
      const remote: SavedPlaylist[] = [];
      snap.forEach((d) => {
        const raw = d.data();
        const data: SavedPlaylist = {
          ...(raw as SavedPlaylist),
          id: d.id,
          createdAt: normalizeDate(raw.createdAt),
        };
        storeSet('savedPlaylists', data.id, data);
        remote.push(data);
      });
      if (remote.length > 0) {
        return remote.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
    } catch (e) {
      console.warn('Firestore getSavedPlaylists warning:', e);
    }
  }
  return local.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function deleteSavedPlaylist(userId: string, playlistId: string): Promise<void> {
  storeDelete('savedPlaylists', playlistId);
  if (isFirebaseConfigured) {
    try {
      await deleteDoc(doc(db, 'savedPlaylists', playlistId));
    } catch (e) {
      console.warn('Firestore deleteSavedPlaylist warning:', e);
    }
  }
}
