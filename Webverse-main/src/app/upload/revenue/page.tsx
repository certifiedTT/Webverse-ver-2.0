
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Gift, Loader2, Wallet, History, Info, Coins, ShieldAlert } from "lucide-react";
import { useDoc, useFirestore, useMemoFirebase, useUser, updateDocumentNonBlocking, addDocumentNonBlocking, useCollection } from "@/firebase";
import { doc, collection, serverTimestamp, query, orderBy, limit } from "firebase/firestore";
import type { Payout, UserProfile, GiftTransaction } from "@/lib/definitions";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useEffect } from "react";
import { COINS_PER_PAYOUT_UNIT, CURRENCY_SYMBOL, MINIMUM_PAYOUT_AMOUNT } from '@/lib/monetization';
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useRouter } from "next/navigation";
import { TimeAgo } from "@/components/time-ago";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const StatCard = ({ title, value, icon, description, isLoading }: { title: string, value: string, icon: React.ReactNode, description?: string, isLoading?: boolean }) => (
    <Card className="shadow-sm border-none bg-background">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{title}</CardTitle>
            <div className="p-2 bg-muted/30 rounded-lg">
                {icon}
            </div>
        </CardHeader>
        <CardContent>
            {isLoading ? <Skeleton className="h-8 w-24" /> : <p className="text-3xl font-black">{value}</p>}
            {description && <p className="text-[10px] text-muted-foreground mt-1 font-bold">{description}</p>}
        </CardContent>
    </Card>
);

