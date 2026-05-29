'use client'

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
    Info, 
    Search, 
    Users, 
    ChevronRight,
    TrendingUp,
    MessageSquare,
    Play,
    Coins,
    Sparkles,
    Eye,
    Heart,
    BookPlus
} from "lucide-react"
import Link from "next/link"
import { useDoc, useFirestore, useMemoFirebase, useUser, useCollection } from "@/firebase"
import { doc, collection, query, where, orderBy, limit } from "firebase/firestore"
import type { UserProfile, Manga } from "@/lib/definitions"
import { Skeleton } from "@/components/ui/skeleton"
import Image from "next/image"
import { TimeAgo } from "@/components/time-ago"

const SummaryCard = ({ title, value, unit = '', isLoading }: { title: string, value: string | number, unit?: string, isLoading: boolean }) => (
    <Card className="border-none bg-background shadow-sm hover:shadow-md transition-shadow group">
        <CardContent className="p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
            <div className="absolute -right-4 -top-4 w-12 h-12 bg-primary/5 rounded-full group-hover:scale-150 transition-transform duration-500" />
            {isLoading ? <Skeleton className="h-10 w-24 mb-2" /> : (
                <div className="flex items-baseline gap-1">
                    <p className="text-4xl font-black font-headline">{value}</p>
                    <span className="text-sm font-bold text-muted-foreground">{unit}</span>
                </div>
            )}
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mt-3">{title}</p>
        </CardContent>
    </Card>
);

