import React, { useEffect, useState } from 'react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { Column, DataTable } from '../components/DataTable';

export const HistoryPage: React.FC<{ mode: 'add-fund' | 'orders' | 'withdrawals' }> = ({ mode }) => {
  const [rows, setRows] = useState<any[]>([]);

  const map: Record<typeof mode, { title: string; ep: string; key: string; cols: Column<any>[] }> = {
    'add-fund': {
      title: 'Add Fund History',
      ep: '/fund/add-history',
      key: 'deposits',
      cols: [
        { header: 'Method', accessor: (r) => <span>{r.payment_method}</span> },
        { header: 'Amount', accessor: (r) => <span className="font-bold text-emerald-400">{Number(r.amount_usdt).toFixed(2)} USDT</span> },
        { header: 'TxHash', accessor: (r) => <code className="text-[11px]">{r.tx_hash?.slice(0, 16)}...</code> },
        { header: 'Status', accessor: (r) => <span>{r.status}</span> },
        { header: 'Date', accessor: (r) => <span>{new Date(r.created_at).toLocaleString()}</span> },
      ],
    },
    orders: {
      title: 'Order History',
      ep: '/orders',
      key: 'orders',
      cols: [
        { header: 'Package', accessor: (r) => <span className="font-bold text-white">{r.package_name}</span> },
        { header: 'Beneficiary', accessor: (r) => <span>{r.beneficiary?.username}</span> },
        { header: 'Amount', accessor: (r) => <span className="font-bold text-cyan-300">{Number(r.amount).toFixed(2)} USDT</span> },
        { header: 'Status', accessor: (r) => <span>{r.status}</span> },
        { header: 'Date', accessor: (r) => <span>{new Date(r.created_at).toLocaleString()}</span> },
      ],
    },
    withdrawals: {
      title: 'Withdrawal Report',
      ep: '/withdrawals',
      key: 'withdrawals',
      cols: [
        { header: 'Amount', accessor: (r) => <span>{Number(r.amount_usdt).toFixed(2)} USDT</span> },
        { header: 'Net', accessor: (r) => <span className="font-bold text-emerald-400">{Number(r.net_usdt).toFixed(2)} USDT</span> },
        { header: 'Network', accessor: (r) => <span className="text-xs">{r.network}</span> },
        { header: 'Status', accessor: (r) => <span>{r.status}</span> },
        { header: 'Date', accessor: (r) => <span>{new Date(r.created_at).toLocaleString()}</span> },
      ],
    },
  };

  const cfg = map[mode];
  useEffect(() => {
    api.get(cfg.ep).then((res) => setRows(res.data[cfg.key] || []));
  }, [mode]);

  return (
    <Layout title={cfg.title}>
      <div className="hybrid-glass rounded-3xl p-6">
        <DataTable data={rows} columns={cfg.cols} />
      </div>
    </Layout>
  );
};
