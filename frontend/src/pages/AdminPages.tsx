import React, { useEffect, useState } from 'react';
import { Check, Coins, X } from 'lucide-react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { DataTable } from '../components/DataTable';

export const AdminOverview: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  useEffect(() => {
    api.get('/admin/overview').then((res) => setStats(res.data.stats));
  }, []);

  return (
    <Layout title="Admin Overview">
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Total Users', stats.total_users],
            ['Active Users', stats.active_users],
            ['Total Deposits', `${Number(stats.total_deposits).toLocaleString()} USDT`],
            ['Total Investments', `${Number(stats.total_investments).toLocaleString()} USDT`],
            ['Total Withdrawals', `${Number(stats.total_withdrawals).toLocaleString()} USDT`],
            ['Pending Withdrawals', stats.pending_withdrawals],
            ['AutoPool Entries', stats.autopool_entries],
            ['Open Tickets', stats.open_tickets],
          ].map(([k, v]) => (
            <div key={String(k)} className="hybrid-glass rounded-2xl p-5">
              <div className="text-xs text-purple-200/80">{k}</div>
              <div className="text-2xl font-extrabold text-white mt-1">{v}</div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
};

export const AdminUsers: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [modal, setModal] = useState<any>(null);
  const [form, setForm] = useState({ wallet: 'fund_wallet', action: 'credit', amount: '100' });

  const load = () => api.get('/admin/users').then((res) => setUsers(res.data.users || []));
  useEffect(() => { load(); }, []);

  const changeStatus = async (id: number, status: string) => {
    await api.patch(`/admin/users/${id}/status`, { status });
    load();
  };

  const submitWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal) return;
    await api.post(`/admin/users/${modal.id}/wallet`, { ...form, amount: Number(form.amount) });
    setModal(null);
    load();
  };

  return (
    <Layout title="Manage Users">
      <div className="hybrid-glass rounded-3xl p-6">
        <DataTable
          data={users}
          columns={[
            { header: 'UID', accessor: (u: any) => <span className="font-mono text-purple-300">{u.uid}</span> },
            { header: 'User', accessor: (u: any) => <div><div className="font-bold text-white">{u.first_name} {u.last_name}</div><div className="text-[11px] text-slate-400">{u.email}</div></div> },
            { header: 'Main Wallet', accessor: (u: any) => <span className="font-bold text-cyan-300">{Number(u.main_wallet).toFixed(2)} USDT</span> },
            { header: 'Fund Wallet', accessor: (u: any) => <span className="font-bold text-emerald-400">{Number(u.fund_wallet).toFixed(2)} USDT</span> },
            {
              header: 'Status',
              accessor: (u: any) => (
                <select value={u.status} onChange={(e) => changeStatus(u.id, e.target.value)} className="bg-[#110a24] border border-purple-500/30 rounded-lg px-2 py-1 text-xs text-white">
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Suspended">Suspended</option>
                </select>
              ),
            },
            {
              header: 'Actions',
              accessor: (u: any) => (
                <button onClick={() => setModal(u)} className="btn-cyan px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1">
                  <Coins className="w-3 h-3" /> Adjust
                </button>
              ),
            },
          ]}
        />
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={submitWallet} className="hybrid-glass rounded-3xl p-6 max-w-sm w-full space-y-4">
            <div className="flex justify-between"><h3 className="text-sm font-bold text-white">Adjust Wallet: {modal.username}</h3><button type="button" onClick={() => setModal(null)}><X className="w-4 h-4" /></button></div>
            <select value={form.wallet} onChange={(e) => setForm({ ...form, wallet: e.target.value })} className="w-full bg-[#110a24] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white">
              <option value="fund_wallet">Fund Wallet</option>
              <option value="main_wallet">Main Wallet</option>
            </select>
            <select value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })} className="w-full bg-[#110a24] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white">
              <option value="credit">Credit (+)</option>
              <option value="debit">Debit (-)</option>
            </select>
            <input type="number" required min="0.01" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white" />
            <button type="submit" className="btn-cyan w-full py-2.5 rounded-xl text-xs font-bold">Apply</button>
          </form>
        </div>
      )}
    </Layout>
  );
};

