'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
    Users, 
    ShieldCheck, 
    Zap, 
    Cpu,
    ArrowRight,
    DollarSign,
    Sparkles,
    Rocket,
    Lightbulb,
    Database,
    Activity,
    Scale,
    FileText
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { 
    MONETIZATION_VIEWS_THRESHOLD, 
    PAYOUT_VALUE_PER_1000_COINS, 
    CURRENCY_SYMBOL,
    RECHARGE_PRICE_PER_1000_COINS
} from "@/lib/monetization";

export default function PitchPage() {
    const handleDownloadPDF = () => {
        if (typeof window !== 'undefined') {
            window.print();
        }
    };

    return (
        <div className="bg-background text-foreground min-h-screen pb-32">
            {/* Hero Section */}
            <section className="relative pt-32 pb-20 overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-primary/10 blur-[120px] rounded-full opacity-50 -z-10"></div>
                <div className="container mx-auto px-4 max-w-6xl text-center">
                    <Badge variant="outline" className="mb-6 border-primary/30 text-primary font-black tracking-widest px-4 py-1.5 rounded-full bg-primary/5">
                        GRANT PROPOSAL 2025
                    </Badge>
                    <h1 className="font-headline text-5xl md:text-8xl font-black tracking-tighter leading-tight mb-8 text-balance">
                        The Next Dimension of <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-indigo-500 to-primary">Digital Storytelling</span>
                    </h1>
                    <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto mb-12 font-medium leading-relaxed text-balance">
                        WebVerse is a hyper-scalable, creator-first platform built for sub-20ms perceived latency and absolute creator equity.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 print:hidden">
                        <Button asChild size="lg" className="h-16 px-10 rounded-2xl text-lg font-black shadow-2xl shadow-primary/20 group">
                            <Link href="/">
                                Live Platform Demo <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
                            </Link>
                        </Button>
                        <Button 
                            variant="outline" 
                            size="lg" 
                            className="h-16 px-10 rounded-2xl text-lg font-black border-border cursor-pointer transition-all active:scale-95"
                            onClick={handleDownloadPDF}
                        >
                            Download Full Proposal
                        </Button>
                    </div>
                </div>
            </section>

            {/* Grant Core Benefits */}
            <section className="container mx-auto px-4 max-w-6xl mb-40">
                 <div className="text-center mb-16">
                    <h2 className="font-headline text-4xl md:text-5xl font-black mb-4 flex items-center justify-center gap-3">
                        <Lightbulb className="text-primary w-8 h-8" />
                        Platform Benefits
                    </h2>
                    <p className="text-muted-foreground font-medium">Why WebVerse is a critical innovation for the global creative economy.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <Card className="border-2 border-primary/20 bg-primary/5 rounded-[32px] overflow-hidden">
                        <CardHeader>
                            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center mb-4"><Rocket className="w-5 h-5" /></div>
                            <CardTitle className="font-bold text-xl">IP Incubation Pipeline</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p className="text-sm leading-relaxed font-medium">
                                <span className="font-black text-primary">The Feature:</span> Unified Multi-Format Publishing (Comics + Novels).
                            </p>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                <span className="font-black text-foreground">The Benefit:</span> Acts as a laboratory for stories to evolve from text to visual media. By hosting both formats in one ecosystem, we maximize creative value and reduce traditional adaptation cycles.
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-2 border-primary/20 bg-primary/5 rounded-[32px] overflow-hidden">
                        <CardHeader>
                            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center mb-4"><Users className="w-5 h-5" /></div>
                            <CardTitle className="font-bold text-xl">Economic Inclusion</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p className="text-sm leading-relaxed font-medium">
                                <span className="font-black text-primary">The Feature:</span> Automated Revenue Infrastructure.
                            </p>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                <span className="font-black text-foreground">The Benefit:</span> Indie studios operate with total transparency. WCoins are instantly divided among team members, ensuring every contributor is paid instantly and fairly without administrative overhead.
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </section>

            {/* Zero-Latency Section */}
            <section className="container mx-auto px-4 max-w-6xl mb-40">
                 <div className="text-center mb-16">
                    <h2 className="font-headline text-4xl md:text-5xl font-black mb-4 flex items-center justify-center gap-3">
                        <Cpu className="text-primary w-8 h-8" />
                        Zero-Latency Architecture
                    </h2>
                    <p className="text-muted-foreground font-medium">Engineered for sub-20ms perceived response times.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <Card className="border-none bg-muted/20 p-8 rounded-[32px] space-y-4">
                        <Activity className="w-10 h-10 text-primary" />
                        <h3 className="text-xl font-bold">Optimistic State Sync</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">Leveraging local persistence to ensure social interactions execute in <strong>0ms locally</strong>, syncing with the cloud in the background.</p>
                    </Card>
                    <Card className="border-none bg-muted/20 p-8 rounded-[32px] space-y-4">
                        <Zap className="w-10 h-10 text-primary" />
                        <h3 className="text-xl font-bold">Edge-Ready Delivery</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">Multi-region serverless deployment ensures that Large Contentful Paint (LCP) occurs at the network edge, minimizing TTFB for a global audience.</p>
                    </Card>
                    <Card className="border-none bg-muted/20 p-8 rounded-[32px] space-y-4">
                        <Database className="w-10 h-10 text-primary" />
                        <h3 className="text-xl font-bold">Non-Blocking I/O</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">Asynchronous write operations keep the UI thread dedicated to the user, ensuring fluid navigation even on high-latency mobile networks.</p>
                    </Card>
                </div>
            </section>

            {/* Economic Equity */}
            <section className="container mx-auto px-4 max-w-6xl mb-40">
                <div className="bg-primary text-primary-foreground rounded-[48px] p-8 md:p-20 relative overflow-hidden shadow-2xl">
                    <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                        <div className="space-y-8">
                            <h2 className="font-headline text-4xl md:text-6xl font-black leading-tight">Fair-Trade <br />Storytelling</h2>
                            <p className="text-lg text-primary-foreground/80 leading-relaxed font-medium">
                                A transparent exchange model that balances platform operations with maximum creator earnings.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="p-6 rounded-3xl bg-white/10 border border-white/20 backdrop-blur-md">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-white/60 mb-2">Purchase Rate</p>
                                    <p className="text-3xl font-black">{CURRENCY_SYMBOL}{RECHARGE_PRICE_PER_1000_COINS.toFixed(2)}</p>
                                    <p className="text-xs font-bold mt-1 text-white/80">per 1,000 WCoins</p>
                                </div>
                                <div className="p-6 rounded-3xl bg-white/10 border border-white/20 backdrop-blur-md">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-white/60 mb-2">Payout Value</p>
                                    <p className="text-3xl font-black">{CURRENCY_SYMBOL}{PAYOUT_VALUE_PER_1000_COINS.toFixed(2)}</p>
                                    <p className="text-xs font-bold mt-1 text-white/80">per 1,000 WCoins</p>
                                </div>
                            </div>
                        </div>
                        <div className="bg-white text-primary rounded-[40px] p-10 space-y-6 shadow-2xl">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-primary/10 rounded-2xl"><Scale className="w-6 h-6 text-primary" /></div>
                                <h4 className="text-xl font-black">Creator Equity</h4>
                            </div>
                            <p className="text-sm text-slate-600 font-medium leading-relaxed">
                                Unlike models that take 50% revenue, WebVerse provides a predictable share of reader support. This stability allows indie studios to plan production budgets with absolute precision.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="container mx-auto px-4 max-w-4xl print:hidden">
                <div className="bg-primary rounded-[48px] p-12 md:p-24 text-center relative overflow-hidden shadow-2xl">
                    <div className="relative z-10 text-white">
                        <h2 className="font-headline text-4xl md:text-6xl font-black mb-8 leading-tight">Ready to launch <br />the next universe?</h2>
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                            <Button asChild variant="secondary" size="lg" className="h-16 px-12 rounded-2xl text-xl font-black shadow-xl w-full sm:w-auto bg-white text-primary hover:bg-white/90">
                                <Link href="/signin">Get Started</Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}