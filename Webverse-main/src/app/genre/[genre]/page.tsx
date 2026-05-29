'use client';

import { useParams, useRouter } from 'next/navigation';
import { MangaCard } from '@/components/manga-card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, limit } from 'firebase/firestore';
import type { Manga } from '@/lib/definitions';
import { Skeleton } from '@/components/ui/skeleton';

const MangaGridSkeleton = () => (
    <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-3 gap-y-6">
        {[...Array(12)].map((_, i) => (
            <div key={i} className="space-y-2">
                <Skeleton className="aspect-[3/4] w-full rounded-lg" />
                <Skeleton className="h-4 w-3/4" />
            </div>
        ))}
    </div>
);


export default function GenrePage() {
  const { genre } = useParams<{ genre: string }>();
  const router = useRouter();
  const firestore = useFirestore();
  
  const genreName = genre.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

  const mangaForGenreQuery = useMemoFirebase(() => 
    query(
      collection(firestore, 'mangas'), 
      where('genres', 'array-contains', genreName),
      limit(20)
    ),
    [firestore, genreName]
  );
  
  const { data: mangaForGenre, isLoading } = useCollection<Manga>(mangaForGenreQuery);

  return (
    <div className="container mx-auto px-4 py-8">
      <header className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft />
        </Button>
        <h1 className="font-headline text-3xl md:text-4xl font-bold">
          {genreName}
        </h1>
      </header>
      
      <section>
        {isLoading ? <MangaGridSkeleton /> :
        mangaForGenre && mangaForGenre.length > 0 ? (
          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-3 gap-y-6">
            {mangaForGenre.map((manga) => (
              <MangaCard key={manga.id} manga={manga} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <h2 className="text-2xl font-semibold text-muted-foreground">No Titles Found</h2>
            <p className="mt-2 text-muted-foreground">There are no manga for the "{genreName}" genre yet.</p>
          </div>
        )}
      </section>
    </div>
  );
}
