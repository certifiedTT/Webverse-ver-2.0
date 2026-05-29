'use client';

import { RecommendedMangaCard } from "./recommended-manga-card";
import { Button } from "./ui/button";
import Link from "next/link";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "./ui/carousel";
import { useDoc, useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { doc, collection, query, where, limit } from 'firebase/firestore';
import type { Manga } from "@/lib/definitions";
import { useMemo } from "react";

export function RecommendationsSection({ currentMangaId }: { currentMangaId: string }) {
    const firestore = useFirestore();

    const currentMangaRef = useMemoFirebase(() =>
        firestore ? doc(firestore, 'mangas', currentMangaId) : null,
        [firestore, currentMangaId]
    );
    const { data: currentManga, isLoading: isLoadingCurrentManga } = useDoc<Manga>(currentMangaRef);
    
    const recommendationQuery = useMemoFirebase(() => {
        if (!firestore || !currentManga || currentManga.genres.length === 0) return null;
        return query(
            collection(firestore, 'mangas'),
            where('genres', 'array-contains', currentManga.genres[0]),
            limit(10)
        );
    }, [firestore, currentManga?.genres?.[0]]);

    const { data: recommendedManga, isLoading: isLoadingRecommendations } = useCollection<Manga>(recommendationQuery);

    const filteredRecommendations = useMemo(() => {
        return recommendedManga
            ?.filter(manga => manga.id !== currentMangaId)
            .sort(() => 0.5 - Math.random()) || [];
    }, [recommendedManga, currentMangaId]);


    if (isLoadingCurrentManga || isLoadingRecommendations) {
        return null;
    }
    
    if (filteredRecommendations.length === 0) {
        return null;
    }

    return (
        <div className="py-12 border-t mt-8">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">You might also like</h2>
                <Button variant="link" asChild>
                    <Link href="/discover">See all</Link>
                </Button>
            </div>
            
            <Carousel 
                opts={{
                    align: "start",
                    loop: true,
                }}
                className="w-full"
            >
                <CarouselContent className="-ml-4">
                    {filteredRecommendations.map((manga) => (
                        <CarouselItem key={manga.id} className="basis-1/2 md:basis-1/3 pl-4">
                            <RecommendedMangaCard manga={manga} />
                        </CarouselItem>
                    ))}
                </CarouselContent>
                <CarouselPrevious className="hidden sm:flex" />
                <CarouselNext className="hidden sm:flex" />
            </Carousel>
        </div>
    );
}