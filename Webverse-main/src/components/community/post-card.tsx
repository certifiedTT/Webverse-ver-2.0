'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Heart, MessageSquare, Gift, Share2, MoreVertical, Eye, Loader2, Users } from 'lucide-react';
import { useUser, useFirestore, updateDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase';
import { doc, collection, serverTimestamp, increment, arrayUnion, arrayRemove } from 'firebase/firestore';
import type { CommunityPost } from '@/lib/definitions';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { PostComments } from './post-comments';
import { GiftDialog } from '@/components/gift-dialog';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { TimeAgo } from '@/components/time-ago';

interface PostCardProps {
    post: CommunityPost;
}

export function PostCard({ post }: PostCardProps) {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isLiked, setIsLiked] = useState(false);
    const [showComments, setShowComments] = useState(false);
    const [isGiftDialogOpen, setIsGiftDialogOpen] = useState(false);
    const [hasViewed, setHasViewed] = useState(false);

    const isOwner = !!(user && post.creatorId === user.uid);
    const isCollaborator = !!(user && post.collaboratorIds?.includes(user.uid));

    useEffect(() => {
        if (user && post.likedBy) {
            setIsLiked(post.likedBy.includes(user.uid));
        }
    }, [user?.uid, post.likedBy]);

    useEffect(() => {
        if (!hasViewed && post.id && !isOwner && !isCollaborator) {
            setHasViewed(true);
            const postRef = doc(firestore, 'community_posts', post.id);
            updateDocumentNonBlocking(postRef, { viewCount: increment(1) });
        }
    }, [post.id, hasViewed, isOwner, isCollaborator, firestore]);

    const handleLike = () => {
        if (!user) {
            toast({ title: "Sign in to like posts" });
            return;
        }

        const postRef = doc(firestore, 'community_posts', post.id);
        const newIsLiked = !isLiked;
        setIsLiked(newIsLiked);

        updateDocumentNonBlocking(postRef, {
            likes: increment(newIsLiked ? 1 : -1),
            likedBy: newIsLiked ? arrayUnion(user.uid) : arrayRemove(user.uid)
        });

        if (newIsLiked && !isOwner) {
            addDocumentNonBlocking(collection(firestore, 'user_profiles', post.creatorId, 'notifications'), {
                recipientId: post.creatorId,
                senderId: user.uid,
                senderUsername: user.displayName || 'A reader',
                senderProfilePicture: user.photoURL || null,
                type: 'like',
                postId: post.id,
                message: `liked your post: "${post.content.substring(0, 30)}..."`,
                timestamp: serverTimestamp(),
                isRead: false,
            });
        }
    };

    return (
        <Card className="border-none shadow-xl bg-card overflow-hidden rounded-[32px]">
            <CardHeader className="p-6 pb-4 flex flex-row items-center justify-between space-y-0">
                <div className="flex items-center gap-3">
                    <Link href={`/account/profile?uid=${post.creatorId}`}>
                        <Avatar className="h-12 w-12 border-2 border-primary/10 shadow-sm">
                            <AvatarImage src={post.creatorProfilePicture} className="object-cover" />
                            <AvatarFallback className="bg-primary/5 text-primary text-xs font-black uppercase">
                                {post.creatorUsername.charAt(0)}
                            </AvatarFallback>
                        </Avatar>
                    </Link>
                    <div>
                        <div className="flex items-center gap-2">
                            <Link href={`/account/profile?uid=${post.creatorId}`} className="font-black text-sm hover:text-primary transition-colors">
                                @{post.creatorUsername}
                            </Link>
                            {post.collaborators && post.collaborators.length > 0 && (
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <div className="flex -space-x-2 cursor-help">
                                                {post.collaborators.map((c, i) => (
                                                    <Avatar key={c.userId} className="h-5 w-5 border border-background">
                                                        <AvatarFallback className="text-[6px] font-black bg-primary/10 text-primary">
                                                            {c.username.charAt(0)}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                ))}
                                            </div>
                                        </TooltipTrigger>
                                        <TooltipContent className="rounded-xl p-3 border-none shadow-2xl">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-primary mb-2">Team Credits</p>
                                            <div className="space-y-1.5">
                                                {post.collaborators.map(c => (
                                                    <div key={c.userId} className="flex items-center gap-2">
                                                        <Badge variant="outline" className="text-[7px] h-3.5 px-1 py-0 font-black border-primary/20">{c.role}</Badge>
                                                        <span className="text-xs font-bold">@{c.username}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            )}
                        </div>
                        <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-0.5">
                            <TimeAgo date={post.timestamp} />
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    {(isOwner || isCollaborator) && (
                        <Badge variant="outline" className="h-6 gap-1 border-primary/20 text-primary bg-primary/5 font-black text-[9px] tracking-tighter">
                            <Eye className="w-3 h-3" />
                            {post.viewCount.toLocaleString()} VIEWS
                        </Badge>
                    )}
                    <Button variant="ghost" size="icon" className="rounded-xl h-8 w-8 opacity-40 hover:opacity-100">
                        <MoreVertical className="w-4 h-4" />
                    </Button>
                </div>
            </CardHeader>

            <CardContent className="p-0">
                {post.imageUrls && post.imageUrls.length > 0 && (
                    <div className="relative aspect-square w-full bg-muted overflow-hidden group">
                        <Image 
                            src={post.imageUrls[0]} 
                            alt="" 
                            fill 
                            className="object-cover transition-transform duration-700 group-hover:scale-105" 
                            sizes="(max-width: 768px) 100vw, 800px"
                            unoptimized
                        />
                    </div>
                )}
                <div className="p-6">
                    <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">{post.content}</p>
                </div>
            </CardContent>

            <CardFooter className="p-6 pt-0 flex flex-col gap-6">
                <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-4">
                        <Button 
                            variant="ghost" 
                            className={cn("gap-2 font-black text-xs rounded-xl h-10 px-4", isLiked ? "text-primary bg-primary/5" : "text-muted-foreground")}
                            onClick={handleLike}
                        >
                            <Heart className={cn("w-5 h-5 transition-transform active:scale-150", isLiked && "fill-current")} />
                            {post.likes > 0 && post.likes.toLocaleString()}
                        </Button>
                        <Button 
                            variant="ghost" 
                            className={cn("gap-2 font-black text-xs rounded-xl h-10 px-4 text-muted-foreground", showComments && "bg-muted")}
                            onClick={() => setShowComments(!showComments)}
                        >
                            <MessageSquare className="w-5 h-5" />
                            {post.commentCount > 0 && post.commentCount.toLocaleString()}
                        </Button>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            className="rounded-xl h-10 w-10 text-muted-foreground hover:text-primary hover:bg-primary/5"
                            onClick={() => setIsGiftDialogOpen(true)}
                        >
                            <Gift className="w-5 h-5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="rounded-xl h-10 w-10 text-muted-foreground">
                            <Share2 className="w-5 h-5" />
                        </Button>
                    </div>
                </div>

                {showComments && (
                    <div className="w-full pt-6 border-t border-border/40 animate-in slide-in-from-top-4 duration-300">
                        <PostComments postId={post.id} />
                    </div>
                )}
            </CardFooter>

            <GiftDialog 
                isOpen={isGiftDialogOpen} 
                onOpenChange={setIsGiftDialogOpen} 
                postId={post.id}
                creatorId={post.creatorId}
            />
        </Card>
    );
}
