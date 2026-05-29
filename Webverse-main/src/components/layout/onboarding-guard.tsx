
'use client';

import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import type { UserProfile } from '@/lib/definitions';
import { doc } from 'firebase/firestore';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Skeleton } from '../ui/skeleton';
import { useIsMobile } from '@/hooks/use-mobile';

const FullPageLoader = () => (
    <div className="flex items-center justify-center h-screen w-screen">
        <Skeleton className="w-24 h-24 rounded-full" />
    </div>
);

/**
 * OnboardingGuard ensures that mobile users complete their profile setup.
 * Desktop users bypass this to see the main interface immediately.
 */
export function OnboardingGuard({ children }: { children: React.ReactNode }) {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const pathname = usePathname();
    const isMobile = useIsMobile();
    const [isChecking, setIsChecking] = useState(true);

    const userProfileRef = useMemoFirebase(() => {
        if (!user) return null;
        return doc(firestore, 'user_profiles', user.uid);
    }, [firestore, user?.uid]);

    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

    const isOnboardingRoute = pathname?.startsWith('/onboarding');
    const isSignInRoute = pathname?.startsWith('/signin') || pathname?.startsWith('/signup');
    const isApplyRoute = pathname?.startsWith('/account/apply');

    useEffect(() => {
        if (isUserLoading || isMobile === undefined) return;

        // If not logged in, no onboarding checks needed
        if (!user) {
            setIsChecking(false);
            return;
        }

        // Allow access to onboarding, auth, or application routes even if incomplete
        if (isOnboardingRoute || isSignInRoute || isApplyRoute) {
            setIsChecking(false);
            return;
        }

        // DESKTOP BYPASS: Onboarding is a mobile-only feature per requirements
        if (!isMobile) {
            setIsChecking(false);
            return;
        }

        // Wait for profile document load attempt for mobile users
        if (isProfileLoading) return;

        // Determine if user has finished the minimum profile setup
        const hasFinishedOnboarding = !!userProfile?.hasCompletedOnboarding;
        
        if (!hasFinishedOnboarding) {
            router.push('/onboarding/genres');
        } else {
            setIsChecking(false);
        }

    }, [user, userProfile?.hasCompletedOnboarding, isUserLoading, isProfileLoading, isOnboardingRoute, isSignInRoute, isApplyRoute, router, pathname, isMobile]);

    // Show loader while determining authorization state for mobile
    if ((isUserLoading || (isMobile && isProfileLoading) || isChecking) && !isOnboardingRoute && !isSignInRoute && !isApplyRoute && user) {
        return <FullPageLoader />;
    }

    return <>{children}</>;
}