export const AdminWithdrawals: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);
  const load = () => api.get('/admin/withdrawals').then((res) => setRows(res.data.withdrawals || []));
  useEffect(() => { load(); }, []);

  const review = async (id: number, action: 'approve' | 'reject') => {
    await api.post(`/admin/withdrawals/${id}/review`, { action });
    load();
  };

  return (
    <Layout title="Admin: Withdrawals">
      <div className="hybrid-glass rounded-3xl p-6">
        <DataTable
          data={rows}
          columns={[
            { header: 'User', accessor: (w: any) => <span>{w.user?.username}</span> },
            { header: 'Amount', accessor: (w: any) => <span className="font-bold">{Number(w.amount_usdt).toFixed(2)} USDT</span> },
            { header: 'Net', accessor: (w: any) => <span className="font-bold text-emerald-400">{Number(w.net_usdt).toFixed(2)} USDT</span> },
            { header: 'Network', accessor: (w: any) => <span className="text-xs">{w.network}</span> },
            { header: 'Status', accessor: (w: any) => <span>{w.status}</span> },
            {
              header: 'Action',
              accessor: (w: any) => w.status === 'Pending' ? (
                <div className="flex gap-1.5">
                  <button onClick={() => review(w.id, 'approve')} className="p-1.5 rounded-lg bg-emerald-600 text-white"><Check className="w-3.5 h-3.5" /></button>
                  <button onClick={() => review(w.id, 'reject')} className="p-1.5 rounded-lg bg-rose-600 text-white"><X className="w-3.5 h-3.5" /></button>
                </div>
              ) : <span className="text-slate-400">Settled</span>,
            },
          ]}
        />
      </div>
    </Layout>
  );
};

