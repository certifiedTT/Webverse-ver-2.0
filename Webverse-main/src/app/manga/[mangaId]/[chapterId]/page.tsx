
'use client';

import { notFound, useParams, useRouter } from 'next/navigation';
import { getImageById } from '@/lib/data';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight, Heart, MessageSquare, Loader2, ArrowDown, Bookmark, Lock } from 'lucide-react';
import { useEffect, useRef, useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { CommentSection } from '@/components/comment-section';
import { RecommendationsSection } from '@/components/recommendations-section';
import { useDoc, useFirestore, useMemoFirebase, useUser, useCollection } from '@/firebase';
import type { ReadingHistory, UserProfile, Chapter, Manga } from '@/lib/definitions';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { doc, increment, arrayUnion, arrayRemove, collection, query, orderBy } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { ReaderSettings } from '@/components/reader-settings';
import { useUI } from '@/context/ui-context';
import { ReportDialog } from '@/components/report-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { getEffectiveTier } from '@/lib/monetization-utils';
import { PaywallGate } from '@/components/monetization/paywall-gate';

function formatCount(count: number | undefined): string {
    if (count === undefined) return '0';
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
    return count.toString();
}

export default function ChapterReaderPage() {
  const { mangaId, chapterId } = useParams<{ mangaId: string; chapterId: string }>();
  const router = useRouter();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { openPremiumDialog, isMangaOffline, openSignInDialog } = useUI();
  
  const [isUiVisible, setIsUiVisible] = useState(true);
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);
  const [adUnlocked, setAdUnlocked] = useState(false);
  
  const [readingDirection, setReadingDirection] = useState<'ltr' | 'rtl'>('ltr');
  const [pageFit, setPageFit] = useState<'width' | 'height'>('width');
  const [isInfinityMode, setIsInfinityMode] = useState(true);

  const [isLoadingNext, setIsLoadingNext] = useState(false);
  const lastScrollY = useRef(0);
  const hasCountedView = useRef(false);

  const mangaRef = useMemoFirebase(() => doc(firestore, 'mangas', mangaId), [firestore, mangaId]);
  const { data: manga, isLoading: isMangaLoading } = useDoc<Manga>(mangaRef);

  const chapterRef = useMemoFirebase(() => 
    doc(firestore, 'mangas', mangaId, 'chapters', chapterId),
    [firestore, mangaId, chapterId]
  );
  const { data: chapter, isLoading: isChapterLoading } = useDoc<Chapter>(chapterRef);

  const chaptersQuery = useMemoFirebase(() => 
      manga?.id ? query(collection(firestore, 'mangas', manga.id, 'chapters'), orderBy('chapterNumber', 'asc')) : null,
      [firestore, manga?.id]
  );
  const { data: allChapters } = useCollection<Chapter>(chaptersQuery);
  
  const userProfileRef = useMemoFirebase(() => {
    if (!user?.uid) return null;
    return doc(firestore, 'user_profiles', user.uid);
  }, [firestore, user?.uid]);
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  const isPremium = userProfile?.subscriptionTier === 'Manga-Fan';
  const isAuthor = !!(user && manga && (user.uid === manga.authorId || manga.collaboratorIds?.includes(user.uid)));
  const isAdmin = !!userProfile?.isAdmin;

  const effectiveTier = useMemo(() => {
    if (!chapter || !manga) return 1;
    if (isPremium || isAuthor || isAdmin) return 1;
    return getEffectiveTier(chapter, manga);
  }, [chapter, manga, isPremium, isAuthor, isAdmin]);

  const isLocked = effectiveTier > 1 && !adUnlocked;

  useEffect(() => {
    if (user?.uid && userProfile && userProfileRef && manga?.id && chapterId && !isLocked) {
      const existingHistory = userProfile.readingHistory || [];
      if (existingHistory[0]?.mangaId === manga.id && existingHistory[0]?.chapterId === chapterId) return;

      const newHistoryEntry: ReadingHistory = {
        mangaId: manga.id,
        chapterId: chapterId,
        timestamp: new Date().toISOString(),
      };
      
      const updatedHistory = [newHistoryEntry, ...existingHistory.filter(entry => entry.mangaId !== manga.id)];
      updateDocumentNonBlocking(userProfileRef, { readingHistory: updatedHistory.slice(0, 20) });
    }
  }, [user?.uid, userProfileRef, manga?.id, chapterId, isLocked]);

  if (isMangaLoading || isChapterLoading) return <div className="p-20 text-center"><Loader2 className="animate-spin inline mr-2" /> Entering the Verse...</div>;
  if (!manga || !chapter) notFound();

  const pageUrls = [
    ...(chapter.pageImageUrls || []),
    ...(chapter.pageImageIds || []).map(id => getImageById(id)?.imageUrl).filter(Boolean) as string[]
  ];

  return (
    <div className="bg-background text-foreground min-h-screen">
        {isLocked && (
            <PaywallGate 
                tier={effectiveTier} 
                manga={manga} 
                chapter={chapter} 
                onAdComplete={() => { setAdUnlocked(true); toast({ title: "Chapter Unlocked", description: "Enjoy the story!" }); }} 
            />
        )}

        <header className={cn(
          "fixed top-0 left-0 right-0 z-50 p-2 transition-all duration-150 md:top-16",
          isUiVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-full pointer-events-none"
        )}>
            <div className="mx-auto max-w-4xl bg-card/80 backdrop-blur-md rounded-lg shadow-lg flex justify-between items-center h-14 px-4 border border-border/40">
                 <Button variant="ghost" size="icon" onClick={() => router.back()} className="mr-2">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <div className="text-center">
                    <p className="font-semibold text-sm truncate">{manga.title}</p>
                    <p className="text-xs text-muted-foreground">Chapter {chapter.chapterNumber}</p>
                </div>
                 <div className="w-10" />
            </div>
        </header>

        <main className={cn("pt-20 pb-20", isLocked && "blur-xl select-none pointer-events-none")}>
            <div className="flex flex-col items-center" onClick={() => setIsUiVisible(!isUiVisible)}>
                {pageUrls.length > 0 ? pageUrls.map((url, index) => (
                    <div key={`${chapter.id}-page-${index}`} className="w-full flex justify-center bg-muted/10">
                        <Image
                            src={url}
                            alt={`Page ${index + 1}`}
                            width={800}
                            height={1200}
                            className={cn("w-full", pageFit === 'width' ? 'h-auto' : 'h-screen w-auto object-contain')}
                            priority={index < 3}
                        />
                    </div>
                )) : (
                    <div className="w-full bg-muted rounded-lg flex items-center justify-center h-96 my-4">
                        <p className="text-muted-foreground">This chapter has no pages yet.</p>
                    </div>
                )}
            </div>

            <div className="mx-auto max-w-4xl px-4 mt-8">
                <RecommendationsSection currentMangaId={manga.id} />
                <CommentSection mangaId={manga.id} chapterId={chapter.id} />
            </div>
        </main>
        
        <footer className={cn(
          "fixed bottom-0 left-0 right-0 z-50 p-2 transition-all duration-150",
          isUiVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-full pointer-events-none"
        )}>
             <div className="mx-auto max-w-4xl bg-card/80 backdrop-blur-md rounded-lg shadow-lg flex justify-between items-center h-16 px-4 border border-border/40">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
                <div className="flex items-center gap-4">
                    <Button variant="ghost" className="flex flex-col items-center gap-1 text-foreground h-auto px-2 py-1" disabled={isChapterLoading}>
                        <Heart className="w-5 h-5"/>
                        <span className="text-xs font-mono">{formatCount(chapter?.likeCount)}</span>
                    </Button>
                    <ReaderSettings
                        readingDirection={readingDirection} setReadingDirection={setReadingDirection}
                        pageFit={pageFit} setPageFit={setPageFit}
                        isInfinityMode={isInfinityMode} setIsInfinityMode={setIsInfinityMode}
                        hideUi={() => setIsUiVisible(false)} isOffline={isMangaOffline(mangaId)}
                        onDownload={() => {}} onReport={() => setIsReportDialogOpen(true)}
                    />
                </div>
                <div className="w-10" />
            </div>
        </footer>
        <ReportDialog isOpen={isReportDialogOpen} onOpenChange={setIsReportDialogOpen} reportedContentId={chapter.id} contentType="chapter" />
    </div>
  );
}
