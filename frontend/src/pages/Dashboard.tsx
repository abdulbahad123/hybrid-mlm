import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Download, Lock, Mail, Share2, ShoppingCart, Wallet } from 'lucide-react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { DataTable } from '../components/DataTable';

export const POOL_TIERS = [
  100, 200, 400, 800, 1600, 3200, 6400, 12800,
  25600, 51200, 102400, 204800, 409600, 819200, 1400000, 2100000,
];

const ProgressRing: React.FC<{ percent: number; bright?: boolean }> = ({ percent, bright = false }) => {
  const radius = 26;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (Math.min(100, Math.max(0, percent)) / 100) * circ;
  return (
    <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={bright ? '#d8b4fe' : 'rgba(167, 139, 250, 0.7)'}
          strokeWidth="5"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-xs font-bold text-white">{percent}%</span>
    </div>
  );
};

export const Dashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.get('/dashboard/summary').then((res) => setData(res.data));
  }, []);

  if (!data) {
    return (
      <Layout title="Dashboard">
        <div className="p-10 text-center text-purple-200 text-sm">Loading Hybrid Dashboard...</div>
      </Layout>
    );
  }

  const { user, incomes, team, payout_stats, package_details, user_pool_levels, recent_earnings } = data;
  const referralUrl = `${window.location.origin}/register?ref=${user.uid}`;
  const activePoolCount = Math.max(user_pool_levels?.length || 0, Number(user.package_value) >= 1500 ? 4 : 1);

  const teamRows = [
    { label: 'Total Directs', count: team.total_directs, pct: team.total_directs > 0 ? 100 : 0 },
    { label: 'Active Directs', count: team.active_directs, pct: team.total_directs > 0 ? Math.round((team.active_directs / team.total_directs) * 100) : 0 },
    { label: 'Inactive Directs', count: team.inactive_directs, pct: team.total_directs > 0 ? Math.round((team.inactive_directs / team.total_directs) * 100) : 0 },
    { label: 'Total generation', count: team.total_generation, pct: team.total_generation > 0 ? 100 : 0 },
    { label: 'Active generation', count: team.active_generation, pct: team.total_generation > 0 ? Math.round((team.active_generation / team.total_generation) * 100) : 0 },
  ];

  return (
    <Layout title="Dashboard">
      <div className="space-y-6">
        {/* Top 3-Column Row */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          <div className="xl:col-span-4 hybrid-glass rounded-3xl p-6 flex flex-col justify-between space-y-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-purple-200/80">Profile Summary</div>
                <div className="text-xl font-extrabold text-white mt-0.5">{user.uid}</div>
              </div>
              <Link to="/user/profile" className="btn-cyan flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold">
                <Download className="w-3.5 h-3.5" /> Profile
              </Link>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-cyan-400 flex items-center justify-center text-xl font-extrabold border-2 border-purple-300/40 shrink-0">
                {user.first_name?.[0]}
              </div>
              <div className="space-y-1">
                <div className="text-sm font-bold text-white">Good Morning, {user.first_name} {user.last_name}</div>
                <div className="text-xs text-purple-200/80">User ID: {user.uid}</div>
                <div className="text-xs font-semibold text-emerald-400">Status: {user.status}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <Link to="/user/fund/add" className="p-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-purple-400/20 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0"><Mail className="w-4 h-4" /></div>
                <div>
                  <div className="text-xs font-bold text-white">Wallets</div>
                  <div className="text-[11px] text-purple-200">{Number(user.main_wallet).toFixed(2)} USDT</div>
                </div>
              </Link>
              <Link to="/user/topup/index" className="p-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-purple-400/20 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0"><Wallet className="w-4 h-4" /></div>
                <div>
                  <div className="text-xs font-bold text-white">Package</div>
                  <div className="text-xs font-bold text-cyan-300">{Number(user.package_value).toLocaleString()} USDT</div>
                </div>
              </Link>
            </div>
          </div>

          <div className="xl:col-span-5 flex flex-col justify-between gap-4">
            {[
              { label: 'Direct Income', value: incomes.direct_income, today: incomes.today_direct, pct: incomes.direct_pct, bright: false },
              { label: 'level Income', value: incomes.level_income, today: incomes.today_level, pct: incomes.level_pct, bright: false },
              { label: 'Rebirth Income', value: incomes.rebirth_income, today: incomes.today_rebirth, pct: incomes.rebirth_pct, bright: false },
              { label: 'Total Income', value: incomes.total_income, today: null, pct: 100, bright: true },
            ].map((c) => (
              <div key={c.label} className="hybrid-glass rounded-2xl px-6 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-white">
                    {Number(c.value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT
                  </div>
                  <div className="text-xs text-purple-200/80 mt-0.5">{c.label}</div>
                  {c.today !== null && <div className="text-[11px] text-slate-300 mt-1">Today: {Number(c.today).toFixed(2)} USDT</div>}
                </div>
                <ProgressRing percent={c.pct} bright={c.bright} />
              </div>
            ))}
          </div>

          <div className="xl:col-span-3 hybrid-glass rounded-3xl p-5 flex flex-col justify-between space-y-3">
            <div>
              <h3 className="text-sm font-bold text-white">Team Section</h3>
              <p className="text-[11px] text-purple-200/75">Your team wallet income</p>
            </div>
            <div className="space-y-2.5 flex-1 flex flex-col justify-between">
              {teamRows.map((row) => (
                <div key={row.label} className="p-3 rounded-2xl bg-white/[0.04] border border-purple-400/20 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full border-2 border-purple-400/40 flex items-center justify-center text-xs font-bold text-purple-200 shrink-0">{row.count}</div>
                  <div>
                    <div className="text-xs font-bold text-white">{row.label}</div>
                    <div className="text-[11px] text-purple-200/80">{row.pct}%</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Referral Link Card */}
        <div className="hybrid-glass rounded-2xl p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex items-center gap-2.5 text-sm font-bold text-white shrink-0">
            <Share2 className="w-4 h-4 text-cyan-400" /> Referral Link:
          </div>
          <input readOnly value={referralUrl} className="flex-1 bg-black/30 border border-purple-400/25 rounded-xl px-4 py-2 text-xs text-slate-200" />
          <button
            onClick={() => { navigator.clipboard.writeText(referralUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
            className="btn-cyan px-5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>

        {/* Wallets Row + Payout Status Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="hybrid-glass rounded-2xl p-5">
            <div className="text-xs text-purple-200/80">Main Wallet</div>
            <div className="text-2xl font-extrabold text-white mt-1">{Number(user.main_wallet).toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT</div>
          </div>
          <div className="hybrid-glass rounded-2xl p-5">
            <div className="text-xs text-purple-200/80">Fund Wallet</div>
            <div className="text-2xl font-extrabold text-emerald-400 mt-1">{Number(user.fund_wallet).toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT</div>
          </div>
          <div className="hybrid-glass rounded-2xl p-5">
            <div className="text-xs text-purple-200/80">ReBirth Wallets</div>
            <div className="text-2xl font-extrabold text-amber-300 mt-1">{Number(incomes.rebirth_income).toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="hybrid-glass rounded-2xl p-5 flex justify-between items-center">
            <span className="text-xs text-purple-200">Payout Rejected</span>
            <span className="text-lg font-extrabold text-rose-400">{Number(payout_stats?.rejected || 0).toFixed(2)} USDT</span>
          </div>
          <div className="hybrid-glass rounded-2xl p-5 flex justify-between items-center">
            <span className="text-xs text-purple-200">Payout Released</span>
            <span className="text-lg font-extrabold text-emerald-400">{Number(payout_stats?.released || 0).toFixed(2)} USDT</span>
          </div>
          <div className="hybrid-glass rounded-2xl p-5 flex justify-between items-center">
            <span className="text-xs text-purple-200">Payout Pending</span>
            <span className="text-lg font-extrabold text-amber-400">{Number(payout_stats?.pending || 0).toFixed(2)} USDT</span>
          </div>
        </div>

        {/* My Package Details */}
        <div className="hybrid-glass rounded-2xl p-6 space-y-3">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h3 className="text-sm font-bold text-white">My Package Details</h3>
            <div className="flex gap-5 text-xs">
              <span>Package: <strong className="text-white">{Number(package_details?.package_value || 0).toLocaleString()} USDT</strong></span>
              <span>Eligible ({package_details?.max_earning || '3X'}): <strong className="text-cyan-300">{Number(package_details?.eligible || 0).toLocaleString()} USDT</strong></span>
              <span>Return Remaining: <strong className="text-emerald-400">{Number(package_details?.remaining || 0).toLocaleString()} USDT</strong></span>
            </div>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full hybrid-active-pill rounded-full" style={{ width: `${package_details?.progress_pct || 0}%` }} />
          </div>
        </div>

        {/* Autopool Matrix Section (16 Pool Cards) */}
        <div className="hybrid-glass rounded-2xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-white">Autopool Matrix (16 Pools)</h3>
            <Link to="/user/pool" className="text-xs text-cyan-300 font-semibold hover:underline">View All Pools →</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {POOL_TIERS.slice(0, 8).map((amt, idx) => {
              const isActive = idx < activePoolCount;
              const isNext = idx === activePoolCount;
              return (
                <div key={amt} className="p-4 rounded-2xl bg-[#1a1336]/80 border border-purple-400/25 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-extrabold text-white">{amt.toLocaleString()} USDT</span>
                    {isActive ? (
                      <Link to={`/user/pool-tree?pool=${idx + 1}`} className="btn-orange-view px-2.5 py-1 text-[10px] font-bold">
                        VIEW TREE
                      </Link>
                    ) : isNext ? (
                      <Link to="/user/topup/index" className="btn-cyan px-2.5 py-1 text-[10px] font-bold">
                        ACTIVATE
                      </Link>
                    ) : (
                      <span className="p-1.5 rounded-lg bg-white/5 text-slate-400"><Lock className="w-3.5 h-3.5" /></span>
                    )}
                  </div>
                  <div className="text-[11px] text-purple-200/80">
                    {isActive ? `Trees: 2 • Tree #1 | Team: 30/30` : isNext ? 'Ready to Activate' : 'Locked Pool'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Earnings */}
        <div className="hybrid-glass rounded-2xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-white">Recent Earnings</h3>
            <Link to="/user/income-report" className="text-xs text-cyan-300 font-semibold">Full Report →</Link>
          </div>
          <DataTable
            data={recent_earnings || []}
            columns={[
              { header: 'Amount', accessor: (r: any) => <span className="font-bold text-emerald-400">+{Number(r.amount).toFixed(2)} USDT</span> },
              { header: 'Remark', accessor: (r: any) => <span>{r.remark}</span> },
              { header: 'Date', accessor: (r: any) => <span className="text-slate-400">{new Date(r.created_at).toLocaleString()}</span> },
            ]}
          />
        </div>
      </div>
    </Layout>
  );
};
