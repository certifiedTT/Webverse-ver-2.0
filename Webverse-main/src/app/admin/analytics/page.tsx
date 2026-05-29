'use client';

import { useUser, useFirestore, useDoc, useMemoFirebase, useCollection } from '@/firebase';
import { doc, collection, query, orderBy, limit, Timestamp, where } from 'firebase/firestore';
import type { UserProfile, AdminLog } from '@/lib/definitions';
import { MASTER_ADMIN_UID } from '@/lib/definitions';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { 
    ShieldCheck, 
    ArrowLeft, 
    Clock, 
    Users, 
    Activity, 
    Crown,
    Calendar,
    Filter
} from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { useState, useMemo } from 'react';
import { startOfWeek, endOfWeek, isWithinInterval, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { TimeAgo } from '@/components/time-ago';

const AnalyticsSkeleton = () => (
    <div className="container mx-auto px-4 py-12">
        <Skeleton className="h-10 w-64 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <Skeleton className="h-32 w-full rounded-3xl" />
            <Skeleton className="h-32 w-full rounded-3xl" />
            <Skeleton className="h-32 w-full rounded-3xl" />
        </div>
        <Skeleton className="h-96 w-full rounded-3xl" />
    </div>
);

export default function MasterAnalyticsPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();

    const userProfileRef = useMemoFirebase(() => user ? doc(firestore, 'user_profiles', user.uid) : null, [user?.uid, firestore]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

    const isMasterAdmin = !!(user && user.uid === MASTER_ADMIN_UID);

    const logsQuery = useMemoFirebase(() => 
        isMasterAdmin ? query(collection(firestore, 'admin_logs'), orderBy('timestamp', 'desc'), limit(200)) : null,
    [firestore, isMasterAdmin]);
    const { data: logs, isLoading: areLogsLoading } = useCollection<AdminLog>(logsQuery);

    const weeklyStats = useMemo(() => {
        if (!logs) return [];

        const now = new Date();
        const weekStart = startOfWeek(now);
        const weekEnd = endOfWeek(now);

        const adminMap = new Map<string, { username: string, total: number, actions: Record<string, number> }>();

        logs.forEach(log => {
            const logDate = log.timestamp?.toDate() || new Date(0);
            if (isWithinInterval(logDate, { start: weekStart, end: weekEnd })) {
                const stats = adminMap.get(log.adminUid) || { username: log.adminUsername, total: 0, actions: {} };
                stats.total += 1;
                stats.actions[log.actionType] = (stats.actions[log.actionType] || 0) + 1;
                adminMap.set(log.adminUid, stats);
            }
        });

        return Array.from(adminMap.entries()).map(([uid, stats]) => ({ uid, ...stats }));
    }, [logs]);

    if (isUserLoading || isProfileLoading) return <AnalyticsSkeleton />;
    if (!isMasterAdmin) return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4">
            <ShieldCheck className="w-20 h-20 text-destructive mb-6" />
            <h1 className="text-4xl font-black font-headline">Master Level Only</h1>
            <p className="text-muted-foreground mt-2">Your clearance level does not allow access to audit logs.</p>
            <Button className="mt-8 rounded-xl" onClick={() => router.back()}>Back to Command Center</Button>
        </div>
    );

    return (
        <div className="container mx-auto px-4 py-12 max-w-screen-xl">
            <header className="mb-12">
                <Button variant="ghost" size="sm" onClick={() => router.back()} className="rounded-xl mb-4">
                    <ArrowLeft className="w-4 h-4 mr-2" /> Hub
                </Button>
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                        <Crown className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="font-headline text-4xl font-black tracking-tight">Master Analytics</h1>
                        <p className="text-muted-foreground font-medium">Performance monitoring & administrative audit trail.</p>
                    </div>
                </div>
            </header>

            <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                <Card className="border-none bg-background shadow-sm">
                    <CardHeader className="pb-2"><CardTitle className="text-xs font-black uppercase tracking-widest text-muted-foreground">Total Staff Actions</CardTitle></CardHeader>
                    <CardContent>
                        <p className="text-4xl font-black font-headline">{logs?.length || 0}</p>
                        <p className="text-xs text-muted-foreground mt-1">Audit trail depth: 200 logs</p>
                    </CardContent>
                </Card>
                <Card className="border-none bg-background shadow-sm">
                    <CardHeader className="pb-2"><CardTitle className="text-xs font-black uppercase tracking-widest text-muted-foreground">Active Admins (Week)</CardTitle></CardHeader>
                    <CardContent>
                        <p className="text-4xl font-black font-headline text-primary">{weeklyStats.length}</p>
                        <p className="text-xs text-muted-foreground mt-1">Contribution from {weeklyStats.length} staff</p>
                    </CardContent>
                </Card>
                <Card className="border-none bg-background shadow-sm">
                    <CardHeader className="pb-2"><CardTitle className="text-xs font-black uppercase tracking-widest text-muted-foreground">Highest Velocity</CardTitle></CardHeader>
                    <CardContent>
                        <p className="text-4xl font-black font-headline text-indigo-500">
                            {weeklyStats.length > 0 ? weeklyStats.reduce((prev, curr) => prev.total > curr.total ? prev : curr).total : 0}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">Peak actions by single admin</p>
                    </CardContent>
                </Card>
            </section>

            <div className="space-y-8">
                <Card className="border-none bg-background shadow-sm overflow-hidden">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="font-black">Weekly Performance Summary</CardTitle>
                                <CardDescription>Aggregated workload by administrative personnel.</CardDescription>
                            </div>
                            <Calendar className="w-5 h-5 text-muted-foreground" />
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="pl-6">Administrator</TableHead>
                                    <TableHead>Workload Share</TableHead>
                                    <TableHead>Primary Focus</TableHead>
                                    <TableHead className="text-right pr-6">Total (Week)</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {weeklyStats.length > 0 ? weeklyStats.map(stat => {
                                    const totalOverall = weeklyStats.reduce((acc, s) => acc + s.total, 0);
                                    const primaryAction = Object.entries(stat.actions).reduce((a, b) => a[1] > b[1] ? a : b)[0];
                                    return (
                                        <TableRow key={stat.uid}>
                                            <TableCell className="pl-6">
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="h-8 w-8"><AvatarFallback className="bg-primary/5 text-primary text-[10px] font-black">ST</AvatarFallback></Avatar>
                                                    <span className="font-bold">@{stat.username}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <div className="h-2 flex-1 bg-muted rounded-full overflow-hidden max-w-[100px]">
                                                        <div className="h-full bg-primary" style={{ width: `${(stat.total / totalOverall) * 100}%` }} />
                                                    </div>
                                                    <span className="text-[10px] font-bold text-muted-foreground">{Math.round((stat.total / totalOverall) * 100)}%</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="text-[8px] font-black uppercase border-primary/20 text-primary">{primaryAction.replace('_', ' ')}</Badge>
                                            </TableCell>
                                            <TableCell className="text-right pr-6 font-black font-headline text-lg">{stat.total}</TableCell>
                                        </TableRow>
                                    );
                                }) : (
                                    <TableRow><TableCell colSpan={4} className="text-center py-16 text-muted-foreground italic">No administrative activity recorded this week.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <Card className="border-none bg-background shadow-sm overflow-hidden">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="font-black">Live Audit Trail</CardTitle>
                                <CardDescription>Chronological sequence of all system-wide administrative interventions.</CardDescription>
                            </div>
                            <Activity className="w-5 h-5 text-green-500" />
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="pl-6">Time</TableHead>
                                    <TableHead>Staff Member</TableHead>
                                    <TableHead>Intervention</TableHead>
                                    <TableHead className="text-right pr-6">Subject Target</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {areLogsLoading ? <TableRow><TableCell colSpan={4} className="text-center py-10">Syncing logs...</TableCell></TableRow> : 
                                logs?.length ? logs.map(log => (
                                    <TableRow key={log.id} className="group hover:bg-muted/30 transition-colors">
                                        <TableCell className="pl-6 text-[10px] font-mono text-muted-foreground"><TimeAgo date={log.timestamp} /></TableCell>
                                        <TableCell className="font-bold text-sm">@{log.adminUsername}</TableCell>
                                        <TableCell>
                                            <Badge className={cn("text-[9px] font-black uppercase py-0.5", 
                                                log.actionType.includes('approve') || log.actionType === 'mark_paid' ? "bg-green-500" :
                                                log.actionType.includes('reject') || log.actionType.includes('hide') ? "bg-destructive" :
                                                "bg-indigo-500"
                                            )}>
                                                {log.actionType.replace('_', ' ')}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right pr-6">
                                            <p className="font-bold text-xs truncate max-w-[150px]">{log.targetName}</p>
                                            <p className="text-[8px] font-mono text-muted-foreground uppercase opacity-0 group-hover:opacity-100 transition-opacity">ID: {log.targetId.slice(-8)}</p>
                                        </TableCell>
                                    </TableRow>
                                )) : <TableRow><TableCell colSpan={4} className="text-center py-20 text-muted-foreground italic">System clean. No interventions recorded.</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
