-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. USER PROFILES
create table public.user_profiles (
    id text primary key, -- Matches auth.users.id (UID string)
    username text unique not null,
    email text not null,
    profile_picture text,
    bio text,
    join_date timestamp with time zone default timezone('utc'::text, now()) not null,
    coins integer default 20 not null,
    is_creator boolean default false not null,
    is_admin boolean default false not null,
    creator_type text,
    subscription_tier text default 'Reader',
    is_promo_premium boolean default false,
    premium_until timestamp with time zone,
    followers integer default 0,
    personal_link text,
    instagram_url text,
    patreon_url text,
    push_notifications_enabled boolean default true,
    has_completed_onboarding boolean default false not null,
    studio_owner_id text references public.user_profiles(id) on delete set null,
    favorite_manga text[] default '{}',
    favorite_genres text[] default '{}',
    is_monetization_enabled boolean default false,
    total_views integer default 0,
    has_reached_monetization_threshold boolean default false,
    coin_balance integer default 0,
    payout_balance numeric default 0.0,
    lifetime_earnings numeric default 0.0
);

-- 2. PROMO CODES
create table public.promo_codes (
    id text primary key,
    code text unique not null,
    duration text not null, -- 'week' | 'month'
    is_used boolean default false not null,
    used_by text references public.user_profiles(id) on delete set null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    created_by text not null
);

-- 3. MANGAS (SERIES)
create table public.mangas (
    id text primary key,
    title text not null,
    author text not null,
    author_id text references public.user_profiles(id) on delete cascade not null,
    description text,
    cover_image_id text not null,
    cover_image_url text,
    genres text[] default '{}' not null,
    view_count integer default 0 not null,
    like_count integer default 0 not null,
    bookmark_count integer default 0 not null,
    upload_date timestamp with time zone default timezone('utc'::text, now()) not null,
    is_completed boolean default false not null,
    status text default 'Ongoing' not null,
    last_updated timestamp with time zone default timezone('utc'::text, now()) not null,
    collaborator_ids text[] default '{}',
    is_featured boolean default false,
    is_hidden boolean default false,
    series_type text default 'comic' not null,
    monetization_config jsonb default '{"adSystemEnabled": false, "unlockIntervalDays": 7, "isMonetizationActive": false}'::jsonb
);

-- 4. CHAPTERS
create table public.chapters (
    id text primary key,
    manga_id text references public.mangas(id) on delete cascade not null,
    chapter_number integer not null,
    title text not null,
    page_image_ids text[] default '{}',
    page_image_urls text[] default '{}',
    view_count integer default 0 not null,
    like_count integer default 0 not null,
    comment_count integer default 0 not null,
    release_date timestamp with time zone default timezone('utc'::text, now()) not null,
    access_tier integer default 1 not null,
    tier_updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    is_permanently_locked boolean default false,
    content text -- For novels
);

-- 5. CHAPTER COMMENTS
create table public.chapter_comments (
    id uuid primary key default gen_random_uuid(),
    manga_id text references public.mangas(id) on delete cascade not null,
    chapter_id text references public.chapters(id) on delete cascade not null,
    user_id text references public.user_profiles(id) on delete cascade not null,
    username text not null,
    profile_picture text,
    content text not null,
    timestamp timestamp with time zone default timezone('utc'::text, now()) not null,
    likes integer default 0 not null,
    liked_by text[] default '{}',
    user_role text
);

-- 6. COMMUNITY POSTS
create table public.community_posts (
    id uuid primary key default gen_random_uuid(),
    creator_id text references public.user_profiles(id) on delete cascade not null,
    creator_username text not null,
    creator_profile_picture text,
    content text not null,
    image_urls text[] default '{}',
    timestamp timestamp with time zone default timezone('utc'::text, now()) not null,
    likes integer default 0 not null,
    liked_by text[] default '{}',
    comment_count integer default 0 not null,
    view_count integer default 0 not null,
    collaborator_ids text[] default '{}'
);

