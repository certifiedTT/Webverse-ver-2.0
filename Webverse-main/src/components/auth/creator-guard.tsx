'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/definitions';
import { Skeleton } from '@/components/ui/skeleton';

interface CreatorGuardProps {
  children: React.ReactNode;
}

/**
 * CreatorGuard protects creator-specific routes.
 * Strictly ensures the user has the 'isCreator' flag.
 * Admins are no longer bypassed; they must use the Admin Dashboard.
 */
export function CreatorGuard({ children }: CreatorGuardProps) {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();

  const userProfileRef = useMemoFirebase(() => 
    user ? doc(firestore, 'user_profiles', user.uid) : null, 
    [firestore, user]
  );
  
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const isLoading = isUserLoading || (user && isProfileLoading);

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.push('/signin?redirect=/upload');
      return;
    }

    // Strict check: Only isCreator allowed. Admin bypass removed.
    const isAuthorized = !!userProfile?.isCreator;
    
    if (!isAuthorized) {
      // If they are an admin, they should go to /admin, otherwise /account/apply
      if (userProfile?.isAdmin) {
        router.push('/admin');
      } else {
        router.push('/account/apply');
      }
    }
  }, [user, userProfile, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-[60vh] w-full flex flex-col items-center justify-center p-8 space-y-6">
        <div className="relative">
            <Skeleton className="h-20 w-20 rounded-2xl animate-pulse" />
            <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        </div>
        <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest animate-pulse">
            Verifying Creator Status
        </p>
      </div>
    );
  }

  const isAuthorized = !!(user && userProfile?.isCreator);

  if (isAuthorized) {
    return <>{children}</>;
  }

  return null;
}
