import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AdminLogin: React.FC = () => {
  const { login, demoLogin, logout } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const u = await login(email, password);
      if (u.role !== 'admin') {
        await logout();
        setError('Access denied: Admin credentials required.');
        return;
      }
      navigate('/admin');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAdmin = async () => {
    setError(null);
    setLoading(true);
    try {
      await demoLogin('admin');
      navigate('/admin');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Demo admin login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-hybrid-purple flex items-center justify-center p-4">
      <div className="w-full max-w-md hybrid-glass rounded-3xl p-8 space-y-6 border-amber-500/35">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-white">ADMIN PORTAL</h1>
          <p className="text-xs text-purple-200/75">Matrix &amp; AutoPool Administration</p>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/35 text-rose-200 text-xs">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Mail className="w-4 h-4 text-purple-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input type="text" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@hybridmlm.com" className="w-full bg-white/5 border border-purple-500/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white" />
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-purple-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full bg-white/5 border border-purple-500/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white" />
          </div>
          <button type="submit" disabled={loading} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-semibold text-sm">
            {loading ? 'Signing in...' : 'ADMIN SIGN IN'}
          </button>
        </form>

        <button type="button" onClick={handleDemoAdmin} disabled={loading} className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-semibold">
          <Shield className="w-3.5 h-3.5" /> Demo Admin Login
        </button>
      </div>
    </div>
  );
};
