'use client';

import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useUser, useDoc, useFirestore, useMemoFirebase, updateDocumentNonBlocking, useCollection, addDocumentNonBlocking } from '@/firebase';
import type { Comment, UserProfile, Manga } from '@/lib/definitions';
import { AtSign, ChevronRight, Gift, Heart, Smile, Loader2, MessageSquare, ShieldCheck, PenTool } from 'lucide-react';
import { useState } from 'react';
import { GiftDialog } from './gift-dialog';
import { Popover, PopoverTrigger, PopoverContent } from './ui/popover';
import { cn } from '@/lib/utils';
import { doc, collection, query, orderBy, serverTimestamp, increment, arrayUnion, arrayRemove } from 'firebase/firestore';
import { Skeleton } from './ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Badge } from './ui/badge';
import { TimeAgo } from './time-ago';


const emojis = ['😀', '😂', '❤️', '🔥', '👍', '😭', '😮', '🤔', '🎉', '🤯', '😡', '🙏'];


const CommentSkeleton = () => (
    <div className="flex items-start space-x-3">
        <Skeleton className="w-9 h-9 rounded-full" />
        <div className="flex-1 space-y-2">
            <div className="flex gap-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-12" />
            </div>
            <Skeleton className="h-4 w-full" />
            <div className="flex gap-4">
                <Skeleton className="h-3 w-10" />
                <Skeleton className="h-3 w-10" />
            </div>
        </div>
    </div>
)

