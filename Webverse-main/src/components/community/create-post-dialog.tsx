
'use client';

import { useState, useRef, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ImagePlus, X, Loader2, UploadCloud, Sparkles, Search, Users, Plus } from 'lucide-react';
import { useFirestore, useUser, addDocumentNonBlocking, uploadFileAndGetURL } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import type { UserProfile, Collaborator, CollaboratorRole } from '@/lib/definitions';
import Image from 'next/image';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getUserProfileByUsername } from '@/ai/flows/get-user-profile-by-username';
import { Badge } from '@/components/ui/badge';

interface CreatePostDialogProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    userProfile: UserProfile | null;
}

export function CreatePostDialog({ isOpen, onOpenChange, userProfile }: CreatePostDialogProps) {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const [content, setContent] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Collaboration states
    const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [selectedRole, setSelectedRole] = useState<CollaboratorRole>('Artist');

    useEffect(() => {
        if (selectedFile) {
            const url = URL.createObjectURL(selectedFile);
            setPreviewUrl(url);
            return () => URL.revokeObjectURL(url);
        }
        setPreviewUrl(null);
    }, [selectedFile]);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                toast({ variant: 'destructive', title: "File too large", description: "Please upload an image smaller than 5MB." });
                return;
            }
            setSelectedFile(file);
        }
    };

    const handleAddCollaborator = async () => {
        const username = searchQuery.trim().replace('@', '');
        if (!username || !userProfile) return;
        
        if (username === userProfile.username) {
            toast({ variant: 'destructive', title: "Invalid Collaborator", description: "You cannot add yourself as a collaborator." });
            return;
        }

        if (collaborators.some(c => c.username === username)) {
            toast({ variant: 'destructive', title: "Already Added", description: "This user is already tagged." });
            return;
        }

        setIsSearching(true);
        try {
            const profile = await getUserProfileByUsername({ username });
            if (profile) {
                if (!profile.isCreator) {
                    toast({ variant: 'destructive', title: "Not a Creator", description: `@${profile.username} must be an approved creator to collaborate.` });
                    return;
                }

                setCollaborators([...collaborators, {
                    userId: profile.id,
                    username: profile.username,
                    role: selectedRole
                }]);
                setSearchQuery('');
            } else {
                toast({ variant: 'destructive', title: "User Not Found", description: `Could not find a user with username @${username}.` });
            }
        } catch (e) {
            toast({ variant: 'destructive', title: "Search failed" });
        } finally {
            setIsSearching(false);
        }
    }

    const removeCollaborator = (uid: string) => {
        setCollaborators(collaborators.filter(c => c.userId !== uid));
    }

    const handleCreatePost = async () => {
        if (!user || !userProfile || (!content.trim() && !selectedFile)) return;

        setIsSubmitting(true);
        setUploadProgress(0);

        try {
            let imageUrls: string[] = [];
            if (selectedFile) {
                const url = await uploadFileAndGetURL(
                    `community_posts/${user.uid}/${Date.now()}_${selectedFile.name}`,
                    selectedFile,
                    (p) => setUploadProgress(p)
                );
                imageUrls.push(url);
            }

            const postsRef = collection(firestore, 'community_posts');
            await addDocumentNonBlocking(postsRef, {
                creatorId: user.uid,
                creatorUsername: userProfile.username,
                creatorProfilePicture: userProfile.profilePicture || user.photoURL || null,
                content: content.trim(),
                imageUrls,
                timestamp: serverTimestamp(),
                likes: 0,
                likedBy: [],
                commentCount: 0,
                viewCount: 0,
                collaborators: collaborators,
                collaboratorIds: collaborators.map(c => c.userId)
            });

            toast({ title: "Post published!", description: "Your update is now live in the community feed." });
            
            // Reset
            setContent('');
            setSelectedFile(null);
            setCollaborators([]);
            onOpenChange(false);
        } catch (e) {
            toast({ variant: 'destructive', title: "Post failed", description: "An unexpected error occurred. Please try again." });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[550px] p-0 overflow-hidden border-none rounded-[32px] shadow-2xl">
                <DialogHeader className="p-8 pb-4 bg-primary text-primary-foreground">
                    <DialogTitle className="font-headline text-3xl font-black flex items-center gap-3">
                        <Sparkles className="w-8 h-8" />
                        New Concept
                    </DialogTitle>
                    <DialogDescription className="text-primary-foreground/80 font-medium">
                        Share a sketch, update, or character concept with your fans.
                    </DialogDescription>
                </DialogHeader>

                <div className="p-8 space-y-6 max-h-[60vh] overflow-y-auto scrollbar-hide">
                    <div className="space-y-2">
                        <Label htmlFor="post-content" className="font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Caption</Label>
                        <Textarea 
                            id="post-content"
                            placeholder="What's happening in your universe?" 
                            className="min-h-[100px] resize-none rounded-2xl bg-muted/20 border-none focus-visible:ring-2 focus-visible:ring-primary/20 text-base font-medium p-4"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            disabled={isSubmitting}
                        />
                    </div>

                    <div className="space-y-4 pt-4 border-t border-border/40">
                        <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-primary" />
                            <Label className="font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Collab Credits</Label>
                        </div>
                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input 
                                    placeholder="Add creator..." 
                                    className="pl-9 h-10 rounded-xl bg-muted/20 border-none text-sm" 
                                    value={searchQuery} 
                                    onChange={e => setSearchQuery(e.target.value)} 
                                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddCollaborator())}
                                />
                            </div>
                            <Select value={selectedRole} onValueChange={(v: CollaboratorRole) => setSelectedRole(v)}>
                                <SelectTrigger className="w-[110px] h-10 rounded-xl bg-muted/20 border-none text-xs font-bold"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Artist">Artist</SelectItem>
                                    <SelectItem value="Author">Author</SelectItem>
                                    <SelectItem value="Editor">Editor</SelectItem>
                                </SelectContent>
                            </Select>
                            <Button type="button" size="icon" className="h-10 w-10 shrink-0 rounded-xl" onClick={handleAddCollaborator} disabled={isSearching}>
                                {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                            </Button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {collaborators.map(c => (
                                <Badge key={c.userId} variant="secondary" className="pl-1 pr-1 py-1 gap-2 bg-primary/5 text-primary border-primary/10 rounded-lg">
                                    <div className="bg-primary text-white text-[8px] px-1.5 rounded-sm font-black">{c.role}</div>
                                    <span className="font-bold text-[10px]">@{c.username}</span>
                                    <X className="w-3 h-3 cursor-pointer hover:text-destructive" onClick={() => removeCollaborator(c.userId)} />
                                </Badge>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Visual</Label>
                        {!previewUrl ? (
                            <div 
                                onClick={() => fileInputRef.current?.click()}
                                className="border-2 border-dashed rounded-[24px] p-10 flex flex-col items-center justify-center text-center gap-4 hover:border-primary hover:bg-primary/5 cursor-pointer transition-all group bg-muted/10"
                            >
                                <UploadCloud className="w-10 h-10 text-primary group-hover:scale-110 transition-transform" />
                                <div>
                                    <p className="font-bold text-base">Upload Concept Art</p>
                                    <p className="text-[10px] text-muted-foreground mt-1">PNG, JPG up to 5MB</p>
                                </div>
                                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileSelect} />
                            </div>
                        ) : (
                            <div className="relative aspect-video rounded-[24px] overflow-hidden border bg-muted group">
                                <Image src={previewUrl} alt="Preview" fill className="object-cover" unoptimized />
                                <Button 
                                    size="icon" 
                                    variant="destructive" 
                                    className="absolute top-4 right-4 h-10 w-10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                                    onClick={() => setSelectedFile(null)}
                                    disabled={isSubmitting}
                                >
                                    <X className="w-5 h-5" />
                                </Button>
                            </div>
                        )}
                    </div>

                    {isSubmitting && (
                        <div className="space-y-2">
                            <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-primary">
                                <span>Broadcasting to Universe...</span>
                                <span>{uploadProgress.toFixed(0)}%</span>
                            </div>
                            <Progress value={uploadProgress} className="h-1.5" />
                        </div>
                    )}
                </div>

                <DialogFooter className="p-8 pt-0 flex gap-3 bg-background border-t border-border/10">
                    <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSubmitting} className="flex-1 h-12 font-bold rounded-xl hover:bg-muted">
                        Cancel
                    </Button>
                    <Button 
                        onClick={handleCreatePost} 
                        disabled={isSubmitting || (!content.trim() && !selectedFile)} 
                        className="flex-[2] h-12 font-black rounded-xl shadow-xl shadow-primary/20 gap-2"
                    >
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        Publish Post
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
