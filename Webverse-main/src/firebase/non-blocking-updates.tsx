'use client';
import { supabase } from '@/lib/supabase-client';

function parsePathAndData(path: string, data: any = {}) {
  const segments = path.replace(/^\/+|\/+$/g, '').split('/');
  let table = '';
  let id = '';
  const mappedData = { ...data };
  
  // Field mapping from camelCase to snake_case for Supabase
  const fieldMapping: Record<string, string> = {
    coverImageId: 'cover_image_id',
    coverImageUrl: 'cover_image_url',
    authorId: 'author_id',
    viewCount: 'view_count',
    likeCount: 'like_count',
    bookmarkCount: 'bookmark_count',
    uploadDate: 'upload_date',
    isCompleted: 'is_completed',
    lastUpdated: 'last_updated',
    collaboratorIds: 'collaborator_ids',
    seriesType: 'series_type',
    chapterNumber: 'chapter_number',
    pageImageIds: 'page_image_ids',
    pageImageUrls: 'page_image_urls',
    releaseDate: 'release_date',
    accessTier: 'access_tier',
    tierUpdatedAt: 'tier_updated_at',
    isPermanentlyLocked: 'is_permanently_locked',
    profilePicture: 'profile_picture',
    joinDate: 'join_date',
    isCreator: 'is_creator',
    isAdmin: 'is_admin',
    creatorType: 'creator_type',
    subscriptionTier: 'subscription_tier',
    isPromoPremium: 'is_promo_premium',
    premiumUntil: 'premium_until',
    personalLink: 'personal_link',
    instagramUrl: 'instagram_url',
    patreonUrl: 'patreon_url',
    pushNotificationsEnabled: 'push_notifications_enabled',
    hasCompletedOnboarding: 'has_completed_onboarding',
    studioOwnerId: 'studio_owner_id',
    favoriteManga: 'favorite_manga',
    favoriteGenres: 'favorite_genres',
    isMonetizationEnabled: 'is_monetization_enabled',
    totalViews: 'total_views',
    hasReachedMonetizationThreshold: 'has_reached_monetization_threshold',
    coinBalance: 'coin_balance',
    payoutBalance: 'payout_balance',
    lifetimeEarnings: 'lifetime_earnings',
    isUsed: 'is_used',
    usedBy: 'used_by',
    creatorId: 'creator_id',
    creatorUsername: 'creator_username',
    creatorProfilePicture: 'creator_profile_picture',
    imageUrls: 'image_urls',
    commentCount: 'comment_count',
    senderId: 'sender_id',
    senderUsername: 'sender_username',
    senderProfilePicture: 'sender_profile_picture',
    recipientId: 'recipient_id',
    reportedContentId: 'reported_content_id',
    contentType: 'content_type',
    reportedId: 'reported_id',
    portfolioUrl: 'portfolio_url',
    sampleFileUrl: 'sample_file_url',
    sampleText: 'sample_text',
    adminUid: 'admin_uid',
    adminUsername: 'admin_username',
    actionType: 'action_type',
    targetId: 'target_id',
    targetName: 'target_name',
    timestamp: 'timestamp',
  };

  // Convert keys
  for (const key of Object.keys(data)) {
    const value = data[key];
    const mappedKey = fieldMapping[key] || key;
    
    // Handle Firestore FieldValue increment and arrayUnion / arrayRemove
    if (value && typeof value === 'object') {
      if (value._methodName === 'FieldValue.increment' || value.constructor?.name === 'FieldValue' && value.operand !== undefined) {
        mappedData[mappedKey] = value.operand || value._operand || 1;
      } else if (value._methodName === 'FieldValue.arrayUnion' || value.elements !== undefined) {
        mappedData[mappedKey] = value.elements || value._elements || [];
      } else if (value._methodName === 'FieldValue.arrayRemove') {
        mappedData[mappedKey] = [];
      } else if (value.constructor?.name === 'Timestamp' || value.seconds !== undefined) {
        mappedData[mappedKey] = new Date((value.seconds || 0) * 1000).toISOString();
      } else {
        mappedData[mappedKey] = value;
      }
    } else {
      mappedData[mappedKey] = value;
    }
  }

  // Parse path segments to map tables and identify relationships
  if (segments.length === 2) {
    table = segments[0];
    id = segments[1];
    mappedData.id = id;
  } else if (segments.length === 4) {
    const parentTable = segments[0];
    const parentId = segments[1];
    const subCollection = segments[2];
    id = segments[3];
    mappedData.id = id;
    
    if (parentTable === 'mangas' && subCollection === 'chapters') {
      table = 'chapters';
      mappedData.manga_id = parentId;
    } else if (parentTable === 'user_profiles' && subCollection === 'notifications') {
      table = 'notifications';
      mappedData.recipient_id = parentId;
    } else if (parentTable === 'user_profiles' && subCollection === 'received_gifts') {
      table = 'gifts';
      mappedData.receiver_id = parentId;
    } else if (parentTable === 'community_posts' && subCollection === 'comments') {
      table = 'post_comments';
      mappedData.post_id = parentId;
    } else {
      table = subCollection;
    }
  } else if (segments.length === 6) {
    const subCollection = segments[4];
    id = segments[5];
    mappedData.id = id;
    if (subCollection === 'comments') {
      table = 'chapter_comments';
      mappedData.manga_id = segments[1];
      mappedData.chapter_id = segments[3];
    } else {
      table = subCollection;
    }
  } else {
    table = segments[segments.length - 2] || segments[0];
    id = segments[segments.length - 1];
    mappedData.id = id;
  }

  // Remove fields that do not exist directly in schema columns
  delete mappedData.chapters;
  delete mappedData.collaborators;
  delete mappedData.staff;
  delete mappedData.payoutHistory;
  delete mappedData.payout_history;

  return { table, id, mappedData };
}

