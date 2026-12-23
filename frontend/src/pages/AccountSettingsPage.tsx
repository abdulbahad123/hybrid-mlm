import React, { useEffect, useState } from 'react';
import { Trash2, Wallet } from 'lucide-react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';

export const EditProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(`${user?.first_name || ''} ${user?.last_name || ''}`.trim());
  const [msg, setMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parts = name.trim().split(/\s+/);
    const first_name = parts[0] || '';
    const last_name = parts.slice(1).join(' ') || '-';
    const { data } = await api.put('/profile', { first_name, last_name });
    setMsg(data.message);
    await refreshUser();
  };

  return (
    <Layout title="Edit Profile">
      <form onSubmit={handleSubmit} className="max-w-2xl hybrid-glass rounded-3xl p-6 space-y-5">
        <h2 className="text-base font-bold text-white">Profile Details</h2>
        {msg && <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-200 text-xs">{msg}</div>}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-400 flex items-center justify-center text-2xl font-extrabold text-white">
            {user?.first_name?.[0]}
          </div>
          <button type="button" onClick={() => setName(`${user?.first_name || ''} ${user?.last_name || ''}`.trim())} className="px-4 py-2 rounded-xl bg-white/10 text-xs font-semibold text-white">
            Reset
          </button>
        </div>
        <div>
          <label className="block text-xs text-purple-200 mb-1">Full Name</label>
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-white/5 border border-purple-400/25 rounded-xl px-4 py-2.5 text-sm text-white" />
        </div>
        <div>
          <label className="block text-xs text-purple-200 mb-1">Email</label>
          <input type="email" readOnly value={user?.email || ''} className="w-full bg-white/[0.03] border border-purple-400/15 rounded-xl px-4 py-2.5 text-sm text-slate-400" />
        </div>
        <button type="submit" className="btn-cyan px-6 py-2.5 rounded-xl text-xs font-bold">Update</button>
      </form>
    </Layout>
  );
};

export const AccountSettingsPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const [wallets, setWallets] = useState<any[]>([]);
  const [method, setMethod] = useState('BNB Smart Chain (BEP20)');
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => api.get('/crypto/wallets').then((res) => setWallets(res.data.wallets || []));
  useEffect(() => { load(); }, []);

  const addAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const shortNet = method.includes('ERC20') ? 'ERC20' : method.includes('TRC20') ? 'TRC20' : 'BEP20';
    const { data } = await api.post('/crypto/wallets', {
      label: `USDT - ${shortNet}`,
      network: method,
    });
    setMsg(data.message);
    await load();
    await refreshUser();
  };

  const setDefault = async (id: number) => {
    await api.post('/crypto/wallets/connect', { wallet_id: id });
    await load();
    await refreshUser();
  };

  const remove = async (id: number) => {
    await api.delete(`/crypto/wallets/${id}`);
    await load();
  };

  return (
    <Layout title="Account Settings">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={addAccount} className="lg:col-span-5 hybrid-glass rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white">Account Settings</h2>
          {msg && <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-200 text-xs">{msg}</div>}
          <div>
            <label className="block text-xs text-purple-200 mb-1.5">Select Method</label>
            <select value={method} onChange={(e) => setMethod(e.target.value)} className="w-full bg-[#110a24] border border-purple-400/30 rounded-xl px-4 py-2.5 text-sm text-white">
              <option value="BNB Smart Chain (BEP20)">USDT - BEP20 (BSC)</option>
              <option value="Ethereum (ERC20)">USDT - ERC20 (Ethereum)</option>
              <option value="TRON (TRC20)">USDT - TRC20 (TRON)</option>
            </select>
          </div>
          <button type="submit" className="btn-cyan px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5" /> Submit
          </button>
        </form>

        <div className="lg:col-span-7 hybrid-glass rounded-3xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white">Your Payment Accounts</h3>
          <div className="overflow-x-auto rounded-xl border border-purple-400/20">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-purple-400/20 bg-purple-950/40 text-purple-300">
                  <th className="px-4 py-3">Default</th>
                  <th className="px-4 py-3">Account Type</th>
                  <th className="px-4 py-3">Details</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-400/10">
                {wallets.map((w) => (
                  <tr key={w.id}>
                    <td className="px-4 py-3">
                      <input type="radio" checked={w.is_connected} onChange={() => setDefault(w.id)} />
                    </td>
                    <td className="px-4 py-3 font-semibold text-white">{w.network}</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{w.address.slice(0, 14)}...</td>
                    <td className="px-4 py-3">
                      {wallets.length > 1 && (
                        <button onClick={() => remove(w.id)} className="text-rose-400 hover:text-rose-300">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
};
