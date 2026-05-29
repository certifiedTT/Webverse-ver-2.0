'use server';
/**
 * @fileOverview A flow to retrieve a user's email address by their username.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { supabase } from '@/lib/supabase-client';

const GetEmailForUsernameInputSchema = z.object({
  username: z.string().describe('The username of the user to find.'),
});
export type GetEmailForUsernameInput = z.infer<
  typeof GetEmailForUsernameInputSchema
>;

const GetEmailForUsernameOutputSchema = z.object({
  email: z.string().email().nullable().describe('The email of the user, or null if not found.'),
});
export type GetEmailForUsernameOutput = z.infer<
  typeof GetEmailForUsernameOutputSchema
>;

export async function getEmailForUsername(
  input: GetEmailForUsernameInput
): Promise<GetEmailForUsernameOutput> {
  return getEmailForUsernameFlow(input);
}

const getEmailForUsernameFlow = ai.defineFlow(
  {
    name: 'getEmailForUsernameFlow',
    inputSchema: GetEmailForUsernameInputSchema,
    outputSchema: GetEmailForUsernameOutputSchema,
  },
  async ({ username }) => {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('email')
        .eq('username', username)
        .limit(1);

      if (error) throw error;

      if (!data || data.length === 0) {
        return { email: null };
      }

      return { email: data[0].email || null };
    } catch (error) {
      console.error('Error fetching email for username:', error);
      return { email: null };
    }
  }
);