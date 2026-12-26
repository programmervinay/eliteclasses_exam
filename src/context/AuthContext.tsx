import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase, RECOVERY_STORAGE_KEY } from '../lib/supabase';
import type { Profile, StudentClass, UserRole } from '../types/database';

interface RegisterData {
  fullName: string;
  email: string;
  phone: string;
  studentClass: StudentClass;
  schoolName?: string;
  password: string;
  isTeacher?: boolean;
  teacherCode?: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  isAdmin: boolean;
  isPasswordRecovery: boolean;
  login: (email: string, password: string) => Promise<{ error: Error | null }>;
  register: (data: RegisterData) => Promise<{ error: Error | null }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  verifyRecoveryOtp: (email: string, token: string) => Promise<{ error: Error | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: Error | null }>;
  clearPasswordRecovery: () => void;
  refreshProfile: () => Promise<void>;
  updateProfile: (data: {
    fullName?: string;
    phone?: string;
    studentClass?: StudentClass;
    schoolName?: string;
    avatarUrl?: string | null;
  }) => Promise<{ error: Error | null }>;
}

const hasRecoveryUrlParams = () => {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash || '';
  const search = window.location.search || '';
  if (hash.includes('error=') || search.includes('error=')) return false;
  return hash.includes('type=recovery') || search.includes('type=recovery');
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (hasRecoveryUrlParams()) {
      sessionStorage.setItem(RECOVERY_STORAGE_KEY, '1');
      return true;
    }
    return sessionStorage.getItem(RECOVERY_STORAGE_KEY) === '1';
  });

  const clearPasswordRecovery = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(RECOVERY_STORAGE_KEY);
    }
    setIsPasswordRecovery(false);
  };

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        return null;
      }
      
      const prof = data as Profile;
      if (prof?.is_blocked || prof?.full_name?.startsWith('[FRAUD DELETED]') || prof?.school_name === '[ACCOUNT PERMANENTLY TERMINATED BY TEACHER]') {
        await supabase.auth.signOut().catch(() => {});
        return null;
      }
      return prof;
    } catch (err) {
      console.error('Profile fetch exception:', err);
      return null;
    }
  };

  const refreshProfile = async () => {
    if (user) {
      const prof = await fetchProfile(user.id);
      setProfile(prof);
    }
  };

  const syncSecureSessionCookie = async (accessToken?: string | null) => {
    try {
      if (accessToken) {
        await fetch('/api/auth/session', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          credentials: 'same-origin',
        });
      } else {
        await fetch('/api/auth/session', {
          method: 'DELETE',
          credentials: 'same-origin',
        });
      }
    } catch {
      // Safe no-op during Vite-only local dev without Vercel API server
    }
  };

  useEffect(() => {
    let active = true;
    let initialLoadedUserId: string | null = null;

    // 1. Initial session check
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!active) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        initialLoadedUserId = session.user.id;
        const prof = await fetchProfile(session.user.id);
        if (active) setProfile(prof);
        syncSecureSessionCookie(session.access_token);
      } else if (!hasRecoveryUrlParams() && !window.location.search.includes('code=')) {
        clearPasswordRecovery();
      }
      if (active) setLoading(false);
    });

    // 2. Auth state change listener (skip redundant INITIAL_SESSION duplicate profile fetch)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!active) return;

      if (event === 'PASSWORD_RECOVERY') {
        sessionStorage.setItem(RECOVERY_STORAGE_KEY, '1');
        setIsPasswordRecovery(true);
      } else if (event === 'SIGNED_OUT') {
        initialLoadedUserId = null;
        clearPasswordRecovery();
        syncSecureSessionCookie(null);
      } else if (event === 'USER_UPDATED') {
        clearPasswordRecovery();
      }

      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        if (event === 'INITIAL_SESSION' && initialLoadedUserId === session.user.id) {
          setLoading(false);
          return;
        }
        const prof = await fetchProfile(session.user.id);
        if (active) setProfile(prof);
        if (event !== 'TOKEN_REFRESHED') {
          syncSecureSessionCookie(session.access_token);
        }
      } else {
        setProfile(null);
      }
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    try {
      clearPasswordRecovery();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) throw error;
      if (data.user) {
        const prof = await fetchProfile(data.user.id);
        if (!prof) {
          await supabase.auth.signOut().catch(() => {});
          return { error: new Error('This account has been permanently terminated by the administrator.') };
        }
        setProfile(prof);
      }
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const register = async (data: RegisterData) => {
    try {
      const normalizedEmail = data.email.trim().toLowerCase();
      const isAdminAccount = normalizedEmail === 'gitwala.vinay@gmail.com' || (data.isTeacher && data.teacherCode === 'ELITE2026');

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: data.password,
        options: {
          data: {
            full_name: data.fullName.trim(),
            phone: data.phone.trim(),
            class: data.studentClass,
            school_name: data.schoolName?.trim() || null,
            teacher_code: data.teacherCode?.trim() || null,
          },
        },
      });

      if (authError) throw authError;

      if (authData.user) {
        // Fallback profile creation in case trigger was delayed
        const { error: profileError } = await supabase.from('profiles').upsert({
          id: authData.user.id,
          full_name: data.fullName.trim(),
          email: normalizedEmail,
          phone: data.phone.trim(),
          class: data.studentClass,
          school_name: data.schoolName?.trim() || null,
          role: isAdminAccount ? 'admin' : 'student',
        });
        if (profileError) {
          console.warn('Upsert profile notice:', profileError.message);
        }
        const prof = await fetchProfile(authData.user.id);
        setProfile(prof);
      }

      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const logout = async () => {
    clearPasswordRecovery();
    await syncSecureSessionCookie(null);
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
  };

  const resetPassword = async (email: string) => {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return { error: new Error('Please enter a valid email address.') };
      }

      // Check whether this email is registered (and not terminated/blocked) before sending OTP
      const { data: emailExists, error: checkError } = await supabase.rpc('check_email_exists', {
        p_email: normalizedEmail,
      });
      if (checkError) {
        console.warn('Email existence check warning:', checkError.message);
      } else if (!emailExists) {
        return { error: new Error('User not found') };
      }

      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const verifyRecoveryOtp = async (email: string, token: string) => {
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: token.trim(),
        type: 'recovery',
      });
      if (error) throw error;

      if (data.user) {
        const prof = await fetchProfile(data.user.id);
        if (!prof) {
          await supabase.auth.signOut().catch(() => {});
          return { error: new Error('This account has been permanently terminated by the administrator.') };
        }
        setProfile(prof);
      }

      sessionStorage.setItem(RECOVERY_STORAGE_KEY, '1');
      setIsPasswordRecovery(true);
      setSession(data.session ?? null);
      setUser(data.user ?? null);
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const updatePassword = async (newPassword: string) => {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) throw error;
      clearPasswordRecovery();
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const updateProfile = async (data: {
    fullName?: string;
    phone?: string;
    studentClass?: StudentClass;
    schoolName?: string;
    avatarUrl?: string | null;
  }) => {
    try {
      if (!user) throw new Error('Not logged in');

      const updates: Partial<Profile> = {
        updated_at: new Date().toISOString(),
      };
      if (data.fullName !== undefined) updates.full_name = data.fullName.trim();
      if (data.phone !== undefined) updates.phone = data.phone.trim();
      if (data.studentClass !== undefined) updates.class = data.studentClass;
      if (data.schoolName !== undefined) updates.school_name = data.schoolName.trim() || null;
      if (data.avatarUrl !== undefined) updates.avatar_url = data.avatarUrl;

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id);

      if (error) throw error;

      // Synchronize auth user metadata
      await supabase.auth.updateUser({
        data: {
          ...(data.fullName !== undefined && { full_name: data.fullName.trim() }),
          ...(data.phone !== undefined && { phone: data.phone.trim() }),
          ...(data.studentClass !== undefined && { class: data.studentClass }),
          ...(data.schoolName !== undefined && { school_name: data.schoolName.trim() || null }),
          ...(data.avatarUrl !== undefined && { avatar_url: data.avatarUrl }),
        },
      }).catch(() => {});

      await refreshProfile();
      // Non-blocking cache invalidation so updated avatar/name reflects on leaderboard
      fetch('/api/cache/invalidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scopes: ['leaderboard'], targetClass: data.studentClass || profile?.class }),
      }).catch(() => {});
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const isAdmin = Boolean(
    profile?.role === 'admin' ||
    profile?.role === 'teacher' ||
    user?.email?.toLowerCase() === 'gitwala.vinay@gmail.com'
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        isAdmin,
        isPasswordRecovery,
        login,
        register,
        logout,
        resetPassword,
        verifyRecoveryOtp,
        updatePassword,
        clearPasswordRecovery,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
