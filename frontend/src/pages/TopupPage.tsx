import React, { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';

export const TopupPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [packages, setPackages] = useState<any[]>([]);
  const [selectedPkg, setSelectedPkg] = useState<number | null>(null);
  const [beneficiary, setBeneficiary] = useState(user?.username || '');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/packages').then((res) => {
      setPackages(res.data.packages || []);
      if (res.data.packages?.[0]) setSelectedPkg(res.data.packages[0].id);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;
    setMsg(null);
    setErr(null);
    setLoading(true);
    try {
      const { data } = await api.post('/topup', { beneficiary_username: beneficiary, package_id: selectedPkg });
      setMsg(data.message);
      await refreshUser();
    } catch (e: any) {
      setErr(e.response?.data?.message || 'Topup failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Topup & AutoPool Activation">
      <div className="max-w-3xl hybrid-glass rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Activate Hybrid Package</h2>
            <p className="text-xs text-purple-200/75">Triggers Direct, 5-Level Matrix, Global AutoPool &amp; Rebirth bonuses</p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-purple-300">Fund Wallet</div>
            <div className="text-sm font-bold text-emerald-400">{Number(user?.fund_wallet || 0).toLocaleString()} USDT</div>
          </div>
        </div>

        {msg && <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-xs">{msg}</div>}
        {err && <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/35 text-rose-200 text-xs">{err}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-purple-200 mb-1">Beneficiary Username or UID</label>
            <input type="text" required value={beneficiary} onChange={(e) => setBeneficiary(e.target.value)} className="w-full bg-white/5 border border-purple-400/25 rounded-xl px-4 py-2.5 text-sm text-white" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {packages.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => setSelectedPkg(p.id)}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  selectedPkg === p.id ? 'hybrid-active-pill border-purple-300 text-white' : 'bg-white/5 border-purple-500/25 text-slate-200'
                }`}
              >
                <div className="text-sm font-bold">{p.name}</div>
                <div className="text-xl font-extrabold mt-1">{Number(p.amount).toLocaleString()} USDT</div>
                <div className="text-[11px] opacity-85 mt-1">
                  Direct: {p.direct_bonus_percent}% • AutoPool: {p.autopool_reward} USDT • Rebirth: {p.rebirth_reward} USDT
                </div>
              </button>
            ))}
          </div>

          <button type="submit" disabled={loading} className="btn-cyan w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2">
            <TrendingUp className="w-4 h-4" /> {loading ? 'Activating...' : 'ACTIVATE PACKAGE'}
          </button>
        </form>
      </div>
    </Layout>
  );
};
