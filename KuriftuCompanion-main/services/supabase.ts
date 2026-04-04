import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

// For mobile, we use Expo constants or environment variables.
const supabaseUrl = Constants.expoConfig?.extra?.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseKey = Constants.expoConfig?.extra?.SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.warn('Supabase URL or Anon Key is missing. Real-time updates may not work.');
}

export const supabase = createClient(supabaseUrl, supabaseKey);
