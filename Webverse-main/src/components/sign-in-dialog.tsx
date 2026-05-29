'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth, initiateEmailSignIn, useUser, initiateGoogleSignIn, initiateEmailSignUp, setDocumentNonBlocking, initiateAppleSignIn, initiateEmailVerification, initiatePasswordResetEmail } from "@/firebase";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { doc, getFirestore } from "firebase/firestore";
import type { UserProfile } from "@/lib/definitions";
import { getEmailForUsername } from "@/ai/flows/get-email-for-username";
import { checkUsernameExists } from '@/ai/flows/check-username-exists';
import { Eye, EyeOff } from 'lucide-react';

const GoogleIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24">
        <path fill="currentColor" d="M21.35,11.1H12.18V13.83H18.69C18.36,17.64 15.19,19.27 12.19,19.27C8.36,19.27 5,16.25 5,12.5C5,8.75 8.36,5.73 12.19,5.73C15.19,5.73 17.5,6.72 18.25,7.74L20.24,5.73C18.33,3.77 15.48,2.77 12.19,2.77C6.86,2.77 3,7.36 3,12.5C3,17.64 6.86,22.23 12.19,22.23C17.52,22.23 21.7,18.34 21.7,12.72C21.7,11.96 21.54,11.53 21.35,11.1Z" />
    </svg>
);

const AppleIcon = () => (
    <svg role="img" viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-1.84.043-3.343 1.2-4.237 2.992-1.84 3.72-.46 9.71 1.568 12.91.89 1.408 1.917 2.993 3.385 2.993.434 0 1.21-.19 2.05-.19.84 0 1.52.19 1.98.19.646 0 1.74-.93 2.58-2.22.695-1.077 1.1-2.03 1.155-2.14-.04-.017-3.17-.998-3.21-4.78.04-3.33 2.33-4.66 2.45-4.75-.92-.93-2.32-1.05-2.73-1.05zm-.93 1.562c.433-.017.866.215 1.18.526.2.19.46.43.68.7-.38.2-.8.36-1.25.38-.69.04-1.3-.23-1.68-.48-.44-.29-.86-.6-1.04-.9.51-.31 1.11-.53 1.76-.56.12-.01.23-.01.35-.01z"></path></svg>
);

interface SignInDialogProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
}

