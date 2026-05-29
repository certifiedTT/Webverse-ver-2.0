
'use client';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { 
    ArrowLeft, 
    MoreVertical, 
    AlertTriangle, 
    Settings, 
    Flame, 
    MessageSquare, 
    LayoutGrid, 
    Upload, 
    LineChart,
    Users,
    Coins,
    UserPlus,
    Crown,
    Plus,
    Sparkles
} from "lucide-react";
import { useUser, useDoc, useFirestore, useMemoFirebase, useCollection, updateDocumentNonBlocking, addDocumentNonBlocking } from "@/firebase";
import { doc, collection, query, where, increment, serverTimestamp } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserProfile, Manga } from "@/lib/definitions";
import { useState, useEffect, Suspense } from "react";
import { EditProfileDialog } from "@/components/edit-profile-dialog";
import { useRouter, useSearchParams } from "next/navigation";
import { MangaCard } from "@/components/manga-card";
import Link from "next/link";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { CreatePostDialog } from "@/components/community/create-post-dialog";

const ProfileSkeleton = () => (
    <div className="min-h-screen bg-background pb-20">
        <div className="h-48 bg-muted animate-pulse" />
        <div className="container mx-auto max-w-6xl px-4 -mt-12">
            <div className="flex gap-6 mb-8">
                <Skeleton className="w-32 h-32 rounded-2xl shrink-0" />
                <div className="space-y-4 pt-14">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-4 w-32" />
                </div>
            </div>
            <div className="grid grid-cols-3 gap-4 mb-10">
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-2xl" />
            </div>
        </div>
    </div>
)

const StatCard = ({ icon, label, value }: { icon: React.ReactNode, label: string, value: string | number }) => (
    <div className="bg-muted/30 border border-border/40 rounded-2xl p-5 flex items-center gap-4 group hover:bg-muted/50 hover:border-primary/20 transition-all">
        <div className="p-3 bg-background rounded-xl group-hover:scale-110 transition-transform flex items-center justify-center shadow-sm text-primary">
            {icon}
        </div>
        <div>
            <div className="flex items-center gap-1.5">
                <p className="text-2xl font-black font-headline text-foreground">{value}</p>
            </div>
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-1">
                {label}
            </p>
        </div>
    </div>
);

