
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { COINS_PER_PAYOUT_UNIT, CURRENCY_SYMBOL, MINIMUM_PAYOUT_AMOUNT, MONETIZATION_FOLLOWERS_THRESHOLD, MONETIZATION_VIEWS_THRESHOLD, RECHARGE_PRICE_PER_1000_COINS } from '@/lib/monetization';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function MonetizationPolicyPage() {
  return (
    <div className="container mx-auto max-w-2xl py-12">
        <Link href="/more" className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
            <ArrowLeft className="w-4 h-4" />
            Back to More
        </Link>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-3xl">Creator Monetization Policy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 text-foreground/80">
          <section>
            <h2 className="font-bold text-lg mb-2 text-foreground">1. Eligibility</h2>
            <p>To become eligible for monetization, creators must first meet one of the following thresholds on their account:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>{MONETIZATION_VIEWS_THRESHOLD.toLocaleString()} total series views</li>
                <li>{MONETIZATION_FOLLOWERS_THRESHOLD.toLocaleString()} followers</li>
            </ul>
            <p className="mt-2">Once you meet a threshold, monetization will be unlocked on your account.</p>
          </section>
          <section>
            <h2 className="font-bold text-lg mb-2 text-foreground">2. Earning with WCoins and Gifts</h2>
            <p>Readers can purchase WCoins and send them to you as Gifts to show their support. Your earnings are calculated based on the total WCoins received from your fans.</p>
          </section>
           <section>
            <h2 className="font-bold text-lg mb-2 text-foreground">3. Conversion Rates</h2>
            <p>To ensure a stable and sustainable ecosystem, we use the following rates for purchases and payouts:</p>
            <div className="mt-4 space-y-3 bg-muted/30 p-4 rounded-xl border">
                <div>
                    <p className="text-xs font-black uppercase tracking-widest text-primary">Reader Purchase Price</p>
                    <p className="font-bold">1,000 WCoins = {CURRENCY_SYMBOL}{RECHARGE_PRICE_PER_1000_COINS.toFixed(2)}</p>
                </div>
                <div>
                    <p className="text-xs font-black uppercase tracking-widest text-primary">Creator Payout Value</p>
                    <p className="font-bold">1,000 WCoins = {CURRENCY_SYMBOL}1.00 Earned</p>
                </div>
            </div>
            <p className="mt-4 text-sm italic">Note: Payout values remain flat at $1.00 per 1,000 coins regardless of bundle bonuses given to readers during recharge.</p>
          </section>
          <section>
            <h2 className="font-bold text-lg mb-2 text-foreground">4. Payouts</h2>
            <p>Once your Payout Balance reaches a minimum of {CURRENCY_SYMBOL}{MINIMUM_PAYOUT_AMOUNT.toFixed(2)}, you can request a withdrawal from your Creator Hub. Payouts are subject to standard processing times and compliance checks.</p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
