'use client';

import Link from 'next/link';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useUI } from '@/context/ui-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CoinIcon } from '@/components/icons/coin';
import { doc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/definitions';
import { Skeleton } from '@/components/ui/skeleton';
import { 
    ChevronRight,
    Gem,
    TicketPercent,
    Calendar,
    Newspaper,
    Shirt,
    Sparkles,
    Settings,
    Upload,
    DollarSign,
    BookCopy,
    Gavel,
    Shield,
    ShieldCheck,
    ArrowLeft,
    HelpCircle,
} from 'lucide-react';
import { useState } from 'react';
import { RedeemCodeDialog } from '@/components/redeem-code-dialog';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';

const MoreListItem = ({ icon, label, href, onClick, badge }: { icon: React.ReactNode, label: string, href?: string, onClick?: () => void, badge?: string }) => {
    const content = (
        <div className="flex items-center p-4 transition-colors hover:bg-muted/50">
            <div className="mr-4 bg-muted text-primary rounded-lg p-2 flex items-center justify-center w-10 h-10">{icon}</div>
            <span className="flex-1 font-medium text-foreground">{label}</span>
            {badge && <Badge variant="secondary">{badge}</Badge>}
            <ChevronRight className="w-5 h-5 text-muted-foreground ml-2" />
        </div>
    );

    if (href) {
        return <Link href={href}>{content}</Link>;
    }

    return (
        <button onClick={onClick} className="w-full text-left">
            {content}
        </button>
    );
};

const UserHeaderSkeleton = () => (
    <div className="mb-8 p-6 rounded-2xl bg-muted/30 text-center flex flex-col items-center border">
        <Skeleton className="w-20 h-20 rounded-full" />
        <Skeleton className="h-6 w-32 mt-4" />
        <Skeleton className="h-4 w-48 mt-2" />
        <div className="mt-4 flex justify-center gap-8 w-full">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-20" />
        </div>
    </div>
);

const SectionHeader = ({ children }: { children: React.ReactNode }) => (
    <h2 className="text-xs font-semibold text-muted-foreground tracking-wider uppercase pt-8 pb-3 px-2">
        {children}
    </h2>
);

export default function AccountPage() {
    const router = useRouter();
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const { spendableCoins, openRechargeSheet, openSignInDialog } = useUI();
    const [isRedeemDialogOpen, setIsRedeemDialogOpen] = useState(false);
    
    const userProfileRef = useMemoFirebase(() => {
        if (!user) return null;
        return doc(firestore, 'user_profiles', user.uid);
    }, [firestore, user]);

    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

    const isLoading = isUserLoading || (user && isProfileLoading);
    const isCreator = !!userProfile?.isCreator;
    const isAdmin = !!userProfile?.isAdmin;

    const readingCount = userProfile?.readingHistory?.length || 0;
    const bookmarkedCount = userProfile?.favoriteManga?.length || 0;

    return (
        <div className="bg-background min-h-screen">
            <div className="container mx-auto max-w-screen-lg py-8 px-4">
                <div className="mb-4">
                    <Button variant="ghost" size="icon" onClick={() => router.back()}>
                        <ArrowLeft className="w-6 h-6" />
                        <span className="sr-only">Back</span>
                    </Button>
                </div>

                 <header className="mb-8">
                    {isLoading ? (
                        <UserHeaderSkeleton />
                    ) : user ? (
                        <Link href="/account/profile" className="block p-6 rounded-2xl bg-card border border-border/40 text-center transition-all hover:shadow-md hover:bg-muted/30">
                            <Avatar className="w-20 h-20 border-4 border-muted mx-auto shadow-lg">
                                <AvatarImage src={userProfile?.profilePicture || user.photoURL || undefined} />
                                <AvatarFallback className="text-3xl">{(userProfile?.username || user.displayName || user.email || "U").charAt(0).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <p className="font-headline text-xl font-bold mt-4 text-foreground">{userProfile?.username || user.displayName || user.email?.split('@')[0] || 'User'}</p>
                            <p className="text-sm text-muted-foreground">{userProfile?.email || user.email || 'No email provided'}</p>
                            <div className="mt-4 flex justify-center gap-x-8 text-sm text-muted-foreground">
                                <div><span className="font-bold text-foreground">{readingCount}</span> Reading</div>
                                <div><span className="font-bold text-foreground">{bookmarkedCount}</span> Bookmarked</div>
                            </div>
                        </Link>
                    ) : (
                         <div className="p-6 rounded-2xl bg-muted/20 border border-dashed flex flex-col items-center text-center">
                            <Avatar className="w-20 h-20">
                                <AvatarFallback className="text-3xl bg-muted">?</AvatarFallback>
                            </Avatar>
                            <Button variant="link" className="p-0 h-auto font-headline text-xl mt-4" onClick={openSignInDialog}>Sign In or Sign Up</Button>
                            <p className="text-sm text-muted-foreground">to see your profile and stats</p>
                        </div>
                    )}
                </header>

                <main className="space-y-4">
                    <Card className="rounded-2xl bg-gradient-to-br from-primary via-primary/80 to-background shadow-lg border-primary/20">
                        <CardContent className="p-4 flex justify-between items-center">
                            <div className="text-primary-foreground">
                                <div className="flex items-center gap-2 text-sm opacity-80">
                                    <CoinIcon className="w-5 h-5" />
                                    <span>WCoin Balance</span>
                                </div>
                                <p className="text-3xl font-bold">{user ? spendableCoins.toLocaleString() : 0}</p>
                            </div>
                            <Button onClick={openRechargeSheet} className="bg-background/20 text-foreground font-bold h-10 px-6 rounded-full hover:bg-background/40 transition-all border border-background/20 backdrop-blur-md">Recharge</Button>
                        </CardContent>
                    </Card>

                    <div>
                        <SectionHeader>WebVerse</SectionHeader>
                        <Card className="overflow-hidden">
                            <CardContent className="divide-y p-0">
                                <MoreListItem icon={<Gem />} label="Go Premium" href="/subscribe" />
                                {!isCreator && !isAdmin && (
                                    <MoreListItem icon={<Sparkles />} label="Become a Creator" href="/account/apply" />
                                )}
                                <MoreListItem icon={<TicketPercent />} label="Redeem Code" onClick={() => setIsRedeemDialogOpen(true)} />
                                <MoreListItem icon={<Calendar />} label="Events" href="#" />
                                <MoreListItem icon={<Newspaper />} label="News" href="#" />
                                <MoreListItem icon={<Shirt />} label="WebVerse Merch Shop" href="#" />
                            </CardContent>
                        </Card>
                    </div>

                    {isCreator && (
                        <div>
                            <SectionHeader>Creator</SectionHeader>
                            <Card className="overflow-hidden">
                                <CardContent className="divide-y p-0">
                                    <MoreListItem icon={<Upload />} label="Creator Studio" href="/upload" />
                                    <MoreListItem icon={<DollarSign />} label="Monetization" href="/account/analytics" />
                                </CardContent>
                            </Card>
                        </div>
                    )}
                    
                    {isAdmin && (
                         <div>
                            <SectionHeader>Admin</SectionHeader>
                            <Card className="overflow-hidden">
                                <CardContent className="divide-y p-0">
                                     <MoreListItem icon={<ShieldCheck />} label="Admin Dashboard" href="/admin" />
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    <div>
                        <SectionHeader>Support</SectionHeader>
                        <Card className="overflow-hidden">
                            <CardContent className="divide-y p-0">
                                <MoreListItem icon={<Settings />} label="Settings" href="/account/settings" />
                                <MoreListItem icon={<HelpCircle />} label="Help Center" href="#" />
                            </CardContent>
                        </Card>
                    </div>
                     
                    <div>
                        <SectionHeader>Legal</SectionHeader>
                        <Card className="overflow-hidden">
                            <CardContent className="divide-y p-0">
                                <MoreListItem icon={<BookCopy />} label="Terms of Use" href="/terms" />
                                <MoreListItem icon={<Shield />} label="Content & Community Guidelines" href="/guidelines" />
                                {isCreator && (
                                    <MoreListItem icon={<Gavel />} label="Creator Monetization Policy" href="/monetization-policy" />
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </main>
                <RedeemCodeDialog isOpen={isRedeemDialogOpen} onOpenChange={setIsRedeemDialogOpen} />
            </div>
        </div>
    );
}
