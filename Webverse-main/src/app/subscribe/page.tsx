'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useUser, useFirestore, updateDocumentNonBlocking } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import type { UserProfile } from '@/lib/definitions';
import { doc } from 'firebase/firestore';
import { Check, Gem } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import Link from 'next/link';

const plans = [
    {
        name: 'Reader' as const,
        price: '$0',
        description: 'For casual readers who enjoy free content.',
        features: [
            'Access to a large library of free-to-read series',
            'Community access to comment and discuss',
            'Basic reading experience',
        ],
        cta: 'Continue with Free',
        isPopular: false,
    },
    {
        name: 'Manga-Fan' as const,
        price: '$4.99',
        description: 'For dedicated fans who want the best experience.',
        features: [
            'Everything in Free, plus:',
            'Download chapters for Offline Reading',
            'Ad-free experience across the app',
            'Early access to new chapters',
            'Exclusive Premium badge on your profile',
        ],
        cta: 'Upgrade to Premium',
        isPopular: true,
    },
]

export default function SubscribePage() {
    const { user } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();

    const handleSubscription = (planName: 'Reader' | 'Manga-Fan') => {
        if (!user) {
            router.push('/signin?redirect=/subscribe');
            return;
        }

        const profileRef = doc(firestore, 'user_profiles', user.uid);
        const updatedProfile: Partial<UserProfile> = {
            subscriptionTier: planName
        };

        updateDocumentNonBlocking(profileRef, updatedProfile);

        toast({
            title: 'Subscription Updated!',
            description: `You are now on the ${planName} plan.`,
        });

        router.push('/account/profile');
    }

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="text-center mb-12">
        <h1 className="font-headline text-4xl md:text-6xl font-bold mb-4">
          Go Premium
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Unlock the full WebVerse experience and support the creators who bring these stories to life.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {plans.map((plan) => (
            <Card key={plan.name} className={cn(
                'flex flex-col', 
                plan.isPopular ? 'border-primary ring-2 ring-primary shadow-lg' : ''
            )}>
                {plan.isPopular && (
                    <div className="py-2 px-4 bg-primary text-center text-sm font-bold text-primary-foreground rounded-t-lg">
                        Most Popular
                    </div>
                )}
                <CardHeader>
                    <CardTitle className="font-headline text-3xl">{plan.name}</CardTitle>
                    <CardDescription>{plan.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                    <p className="text-4xl font-bold mb-6">{plan.price}<span className="text-sm font-normal text-muted-foreground">/month</span></p>
                    <ul className="space-y-3">
                        {plan.features.map((feature) => (
                            <li key={feature} className="flex items-start">
                                <Check className="h-5 w-5 text-primary mr-2 flex-shrink-0 mt-0.5" />
                                <span>{feature}</span>
                            </li>
                        ))}
                    </ul>
                </CardContent>
                <CardFooter>
                    {plan.name === 'Reader' ? (
                         <Button asChild className="w-full" variant="secondary">
                            <Link href="/">{plan.cta}</Link>
                         </Button>
                    ) : (
                         <Button 
                            className="w-full" 
                            variant={plan.isPopular ? 'default' : 'secondary'}
                            onClick={() => handleSubscription(plan.name)}
                        >
                            <Gem className='mr-2 h-4 w-4' />
                            {plan.cta}
                        </Button>
                    )}
                   
                </CardFooter>
            </Card>
        ))}
      </div>
    </div>
  );
}