import React, { useEffect, useState } from 'react';
import { Check, Copy, Coins, Plus, RefreshCw, ShieldCheck, Trash2, Wallet, X } from 'lucide-react';
import api from '../lib/api';

export interface SandboxWallet {
  id: number;
  label: string;
  address: string;
  network: string;
  usdt_balance: string;
  bnb_balance: string;
  is_connected: boolean;
}

export const CryptoWalletDrawer: React.FC<{ open: boolean; onClose: () => void; onWalletUpdated?: () => void }> = ({
  open,
  onClose,
  onWalletUpdated,
}) => {
  const [wallets, setWallets] = useState<SandboxWallet[]>([]);
  const [newNetwork, setNewNetwork] = useState('BNB Smart Chain (BEP20)');
  const [msg, setMsg] = useState<string | null>(null);
  const [copiedAddr, setCopiedAddr] = useState<string | null>(null);

  const loadWallets = async () => {
    const { data } = await api.get('/crypto/wallets');
    setWallets(data.wallets || []);
  };

  useEffect(() => {
    if (open) loadWallets();
  }, [open]);

  if (!open) return null;

  const handleFaucet = async (id: number) => {
    const { data } = await api.post('/crypto/wallets/faucet', { wallet_id: id });
    setMsg(data.message);
    await loadWallets();
    onWalletUpdated?.();
  };

  const handleConnect = async (id: number) => {
    const { data } = await api.post('/crypto/wallets/connect', { wallet_id: id });
    setMsg(data.message);
    await loadWallets();
    onWalletUpdated?.();
  };

  const handleCreate = async () => {
    const nextNum = wallets.reduce((m, w) => Math.max(m, w.id), 0) + 1;
    const shortNet = newNetwork.includes('ERC20') ? 'ERC20' : newNetwork.includes('TRC20') ? 'TRC20' : 'BEP20';
    const { data } = await api.post('/crypto/wallets', { label: `${shortNet} Test Wallet #${nextNum}`, network: newNetwork });
    setMsg(data.message);
    await loadWallets();
    onWalletUpdated?.();
  };

  const handleDelete = async (id: number) => {
    try {
      const { data } = await api.delete(`/crypto/wallets/${id}`);
      setMsg(data.message);
      await loadWallets();
      onWalletUpdated?.();
    } catch (e: any) {
      setMsg(e.response?.data?.message || 'Cannot remove.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-md bg-[#110a24] border-l border-purple-500/25 h-full overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/20 border border-purple-500/35 text-purple-300">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Crypto Wallet Sandbox</h2>
              <p className="text-[11px] text-purple-300">TEST MODE • BEP20 • ERC20 • TRC20</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/25 text-xs text-purple-200 flex gap-2">
          <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
          <span>Web3 Testnet Sandbox for BEP20, ERC20, and TRC20 USDT deposits &amp; payouts.</span>
        </div>

        {msg && <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">{msg}</div>}

        <div className="flex gap-2">
          <select value={newNetwork} onChange={(e) => setNewNetwork(e.target.value)} className="flex-1 bg-white/5 border border-purple-500/25 rounded-xl px-3 py-1.5 text-xs text-white">
            <option value="BNB Smart Chain (BEP20)" className="bg-[#110a24]">BNB Smart Chain (BEP20)</option>
            <option value="Ethereum (ERC20)" className="bg-[#110a24]">Ethereum (ERC20)</option>
            <option value="TRON (TRC20)" className="bg-[#110a24]">TRON (TRC20)</option>
          </select>
          <button onClick={handleCreate} className="btn-hybrid-purple flex items-center gap-1 px-3 py-1.5 rounded-xl text-white text-xs font-semibold">
            <Plus className="w-3.5 h-3.5" /> New Wallet
          </button>
          <button onClick={loadWallets} className="p-2 rounded-xl bg-white/5 text-slate-300"><RefreshCw className="w-3.5 h-3.5" /></button>
        </div>

        <div className="space-y-3">
          {wallets.map((w) => (
            <div key={w.id} className={`p-4 rounded-2xl border ${w.is_connected ? 'bg-purple-600/15 border-purple-400/50' : 'bg-white/[0.03] border-purple-500/20'}`}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="text-sm font-semibold text-white">{w.label}</span>
                  <div className="text-[10px] text-purple-300">{w.network}</div>
                </div>
                <div className="flex items-center gap-2">
                  {w.is_connected ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300">Connected</span>
                  ) : (
                    <button onClick={() => handleConnect(w.id)} className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-purple-600 text-white">Connect</button>
                  )}
                  {wallets.length > 1 && (
                    <button onClick={() => handleDelete(w.id)} className="p-1 rounded-lg bg-rose-500/15 text-rose-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 bg-black/40 px-3 py-2 rounded-lg mb-3">
                <code className="text-[11px] text-slate-300 truncate">{w.address}</code>
                <button onClick={() => { navigator.clipboard.writeText(w.address); setCopiedAddr(w.address); setTimeout(() => setCopiedAddr(null), 1500); }}>
                  {copiedAddr === w.address ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                <div className="p-2.5 rounded-xl bg-black/30">
                  <div className="text-[10px] text-slate-400">Test USDT</div>
                  <div className="font-bold text-emerald-400">{Number(w.usdt_balance).toFixed(2)} USDT</div>
                </div>
                <div className="p-2.5 rounded-xl bg-black/30">
                  <div className="text-[10px] text-slate-400">Gas</div>
                  <div className="font-bold text-amber-400">{Number(w.bnb_balance).toFixed(4)}</div>
                </div>
              </div>
              <button onClick={() => handleFaucet(w.id)} className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-semibold">
                <Coins className="w-3.5 h-3.5" /> Faucet: Mint +1,000 Test USDT
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
