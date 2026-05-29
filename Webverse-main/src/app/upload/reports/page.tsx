
'use client'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { ShieldAlert, Flag, CheckCircle2, Clock } from "lucide-react"
import { useUser, useFirestore, useMemoFirebase, useCollection } from "@/firebase"
import { collection, query, where, orderBy, limit } from "firebase/firestore"
import type { Report } from "@/lib/definitions"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { TimeAgo } from "@/components/time-ago"

export default function ReportsPage() {
    const { user } = useUser();
    const firestore = useFirestore();

    // Fetches reports where the current user is the "owner" (userId security gate)
    // For a creator, this shows reports regarding their work that they have permission to see.
    const userReportsQuery = useMemoFirebase(() => 
        user ? query(
            collection(firestore, 'reports'),
            where('userId', '==', user.uid), // <-- THIS IS THE SECURITY GATE
            orderBy('timestamp', 'desc'),
            limit(20)
        ) : null,
    [firestore, user]);

    const { data: reports, isLoading } = useCollection<Report>(userReportsQuery);

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div>
                <h1 className="font-headline text-3xl font-black tracking-tight">Content Reports</h1>
                <p className="text-muted-foreground font-medium">Monitor community reports regarding your series.</p>
            </div>

            {isLoading ? (
                <div className="space-y-4">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-40 w-full" />
                </div>
            ) : reports && reports.length > 0 ? (
                <Card className="border-none shadow-sm bg-background overflow-hidden">
                    <CardHeader>
                        <CardTitle className="font-headline font-bold">Recent Reports</CardTitle>
                        <CardDescription>Address any violations or concerns flagged by readers.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="pl-6">Reason</TableHead>
                                    <TableHead>Content Type</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right pr-6">Date</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {reports.map(report => (
                                    <TableRow key={report.id}>
                                        <TableCell className="pl-6">
                                            <div className="flex items-center gap-2">
                                                <Flag className="w-3.5 h-3.5 text-destructive" />
                                                <span className="font-bold">{report.reason}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell><Badge variant="outline" className="uppercase text-[9px]">{report.contentType}</Badge></TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-1.5">
                                                {report.status === 'pending' ? <Clock className="w-3 h-3 text-yellow-500" /> : <CheckCircle2 className="w-3 h-3 text-green-500" />}
                                                <span className="text-xs capitalize font-medium">{report.status}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right pr-6 text-xs text-muted-foreground">
                                            <TimeAgo date={report.timestamp} />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            ) : (
                <Card className="border-none bg-background shadow-sm rounded-[32px] overflow-hidden">
                    <CardContent className="p-16 flex flex-col items-center justify-center text-center space-y-6">
                        <div className="bg-green-500/10 p-6 rounded-full">
                            <CheckCircle2 className="w-12 h-12 text-green-500" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-black mb-2">No Active Reports</h2>
                            <p className="text-muted-foreground max-w-md mx-auto">
                                Great job! Your channel is currently in good standing. Any community reports or policy flags will appear here for your review.
                            </p>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
