'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { ArrowLeft, Bell } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, useDoc, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/definitions';
import { Skeleton } from '@/components/ui/skeleton';

const NotificationSettingItem = ({ title, description, checked, onCheckedChange }: { title: string, description: string, checked: boolean, onCheckedChange: (checked: boolean) => void }) => (
  <div className="flex items-center justify-between py-4">
    <div className="flex-1 pr-8">
      <p className="font-medium">{title}</p>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
    <Switch checked={checked} onCheckedChange={onCheckedChange} />
  </div>
);

export default function NotificationSettingsPage() {
  const router = useRouter();
  const { user } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'user_profiles', user.uid);
  }, [firestore, user]);

  const { data: userProfile, isLoading } = useDoc<UserProfile>(userProfileRef);
  
  const handlePushToggle = (checked: boolean) => {
    if (userProfileRef) {
        updateDocumentNonBlocking(userProfileRef, { pushNotificationsEnabled: checked });
    }
  }

  return (
    <div className="bg-muted/30 min-h-screen">
      <div className="container mx-auto max-w-2xl py-8">
        <header className="flex items-center justify-between py-4 bg-background rounded-t-xl px-6 border-b">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
                <ArrowLeft />
            </Button>
            <h1 className="text-xl font-bold flex items-center gap-2">
                <Bell className="w-5 h-5"/>
                Notifications
            </h1>
            <div className="w-10"></div>
        </header>

        <main className="bg-background rounded-b-xl px-6">
           <section className="py-6">
            <h2 className="text-lg font-semibold mb-2">Push Notifications</h2>
            <Card>
                <CardContent className="divide-y p-0">
                    {isLoading ? (
                        <div className="p-6">
                            <Skeleton className="h-10 w-full" />
                        </div>
                    ) : (
                        <div className="p-6">
                            <NotificationSettingItem 
                                title="Enable Web Push Notifications"
                                description="Get notified right in your browser for new chapters and replies."
                                checked={userProfile?.pushNotificationsEnabled || false}
                                onCheckedChange={handlePushToggle}
                            />
                        </div>
                    )}
                </CardContent>
            </Card>
          </section>
        </main>
      </div>
    </div>
  );
}
