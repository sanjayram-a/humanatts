import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Supabase configuration - Replace with your actual values
const SUPABASE_URL = 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';

// Create Supabase client
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Auth functions (currently skipped but scaffolded)

/**
 * Sign up with email and password
 */
export const signUpWithEmail = async (
  email: string,
  password: string,
  displayName?: string
) => {
  // SKIPPED: Implement when auth is enabled
  console.log('Auth skipped: signUpWithEmail', { email, displayName });
  return { success: true, skipAuth: true };
  
  /*
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: displayName,
      },
    },
  });

  if (error) throw error;
  return data;
  */
};

/**
 * Sign in with email and password
 */
export const signInWithEmail = async (email: string, password: string) => {
  // SKIPPED: Implement when auth is enabled
  console.log('Auth skipped: signInWithEmail', { email });
  return { success: true, skipAuth: true };
  
  /*
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
  */
};

/**
 * Sign in with Google OAuth
 */
export const signInWithGoogle = async () => {
  // SKIPPED: Implement when auth is enabled
  console.log('Auth skipped: signInWithGoogle');
  return { success: true, skipAuth: true };
  
  /*
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: 'your-app-scheme://auth-callback',
    },
  });

  if (error) throw error;
  return data;
  */
};

/**
 * Sign out
 */
export const signOut = async () => {
  // SKIPPED: Implement when auth is enabled
  console.log('Auth skipped: signOut');
  return { success: true };
  
  /*
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  */
};

/**
 * Reset password
 */
export const resetPassword = async (email: string) => {
  // SKIPPED: Implement when auth is enabled
  console.log('Auth skipped: resetPassword', { email });
  return { success: true, skipAuth: true };
  
  /*
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: 'your-app-scheme://reset-password',
  });

  if (error) throw error;
  return data;
  */
};

/**
 * Get current user
 */
export const getCurrentUser = async () => {
  // SKIPPED: Return mock user when auth is disabled
  return {
    id: 'local-user',
    email: 'user@local.app',
    displayName: 'Local User',
    skipAuth: true,
  };
  
  /*
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
  */
};

/**
 * Check if user is authenticated
 */
export const isAuthenticated = async (): Promise<boolean> => {
  // SKIPPED: Always return true when auth is disabled
  return true;
  
  /*
  const { data: { session } } = await supabase.auth.getSession();
  return !!session;
  */
};

/**
 * Update user profile
 */
export const updateProfile = async (updates: { displayName?: string; avatarUrl?: string }) => {
  // SKIPPED: Implement when auth is enabled
  console.log('Auth skipped: updateProfile', updates);
  return { success: true, skipAuth: true };
  
  /*
  const { data, error } = await supabase.auth.updateUser({
    data: updates,
  });

  if (error) throw error;
  return data;
  */
};
