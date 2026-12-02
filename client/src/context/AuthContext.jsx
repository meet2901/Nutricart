import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as apiService from '../services/apiService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiService
      .getCurrentUser()
      .then((res) => {
        if (active) setUser(res?.user ?? res ?? null);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const demoLogin = useCallback(async (role = 'shopper') => {
    const res = await apiService.demoLogin(role);
    const loggedInUser = res?.user ?? res;
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await apiService.login(email, password);
    const loggedInUser = res?.user ?? res;
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async (formData) => {
    const res = await apiService.register(formData);
    const createdUser = res?.user ?? res;
    setUser(createdUser);
    return createdUser;
  }, []);

  const logout = useCallback(async () => {
    await apiService.logout();
    setUser(null);
  }, []);

  const switchRole = useCallback(async () => {
    const nextRole = user?.role === 'admin' ? 'shopper' : 'admin';
    return demoLogin(nextRole);
  }, [user, demoLogin]);

  const value = {
    user,
    loading,
    isAdmin: user?.role === 'admin',
    demoLogin,
    login,
    register,
    logout,
    switchRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