export default function CreatorRevenuePage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const userProfileRef = useMemoFirebase(() => user ? doc(firestore, 'user_profiles', user.uid) : null, [user?.uid, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const giftsQuery = useMemoFirebase(() => user ? query(collection(firestore, 'user_profiles', user.uid, 'received_gifts'), orderBy('timestamp', 'desc'), limit(15)) : null, [firestore, user?.uid]);
  const { data: recentGifts, isLoading: areGiftsLoading } = useCollection<GiftTransaction>(giftsQuery);

  useEffect(() => {
    if (!isProfileLoading && userProfile?.studioOwnerId) {
        router.push('/upload');
        toast({
            variant: 'destructive',
            title: 'Access Denied',
            description: 'Revenue details are restricted to the primary Studio Owner.',
        });
    }
  }, [isProfileLoading, userProfile?.studioOwnerId, router, toast]);

  if (isProfileLoading) return <div className="p-8 text-center">Verifying credentials...</div>;
  if (userProfile?.studioOwnerId) return null;

  const payoutBalance = userProfile?.payoutBalance || 0;
  const canWithdraw = payoutBalance >= MINIMUM_PAYOUT_AMOUNT;

  const handleWithdrawal = () => {
      if (!user || !userProfileRef || !canWithdraw || isWithdrawing) return;
      setIsWithdrawing(true);
      
      const withdrawalAmount = payoutBalance;
      const payoutId = Date.now().toString();
      const newPayout: Payout = { id: payoutId, amount: withdrawalAmount, currency: CURRENCY_SYMBOL, status: 'pending', requestedAt: new Date().toISOString() };
      
      updateDocumentNonBlocking(userProfileRef, { payoutBalance: 0, payoutHistory: [...(userProfile?.payoutHistory || []), newPayout] });
      
      addDocumentNonBlocking(collection(firestore, 'payout_requests'), {
          id: payoutId,
          userId: user.uid,
          username: userProfile?.username || user.displayName || "User",
          amount: withdrawalAmount,
          currency: CURRENCY_SYMBOL,
          status: 'pending',
          requestedAt: new Date().toISOString(),
      });

      addDocumentNonBlocking(collection(firestore, 'user_profiles', user.uid, 'notifications'), { recipientId: user.uid, type: 'withdrawal_request', amount: withdrawalAmount, currency: CURRENCY_SYMBOL, message: `Your withdrawal request for ${CURRENCY_SYMBOL}${withdrawalAmount.toFixed(2)} is being processed.`, timestamp: serverTimestamp(), isRead: false });
      
      toast({ title: "Withdrawal Requested" });
      setIsWithdrawing(false);
  }

  return (
    <div className="space-y-10 animate-in fade-in duration-500">
      <header>
        <h1 className="font-headline text-3xl font-black tracking-tight flex items-center gap-3">
            <Coins className="w-8 h-8 text-primary" />
            Revenue
        </h1>
        <p className="text-muted-foreground font-medium">Manage your earnings and payouts.</p>
      </header>

      <Alert className="border-primary/20 bg-primary/5 p-6 rounded-2xl">
          <Info className="h-5 w-5 text-primary" />
          <AlertTitle className="text-base font-bold ml-2">Predictable Payouts</AlertTitle>
          <AlertDescription className="text-sm ml-2 mt-1">
              Your gifted WCoins convert to payout balance at a flat rate of {COINS_PER_PAYOUT_UNIT.toLocaleString()} WCoins = {CURRENCY_SYMBOL}1.00.
          </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <StatCard isLoading={isProfileLoading} title="Payout Balance" value={`${CURRENCY_SYMBOL}${payoutBalance.toFixed(2)}`} icon={<Wallet className="h-5 w-5 text-primary" />} description="Available for withdrawal" />
          <StatCard isLoading={isProfileLoading} title="Lifetime" value={`${CURRENCY_SYMBOL}${(userProfile?.lifetimeEarnings || 0).toFixed(2)}`} icon={<DollarSign className="h-5 w-5 text-green-500" />} description="Total channel earnings" />
          <StatCard isLoading={isProfileLoading} title="Total WCoins" value={(userProfile?.coinBalance || 0).toLocaleString()} icon={<Gift className="h-5 w-5 text-yellow-500" />} description="From reader support" />
      </div>

      <div className="flex justify-center md:justify-start">
          <Button onClick={handleWithdrawal} disabled={!canWithdraw || isWithdrawing} className="h-14 px-10 text-lg rounded-2xl font-black shadow-xl shadow-primary/20">
              {isWithdrawing ? <Loader2 className="animate-spin mr-2"/> : <DollarSign className="mr-2"/>}
              {canWithdraw ? `Withdraw ${CURRENCY_SYMBOL}${payoutBalance.toFixed(2)}` : `Reach ${CURRENCY_SYMBOL}${MINIMUM_PAYOUT_AMOUNT} to withdraw`}
          </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
              <h2 className="text-xl font-bold flex items-center gap-3"><History className="w-5 h-5 text-primary" /> Recent Support</h2>
              <Card className="overflow-hidden border-none shadow-sm bg-background">
                <Table>
                    <TableHeader><TableRow><TableHead>Reader</TableHead><TableHead>Gift</TableHead><TableHead className="text-right">WCoins</TableHead></TableRow></TableHeader>
                    <TableBody>
                        {areGiftsLoading ? <TableRow><TableCell colSpan={3} className="text-center py-10">Loading...</TableCell></TableRow> : 
                        recentGifts?.length ? recentGifts.map(gift => (
                            <TableRow key={gift.id}><TableCell className="font-bold">@{gift.senderUsername}</TableCell><TableCell>{gift.giftName}</TableCell><TableCell className="text-right text-yellow-500 font-black">+{gift.coins.toLocaleString()}</TableCell></TableRow>
                        )) : <TableRow><TableCell colSpan={3} className="text-center py-10 text-muted-foreground italic">No gifts received.</TableCell></TableRow>}
                    </TableBody>
                </Table>
              </Card>
          </div>
          <div className="space-y-6">
              <h2 className="text-xl font-bold flex items-center gap-3"><History className="w-5 h-5 text-primary" /> Payout History</h2>
              <Card className="overflow-hidden border-none shadow-sm bg-background">
                <Table>
                    <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
                    <TableBody>
                        {userProfile?.payoutHistory?.length ? userProfile.payoutHistory.slice().reverse().map(p => (
                            <TableRow key={p.id}><TableCell className="text-xs font-bold"><TimeAgo date={p.requestedAt} /></TableCell><TableCell><Badge variant="outline" className="rounded-full text-[9px] font-black uppercase">{p.status}</Badge></TableCell><TableCell className="text-right font-black">{CURRENCY_SYMBOL}{p.amount.toFixed(2)}</TableCell></TableRow>
                        )) : <TableRow><TableCell colSpan={3} className="text-center py-10 text-muted-foreground italic">No payouts found.</TableCell></TableRow>}
                    </TableBody>
                </Table>
              </Card>
          </div>
      </div>
    </div>
  );
}
