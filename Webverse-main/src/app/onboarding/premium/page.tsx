
'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, Gem, Loader2 } from 'lucide-react';
import { useUser, useFirestore } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useState } from 'react';

const premiumFeatures = [
    'Download chapters for Offline Reading',
    'Enjoy an ad-free experience',
    'Get early access to new chapters',
    'Exclusive Premium badge on your profile',
];

export default function PremiumOnboardingPage() {
    const router = useRouter();
    const { user } = useUser();
    const firestore = useFirestore();
    const [isFinishing, setIsFinishing] = useState(false);

    const finishOnboarding = async (targetPath: string) => {
        if (!user) {
            router.push(targetPath);
            return;
        }

        setIsFinishing(true);
        try {
            const profileRef = doc(firestore, 'user_profiles', user.uid);
            await setDoc(profileRef, { 
                hasCompletedOnboarding: true,
                joinDate: new Date().toISOString()
            }, { merge: true });
            
            router.push(targetPath);
        } catch (error) {
            console.error("Failed to mark onboarding as complete:", error);
            // Soft failure: navigate anyway so the user isn't stuck
            router.push(targetPath);
        }
    }

    return (
        <Card className="w-full max-w-lg">
            <CardHeader className="text-center">
                <div className="mx-auto bg-yellow-400/10 text-yellow-300 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                    <Gem className="w-8 h-8" />
                </div>
                <CardTitle className="font-headline text-3xl">Unlock the Full Experience</CardTitle>
                <CardDescription>Supercharge your reading with WebVerse Premium.</CardDescription>
            </CardHeader>
            <CardContent>
                <ul className="space-y-3">
                    {premiumFeatures.map((feature) => (
                        <li key={feature} className="flex items-start text-sm md:text-base">
                            <Check className="h-5 w-5 text-primary mr-2 flex-shrink-0 mt-0.5" />
                            <span>{feature}</span>
                        </li>
                    ))}
                </ul>
            </CardContent>
            <CardFooter className="flex-col gap-2">
                <Button className="w-full h-12 rounded-xl font-bold" onClick={() => finishOnboarding('/subscribe')} disabled={isFinishing}>
                    {isFinishing ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <Gem className="mr-2 h-4 w-4" />}
                    View Premium Plans
                </Button>
                <Button variant="ghost" className="w-full h-12 rounded-xl font-medium text-muted-foreground" onClick={() => finishOnboarding('/')} disabled={isFinishing}>
                    {isFinishing ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
                    Continue with Free Plan
                </Button>
            </CardFooter>
        </Card>
    );
}
