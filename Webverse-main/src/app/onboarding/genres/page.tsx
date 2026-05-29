'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useUser, useFirestore } from '@/firebase';
import { GENRES } from '@/lib/data';
import { doc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

export default function GenreSelectionPage() {
    const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const router = useRouter();
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();

    const toggleGenre = (genre: string) => {
        setSelectedGenres(prev =>
            prev.includes(genre)
                ? prev.filter(g => g !== genre)
                : [...prev, genre]
        );
    };

    const handleSubmit = async () => {
        if (selectedGenres.length < 3) {
            toast({
                variant: 'destructive',
                title: 'Select at least 3 genres',
                description: 'This helps us recommend content you\'ll love.',
            });
            return;
        }

        if (!user) {
             toast({ variant: 'destructive', title: 'You must be signed in.' });
             return;
        }
        
        setIsSubmitting(true);
        const profileRef = doc(firestore, 'user_profiles', user.uid);

        try {
            // Await the write to ensure state is consistent before moving to the next route
            await setDoc(profileRef, {
                id: user.uid,
                email: user.email || '',
                username: user.displayName || user.email?.split('@')[0] || 'User',
                profilePicture: user.photoURL || null,
                joinDate: new Date().toISOString(),
                favoriteGenres: selectedGenres,
                hasCompletedOnboarding: false, // Explicitly false until the final step
            }, { merge: true });
            
            router.push('/onboarding/recommendations');
        } catch (error) {
            toast({ variant: 'destructive', title: 'Failed to save genres. Please try again.' });
            setIsSubmitting(false);
        }
    };

    return (
        <Card className="w-full max-w-lg">
            <CardHeader className="text-center">
                <CardTitle className="font-headline text-3xl">Welcome to WebVerse!</CardTitle>
                <CardDescription>To personalize your experience, please select at least 3 genres you enjoy.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex flex-wrap gap-3 justify-center">
                    {GENRES.map(genre => (
                        <Button
                            key={genre}
                            variant={selectedGenres.includes(genre) ? 'default' : 'outline'}
                            onClick={() => toggleGenre(genre)}
                            className="rounded-full"
                        >
                            {genre}
                        </Button>
                    ))}
                </div>
            </CardContent>
            <CardFooter>
                <Button 
                    className="w-full" 
                    onClick={handleSubmit} 
                    disabled={isSubmitting || selectedGenres.length < 3}
                >
                    {isSubmitting ? <Loader2 className="animate-spin" /> : `Continue (${selectedGenres.length})`}
                </Button>
            </CardFooter>
        </Card>
    );
}
