'use client';

import { useParams, useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useUser, useDoc, useFirestore, useMemoFirebase, updateDocumentNonBlocking, useCollection, addDocumentNonBlocking } from '@/firebase';
import type { Comment, UserProfile, Manga, Chapter } from '@/lib/definitions';
import { AtSign, ChevronLeft, Gift, Heart, Send, Smile, Loader2, Flag, MessageSquare, ShieldCheck, PenTool } from 'lucide-react';
import { useMemo, useState } from 'react';
import { GiftDialog } from '@/components/gift-dialog';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { doc, collection, query, orderBy, serverTimestamp, increment, arrayUnion, arrayRemove } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { ReportDialog } from '@/components/report-dialog';
import { Badge } from '@/components/ui/badge';
import { TimeAgo } from '@/components/time-ago';

const emojis = ['😀', '😂', '❤️', '🔥', '👍', '😭', '😮', '🤔', '🎉', '🤯', '😡', '🙏'];

const CommentSkeleton = () => (
    <div className="flex items-start space-x-3 py-4">
        <Skeleton className="w-10 h-10 rounded-full" />
        <div className="flex-1 space-y-2">
            <div className="flex gap-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3 w-12" />
            </div>
            <Skeleton className="h-4 w-full" />
            <div className="flex gap-4">
                <Skeleton className="h-3 w-10" />
                <Skeleton className="h-3 w-10" />
            </div>
        </div>
    </div>
);

