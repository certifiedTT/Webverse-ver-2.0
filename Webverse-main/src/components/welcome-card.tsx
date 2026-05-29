'use client';

import { useLocalStorage } from 'usehooks-ts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Library, LogIn, UserPlus, X } from 'lucide-react';
import { useUI } from '@/context/ui-context';

export function WelcomeCard() {
    const [showWelcome, setShowWelcome] = useLocalStorage('showWelcomeCard', true);
    const { openSignInDialog } = useUI();

    if (!showWelcome) {
        return null;
    }

    return (
        <section>
            <Card className="bg-muted/30 border-white/5 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4">
                    <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowWelcome(false)}
                    >
                        <X className="h-4 w-4" />
                        <span className="sr-only">Dismiss</span>
                    </Button>
                </div>
                <CardHeader className="pb-2">
                    <CardTitle className="font-headline text-3xl md:text-4xl font-bold">Welcome to WebVerse</CardTitle>
                    <CardDescription className="text-base max-w-2xl">Dive into countless stories from creators around the globe. Your universe of comics, manga, and manhwa starts here.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
                        <div className="flex flex-col items-center text-center space-y-2">
                            <div className="bg-primary/10 p-3 rounded-full">
                                <UserPlus className="w-6 h-6 text-primary" />
                            </div>
                            <p className="font-bold">Join Us</p>
                            <p className="text-sm text-muted-foreground">Sign up to build your personal library.</p>
                        </div>
                        <div className="flex flex-col items-center text-center space-y-2">
                            <div className="bg-primary/10 p-3 rounded-full">
                                <Library className="w-6 h-6 text-primary" />
                            </div>
                            <p className="font-bold">Build Your Library</p>
                            <p className="text-sm text-muted-foreground">Save your favorite series for later.</p>
                        </div>
                        <div className="flex flex-col items-center text-center space-y-2">
                            <div className="bg-primary/10 p-3 rounded-full">
                                <LogIn className="w-6 h-6 text-primary" />
                            </div>
                            <p className="font-bold">Go Premium</p>
                            <p className="text-sm text-muted-foreground">Enjoy early access and offline reading.</p>
                        </div>
                    </div>
                     <div className="mt-8">
                        <Button onClick={openSignInDialog} size="lg" className="rounded-full px-8">
                            Get Started Now
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </section>
    );
}
