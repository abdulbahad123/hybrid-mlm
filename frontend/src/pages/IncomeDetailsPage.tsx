import React, { useEffect, useState } from 'react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { DataTable } from '../components/DataTable';

export const IncomeDetailsPage: React.FC<{ type: 'direct' | 'level' | 'rebirth' | 'autopool' }> = ({ type }) => {
  const [data, setData] = useState<{ total: number; logs: any[] }>({ total: 0, logs: [] });
  const titles = { direct: 'Direct Income', level: 'Level Income', rebirth: 'Rebirth Income', autopool: 'AutoPool Income' };

  useEffect(() => {
    api.get(`/income/details/${type}`).then((res) => setData(res.data));
  }, [type]);

  return (
    <Layout title={titles[type]}>
      <div className="space-y-5">
        <div className="hybrid-glass rounded-3xl p-6 flex justify-between items-center">
          <div className="text-base font-bold text-white">{titles[type]}</div>
          <div className="text-2xl font-extrabold text-emerald-400">{Number(data.total).toFixed(2)} USDT</div>
        </div>
        <div className="hybrid-glass rounded-3xl p-6">
          <DataTable
            data={data.logs}
            columns={[
              { header: 'Amount', accessor: (r: any) => <span className="font-bold text-emerald-400">+{Number(r.amount).toFixed(2)} USDT</span> },
              { header: 'Source', accessor: (r: any) => <span>{r.source_user?.username || 'AutoPool'}</span> },
              { header: 'Remark', accessor: (r: any) => <span>{r.remark}</span> },
              { header: 'Date', accessor: (r: any) => <span>{new Date(r.created_at).toLocaleString()}</span> },
            ]}
          />
        </div>
      </div>
    </Layout>
  );
};
