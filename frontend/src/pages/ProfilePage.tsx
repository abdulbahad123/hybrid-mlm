import React, { useState } from 'react';
import { Check, Copy, Edit3, KeyRound, Share2, X } from 'lucide-react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [profileForm, setProfileForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    mobile: user?.mobile || '',
    wallet_address: user?.wallet_address || '',
  });
  const [pwForm, setPwForm] = useState({ current_password: '', password: '', password_confirmation: '' });

  const referralUrl = `${window.location.origin}/register?ref=${user?.uid}`;

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const { data } = await api.put('/profile', profileForm);
      setMsg(data.message);
      setEditOpen(false);
      await refreshUser();
    } catch (e: any) {
      setErr(e.response?.data?.message || 'Update failed.');
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const { data } = await api.post('/change-password', pwForm);
      setMsg(data.message);
      setPwOpen(false);
      setPwForm({ current_password: '', password: '', password_confirmation: '' });
    } catch (e: any) {
      setErr(e.response?.data?.message || 'Password change failed.');
    }
  };

  return (
    <Layout title="Dashboard">
      <div className="space-y-6">
        <div className="text-sm text-purple-200/80">
          User Profile / <span className="font-bold text-white">Profile</span>
        </div>

        {msg && <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-xs">{msg}</div>}
        {err && <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/35 text-rose-200 text-xs">{err}</div>}

        {/* Top Profile Banner Card (Screenshot 1) */}
        <div className="hybrid-glass rounded-3xl overflow-hidden">
          <div
            className="h-44 sm:h-52 w-full"
            style={{
              background:
                'linear-gradient(125deg, #fbbf24 0%, #f472b6 30%, #60a5fa 55%, #7c3aed 78%, #ec4899 100%)',
            }}
          />
          <div className="px-6 pb-6 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative">
            <div className="flex items-end gap-4 -mt-14 sm:-mt-16">
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-400 border-4 border-[#140b29] flex items-center justify-center text-3xl font-extrabold text-white shadow-xl">
                {user?.first_name?.[0]}
              </div>
              <div className="pb-1">
                <h2 className="text-xl font-bold text-white">
                  {user?.first_name} {user?.last_name}
                </h2>
                <p className="text-xs text-purple-200/80 mt-0.5">
                  {user?.role} •{' '}
                  {user?.created_at
                    ? new Date(user.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button onClick={() => setPwOpen(true)} className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" /> Change Password
              </button>
              <button onClick={() => setEditOpen(true)} className="btn-cyan px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5" /> Edit Profile
              </button>
            </div>
          </div>
        </div>

        {/* ABOUT & Additional Info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 hybrid-glass rounded-3xl p-6 space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-purple-300">ABOUT</div>
            <div className="space-y-3 text-sm">
              <div><span className="text-slate-400">Full Name:</span> <span className="text-white font-medium">{user?.first_name} {user?.last_name}</span></div>
              <div><span className="text-slate-400">User Name:</span> <span className="text-white font-medium">{user?.username}</span></div>
              <div><span className="text-slate-400">Role:</span> <span className="text-white font-medium capitalize">{user?.role}</span></div>
              <div><span className="text-slate-400">Email:</span> <span className="text-white font-medium">{user?.email}</span></div>
            </div>
          </div>

          <div className="lg:col-span-7 hybrid-glass rounded-3xl p-6 space-y-4">
            <div className="text-sm font-bold text-white">Additional Info</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-white/[0.04] border border-purple-400/20">
                <div className="text-purple-300">Sponsor</div>
                <div className="text-white font-semibold mt-1">{user?.sponsor ? `${user.sponsor.username} (${user.sponsor.uid})` : 'Root Member'}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.04] border border-purple-400/20">
                <div className="text-purple-300">Mobile</div>
                <div className="text-white font-semibold mt-1">{user?.mobile || 'Not set'}</div>
              </div>
              <div className="sm:col-span-2 p-3.5 rounded-xl bg-white/[0.04] border border-purple-400/20">
                <div className="text-purple-300">Crypto Wallet Address</div>
                <div className="text-white font-mono mt-1 break-all">{user?.wallet_address || 'Not connected'}</div>
              </div>
              <div className="sm:col-span-2 p-3.5 rounded-xl bg-white/[0.04] border border-purple-400/20 flex items-center justify-between gap-3">
                <div className="truncate">
                  <div className="text-purple-300 flex items-center gap-1"><Share2 className="w-3 h-3" /> Referral Link</div>
                  <div className="text-white truncate mt-1">{referralUrl}</div>
                </div>
                <button
                  onClick={() => { navigator.clipboard.writeText(referralUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                  className="btn-cyan px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={saveProfile} className="hybrid-glass rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-white">Edit Profile</h3>
              <button type="button" onClick={() => setEditOpen(false)}><X className="w-4 h-4 text-slate-300" /></button>
            </div>
            <input type="text" required value={profileForm.first_name} onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })} placeholder="First Name" className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3.5 py-2 text-sm text-white" />
            <input type="text" required value={profileForm.last_name} onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })} placeholder="Last Name" className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3.5 py-2 text-sm text-white" />
            <input type="text" value={profileForm.mobile} onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })} placeholder="Mobile" className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3.5 py-2 text-sm text-white" />
            <input type="text" value={profileForm.wallet_address} onChange={(e) => setProfileForm({ ...profileForm, wallet_address: e.target.value })} placeholder="Crypto Wallet Address" className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3.5 py-2 text-sm font-mono text-white" />
            <button type="submit" className="btn-cyan w-full py-2.5 rounded-xl text-xs font-bold">Save Changes</button>
          </form>
        </div>
      )}

      {pwOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={savePassword} className="hybrid-glass rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-white">Change Password</h3>
              <button type="button" onClick={() => setPwOpen(false)}><X className="w-4 h-4 text-slate-300" /></button>
            </div>
            <input type="password" required value={pwForm.current_password} onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })} placeholder="Current Password" className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3.5 py-2 text-sm text-white" />
            <input type="password" required value={pwForm.password} onChange={(e) => setPwForm({ ...pwForm, password: e.target.value })} placeholder="New Password" className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3.5 py-2 text-sm text-white" />
            <input type="password" required value={pwForm.password_confirmation} onChange={(e) => setPwForm({ ...pwForm, password_confirmation: e.target.value })} placeholder="Confirm New Password" className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3.5 py-2 text-sm text-white" />
            <button type="submit" className="btn-hybrid-purple w-full py-2.5 rounded-xl text-xs font-bold text-white">Update Password</button>
          </form>
        </div>
      )}
    </Layout>
  );
};
