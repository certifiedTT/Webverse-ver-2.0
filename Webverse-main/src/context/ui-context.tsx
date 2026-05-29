'use client';

import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';
import { useLocalStorage } from 'usehooks-ts';
import { useUser, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/definitions';


interface UIContextType {
  isSignInDialogOpen: boolean;
  openSignInDialog: () => void;
  closeSignInDialog: () => void;

  isPremiumDialogOpen: boolean;
  openPremiumDialog: () => void;
  closePremiumDialog: () => void;

  offlineMangaIds: string[];
  addOfflineManga: (mangaId: string) => void;
  removeOfflineManga: (mangaId: string) => void;
  isMangaOffline: (mangaId: string) => boolean;

  spendableCoins: number;
  setSpendableCoins: React.Dispatch<React.SetStateAction<number>>;
  isRechargeSheetOpen: boolean;
  openRechargeSheet: () => void;
  closeRechargeSheet: () => void;
}

const UIContext = createContext<UIContextType | undefined>(undefined);

export function UIProvider({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'user_profiles', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  const [isSignInDialogOpen, setIsSignInDialogOpen] = useState(false);
  const [isPremiumDialogOpen, setIsPremiumDialogOpen] = useState(false);
  const [offlineMangaIds, setOfflineMangaIds] = useLocalStorage<string[]>('offlineMangaIds', []);
  const [spendableCoins, setSpendableCoins] = useState(0);
  const [isRechargeSheetOpen, setIsRechargeSheetOpen] = useState(false);
  
  useEffect(() => {
    if (userProfile?.coins !== undefined) {
      setSpendableCoins(userProfile.coins);
    } else if (!user) {
      setSpendableCoins(0);
    }
  }, [userProfile, user]);

  const openSignInDialog = () => setIsSignInDialogOpen(true);
  const closeSignInDialog = () => setIsSignInDialogOpen(false);
  
  const openPremiumDialog = () => setIsPremiumDialogOpen(true);
  const closePremiumDialog = () => setIsPremiumDialogOpen(false);

  const addOfflineManga = useCallback((mangaId: string) => {
    setOfflineMangaIds(prev => [...new Set([...prev, mangaId])]);
  }, [setOfflineMangaIds]);

  const removeOfflineManga = useCallback((mangaId: string) => {
    setOfflineMangaIds(prev => prev.filter(id => id !== mangaId));
  }, [setOfflineMangaIds]);
  
  const isMangaOffline = useCallback((mangaId: string) => {
    return offlineMangaIds.includes(mangaId);
  }, [offlineMangaIds]);

  const openRechargeSheet = () => setIsRechargeSheetOpen(true);
  const closeRechargeSheet = () => setIsRechargeSheetOpen(false);


  return (
    <UIContext.Provider value={{ 
        isSignInDialogOpen, 
        openSignInDialog, 
        closeSignInDialog,
        isPremiumDialogOpen,
        openPremiumDialog,
        closePremiumDialog,
        offlineMangaIds,
        addOfflineManga,
        removeOfflineManga,
        isMangaOffline,
        spendableCoins,
        setSpendableCoins,
        isRechargeSheetOpen,
        openRechargeSheet,
        closeRechargeSheet,
    }}>
      {children}
    </UIContext.Provider>
  );
}

export function useUI() {
  const context = useContext(UIContext);
  if (context === undefined) {
    throw new Error('useUI must be used within a UIProvider');
  }
  return context;
}