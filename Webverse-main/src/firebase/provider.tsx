'use client';

import React, { DependencyList, createContext, useContext, ReactNode, useMemo, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase-client';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';

// Internal state for user authentication
interface UserAuthState {
  user: any | null;
  isUserLoading: boolean;
  userError: Error | null;
}

// Combined state for the Firebase context
export interface FirebaseContextState {
  areServicesAvailable: boolean;
  firebaseApp: any | null;
  firestore: any | null;
  auth: any | null;
  user: any | null;
  isUserLoading: boolean;
  userError: Error | null;
}

export interface FirebaseServicesAndUser {
  firebaseApp: any;
  firestore: any;
  auth: any;
  user: any | null;
  isUserLoading: boolean;
  userError: Error | null;
}

export interface UserHookResult { 
  user: any | null;
  isUserLoading: boolean;
  userError: Error | null;
}

export const FirebaseContext = createContext<FirebaseContextState | undefined>(undefined);

export const FirebaseProvider: React.FC<{ children: ReactNode; firebaseApp: any; firestore: any; auth: any }> = ({
  children,
}) => {
  const [userAuthState, setUserAuthState] = useState<UserAuthState>({
    user: null,
    isUserLoading: true,
    userError: null,
  });

  useEffect(() => {
    // 1. Fetch initial session synchronously/asynchronously on mount
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error("FirebaseProvider: getSession error:", error);
        setUserAuthState({ user: null, isUserLoading: false, userError: error });
        return;
      }
      
      const user = session?.user || null;
      const compatUser = user ? {
        uid: user.id,
        email: user.email || '',
        displayName: user.user_metadata?.username || user.email?.split('@')[0] || '',
        photoURL: user.user_metadata?.avatar_url || null,
        emailVerified: !!user.email_confirmed_at,
      } : null;
      
      setUserAuthState({ user: compatUser, isUserLoading: false, userError: null });
    });

    // 2. Subscribe to auth state updates
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        const user = session?.user || null;
        const compatUser = user ? {
          uid: user.id,
          email: user.email || '',
          displayName: user.user_metadata?.username || user.email?.split('@')[0] || '',
          photoURL: user.user_metadata?.avatar_url || null,
          emailVerified: !!user.email_confirmed_at,
        } : null;
        
        setUserAuthState({
          user: compatUser,
          isUserLoading: false,
          userError: null
        });
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const contextValue = useMemo((): FirebaseContextState => {
    const dummyAppObj = { name: '[SupabaseBridge]' };
    return {
      areServicesAvailable: true,
      firebaseApp: dummyAppObj,
      firestore: dummyAppObj,
      auth: dummyAppObj,
      user: userAuthState.user,
      isUserLoading: userAuthState.isUserLoading,
      userError: userAuthState.userError,
    };
  }, [userAuthState]);

  return (
    <FirebaseContext.Provider value={contextValue}>
      <FirebaseErrorListener />
      {children}
    </FirebaseContext.Provider>
  );
};

export const useFirebase = (): FirebaseServicesAndUser => {
  const context = useContext(FirebaseContext);

  if (context === undefined) {
    throw new Error('useFirebase must be used within a FirebaseProvider.');
  }

  const dummyObj = { name: '[SupabaseBridge]' };
  return {
    firebaseApp: dummyObj,
    firestore: dummyObj,
    auth: dummyObj,
    user: context.user,
    isUserLoading: context.isUserLoading,
    userError: context.userError,
  };
};

export const useAuth = (): any => {
  const { auth } = useFirebase();
  return auth;
};

export const useFirestore = (): any => {
  const { firestore } = useFirebase();
  return firestore;
};

export const useFirebaseApp = (): any => {
  const { firebaseApp } = useFirebase();
  return firebaseApp;
};

export function useMemoFirebase<T>(factory: () => T, deps: DependencyList): T {
  return useMemo(factory, deps);
}

export const useUser = (): UserHookResult => { 
  const { user, isUserLoading, userError } = useFirebase(); 
  return { user, isUserLoading, userError };
};
