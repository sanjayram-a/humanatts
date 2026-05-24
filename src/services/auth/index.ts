import { createClient, SupabaseClient, User, Session } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Get Supabase configuration from environment variables
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

// Validate configuration
const isConfigured = SUPABASE_URL.startsWith('https://') && SUPABASE_ANON_KEY.length > 0;

// Create Supabase client only if properly configured
let supabase: SupabaseClient | null = null;

if (isConfigured) {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
} else {
  console.warn('Supabase not configured. Auth features will use mock data.');
}

// Export supabase client (may be null if not configured)
export { supabase };

// Auth state
let currentSession: Session | null = null;
let currentUser: User | null = null;

/**
 * Initialize auth state listener
 */
export const initializeAuth = async (): Promise<void> => {
  if (!supabase) return;

  // Get initial session
  const { data: { session } } = await supabase.auth.getSession();
  currentSession = session;
  currentUser = session?.user || null;

  // Listen for auth changes
  supabase.auth.onAuthStateChange((_event, session) => {
    currentSession = session;
    currentUser = session?.user || null;
  });
};

/**
 * Sign up with email and password
 */
export const signUpWithEmail = async (
  email: string,
  password: string,
  displayName?: string
): Promise<{ user: User | null; session: Session | null; error?: string }> => {
  if (!supabase) {
    console.log('Auth not configured: signUpWithEmail', { email, displayName });
    return { user: null, session: null };
  }

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName,
        },
      },
    });

    if (error) {
      return { user: null, session: null, error: error.message };
    }

    return { user: data.user, session: data.session };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Sign up failed';
    return { user: null, session: null, error: message };
  }
};

/**
 * Sign in with email and password
 */
export const signInWithEmail = async (
  email: string,
  password: string
): Promise<{ user: User | null; session: Session | null; error?: string }> => {
  if (!supabase) {
    console.log('Auth not configured: signInWithEmail', { email });
    return { user: null, session: null };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { user: null, session: null, error: error.message };
    }

    return { user: data.user, session: data.session };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Sign in failed';
    return { user: null, session: null, error: message };
  }
};

/**
 * Sign in with Google OAuth
 */
export const signInWithGoogle = async (): Promise<{ error?: string }> => {
  if (!supabase) {
    console.log('Auth not configured: signInWithGoogle');
    return {};
  }

  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: 'humana://auth-callback',
      },
    });

    if (error) {
      return { error: error.message };
    }

    return {};
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Google sign in failed';
    return { error: message };
  }
};

/**
 * Sign out
 */
export const signOut = async (): Promise<{ error?: string }> => {
  if (!supabase) {
    console.log('Auth not configured: signOut');
    return {};
  }

  try {
    const { error } = await supabase.auth.signOut();

    if (error) {
      return { error: error.message };
    }

    currentSession = null;
    currentUser = null;
    return {};
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Sign out failed';
    return { error: message };
  }
};

/**
 * Reset password
 */
export const resetPassword = async (email: string): Promise<{ error?: string }> => {
  if (!supabase) {
    console.log('Auth not configured: resetPassword', { email });
    return {};
  }

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'humana://reset-password',
    });

    if (error) {
      return { error: error.message };
    }

    return {};
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Password reset failed';
    return { error: message };
  }
};

/**
 * Get current user
 */
export const getCurrentUser = (): User | null => {
  return currentUser;
};

/**
 * Get current session
 */
export const getCurrentSession = (): Session | null => {
  return currentSession;
};

/**
 * Check if user is authenticated
 */
export const isAuthenticated = (): boolean => {
  return !!currentSession;
};

/**
 * Check if Supabase is configured
 */
export const isSupabaseConfigured = (): boolean => {
  return isConfigured;
};

/**
 * Update user profile
 */
export const updateProfile = async (updates: {
  displayName?: string;
  avatarUrl?: string;
}): Promise<{ error?: string }> => {
  if (!supabase) {
    console.log('Auth not configured: updateProfile', updates);
    return {};
  }

  try {
    const { error } = await supabase.auth.updateUser({
      data: {
        display_name: updates.displayName,
        avatar_url: updates.avatarUrl,
      },
    });

    if (error) {
      return { error: error.message };
    }

    return {};
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Profile update failed';
    return { error: message };
  }
};

/**
 * Get user display info (works with or without auth)
 */
export const getUserDisplayInfo = (): { name: string; email: string; avatar?: string } => {
  if (currentUser) {
    return {
      name: currentUser.user_metadata?.display_name || currentUser.email?.split('@')[0] || 'User',
      email: currentUser.email || '',
      avatar: currentUser.user_metadata?.avatar_url,
    };
  }

  return {
    name: 'Local User',
    email: 'user@local.app',
  };
};