export const AdminTickets: React.FC = () => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [active, setActive] = useState<any>(null);
  const [reply, setReply] = useState('');
  const [status, setStatus] = useState('Pending');

  const load = () => api.get('/admin/tickets').then((res) => setTickets(res.data.tickets || []));
  useEffect(() => { load(); }, []);

  const changeStatus = async (id: number, st: string) => {
    await api.patch(`/admin/tickets/${id}/status`, { status: st });
    load();
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !reply.trim()) return;
    await api.post(`/admin/tickets/${active.id}/reply`, { message: reply, status });
    setReply('');
    setActive(null);
    load();
  };

  return (
    <Layout title="Admin: Support Tickets">
      <div className="hybrid-glass rounded-3xl p-6">
        <DataTable
          data={tickets}
          columns={[
            { header: 'Ticket #', accessor: (t: any) => <span className="font-mono text-purple-300">{t.ticket_number}</span> },
            { header: 'User', accessor: (t: any) => <div><div className="font-semibold text-white">{t.user?.username}</div><div className="text-[10px] text-slate-400">{t.email}</div></div> },
            { header: 'Message / Details', accessor: (t: any) => <div className="max-w-xs"><div className="font-semibold text-purple-200 text-[11px]">{t.subject}</div><div className="text-slate-300 truncate">{t.description}</div></div> },
            {
              header: 'Status',
              accessor: (t: any) => (
                <select value={t.status} onChange={(e) => changeStatus(t.id, e.target.value)} className="bg-[#110a24] border border-purple-500/30 rounded-lg px-2 py-1 text-xs text-white">
                  <option value="Open">Open</option>
                  <option value="Pending">Pending</option>
                  <option value="Waiting">Waiting</option>
                  <option value="Closed">Closed</option>
                </select>
              ),
            },
            {
              header: 'Action',
              accessor: (t: any) => <button onClick={() => { setActive(t); setStatus(t.status); }} className="btn-cyan px-3 py-1 rounded-lg text-xs font-bold">View / Reply</button>,
            },
          ]}
        />
      </div>

      {active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={sendReply} className="hybrid-glass rounded-3xl p-6 max-w-lg w-full space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-white">{active.ticket_number} • {active.subject}</h3>
                <p className="text-[11px] text-purple-300">From: {active.name} ({active.email})</p>
              </div>
              <button type="button" onClick={() => setActive(null)}><X className="w-4 h-4" /></button>
            </div>

            <div className="max-h-56 overflow-y-auto space-y-2 p-3 rounded-xl bg-black/35 border border-purple-500/20">
              {active.messages && active.messages.length > 0 ? (
                active.messages.map((m: any) => (
                  <div key={m.id} className={`p-2.5 rounded-xl text-xs ${m.sender_role === 'admin' ? 'bg-purple-600/30 ml-6' : 'bg-white/10 mr-6'}`}>
                    <div className="text-[10px] font-bold uppercase text-purple-300 mb-0.5">
                      {m.sender_role === 'admin' ? 'Admin' : active.user?.username || 'User'}
                    </div>
                    <div className="text-white">{m.message}</div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-200">{active.description}</div>
              )}
            </div>

            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full bg-[#110a24] border border-purple-500/30 rounded-xl px-3 py-2 text-xs text-white">
              <option value="Open">Open</option><option value="Pending">Pending</option><option value="Waiting">Waiting</option><option value="Closed">Closed</option>
            </select>
            <textarea rows={3} required value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write reply..." className="w-full bg-white/5 border border-purple-500/30 rounded-xl p-3 text-xs text-white" />
            <button type="submit" className="btn-cyan w-full py-2.5 rounded-xl text-xs font-bold">Send Reply</button>
          </form>
        </div>
      )}
    </Layout>
  );
};

export const AdminSettings: React.FC = () => {
  const [form, setForm] = useState<any>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    api.get('/admin/settings').then((res) => setForm(res.data.settings));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data } = await api.put('/admin/settings', form);
    setMsg(data.message);
  };

  if (!form) return <Layout title="System Settings"><div className="p-10 text-center text-sm">Loading...</div></Layout>;

  return (
    <Layout title="System Settings">
      <form onSubmit={save} className="max-w-2xl hybrid-glass rounded-3xl p-6 space-y-4">
        <h2 className="text-base font-bold text-white">Hybrid MLM &amp; Crypto Gateway Settings</h2>
        {msg && <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-200 text-xs">{msg}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div><label className="block text-purple-200 mb-1">Withdrawal Fee (%)</label><input type="number" value={form.withdrawal_fee_percent || '5'} onChange={(e) => setForm({ ...form, withdrawal_fee_percent: e.target.value })} className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3 py-2 text-white" /></div>
          <div><label className="block text-purple-200 mb-1">Min Withdrawal (USDT)</label><input type="number" value={form.min_withdrawal_usdt || '10'} onChange={(e) => setForm({ ...form, min_withdrawal_usdt: e.target.value })} className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3 py-2 text-white" /></div>
          <div>
            <label className="block text-purple-200 mb-1">Sandbox Auto-Settle</label>
            <select value={form.sandbox_auto_settle || '1'} onChange={(e) => setForm({ ...form, sandbox_auto_settle: e.target.value })} className="w-full bg-[#110a24] border border-purple-500/30 rounded-xl px-3 py-2 text-white">
              <option value="1">Enabled</option><option value="0">Disabled</option>
            </select>
          </div>
          <div>
            <label className="block text-purple-200 mb-1">Active Crypto Mode</label>
            <select value={form.crypto_mode || 'sandbox'} onChange={(e) => setForm({ ...form, crypto_mode: e.target.value })} className="w-full bg-[#110a24] border border-purple-500/30 rounded-xl px-3 py-2 text-white">
              <option value="sandbox">Built-in Sandbox</option>
              <option value="metamask_bep20">MetaMask BEP20</option>
              <option value="nowpayments_sandbox">NOWPayments Sandbox Key</option>
              <option value="nowpayments_live">NOWPayments Live Key</option>
            </select>
          </div>
          <div><label className="block text-purple-200 mb-1">NOWPayments API Key</label><input type="password" value={form.nowpayments_api_key || ''} onChange={(e) => setForm({ ...form, nowpayments_api_key: e.target.value })} className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3 py-2 text-white" /></div>
          <div><label className="block text-purple-200 mb-1">NOWPayments IPN Secret</label><input type="password" value={form.nowpayments_ipn_secret || ''} onChange={(e) => setForm({ ...form, nowpayments_ipn_secret: e.target.value })} className="w-full bg-white/5 border border-purple-500/30 rounded-xl px-3 py-2 text-white" /></div>
        </div>
        <button type="submit" className="btn-cyan px-6 py-2.5 rounded-xl text-xs font-bold">Save Settings</button>
      </form>
    </Layout>
  );
};
