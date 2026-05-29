'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import React, { useState } from 'react';
import { useFirestore, useUser, updateDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase';
import { doc, getDoc, serverTimestamp, collection } from 'firebase/firestore';
import { Loader2, TicketPercent } from 'lucide-react';
import { addDays } from 'date-fns';

interface RedeemCodeDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

const formSchema = z.object({
  code: z.string().length(8, 'Code must be 8 characters long.'),
});

export function RedeemCodeDialog({ isOpen, onOpenChange }: RedeemCodeDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();
  const [isRedeeming, setIsRedeeming] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      code: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user || !firestore) return;
    
    setIsRedeeming(true);
    const code = values.code.toUpperCase();

    try {
        const promoRef = doc(firestore, 'promo_codes', code);
        const promoSnap = await getDoc(promoRef);

        if (!promoSnap.exists()) {
            toast({
                variant: 'destructive',
                title: 'Invalid Code',
                description: 'The code you entered does not exist in our system.',
            });
            setIsRedeeming(false);
            return;
        }

        const promoData = promoSnap.data();
        
        // STRICT SECURITY CHECK: Prevent code reuse
        if (promoData.isUsed === true) {
            toast({
                variant: 'destructive',
                title: 'Redemption Denied',
                description: 'This code has already been redeemed by another user.',
            });
            setIsRedeeming(false);
            return;
        }

        const durationDays = promoData.duration === 'week' ? 7 : 30;
        const expirationDate = addDays(new Date(), durationDays).toISOString();

        // 1. Atomically mark as used
        updateDocumentNonBlocking(promoRef, {
            isUsed: true,
            usedBy: user.uid,
            usedAt: serverTimestamp()
        });

        // 2. Grant Premium
        const userRef = doc(firestore, 'user_profiles', user.uid);
        updateDocumentNonBlocking(userRef, {
            subscriptionTier: 'Manga-Fan',
            isPromoPremium: true,
            premiumUntil: expirationDate
        });

        // 3. Notify user
        addDocumentNonBlocking(collection(firestore, 'user_profiles', user.uid, 'notifications'), {
            recipientId: user.uid,
            type: 'system',
            message: `Success! You've redeemed a ${promoData.duration} Premium code. Enjoy!`,
            timestamp: serverTimestamp(),
            isRead: false
        });

        toast({
            title: 'Code Redeemed!',
            description: `You now have ${promoData.duration} of Premium access.`,
        });

        onOpenChange(false);
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Redemption Error',
            description: 'Could not process code at this time.',
        });
    } finally {
        setIsRedeeming(false);
    }
  }
  
  React.useEffect(() => {
    if (!isOpen) form.reset();
  }, [isOpen, form]);


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <div className="mx-auto bg-primary/10 text-primary w-12 h-12 rounded-2xl flex items-center justify-center mb-4">
              <TicketPercent className="w-6 h-6" />
          </div>
          <DialogTitle className="text-center font-headline text-2xl">Redeem Code</DialogTitle>
          <DialogDescription className="text-center">
            Enter your 8-character promo code to unlock exclusive rewards.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input 
                        placeholder="e.g. AB12XY78" 
                        {...field}
                        maxLength={8}
                        className="h-14 text-center text-2xl font-mono font-black tracking-widest uppercase rounded-2xl"
                        autoCapitalize="characters"
                        disabled={isRedeeming}
                        onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                    />
                  </FormControl>
                  <FormMessage className="text-center" />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" className="w-full h-12 text-lg font-bold rounded-xl" disabled={isRedeeming}>
                {isRedeeming ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Redeem Now'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}