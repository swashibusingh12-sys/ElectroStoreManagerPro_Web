import { supabase, isSupabaseConfigured } from './lib/supabase.js';

async function testConnection() {
  console.log('Supabase Configured:', isSupabaseConfigured);

  if (!supabase) {
    console.error('Supabase URL or Key Missing');
    return;
  }

  const { data, error } = await supabase.auth.getSession();

  if (error) {
    console.error('Connection Error:', error.message);
  } else {
    console.log('SUPABASE CONNECTION SUCCESSFUL!');
  }
}

testConnection();