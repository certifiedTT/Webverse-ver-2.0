'use server';
/**
 * @fileOverview A flow to retrieve a user's profile by their username.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import type { UserProfile } from '@/lib/definitions';
import { supabase } from '@/lib/supabase-client';

const GetUserProfileByUsernameInputSchema = z.object({
  username: z.string().describe('The username of the user to find.'),
});
export type GetUserProfileByUsernameInput = z.infer<
  typeof GetUserProfileByUsernameInputSchema
>;

const GetUserProfileByUsernameOutputSchema = z.custom<UserProfile>().nullable();
export type GetUserProfileByUsernameOutput = z.infer<
  typeof GetUserProfileByUsernameOutputSchema
>;

export async function getUserProfileByUsername(
  input: GetUserProfileByUsernameInput
): Promise<GetUserProfileByUsernameOutput> {
  return getUserProfileByUsernameFlow(input);
}

const getUserProfileByUsernameFlow = ai.defineFlow(
  {
    name: 'getUserProfileByUsernameFlow',
    inputSchema: GetUserProfileByUsernameInputSchema,
    outputSchema: GetUserProfileByUsernameOutputSchema,
  },
  async ({ username }) => {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('username', username)
        .limit(1);

      if (error) throw error;

      if (!data || data.length === 0) {
        return null;
      }

      const row = data[0];
      
      // Convert database snake_case keys back to standard typescript camelCase properties
      const userProfile: UserProfile = {
        id: row.id,
        username: row.username,
        email: row.email,
        profilePicture: row.profile_picture || undefined,
        bio: row.bio || undefined,
        joinDate: row.join_date,
        favoriteManga: row.favorite_manga || [],
        isCreator: row.is_creator,
        isAdmin: row.is_admin,
        creatorType: row.creator_type as any || undefined,
        subscriptionTier: row.subscription_tier as any || 'Reader',
        isPromoPremium: row.is_promo_premium || undefined,
        premiumUntil: row.premium_until || undefined,
        followers: row.followers || 0,
        personalLink: row.personal_link || undefined,
        instagramUrl: row.instagram_url || undefined,
        patreonUrl: row.patreon_url || undefined,
        coins: row.coins || 20,
        favoriteGenres: row.favorite_genres || [],
        pushNotificationsEnabled: row.push_notifications_enabled,
        hasCompletedOnboarding: row.has_completed_onboarding,
        studioOwnerId: row.studio_owner_id || undefined,
        isMonetizationEnabled: row.is_monetization_enabled || undefined,
        totalViews: row.total_views || 0,
        hasReachedMonetizationThreshold: row.has_reached_monetization_threshold || undefined,
        coinBalance: row.coin_balance || 0,
        payoutBalance: row.payout_balance ? Number(row.payout_balance) : undefined,
        lifetimeEarnings: row.lifetime_earnings ? Number(row.lifetime_earnings) : undefined,
      };

      return userProfile;
    } catch (error) {
      console.error('Error fetching profile for username:', error);
      return null;
    }
  }
);