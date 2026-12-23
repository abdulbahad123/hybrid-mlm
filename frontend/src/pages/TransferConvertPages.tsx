import React, { useState } from 'react';
import { ArrowLeftRight, Send } from 'lucide-react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';

export const TransferFundPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const { data } = await api.post('/fund/transfer', { recipient_username: recipient, amount: Number(amount) });
      setMsg(data.message);
      setRecipient('');
      setAmount('');
      await refreshUser();
    } catch (e: any) {
      setErr(e.response?.data?.message || 'Transfer failed.');
    }
  };

  return (
    <Layout title="Transfer Fund">
      <form onSubmit={submit} className="max-w-xl hybrid-glass rounded-3xl p-6 space-y-4">
        <div className="flex justify-between"><h2 className="text-base font-bold text-white">P2P Fund Transfer</h2><span className="text-xs text-emerald-400 font-bold">Fund: {Number(user?.fund_wallet || 0).toFixed(2)} USDT</span></div>
        {msg && <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-200 text-xs">{msg}</div>}
        {err && <div className="p-3 rounded-xl bg-rose-500/20 text-rose-200 text-xs">{err}</div>}
        <input type="text" required value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="Recipient Username or UID" className="w-full bg-white/5 border border-purple-400/25 rounded-xl px-4 py-2.5 text-sm text-white" />
        <input type="number" required min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (USDT)" className="w-full bg-white/5 border border-purple-400/25 rounded-xl px-4 py-2.5 text-sm text-white" />
        <button type="submit" className="btn-cyan w-full py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2"><Send className="w-4 h-4" /> TRANSFER NOW</button>
      </form>
    </Layout>
  );
};

export const ConvertFundPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [amount, setAmount] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const { data } = await api.post('/fund/convert', { amount: Number(amount) });
      setMsg(data.message);
      setAmount('');
      await refreshUser();
    } catch (e: any) {
      setErr(e.response?.data?.message || 'Convert failed.');
    }
  };

  return (
    <Layout title="Fund Convert">
      <form onSubmit={submit} className="max-w-xl hybrid-glass rounded-3xl p-6 space-y-4">
        <h2 className="text-base font-bold text-white">Convert Fund Wallet → Main Wallet (1:1)</h2>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-white/5">Fund: <strong className="text-emerald-400">{Number(user?.fund_wallet || 0).toFixed(2)} USDT</strong></div>
          <div className="p-3 rounded-xl bg-white/5">Main: <strong className="text-purple-300">{Number(user?.main_wallet || 0).toFixed(2)} USDT</strong></div>
        </div>
        {msg && <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-200 text-xs">{msg}</div>}
        {err && <div className="p-3 rounded-xl bg-rose-500/20 text-rose-200 text-xs">{err}</div>}
        <input type="number" required min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (USDT)" className="w-full bg-white/5 border border-purple-400/25 rounded-xl px-4 py-2.5 text-sm text-white" />
        <button type="submit" className="btn-hybrid-purple w-full py-2.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2"><ArrowLeftRight className="w-4 h-4" /> CONVERT 1:1</button>
      </form>
    </Layout>
  );
};
