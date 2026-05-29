
'use client';

import { notFound, useParams, useRouter } from 'next/navigation';
import { getImageById } from '@/lib/data';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Bookmark, Download, Eye, Heart, MoreVertical, PlayCircle, Flag, Share2, Clock, Lock, Gem, Play } from 'lucide-react';
import { useEffect, useState, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { useDoc, useFirestore, useMemoFirebase, useUser, addDocumentNonBlocking, useCollection } from '@/firebase';
import type { UserProfile, Manga, Chapter, AccessTier } from '@/lib/definitions';
import { doc, arrayUnion, arrayRemove, collection, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useUI } from '@/context/ui-context';
import { Hint } from '@/components/hint';
import { RecommendationsSection } from '@/components/recommendations-section';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ReportDialog } from '@/components/report-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { TimeAgo } from '@/components/time-ago';
import { getEffectiveTier, getUnlockStatus } from '@/lib/monetization-utils';

function formatCount(count: number): string {
    if (count === 0) return '0';
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}m`;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}k`;
    return count.toString();
}

const ChapterTierBadge = ({ tier, unlockStatus }: { tier: AccessTier, unlockStatus: string | null }) => {
    if (tier === 1) return null;
    
    return (
        <div className="flex items-center gap-2">
            {unlockStatus && <span className="text-[9px] font-black text-primary uppercase tracking-tighter">{unlockStatus}</span>}
            <Badge className={cn(
                "h-5 px-1.5 font-black text-[9px] gap-1",
                tier === 3 ? "bg-indigo-600 text-white" : "bg-primary text-white"
            )}>
                {tier === 3 ? <Gem className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5 fill-current" />}
                {tier === 3 ? "PREMIUM" : "AD-FREE"}
            </Badge>
        </div>
    );
};

export default function MangaDetailPage() {
  const { mangaId } = useParams<{ mangaId: string }>();
  const { toast } = useToast();
  const router = useRouter();
  const { user } = useUser();
  const firestore = useFirestore();
  const { openPremiumDialog, addOfflineManga, removeOfflineManga, isMangaOffline, openSignInDialog } = useUI();
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);

  const [isBookmarked, setIsBookmarked] = useState(false);
  const isOffline = isMangaOffline(mangaId);

  const mangaRef = useMemoFirebase(() => doc(firestore, 'mangas', mangaId), [firestore, mangaId]);
  const { data: manga, isLoading: isMangaLoading } = useDoc<Manga>(mangaRef);

  const chaptersQuery = useMemoFirebase(() => 
      manga?.id ? query(collection(firestore, 'mangas', manga.id, 'chapters'), orderBy('chapterNumber', 'asc')) : null,
      [firestore, manga?.id]
  );
  const { data: allChapters, isLoading: areChaptersLoading } = useCollection<Chapter>(chaptersQuery);

  const authorProfileRef = useMemoFirebase(() => 
    manga?.authorId ? doc(firestore, 'user_profiles', manga.authorId) : null,
    [firestore, manga?.authorId]
  );
  const { data: authorProfile } = useDoc<UserProfile>(authorProfileRef);

  const userProfileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'user_profiles', user.uid);
  }, [firestore, user?.uid]);

  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  const isPremium = userProfile?.subscriptionTier === 'Manga-Fan';
  const isAuthor = !!(user && manga && (user.uid === manga.authorId || manga.collaboratorIds?.includes(user.uid)));
  const isAdmin = !!userProfile?.isAdmin;

  const visibleChapters = useMemo(() => {
    if (!allChapters) return [];
    if (isAuthor || isAdmin) return allChapters;
    
    const now = new Date().toISOString();
    return allChapters.filter(ch => ch.releaseDate <= now);
  }, [allChapters, isAuthor, isAdmin]);

  useEffect(() => {
    if (userProfile?.favoriteManga?.includes(mangaId)) {
      setIsBookmarked(true);
    } else {
      setIsBookmarked(false);
    }
  }, [userProfile?.favoriteManga, mangaId]);
  
  if (isMangaLoading) {
      return (
        <div className="container mx-auto max-w-4xl pb-12 px-4">
            <Skeleton className="h-[60vh] w-full rounded-3xl" />
        </div>
      );
  }

  if (!manga) {
    notFound();
  }

  const placeholder = getImageById(manga.coverImageId);
  const coverUrl = manga.coverImageUrl || placeholder?.imageUrl;

  const handleBookmark = () => {
    if (!user || !userProfileRef) {
        openSignInDialog();
        return;
    }
    const newBookmarkState = !isBookmarked;
    setIsBookmarked(newBookmarkState);
    updateDocumentNonBlocking(userProfileRef, {
      favoriteManga: newBookmarkState ? arrayUnion(manga.id) : arrayRemove(manga.id),
    });
    toast({ title: newBookmarkState ? 'Added to Library' : 'Removed from Library' });
  };

  const handleDownload = () => {
    if (!user) { openSignInDialog(); return; }
    if (!isPremium) { openPremiumDialog(); return; }
    if (isOffline) { removeOfflineManga(manga.id); } else { addOfflineManga(manga.id); }
  };

  return (
    <div className="bg-background">
      <header className="container mx-auto max-w-4xl flex justify-between items-center py-4 md:py-6 px-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="-ml-2">
            <ArrowLeft className="w-6 h-6" />
        </Button>
        <h1 className='font-headline text-base md:text-xl font-bold truncate px-4 text-center'>{manga.title}</h1>
         <div className="flex items-center gap-1 -mr-2">
            <Button variant="ghost" size="icon" onClick={() => {
                if (navigator.share) {
                    navigator.share({ title: manga.title, text: manga.description, url: window.location.href });
                } else {
                    navigator.clipboard.writeText(window.location.href);
                    toast({ title: 'Link copied!' });
                }
            }}>
                <Share2 className="w-5 h-5" />
            </Button>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                        <MoreVertical className="w-5 h-5" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={() => setIsReportDialogOpen(true)} className="text-destructive">
                        <Flag className="mr-2 h-4 w-4" /> Report Series
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
         </div>
      </header>

      <main className="container mx-auto max-w-4xl pb-24 md:pb-32 px-4">
        <section className="flex flex-col md:flex-row gap-8 md:gap-12 mb-12">
          <div className="md:w-5/12 lg:w-4/12 flex-shrink-0 mx-auto max-w-[300px] md:max-w-none w-full">
             <AspectRatio ratio={3 / 4} className="rounded-2xl overflow-hidden shadow-2xl shadow-black/40 bg-muted ring-1 ring-white/10">
                 {coverUrl && (
                    <Image
                        src={coverUrl}
                        alt={`Cover for ${manga.title}`}
                        fill
                        className="object-cover"
                        priority
                        sizes="(max-width: 768px) 100vw, 400px"
                    />
                )}
            </AspectRatio>
          </div>
          <div className="flex-1 flex flex-col items-center md:items-start text-center md:text-left">
            <h1 className="font-headline text-3xl md:text-5xl lg:text-6xl font-black text-balance leading-tight">{manga.title}</h1>
            
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 mt-6">
                <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border-2 border-primary/20 p-0.5">
                        <AvatarImage src={authorProfile?.profilePicture || undefined} />
                        <AvatarFallback className="text-xs bg-muted">{(manga.author || "?").charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <Link href={`/account/profile?uid=${manga.authorId}`} className="text-xl font-semibold text-muted-foreground hover:text-primary transition-colors">
                        {manga.author}
                    </Link>
                </div>
            </div>

            <div className="flex items-center gap-6 text-sm font-bold text-muted-foreground mt-6 uppercase tracking-wider">
                <div className="flex items-center gap-2" title="Total reads">
                    <Eye className="w-4 h-4 text-primary"/>
                    <span>{formatCount(manga.viewCount)}</span>
                </div>
                <div className="flex items-center gap-2" title="Likes">
                    <Heart className="w-4 h-4 text-primary"/>
                    <span>{formatCount(manga.likeCount)}</span>
                </div>
                 <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-3 py-1 font-black">
                    {manga.status}
                 </Badge>
            </div>
            
            <p className="text-base md:text-lg text-foreground/70 mt-8 leading-relaxed line-clamp-4 md:line-clamp-none flex-1 max-w-2xl">
                {manga.description}
            </p>

            <div className="flex gap-3 mt-10 w-full sm:w-auto">
                <Button asChild className='flex-1 sm:min-w-[240px] h-14 text-lg font-bold rounded-2xl shadow-lg shadow-primary/20' disabled={!visibleChapters || visibleChapters.length === 0}>
                    <Link href={`/manga/${manga.id}/${visibleChapters?.[0]?.id}`}>
                        <PlayCircle className='mr-2 w-6 h-6'/> Start Reading
                    </Link>
                </Button>
                <Button variant={isBookmarked ? "secondary" : "outline"} size="icon" className="h-14 w-14 rounded-2xl" onClick={handleBookmark}>
                    <Bookmark className={cn("w-6 h-6", isBookmarked && "fill-current")} />
                </Button>
            </div>
          </div>
        </section>
        
        <Tabs defaultValue="chapters" className="w-full">
            <TabsList className="w-full grid grid-cols-2 h-14 bg-muted/30 p-1 rounded-2xl">
                <TabsTrigger value="chapters" className="text-base font-bold rounded-xl data-[state=active]:bg-background">Chapters</TabsTrigger>
                <TabsTrigger value="details" className="text-base font-bold rounded-xl data-[state=active]:bg-background">Details</TabsTrigger>
            </TabsList>
            <TabsContent value="chapters" className="mt-8">
                {areChaptersLoading ? <Skeleton className="h-40 w-full rounded-2xl" /> : 
                visibleChapters && visibleChapters.length > 0 ? (
                    <ul className="space-y-3">
                        {visibleChapters.map((chapter) => {
                            const isLastRead = userProfile?.readingHistory?.find(h => h.chapterId === chapter.id);
                            const effectiveTier = getEffectiveTier(chapter, manga);
                            const unlockStatus = getUnlockStatus(chapter, manga);
                            
                            return (
                                <li key={chapter.id}>
                                    <Link href={`/manga/${manga.id}/${chapter.id}`} className={cn("flex items-center gap-4 p-4 rounded-2xl hover:bg-muted/50 transition-all group border border-transparent", isLastRead ? "bg-primary/5 border-primary/20" : "bg-muted/20 border-border/40")}>
                                        <div className="w-24 h-16 relative flex-shrink-0 overflow-hidden rounded-xl bg-muted shadow-sm">
                                            {chapter.pageImageUrls?.[0] && <Image src={chapter.pageImageUrls[0]} alt="" fill className="object-cover" />}
                                            {effectiveTier > 1 && !isPremium && (
                                                <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center">
                                                    <Lock className="w-5 h-5 text-white" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between mb-1">
                                                <p className="font-bold text-sm leading-tight truncate">Chapter {chapter.chapterNumber}</p>
                                                {!isPremium && <ChapterTierBadge tier={effectiveTier} unlockStatus={unlockStatus} />}
                                            </div>
                                            <p className="text-xs text-muted-foreground line-clamp-1 font-medium">{chapter.title}</p>
                                            <div className="flex items-center text-[10px] text-muted-foreground gap-4 mt-2 font-bold uppercase tracking-wider">
                                                <TimeAgo date={chapter.releaseDate} />
                                                <span className="flex items-center gap-1.5"><Eye className="w-3.5 h-3.5 text-primary"/> {formatCount(chapter.viewCount)}</span>
                                            </div>
                                        </div>
                                    </Link>
                                </li>
                            )
                        })}
                    </ul>
                ) : (
                    <div className="p-16 text-center text-muted-foreground border-2 border-dashed rounded-3xl mt-4 bg-muted/5">
                        <p className="text-xl font-bold">No chapters available yet.</p>
                    </div>
                )}
            </TabsContent>
            <TabsContent value="details" className="mt-8 space-y-10 px-2">
                 <div className="space-y-4">
                    <h4 className="font-headline font-bold text-2xl">Synopsis</h4>
                    <p className="text-lg leading-relaxed text-foreground/80 font-medium">{manga.description}</p>
                 </div>
            </TabsContent>
        </Tabs>
        
        <div className="mt-20 md:mt-28">
            <RecommendationsSection currentMangaId={manga.id} />
        </div>
      </main>
      <ReportDialog
        isOpen={isReportDialogOpen}
        onOpenChange={setIsReportDialogOpen}
        reportedContentId={manga.id}
        contentType="series"
        creatorId={manga.authorId}
      />
    </div>
  );
}
