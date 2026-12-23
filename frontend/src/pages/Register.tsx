import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Circle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Register: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    sponsor_id: params.get('ref') || 'user1234567',
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    password_confirmation: '',
    agree_terms: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const rules = useMemo(() => [
    { label: 'At least 8 characters', ok: form.password.length >= 8 },
    { label: 'Uppercase letter', ok: /[A-Z]/.test(form.password) },
    { label: 'Lowercase letter', ok: /[a-z]/.test(form.password) },
    { label: 'Number', ok: /[0-9]/.test(form.password) },
    { label: 'Special char (@$!%*?&)', ok: /[@$!%*?&#^()_+=-]/.test(form.password) },
  ], [form.password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(form);
      navigate('/dashboard/user');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-hybrid-purple flex items-center justify-center p-4 py-10">
      <div className="w-full max-w-lg hybrid-glass rounded-3xl p-8 space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-white">CREATE ACCOUNT</h1>
          <p className="text-xs text-purple-200/75 mt-1">Join Matrix &amp; AutoPool Hybrid MLM</p>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/35 text-rose-200 text-xs">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <input type="text" value={form.sponsor_id} onChange={(e) => setForm({ ...form, sponsor_id: e.target.value })} placeholder="Sponsor ID (e.g. user1234567)" className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white" />
          <div className="grid grid-cols-2 gap-3">
            <input type="text" required placeholder="First Name" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white" />
            <input type="text" required placeholder="Last Name" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white" />
          </div>
          <input type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white" />
          <div className="grid grid-cols-2 gap-3">
            <input type="password" required placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white" />
            <input type="password" required placeholder="Confirm Password" value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white" />
          </div>
          <div className="p-3 rounded-xl bg-black/25 grid grid-cols-2 gap-1.5">
            {rules.map((r) => (
              <div key={r.label} className="flex items-center gap-1.5 text-[11px]">
                {r.ok ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Circle className="w-3.5 h-3.5 text-slate-500" />}
                <span className={r.ok ? 'text-emerald-300' : 'text-slate-400'}>{r.label}</span>
              </div>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input type="checkbox" checked={form.agree_terms} onChange={(e) => setForm({ ...form, agree_terms: e.target.checked })} />
            <span>I agree to the Terms of Service and Privacy Policy</span>
          </label>
          <button type="submit" disabled={loading} className="btn-hybrid-purple w-full py-2.5 rounded-xl text-white font-semibold text-sm">
            {loading ? 'Creating...' : 'SIGN UP'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-300">
          Already have an account? <Link to="/login" className="text-cyan-400 font-semibold">Sign in</Link>
        </p>
      </div>
    </div>
  );
};
