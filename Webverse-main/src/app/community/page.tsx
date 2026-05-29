
'use client';

import { useState } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, query, orderBy, limit, doc } from 'firebase/firestore';
import type { CommunityPost, UserProfile } from '@/lib/definitions';
import { Button } from '@/components/ui/button';
import { Plus, Sparkles, MessageSquare, Loader2, Wind } from 'lucide-react';
import { PostCard } from '@/components/community/post-card';
import { CreatePostDialog } from '@/components/community/create-post-dialog';
import { Skeleton } from '@/components/ui/skeleton';

export default function CommunityPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

    const userProfileRef = useMemoFirebase(() => user ? doc(firestore, 'user_profiles', user.uid) : null, [user, firestore]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

    const postsQuery = useMemoFirebase(() => 
        query(collection(firestore, 'community_posts'), orderBy('timestamp', 'desc'), limit(50)),
    [firestore]);
    
    const { data: posts, isLoading: arePostsLoading } = useCollection<CommunityPost>(postsQuery);

    const isCreator = !!userProfile?.isCreator;

    return (
        <div className="bg-background min-h-screen pb-20">
            <header className="container mx-auto px-4 py-8 md:py-16 max-w-screen-xl">
                <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
                    <div>
                        <h1 className="font-headline text-4xl md:text-6xl font-black tracking-tight text-primary flex items-center gap-4">
                            Community
                            <Sparkles className="w-8 h-8 text-yellow-400" />
                        </h1>
                        <p className="text-lg text-muted-foreground font-medium mt-2 max-w-xl">
                            The latest concepts, sketches, and updates from the WebVerse creators.
                        </p>
                    </div>
                    
                    {isCreator && (
                        <Button onClick={() => setIsCreateDialogOpen(true)} size="lg" className="rounded-2xl h-14 px-8 font-black gap-2 shadow-xl shadow-primary/20">
                            <Plus className="w-5 h-5" />
                            New Post
                        </Button>
                    )}
                </div>
            </header>

            <main className="container mx-auto px-4 max-w-2xl">
                {arePostsLoading || isUserLoading || isProfileLoading ? (
                    <div className="space-y-8">
                        {[...Array(3)].map((_, i) => (
                            <div key={i} className="space-y-4">
                                <div className="flex items-center gap-3">
                                    <Skeleton className="h-10 w-10 rounded-full" />
                                    <Skeleton className="h-4 w-32" />
                                </div>
                                <Skeleton className="aspect-square w-full rounded-3xl" />
                                <Skeleton className="h-4 w-3/4" />
                            </div>
                        ))}
                    </div>
                ) : posts && posts.length > 0 ? (
                    <div className="space-y-12">
                        {posts.map((post) => (
                            <PostCard key={post.id} post={post} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-32 border-2 border-dashed rounded-[48px] bg-muted/5">
                        <Wind className="mx-auto w-16 h-16 text-muted-foreground/20 mb-6" />
                        <h3 className="text-2xl font-black">Universe Quiet</h3>
                        <p className="text-muted-foreground mt-2 max-w-xs mx-auto">Be the first to share a concept or update with the community!</p>
                        {isCreator && (
                            <Button onClick={() => setIsCreateDialogOpen(true)} className="mt-8 rounded-xl font-bold">Create First Post</Button>
                        )}
                    </div>
                )}
            </main>

            <CreatePostDialog 
                isOpen={isCreateDialogOpen} 
                onOpenChange={setIsCreateDialogOpen} 
                userProfile={userProfile} 
            />
        </div>
    );
}
