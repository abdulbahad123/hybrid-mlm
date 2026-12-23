import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../lib/api';

export interface User {
  id: number;
  uid: string;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  mobile: string | null;
  role: 'user' | 'admin';
  wallet_address: string | null;
  status: 'Active' | 'Inactive' | 'Suspended';
  package_value: string;
  main_wallet: string;
  fund_wallet: string;
  direct_income: string;
  level_income: string;
  rebirth_income: string;
  autopool_income: string;
  capping_limit: string;
  capping_earned: string;
  created_at: string;
  sponsor?: { id: number; uid: string; username: string; first_name: string; last_name: string } | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  demoLogin: (role: 'user' | 'admin') => Promise<User>;
  register: (payload: Record<string, unknown>) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    if (!localStorage.getItem('hybrid_token')) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/me');
      setUser(data.user);
    } catch {
      localStorage.removeItem('hybrid_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/login', { email, password });
    localStorage.setItem('hybrid_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const demoLogin = async (role: 'user' | 'admin') => {
    const { data } = await api.post('/demo-login', { role });
    localStorage.setItem('hybrid_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload: Record<string, unknown>) => {
    const { data } = await api.post('/register', payload);
    localStorage.setItem('hybrid_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/logout');
    } catch {}
    localStorage.removeItem('hybrid_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, demoLogin, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
