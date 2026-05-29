
'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { ShieldCheck, Zap, Clock, Lock, RefreshCw, AlertCircle } from 'lucide-react';
import { useFirestore, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { Manga } from '@/lib/definitions';
import { useToast } from '@/hooks/use-toast';

interface MonetizationSettingsDialogProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    manga: Manga;
}

export function MonetizationSettingsDialog({ isOpen, onOpenChange, manga }: MonetizationSettingsDialogProps) {
    const { toast } = useToast();
    const firestore = useFirestore();
    const [config, setConfig] = useState(manga.monetizationConfig || {
        adSystemEnabled: true,
        unlockIntervalDays: 7,
        isMonetizationActive: false
    });
    const [isSaving, setIsSubmitting] = useState(false);

    const handleSave = async () => {
        setIsSubmitting(true);
        try {
            const mangaRef = doc(firestore, 'mangas', manga.id);
            await updateDocumentNonBlocking(mangaRef, {
                monetizationConfig: config
            });
            toast({ title: "Settings Saved", description: "Your monetization model has been updated." });
            onOpenChange(false);
        } catch (e) {
            toast({ variant: 'destructive', title: "Save failed" });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px] rounded-[32px]">
                <DialogHeader>
                    <DialogTitle className="font-headline text-2xl font-black flex items-center gap-3">
                        <ShieldCheck className="w-8 h-8 text-primary" />
                        Monetization Controls
                    </DialogTitle>
                    <DialogDescription className="font-medium">
                        Configure access tiers and paywall logic for "{manga.title}".
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-8 py-4">
                    <div className="flex items-center justify-between p-4 rounded-2xl bg-primary/5 border border-primary/10">
                        <div className="space-y-0.5">
                            <Label className="text-base font-bold flex items-center gap-2">
                                <Zap className="w-4 h-4 text-primary" />
                                Active Monetization
                            </Label>
                            <p className="text-xs text-muted-foreground">Enable Wait-for-Free and Ad-supported access.</p>
                        </div>
                        <Switch 
                            checked={config.isMonetizationActive} 
                            onCheckedChange={(v) => setConfig({...config, isMonetizationActive: v})} 
                        />
                    </div>

                    <div className="space-y-6">
                         <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label className="font-bold">Ad-Supported Access</Label>
                                <p className="text-xs text-muted-foreground">Allow readers to unlock Tier 2 by watching an ad.</p>
                            </div>
                            <Switch 
                                checked={config.adSystemEnabled} 
                                onCheckedChange={(v) => setConfig({...config, adSystemEnabled: v})} 
                            />
                        </div>

                        <div className="space-y-4">
                            <div className="space-y-0.5">
                                <Label className="font-bold flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-muted-foreground" />
                                    Tier Drop Interval
                                </Label>
                                <p className="text-xs text-muted-foreground">How many days before a chapter drops to a lower tier.</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <Input 
                                    type="number" 
                                    className="w-24 h-11 rounded-xl font-bold text-center" 
                                    value={config.unlockIntervalDays} 
                                    onChange={(e) => setConfig({...config, unlockIntervalDays: parseInt(e.target.value) || 7})}
                                />
                                <span className="font-bold text-sm text-muted-foreground uppercase tracking-widest">Days</span>
                            </div>
                        </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-muted/30 border flex gap-3 items-start">
                        <AlertCircle className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                        <p className="text-[10px] leading-relaxed text-muted-foreground uppercase font-black tracking-wider">
                            Changes apply to all future chapters. Existing chapters follow the 30/30/40 ratio logic unless manually locked.
                        </p>
                    </div>
                </div>

                <DialogFooter className="gap-3">
                    <Button variant="ghost" onClick={() => onOpenChange(false)} className="rounded-xl h-12 font-bold">Cancel</Button>
                    <Button onClick={handleSave} disabled={isSaving} className="rounded-xl h-12 px-8 font-black gap-2 shadow-xl shadow-primary/20">
                        {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Apply Settings"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
