import React, { useEffect, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { DataTable } from '../components/DataTable';
import { useAuth } from '../context/AuthContext';

export const IncomeReportPage: React.FC = () => {
  const { user } = useAuth();
  const [range, setRange] = useState('overall');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [report, setReport] = useState<any>(null);

  const load = async () => {
    const params: Record<string, string> = { range };
    if (range === 'custom') {
      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;
    }
    const { data } = await api.get('/income/report', { params });
    setReport(data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleExport = async () => {
    const res = await api.get('/income/export', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hybrid-income-report.csv';
    a.click();
  };

  return (
    <Layout title="Dashboard">
      <div className="space-y-5">
        {/* Purple Gradient Banner (Screenshot 4) */}
        <div
          className="rounded-2xl p-6 shadow-xl"
          style={{ background: 'linear-gradient(125deg, #6b72d6 0%, #8a64c2 60%, #7a3cff 100%)' }}
        >
          <h2 className="text-2xl font-extrabold text-white">Income Report</h2>
        </div>

        {/* White Filter Card */}
        <div className="bg-white/95 text-slate-800 rounded-2xl p-5 shadow-lg flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Date Range</label>
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-800"
            >
              <option value="overall">Overall</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="last_7_days">Last 7 Days</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">From Date</label>
            <input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setRange('custom'); }} className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-800" />
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">To Date</label>
            <input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setRange('custom'); }} className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-800" />
          </div>

          <button
            onClick={load}
            className="px-6 py-2.5 rounded-xl text-white text-sm font-bold flex items-center gap-2 shadow"
            style={{ background: 'linear-gradient(135deg, #6d6fd8, #ea7b2c)' }}
          >
            <BarChart3 className="w-4 h-4" /> View
          </button>
          <button
            onClick={handleExport}
            className="px-6 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-sm font-bold flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Export
          </button>
        </div>

        {/* White User Analytics Card */}
        <div className="bg-white/95 text-slate-800 rounded-2xl p-6 shadow-lg">
          <div className="text-xs font-semibold text-slate-500">User Analytics For</div>
          <div className="text-xl font-extrabold text-[#6b72d6] mt-1">{user?.uid}</div>
        </div>

        {report && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                ['Direct Income', report.summary.direct_income],
                ['Level Income', report.summary.level_income],
                ['Rebirth Income', report.summary.rebirth_income],
              ].map(([label, val]) => (
                <div key={String(label)} className="bg-white/95 text-slate-800 rounded-2xl p-6 shadow-lg">
                  <div className="text-xs font-semibold text-slate-500">{label}</div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
                    <span className="text-[#6b72d6]">$</span> {Number(val).toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT
                  </div>
                </div>
              ))}
            </div>

            <div
              className="rounded-2xl p-6 shadow-xl text-white flex items-center justify-between"
              style={{ background: 'linear-gradient(125deg, #6d6fd8 0%, #c06c84 55%, #ea7b2c 100%)' }}
            >
              <div>
                <div className="text-sm font-bold">Total Income</div>
                <div className="text-3xl font-extrabold mt-1">
                  {Number(report.summary.total_income).toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT
                </div>
              </div>
              <div className="text-xs bg-white/20 px-4 py-2 rounded-xl font-semibold">
                AutoPool Included: {Number(report.summary.autopool_income).toFixed(2)} USDT
              </div>
            </div>

            <div className="hybrid-glass rounded-3xl p-6">
              <DataTable
                data={report.logs}
                columns={[
                  { header: 'Type', accessor: (r: any) => <span className="uppercase font-bold text-purple-300">{r.type}</span> },
                  { header: 'Amount', accessor: (r: any) => <span className="font-bold text-emerald-400">+{Number(r.amount).toFixed(2)} USDT</span> },
                  { header: 'Remark', accessor: (r: any) => <span>{r.remark}</span> },
                  { header: 'Date', accessor: (r: any) => <span className="text-slate-400">{new Date(r.created_at).toLocaleString()}</span> },
                ]}
              />
            </div>
          </>
        )}
      </div>
    </Layout>
  );
};
