'use client';

import { useDoc, useFirestore, useMemoFirebase, useUser, useCollection } from "@/firebase";
import { doc, collection, query, where } from "firebase/firestore";
import type { UserProfile, Manga, ReadingHistory } from "@/lib/definitions";
import { MangaCard } from "./manga-card";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "./ui/carousel";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Skeleton } from "./ui/skeleton";
import { useMemo } from "react";

const ContinueReadingSkeleton = () => (
    <section>
        <Skeleton className="h-8 w-64 mb-6" />
        <div className="flex space-x-4">
            {[...Array(3)].map((_, i) => (
                <div key={i} className="basis-1/3 space-y-2">
                    <Skeleton className="aspect-[3/4] w-full rounded-xl" />
                    <Skeleton className="h-4 w-3/4 mt-2" />
                </div>
            ))}
        </div>
    </section>
);

export function ContinueReading() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const userProfileRef = useMemoFirebase(() => {
        if (!user) return null;
        return doc(firestore, 'user_profiles', user.uid);
    }, [firestore, user?.uid]); // Stable UID dependency

    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);
    
    // Stabilize the list of IDs to prevent listener thrashing
    const readingHistoryIdsKey = useMemo(() => 
        userProfile?.readingHistory?.map(h => h.mangaId).slice(0, 10).join(',') || '', 
        [userProfile?.readingHistory]
    );

    const continueReadingQuery = useMemoFirebase(() => {
        if (!readingHistoryIdsKey) return null;
        const ids = readingHistoryIdsKey.split(',');
        return query(collection(firestore, 'mangas'), where('__name__', 'in', ids));
    }, [firestore, readingHistoryIdsKey]);
    
    const { data: mangaData, isLoading: areMangaLoading } = useCollection<Manga>(continueReadingQuery);

    if (isUserLoading || (user && (isProfileLoading || areMangaLoading))) {
        return <ContinueReadingSkeleton />;
    }

    if (!user || !userProfile?.readingHistory || userProfile.readingHistory.length === 0 || !mangaData) {
        return null;
    }

    const mangaDataMap = new Map(mangaData.map(m => [m.id, m]));

    const continueReadingItems = userProfile.readingHistory
        .map(historyItem => {
            const manga = mangaDataMap.get(historyItem.mangaId);
            return manga ? { manga, historyItem } : null;
        })
        .filter((item): item is NonNullable<typeof item> => !!item);
        
    const latestHistoryMap = new Map<string, { manga: Manga, historyItem: ReadingHistory }>();
    for (const item of continueReadingItems) {
        if (!latestHistoryMap.has(item.manga.id)) {
            latestHistoryMap.set(item.manga.id, item);
        }
    }
    const finalItems = Array.from(latestHistoryMap.values());

    if (finalItems.length === 0) {
        return null;
    }

    return (
        <section>
            <div className="flex justify-between items-end mb-6">
                <div className="flex items-center gap-2">
                    <h2 className="font-headline text-2xl md:text-3xl font-bold tracking-tight">Continue Reading</h2>
                </div>
                <Link href="/library" className="group flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                    Library 
                    <ChevronRight className="w-4 h-4 ml-0.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
            </div>
            
            <Carousel opts={{ align: "start", slidesToScroll: 'auto' }} className="w-full">
                <CarouselContent className="-ml-3">
                    {finalItems.map(({ manga, historyItem }) => (
                        <CarouselItem key={manga.id} className="pl-3 basis-1/3 md:basis-1/4 lg:basis-1/5 xl:basis-1/6">
                            <MangaCard manga={manga} href={`/manga/${historyItem.mangaId}/${historyItem.chapterId}`} />
                        </CarouselItem>
                    ))}
                </CarouselContent>
                <CarouselPrevious className="hidden sm:flex -left-4 md:-left-6 bg-background/80 backdrop-blur-sm border-white/10" />
                <CarouselNext className="hidden sm:flex -right-4 md:-right-6 bg-background/80 backdrop-blur-sm border-white/10" />
            </Carousel>
        </section>
    );
}