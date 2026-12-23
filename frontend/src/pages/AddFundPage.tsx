import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Wallet, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { CryptoWalletDrawer, SandboxWallet } from '../components/CryptoWalletDrawer';
import { useAuth } from '../context/AuthContext';

export const AddFundPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const [modeInfo, setModeInfo] = useState<any>({ crypto_mode: 'sandbox' });
  const [wallets, setWallets] = useState<SandboxWallet[]>([]);
  const [gatewayNetwork, setGatewayNetwork] = useState<'BEP20' | 'ERC20' | 'TRC20'>('BEP20');
  const [gatewayPayment, setGatewayPayment] = useState<any>(null);
  const [amount, setAmount] = useState('50');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    const [m, w] = await Promise.all([api.get('/crypto/mode'), api.get('/crypto/wallets')]);
    setModeInfo(m.data);
    setWallets(w.data.wallets || []);
  };

  useEffect(() => { load(); }, []);

  const mode = modeInfo.crypto_mode || 'sandbox';
  const connected = wallets.find((w) => w.is_connected) || wallets[0];

  const handleSandboxConfirm = async () => {
    if (!connected) return;
    setErr(null);
    try {
      const { data } = await api.post('/crypto/deposit', { wallet_id: connected.id, amount_usdt: Number(amount) });
      setMsg(`${data.message} (Tx: ${data.deposit.tx_hash})`);
      setConfirmOpen(false);
      await load();
      await refreshUser();
    } catch (e: any) {
      setErr(e.response?.data?.message || 'Deposit failed.');
      setConfirmOpen(false);
    }
  };

  const handleGatewayCreate = async () => {
    setErr(null);
    try {
      const { data } = await api.post('/crypto/gateway/create', { amount_usdt: Number(amount), network: gatewayNetwork });
      setGatewayPayment(data.payment);
    } catch (e: any) {
      setErr(e.response?.data?.message || 'Gateway error.');
    }
  };

  const checkGateway = async () => {
    if (!gatewayPayment?.payment_id) return;
    const { data } = await api.get(`/crypto/gateway/status/${gatewayPayment.payment_id}`);
    if (data.deposit?.status === 'Completed') {
      setMsg(`Confirmed! ${data.deposit.amount_usdt} USDT credited.`);
      setGatewayPayment(null);
      await refreshUser();
    } else {
      setErr(`Status: ${data.gateway_status}`);
    }
  };

  return (
    <Layout title="Add Fund (Crypto)">
      <div className="max-w-2xl hybrid-glass rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Deposit USDT ({mode.toUpperCase()})</h2>
            <p className="text-xs text-purple-200/75">BEP20 • ERC20 (Ethereum) • TRC20 (TRON)</p>
          </div>
          {mode === 'sandbox' && (
            <button onClick={() => setDrawerOpen(true)} className="btn-hybrid-purple px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 text-white">
              <Wallet className="w-4 h-4" /> Test Wallet
            </button>
          )}
        </div>

        {mode === 'sandbox' && connected && (
          <div className="p-4 rounded-2xl bg-purple-600/15 border border-purple-400/35 flex justify-between items-center">
            <div className="truncate pr-3">
              <div className="text-[11px] text-purple-300 font-semibold">{connected.network}</div>
              <div className="text-xs font-mono text-white truncate">{connected.address}</div>
            </div>
            <div className="text-right shrink-0 font-bold text-emerald-400">{Number(connected.usdt_balance).toFixed(2)} USDT</div>
          </div>
        )}

        {msg && <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-xs flex gap-2"><CheckCircle2 className="w-4 h-4 shrink-0" /><span>{msg}</span></div>}
        {err && <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/35 text-rose-200 text-xs">{err}</div>}

        {!gatewayPayment ? (
          <>
            <div>
              <label className="block text-xs text-purple-200 mb-1">Amount (USDT)</label>
              <input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full bg-white/5 border border-purple-400/25 rounded-xl px-4 py-3 text-base font-bold text-white" />
            </div>

            {mode === 'sandbox' ? (
              <button onClick={() => setConfirmOpen(true)} className="btn-cyan w-full py-3 rounded-xl text-sm font-bold">
                DEPOSIT {amount} TEST USDT
              </button>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {(['BEP20', 'ERC20', 'TRC20'] as const).map((n) => (
                    <button key={n} type="button" onClick={() => setGatewayNetwork(n)} className={`py-2 rounded-xl text-xs font-bold border ${gatewayNetwork === n ? 'hybrid-active-pill border-purple-300 text-white' : 'bg-white/5 border-purple-500/25 text-slate-300'}`}>{n}</button>
                  ))}
                </div>
                <button onClick={handleGatewayCreate} className="btn-cyan w-full py-3 rounded-xl text-sm font-bold">GENERATE {gatewayNetwork} ADDRESS</button>
              </div>
            )}
          </>
        ) : (
          <div className="p-5 rounded-2xl bg-black/35 text-center space-y-4">
            <div className="text-sm font-bold text-white">Send {gatewayPayment.pay_amount} USDT</div>
            <div className="bg-white p-3 rounded-xl inline-block"><QRCodeSVG value={gatewayPayment.pay_address} size={140} /></div>
            <div className="text-xs font-mono text-purple-200 break-all">{gatewayPayment.pay_address}</div>
            <button onClick={checkGateway} className="btn-cyan px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"><RefreshCw className="w-3.5 h-3.5" /> Check Status</button>
          </div>
        )}
      </div>

      {confirmOpen && connected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="hybrid-glass rounded-3xl p-6 max-w-sm w-full space-y-4">
            <div className="flex justify-between items-center"><h3 className="text-sm font-bold text-white">Confirm Sandbox Deposit</h3><button onClick={() => setConfirmOpen(false)}><X className="w-4 h-4" /></button></div>
            <div className="text-xs text-purple-200">Deposit <strong>{amount} USDT</strong> from <code className="text-white">{connected.address.slice(0, 12)}...</code></div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setConfirmOpen(false)} className="py-2 rounded-xl bg-white/10 text-xs font-semibold">Reject</button>
              <button onClick={handleSandboxConfirm} className="btn-cyan py-2 rounded-xl text-xs font-bold">Confirm</button>
            </div>
          </div>
        </div>
      )}

      <CryptoWalletDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} onWalletUpdated={load} />
    </Layout>
  );
};
