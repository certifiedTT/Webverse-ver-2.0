'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase-client';

type WithId<T> = T & { id: string };

export interface UseDocResult<T> {
  data: WithId<T> | null;
  isLoading: boolean;
  error: Error | null;
}

export function useDoc<T = any>(
  memoizedDocRef: any | null | undefined
): UseDocResult<T> {
  const [data, setData] = useState<WithId<T> | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(!!memoizedDocRef);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!memoizedDocRef) {
      setData(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    const path = memoizedDocRef.path || '';
    const segments = path.replace(/^\/+|\/+$/g, '').split('/');
    
    let table = '';
    let docId = '';
    
    if (segments.length === 2) {
      table = segments[0];
      docId = segments[1];
    } else if (segments.length === 4) {
      const parentTable = segments[0];
      const parentId = segments[1];
      const subCollection = segments[2];
      docId = segments[3];
      
      if (parentTable === 'mangas' && subCollection === 'chapters') {
        table = 'chapters';
      } else if (parentTable === 'user_profiles' && subCollection === 'notifications') {
        table = 'notifications';
      } else if (parentTable === 'user_profiles' && subCollection === 'received_gifts') {
        table = 'gifts';
      } else {
        table = subCollection;
      }
    } else {
      table = segments[segments.length - 2] || segments[0];
      docId = segments[segments.length - 1];
    }

    if (!table || !docId) {
      setData(null);
      setIsLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        const { data: resData, error: queryError } = await supabase
          .from(table)
          .select('*')
          .eq('id', docId)
          .maybeSingle();

        if (queryError) {
          throw queryError;
        }

        if (!resData) {
          setData(null);
          setError(null);
          return;
        }

        // Convert snake_case columns back to camelCase
        const camelCaseMapping: Record<string, string> = {
          'cover_image_id': 'coverImageId',
          'cover_image_url': 'coverImageUrl',
          'author_id': 'authorId',
          'view_count': 'viewCount',
          'like_count': 'likeCount',
          'bookmark_count': 'bookmarkCount',
          'upload_date': 'uploadDate',
          'is_completed': 'isCompleted',
          'last_updated': 'lastUpdated',
          'collaborator_ids': 'collaboratorIds',
          'series_type': 'seriesType',
          'chapter_number': 'chapterNumber',
          'page_image_ids': 'pageImageIds',
          'page_image_urls': 'pageImageUrls',
          'release_date': 'releaseDate',
          'access_tier': 'accessTier',
          'tier_updated_at': 'tierUpdatedAt',
          'is_permanently_locked': 'isPermanentlyLocked',
          'profile_picture': 'profilePicture',
          'join_date': 'joinDate',
          'is_creator': 'isCreator',
          'is_admin': 'isAdmin',
          'creator_type': 'creatorType',
          'subscription_tier': 'subscriptionTier',
          'is_promo_premium': 'isPromoPremium',
          'premium_until': 'premiumUntil',
          'personal_link': 'personalLink',
          'instagram_url': 'instagramUrl',
          'patreon_url': 'patreonUrl',
          'push_notifications_enabled': 'pushNotificationsEnabled',
          'has_completed_onboarding': 'hasCompletedOnboarding',
          'studio_owner_id': 'studioOwnerId',
          'favorite_manga': 'favoriteManga',
          'favorite_genres': 'favoriteGenres',
          'is_monetization_enabled': 'isMonetizationEnabled',
          'total_views': 'totalViews',
          'has_reached_monetization_threshold': 'hasReachedMonetizationThreshold',
          'coin_balance': 'coinBalance',
          'payout_balance': 'payoutBalance',
          'lifetime_earnings': 'lifetimeEarnings',
          'is_used': 'isUsed',
          'used_by': 'usedBy',
          'creator_id': 'creatorId',
          'creator_username': 'creatorUsername',
          'creator_profile_picture': 'creatorProfilePicture',
          'image_urls': 'imageUrls',
          'comment_count': 'commentCount',
          'sender_id': 'senderId',
          'sender_username': 'senderUsername',
          'sender_profile_picture': 'senderProfilePicture',
          'recipient_id': 'recipientId',
          'reported_content_id': 'reportedContentId',
          'content_type': 'contentType',
          'reported_id': 'reportedId',
          'portfolio_url': 'portfolioUrl',
          'sample_file_url': 'sampleFileUrl',
          'sample_text': 'sampleText',
          'admin_uid': 'adminUid',
          'admin_username': 'adminUsername',
          'action_type': 'actionType',
          'target_id': 'targetId',
          'target_name': 'targetName',
        };

        const item: any = {};
        for (const key of Object.keys(resData)) {
          const mappedKey = camelCaseMapping[key] || key;
          item[mappedKey] = resData[key];
        }

        setData(item);
        setError(null);
      } catch (e: any) {
        console.error(`useDoc error fetching [${table}:${docId}]:`, e.message || e);
        setError(e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();

    // Subscribe to live postgres changes on this single document
    const channel = supabase
      .channel(`public:${table}:id=eq.${docId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table, filter: `id=eq.${docId}` },
        () => {
          fetchData();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [memoizedDocRef]);

  return { data, isLoading, error };
}
