import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, MailOpen, MessageSquare, Send, Ticket, X } from 'lucide-react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { DataTable } from '../components/DataTable';
import { useAuth } from '../context/AuthContext';

export const SupportPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [form, setForm] = useState({
    name: `${user?.first_name || ''} ${user?.last_name || ''}`.trim(),
    email: user?.email || '',
    description: '',
  });
  const [msg, setMsg] = useState<string | null>(null);
  const [activeTicket, setActiveTicket] = useState<any>(null);
  const [replyText, setReplyText] = useState('');

  const load = async () => {
    const res = await api.get('/support/tickets');
    setData(res.data);
    if (activeTicket) {
      const updated = res.data.tickets.find((t: any) => t.id === activeTicket.id);
      if (updated) setActiveTicket(updated);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.post('/support/tickets', form);
    setMsg(res.data.message);
    setForm({ ...form, description: '' });
    await load();
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    await api.post(`/support/tickets/${activeTicket.id}/reply`, { message: replyText });
    setReplyText('');
    await load();
  };

  return (
    <Layout title="Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* New Support Ticket Form (Screenshot 3) */}
          <form onSubmit={handleSubmit} className="lg:col-span-8 hybrid-glass rounded-3xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-white">New Support Ticket</h2>
              <p className="text-xs text-purple-200/75 mt-0.5">Need help? Fill out the form and our support team will get back to you as soon as possible.</p>
            </div>

            {msg && <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-xs">{msg}</div>}

            <div>
              <label className="block text-xs text-purple-200 mb-1">Name</label>
              <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full bg-white/5 border border-purple-400/25 rounded-xl px-4 py-2.5 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-purple-200 mb-1">Email</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full bg-white/5 border border-purple-400/25 rounded-xl px-4 py-2.5 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-purple-200 mb-1">Description</label>
              <textarea rows={3} required placeholder="Describe your issue" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full bg-white/5 border border-purple-400/25 rounded-xl px-4 py-2.5 text-sm text-white" />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button type="submit" className="btn-cyan py-2.5 rounded-xl text-xs font-bold">Send</button>
              <button type="button" onClick={() => setForm({ ...form, description: '' })} className="py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold">Reset</button>
            </div>
          </form>

          {/* Gold-Blue Total Tickets Card (Screenshot 3) */}
          <div
            className="lg:col-span-4 rounded-3xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden border border-amber-400/35"
            style={{ background: 'linear-gradient(155deg, rgba(217,168,78,0.85) 0%, rgba(124,108,160,0.85) 55%, rgba(30,78,155,0.92) 100%)' }}
          >
            <div className="absolute top-4 -right-8 rotate-45 bg-amber-500 text-white text-[10px] font-extrabold px-10 py-1 shadow">
              LIVE DATA
            </div>
            <Ticket className="w-12 h-12 text-white mb-4" />
            <div className="text-lg font-bold text-white">Total Tickets</div>
            <div className="text-xs text-white/80">Current month count</div>
            <div className="text-4xl font-extrabold text-white mt-4">{data?.total_month ?? 0}</div>
          </div>
        </div>

        {/* 4 Bottom Counter Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Open Ticket', count: data?.counts?.Open ?? 0, icon: <MailOpen className="w-6 h-6 text-emerald-400" />, color: 'text-emerald-400' },
            { label: 'Pending Ticket', count: data?.counts?.Pending ?? 0, icon: <Clock className="w-6 h-6 text-amber-400" />, color: 'text-amber-400' },
            { label: 'Waiting Ticket', count: data?.counts?.Waiting ?? 0, icon: <Clock className="w-6 h-6 text-orange-400" />, color: 'text-orange-400' },
            { label: 'Closed Ticket', count: data?.counts?.Closed ?? 0, icon: <CheckCircle2 className="w-6 h-6 text-emerald-400" />, color: 'text-emerald-400' },
          ].map((c) => (
            <div key={c.label} className="hybrid-glass rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-2">
              {c.icon}
              <div className="text-xs font-semibold text-white">{c.label}</div>
              <div className={`text-xl font-extrabold ${c.color}`}>{c.count}</div>
            </div>
          ))}
        </div>

        {/* Tickets Table */}
        <div className="hybrid-glass rounded-3xl p-6">
          <DataTable
            data={data?.tickets || []}
            columns={[
              { header: 'Ticket #', accessor: (t: any) => <span className="font-mono text-purple-300">{t.ticket_number}</span> },
              { header: 'Description', accessor: (t: any) => <span className="truncate max-w-xs block">{t.description}</span> },
              { header: 'Status', accessor: (t: any) => <span className="font-bold text-cyan-300">{t.status}</span> },
              {
                header: 'Action',
                accessor: (t: any) => (
                  <button onClick={() => setActiveTicket(t)} className="btn-cyan px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" /> View
                  </button>
                ),
              },
            ]}
          />
        </div>
      </div>

      {activeTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="hybrid-glass rounded-3xl p-6 max-w-lg w-full space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-white">{activeTicket.ticket_number} • {activeTicket.status}</h3>
              <button onClick={() => setActiveTicket(null)}><X className="w-4 h-4 text-slate-300" /></button>
            </div>
            <div className="max-h-64 overflow-y-auto space-y-2 p-3 rounded-xl bg-black/35">
              {activeTicket.messages?.map((m: any) => (
                <div key={m.id} className={`p-3 rounded-xl text-xs ${m.sender_role === 'admin' ? 'bg-purple-600/30 ml-6' : 'bg-white/10 mr-6'}`}>
                  <div className="text-[10px] font-bold text-purple-300 uppercase">{m.sender_role}</div>
                  <div className="text-white mt-0.5">{m.message}</div>
                </div>
              ))}
            </div>
            {activeTicket.status !== 'Closed' && (
              <form onSubmit={handleReply} className="flex gap-2">
                <input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Write reply..." className="flex-1 bg-white/5 border border-purple-400/30 rounded-xl px-3 py-2 text-xs text-white" />
                <button type="submit" className="btn-cyan px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1"><Send className="w-3.5 h-3.5" /> Send</button>
              </form>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
};
