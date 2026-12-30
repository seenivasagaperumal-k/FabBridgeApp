import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../services/firebase';
import {
  fetchUserProfile,
  logoutUser,
  resolveAppRole,
} from '../services/authService';
import { subscribeUnreadNotificationsCount } from '../services/notificationService';
import { isAdminAccount } from '../constants/categories';
import { AppRole, UserProfile } from '../types/models';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  role: AppRole | null;
  loading: boolean;
  unreadCount: number;
  refreshProfile: () => Promise<void>;
  setSession: (profile: UserProfile, role: AppRole) => void;
  signOutApp: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  role: null,
  loading: true,
  unreadCount: 0,
  refreshProfile: async () => {},
  setSession: () => {},
  signOutApp: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadForUser = useCallback(async (firebaseUser: User | null) => {
    setUser(firebaseUser);
    if (!firebaseUser) {
      setProfile(null);
      setRole(null);
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    try {
      const p = await fetchUserProfile(firebaseUser.uid);
      if (isAdminAccount(p, firebaseUser.email)) {
        setProfile(
          p || {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            ownerName: 'Admin',
            role: 'Admin',
            status: 'active',
            verified: true,
          }
        );
        setRole('admin');
        setLoading(false);
        return;
      }

      if (!p) {
        setProfile(null);
        setRole(null);
        setLoading(false);
        return;
      }

      const status = String(p.status || 'pending').trim().toLowerCase();
      const allowed =
        status === 'active' || (status === 'approved' && p.verified === true);
      if (!allowed || p.suspended === true) {
        await logoutUser();
        setProfile(null);
        setRole(null);
        setLoading(false);
        return;
      }

      setProfile(p);
      setRole(resolveAppRole(p, firebaseUser.email));
    } catch {
      setProfile(null);
      setRole(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      loadForUser(firebaseUser);
    });
    return unsub;
  }, [loadForUser]);

  useEffect(() => {
    if (!user || !role || role === 'admin') {
      setUnreadCount(0);
      return;
    }
    const unsub = subscribeUnreadNotificationsCount(user.uid, setUnreadCount);
    return unsub;
  }, [user, role]);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    const p = await fetchUserProfile(auth.currentUser.uid);
    if (p) {
      setProfile(p);
      setRole(resolveAppRole(p, auth.currentUser.email));
    }
  }, []);

  const setSession = useCallback((p: UserProfile, r: AppRole) => {
    setProfile(p);
    setRole(r);
  }, []);

  const signOutApp = useCallback(async () => {
    await logoutUser();
    setUser(null);
    setProfile(null);
    setRole(null);
    setUnreadCount(0);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        loading,
        unreadCount,
        refreshProfile,
        setSession,
        signOutApp,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
