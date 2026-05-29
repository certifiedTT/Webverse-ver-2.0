
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Lock, Play, Gem, Clock, Loader2, Sparkles, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useUI } from '@/context/ui-context';
import type { AccessTier, Manga, Chapter } from '@/lib/definitions';
import { getUnlockStatus } from '@/lib/monetization-utils';

interface PaywallGateProps {
    tier: AccessTier;
    manga: Manga;
    chapter: Chapter;
    onAdComplete: () => void;
}

export function PaywallGate({ tier, manga, chapter, onAdComplete }: PaywallGateProps) {
    const { openPremiumDialog } = useUI();
    const [isWatchingAd, setIsWatchingAd] = useState(false);
    const unlockStatus = getUnlockStatus(chapter, manga);

    const handleWatchAd = () => {
        setIsWatchingAd(true);
        // Simulate ad watch time
        setTimeout(() => {
            setIsWatchingAd(false);
            onAdComplete();
        }, 3000);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/95 backdrop-blur-xl animate-in fade-in duration-500">
            <Card className="max-w-md w-full p-8 md:p-12 text-center rounded-[48px] border-none shadow-2xl relative overflow-hidden bg-card">
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/10 rounded-full blur-3xl" />
                <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-primary/10 rounded-full blur-3xl" />
                
                <div className="relative z-10 space-y-8">
                    <div className="mx-auto w-20 h-20 bg-primary/10 text-primary rounded-[32px] flex items-center justify-center shadow-inner">
                        <Lock className="w-10 h-10" />
                    </div>
                    
                    <div>
                        <h2 className="font-headline text-3xl font-black tracking-tight mb-2">Restricted Access</h2>
                        <p className="text-muted-foreground font-medium">
                            {tier === 3 ? "This chapter is currently reserved for WebVerse+ members." : "Unlock this chapter for free by watching a short ad."}
                        </p>
                    </div>

                    <div className="space-y-3 pt-4">
                        {tier === 2 && (
                            <Button 
                                onClick={handleWatchAd} 
                                disabled={isWatchingAd}
                                className="w-full h-16 rounded-[24px] text-lg font-black gap-3 shadow-xl shadow-primary/20"
                            >
                                {isWatchingAd ? (
                                    <><Loader2 className="w-6 h-6 animate-spin" /> Playing Ad...</>
                                ) : (
                                    <><Play className="w-6 h-6 fill-current" /> Watch Ad to Read</>
                                )}
                            </Button>
                        )}

                        <Button 
                            variant="outline" 
                            onClick={openPremiumDialog}
                            className="w-full h-16 rounded-[24px] text-lg font-black gap-3 border-2 border-primary/20 hover:bg-primary/5 hover:text-primary transition-all group"
                        >
                            <Gem className="w-6 h-6 text-primary group-hover:scale-110 transition-transform" />
                            Get WebVerse+
                        </Button>
                    </div>

                    {unlockStatus && (
                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-muted/50 rounded-full text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                            <Clock className="w-3.5 h-3.5" />
                            {unlockStatus}
                        </div>
                    )}

                    <div className="pt-8 border-t border-border/40">
                         <Button asChild variant="ghost" className="rounded-full text-xs font-bold text-muted-foreground">
                            <Link href={`/manga/${manga.id}`}>Return to Series</Link>
                        </Button>
                    </div>
                </div>
            </Card>
        </div>
    );
}
