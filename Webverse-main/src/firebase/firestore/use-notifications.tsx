'use client';

import { useMemo } from 'react';
import { collection, query, orderBy } from 'firebase/firestore';
import { useCollection } from './use-collection';
import { useFirestore, useMemoFirebase } from '@/firebase/provider';
import type { Notification } from '@/lib/definitions';

/**
 * Hook to fetch and manage a user's notifications.
 * @param userId The ID of the user whose notifications to fetch.
 * @returns An object containing the notifications, unread count, loading state, and error.
 */
export function useNotifications(userId?: string) {
  const firestore = useFirestore();

  const notificationsQuery = useMemoFirebase(() => {
    if (!userId) return null;
    return query(
      collection(firestore, 'user_profiles', userId, 'notifications'),
      orderBy('timestamp', 'desc')
    );
  }, [firestore, userId]);

  const { data: notifications, isLoading, error } = useCollection<Notification>(notificationsQuery);

  const unreadCount = useMemo(() => {
    if (!notifications) return 0;
    return notifications.filter(n => !n.isRead).length;
  }, [notifications]);

  return {
    data: notifications,
    unreadCount,
    isLoading,
    error,
  };
}
