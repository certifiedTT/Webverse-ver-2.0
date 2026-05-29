'use client'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { BarChart3, TrendingUp, Users, Heart, Eye } from "lucide-react"
import { useUser, useDoc, useFirestore, useMemoFirebase } from "@/firebase"
import { doc } from "firebase/firestore"
import type { UserProfile } from "@/lib/definitions"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

const PerformanceMetric = ({ label, value, icon: Icon, color }: { label: string, value: string | number, icon: any, color: string }) => (
    <div className="flex items-center gap-4 p-4 bg-muted/20 rounded-2xl border">
        <div className={cn("p-3 rounded-xl text-white", color)}>
            <Icon className="w-5 h-5" />
        </div>
        <div>
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">{label}</p>
            <p className="text-xl font-black">{value}</p>
        </div>
    </div>
);

export default function PerformancePage() {
    const { user } = useUser();
    const firestore = useFirestore();
    const userProfileRef = useMemoFirebase(() => user ? doc(firestore, 'user_profiles', user.uid) : null, [firestore, user]);
    const { data: userProfile, isLoading } = useDoc<UserProfile>(userProfileRef);

    return (
        <div className="space-y-10 animate-in fade-in duration-500">
            <div>
                <h1 className="font-headline text-3xl font-black tracking-tight">Performance</h1>
                <p className="text-muted-foreground font-medium">Detailed engagement metrics for your channel.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <PerformanceMetric label="Total Views" value={userProfile?.totalViews?.toLocaleString() || 0} icon={Eye} color="bg-blue-500" />
                <PerformanceMetric label="Followers" value={userProfile?.followerCount?.toLocaleString() || 0} icon={Users} color="bg-purple-500" />
                <PerformanceMetric label="Channel Aura" value={userProfile?.coinBalance?.toLocaleString() || 0} icon={Heart} color="bg-pink-500" />
                <PerformanceMetric label="Engagement" value="Live" icon={TrendingUp} color="bg-green-500" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card className="border-none shadow-sm bg-background">
                    <CardHeader>
                        <CardTitle className="font-headline font-bold">Audience Growth</CardTitle>
                        <CardDescription>Views and followers tracking.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-64 flex items-center justify-center border-t">
                        <BarChart3 className="w-12 h-12 text-muted-foreground/20" />
                        <p className="text-muted-foreground text-sm ml-4 italic">Detailed growth trends are generated as your series gains traction.</p>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm bg-background">
                    <CardHeader>
                        <CardTitle className="font-headline font-bold">Top Series</CardTitle>
                        <CardDescription>Most engaged titles.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-sm text-muted-foreground text-center py-20">No active series data to report at this moment.</p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