export function ProfileContent() {
    const { user, isUserLoading } = useUser();
    const { toast } = useToast();
    const firestore = useFirestore();
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
    const [isMounted, setIsMounted] = useState(false);
    const router = useRouter();
    const searchParams = useSearchParams();
    
    const profileUid = searchParams.get('uid') || user?.uid;
    const isOwnProfile = !!(user && profileUid === user.uid);

    const userProfileRef = useMemoFirebase(() => {
        if (!profileUid) return null;
        return doc(firestore, 'user_profiles', profileUid);
    }, [firestore, profileUid]);
    
    const { data: userProfile, isLoading: isProfileLoading, error: profileError } = useDoc<UserProfile>(userProfileRef);

    const userMangaQuery = useMemoFirebase(() =>
        userProfile?.id ? query(collection(firestore, 'mangas'), where('authorId', '==', userProfile.id)) : null,
        [firestore, userProfile?.id]
    );
    const { data: userManga, isLoading: areMangaLoading } = useCollection<Manga>(userMangaQuery);
    
    useEffect(() => {
        setIsMounted(true);
        if (!isUserLoading && !profileUid) {
            router.push('/signin?redirect=/account/profile');
        }
    }, [isUserLoading, profileUid, router]);

    if (isUserLoading || (profileUid && isProfileLoading)) {
        return <ProfileSkeleton />;
    }

    if (!profileUid || !userProfile) {
        return <ProfileSkeleton />;
    }

    if (profileError) {
        return (
             <div className="bg-background text-foreground min-h-screen flex flex-col items-center justify-center p-4">
                <AlertTriangle className="w-16 h-16 text-destructive mb-6"/>
                <h2 className="text-3xl font-black">Connection Lost</h2>
                <p className="text-muted-foreground mt-2 max-w-md text-center">We couldn't reach this corner of the universe. Try again later.</p>
                <Button variant="outline" className="mt-8 rounded-xl" onClick={() => window.location.reload()}>Retry</Button>
             </div>
        )
    }

    const profilePic = userProfile.profilePicture || (isOwnProfile ? user?.photoURL : undefined);

    const handleFollow = () => {
        if (!user) {
            router.push('/signin?redirect=/account/profile?uid=' + profileUid);
            return;
        }

        if (!profileUid || !userProfileRef) return;

        updateDocumentNonBlocking(userProfileRef, { 
            followerCount: increment(1) 
        });

        const notificationsRef = collection(firestore, 'user_profiles', profileUid, 'notifications');
        addDocumentNonBlocking(notificationsRef, {
            recipientId: profileUid,
            senderId: user.uid,
            senderUsername: user.displayName || user.email?.split('@')[0] || "A fan",
            senderProfilePicture: user.photoURL || null,
            type: 'new_follower',
            message: "Just started following you!",
            timestamp: serverTimestamp(),
            isRead: false,
        });

        toast({
            title: `Following ${userProfile.username}`,
            description: "You'll help them reach their monetization goals!",
        });
    }

    const socialLabel = userProfile.isCreator ? "FOLLOWERS" : "FOLLOWING";
    const socialValue = userProfile.isCreator ? (userProfile.followerCount || 0) : (userProfile.favoriteManga?.length || 0);
    
    const secondaryStatLabel = userProfile.isCreator ? "TOTAL VIEWS" : "WCOINS";
    const secondaryStatValue = userProfile.isCreator ? (userProfile.totalViews || 0) : (userProfile.coins || 0);

    const isMasterAdminProfile = userProfile.id === 'gVnOkt0KqcYQeok1m35W68KOgXE3';

    // Safe date rendering to prevent hydration mismatches
    const joinDateFormatted = isMounted ? new Date(userProfile.joinDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : "...";

    return (
        <div className="bg-background min-h-screen text-foreground pb-24">
            {isOwnProfile && (
                <>
                    <EditProfileDialog 
                        userProfile={userProfile}
                        isOpen={isEditDialogOpen}
                        onOpenChange={setIsEditDialogOpen}
                    />
                    <CreatePostDialog 
                        isOpen={isCreatePostOpen}
                        onOpenChange={setIsCreatePostOpen}
                        userProfile={userProfile}
                    />
                </>
            )}

            <div className="container mx-auto max-w-6xl pt-8 px-4">
                <div className="bg-card rounded-[32px] overflow-hidden border border-border/40 shadow-xl mb-8 transition-all">
                    <div className="h-48 md:h-64 bg-gradient-to-br from-primary/20 via-primary/5 to-background relative">
                        <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
                        <div className="absolute top-6 left-6 md:top-8 md:left-8">
                            <Button variant="ghost" size="sm" onClick={() => router.back()} className="bg-background/20 hover:bg-background/40 backdrop-blur-md rounded-xl border border-border/20">
                                <ArrowLeft className="w-4 h-4 mr-2" /> Back
                            </Button>
                        </div>
                        {isOwnProfile && (
                            <div className="absolute top-6 right-6 md:top-8 md:right-8 flex gap-2">
                                 {userProfile.isCreator && (
                                     <Button variant="ghost" onClick={() => setIsCreatePostOpen(true)} className="bg-primary text-white hover:bg-primary/90 rounded-xl border-none font-bold shadow-lg shadow-primary/20">
                                        <Plus className="w-4 h-4 mr-2" /> Post
                                    </Button>
                                 )}
                                 <Button variant="ghost" size="icon" onClick={() => setIsEditDialogOpen(true)} className="bg-background/20 hover:bg-background/40 backdrop-blur-md rounded-xl border border-border/20">
                                    <Settings className="w-5 h-5" />
                                </Button>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="bg-background/20 hover:bg-background/40 backdrop-blur-md rounded-xl border border-border/20">
                                            <MoreVertical className="w-5 h-5" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-56 p-2 rounded-2xl shadow-2xl">
                                        <DropdownMenuItem onClick={() => router.push('/upload')} className="rounded-xl h-11 cursor-pointer">
                                            <Upload className="mr-2 h-4 w-4 text-primary" /> Creator Studio
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => router.push('/account/analytics')} className="rounded-xl h-11 cursor-pointer">
                                            <LineChart className="mr-2 h-4 w-4 text-primary" /> Monetization
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={() => router.push('/account/settings')} className="rounded-xl h-11 cursor-pointer">
                                            <Settings className="mr-2 h-4 w-4 text-muted-foreground"/> Settings
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        )}
                    </div>
                    
                    <div className="px-6 md:px-10 pb-8 md:pb-10 -mt-16 md:-mt-20 relative z-10">
                        <div className="flex flex-col md:flex-row items-end gap-6 mb-10">
                            <Avatar className="w-32 h-32 md:w-44 md:h-44 rounded-[32px] border-[6px] border-card shadow-2xl ring-1 ring-primary/10">
                                <AvatarImage src={profilePic || undefined} className="object-cover" />
                                <AvatarFallback className="text-4xl md:text-6xl font-black bg-muted text-muted-foreground">
                                    {(userProfile.username || "?").charAt(0).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 pb-2 text-center md:text-left">
                                <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                                    <h1 className="text-3xl md:text-5xl font-black font-headline tracking-tight">{userProfile.username}</h1>
                                    {isMasterAdminProfile ? (
                                        <Badge className="bg-primary hover:bg-primary/90 text-primary-foreground font-black text-[10px] tracking-widest px-3 py-1 rounded-lg border-none mx-auto md:mx-0 flex items-center gap-1.5">
                                            <Crown className="w-3 h-3" /> MASTER
                                        </Badge>
                                    ) : userProfile.isAdmin && (
                                        <Badge className="bg-destructive hover:bg-destructive/90 text-destructive-foreground font-black text-[10px] tracking-widest px-3 py-1 rounded-lg border-none mx-auto md:mx-0">
                                            ADMIN
                                        </Badge>
                                    )}
                                </div>
                                <p className="text-sm md:text-base text-muted-foreground mt-2 font-medium">Joined {joinDateFormatted}</p>
                            </div>
                            {!isOwnProfile && (
                                <div className="pb-2 w-full md:w-auto">
                                    <Button onClick={handleFollow} className="w-full md:w-auto h-12 px-10 rounded-2xl font-black shadow-lg shadow-primary/20 flex items-center justify-center gap-2">
                                        <UserPlus className="w-5 h-5" />
                                        FOLLOW
                                    </Button>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <StatCard 
                                icon={<Users className="w-6 h-6" />} 
                                label={socialLabel} 
                                value={socialValue.toLocaleString()} 
                            />
                            <StatCard 
                                icon={<Sparkles className="w-6 h-6" />} 
                                label="CONCEPTS" 
                                value="Live" 
                            />
                            <StatCard 
                                icon={userProfile.isCreator ? <Flame className="w-6 h-6 text-orange-500 fill-current" /> : <Coins className="w-6 h-6 text-yellow-500" />} 
                                label={secondaryStatLabel} 
                                value={secondaryStatValue.toLocaleString()} 
                            />
                        </div>
                    </div>
                </div>

                <Tabs defaultValue="overview" className="w-full">
                    <TabsList className="w-full bg-muted/30 border border-border/40 h-16 p-1.5 rounded-[24px] mb-8">
                        <TabsTrigger value="overview" className="flex-1 rounded-[18px] gap-2 font-black text-xs md:text-sm tracking-widest uppercase data-[state=active]:bg-background data-[state=active]:text-primary text-muted-foreground">
                            <LayoutGrid className="w-4 h-4" /> Overview
                        </TabsTrigger>
                        <TabsTrigger value="comments" className="flex-1 rounded-[18px] gap-2 font-black text-xs md:text-sm tracking-widest uppercase data-[state=active]:bg-background data-[state=active]:text-primary text-muted-foreground">
                            <MessageSquare className="w-4 h-4" /> Comments
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="animate-in fade-in duration-200">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <div className="lg:col-span-1 space-y-8">
                                <section>
                                    <h3 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-4">About</h3>
                                    <div className="bg-card border border-border/40 rounded-3xl p-6 leading-relaxed text-foreground/80 font-medium shadow-sm">
                                        {userProfile.bio || "Member of the WebVerse universe."}
                                    </div>
                                </section>
                                
                                {userProfile.readingHistory && userProfile.readingHistory.length > 0 && (
                                    <section>
                                        <div className="flex items-center justify-between mb-4">
                                            <h3 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Activity</h3>
                                            <Link href="/library" className="text-[10px] font-black text-primary uppercase tracking-wider hover:underline">View Library</Link>
                                        </div>
                                        <div className="space-y-3">
                                            <Button asChild variant="outline" className="w-full h-12 rounded-2xl bg-card border-border/40 text-muted-foreground font-bold hover:bg-muted/50 hover:text-primary transition-all">
                                                <Link href="/library">Resume Reading</Link>
                                            </Button>
                                        </div>
                                    </section>
                                )}
                            </div>

                            <div className="lg:col-span-2 space-y-8">
                                <div>
                                    <div className="flex items-center justify-between mb-6 border-b border-border/40 pb-4">
                                        <h3 className="font-headline text-2xl font-black">{userProfile.isCreator ? 'Series' : 'Library'}</h3>
                                        <Badge variant="outline" className="border-border/40 text-muted-foreground font-black px-3 py-1">
                                            {userProfile.isCreator ? (userManga?.length || 0) : (userProfile.favoriteManga?.length || 0)} TITLES
                                        </Badge>
                                    </div>

                                    {areMangaLoading ? (
                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                                            {[...Array(3)].map((_, i) => <Skeleton key={i} className="aspect-[2/3] w-full rounded-2xl" />)}
                                        </div>
                                    ) : userManga && userManga.length > 0 ? (
                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 md:gap-8">
                                            {userManga.map((manga) => (
                                                <MangaCard key={manga.id} manga={manga} />
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-20 bg-muted/10 border border-dashed border-border/40 rounded-[32px] text-muted-foreground">
                                            <LayoutGrid className="w-12 h-12 mx-auto mb-4 opacity-20" />
                                            <p className="font-bold">No series found.</p>
                                            <p className="text-sm mt-1">Exploring the universe.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="comments" className="animate-in fade-in duration-200">
                        <div className="bg-card border border-border/40 rounded-[32px] p-8 shadow-sm">
                            <div className="text-center py-32">
                                <MessageSquare className="w-16 h-16 mx-auto mb-6 text-muted/30" />
                                <h3 className="text-xl font-bold text-muted-foreground">Join the Conversation</h3>
                                <p className="text-muted-foreground/60 mt-2 font-medium">Head over to any chapter to start discussing!</p>
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}

export default function ProfilePage() {
    return (
        <Suspense fallback={<ProfileSkeleton />}>
            <ProfileContent />
        </Suspense>
    );
}
