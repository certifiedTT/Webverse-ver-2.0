'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useUser, useFirestore, useDoc, useMemoFirebase, updateDocumentNonBlocking, useCollection } from '@/firebase';
import { Manga, UserProfile } from '@/lib/definitions';
import { arrayUnion, doc, query, collection, where, limit } from 'firebase/firestore';
import { Loader2, CheckCircle } from 'lucide-react';
import Image from 'next/image';
import { getImageById } from '@/lib/data';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

const RecommendationSkeleton = () => (
    <div className="grid grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
            <div key={i}>
                <Skeleton className="aspect-[3/4] w-full" />
            </div>
        ))}
    </div>
);

export default function RecommendationsPage() {
    const [selectedMangaIds, setSelectedMangaIds] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const router = useRouter();
    const { user } = useUser();
    const firestore = useFirestore();

    const userProfileRef = useMemoFirebase(() => {
        if (!user?.uid || !firestore) return null;
        return doc(firestore, 'user_profiles', user.uid);
    }, [firestore, user?.uid]);
    
    const { data: userProfile, isLoading: isLoadingProfile } = useDoc<UserProfile>(userProfileRef);

    const recommendationsQuery = useMemoFirebase(() => {
        if (!firestore || !userProfile?.favoriteGenres || userProfile.favoriteGenres.length === 0) return null;
        const genresForQuery = userProfile.favoriteGenres.slice(0, 10);
        return query(
            collection(firestore, 'mangas'),
            where('genres', 'array-contains-any', genresForQuery),
            limit(12)
        );
    }, [firestore, userProfile?.favoriteGenres?.join(',')]);

    const { data: recommendedManga, isLoading: isLoadingManga } = useCollection<Manga>(recommendationsQuery);

    const shuffledManga = useMemo(() => {
        return recommendedManga?.sort(() => 0.5 - Math.random()).slice(0, 6) || [];
    }, [recommendedManga]);

    const toggleMangaSelection = (mangaId: string) => {
        setSelectedMangaIds(prev =>
            prev.includes(mangaId)
                ? prev.filter(id => id !== mangaId)
                : [...prev, mangaId]
        );
    };

    const handleContinue = async () => {
        if (!user || !userProfileRef) return;
        setIsSubmitting(true);
        if (selectedMangaIds.length > 0) {
            updateDocumentNonBlocking(userProfileRef, {
                favoriteManga: arrayUnion(...selectedMangaIds),
            });
        }
        router.push('/onboarding/premium');
    };

    const isLoading = isLoadingProfile || isLoadingManga;

    return (
        <Card className="w-full max-w-2xl">
            <CardHeader className="text-center">
                <CardTitle className="font-headline text-3xl">Here are some recommendations!</CardTitle>
                <CardDescription>Add a few series to your Library to get started. You can change this anytime.</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading || shuffledManga.length === 0 ? (
                    <RecommendationSkeleton />
                ) : (
                    <div className="grid grid-cols-3 gap-4">
                        {shuffledManga.map(manga => {
                            const image = getImageById(manga.coverImageId);
                            const isSelected = selectedMangaIds.includes(manga.id);
                            return (
                                <button key={manga.id} onClick={() => toggleMangaSelection(manga.id)} className="relative rounded-md overflow-hidden group">
                                    {image && <Image src={image.imageUrl} alt={manga.title} width={200} height={300} className="w-full h-auto aspect-[3/4] object-cover" />}
                                    <div className={cn("absolute inset-0 bg-black/50 transition-opacity", isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100')} />
                                    {isSelected && <CheckCircle className="absolute top-2 right-2 text-white bg-primary rounded-full" />}
                                    <p className="absolute bottom-0 left-0 right-0 p-2 text-white text-xs font-bold bg-gradient-to-t from-black/80 to-transparent truncate">{manga.title}</p>
                                </button>
                            );
                        })}
                    </div>
                )}
            </CardContent>
            <CardFooter className="flex-col gap-4">
                <Button className="w-full" onClick={handleContinue} disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="animate-spin" /> : "Continue"}
                </Button>
                <Button variant="link" onClick={() => router.push('/onboarding/premium')} disabled={isSubmitting}>Skip for now</Button>
            </CardFooter>
        </Card>
    );
}