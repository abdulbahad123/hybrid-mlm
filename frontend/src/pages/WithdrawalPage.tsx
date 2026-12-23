import React, { useState } from 'react';
import { ArrowDownToLine } from 'lucide-react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';

export const WithdrawalPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [amount, setAmount] = useState('');
  const [network, setNetwork] = useState('BNB Smart Chain (BEP20)');
  const [address, setAddress] = useState(user?.wallet_address || '');
  const [instant, setInstant] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const fee = (Number(amount) || 0) * 0.05;
  const net = Math.max(0, (Number(amount) || 0) - fee);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const { data } = await api.post('/withdraw', {
        amount_usdt: Number(amount),
        network,
        destination_address: address,
        instant_test_payout: instant,
      });
      setMsg(data.message);
      setAmount('');
      await refreshUser();
    } catch (e: any) {
      setErr(e.response?.data?.message || 'Withdrawal failed.');
    }
  };

  return (
    <Layout title="Crypto Withdrawal">
      <div className="max-w-2xl hybrid-glass rounded-3xl p-6 space-y-5">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-base font-bold text-white">Withdraw USDT</h2>
            <p className="text-xs text-purple-200/75">5% processing fee • Min 10 USDT</p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-purple-300">Main Wallet</div>
            <div className="text-lg font-extrabold text-emerald-400">{Number(user?.main_wallet || 0).toFixed(2)} USDT</div>
          </div>
        </div>

        {msg && <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-xs">{msg}</div>}
        {err && <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/35 text-rose-200 text-xs">{err}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <select value={network} onChange={(e) => setNetwork(e.target.value)} className="w-full bg-white/5 border border-purple-400/25 rounded-xl px-4 py-2.5 text-sm text-white">
            <option value="BNB Smart Chain (BEP20)" className="bg-[#110a24]">BNB Smart Chain (BEP20)</option>
            <option value="Ethereum (ERC20)" className="bg-[#110a24]">Ethereum (ERC20)</option>
            <option value="TRON (TRC20)" className="bg-[#110a24]">TRON (TRC20)</option>
          </select>
          <input type="text" required value={address} onChange={(e) => setAddress(e.target.value)} placeholder={network.includes('TRC20') ? 'T...' : '0x...'} className="w-full bg-white/5 border border-purple-400/25 rounded-xl px-4 py-2.5 text-sm font-mono text-white" />
          <input type="number" required min="10" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (USDT)" className="w-full bg-white/5 border border-purple-400/25 rounded-xl px-4 py-2.5 text-sm text-white" />

          <div className="p-3.5 rounded-xl bg-black/30 text-xs flex justify-between">
            <span>Fee (5%): <strong className="text-rose-400">{fee.toFixed(2)} USDT</strong></span>
            <span>Net Payout: <strong className="text-emerald-400">{net.toFixed(2)} USDT</strong></span>
          </div>

          <label className="flex items-center gap-2 text-xs text-purple-200">
            <input type="checkbox" checked={instant} onChange={(e) => setInstant(e.target.checked)} />
            <span>Instant Test Mode Payout (Auto-settle to Sandbox Wallet)</span>
          </label>

          <button type="submit" className="btn-cyan w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2">
            <ArrowDownToLine className="w-4 h-4" /> REQUEST WITHDRAWAL
          </button>
        </form>
      </div>
    </Layout>
  );
};
