
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { RECHARGE_PRICE_PER_1000_COINS, CURRENCY_SYMBOL } from '@/lib/monetization';
import { CoinIcon } from './icons/coin';
import { X } from 'lucide-react';

interface RechargeSheetProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  balance: number;
  onRecharge: (amount: number) => void;
}

const rechargeOptions = [
    { coins: 350, bonus: 0 },
    { coins: 700, bonus: 35 },
    { coins: 1400, bonus: 100 },
    { coins: 3500, bonus: 350, popular: true },
    { coins: 7000, bonus: 800 },
    { coins: 14000, bonus: 2000 },
].map(option => ({
    ...option,
    price: (option.coins / 1000) * RECHARGE_PRICE_PER_1000_COINS,
}));

export function RechargeSheet({ isOpen, onOpenChange, balance, onRecharge }: RechargeSheetProps) {
    const [selectedOption, setSelectedOption] = useState<(typeof rechargeOptions)[3]>(rechargeOptions[3]);
    const { toast } = useToast();

    const handleRecharge = () => {
        if (!selectedOption) {
            toast({ variant: 'destructive', title: 'No recharge amount selected' });
            return;
        }

        // In a real app, this would trigger a payment flow.
        onRecharge(selectedOption.coins + selectedOption.bonus);
        toast({ title: `Successfully recharged ${selectedOption.coins + selectedOption.bonus} WCoins!` });
        onOpenChange(false);
    }

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="bg-background text-foreground border-t-border rounded-t-2xl max-h-[90vh] flex flex-col p-0"
        hideClose={true}
      >
        <SheetHeader className="p-4 flex flex-row items-center justify-between border-b">
          <div className="w-8"></div>
          <SheetTitle className="font-bold text-lg text-center">Recharge</SheetTitle>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onOpenChange(false)}>
            <X className="w-5 h-5 text-muted-foreground"/>
            <span className="sr-only">Close</span>
          </Button>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4 pt-4">
          <div className="text-center mb-6 p-6 bg-muted/50 rounded-xl">
              <p className="text-sm text-muted-foreground">Current Balance</p>
              <div className="flex items-center justify-center gap-2 mt-1">
                  <CoinIcon className="w-7 h-7" />
                  <p className="text-4xl font-bold">{balance.toLocaleString()}</p>
              </div>
          </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {rechargeOptions.map((option) => (
                    <div
                        key={option.coins}
                        onClick={() => setSelectedOption(option)}
                        className={cn(
                            "relative flex flex-col items-center justify-center p-3 rounded-xl cursor-pointer transition-all border-2",
                            selectedOption?.coins === option.coins ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                        )}
                    >
                         {option.popular && (
                            <div className="absolute -top-3 bg-primary text-primary-foreground text-xs font-bold px-3 py-0.5 rounded-full">
                                Popular
                            </div>
                        )}
                         {option.bonus > 0 && (
                            <div className="absolute top-2 right-2 bg-green-500/20 text-green-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                +{option.bonus.toLocaleString()}
                            </div>
                        )}

                        <div className="flex items-center gap-2 font-bold text-2xl mt-4">
                           <CoinIcon className="w-6 h-6"/>
                           <span>{option.coins.toLocaleString()}</span>
                        </div>
                        <p className="text-sm font-semibold text-muted-foreground mt-1">{CURRENCY_SYMBOL}{option.price.toFixed(2)}</p>
                    </div>
                ))}
            </div>
             <p className="text-xs text-center text-muted-foreground mt-8 pb-4">
                Transparent Pricing: Bundles include bonus WCoins to maximize your support for creators.
            </p>
        </div>

        <SheetFooter className="p-4 border-t bg-background">
            <Button
                onClick={handleRecharge}
                disabled={!selectedOption}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90 text-lg h-12 rounded-full"
            >
                {selectedOption ? `Purchase for ${CURRENCY_SYMBOL}${selectedOption.price.toFixed(2)}` : 'Select an amount'}
            </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