export function SignInDialog({ isOpen, onOpenChange }: SignInDialogProps) {
    const auth = useAuth();
    const { user } = useUser();
    const { toast } = useToast();

    const [isSignUp, setIsSignUp] = useState(false);
    const [emailOrUsername, setEmailOrUsername] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        if (user && isOpen) {
            onOpenChange(false);
        }
    }, [user, isOpen, onOpenChange]);

    const handleEmailAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!emailOrUsername || !password) {
            toast({
                variant: 'destructive',
                title: "Missing fields",
                description: "Please enter both email/username and password.",
            });
            return;
        }

        setIsSubmitting(true);

        if (isSignUp) {
            if (!username) {
                toast({
                    variant: 'destructive',
                    title: "Missing Username",
                    description: "Please enter a username.",
                });
                setIsSubmitting(false);
                return;
            }
            try {
                const { exists } = await checkUsernameExists({ username });
                if (exists) {
                    toast({
                        variant: 'destructive',
                        title: 'Username Taken',
                        description: 'This username is already in use. Please choose another one.',
                    });
                    setIsSubmitting(false);
                    return;
                }

                const userCredential = await initiateEmailSignUp(auth, emailOrUsername, password);
                if (userCredential?.user) {
                    initiateEmailVerification(userCredential.user);
                    const newUserProfile: UserProfile = {
                        id: userCredential.user.uid,
                        email: userCredential.user.email || '',
                        username: username,
                        profilePicture: userCredential.user.photoURL || null,
                        joinDate: new Date().toISOString(),
                        coins: 20,
                        isCreator: false,
                        isAdmin: false,
                        hasCompletedOnboarding: false,
                    };
                    const db = getFirestore(auth.app);
                    const profileRef = doc(db, 'user_profiles', userCredential.user.uid);
                    setDocumentNonBlocking(profileRef, newUserProfile, { merge: true });
                    toast({
                        title: "Account Created!",
                        description: "A verification email has been sent. Please check your inbox.",
                    });
                }
            } catch (error: any) {
                toast({
                    variant: "destructive",
                    title: "Sign Up Failed",
                    description: error.message || "An unexpected error occurred.",
                });
            } finally {
                setIsSubmitting(false);
            }
        } else {
             try {
                let finalEmail = emailOrUsername;
                if (!emailOrUsername.includes('@')) {
                    const result = await getEmailForUsername({ username: emailOrUsername });
                    if (result.email) {
                        finalEmail = result.email;
                    } else {
                        throw new Error('User not found. Please check your username or email.');
                    }
                }
                await initiateEmailSignIn(auth, finalEmail, password);
            } catch (error: any) {
                if (error.code === 'auth/invalid-credential' || error.message.includes('User not found')) {
                     toast({
                        variant: "destructive",
                        title: "Sign In Failed",
                        description: "Incorrect username, email, or password. Please try again.",
                    });
                } else {
                    toast({
                        variant: "destructive",
                        title: "Sign In Failed",
                        description: error.message || "An unexpected error occurred.",
                    });
                }
            } finally {
                setIsSubmitting(false);
            }
        }
    }

    const handlePasswordReset = async () => {
        if (!emailOrUsername) {
            toast({
                variant: 'destructive',
                title: "Email or Username required",
                description: "Please enter your email address or username to reset your password.",
            });
            return;
        }

        let finalEmail = emailOrUsername;
        try {
            if (!emailOrUsername.includes('@')) {
                 const result = await getEmailForUsername({ username: emailOrUsername });
                 if (result.email) {
                    finalEmail = result.email;
                 } else {
                    throw new Error('User not found.');
                 }
            }
            await initiatePasswordResetEmail(auth, finalEmail);
            toast({
                title: "Password Reset Email Sent",
                description: "Check your inbox for instructions to reset your password.",
            });
        } catch (error: any) {
            toast({
                variant: "destructive",
                title: "Password Reset Failed",
                description: error.message || "An unexpected error occurred.",
            });
        }
    };

    const handleGoogleSignIn = () => {
        if (isSubmitting) return;
        initiateGoogleSignIn(auth);
    };
    
    const handleAppleSignIn = () => {
        if (isSubmitting) return;
        initiateAppleSignIn(auth);
    };

    
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-md">
                 <DialogHeader>
                    <DialogTitle className="font-headline text-3xl">{isSignUp ? 'Create Account' : 'Sign In'}</DialogTitle>
                    <DialogDescription>
                        {isSignUp ? 'Fill in your details to create a new account.' : 'Choose your preferred method to access your account.'}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={isSubmitting}>
                            <GoogleIcon />
                            {isSignUp ? 'Sign up with Google' : 'Sign in with Google'}
                        </Button>
                            <Button variant="outline" className="w-full" onClick={handleAppleSignIn} disabled={isSubmitting}>
                            <AppleIcon />
                            {isSignUp ? 'Sign up with Apple' : 'Sign in with Apple'}
                        </Button>
                    </div>

                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-background px-2 text-muted-foreground">
                                Or continue with
                            </span>
                        </div>
                    </div>

                    <form className="space-y-6" onSubmit={handleEmailAuth}>
                        {isSignUp && (
                            <div className="space-y-2">
                                <Label htmlFor="username-dialog">Username</Label>
                                <Input id="username-dialog" type="text" placeholder="your_username" value={username} onChange={e => setUsername(e.target.value)} required />
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label htmlFor="emailOrUsername-dialog">{isSignUp ? 'Email' : 'Email or Username'}</Label>
                            <Input id="emailOrUsername-dialog" type="text" placeholder={isSignUp ? "you@example.com" : "you@example.com or your_username"} value={emailOrUsername} onChange={e => setEmailOrUsername(e.target.value)} required/>
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="password-dialog">Password</Label>
                                {!isSignUp && (
                                    <Button variant="link" type="button" className="p-0 h-auto text-xs" onClick={handlePasswordReset} disabled={isSubmitting}>
                                        Forgot Password?
                                    </Button>
                                )}
                            </div>
                            <div className="relative">
                                <Input 
                                    id="password-dialog" 
                                    type={showPassword ? "text" : "password"} 
                                    placeholder="••••••••" 
                                    value={password} 
                                    onChange={e => setPassword(e.target.value)} 
                                    required
                                    className="pr-10"
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                    onClick={() => setShowPassword(!showPassword)}
                                    disabled={isSubmitting}
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                                    ) : (
                                        <Eye className="h-4 w-4 text-muted-foreground" />
                                    )}
                                    <span className="sr-only">
                                        {showPassword ? "Hide password" : "Show password"}
                                    </span>
                                </Button>
                            </div>
                        </div>
                        <Button type="submit" className="w-full" disabled={isSubmitting}>{isSubmitting ? 'Submitting...' : (isSignUp ? 'Sign Up' : 'Sign In')}</Button>
                    </form>
                </div>
                 <div className="flex flex-col space-y-4 items-center">
                    <Button variant="link" className="text-muted-foreground" onClick={() => setIsSignUp(!isSignUp)} disabled={isSubmitting}>
                        {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
