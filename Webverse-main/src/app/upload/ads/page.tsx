'use client'

import { Card, CardContent } from "@/components/ui/card"
import { Megaphone, Sparkles } from "lucide-react"

export default function AdsPage() {
    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div>
                <h1 className="font-headline text-3xl font-black tracking-tight">Ad Management</h1>
                <p className="text-muted-foreground font-medium">Boost your series reach with platform-wide promotions.</p>
            </div>

            <Card className="border-none bg-background shadow-sm rounded-[32px] overflow-hidden">
                <CardContent className="p-16 flex flex-col items-center justify-center text-center space-y-6">
                    <div className="bg-primary/10 p-6 rounded-full">
                        <Megaphone className="w-12 h-12 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black mb-2">Grow Your Audience</h2>
                        <p className="text-muted-foreground max-w-md mx-auto">
                            Creator-led advertising tools are currently in development. You'll soon be able to use your WCoins to feature your series on the home page.
                        </p>
                    </div>
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-400/10 text-yellow-600 rounded-full text-xs font-black uppercase tracking-widest">
                        <Sparkles className="w-3 h-3" />
                        Coming Q2 2026
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
