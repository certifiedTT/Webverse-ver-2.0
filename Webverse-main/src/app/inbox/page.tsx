'use client';

import {
  Archive,
  Gift,
  Heart,
  MessageSquare,
  Users,
  Settings,
  BookUp,
  DownloadCloud,
  DollarSign,
  Banknote,
  CheckCircle,
  XCircle,
  ArrowLeft,
} from 'lucide-react';
import Link from 'next/link';
import { useUser, updateDocumentNonBlocking } from '@/firebase';
import type { Notification } from '@/lib/definitions';
import { doc } from 'firebase/firestore';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useRouter } from 'next/navigation';
import { useFirestore } from '@/firebase';
import { useNotifications } from '@/firebase/firestore/use-notifications';
import { TimeAgo } from '@/components/time-ago';


const EmptyState = ({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) => (
  <div className="text-center py-16">
    <div className="mx-auto bg-muted/50 text-muted-foreground w-16 h-16 rounded-full flex items-center justify-center mb-4">
        <Icon className="w-8 h-8" />
    </div>
    <h2 className="text-xl font-semibold">{title}</h2>
    <p className="mt-2 text-muted-foreground">{description}</p>
  </div>
);

const NotificationSkeleton = () => (
    <div className="flex items-center space-x-4 p-4">
        <Skeleton className="h-12 w-12 rounded-full" />
        <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
        </div>
    </div>
)


const getNotificationDetails = (notification: Notification) => {
    switch (notification.type) {
        case 'like':
            return {
                icon: <Heart className="w-5 h-5 text-white" />,
                iconBg: 'bg-pink-500',
                title: `${notification.senderUsername} liked your comment`,
                description: `"${notification.commentContentPreview}..."`,
            };
        case 'comment':
             return {
                icon: <MessageSquare className="w-5 h-5 text-white" />,
                iconBg: 'bg-green-500',
                title: `${notification.senderUsername} replied to you`,
                description: `"${notification.commentContentPreview}..."`,
            };
        case 'new_follower':
            return {
                icon: <Users className="w-5 h-5 text-white" />,
                iconBg: 'bg-blue-500',
                title: `You have a new follower`,
                description: `${notification.senderUsername} is now following you.`,
            };
        case 'new_chapter':
            return {
                icon: <BookUp className="w-5 h-5 text-white" />,
                iconBg: 'bg-purple-500',
                title: `New Chapter for ${notification.mangaTitle}`,
                description: `Chapter ${notification.chapterNumber} is now available.`,
            };
        case 'download_ready':
            return {
                icon: <DownloadCloud className="w-5 h-5 text-white" />,
                iconBg: 'bg-cyan-500',
                title: `${notification.mangaTitle} is ready for Offline Reading`,
                description: `Successfully downloaded and available in your Library.`,
            };
        case 'monetization_unlocked':
            return {
                icon: <DollarSign className="w-5 h-5 text-white" />,
                iconBg: 'bg-green-500',
                title: `Monetization Unlocked`,
                description: notification.message || "Congratulations! You can now earn money from your content.",
            };
        case 'withdrawal_request':
            return {
                icon: <Banknote className="w-5 h-5 text-white" />,
                iconBg: 'bg-blue-500',
                title: `Withdrawal Request Received`,
                description: `Your request to withdraw ${notification.currency || '$'}${notification.amount} is being processed.`,
            };
        case 'creator_approved':
            return {
                icon: <CheckCircle className="w-5 h-5 text-white" />,
                iconBg: 'bg-green-500',
                title: `Creator Application Approved!`,
                description: notification.message || `Congratulations! You're now a creator.`,
            };
        case 'creator_rejected':
            return {
                icon: <XCircle className="w-5 h-5 text-white" />,
                iconBg: 'bg-red-500',
                title: `Creator Application Update`,
                description: notification.message || `Your application was not approved at this time.`,
            };
        default:
            return {
                icon: <Archive className="w-5 h-5 text-white" />,
                iconBg: 'bg-gray-800 dark:bg-gray-700',
                title: 'System Notification',
                description: 'You have a new notification.',
            };
    }
};

export default function InboxPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const router = useRouter();

  const { data: notifications, isLoading, unreadCount } = useNotifications(user?.uid);

  const handleNotificationClick = (notification: Notification) => {
    if (!user) return;
    if (!notification.isRead) {
        const notifDocRef = doc(firestore, 'user_profiles', user.uid, 'notifications', notification.id);
        updateDocumentNonBlocking(notifDocRef, { isRead: true });
    }

    if (notification.type === 'new_chapter' && notification.mangaId && notification.chapterId) {
        router.push(`/manga/${notification.mangaId}/${notification.chapterId}`);
    } else if (notification.type === 'like' || notification.type === 'comment') {
        if (notification.mangaId && notification.chapterId && notification.commentId) {
            router.push(`/manga/${notification.mangaId}/${notification.chapterId}#comment-${notification.commentId}`);
        }
    } else if (notification.type === 'download_ready' && notification.mangaId) {
        router.push(`/library`);
    } else if (notification.type === 'monetization_unlocked' || notification.type === 'withdrawal_request') {
        router.push('/account/analytics');
    } else if (notification.type === 'creator_approved') {
        router.push('/upload');
    }
  }


  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <header className="flex items-center gap-2 mb-6">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="w-6 h-6" />
        </Button>
        <h1 className="font-headline text-3xl font-bold flex-1">Inbox</h1>
        <Button variant="ghost" size="icon" asChild>
          <Link href="/account/notification-settings">
            <Settings className="w-6 h-6" />
          </Link>
        </Button>
      </header>

      <Tabs defaultValue="activity" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="gifts">Gifts</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
          <TabsTrigger value="activity">
            Activity 
            {unreadCount > 0 && <Badge className="ml-2">{unreadCount}</Badge>}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="gifts">
            <EmptyState 
                icon={Gift}
                title="No Gifts Yet"
                description="Gifts from other users will appear here."
            />
        </TabsContent>

        <TabsContent value="messages">
             <EmptyState 
                icon={MessageSquare}
                title="No Messages"
                description="Your direct messages will appear here."
            />
        </TabsContent>

        <TabsContent value="activity">
          {!user ? (
             <EmptyState
              icon={Heart}
              title="Sign In to View Activity"
              description="Your notifications and activity updates will appear here."
            />
          ) : isLoading ? (
            <div className="space-y-2 mt-6">
                {[...Array(3)].map((_, i) => <NotificationSkeleton key={i} />)}
            </div>
          ) : notifications && notifications.length > 0 ? (
            <ul className="space-y-2 mt-6">
                {notifications.map((notification) => {
                    const details = getNotificationDetails(notification);
                    return (
                        <li key={notification.id}>
                            <button onClick={() => handleNotificationClick(notification)} className="w-full text-left">
                            <Card className={cn("transition-colors", notification.isRead ? 'bg-transparent hover:bg-muted/50' : 'bg-primary/10 hover:bg-primary/20')}>
                                <div className="p-4 flex items-center space-x-4">
                                    <Avatar className="w-12 h-12">
                                        <AvatarImage src={notification.senderProfilePicture || undefined} />
                                        <AvatarFallback>
                                             <div className={`w-full h-full rounded-full flex items-center justify-center ${details.iconBg}`}>
                                                {notification.senderUsername ? notification.senderUsername.charAt(0).toUpperCase() : details.icon}
                                            </div>
                                        </AvatarFallback>
                                    </Avatar>
                                
                                <div className="flex-1">
                                    <p className="font-semibold">{details.title}</p>
                                    <p className="text-sm text-muted-foreground line-clamp-1">
                                    {details.description}
                                    </p>
                                    <TimeAgo date={notification.timestamp} className="text-xs text-muted-foreground mt-1 block" />
                                </div>
                                {!notification.isRead && (
                                    <div className="w-2.5 h-2.5 rounded-full bg-primary self-start mt-1"></div>
                                )}
                                </div>
                            </Card>
                            </button>
                        </li>
                    )
                })}
            </ul>
          ) : (
             <EmptyState
              icon={Heart}
              title="No New Activity"
              description="Your notifications and activity updates will appear here."
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
