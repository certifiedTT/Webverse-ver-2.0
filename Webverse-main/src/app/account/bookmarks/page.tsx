
'use client';

import { MangaCard } from "@/components/manga-card";
import { Bookmark, ArrowLeft } from "lucide-react";
import { useUser, useFirestore, useMemoFirebase, useCollection, useDoc } from "@/firebase";
import { collection, query, where, doc } from "firebase/firestore";
import type { Manga, UserProfile } from "@/lib/definitions";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";

const BookmarksSkeleton = () => (
    <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-10 w-64 mb-4" />
        <Skeleton className="h-6 w-80 mb-12" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {[...Array(5)].map((_, i) => (
                <div key={i}>
                    <Skeleton className="aspect-[3/4] w-full rounded-lg" />
                    <Skeleton className="h-6 w-3/4 mt-2" />
                </div>
            ))}
        </div>
    </div>
);

export default function BookmarksPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'user_profiles', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const favoriteMangaIds = userProfile?.favoriteManga || [];

  const bookmarkedMangaQuery = useMemoFirebase(() => {
    if (!firestore || favoriteMangaIds.length === 0) return null;
    return query(collection(firestore, 'mangas'), where('__name__', 'in', favoriteMangaIds.slice(0, 30)));
  }, [firestore, favoriteMangaIds]);

  const { data: bookmarkedManga, isLoading: areMangaLoading } = useCollection<Manga>(bookmarkedMangaQuery);

  const isLoading = isUserLoading || isProfileLoading || (user && areMangaLoading);

  if (isLoading) {
      return <BookmarksSkeleton />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <header className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft />
        </Button>
        <h1 className="font-headline text-4xl md:text-5xl font-bold flex items-center">
            <Bookmark className="w-10 h-10 mr-4 text-primary" />
            My Library
        </h1>
      </header>

      <section className="mb-12">
        <p className="text-lg text-muted-foreground">
          Your saved series. Never lose your place again.
        </p>
      </section>

      <section>
        {bookmarkedManga && bookmarkedManga.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {bookmarkedManga.map((manga) => (
              <MangaCard key={manga.id} manga={manga} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <h2 className="text-2xl font-semibold text-muted-foreground">Your Library is Empty</h2>
            <p className="mt-2 text-muted-foreground">Add series you love to easily find them later.</p>
          </div>
        )}
      </section>
    </div>
  );
}
