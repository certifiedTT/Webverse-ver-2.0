'use client';

import { MangaCard } from "./manga-card";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "./ui/carousel";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Manga } from "@/lib/definitions";
import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { collection, query, where, limit } from "firebase/firestore";
import { Skeleton } from "./ui/skeleton";
import { cn } from "@/lib/utils";

const GenreSectionSkeleton = () => (
     <section>
        <Skeleton className="h-8 w-64 mb-6" />
        <div className="flex space-x-6">
             {[...Array(5)].map((_, i) => (
                <div key={i} className={cn("w-1/2 sm:w-1/3 md:w-1/4 lg:w-1/5 flex-shrink-0", i > 1 && "hidden sm:block", i > 2 && "hidden md:block")}>
                    <Skeleton className="aspect-[3/4] w-full rounded-xl" />
                    <Skeleton className="h-5 w-3/4 mt-3" />
                </div>
             ))}
        </div>
    </section>
)

export function GenreSection({ title, genre }: { title: string, genre: string }) {
    const firestore = useFirestore();

    const mangaForGenreQuery = useMemoFirebase(() => 
        query(
          collection(firestore, 'mangas'), 
          where('genres', 'array-contains', genre),
          limit(10)
        ),
        [firestore, genre]
    );

    const { data: mangaForGenre, isLoading } = useCollection<Manga>(mangaForGenreQuery);

    if (isLoading) {
        return <GenreSectionSkeleton />;
    }

    if (!mangaForGenre || mangaForGenre.length === 0) {
        return null;
    }

    return (
        <section>
            <div className="flex justify-between items-end mb-6">
                <h2 className="font-headline text-2xl md:text-3xl font-bold tracking-tight">{title}</h2>
                <Link href={`/genre/${genre.toLowerCase().replace(/ /g, '-')}`} className="group flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                    See All 
                    <ChevronRight className="w-4 h-4 ml-0.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
            </div>
            
            <Carousel opts={{ align: "start", slidesToScroll: 'auto' }} className="w-full">
                <CarouselContent className="-ml-4">
                    {mangaForGenre.map((manga: Manga) => (
                        <CarouselItem key={manga.id} className="pl-4 basis-1/2 sm:basis-1/3 md:basis-1/4 lg:basis-1/5">
                            <MangaCard manga={manga} />
                        </CarouselItem>
                    ))}
                </CarouselContent>
                <CarouselPrevious className="hidden sm:flex -left-4 md:-left-6 bg-background/80 backdrop-blur-sm border-white/10" />
                <CarouselNext className="hidden sm:flex -right-4 md:-right-6 bg-background/80 backdrop-blur-sm border-white/10" />
            </Carousel>
        </section>
    );
}
