'use client';

import { useUser, useFirestore, useDoc, useMemoFirebase, useCollection, updateDocumentNonBlocking, addDocumentNonBlocking, setDocumentNonBlocking } from '@/firebase';
import { doc, collection, query, where, serverTimestamp, limit, or, getDocs, orderBy } from 'firebase/firestore';
import type { UserProfile, CreatorApplication, Report, Manga, PayoutRequest, PromoCode } from '@/lib/definitions';
import { MASTER_ADMIN_UID } from '@/lib/definitions';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { 
    AlertTriangle, 
    ShieldCheck, 
    Check, 
    X, 
    ArrowLeft, 
    Users, 
    FileCheck, 
    Search, 
    UserCog, 
    UserMinus, 
    UserPlus, 
    Loader2, 
    Flag, 
    BarChart3, 
    DollarSign, 
    LayoutGrid, 
    Star, 
    EyeOff,
    HandCoins,
    Crown,
    Eye,
    TicketPercent,
    Copy,
    Zap
} from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { logAdminAction } from '@/lib/admin-actions';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { TimeAgo } from '@/components/time-ago';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const StatCard = ({ title, value, icon: Icon }: { title: string, value: string | number, icon: any }) => (
    <Card className="border-none shadow-sm bg-background">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{title}</CardTitle>
            <div className="p-2 bg-primary/5 rounded-lg text-primary">
                {Icon && <Icon className="w-4 h-4" />}
            </div>
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-black font-headline">{value}</div>
        </CardContent>
    </Card>
);

const AdminSkeleton = () => (
    <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-10 w-64 mb-2" />
        <Skeleton className="h-5 w-80 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
        <Card className="border-none shadow-sm bg-background">
            <CardHeader><Skeleton className="h-8 w-48" /></CardHeader>
            <CardContent><Skeleton className="h-64 w-full" /></CardContent>
        </Card>
    </div>
);

const AccessDenied = () => (
    <div className="container mx-auto px-4 py-8 text-center flex flex-col items-center justify-center min-h-[60vh]">
        <AlertTriangle className="w-16 h-16 text-destructive mb-4" />
        <h1 className="font-headline text-3xl font-bold">Access Denied</h1>
        <p className="text-lg text-muted-foreground mt-2">You do not have permission to view this page.</p>
        <Button variant="outline" className="mt-8 rounded-xl" asChild>
            <Link href="/">Return Home</Link>
        </Button>
    </div>
);

