'use client';

import { useState } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking, useDoc } from '@/firebase';
import { collection, query, orderBy, serverTimestamp, increment, arrayUnion, arrayRemove, doc } from 'firebase/firestore';
import type { Comment, UserProfile } from '@/lib/definitions';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Heart, Send, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { TimeAgo } from '@/components/time-ago';

interface PostCommentsProps {
    postId: string;
}

export function PostComments({ postId }: PostCommentsProps) {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const [commentText, setCommentText] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const userProfileRef = useMemoFirebase(() => user ? doc(firestore, 'user_profiles', user.uid) : null, [user?.uid, firestore]);
    const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

    const commentsQuery = useMemoFirebase(() => 
        query(collection(firestore, 'community_posts', postId, 'comments'), orderBy('timestamp', 'desc')),
    [firestore, postId]);
    
    const { data: comments, isLoading } = useCollection<Comment>(commentsQuery);

    const handleAddComment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !userProfile || !commentText.trim() || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const commentsRef = collection(firestore, 'community_posts', postId, 'comments');
            await addDocumentNonBlocking(commentsRef, {
                userId: user.uid,
                username: userProfile.username,
                profilePicture: userProfile.profilePicture || user.photoURL || null,
                content: commentText.trim(),
                timestamp: serverTimestamp(),
                likes: 0,
                likedBy: []
            });

            updateDocumentNonBlocking(doc(firestore, 'community_posts', postId), {
                commentCount: increment(1)
            });

            setCommentText('');
        } catch (e) {
            toast({ variant: 'destructive', title: "Comment failed" });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleLikeComment = (comment: Comment) => {
        if (!user) return;
        const commentRef = doc(firestore, 'community_posts', postId, 'comments', comment.id);
        const isLiked = comment.likedBy?.includes(user.uid);
        updateDocumentNonBlocking(commentRef, {
            likes: increment(isLiked ? -1 : 1),
            likedBy: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid)
        });
    };

    return (
        <div className="space-y-6">
            {user && (
                <form onSubmit={handleAddComment} className="flex gap-3">
                    <Avatar className="h-9 w-9 shrink-0 border border-border/40 shadow-sm">
                        <AvatarImage src={userProfile?.profilePicture || user.photoURL || undefined} className="object-cover" />
                        <AvatarFallback>{userProfile?.username?.charAt(0) || user.displayName?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 relative">
                        <Input 
                            placeholder="Share your thoughts..." 
                            className="h-10 rounded-xl bg-muted/30 border-none focus-visible:ring-1 focus-visible:ring-primary/20 text-sm font-medium pr-10"
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            disabled={isSubmitting}
                        />
                        <button 
                            type="submit" 
                            disabled={!commentText.trim() || isSubmitting}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-primary disabled:text-muted-foreground transition-colors"
                        >
                            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                        </button>
                    </div>
                </form>
            )}

            <div className="space-y-6">
                {isLoading ? (
                    <div className="flex items-center justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-primary/30" /></div>
                ) : comments && comments.length > 0 ? (
                    comments.map(comment => (
                        <div key={comment.id} className="flex gap-3 group animate-in slide-in-from-bottom-1 duration-200">
                            <Avatar className="h-9 w-9 shrink-0 border border-border/40">
                                <AvatarImage src={comment.profilePicture} className="object-cover" />
                                <AvatarFallback className="text-[10px] font-black uppercase bg-muted text-muted-foreground">{comment.username.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-xs font-black">@{comment.username}</span>
                                    <TimeAgo date={comment.timestamp} className="text-[10px] text-muted-foreground font-bold uppercase tracking-tighter" />
                                </div>
                                <p className="text-sm font-medium leading-relaxed text-foreground/80">{comment.content}</p>
                                <div className="flex items-center gap-4 mt-2">
                                    <button 
                                        className={cn("flex items-center gap-1 text-[10px] font-black tracking-widest transition-colors", comment.likedBy?.includes(user?.uid || '') ? "text-primary" : "text-muted-foreground hover:text-foreground")}
                                        onClick={() => handleLikeComment(comment)}
                                    >
                                        <Heart className={cn("w-3 h-3", comment.likedBy?.includes(user?.uid || '') && "fill-current")} />
                                        {comment.likes > 0 && comment.likes.toLocaleString()} LIKE
                                    </button>
                                    <button className="text-[10px] font-black tracking-widest text-muted-foreground hover:text-foreground">REPLY</button>
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <p className="text-center text-xs font-bold text-muted-foreground/40 py-10 uppercase tracking-[0.2em]">No comments yet. Start the buzz!</p>
                )}
            </div>
        </div>
    );
}