export default function CreatorDashboardPage() {
    const { user } = useUser();
    const firestore = useFirestore();

    const userProfileRef = useMemoFirebase(() => user ? doc(firestore, 'user_profiles', user.uid) : null, [firestore, user?.uid]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

    const isStaffMember = !!userProfile?.studioOwnerId;
    const effectiveCreatorId = userProfile?.studioOwnerId || user?.uid;

    // Fetch the creator's (or studio's) most recently updated series
    const recentSeriesQuery = useMemoFirebase(() => 
        effectiveCreatorId ? query(
            collection(firestore, 'mangas'),
            where('authorId', '==', effectiveCreatorId),
            orderBy('lastUpdated', 'desc'),
            limit(5)
        ) : null,
    [firestore, effectiveCreatorId]);
    const { data: recentSeries, isLoading: isActivityLoading } = useCollection<Manga>(recentSeriesQuery);

    return (
        <div className="space-y-10 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="font-headline text-4xl font-black tracking-tight">Creator Home</h1>
                    <p className="text-muted-foreground font-medium">
                        {isStaffMember ? `Managing content for @${userProfile?.studioOwnerId?.slice(0, 6)}` : 'Tracking your impact across the WebVerse.'}
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="icon" className="rounded-full h-10 w-10 bg-background border-border/40 hover:border-primary/40"><Search className="w-4 h-4" /></Button>
                    <Button variant="outline" size="icon" className="rounded-full h-10 w-10 bg-background border-border/40 hover:border-primary/40" asChild>
                        <Link href="/upload/staff"><Users className="w-4 h-4" /></Link>
                    </Button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <SummaryCard title="Platform Views" value={(userProfile?.totalViews || 0).toLocaleString()} isLoading={isProfileLoading} />
                
                {/* REVENUE PRIVACY: Hide money cards from staff */}
                {!isStaffMember ? (
                    <>
                        <SummaryCard title="Earned WCoins" value={(userProfile?.coinBalance || 0).toLocaleString()} unit="WCoins" isLoading={isProfileLoading} />
                        <SummaryCard title="Payout Balance" value={`$${(userProfile?.payoutBalance || 0).toFixed(2)}`} isLoading={isProfileLoading} />
                    </>
                ) : (
                    <>
                         <SummaryCard title="Followers" value={(userProfile?.followerCount || 0).toLocaleString()} isLoading={isProfileLoading} />
                         <SummaryCard title="Channel Aura" value="Elite" isLoading={isProfileLoading} />
                    </>
                )}
            </div>

            <div className="flex flex-col lg:flex-row gap-8">
                <div className="flex-1 space-y-8">
                    <h2 className="font-headline text-2xl font-bold flex items-center gap-2">
                        <TrendingUp className="text-primary w-6 h-6" />
                        Management
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Button asChild variant="outline" className="h-24 rounded-2xl border-2 border-border/40 hover:border-primary/40 hover:bg-primary/5 flex flex-col items-center justify-center gap-2 transition-all">
                            <Link href="/upload/series">
                                <Play className="w-6 h-6 text-primary fill-current" />
                                <span className="font-bold">Series & Episodes</span>
                            </Link>
                        </Button>
                        {!isStaffMember && (
                            <Button asChild variant="outline" className="h-24 rounded-2xl border-2 border-border/40 hover:border-primary/40 hover:bg-primary/5 flex flex-col items-center justify-center gap-2 transition-all">
                                <Link href="/upload/revenue">
                                    <Coins className="w-6 h-6 text-primary" />
                                    <span className="font-bold">Revenue & Payouts</span>
                                </Link>
                            </Button>
                        )}
                        {isStaffMember && (
                             <Button asChild variant="outline" className="h-24 rounded-2xl border-2 border-border/40 hover:border-primary/40 hover:bg-primary/5 flex flex-col items-center justify-center gap-2 transition-all">
                                <Link href="/upload/support">
                                    <MessageSquare className="w-6 h-6 text-primary" />
                                    <span className="font-bold">Staff Support</span>
                                </Link>
                            </Button>
                        )}
                    </div>

                    <Card className="border-none shadow-sm bg-background p-6 rounded-3xl">
                        <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                            <MessageSquare className="w-5 h-5 text-primary" />
                            Recent Activity
                        </h3>
                        <div className="space-y-4">
                            {isActivityLoading ? (
                                <div className="space-y-3">
                                    <Skeleton className="h-20 w-full rounded-2xl" />
                                    <Skeleton className="h-20 w-full rounded-2xl" />
                                </div>
                            ) : recentSeries && recentSeries.length > 0 ? (
                                <div className="divide-y divide-border/40">
                                    {recentSeries.map(series => (
                                        <Link href={`/upload/series`} key={series.id} className="py-4 flex items-center gap-4 group hover:bg-muted/5 px-2 rounded-xl transition-colors">
                                            <div className="relative w-12 h-16 rounded-lg bg-muted overflow-hidden shrink-0 shadow-sm group-hover:shadow-md transition-shadow">
                                                {series.coverImageUrl && <Image src={series.coverImageUrl} alt="" fill className="object-cover" />}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-bold truncate group-hover:text-primary transition-colors">{series.title}</p>
                                                <TimeAgo date={series.lastUpdated} className="text-[10px] text-muted-foreground uppercase tracking-widest font-black mt-1" />
                                            </div>
                                            <div className="flex items-center gap-4 text-xs font-bold text-muted-foreground">
                                                <div className="flex items-center gap-1.5"><Eye className="w-3.5 h-3.5 text-primary/60" /> {series.viewCount.toLocaleString()}</div>
                                                <div className="flex items-center gap-1.5"><Heart className="w-3.5 h-3.5 text-primary/60" /> {series.likeCount.toLocaleString()}</div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12 bg-muted/5 rounded-3xl border-2 border-dashed border-border/40">
                                    <BookPlus className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
                                    <p className="text-sm font-bold text-muted-foreground">
                                        No series found. Ready to start?
                                    </p>
                                    <Button asChild variant="link" className="mt-2 text-primary">
                                        <Link href="/upload/series">Publish your first series &rarr;</Link>
                                    </Button>
                                </div>
                            )}
                        </div>
                    </Card>
                </div>

                {/* Right Panel */}
                <aside className="w-full lg:w-80 space-y-6">
                    <Card className="border border-primary/10 bg-primary/5 p-6 rounded-3xl relative overflow-hidden">
                        <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-primary/10 rounded-full blur-2xl" />
                        <div className="relative z-10">
                            <div className="flex items-center gap-2 mb-4">
                                <Sparkles className="w-5 h-5 text-primary" />
                                <h3 className="font-bold">Creator Resources</h3>
                            </div>
                            <p className="text-sm text-muted-foreground leading-relaxed font-medium">
                                Stand out in the WebVerse. Download our branding kit to make your social media posts look professional.
                            </p>
                            <Button asChild variant="secondary" className="w-full mt-6 rounded-xl font-bold bg-background shadow-sm">
                                <Link href="#">Get Asset Kit</Link>
                            </Button>
                        </div>
                    </Card>
                    
                    <Card className="border border-border/40 bg-background p-6 rounded-3xl">
                        <h3 className="font-bold text-sm mb-4">Support & Feedback</h3>
                        <p className="text-xs text-muted-foreground mb-4">Have questions about monetization or upload limits?</p>
                        <Button asChild variant="outline" className="w-full rounded-xl text-xs font-bold">
                            <Link href="/upload/support">Visit Help Center</Link>
                        </Button>
                    </Card>
                </aside>
            </div>
        </div>
    );
}