export function CommentSection({ mangaId, chapterId }: { mangaId: string; chapterId: string }) {
    const { user } = useUser();
    const firestore = useFirestore();
    const [isGiftDialogOpen, setIsGiftDialogOpen] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();

    const mangaRef = useMemoFirebase(() => doc(firestore, 'mangas', mangaId), [firestore, mangaId]);
    const { data: manga } = useDoc<Manga>(mangaRef);

    const commentsQuery = useMemoFirebase(() => 
        query(
            collection(firestore, 'mangas', mangaId, 'chapters', chapterId, 'comments'),
            orderBy('timestamp', 'desc')
        ), 
        [firestore, mangaId, chapterId]
    );
    const { data: comments, isLoading } = useCollection<Comment>(commentsQuery);

    const userProfileRef = useMemoFirebase(() => {
        if (!user) return null;
        return doc(firestore, 'user_profiles', user.uid);
    }, [firestore, user?.uid]);

    const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

    const handleEmojiSelect = (emoji: string) => {
        setCommentText(prev => prev + emoji);
    }
    
    const handleLike = (comment: Comment) => {
        if (!user || !userProfile) return;

        const commentRef = doc(firestore, 'mangas', mangaId, 'chapters', chapterId, 'comments', comment.id);
        const isLiked = comment.likedBy?.includes(user.uid);

        if (isLiked) {
             updateDocumentNonBlocking(commentRef, {
                likes: increment(-1),
                likedBy: arrayRemove(user.uid)
            });
        } else {
             updateDocumentNonBlocking(commentRef, {
                likes: increment(1),
                likedBy: arrayUnion(user.uid)
            });
            if (comment.userId !== user.uid) {
                const notificationRef = collection(firestore, 'user_profiles', comment.userId, 'notifications');
                addDocumentNonBlocking(notificationRef, {
                    recipientId: comment.userId,
                    senderId: user.uid,
                    senderUsername: userProfile.username,
                    senderProfilePicture: userProfile.profilePicture || user.photoURL,
                    type: 'like',
                    mangaId: mangaId,
                    chapterId: chapterId,
                    commentId: comment.id,
                    commentContentPreview: comment.content.substring(0, 50),
                    timestamp: serverTimestamp(),
                    isRead: false,
                });
            }
        }
    }

    const handleAddComment = async () => {
        if (!user || !userProfile || !commentText.trim() || isSubmitting) return;

        setIsSubmitting(true);

        let userRole: 'admin' | 'author' | 'creator' | undefined = undefined;
        if (userProfile.isAdmin) {
            userRole = 'admin';
        } else if (user.uid === manga?.authorId) {
            userRole = 'author';
        } else if (userProfile.isCreator) {
            userRole = 'creator';
        }

        try {
            const commentsColRef = collection(firestore, 'mangas', mangaId, 'chapters', chapterId, 'comments');
            await addDocumentNonBlocking(commentsColRef, {
                userId: user.uid,
                username: userProfile.username,
                profilePicture: userProfile.profilePicture || user.photoURL,
                content: commentText,
                timestamp: serverTimestamp(),
                likes: 0,
                likedBy: [],
                userRole: userRole,
            });

            const chapterRef = doc(firestore, 'mangas', mangaId, 'chapters', chapterId);
            updateDocumentNonBlocking(chapterRef, {
                commentCount: increment(1)
            });

            setCommentText('');
            toast({ description: "Comment posted!" });
        } catch (error) {
            toast({ variant: 'destructive', title: "Error", description: "Failed to post comment." });
        } finally {
            setIsSubmitting(false);
        }
    }

    const commentsToShow = comments ? comments.slice(0, 3) : [];

    return (
        <div className="text-white mt-12 mb-20">
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold">Comments</h2>
                    <span className="text-neutral-400 font-normal">{comments?.length || 0}</span>
                </div>
                { (comments?.length ?? 0) > 3 && (
                    <Button asChild variant="ghost" size="sm" className="text-primary hover:text-primary/80 hover:bg-primary/10">
                        <Link href={`/manga/${mangaId}/${chapterId}/comments`}>
                            View all <ChevronRight className="ml-1 w-4 h-4" />
                        </Link>
                    </Button>
                )}
            </div>

            {user && userProfile && (
                <div className="flex items-start space-x-3 mb-10">
                    <Avatar className="w-9 h-9 border border-neutral-800">
                        <AvatarImage src={userProfile.profilePicture || user.photoURL || undefined} alt={userProfile.username || ''} />
                        <AvatarFallback>{(userProfile?.username || user.displayName || user.email || "?").charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                        <div className="relative">
                            <Input 
                                placeholder="Add a comment..." 
                                className="bg-transparent border-0 border-b border-neutral-700 rounded-none px-0 focus-visible:ring-0 focus-visible:border-primary transition-colors text-white placeholder:text-neutral-500 h-10"
                                value={commentText}
                                onChange={(e) => setCommentText(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                                disabled={isSubmitting}
                            />
                            <div className="flex justify-between items-center mt-2">
                                <div className="flex items-center">
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button variant="ghost" size="icon" className="text-neutral-400 hover:text-white h-8 w-8">
                                                <Smile className="w-5 h-5"/>
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-2 bg-neutral-800 border-neutral-700">
                                            <div className="grid grid-cols-6 gap-1">
                                                {emojis.map((emoji) => (
                                                    <Button key={emoji} variant="ghost" size="icon" className="text-xl" onClick={() => handleEmojiSelect(emoji)}>
                                                        {emoji}
                                                    </Button>
                                                ))}
                                            </div>
                                        </PopoverContent>
                                    </Popover>
                                    <Button variant="ghost" size="icon" className="text-neutral-400 hover:text-white h-8 w-8">
                                        <AtSign className="w-4 h-4"/>
                                    </Button>
                                    <Button variant="ghost" size="icon" className="text-neutral-400 hover:text-white h-8 w-8" onClick={() => setIsGiftDialogOpen(true)}>
                                        <Gift className="w-4 h-4"/>
                                    </Button>
                                </div>
                                <div className="flex items-center gap-2">
                                    {commentText && (
                                        <Button variant="ghost" size="sm" onClick={() => setCommentText('')} disabled={isSubmitting}>
                                            Cancel
                                        </Button>
                                    )}
                                    <Button 
                                        size="sm" 
                                        className="rounded-full px-4" 
                                        disabled={!commentText.trim() || isSubmitting}
                                        onClick={handleAddComment}
                                    >
                                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Comment"}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="space-y-8">
                {isLoading ? (
                    Array.from({ length: 3 }).map((_, i) => <CommentSkeleton key={i} />)
                ) : commentsToShow.length > 0 ? (
                    commentsToShow.map((comment) => {
                        const isLiked = user ? comment.likedBy?.includes(user.uid) : false;
                        return (
                            <div key={comment.id} id={`comment-${comment.id}`} className="flex items-start space-x-3 group">
                                <Avatar className="w-9 h-9 border border-neutral-800">
                                    <AvatarImage src={comment.profilePicture || undefined}/>
                                    <AvatarFallback>{(comment.username || "?").charAt(0).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                    <div className="flex items-center flex-wrap gap-2 mb-1">
                                        <p className="font-semibold text-sm">@{comment.username}</p>
                                        
                                        {comment.userRole === 'admin' && (
                                            <Badge variant="default" className="h-4 px-1 text-[9px] bg-red-500 hover:bg-red-600 gap-0.5 border-0">
                                                <ShieldCheck className="w-2.5 h-2.5" /> Admin
                                            </Badge>
                                        )}
                                        {comment.userRole === 'author' && (
                                            <Badge variant="default" className="h-4 px-1 text-[9px] bg-primary hover:bg-primary/90 gap-0.5 border-0">
                                                <PenTool className="w-2.5 h-2.5" /> Author
                                            </Badge>
                                        )}

                                        <TimeAgo date={comment.timestamp} className="text-xs text-neutral-500" />
                                    </div>
                                    <p className="text-sm text-neutral-200 leading-relaxed">{comment.content}</p>
                                    <div className="flex items-center gap-4 mt-2">
                                        <div className="flex items-center">
                                            <button 
                                                className={cn(
                                                    "p-1.5 rounded-full hover:bg-white/10 transition-colors",
                                                    isLiked ? "text-primary" : "text-neutral-400 hover:text-white"
                                                )}
                                                onClick={() => handleLike(comment)}
                                                disabled={!user}
                                            >
                                                <Heart className={cn("w-4 h-4", isLiked && "fill-current")}/>
                                            </button>
                                            {comment.likes > 0 && (
                                                <span className="text-xs text-neutral-400 min-w-[12px]">{comment.likes}</span>
                                            )}
                                        </div>
                                        <button className="text-xs font-semibold text-neutral-400 hover:text-white transition-colors">
                                            Reply
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )
                    })
                ) : (
                    <div className="text-center py-10">
                        <MessageSquare className="w-10 h-10 text-neutral-700 mx-auto mb-3" />
                        <p className="text-neutral-500 text-sm italic">No comments yet. Be the first to share your thoughts!</p>
                    </div>
                )}
            </div>
            
            <GiftDialog isOpen={isGiftDialogOpen} onOpenChange={setIsGiftDialogOpen} mangaId={mangaId} />
        </div>
    )
}
