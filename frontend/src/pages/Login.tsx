import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, Sparkles, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Login: React.FC = () => {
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
      if (u.role === 'admin') {
        await logout();
        setError('Please use /admin/login for Admin access.');
        return;
      }
      navigate('/dashboard/user');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoUser = async () => {
    setError(null);
    setLoading(true);
    try {
      await demoLogin('user');
      navigate('/dashboard/user');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-hybrid-purple flex items-center justify-center p-4">
      <div className="w-full max-w-md hybrid-glass rounded-3xl p-8 space-y-6">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-2xl hybrid-active-pill flex items-center justify-center font-black text-lg mx-auto">
            M
          </div>
          <h1 className="text-2xl font-extrabold text-white">Matrix &amp; AutoPool</h1>
          <p className="text-xs text-purple-200/75">Sign in to your Hybrid MLM account</p>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/35 text-rose-200 text-xs">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Mail className="w-4 h-4 text-purple-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input type="text" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@gmail.com or user1234567" className="w-full bg-white/5 border border-purple-500/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-400" />
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-purple-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full bg-white/5 border border-purple-500/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-400" />
          </div>
          <button type="submit" disabled={loading} className="btn-hybrid-purple w-full py-2.5 rounded-xl text-white font-semibold text-sm">
            {loading ? 'Signing in...' : 'SIGN IN'}
          </button>
        </form>

        <div className="pt-3 border-t border-purple-500/20 space-y-2.5">
          <div className="text-[11px] text-center text-purple-300 flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Quick Sandbox Demo
          </div>
          <button type="button" onClick={handleDemoUser} disabled={loading} className="btn-cyan w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold">
            <User className="w-3.5 h-3.5" /> Demo User Login
          </button>
        </div>

        <p className="text-center text-xs text-slate-300">
          New here? <Link to="/register" className="text-cyan-400 font-semibold">Create Account</Link>
        </p>
      </div>
    </div>
  );
};