-- 7. COMMUNITY COMMENTS
create table public.post_comments (
    id uuid primary key default gen_random_uuid(),
    post_id uuid references public.community_posts(id) on delete cascade not null,
    user_id text references public.user_profiles(id) on delete cascade not null,
    username text not null,
    profile_picture text,
    content text not null,
    timestamp timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 8. GIFTS TRANSACTIONS
create table public.gifts (
    id uuid primary key default gen_random_uuid(),
    sender_id text references public.user_profiles(id) on delete cascade not null,
    sender_username text not null,
    receiver_id text references public.user_profiles(id) on delete cascade not null,
    manga_id text references public.mangas(id) on delete set null,
    post_id uuid references public.community_posts(id) on delete set null,
    gift_id text not null,
    gift_name text not null,
    coins integer not null,
    timestamp timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 9. PAYOUT REQUESTS
create table public.payout_requests (
    id uuid primary key default gen_random_uuid(),
    user_id text references public.user_profiles(id) on delete cascade not null,
    username text not null,
    amount numeric not null,
    currency text default 'USD' not null,
    status text default 'pending' not null,
    requested_at timestamp with time zone default timezone('utc'::text, now()) not null,
    completed_at timestamp with time zone
);

-- 10. CREATOR APPLICATIONS
create table public.creator_applications (
    id uuid primary key default gen_random_uuid(),
    user_id text references public.user_profiles(id) on delete cascade not null,
    creator_name text not null,
    email text not null,
    creator_type text not null,
    portfolio_url text,
    sample_file_url text,
    sample_text text,
    status text default 'pending' not null,
    submitted_at timestamp with time zone default timezone('utc'::text, now()) not null,
    reviewed_at timestamp with time zone,
    reviewer_id text,
    rejection_reason text
);

-- 11. REPORTS
create table public.reports (
    id uuid primary key default gen_random_uuid(),
    user_id text references public.user_profiles(id) on delete cascade not null,
    reporter_id text not null,
    reported_content_id text not null,
    content_type text not null,
    reason text not null,
    details text,
    timestamp timestamp with time zone default timezone('utc'::text, now()) not null,
    status text default 'pending' not null,
    creator_id text
);

-- 12. ADMIN LOGS
create table public.admin_logs (
    id uuid primary key default gen_random_uuid(),
    admin_uid text references public.user_profiles(id) on delete cascade not null,
    admin_username text not null,
    action_type text not null,
    target_id text not null,
    target_name text not null,
    timestamp timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 13. NOTIFICATIONS
create table public.notifications (
    id uuid primary key default gen_random_uuid(),
    recipient_id text references public.user_profiles(id) on delete cascade not null,
    sender_id text,
    sender_username text,
    sender_profile_picture text,
    type text not null,
    manga_id text,
    manga_title text,
    chapter_id text,
    chapter_number integer,
    comment_id text,
    comment_content_preview text,
    timestamp timestamp with time zone default timezone('utc'::text, now()) not null,
    is_read boolean default false not null,
    message text,
    amount numeric,
    currency text
);

-- 14. LIKES (JOIN TABLE)
create table public.likes (
    id uuid primary key default gen_random_uuid(),
    user_id text references public.user_profiles(id) on delete cascade not null,
    target_type text not null,
    target_id text not null,
    timestamp timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(user_id, target_type, target_id)
);

-- 15. FOLLOWS (JOIN TABLE)
create table public.follows (
    id uuid primary key default gen_random_uuid(),
    follower_id text references public.user_profiles(id) on delete cascade not null,
    following_id text references public.user_profiles(id) on delete cascade not null,
    timestamp timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(follower_id, following_id)
);

-- Indexes for performance
create index idx_chapters_manga_id on public.chapters(manga_id);
create index idx_chapter_comments_chapter_id on public.chapter_comments(chapter_id);
create index idx_notifications_recipient_id on public.notifications(recipient_id);
