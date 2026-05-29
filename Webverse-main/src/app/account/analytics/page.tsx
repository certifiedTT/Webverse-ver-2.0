
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Banknote, BarChart3, Info, DollarSign, Gift, Loader2, Wallet, History } from "lucide-react";
import { useDoc, useFirestore, useMemoFirebase, useUser, updateDocumentNonBlocking, addDocumentNonBlocking, useCollection } from "@/firebase";
import { doc, collection, serverTimestamp, query, orderBy, limit } from "firebase/firestore";
import type { Payout, UserProfile, GiftTransaction } from "@/lib/definitions";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { MONETIZATION_VIEWS_THRESHOLD, MONETIZATION_FOLLOWERS_THRESHOLD, COINS_PER_PAYOUT_UNIT, CURRENCY_SYMBOL, MINIMUM_PAYOUT_AMOUNT } from '@/lib/monetization';
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { timeAgo } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

const StatCard = ({ title, value, icon, description, isLoading }: { title: string, value: string, icon: React.ReactNode, description?: string, isLoading?: boolean }) => (
    <Card className="shadow-sm border-none bg-muted/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">{title}</CardTitle>
            <div className="p-2 bg-background rounded-lg shadow-sm">
                {icon}
            </div>
        </CardHeader>
        <CardContent>
            {isLoading ? <Skeleton className="h-8 w-24" /> : <p className="text-3xl font-headline font-bold">{value}</p>}
            {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
        </CardContent>
    </Card>
);

export default function MonetizationPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const userProfileRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'user_profiles', user.uid);
  }, [user, firestore]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const giftsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
        collection(firestore, 'user_profiles', user.uid, 'received_gifts'),
        orderBy('timestamp', 'desc'),
        limit(15)
    );
  }, [firestore, user]);
  const { data: recentGifts, isLoading: areGiftsLoading } = useCollection<GiftTransaction>(giftsQuery);

  useEffect(() => {
    if (user && userProfile && !userProfile.hasReachedMonetizationThreshold) {
      const currentViews = userProfile.totalViews || 0;
      const currentFollowers = userProfile.followerCount || 0;
      
      const hasReached = currentViews >= MONETIZATION_VIEWS_THRESHOLD || currentFollowers >= MONETIZATION_FOLLOWERS_THRESHOLD;
      
      if (hasReached && userProfileRef) {
        updateDocumentNonBlocking(userProfileRef, { hasReachedMonetizationThreshold: true });
        
        const notificationsRef = collection(firestore, 'user_profiles', user.uid, 'notifications');
        addDocumentNonBlocking(notificationsRef, {
          recipientId: user.uid,
          type: 'monetization_unlocked',
          message: "Congratulations! You've unlocked monetization.",
          timestamp: serverTimestamp(),
          isRead: false,
        });
        
        toast({ title: "Congratulations!", description: "You've unlocked monetization!" });
      }
    }
  }, [user, userProfile, userProfileRef, firestore, toast]);

  const isLoading = isUserLoading || isProfileLoading;
  const payoutBalance = userProfile?.payoutBalance || 0;
  const canWithdraw = payoutBalance >= MINIMUM_PAYOUT_AMOUNT;

  const handleWithdrawal = () => {
      if (!user || !userProfileRef || !canWithdraw || isWithdrawing) return;
      
      setIsWithdrawing(true);

      const withdrawalAmount = payoutBalance;
      const payoutId = new Date().getTime().toString();
      const newPayoutHistory: Payout = {
          id: payoutId,
          amount: withdrawalAmount,
          currency: CURRENCY_SYMBOL,
          status: 'pending',
          requestedAt: new Date().toISOString(),
      };

      // Add to user profile for their own history
      updateDocumentNonBlocking(userProfileRef, {
          payoutBalance: 0,
          payoutHistory: [...(userProfile?.payoutHistory || []), newPayoutHistory]
      });

      // Add to central payout_requests for Admin Hub processing
      const centralRequestsRef = collection(firestore, 'payout_requests');
      addDocumentNonBlocking(centralRequestsRef, {
          id: payoutId,
          userId: user.uid,
          username: userProfile?.username || user.displayName || "User",
          amount: withdrawalAmount,
          currency: CURRENCY_SYMBOL,
          status: 'pending',
          requestedAt: new Date().toISOString(),
      });

      const notificationsRef = collection(firestore, 'user_profiles', user.uid, 'notifications');
      addDocumentNonBlocking(notificationsRef, {
          recipientId: user.uid,
          type: 'withdrawal_request',
          amount: withdrawalAmount,
          currency: CURRENCY_SYMBOL,
          message: `Your withdrawal request for ${CURRENCY_SYMBOL}${withdrawalAmount.toFixed(2)} is being processed.`,
          timestamp: serverTimestamp(),
          isRead: false,
      });

      toast({ title: "Withdrawal Request Submitted", description: `Your request for ${CURRENCY_SYMBOL}${withdrawalAmount.toFixed(2)} is being processed.` });
      setIsWithdrawing(false);
  }

  const viewsProgress = Math.min(((userProfile?.totalViews || 0) / MONETIZATION_VIEWS_THRESHOLD) * 100, 100);
  const followersProgress = Math.min(((userProfile?.followerCount || 0) / MONETIZATION_FOLLOWERS_THRESHOLD) * 100, 100);

  return (
    <div className="container mx-auto px-4 py-8 md:py-12">
      <section className="mb-12">
        <h1 className="font-headline text-4xl md:text-6xl font-bold mb-4 flex items-center">
            <DollarSign className="w-10 h-10 md:w-14 md:h-14 mr-4 text-primary" />
            Monetization
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl">
          Track your earnings, manage payouts, and view detailed creator analytics.
        </p>
      </section>

      {!userProfile?.hasReachedMonetizationThreshold ? (
        <section className="mb-12">
            <Card className="border-primary/20 bg-primary/5">
                <CardHeader>
                    <CardTitle className="text-2xl">Unlock Monetization</CardTitle>
                    <CardDescription className="text-base">Reach one of the following milestones to start earning from your content.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                     <div>
                        <div className="flex justify-between mb-3">
                            <p className="font-bold">Total Views</p>
                            <p className="text-sm font-medium text-muted-foreground">{(userProfile?.totalViews || 0).toLocaleString()} / {MONETIZATION_VIEWS_THRESHOLD.toLocaleString()}</p>
                        </div>
                        <Progress value={viewsProgress} className="h-3" />
                    </div>
                     <div>
                        <div className="flex justify-between mb-3">
                            <p className="font-bold">Followers</p>
                            <p className="text-sm font-medium text-muted-foreground">{(userProfile?.followerCount || 0).toLocaleString()} / {MONETIZATION_FOLLOWERS_THRESHOLD.toLocaleString()}</p>
                        </div>
                        <Progress value={followersProgress} className="h-3" />
                    </div>
                </CardContent>
            </Card>
        </section>
      ) : (
        <section className="mb-12">
             <Card className="bg-primary/10 border-primary ring-1 ring-primary/20 shadow-lg shadow-primary/5">
                <CardHeader className="flex flex-row items-center gap-4">
                    <div className="bg-primary text-primary-foreground p-3 rounded-2xl">
                        <Gift className="w-8 h-8" />
                    </div>
                    <div>
                        <CardTitle className="text-2xl font-headline">Monetization Active</CardTitle>
                        <CardDescription className="text-base">You are successfully earning from your series. Keep creating amazing stories!</CardDescription>
                    </div>
                </CardHeader>
             </Card>
        </section>
      )}

      <section className="mb-12">
        <Alert className="mb-8 border-primary/20 bg-primary/5 p-6 rounded-2xl">
            <Info className="h-5 w-5 text-primary" />
            <AlertTitle className="text-lg font-bold ml-2">Predictable Earnings</AlertTitle>
            <AlertDescription className="text-base ml-2 mt-1">
                Your gifted WCoins convert to payout balance at a flat rate of {COINS_PER_PAYOUT_UNIT.toLocaleString()} WCoins = {CURRENCY_SYMBOL}1.00.
            </AlertDescription>
        </Alert>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard isLoading={isLoading} title="Payout Balance" value={`${CURRENCY_SYMBOL}${payoutBalance.toFixed(2)}`} icon={<Wallet className="h-5 w-5 text-primary" />} description="Available for withdrawal" />
            <StatCard isLoading={isLoading} title="Lifetime" value={`${CURRENCY_SYMBOL}${(userProfile?.lifetimeEarnings || 0).toFixed(2)}`} icon={<Banknote className="h-5 w-5 text-green-500" />} description="Total earnings to date" />
            <StatCard isLoading={isLoading} title="Earned WCoins" value={(userProfile?.coinBalance || 0).toLocaleString()} icon={<Gift className="h-5 w-5 text-yellow-500" />} description="From reader gifts" />
            <StatCard isLoading={isLoading} title="Total Views" value={(userProfile?.totalViews || 0).toLocaleString()} icon={<BarChart3 className="h-5 w-5 text-blue-500" />} description="Across all your series" />
        </div>
        <div className="mt-8">
            <Button onClick={handleWithdrawal} disabled={!canWithdraw || isWithdrawing} className="w-full md:w-auto h-14 px-8 text-lg rounded-2xl font-bold shadow-lg shadow-primary/20">
                {isWithdrawing ? <Loader2 className="animate-spin mr-2"/> : <DollarSign className="mr-2"/>}
                {canWithdraw ? `Request Payout (${CURRENCY_SYMBOL}${payoutBalance.toFixed(2)})` : `Reach ${CURRENCY_SYMBOL}${MINIMUM_PAYOUT_AMOUNT} to request a payout`}
            </Button>
        </div>
      </section>

      <section>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              <div>
                  <h2 className="text-2xl font-bold mb-6 flex items-center gap-3"><History className="w-6 h-6 text-primary" /> Recent Support</h2>
                   <Card className="overflow-hidden border-none bg-muted/10">
                      <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-muted/30">
                                    <TableHead className="pl-6 py-4">Reader</TableHead>
                                    <TableHead className="py-4">Gift Type</TableHead>
                                    <TableHead className="text-right pr-6 py-4">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {areGiftsLoading ? (
                                    <TableRow><TableCell colSpan={3} className="text-center py-12">Loading transactions...</TableCell></TableRow>
                                ) : recentGifts && recentGifts.length > 0 ? (
                                    recentGifts.map(gift => (
                                        <TableRow key={gift.id} className="hover:bg-muted/20">
                                            <TableCell className="pl-6 font-medium">@{gift.senderUsername}</TableCell>
                                            <TableCell>{gift.giftName}</TableCell>
                                            <TableCell className="text-right pr-6 text-yellow-500 font-bold">+{gift.coins.toLocaleString()} WCoins</TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={3} className="text-center text-muted-foreground py-16 italic">No gifts received yet.</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                      </div>
                  </Card>
              </div>
               <div>
                  <h2 className="text-2xl font-bold mb-6 flex items-center gap-3"><History className="w-6 h-6 text-primary" /> Payout History</h2>
                   <Card className="overflow-hidden border-none bg-muted/10">
                      <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-muted/30">
                                    <TableHead className="pl-6 py-4">Date</TableHead>
                                    <TableHead className="py-4">Status</TableHead>
                                    <TableHead className="text-right pr-6 py-4">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {userProfile?.payoutHistory && userProfile.payoutHistory.length > 0 ? (
                                    userProfile.payoutHistory.slice().reverse().map(payout => (
                                        <TableRow key={payout.id} className="hover:bg-muted/20">
                                            <TableCell className="pl-6 font-medium">{timeAgo(payout.requestedAt)}</TableCell>
                                            <TableCell><Badge variant={payout.status === 'pending' ? 'secondary' : 'default'} className="rounded-full">{payout.status}</Badge></TableCell>
                                            <TableCell className="text-right pr-6 font-mono font-bold">{CURRENCY_SYMBOL}{payout.amount.toFixed(2)}</TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={3} className="text-center text-muted-foreground py-16 italic">No payout history found.</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                      </div>
                  </Card>
              </div>
          </div>
      </section>
    </div>
  );
}
