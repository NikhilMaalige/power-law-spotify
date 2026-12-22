import {
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  updateDoc,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { updateUserCoins } from './firestore';
import { recordTransaction } from './transactions';
import { Investment } from './types';
import { storeDelete, storeGet, storeQueryByUserId, storeSet } from './storageFallback';

export interface BuyResult {
  investment: Investment;
  newCoins: number;
  totalCost: number;
}

export interface SellResult {
  newCoins: number;
  proceeds: number;
  profit: number;
}

function investmentId(userId: string, artistId: string) {
  return `${userId}_${artistId}`;
}

async function getInvestmentById(id: string): Promise<Investment | null> {
  if (isFirebaseConfigured) {
    try {
      const snap = await getDoc(doc(db, 'investments', id));
      if (snap.exists()) {
        const data = snap.data() as Investment;
        storeSet('investments', id, data);
        return data;
      }
    } catch {
      // fall through
    }
  }
  return storeGet<Investment>('investments', id);
}

export async function buyShares(
  userId: string,
  artist: { id: string; name: string; imageUrl?: string; price: number },
  shares: number,
  currentCoins: number
): Promise<BuyResult> {
  if (shares < 1) throw new Error('Share count must be at least 1');
  const price = artist.price;
  const totalCost = Math.round(price * shares * 100) / 100;
  if (totalCost > currentCoins) throw new Error('Insufficient coins');

  const id = investmentId(userId, artist.id);
  const existing = await getInvestmentById(id);

  const investment: Investment = existing
    ? {
        ...existing,
        shares: existing.shares + shares,
        purchasePrice:
          Math.round(
            ((existing.purchasePrice * existing.shares + price * shares) /
              (existing.shares + shares)) *
              100
          ) / 100,
        imageUrl: artist.imageUrl || existing.imageUrl,
        artistName: artist.name,
      }
    : {
        id,
        userId,
        artistId: artist.id,
        artistName: artist.name,
        imageUrl: artist.imageUrl,
        shares,
        purchasePrice: price,
        createdAt: new Date().toISOString(),
      };

  storeSet('investments', id, investment);
  if (isFirebaseConfigured) {
    try {
      await setDoc(
        doc(db, 'investments', id),
        { ...investment, updatedAt: serverTimestamp() },
        { merge: true }
      );
    } catch (e) {
      console.warn('Firestore buyShares warning:', e);
    }
  }

  const newCoins = Math.round((currentCoins - totalCost) * 100) / 100;
  await updateUserCoins(userId, newCoins);

  await recordTransaction({
    userId,
    artistId: artist.id,
    artistName: artist.name,
    type: 'buy',
    shares,
    pricePerShare: price,
    total: totalCost,
  });

  return { investment, newCoins, totalCost };
}

export async function sellShares(
  userId: string,
  investmentIdToSell: string,
  sharesToSell: number,
  currentPrice: number,
  currentCoins: number
): Promise<SellResult> {
  const investment = await getInvestmentById(investmentIdToSell);
  if (!investment || investment.userId !== userId) {
    throw new Error('Investment not found');
  }
  if (sharesToSell < 1 || sharesToSell > investment.shares) {
    throw new Error('Invalid share amount');
  }

  const proceeds = Math.round(currentPrice * sharesToSell * 100) / 100;
  const costBasis = Math.round(investment.purchasePrice * sharesToSell * 100) / 100;
  const profit = Math.round((proceeds - costBasis) * 100) / 100;
  const newCoins = Math.round((currentCoins + proceeds) * 100) / 100;

  if (sharesToSell === investment.shares) {
    storeDelete('investments', investmentIdToSell);
    if (isFirebaseConfigured) {
      try {
        await deleteDoc(doc(db, 'investments', investmentIdToSell));
      } catch (e) {
        console.warn('Firestore sellShares delete warning:', e);
      }
    }
  } else {
    const updated: Investment = {
      ...investment,
      shares: investment.shares - sharesToSell,
    };
    storeSet('investments', investmentIdToSell, updated);
    if (isFirebaseConfigured) {
      try {
        await updateDoc(doc(db, 'investments', investmentIdToSell), {
          shares: updated.shares,
          updatedAt: serverTimestamp(),
        });
      } catch (e) {
        console.warn('Firestore sellShares update warning:', e);
      }
    }
  }

  await updateUserCoins(userId, newCoins);
  await recordTransaction({
    userId,
    artistId: investment.artistId,
    artistName: investment.artistName,
    type: 'sell',
    shares: sharesToSell,
    pricePerShare: currentPrice,
    total: proceeds,
  });

  return { newCoins, proceeds, profit };
}

export async function getInvestments(userId: string): Promise<Investment[]> {
  const local = storeQueryByUserId<Investment>('investments', userId);
  if (isFirebaseConfigured) {
    try {
      const q = query(collection(db, 'investments'), where('userId', '==', userId));
      const snap = await getDocs(q);
      const remote: Investment[] = [];
      snap.forEach((d) => {
        const data = d.data() as Investment;
        storeSet('investments', data.id || d.id, data);
        remote.push(data);
      });
      if (remote.length > 0) return remote;
    } catch (e) {
      console.warn('Firestore getInvestments warning:', e);
    }
  }
  return local;
}
