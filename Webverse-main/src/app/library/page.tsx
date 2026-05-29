'use client';

import { useState } from 'react';
import { useUser, useFirestore, useMemoFirebase, useDoc, useCollection } from "@/firebase";
import { doc, collection, query, where } from "firebase/firestore";
import type { UserProfile, Manga } from "@/lib/definitions";
import { MangaCard } from "@/components/manga-card";
import { Bookmark, Download, LogIn, ArrowLeft } from "lucide-react";
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useUI } from '@/context/ui-context';
import { Hint } from '@/components/hint';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useRouter } from 'next/navigation';

const LibrarySkeleton = () => (
    <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-10 w-64 mb-4" />
        <Skeleton className="h-6 w-80 mb-12" />
        <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-3 gap-y-6">
            {[...Array(6)].map((_, i) => (
                <div key={i} className="space-y-2">
                    <Skeleton className="aspect-[3/4] w-full rounded-lg" />
                    <Skeleton className="h-4 w-3/4" />
                </div>
            ))}
        </div>
    </div>
);

const SignedOutLibrary = () => {
    const { openSignInDialog } = useUI();
    return (
        <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <Bookmark className="mx-auto w-12 h-12 text-muted-foreground mb-4" />
            <h2 className="text-2xl font-semibold text-muted-foreground">Sign In to View Your Library</h2>
            <p className="mt-2 text-muted-foreground">Create an account to save your favorite series.</p>
            <Button onClick={openSignInDialog} className="mt-4">
                <LogIn className="mr-2" />
                Sign In
            </Button>
        </div>
    )
};


export default function LibraryPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { openPremiumDialog, isMangaOffline, openSignInDialog } = useUI();

  const [filter, setFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('last-read');

  const userProfileRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'user_profiles', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const favoriteMangaIds = userProfile?.favoriteManga || [];
  
  const savedMangaQuery = useMemoFirebase(() => {
      if (!firestore || favoriteMangaIds.length === 0) return null;
      return query(collection(firestore, 'mangas'), where('__name__', 'in', favoriteMangaIds.slice(0, 30)));
  }, [firestore, favoriteMangaIds]);

  const { data: savedManga, isLoading: areMangaLoading } = useCollection<Manga>(savedMangaQuery);

  if (isUserLoading) {
      return <LibrarySkeleton />;
  }
  
  const isPremium = userProfile?.subscriptionTier === 'Manga-Fan';

  const filteredAndSortedManga = (savedManga || [])
    .filter(manga => {
        if (filter === 'all') return true;
        if (filter === 'downloaded') return isMangaOffline(manga.id);
        return filter === 'completed' ? manga.isCompleted : !manga.isCompleted;
    })
    .sort((a, b) => {
        if (sortOrder === 'alphabetical') {
            return a.title.localeCompare(b.title);
        }
        return 0;
    });

  return (
    <div className="container mx-auto px-4 py-8">
      <header className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft />
        </Button>
        <h1 className="font-headline text-3xl md:text-4xl font-bold flex items-center">
            <Bookmark className="w-8 h-8 mr-3 text-primary" />
            My Library
        </h1>
      </header>

      <section className="mb-8">
        <p className="text-lg text-muted-foreground">
          Your saved series. Never lose your place again.
        </p>
      </section>

      <section>
        {isPremium && (
          <Hint hintId="offline-library-hint">
            Use the "Downloaded" filter to find all series you've saved for Offline Reading.
          </Hint>
        )}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6 p-4 bg-muted/50 rounded-lg">
            <Tabs 
                value={filter}
                onValueChange={(value) => {
                  if (value === 'downloaded') {
                      if (!user) {
                          openSignInDialog();
                          return;
                      }
                      if (!isPremium) {
                        openPremiumDialog();
                        return;
                      }
                  }
                  setFilter(value);
                }}
                className="w-full sm:w-auto"
            >
                <TabsList className="grid w-full grid-cols-4 sm:inline-flex">
                    <TabsTrigger value="all">All</TabsTrigger>
                    <TabsTrigger value="ongoing">Ongoing</TabsTrigger>
                    <TabsTrigger value="completed">Completed</TabsTrigger>
                    <TabsTrigger value="downloaded" className="flex items-center gap-1.5">
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">Downloaded</span>
                        <span className="sm:hidden">Saved</span>
                    </TabsTrigger>
                </TabsList>
            </Tabs>

            <Select onValueChange={setSortOrder} defaultValue='last-read'>
                <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="last-read">Sort by: Last Read</SelectItem>
                    <SelectItem value="alphabetical">Sort by: Alphabetical</SelectItem>
                </SelectContent>
            </Select>
        </div>

        {(isProfileLoading || areMangaLoading) && user ? <LibrarySkeleton /> : 
        !user ? <SignedOutLibrary /> : 
        filteredAndSortedManga.length > 0 ? (
          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-3 gap-y-6">
            {filteredAndSortedManga.map((manga) => (
              <MangaCard key={manga.id} manga={manga} isOffline={isMangaOffline(manga.id)} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <h2 className="text-2xl font-semibold text-muted-foreground">Your Library is Empty</h2>
            <p className="mt-2 text-muted-foreground">
                {filter === 'downloaded' 
                    ? "You haven't downloaded any series for Offline Reading yet." 
                    : "Add series you love to see them here."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