export default function AllCommentsPage() {
    const { mangaId, chapterId } = useParams<{ mangaId: string; chapterId: string }>();
    const router = useRouter();
    const { user } = useUser();
    const firestore = useFirestore();
    const [isGiftDialogOpen, setIsGiftDialogOpen] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();
    const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);
    const [reportedComment, setReportedComment] = useState<Comment | null>(null);

    const mangaRef = useMemoFirebase(() => doc(firestore, 'mangas', mangaId), [firestore, mangaId]);
    const { data: manga } = useDoc<Manga>(mangaRef);

    const chapterRef = useMemoFirebase(() => 
        doc(firestore, 'mangas', mangaId, 'chapters', chapterId),
        [firestore, mangaId, chapterId]
    );
    const { data: chapter } = useDoc<Chapter>(chapterRef);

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
    };

    const handleReportClick = (comment: Comment) => {
        setReportedComment(comment);
        setIsReportDialogOpen(true);
    };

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

            const chapterDocRef = doc(firestore, 'mangas', mangaId, 'chapters', chapterId);
            updateDocumentNonBlocking(chapterDocRef, {
                commentCount: increment(1)
            });

            setCommentText('');
            toast({ description: "Comment posted!" });
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to post comment.'
            });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const handleLike = (comment: Comment) => {
        if (!user || !userProfile) return;

        const commentDocRef = doc(firestore, 'mangas', mangaId, 'chapters', chapterId, 'comments', comment.id);
        const isLiked = comment.likedBy?.includes(user.uid);
        
        if (isLiked) {
            updateDocumentNonBlocking(commentDocRef, {
                likes: increment(-1),
                likedBy: arrayRemove(user.uid)
            });
        } else {
            updateDocumentNonBlocking(commentDocRef, {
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
    };

    return (
        <div className="flex flex-col h-screen bg-background">
            <header className="sticky top-0 z-10 bg-background/95 backdrop-blur-md border-b">
                <div className="container mx-auto max-w-2xl flex items-center h-14 px-4">
                    <Button variant="ghost" size="icon" onClick={() => router.back()} className="mr-2">
                        <ChevronLeft className="w-6 h-6" />
                    </Button>
                    <div className="flex-1">
                        <h1 className="font-bold text-base leading-none">Comments</h1>
                        {chapter && <p className="text-[11px] text-muted-foreground mt-1 truncate">{manga?.title} • Chapter {chapter.chapterNumber}</p>}
                    </div>
                </div>
            </header>

            <main className="flex-1 overflow-y-auto">
                <div className="container mx-auto max-w-2xl px-4 py-6">
                    {/* Add Comment Section */}
                    {user && userProfile && (
                        <div className="flex items-start space-x-3 mb-10">
                            <Avatar className="w-10 h-10 border border-border">
                                <AvatarImage src={userProfile.profilePicture || user.photoURL || undefined} alt={userProfile.username || ''} />
                                <AvatarFallback>{(userProfile?.username || user.displayName || user.email || "?").charAt(0).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                                <div className="relative">
                                    <Input 
                                        placeholder="Add a comment..." 
                                        className="bg-transparent border-0 border-b border-border rounded-none px-0 focus-visible:ring-0 focus-visible:border-primary transition-colors text-foreground placeholder:text-muted-foreground h-10"
                                        value={commentText}
                                        onChange={(e) => setCommentText(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                                        disabled={isSubmitting}
                                    />
                                    <div className="flex justify-between items-center mt-2">
                                        <div className="flex items-center">
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground h-8 w-8">
                                                        <Smile className="w-5 h-5"/>
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-auto p-2">
                                                    <div className="grid grid-cols-6 gap-1">
                                                        {emojis.map((emoji) => (
                                                            <Button key={emoji} variant="ghost" size="icon" className="text-xl" onClick={() => handleEmojiSelect(emoji)}>
                                                                {emoji}
                                                            </Button>
                                                        ))}
                                                    </div>
                                                </PopoverContent>
                                            </Popover>
                                            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground h-8 w-8">
                                                <AtSign className="w-4 h-4"/>
                                            </Button>
                                            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground h-8 w-8" onClick={() => setIsGiftDialogOpen(true)}>
                                                <Gift className="w-4 h-4"/>
                                            </Button>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button variant="ghost" size="sm" onClick={() => setCommentText('')} disabled={isSubmitting}>
                                                Cancel
                                            </Button>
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

                    <div className="space-y-2">
                        {isLoading ? (
                            Array.from({ length: 6 }).map((_, i) => <CommentSkeleton key={i} />)
                        ) : comments && comments.length > 0 ? (
                            comments.map((comment) => {
                                const isLiked = user ? comment.likedBy?.includes(user.uid) : false;
                                return (
                                     <div key={comment.id} id={`comment-${comment.id}`} className="flex items-start space-x-3 py-4 group">
                                        <Avatar className="w-10 h-10 border border-border">
                                            <AvatarImage src={comment.profilePicture || undefined}/>
                                            <AvatarFallback>{(comment.username || "?").charAt(0).toUpperCase()}</AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1">
                                            <div className="flex items-center flex-wrap gap-2 mb-1">
                                                <p className="font-semibold text-sm text-foreground">@{comment.username}</p>
                                                
                                                {comment.userRole === 'admin' && (
                                                    <Badge variant="default" className="h-5 px-1.5 text-[10px] bg-red-500 hover:bg-red-600 gap-1 border-0">
                                                        <ShieldCheck className="w-3 h-3" /> Admin
                                                    </Badge>
                                                )}
                                                {comment.userRole === 'author' && (
                                                    <Badge variant="default" className="h-5 px-1.5 text-[10px] bg-primary hover:bg-primary/90 gap-1 border-0">
                                                        <PenTool className="w-3 h-3" /> Author
                                                    </Badge>
                                                )}
                                                {comment.userRole === 'creator' && (
                                                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px] gap-1">
                                                        Creator
                                                    </Badge>
                                                )}

                                                <TimeAgo date={comment.timestamp} className="text-xs text-muted-foreground" />
                                            </div>
                                            <p className="text-sm text-foreground/90 leading-relaxed">{comment.content}</p>
                                            <div className="flex items-center gap-4 mt-2">
                                                <div className="flex items-center">
                                                    <button
                                                        className={cn(
                                                            "p-1.5 rounded-full hover:bg-muted transition-colors",
                                                            isLiked ? "text-primary" : "text-muted-foreground hover:text-foreground"
                                                        )}
                                                        onClick={() => handleLike(comment)}
                                                        disabled={!user}
                                                    >
                                                        <Heart className={cn("w-4 h-4", isLiked && "fill-current")}/>
                                                    </button>
                                                    {comment.likes > 0 && (
                                                        <span className="text-xs text-muted-foreground min-w-[12px]">{comment.likes}</span>
                                                    )}
                                                </div>
                                                <button className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors">
                                                    Reply
                                                </button>
                                                <button
                                                    className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all p-1.5"
                                                    onClick={() => handleReportClick(comment)}
                                                    disabled={!user}
                                                    title="Report comment"
                                                >
                                                    <Flag className="w-3.5 h-3.5"/>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })
                        ) : (
                            <div className="text-center py-20">
                                <MessageSquare className="w-12 h-12 text-muted/30 mx-auto mb-4" />
                                <p className="text-muted-foreground">No comments yet. Start the conversation!</p>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            <GiftDialog isOpen={isGiftDialogOpen} onOpenChange={setIsGiftDialogOpen} mangaId={mangaId} />
            
            {reportedComment && (
                <ReportDialog
                    isOpen={isReportDialogOpen}
                    onOpenChange={setIsReportDialogOpen}
                    reportedContentId={reportedComment.id}
                    contentType="comment"
                />
            )}
        </div>
    );
}