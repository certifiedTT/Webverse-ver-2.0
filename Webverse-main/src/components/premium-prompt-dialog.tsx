
'use client';

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, Gem } from "lucide-react";
import { useRouter } from "next/navigation";

interface PremiumPromptDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const premiumFeatures = [
    'Download chapters for Offline Reading',
    'Enjoy an ad-free reading experience',
    'Get early access to new chapters',
    'Exclusive Premium badge on your profile',
]

export function PremiumPromptDialog({ isOpen, onOpenChange }: PremiumPromptDialogProps) {
  const router = useRouter();

  const handleUpgrade = () => {
    router.push('/subscribe');
    onOpenChange(false);
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
           <div className="mx-auto bg-yellow-400/10 text-yellow-300 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                <Gem className="w-8 h-8" />
            </div>
          <DialogTitle className="text-center font-headline text-2xl">Unlock WebVerse Premium</DialogTitle>
        </DialogHeader>
        
        <div className="py-4">
             <ul className="space-y-3">
                {premiumFeatures.map((feature) => (
                    <li key={feature} className="flex items-start">
                        <Check className="h-5 w-5 text-primary mr-2 flex-shrink-0 mt-0.5" />
                        <span>{feature}</span>
                    </li>
                ))}
            </ul>
        </div>
        
        <DialogFooter className="flex-col gap-2">
            <Button onClick={handleUpgrade} className="w-full">
                Go Premium for $4.99/mo
            </Button>
            <Button onClick={() => onOpenChange(false)} variant="ghost" className="w-full">
                Continue with Free
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
