'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase-client';

export type WithId<T> = T & { id: string };

export interface UseCollectionResult<T> {
  data: WithId<T>[] | null;
  isLoading: boolean;
  error: Error | null;
}

function parseQuery(query: any) {
  let segments: string[] = [];
  
  if (query?.path) {
    segments = query.path.split('/');
  } else if (query?._query?.path?.segments) {
    segments = query._query.path.segments;
  } else if (typeof query === 'string') {
    segments = query.split('/');
  }
  
  let table = '';
  const filters: { field: string; op: string; value: any }[] = [];
  
  if (segments.length === 1) {
    table = segments[0];
  } else if (segments.length === 3) {
    const parentTable = segments[0];
    const parentId = segments[1];
    const subCollection = segments[2];
    
    if (parentTable === 'user_profiles' && subCollection === 'notifications') {
      table = 'notifications';
      filters.push({ field: 'recipient_id', op: '==', value: parentId });
    } else if (parentTable === 'user_profiles' && subCollection === 'received_gifts') {
      table = 'gifts';
      filters.push({ field: 'receiver_id', op: '==', value: parentId });
    } else if (parentTable === 'mangas' && subCollection === 'chapters') {
      table = 'chapters';
      filters.push({ field: 'manga_id', op: '==', value: parentId });
    } else if (parentTable === 'community_posts' && subCollection === 'comments') {
      table = 'post_comments';
      filters.push({ field: 'post_id', op: '==', value: parentId });
    } else {
      table = subCollection;
    }
  } else if (segments.length === 5) {
    const subCollection = segments[4];
    if (subCollection === 'comments') {
      table = 'chapter_comments';
      filters.push({ field: 'manga_id', op: '==', value: segments[1] });
      filters.push({ field: 'chapter_id', op: '==', value: segments[3] });
    } else {
      table = subCollection;
    }
  } else {
    table = segments[segments.length - 1] || 'unknown';
  }
  
  const mapField = (field: string) => {
    const mappings: Record<string, string> = {
      '__name__': 'id',
      'authorId': 'author_id',
      'isAdmin': 'is_admin',
      'isCreator': 'is_creator',
      'requestedAt': 'requested_at',
      'timestamp': 'timestamp',
      'viewCount': 'view_count',
      'chapterNumber': 'chapter_number',
      'uploadDate': 'upload_date',
      'creatorId': 'creator_id',
      'lastUpdated': 'last_updated',
      'collaboratorIds': 'collaborator_ids',
      'releaseDate': 'release_date',
      'requestedBy': 'user_id',
    };
    return mappings[field] || field;
  };

  const rawFilters = query?._query?.filters || [];
  for (const filter of rawFilters) {
    const field = filter.field?.canonicalString?.() || filter.field?.segments?.[0] || '';
    const op = filter.op || '==';
    const value = filter.value ?? filter.val;
    if (field) {
      filters.push({ field: mapField(field), op, value });
    }
  }
  
  const orders: { field: string; direction: 'asc' | 'desc' }[] = [];
  const rawOrders = query?._query?.explicitOrderBy || [];
  for (const order of rawOrders) {
    const field = order.field?.canonicalString?.() || order.field?.segments?.[0] || '';
    const direction = order.dir || 'asc';
    if (field) {
      orders.push({ field: mapField(field), direction });
    }
  }
  
  const limitVal = query?._query?.limit;
  
  return { table, filters, orders, limitVal };
}

export function useCollection<T = any>(
  memoizedTargetRefOrQuery: any | null | undefined
): UseCollectionResult<T> {
  const [data, setData] = useState<WithId<T>[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(!!memoizedTargetRefOrQuery);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!memoizedTargetRefOrQuery) {
      setData(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    const { table, filters, orders, limitVal } = parseQuery(memoizedTargetRefOrQuery);

    if (!table || table === 'unknown') {
      console.warn("useCollection: could not determine table name from", memoizedTargetRefOrQuery);
      setData([]);
      setIsLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        let builder = supabase.from(table).select('*');

        // Apply filters
        for (const f of filters) {
          if (f.op === '==' || f.op === 'eq') {
            builder = builder.eq(f.field, f.value);
          } else if (f.op === 'in') {
            builder = builder.in(f.field, Array.isArray(f.value) ? f.value : [f.value]);
          } else if (f.op === 'array-contains') {
            builder = builder.contains(f.field, [f.value]);
          } else if (f.op === '>') {
            builder = builder.gt(f.field, f.value);
          } else if (f.op === '<') {
            builder = builder.lt(f.field, f.value);
          }
        }

        // Apply sorting
        for (const o of orders) {
          builder = builder.order(o.field, { ascending: o.direction === 'asc' });
        }

        // Apply limits
        if (limitVal) {
          builder = builder.limit(limitVal);
        }

        const { data: resData, error: queryError } = await builder;

        if (queryError) {
          throw queryError;
        }

        // Convert snake_case columns back to camelCase to match typescript structures perfectly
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

        const parsedData = (resData || []).map((row: any) => {
          const item: any = {};
          for (const key of Object.keys(row)) {
            const mappedKey = camelCaseMapping[key] || key;
            item[mappedKey] = row[key];
          }
          return item;
        });

        setData(parsedData);
        setError(null);
      } catch (e: any) {
        console.error(`useCollection error fetching [${table}]:`, e.message || e);
        setError(e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();

    // Subscribe to live postgres changes
    const channel = supabase
      .channel(`public:${table}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => {
          fetchData();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [memoizedTargetRefOrQuery]);

  return { data, isLoading, error };
}
