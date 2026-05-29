
export const MASTER_ADMIN_UID = 'gVnOkt0KqcYQeok1m35W68KOgXE3';

export type ReadingHistory = {
  mangaId: string;
  chapterId: string;
  timestamp: string; // ISO 8601 date string
};

export type AccessTier = 1 | 2 | 3;

export type Chapter = {
  id: string;
  chapterNumber: number;
  title: string;
  pageImageIds: string[]; // IDs from placeholder-images.json
  pageImageUrls?: string[]; // URLs for uploaded pages
  viewCount: number;
  likeCount: number;
  likedBy?: string[];
  commentCount: number;
  releaseDate: string; // ISO 8601 date string
  
  // Monetization Fields
  accessTier: AccessTier;
  tierUpdatedAt: string; // ISO 8601 date string
  isPermanentlyLocked?: boolean; // If true, exempt from automatic time-decay
  content?: string; // For novels
};

export type MangaStatus = 'Ongoing' | 'Completed' | 'Hiatus' | 'Season End' | 'Coming Soon';

export type CollaboratorRole = 'Author' | 'Artist' | 'Editor' | 'Translator' | 'Moderator';

export type Collaborator = {
  userId: string;
  username: string;
  role: CollaboratorRole;
  addedAt?: string;
};

export type SeriesType = 'comic' | 'novel';

export type CreatorType = "Comic Creator" | "Novel Writer" | "Studio";

export type MonetizationConfig = {
    adSystemEnabled: boolean;
    unlockIntervalDays: number; // Interval for cascading drop (default 7)
    isMonetizationActive: boolean;
};

export type Manga = {
  id:string;
  title: string;
  author: string;
  authorId: string; // UID of the creator
  description: string;
  coverImageId: string; // ID from placeholder-images.json
  coverImageUrl?: string; // URL for uploaded covers
  genres: string[];
  viewCount: number;
  likeCount: number;
  bookmarkCount: number;
  uploadDate: string; // ISO 8601 date string
  isCompleted: boolean; // Legacy field, kept for compatibility
  status: MangaStatus;
  lastUpdated: string; // ISO 8601 date string
  chapters?: Chapter[];
  collaborators?: Collaborator[];
  collaboratorIds?: string[]; // Flat list for security rules
  isFeatured?: boolean;
  isHidden?: boolean;
  seriesType: SeriesType;
  
  // Monetization Config
  monetizationConfig?: MonetizationConfig;
};

export type Payout = {
    id: string;
    amount: number;
    currency: string;
    status: 'pending' | 'completed' | 'failed';
    requestedAt: string;
    completedAt?: string;
}

export type PayoutRequest = {
    id: string;
    userId: string;
    username: string;
    amount: number;
    currency: string;
    status: 'pending' | 'completed' | 'failed';
    requestedAt: string;
    completedAt?: string;
}

export type UserProfile = {
    id: string;
    username: string;
    email: string;
    profilePicture?: string;
    bio?: string;
    joinDate: string; // ISO 8601 date string
    favoriteManga?: string[]; // Array of manga IDs
    readingHistory?: ReadingHistory[];
    isCreator?: boolean;
    isAdmin?: boolean;
    creatorType?: CreatorType;
    subscriptionTier?: 'Reader' | 'Manga-Fan';
    isPromoPremium?: boolean;
    premiumUntil?: string;
    followers?: number;
    followerCount?: number; // Total count for monetization
    personalLink?: string;
    instagramUrl?: string;
    patreonUrl?: string;
    coins?: number;
    favoriteGenres?: string[];
    pushNotificationsEnabled?: boolean;
    hasCompletedOnboarding?: boolean;

    // Studio & Staff Fields
    studioOwnerId?: string; // If this user is staff, points to the studio owner
    staff?: Collaborator[]; // If this user is a studio, lists their staff

    // Monetization fields
    isMonetizationEnabled?: boolean;
    totalViews?: number;
    hasReachedMonetizationThreshold?: boolean;
    coinBalance?: number; // Coins earned from gifts
    payoutBalance?: number; // In currency units (e.g., USD)
    lifetimeEarnings?: number; // In currency units
    payoutHistory?: Payout[];
};

export type PromoCode = {
    id: string;
    code: string;
    duration: 'week' | 'month';
    isUsed: boolean;
    usedBy?: string;
    createdAt: any;
    createdBy: string;
};

export type Comment = {
  id: string;
  userId: string;
  username: string;
  profilePicture?: string;
  content: string;
  timestamp: any; // Can be Firestore Timestamp or server-generated string
  likes: number;
  likedBy?: string[];
  userRole?: 'admin' | 'author' | 'creator';
};

export type Notification = {
  id: string;
  recipientId: string;
  senderId?: string; // Optional for system notifications
  senderUsername?: string;
  senderProfilePicture?: string;
  type: 'like' | 'comment' | 'new_follower' | 'new_chapter' | 'download_ready' | 'system' | 'monetization_unlocked' | 'withdrawal_request' | 'creator_approved' | 'creator_rejected';
  mangaId?: string;
  mangaTitle?: string;
  chapterId?: string;
  chapterNumber?: number;
  commentId?: string;
  commentContentPreview?: string;
  timestamp: any; // Can be Firestore Timestamp or string
  isRead: boolean;
  // Monetization specific fields
  message?: string;
  amount?: number;
  currency?: string;
};


export type Gift = {
  id: string;
  name: string;
  price: number; // in coins
  imageId: string;
};

export type GiftTransaction = {
  id: string;
  senderId: string;
  senderUsername: string;
  receiverId: string;
  mangaId?: string;
  postId?: string;
  giftId: string;
  giftName: string;
  coins: number;
  timestamp: any;
};

export type CreatorApplication = {
    id: string;
    userId: string;
    creatorName: string;
    email: string;
    creatorType: CreatorType;
    portfolioUrl?: string;
    sampleFileUrl?: string;
    sampleText?: string;
    status: 'pending' | 'approved' | 'rejected';
    submittedAt: any; // server timestamp
    reviewedAt?: any;
    reviewerId?: string;
    rejectionReason?: string;
};

export type Report = {
  id: string;
  userId: string; // reporterId mapped to userId for standard security gating
  reporterId: string; 
  reportedContentId: string;
  contentType: 'series' | 'chapter' | 'comment' | 'post';
  reason: string;
  details?: string;
  timestamp: any;
  status: 'pending' | 'reviewed' | 'resolved';
  creatorId?: string;
};

export type AdminAction = 'approve_creator' | 'reject_creator' | 'resolve_report' | 'mark_paid' | 'feature_manga' | 'hide_manga' | 'toggle_admin' | 'create_promo_code';

export type AdminLog = {
  id: string;
  adminUid: string;
  adminUsername: string;
  actionType: AdminAction;
  targetId: string;
  targetName?: string;
  timestamp: any;
};

export type CommunityPost = {
  id: string;
  creatorId: string;
  creatorUsername: string;
  creatorProfilePicture?: string;
  content: string;
  imageUrls: string[];
  timestamp: any;
  likes: number;
  likedBy: string[];
  commentCount: number;
  viewCount: number;
  collaborators?: Collaborator[];
  collaboratorIds?: string[];
};
