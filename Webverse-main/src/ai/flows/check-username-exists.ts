'use server';
/**
 * @fileOverview A flow to check if a username already exists.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { supabase } from '@/lib/supabase-client';

const CheckUsernameExistsInputSchema = z.object({
  username: z.string().describe('The username to check.'),
});
export type CheckUsernameExistsInput = z.infer<
  typeof CheckUsernameExistsInputSchema
>;

const CheckUsernameExistsOutputSchema = z.object({
  exists: z.boolean().describe('Whether the username already exists.'),
});
export type CheckUsernameExistsOutput = z.infer<
  typeof CheckUsernameExistsOutputSchema
>;

export async function checkUsernameExists(
  input: CheckUsernameExistsInput
): Promise<CheckUsernameExistsOutput> {
  return checkUsernameExistsFlow(input);
}

const checkUsernameExistsFlow = ai.defineFlow(
  {
    name: 'checkUsernameExistsFlow',
    inputSchema: CheckUsernameExistsInputSchema,
    outputSchema: CheckUsernameExistsOutputSchema,
  },
  async ({ username }) => {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('username', username)
        .limit(1);

      if (error) throw error;

      return { exists: !!(data && data.length > 0) };
    } catch (error) {
      console.error('Error checking username existence:', error);
      return { exists: false };
    }
  }
);