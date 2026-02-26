import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../supabaseClient';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Helper: build user object from Supabase session + profile
  const buildUser = useCallback((session, prof) => {
    if (!session?.user) return null;
    const u = session.user;
    const displayName = prof?.display_name || u.user_metadata?.display_name || u.email?.split('@')[0] || 'User';
    return {
      id: u.id,
      email: u.email,
      displayName,
      avatar: displayName.charAt(0).toUpperCase(),
      role: prof?.role || u.user_metadata?.role || 'Analyst',
      loginTime: u.last_sign_in_at || new Date().toISOString(),
    };
  }, []);

  // Fetch profile from profiles table
  const fetchProfile = useCallback(async (userId) => {
    if (!isSupabaseConfigured()) return null;
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    return data;
  }, []);

  // Listen for auth state changes
  useEffect(() => {
    let didSetLoading = false;
    const setLoadingOnce = (val) => {
      if (!didSetLoading) { didSetLoading = true; setLoading(val); }
    };

    if (!isSupabaseConfigured()) {
      console.warn('Supabase not configured — skipping auth');
      setLoadingOnce(false);
      return;
    }

    // Safety timeout: if auth check takes > 2s, stop loading and show login
    const timeout = setTimeout(() => {
      console.warn('Auth check timed out — showing login');
      setLoadingOnce(false);
    }, 2000);

    // Get initial session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      try {
        if (session?.user) {
          const prof = await fetchProfile(session.user.id).catch(() => null);
          setProfile(prof);
          setUser(buildUser(session, prof));
        }
      } catch (err) {
        console.warn('AuthContext: error loading session', err);
      } finally {
        clearTimeout(timeout);
        setLoadingOnce(false);
      }
    }).catch((err) => {
      console.warn('AuthContext: getSession failed', err);
      clearTimeout(timeout);
      setLoadingOnce(false);
    });

    // Subscribe to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        try {
          if (event === 'SIGNED_IN' && session?.user) {
            const prof = await fetchProfile(session.user.id).catch(() => null);
            setProfile(prof);
            setUser(buildUser(session, prof));
          } else if (event === 'SIGNED_OUT') {
            setUser(null);
            setProfile(null);
          }
        } catch (err) {
          console.warn('AuthContext: onAuthStateChange error', err);
        }
      }
    );

    return () => {
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, [buildUser, fetchProfile]);

  const isAuthenticated = !!user;

  // Sign Up with email & password
  const signUp = useCallback(async (email, password, displayName) => {
    setAuthError(null);
    if (!isSupabaseConfigured()) {
      setAuthError('Supabase is not configured');
      return { success: false, error: 'Supabase is not configured' };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: displayName, role: 'Analyst' },
        },
      });

      if (error) {
        setAuthError(error.message);
        return { success: false, error: error.message };
      }

      // Create profile row (ignore errors - table may not exist yet)
      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          email,
          display_name: displayName,
          role: 'Analyst',
        }).catch(() => { });
      }

      // Check if email confirmation is required
      if (data.user && !data.session) {
        return { success: true, needsConfirmation: true };
      }

      return { success: true, needsConfirmation: false };
    } catch (err) {
      const msg = err.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง';
      setAuthError(msg);
      return { success: false, error: msg };
    }
  }, []);

  // Sign In with email & password
  const login = useCallback(async (email, password) => {
    setAuthError(null);
    if (!isSupabaseConfigured()) {
      setAuthError('Supabase is not configured');
      return { success: false, error: 'Supabase is not configured' };
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      clearTimeout(timeout);

      if (error) {
        setAuthError(error.message);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err) {
      const msg = err.name === 'AbortError'
        ? 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่อีกครั้ง'
        : (err.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
      setAuthError(msg);
      return { success: false, error: msg };
    }
  }, []);

  // Sign Out
  const logout = useCallback(async () => {
    try {
      if (isSupabaseConfigured() && user) {
        await supabase.auth.signOut();
      }
    } catch (e) {
      console.warn('Logout error:', e);
    }
    setUser(null);
    setProfile(null);
  }, [user]);

  // Update profile
  const updateProfile = useCallback(async (updates) => {
    if (!isSupabaseConfigured() || !user?.id) return false;
    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id);
    if (!error) {
      setProfile(prev => ({ ...prev, ...updates }));
      setUser(prev => ({
        ...prev,
        displayName: updates.display_name || prev.displayName,
        role: updates.role || prev.role,
      }));
    }
    return !error;
  }, [user?.id]);

  const value = {
    user,
    profile,
    isAuthenticated,
    loading,
    authError,
    signUp,
    login,
    logout,
    updateProfile,
    setAuthError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}