/**
 * Initiates a setDoc operation for a document reference.
 */
export function setDocumentNonBlocking(docRef: any, data: any, options: any = { merge: true }) {
  const { table, mappedData } = parsePathAndData(docRef.path, data);
  supabase.from(table).upsert(mappedData).then(({ error }) => {
    if (error) {
      console.error(`Supabase setDocument error [${table}]:`, error.message);
    }
  });
}

/**
 * Initiates an addDoc operation for a collection reference.
 */
export function addDocumentNonBlocking(colRef: any, data: any) {
  const { table, mappedData } = parsePathAndData(colRef.path, data);
  // Add ID if not present
  if (!mappedData.id) {
    mappedData.id = typeof crypto !== 'undefined' ? crypto.randomUUID() : Math.random().toString(36).substring(2);
  }
  
  return supabase.from(table).insert(mappedData).then(({ data: insertData, error }) => {
    if (error) {
      console.error(`Supabase addDocument error [${table}]:`, error.message);
      throw error;
    }
    return { id: mappedData.id };
  });
}

/**
 * Initiates an updateDoc operation for a document reference.
 */
export function updateDocumentNonBlocking(docRef: any, data: any) {
  const { table, id, mappedData } = parsePathAndData(docRef.path, data);
  supabase.from(table).update(mappedData).eq('id', id).then(({ error }) => {
    if (error) {
      console.error(`Supabase updateDocument error [${table}]:`, error.message);
    }
  });
}

/**
 * Initiates a deleteDoc operation for a document reference.
 */
export function deleteDocumentNonBlocking(docRef: any) {
  const segments = docRef.path.replace(/^\/+|\/+$/g, '').split('/');
  const table = segments[segments.length - 2] || segments[0];
  const id = segments[segments.length - 1];
  
  supabase.from(table).delete().eq('id', id).then(({ error }) => {
    if (error) {
      console.error(`Supabase deleteDocument error [${table}]:`, error.message);
    }
  });
}

/**
 * Uploads a file to Supabase Storage and returns the download URL.
 */
export async function uploadFileAndGetURL(
  path: string,
  file: File,
  onProgress?: (progress: number) => void
): Promise<string> {
  const cleanPath = path.replace(/^\/+/, '');
  const { data, error } = await supabase.storage
    .from('assets')
    .upload(cleanPath, file, {
      cacheControl: '3600',
      upsert: true,
    });
    
  if (error) {
    console.error('Supabase storage upload error:', error.message);
    throw error;
  }
  
  const { data: { publicUrl } } = supabase.storage
    .from('assets')
    .getPublicUrl(cleanPath);
    
  if (onProgress) onProgress(100);
  return publicUrl;
}