export default function AdminPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    
    // UI States
    const [searchType, setSearchType] = useState<'all' | 'username' | 'email'>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [foundUser, setFoundUser] = useState<UserProfile | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    
    // Promo Code States
    const [promoDuration, setPromoDuration] = useState<'week' | 'month'>('month');
    const [isGeneratingPromo, setIsGeneratingPromo] = useState(false);

    const userProfileRef = useMemoFirebase(() => user ? doc(firestore, 'user_profiles', user.uid) : null, [user?.uid, firestore]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/signin?redirect=/admin');
        }
    }, [user, isUserLoading, router]);

    // Role Logic
    const isMasterAdmin = !!(user && user.uid === MASTER_ADMIN_UID);
    const isStaff = !!(user && (userProfile?.isAdmin === true || isMasterAdmin));

    // Platform Data Queries
    const pendingAppsQuery = useMemoFirebase(() => 
        (isStaff && firestore) ? query(collection(firestore, 'creator_applications'), where('status', '==', 'pending'), limit(50)) : null,
    [firestore, isStaff]);
    const { data: pendingApplications, isLoading: arePendingLoading } = useCollection<CreatorApplication>(pendingAppsQuery);

    const payoutRequestsQuery = useMemoFirebase(() => 
        (isStaff && firestore) ? query(collection(firestore, 'payout_requests'), where('status', '==', 'pending'), orderBy('requestedAt', 'desc'), limit(50)) : null,
    [firestore, isStaff]);
    const { data: payoutRequests, isLoading: arePayoutsLoading } = useCollection<PayoutRequest>(payoutRequestsQuery);

    const reportsQuery = useMemoFirebase(() => 
        (isStaff && firestore) ? query(collection(firestore, 'reports'), where('status', '==', 'pending'), orderBy('timestamp', 'desc'), limit(50)) : null,
    [firestore, isStaff]);
    const { data: activeReports, isLoading: areReportsLoading } = useCollection<Report>(reportsQuery);

    const seriesQuery = useMemoFirebase(() => 
        (isStaff && firestore) ? query(collection(firestore, 'mangas'), orderBy('viewCount', 'desc'), limit(50)) : null,
    [firestore, isStaff]);
    const { data: allSeries, isLoading: areSeriesLoading } = useCollection<Manga>(seriesQuery);

    const promoCodesQuery = useMemoFirebase(() => 
        (isMasterAdmin && firestore) ? query(collection(firestore, 'promo_codes'), orderBy('createdAt', 'desc'), limit(50)) : null,
    [firestore, isMasterAdmin]);
    const { data: promoCodes, isLoading: areCodesLoading } = useCollection<PromoCode>(promoCodesQuery);

    const adminsQuery = useMemoFirebase(() => 
        (isStaff && firestore) ? query(collection(firestore, 'user_profiles'), where('isAdmin', '==', true), limit(50)) : null,
    [firestore, isStaff]);
    const { data: admins, isLoading: areAdminsLoading } = useCollection<UserProfile>(adminsQuery);

    // Handlers
    const handleSearchUser = async () => {
        if (!searchQuery.trim()) return;
        setIsSearching(true);
        setFoundUser(null);
        try {
            const usersRef = collection(firestore, 'user_profiles');
            let q;
            if (searchType === 'username') {
                q = query(usersRef, where('username', '==', searchQuery.trim()), limit(1));
            } else if (searchType === 'email') {
                q = query(usersRef, where('email', '==', searchQuery.trim()), limit(1));
            } else {
                q = query(usersRef, or(where('username', '==', searchQuery.trim()), where('email', '==', searchQuery.trim())), limit(1));
            }
            
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                setFoundUser({ ...querySnapshot.docs[0].data(), id: querySnapshot.docs[0].id } as UserProfile);
            } else {
                toast({ title: 'User not found' });
            }
        } catch (e) {
            toast({ variant: 'destructive', title: 'Search failed' });
        } finally { setIsSearching(false); }
    }

    const handleToggleAdmin = (targetUser: UserProfile, makeAdmin: boolean) => {
        if (!isMasterAdmin) {
            toast({ variant: 'destructive', title: 'Access Restricted', description: 'Only the Master Admin can manage staff roles.' });
            return;
        }
        if (!makeAdmin && targetUser.id === user?.uid) {
            toast({ variant: 'destructive', title: 'Action Denied', description: 'You cannot revoke your own admin status.' });
            return;
        }
        updateDocumentNonBlocking(doc(firestore, 'user_profiles', targetUser.id), { isAdmin: makeAdmin });
        
        logAdminAction(
            firestore,
            user!.uid,
            userProfile?.username || 'Master',
            'toggle_admin',
            targetUser.id,
            targetUser.username
        );

        toast({ title: makeAdmin ? 'Admin Promoted' : 'Admin Revoked' });
        if (foundUser && foundUser.id === targetUser.id) setFoundUser({ ...foundUser, isAdmin: makeAdmin });
    }

    const handleGeneratePromo = async () => {
        if (!isMasterAdmin || !user) return;
        setIsGeneratingPromo(true);
        try {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            let code = '';
            for (let i = 0; i < 8; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
            
            const promoRef = doc(firestore, 'promo_codes', code);
            setDocumentNonBlocking(promoRef, {
                code,
                duration: promoDuration,
                isUsed: false,
                createdAt: serverTimestamp(),
                createdBy: user.uid
            });

            logAdminAction(
                firestore,
                user.uid,
                userProfile?.username || 'Master',
                'create_promo_code',
                code,
                `${promoDuration} Premium Code`
            );

            toast({ title: 'Promo Code Generated', description: `Code ${code} is ready for use.` });
        } catch (e) {
            toast({ variant: 'destructive', title: 'Generation failed' });
        } finally {
            setIsGeneratingPromo(false);
        }
    }

    const handleProcessPayout = async (request: PayoutRequest) => {
        if (!isStaff) return;
        setUpdatingId(request.id);
        
        try {
            updateDocumentNonBlocking(doc(firestore, 'payout_requests', request.id), { status: 'completed', completedAt: new Date().toISOString() });
            
            const userRef = doc(firestore, 'user_profiles', request.userId);
            const userSnap = await getDocs(query(collection(firestore, 'user_profiles'), where('id', '==', request.userId), limit(1)));
            if (!userSnap.empty) {
                const userData = userSnap.docs[0].data() as UserProfile;
                const updatedHistory = (userData.payoutHistory || []).map(p => 
                    p.id === request.id ? { ...p, status: 'completed' as const, completedAt: new Date().toISOString() } : p
                );
                updateDocumentNonBlocking(userRef, { payoutHistory: updatedHistory });
            }

            logAdminAction(
                firestore,
                user!.uid,
                userProfile?.username || 'Admin',
                'mark_paid',
                request.id,
                `$${request.amount} to @${request.username}`
            );

            toast({ title: "Payout Processed" });
        } catch (e) {
            toast({ variant: 'destructive', title: "Failed to process payout" });
        } finally {
            setUpdatingId(null);
        }
    }

    const handleApplication = async (application: CreatorApplication, newStatus: 'approved' | 'rejected') => {
        if (!user || !isStaff) return;
        setUpdatingId(application.id);
        
        try {
            updateDocumentNonBlocking(doc(firestore, 'creator_applications', application.id), {
                status: newStatus,
                reviewedAt: serverTimestamp(),
                reviewerId: user.uid
            });

            if (newStatus === 'approved') {
                updateDocumentNonBlocking(doc(firestore, 'user_profiles', application.userId), { 
                    isCreator: true,
                    creatorType: application.creatorType
                });
            }

            addDocumentNonBlocking(collection(firestore, 'user_profiles', application.userId, 'notifications'), {
                recipientId: application.userId,
                type: newStatus === 'approved' ? 'creator_approved' : 'creator_rejected',
                message: newStatus === 'approved' ? "Welcome to the WebVerse creator community!" : "Your application was not approved at this time.",
                timestamp: serverTimestamp(),
                isRead: false,
            });

            logAdminAction(
                firestore,
                user.uid,
                userProfile?.username || 'Admin',
                newStatus === 'approved' ? 'approve_creator' : 'reject_creator',
                application.id,
                application.creatorName
            );

            toast({ title: `Application ${newStatus}` });
        } catch (e) {
            toast({ variant: 'destructive', title: 'Error updating application' });
        } finally { setUpdatingId(null); }
    };

    if (isUserLoading || isProfileLoading) return <AdminSkeleton />;
    if (!isStaff) return <AccessDenied />;

    return (
        <div className="container mx-auto px-4 py-12 max-w-screen-xl">
            <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <Button variant="ghost" size="sm" onClick={() => router.back()} className="rounded-xl mb-4">
                        <ArrowLeft className="w-4 h-4 mr-2" /> Back
                    </Button>
                    <h1 className="font-headline text-4xl md:text-5xl font-black tracking-tight flex items-center gap-3">
                        <ShieldCheck className="w-10 h-10 text-primary" />
                        Admin Hub
                    </h1>
                    <p className="text-muted-foreground font-medium mt-1">Unified command center for platform governance.</p>
                </div>
                {isMasterAdmin && (
                    <Button asChild className="rounded-2xl h-14 px-8 font-black gap-2 shadow-xl shadow-primary/20 bg-gradient-to-r from-primary to-indigo-600 border-none">
                        <Link href="/admin/analytics">
                            <Crown className="w-6 h-6 text-yellow-400" />
                            Master Analytics
                        </Link>
                    </Button>
                )}
            </header>

            <Tabs defaultValue="overview" className="space-y-8">
                <TabsList className="bg-muted/30 p-1.5 rounded-2xl h-auto flex flex-wrap gap-1 border border-border/40">
                    <TabsTrigger value="overview" className="rounded-xl gap-2 font-bold px-4"><BarChart3 className="w-4 h-4" /> Overview</TabsTrigger>
                    <TabsTrigger value="payouts" className="rounded-xl gap-2 font-bold px-4">
                        <HandCoins className="w-4 h-4" /> Payouts 
                        {payoutRequests && payoutRequests.length > 0 && <Badge className="ml-1.5 h-4.5 min-w-4.5 p-0 justify-center text-[10px]">{payoutRequests.length}</Badge>}
                    </TabsTrigger>
                    <TabsTrigger value="applications" className="rounded-xl gap-2 font-bold px-4">
                        <FileCheck className="w-4 h-4" /> Applications
                        {pendingApplications && pendingApplications.length > 0 && <Badge className="ml-1.5 h-4.5 min-w-4.5 p-0 justify-center text-[10px]">{pendingApplications.length}</Badge>}
                    </TabsTrigger>
                    {isMasterAdmin && (
                        <TabsTrigger value="promo" className="rounded-xl gap-2 font-bold px-4"><TicketPercent className="w-4 h-4" /> Promo Codes</TabsTrigger>
                    )}
                    <TabsTrigger value="reports" className="rounded-xl gap-2 font-bold px-4">
                        <Flag className="w-4 h-4" /> Safety
                        {activeReports && activeReports.length > 0 && <Badge className="ml-1.5 h-4.5 min-w-4.5 p-0 justify-center text-[10px]">{activeReports.length}</Badge>}
                    </TabsTrigger>
                    <TabsTrigger value="content" className="rounded-xl gap-2 font-bold px-4"><LayoutGrid className="w-4 h-4" /> Series</TabsTrigger>
                    <TabsTrigger value="users" className="rounded-xl gap-2 font-bold px-4"><UserCog className="w-4 h-4" /> Users</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-8 animate-in fade-in duration-200">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        <StatCard title="Total Staff" value={admins?.length || 0} icon={Users} />
                        <StatCard title="Active Reports" value={activeReports?.length || 0} icon={Flag} />
                        <StatCard title="Platform Views" value={allSeries?.reduce((acc, m) => acc + m.viewCount, 0).toLocaleString() || 0} icon={Eye} />
                        <StatCard title="Payout Requests" value={payoutRequests?.length || 0} icon={DollarSign} />
                    </div>
                    
                    <Card className="border-none shadow-sm bg-background">
                        <CardHeader><CardTitle className="text-xl font-black">Staff Directory</CardTitle></CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader><TableRow><TableHead className="pl-6">Administrator</TableHead><TableHead>Joined</TableHead><TableHead className="text-right pr-6">Access Level</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {admins?.map(admin => {
                                        const isStaffMaster = admin.id === MASTER_ADMIN_UID;
                                        return (
                                            <TableRow key={admin.id}>
                                                <TableCell className="pl-6">
                                                    <div className="flex items-center gap-3">
                                                        <Avatar className="h-8 w-8"><AvatarImage src={admin.profilePicture || undefined} /><AvatarFallback>{admin.username?.charAt(0)}</AvatarFallback></Avatar>
                                                        <div>
                                                            <div className="flex items-center gap-1.5">
                                                                <p className="font-bold">@{admin.username}</p>
                                                                {isStaffMaster && <Crown className="w-3 h-3 text-yellow-500" />}
                                                            </div>
                                                            <p className="text-[10px] text-muted-foreground">{admin.email}</p>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-xs"><TimeAgo date={admin.joinDate} /></TableCell>
                                                <TableCell className="text-right pr-6">
                                                    <Badge className={cn("font-black text-[10px]", isStaffMaster ? "bg-primary" : "bg-red-500")}>
                                                        {isStaffMaster ? 'MASTER' : 'ADMIN'}
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="payouts" className="animate-in fade-in duration-200">
                    <Card className="border-none shadow-sm bg-background overflow-hidden">
                        <CardHeader>
                            <CardTitle className="font-black">Payout Queue</CardTitle>
                            <CardDescription>Withdrawal requests waiting for manual processing.</CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="pl-6">Creator</TableHead>
                                        <TableHead>Requested</TableHead>
                                        <TableHead>Amount</TableHead>
                                        <TableHead className="text-right pr-6">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {arePayoutsLoading ? <TableRow><TableCell colSpan={4} className="text-center py-10">Loading...</TableCell></TableRow> : 
                                    payoutRequests?.length ? payoutRequests.map(p => (
                                        <TableRow key={p.id}>
                                            <TableCell className="pl-6 font-bold">@{p.username}</TableCell>
                                            <TableCell className="text-xs"><TimeAgo date={p.requestedAt} /></TableCell>
                                            <TableCell className="font-black text-primary">{p.currency}{p.amount.toFixed(2)}</TableCell>
                                            <TableCell className="text-right pr-6">
                                                <Button size="sm" className="rounded-lg h-8 font-black text-xs" onClick={() => handleProcessPayout(p)} disabled={updatingId === p.id}>
                                                    {updatingId === p.id ? <Loader2 className="w-3 h-3 animate-spin" /> : "Mark Paid"}
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    )) : <TableRow><TableCell colSpan={4} className="text-center py-16 text-muted-foreground italic">No pending payout requests.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="applications">
                    <Card className="border-none shadow-sm bg-background">
                         <CardHeader>
                            <CardTitle className="font-black">Creator Applications</CardTitle>
                            <CardDescription>Review and verify new storytellers.</CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="pl-6">Applicant</TableHead>
                                        <TableHead>Role</TableHead>
                                        <TableHead>Sample</TableHead>
                                        <TableHead className="text-right pr-6">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {arePendingLoading ? <TableRow><TableCell colSpan={4} className="text-center py-10">Loading...</TableCell></TableRow> : 
                                    pendingApplications?.length ? pendingApplications.map(app => (
                                        <TableRow key={app.id}>
                                            <TableCell className="pl-6">
                                                <p className="font-bold">{app.creatorName}</p>
                                                <p className="text-[10px] text-muted-foreground">{app.email}</p>
                                            </TableCell>
                                            <TableCell><Badge variant="outline" className="text-[9px] font-black uppercase">{app.creatorType}</Badge></TableCell>
                                            <TableCell>
                                                <Dialog>
                                                    <DialogTrigger asChild><Button variant="outline" size="sm" className="h-7 text-[10px] font-bold">View Art</Button></DialogTrigger>
                                                    <DialogContent className="max-w-3xl">
                                                        <DialogHeader><DialogTitle>{app.creatorName}'s Sample</DialogTitle></DialogHeader>
                                                        <div className="relative w-full aspect-video rounded-xl bg-muted overflow-hidden">
                                                            {app.sampleFileUrl && <Image src={app.sampleFileUrl} alt="" fill className="object-contain" />}
                                                        </div>
                                                    </DialogContent>
                                                </Dialog>
                                            </TableCell>
                                            <TableCell className="text-right pr-6 flex justify-end gap-1">
                                                <Button size="icon" variant="ghost" className="h-8 w-8 text-green-500" onClick={() => handleApplication(app, 'approved')} disabled={updatingId === app.id}><Check className="w-4 h-4" /></Button>
                                                <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => handleApplication(app, 'rejected')} disabled={updatingId === app.id}><X className="w-4 h-4" /></Button>
                                            </TableCell>
                                        </TableRow>
                                    )) : <TableRow><TableCell colSpan={4} className="text-center py-16 text-muted-foreground italic">No applications waiting.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                {isMasterAdmin && (
                    <TabsContent value="promo" className="space-y-8 animate-in fade-in duration-200">
                        <Card className="border-none shadow-sm bg-background">
                            <CardHeader>
                                <CardTitle className="font-black">Generate Promo Code</CardTitle>
                                <CardDescription>Create unique codes for temporary premium access.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-3">
                                    <Label className="font-black text-xs uppercase tracking-widest text-muted-foreground">Select Duration</Label>
                                    <RadioGroup value={promoDuration} onValueChange={(v: any) => setPromoDuration(v)} className="flex gap-4">
                                        <div className="flex items-center space-x-2 bg-muted/30 p-4 rounded-xl border flex-1 cursor-pointer">
                                            <RadioGroupItem value="week" id="week" />
                                            <Label htmlFor="week" className="flex-1 cursor-pointer font-bold">1 Week</Label>
                                        </div>
                                        <div className="flex items-center space-x-2 bg-muted/30 p-4 rounded-xl border flex-1 cursor-pointer">
                                            <RadioGroupItem value="month" id="month" />
                                            <Label htmlFor="month" className="flex-1 cursor-pointer font-bold">1 Month</Label>
                                        </div>
                                    </RadioGroup>
                                </div>
                                <Button onClick={handleGeneratePromo} disabled={isGeneratingPromo} className="h-12 px-10 rounded-xl font-black gap-2 shadow-lg shadow-primary/20">
                                    {isGeneratingPromo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                                    Generate 8-Char Code
                                </Button>
                            </CardContent>
                        </Card>

                        <Card className="border-none shadow-sm bg-background overflow-hidden">
                            <CardHeader><CardTitle className="font-black">Generated Codes</CardTitle></CardHeader>
                            <CardContent className="p-0">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="pl-6">Code</TableHead>
                                            <TableHead>Duration</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right pr-6">Created</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {areCodesLoading ? <TableRow><TableCell colSpan={4} className="text-center py-10">Loading...</TableCell></TableRow> : 
                                        promoCodes?.length ? promoCodes.map(code => (
                                            <TableRow key={code.id}>
                                                <TableCell className="pl-6">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono font-black text-primary text-lg">{code.code}</span>
                                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { navigator.clipboard.writeText(code.code); toast({ title: 'Copied!' }); }}>
                                                            <Copy className="w-3 h-3" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                                <TableCell><Badge variant="outline" className="uppercase text-[9px] font-black">{code.duration}</Badge></TableCell>
                                                <TableCell>
                                                    {code.isUsed ? (
                                                        <Badge className="bg-muted text-muted-foreground">Used by {code.usedBy?.slice(0,6)}</Badge>
                                                    ) : (
                                                        <Badge className="bg-green-500 text-white">Active</Badge>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right pr-6 text-xs text-muted-foreground"><TimeAgo date={code.createdAt} /></TableCell>
                                            </TableRow>
                                        )) : <TableRow><TableCell colSpan={4} className="text-center py-16 text-muted-foreground italic">No promo codes generated yet.</TableCell></TableRow>}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </TabsContent>
                )}

                <TabsContent value="reports">
                    <Card className="border-none shadow-sm bg-background">
                        <CardHeader><CardTitle className="font-black">Global Reports</CardTitle></CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="pl-6">Reported Content</TableHead>
                                        <TableHead>Reason</TableHead>
                                        <TableHead className="text-right pr-6">Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {areReportsLoading ? <TableRow><TableCell colSpan={3} className="text-center py-10">Syncing safety queue...</TableCell></TableRow> :
                                    activeReports?.length ? activeReports.map(report => (
                                        <TableRow key={report.id}>
                                            <TableCell className="pl-6">
                                                <div className="flex items-center gap-2">
                                                    <Badge variant="outline" className="text-[8px] uppercase">{report.contentType}</Badge>
                                                    <span className="font-mono text-[10px]">{report.reportedContentId}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-sm font-bold text-destructive">{report.reason}</TableCell>
                                            <TableCell className="text-right pr-6">
                                                <Button variant="outline" size="sm" className="h-7 text-[10px] font-black">RESOLVE</Button>
                                            </TableCell>
                                        </TableRow>
                                    )) : <TableRow><TableCell colSpan={3} className="text-center py-16 text-muted-foreground italic">Clean platform! No active reports.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="content" className="animate-in fade-in duration-200">
                    <Card className="border-none shadow-sm bg-background">
                        <CardHeader>
                            <CardTitle className="font-black">Series Management</CardTitle>
                            <CardDescription>Curate and moderate platform content.</CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="pl-6">Series</TableHead>
                                        <TableHead>Stats</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right pr-6">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {areSeriesLoading ? <TableRow><TableCell colSpan={4} className="text-center py-10">Loading...</TableCell></TableRow> : 
                                    allSeries?.map(series => (
                                        <TableRow key={series.id}>
                                            <TableCell className="pl-6">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-14 bg-muted rounded overflow-hidden relative shadow-sm">
                                                        {series.coverImageUrl && <Image src={series.coverImageUrl} alt="" fill className="object-cover" />}
                                                    </div>
                                                    <div><p className="font-bold truncate max-w-[200px]">{series.title}</p><p className="text-[10px] text-muted-foreground">by @{series.author}</p></div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-[10px] font-black uppercase tracking-tight text-muted-foreground">
                                                {series.viewCount.toLocaleString()} Views • {series.likeCount.toLocaleString()} Likes
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex gap-1">
                                                    {series.isFeatured && <Badge className="bg-yellow-400 text-black text-[8px] h-4">FEATURED</Badge>}
                                                    {series.isHidden && <Badge variant="destructive" className="text-[8px] h-4">HIDDEN</Badge>}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right pr-6">
                                                <div className="flex justify-end gap-1">
                                                    <Button size="icon" variant="ghost" className={series.isFeatured ? "text-yellow-500" : "text-muted-foreground"} title="Feature"><Star className="w-4 h-4" /></Button>
                                                    <Button size="icon" variant="ghost" className={series.isHidden ? "text-destructive" : "text-muted-foreground"} title={series.isHidden ? "Unhide" : "Hide"}><EyeOff className="w-4 h-4" /></Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="users" className="space-y-6 animate-in fade-in duration-200">
                    <Card className="border-none shadow-sm bg-background">
                        <CardHeader>
                            <CardTitle className="font-black">Staff & Account Management</CardTitle>
                            <CardDescription>Search for a user to manage their administrative permissions.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <div className="flex flex-col sm:flex-row gap-2">
                                <Select value={searchType} onValueChange={(v: any) => setSearchType(v)}>
                                    <SelectTrigger className="w-full sm:w-[160px] h-11 rounded-xl bg-muted/20 border-none font-bold">
                                        <SelectValue placeholder="Search by" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Fields</SelectItem>
                                        <SelectItem value="username">Username</SelectItem>
                                        <SelectItem value="email">Email</SelectItem>
                                    </SelectContent>
                                </Select>
                                <div className="relative flex-1">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                    <Input 
                                        placeholder={`Enter ${searchType === 'all' ? 'username or email' : (searchType === 'username' ? 'username' : 'email address')}...`} 
                                        className="pl-9 h-11" 
                                        value={searchQuery} 
                                        onChange={(e) => setSearchQuery(e.target.value)} 
                                        onKeyDown={(e) => e.key === 'Enter' && handleSearchUser()} 
                                    />
                                </div>
                                <Button onClick={handleSearchUser} disabled={isSearching} className="h-11 rounded-xl px-6 font-bold">
                                    {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
                                </Button>
                            </div>

                            {foundUser && (
                                <div className="mt-6 p-6 border rounded-2xl bg-muted/20 flex items-center justify-between animate-in zoom-in-95">
                                    <div className="flex items-center gap-4">
                                        <Avatar className="h-14 w-14 shadow-lg border-2 border-primary/10">
                                            <AvatarImage src={foundUser.profilePicture || undefined} />
                                            <AvatarFallback className="text-xl">{(foundUser.username || "?").charAt(0).toUpperCase()}</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <div className="flex items-center gap-1.5">
                                                <p className="font-black text-lg">@{foundUser.username}</p>
                                                {foundUser.id === MASTER_ADMIN_UID && <Crown className="w-4 h-4 text-yellow-500" />}
                                            </div>
                                            <p className="text-xs text-muted-foreground">{foundUser.email}</p>
                                            <div className="flex gap-1 mt-2">
                                                {foundUser.isAdmin && <Badge className="bg-red-500 text-[8px] h-4">ADMIN</Badge>}
                                                {foundUser.isCreator && <Badge variant="secondary" className="text-[8px] h-4">CREATOR</Badge>}
                                                {foundUser.isPromoPremium && <Badge className="bg-yellow-500 text-black text-[8px] h-4">PROMO PREMIUM</Badge>}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        {isMasterAdmin && (
                                            foundUser.isAdmin ? (
                                                <Button variant="destructive" size="sm" className="rounded-lg h-9 font-black" onClick={() => handleToggleAdmin(foundUser, false)} disabled={foundUser.id === MASTER_ADMIN_UID}>
                                                    <UserMinus className="mr-2 h-4 w-4" /> Revoke Admin
                                                </Button>
                                            ) : (
                                                <Button size="sm" className="rounded-lg h-9 font-black" onClick={() => handleToggleAdmin(foundUser, true)}>
                                                    <UserPlus className="mr-2 h-4 w-4" /> Grant Admin
                                                </Button>
                                            )
                                        )}
                                        <Button variant="outline" size="sm" className="rounded-lg h-9 font-black" asChild>
                                            <Link href={`/account/profile?uid=${foundUser.id}`} target="_blank">View Profile</Link>
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}