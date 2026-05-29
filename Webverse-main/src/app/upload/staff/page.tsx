
'use client';

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
    Users, 
    Search, 
    UserPlus, 
    X, 
    Loader2, 
    ShieldCheck, 
    Trash2,
    Crown
} from "lucide-react";
import { useUser, useDoc, useFirestore, useMemoFirebase, updateDocumentNonBlocking } from "@/firebase";
import { doc, collection, query, where, limit, getDocs, arrayUnion, arrayRemove } from "firebase/firestore";
import type { UserProfile, Collaborator, CollaboratorRole } from "@/lib/definitions";
import { useToast } from "@/hooks/use-toast";
import { getUserProfileByUsername } from "@/ai/flows/get-user-profile-by-username";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function StudioStaffPage() {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [selectedRole, setSelectedRole] = useState<CollaboratorRole>('Artist');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const userProfileRef = useMemoFirebase(() => user ? doc(firestore, 'user_profiles', user.uid) : null, [firestore, user]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

    const handleAddStaff = async () => {
        const username = searchQuery.trim().replace('@', '');
        if (!username || !user || !userProfile) return;
        
        if (username === userProfile.username) {
            toast({ variant: 'destructive', title: "Invalid Staff", description: "You cannot add yourself as staff." });
            return;
        }

        if (userProfile.staff?.some(s => s.username === username)) {
            toast({ variant: 'destructive', title: "Already Added", description: "This user is already in your team." });
            return;
        }

        setIsSearching(true);
        try {
            const targetProfile = await getUserProfileByUsername({ username });
            if (targetProfile) {
                setIsSubmitting(true);
                
                const newStaffMember: Collaborator = {
                    userId: targetProfile.id,
                    username: targetProfile.username,
                    role: selectedRole,
                    addedAt: new Date().toISOString()
                };

                // 1. Update Studio Owner's staff list
                updateDocumentNonBlocking(userProfileRef!, {
                    staff: arrayUnion(newStaffMember)
                });

                // 2. Update Staff Member's profile to link back to Studio
                const targetProfileRef = doc(firestore, 'user_profiles', targetProfile.id);
                updateDocumentNonBlocking(targetProfileRef, {
                    studioOwnerId: user.uid,
                    isCreator: true // Grant creator access if they didn't have it
                });

                setSearchQuery('');
                toast({ title: "Staff Member Added", description: `@${targetProfile.username} has joined your studio team.` });
            } else {
                toast({ variant: 'destructive', title: "User Not Found", description: `Could not find a user with username @${username}.` });
            }
        } catch (e) {
            toast({ variant: 'destructive', title: "Search failed" });
        } finally {
            setIsSearching(false);
            setIsSubmitting(false);
        }
    }

    const handleRemoveStaff = (staff: Collaborator) => {
        if (!user || !userProfileRef) return;

        // 1. Remove from Studio Owner's list
        updateDocumentNonBlocking(userProfileRef, {
            staff: arrayRemove(staff)
        });

        // 2. Unlink the Studio from the Staff Member's profile
        const targetProfileRef = doc(firestore, 'user_profiles', staff.userId);
        updateDocumentNonBlocking(targetProfileRef, {
            studioOwnerId: null
        });

        toast({ title: "Staff Removed", description: `@${staff.username} is no longer part of your team.` });
    }

    if (isProfileLoading) return <div className="p-8 text-center">Loading team...</div>;
    if (userProfile?.creatorType !== 'Studio') {
        return (
            <div className="p-12 text-center space-y-6">
                <ShieldCheck className="w-16 h-16 text-muted-foreground/20 mx-auto" />
                <h2 className="text-2xl font-black">Studio Only Feature</h2>
                <p className="text-muted-foreground max-w-sm mx-auto">This section is exclusively for Studio accounts to manage their creative teams.</p>
                <Button variant="outline" className="rounded-xl" asChild><a href="/upload">Back to Dashboard</a></Button>
            </div>
        )
    }

    return (
        <div className="space-y-10 animate-in fade-in duration-500">
            <div>
                <h1 className="font-headline text-3xl font-black tracking-tight flex items-center gap-3">
                    <Users className="w-8 h-8 text-primary" />
                    My Team
                </h1>
                <p className="text-muted-foreground font-medium">Manage your studio personnel and account roles.</p>
            </div>

            <Card className="border-none bg-background shadow-sm rounded-[32px] overflow-hidden">
                <CardHeader className="p-8 bg-primary/5 border-b border-primary/10">
                    <CardTitle className="font-bold flex items-center gap-2">
                        <UserPlus className="w-5 h-5 text-primary" />
                        Add New Member
                    </CardTitle>
                    <CardDescription>Grant users access to your Creator Studio with specific permissions.</CardDescription>
                </CardHeader>
                <CardContent className="p-8">
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input 
                                placeholder="Search by @username..." 
                                className="pl-9 h-12 rounded-xl" 
                                value={searchQuery} 
                                onChange={e => setSearchQuery(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleAddStaff()}
                            />
                        </div>
                        <div className="w-full md:w-48">
                            <Select value={selectedRole} onValueChange={(v: CollaboratorRole) => setSelectedRole(v)}>
                                <SelectTrigger className="h-12 rounded-xl"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Artist">Artist</SelectItem>
                                    <SelectItem value="Author">Author</SelectItem>
                                    <SelectItem value="Editor">Editor</SelectItem>
                                    <SelectItem value="Translator">Translator</SelectItem>
                                    <SelectItem value="Moderator">Moderator</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <Button className="h-12 px-8 rounded-xl font-bold shadow-lg shadow-primary/20" onClick={handleAddStaff} disabled={isSearching || isSubmitting}>
                            {isSearching ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <UserPlus className="w-4 h-4 mr-2" />}
                            Add to Team
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <div className="space-y-6">
                <h2 className="text-xl font-bold px-2">Active Staff ({userProfile.staff?.length || 0})</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Card className="border-2 border-primary/20 bg-primary/5 rounded-[24px]">
                        <CardContent className="p-6 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <Avatar className="h-12 w-12 border-2 border-primary shadow-sm">
                                    <AvatarImage src={userProfile.profilePicture || undefined} />
                                    <AvatarFallback className="bg-primary text-white">SO</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-black text-foreground">@{userProfile.username}</p>
                                    <p className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-1.5 mt-0.5">
                                        <Crown className="w-3 h-3" /> Studio Owner
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {userProfile.staff?.map((staff) => (
                        <Card key={staff.userId} className="border-none shadow-sm bg-background rounded-[24px] hover:shadow-md transition-shadow">
                            <CardContent className="p-6 flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <Avatar className="h-12 w-12 border border-border">
                                        <AvatarFallback>{staff.username.charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-bold text-foreground">@{staff.username}</p>
                                        <Badge variant="outline" className="text-[9px] font-black uppercase mt-1 border-primary/20 text-primary">
                                            {staff.role}
                                        </Badge>
                                    </div>
                                </div>
                                <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive/5 rounded-full" onClick={() => handleRemoveStaff(staff)}>
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </CardContent>
                        </Card>
                    ))}
                </div>
                
                {!userProfile.staff?.length && (
                    <div className="text-center py-20 bg-muted/10 rounded-[32px] border-2 border-dashed">
                        <Users className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
                        <p className="text-muted-foreground font-medium italic">Your studio is currently a solo operation. Add members to grow your team!</p>
                    </div>
                )}
            </div>
        </div>
    );
}
