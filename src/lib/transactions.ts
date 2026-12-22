import {
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { Transaction } from './types';
import { storeQueryByUserId, storeSet } from './storageFallback';

function normalizeDate(val: unknown): string {
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function recordTransaction(
  input: Omit<Transaction, 'id' | 'createdAt'>
): Promise<Transaction> {
  const id = `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const tx: Transaction = {
    ...input,
    id,
    createdAt: new Date().toISOString(),
  };

  storeSet('transactions', id, tx);
  if (isFirebaseConfigured) {
    try {
      await setDoc(doc(db, 'transactions', id), {
        ...tx,
        createdAt: serverTimestamp(),
      });
    } catch (e) {
      console.warn('Firestore recordTransaction warning:', e);
    }
  }
  return tx;
}

export async function getTransactions(userId: string): Promise<Transaction[]> {
  const local = storeQueryByUserId<Transaction>('transactions', userId);
  if (isFirebaseConfigured) {
    try {
      const q = query(collection(db, 'transactions'), where('userId', '==', userId));
      const snap = await getDocs(q);
      const remote: Transaction[] = [];
      snap.forEach((d) => {
        const raw = d.data();
        const data: Transaction = {
          ...(raw as Transaction),
          id: d.id,
          createdAt: normalizeDate(raw.createdAt),
        };
        storeSet('transactions', data.id, data);
        remote.push(data);
      });
      if (remote.length > 0) {
        return remote.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
    } catch (e) {
      console.warn('Firestore getTransactions warning:', e);
    }
  }
  return local.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
