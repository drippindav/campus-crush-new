import { createClient } from '@supabase/supabase-js';

// Hardcoded for Vercel deployment
const supabaseUrl = 'https://mjtputwpdmsmpqcckqa.supabase.co';
const supabaseKey = 'sb_publishable_Sq04s82sr6uFK1U1AH6plA_h9Q_I_zD';

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables.');
}

export const supabase = createClient(supabaseUrl, supabaseKey);