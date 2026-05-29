'use client';
import { supabase } from '@/lib/supabase-client';

/** Initiate anonymous sign-in (non-blocking). */
export function initiateAnonymousSignIn(authInstance: any): void {
  supabase.auth.signInAnonymously();
}

/** Initiate email/password sign-up (non-blocking). */
export async function initiateEmailSignUp(
  authInstance: any,
  email: string,
  password: string
) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });
  if (error) throw error;
  
  // Return structure compatible with Firebase Auth userCredential
  return { 
    user: { 
      uid: data.user?.id || '', 
      email: data.user?.email || '',
      photoURL: null,
      emailVerified: false,
    } 
  };
}

/** Initiate email/password sign-in (non-blocking). */
export async function initiateEmailSignIn(
  authInstance: any,
  email: string,
  password: string
) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  
  // Return structure compatible with Firebase Auth userCredential
  return { 
    user: { 
      uid: data.user?.id || '', 
      email: data.user?.email || '',
      photoURL: data.user?.user_metadata?.avatar_url || null,
      emailVerified: !!data.user?.email_confirmed_at,
    } 
  };
}

/** Initiate Google sign-in (non-blocking). */
export function initiateGoogleSignIn(authInstance: any): void {
  supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined,
    }
  });
}

/** Initiate Apple sign-in (non-blocking). */
export function initiateAppleSignIn(authInstance: any): void {
  supabase.auth.signInWithOAuth({
    provider: 'apple',
    options: {
      redirectTo: typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined,
    }
  });
}

/** Initiate email verification (non-blocking). */
export function initiateEmailVerification(user: any): void {
  // Supabase automatically handles signup confirmation emails.
}

/** Initiate password reset email (non-blocking). */
export function initiatePasswordResetEmail(
  authInstance: any,
  email: string
): void {
  supabase.auth.resetPasswordForEmail(email, {
    redirectTo: typeof window !== 'undefined' ? `${window.location.origin}/account/settings` : undefined,
  });
}

/** Update user profile (non-blocking). */
export async function updateProfile(user: any, data: { displayName?: string; photoURL?: string }) {
  const { data: updateData, error } = await supabase.auth.updateUser({
    data: {
      username: data.displayName,
      avatar_url: data.photoURL,
    }
  });
  if (error) throw error;
  return updateData;
}
