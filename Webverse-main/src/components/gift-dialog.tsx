
'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { GIFT_DATA, getImageById } from '@/lib/data';
import type { Gift, Manga, UserProfile, GiftTransaction, CommunityPost } from '@/lib/definitions';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useUI } from '@/context/ui-context';
import { useFirestore, useUser, updateDocumentNonBlocking, useDoc, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import { COINS_PER_PAYOUT_UNIT, CURRENCY_SYMBOL } from '@/lib/monetization';
import { doc, collection, serverTimestamp, increment, getDoc } from 'firebase/firestore';

interface GiftDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  mangaId?: string;
  postId?: string;
  creatorId?: string;
}

const CoinIcon = ({className}: {className?: string}) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <circle cx="12" cy="12" r="10" fill="#FFC107"/>
    <path d="M12 6V18M9 9L15 15M9 15L15 9" stroke="#E6A200" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)

export function GiftDialog({ isOpen, onOpenChange, mangaId, postId, creatorId }: GiftDialogProps) {
  const [selectedGift, setSelectedGift] = useState<Gift | null>(null);
  const { toast } = useToast();
  const { spendableCoins, setSpendableCoins, openRechargeSheet } = useUI();
  const { user } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'user_profiles', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  const handleSendGift = async () => {
    if (!user || !userProfile) {
        toast({ variant: 'destructive', title: 'Please sign in to send gifts.'});
        return;
    }
    if (!selectedGift) {
        toast({ variant: 'destructive', title: 'No gift selected' });
        return;
    }
    if (spendableCoins < selectedGift.price) {
        toast({ variant: 'destructive', title: "Not enough WCoins", description: "Please recharge your balance." });
        openRechargeSheet();
        return;
    }

    try {
        let recipientIds: string[] = [];
        let successMessage = "";
        let transactionDetails: any = {};

        if (mangaId) {
            const mangaSnap = await getDoc(doc(firestore, 'mangas', mangaId));
            if (!mangaSnap.exists()) throw new Error("Series not found");
            const manga = mangaSnap.data() as Manga;
            recipientIds = [manga.authorId, ...(manga.collaboratorIds || [])];
            successMessage = `You sent a ${selectedGift.name} to the team of "${manga.title}"!`;
            transactionDetails = { mangaId, mangaTitle: manga.title };
        } else if (postId) {
            const postSnap = await getDoc(doc(firestore, 'community_posts', postId));
            if (!postSnap.exists()) throw new Error("Post not found");
            const post = postSnap.data() as CommunityPost;
            recipientIds = [post.creatorId, ...(post.collaboratorIds || [])];
            successMessage = `You sent a ${selectedGift.name} for this community post!`;
            transactionDetails = { postId };
        }

        if (recipientIds.length === 0) throw new Error("No recipients defined");

        const splitCount = recipientIds.length;
        const coinsPerPerson = selectedGift.price / splitCount;
        const currencyPerPerson = coinsPerPerson / COINS_PER_PAYOUT_UNIT;

        const giftTx: Partial<GiftTransaction> = {
            senderId: user.uid,
            senderUsername: userProfile.username,
            giftId: selectedGift.id,
            giftName: selectedGift.name,
            coins: selectedGift.price,
            timestamp: serverTimestamp(),
            ...transactionDetails
        };

        // Record gift in the source collection
        if (mangaId) {
            await addDocumentNonBlocking(collection(firestore, 'mangas', mangaId, 'gifts'), { ...giftTx, receiverIds: recipientIds });
        } else if (postId) {
            await addDocumentNonBlocking(collection(firestore, 'community_posts', postId, 'gifts'), { ...giftTx, receiverIds: recipientIds });
        }

        // Update each recipient's balance and notify them
        for (const recipientId of recipientIds) {
            const recipientDocRef = doc(firestore, 'user_profiles', recipientId);
            
            updateDocumentNonBlocking(recipientDocRef, {
                coinBalance: increment(coinsPerPerson),
                payoutBalance: increment(currencyPerPerson),
                lifetimeEarnings: increment(currencyPerPerson)
            });

            // Add transaction to their local profile for detailed history
            const recipientGiftsRef = collection(firestore, 'user_profiles', recipientId, 'received_gifts');
            addDocumentNonBlocking(recipientGiftsRef, { ...giftTx, receiverId: recipientId, coins: coinsPerPerson });

            // Send notification
            addDocumentNonBlocking(collection(firestore, 'user_profiles', recipientId, 'notifications'), {
                recipientId: recipientId,
                senderId: user.uid,
                senderUsername: userProfile.username,
                senderProfilePicture: userProfile.profilePicture || user.photoURL,
                type: 'system',
                message: mangaId 
                    ? `You received a shared ${selectedGift.name} (${coinsPerPerson.toFixed(0)} WCoins) for "${transactionDetails.mangaTitle}"!`
                    : `You received a shared ${selectedGift.name} (${coinsPerPerson.toFixed(0)} WCoins) for a community post!`,
                timestamp: serverTimestamp(),
                isRead: false,
            });
        }

        // Update sender's WCoin balance
        const newSenderCoins = spendableCoins - selectedGift.price;
        if (userProfileRef) {
            updateDocumentNonBlocking(userProfileRef, { coins: newSenderCoins });
            setSpendableCoins(newSenderCoins);
        }

        toast({ title: successMessage });
        onOpenChange(false);
        setSelectedGift(null);
    } catch(e) {
         toast({ variant: 'destructive', title: "Gifting Failed", description: "An unexpected error occurred." });
    }
  }

  return (
      <Sheet open={isOpen} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="bg-neutral-900 text-white border-t-neutral-800 rounded-t-2xl max-h-[80vh]">
          <SheetHeader className="text-center">
            <SheetTitle className="font-bold text-lg text-white">Send a Gift</SheetTitle>
            <SheetDescription className="text-neutral-400">Show your support to the creative team!</SheetDescription>
          </SheetHeader>
          <div className="grid grid-cols-4 gap-4 p-4 overflow-y-auto">
            {GIFT_DATA.map((gift) => {
              const image = getImageById(gift.imageId);
              return (
                <div
                  key={gift.id}
                  onClick={() => setSelectedGift(gift)}
                  className={cn(
                    "flex flex-col items-center justify-center p-2 rounded-lg cursor-pointer transition-all bg-neutral-800/50",
                    selectedGift?.id === gift.id ? 'ring-2 ring-yellow-400' : 'hover:bg-neutral-800'
                  )}
                >
                  {image && (
                      <Image
                          src={image.imageUrl}
                          alt={gift.name}
                          width={60}
                          height={60}
                          data-ai-hint={image.imageHint}
                          className="aspect-square object-contain"
                      />
                  )}
                  <p className="text-xs font-semibold mt-2 truncate text-white">{gift.name}</p>
                  <div className="flex items-center gap-1 text-yellow-400 font-bold">
                      <CoinIcon />
                      <span>{gift.price}</span>
                  </div>
                </div>
              )
            })}
          </div>
          <SheetFooter className="p-4 bg-neutral-900 border-t border-neutral-800">
              <div className="flex justify-between items-center w-full">
                  <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1 font-semibold">
                          <CoinIcon />
                          <span>{spendableCoins}</span>
                      </div>
                      <Button variant="link" className="p-0 h-auto text-yellow-400 font-bold" onClick={openRechargeSheet}>Recharge</Button>
                  </div>
                  <Button 
                      onClick={handleSendGift} 
                      disabled={!selectedGift}
                      className="bg-yellow-400 text-black hover:bg-yellow-500 disabled:bg-neutral-700 disabled:text-neutral-400 font-black h-12 px-8 rounded-xl"
                  >
                      Send Gift {selectedGift ? `(${selectedGift.price})` : ''}
                  </Button>
              </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
  );
}
