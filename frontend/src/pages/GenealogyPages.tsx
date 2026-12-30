import React, { useEffect, useState } from 'react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { DataTable } from '../components/DataTable';
import { ZoomableTreeCanvas } from '../components/ZoomableTreeCanvas';

export const GenealogyListPage: React.FC<{ mode: 'directs' | 'generation' }> = ({ mode }) => {
  const [members, setMembers] = useState<any[]>([]);
  const [status, setStatus] = useState('All');

  useEffect(() => {
    const ep = mode === 'directs' ? '/genealogy/directs' : '/genealogy/generation';
    api.get(ep, { params: { status } }).then((res) => setMembers(res.data.members || []));
  }, [mode, status]);

  return (
    <Layout title={mode === 'directs' ? 'Direct Members' : 'Downline Network'}>
      <div className="space-y-4">
        <div className="hybrid-glass rounded-2xl p-4 flex items-center justify-between">
          <div className="text-sm font-bold text-white">Total Members: {members.length}</div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="bg-[#110a24] border border-purple-500/30 rounded-xl px-3 py-1.5 text-xs text-white">
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="hybrid-glass rounded-3xl p-6">
          <DataTable
            data={members}
            columns={[
              { header: 'User', accessor: (r: any) => <div><div className="font-bold text-white">{r.first_name} {r.last_name}</div><div className="text-[11px] text-slate-400">{r.email}</div></div> },
              { header: 'UID', accessor: (r: any) => <span className="font-mono text-purple-300">{r.uid}</span> },
              ...(mode === 'generation' ? [{ header: 'Level', accessor: (r: any) => <span className="px-2 py-0.5 rounded-full bg-purple-600/30 text-purple-200">L{r.level}</span> }] : []),
              { header: 'Status', accessor: (r: any) => <span className={r.status === 'Active' ? 'text-emerald-400 font-bold' : 'text-slate-400'}>{r.status}</span> },
              { header: 'Package', accessor: (r: any) => <span className="font-bold">{Number(r.package_value).toLocaleString()} USDT</span> },
            ]}
          />
        </div>
      </div>
    </Layout>
  );
};

const TreeNodeView: React.FC<{ node: any; isPool?: boolean }> = ({ node, isPool = false }) => {
  if (!node) return null;
  const children = node.children || [];
  return (
    <div className="flex flex-col items-center">
      <div className={`px-4 py-2.5 rounded-2xl border text-center min-w-[155px] ${
        node.is_rebirth
          ? 'border-amber-400/60 bg-amber-500/15'
          : node.status === 'Active'
          ? 'border-purple-400/50 bg-purple-600/20'
          : 'border-white/15 bg-white/5'
      }`}>
        <div className="text-xs font-bold text-white">{node.username || node.uid}</div>
        <div className="text-[10px] text-purple-200">{node.uid} {node.is_rebirth ? '• REBIRTH' : ''}</div>
        <div className="text-xs font-extrabold text-cyan-300 mt-1">
          {isPool ? `Earned: ${Number(node.earned_amount || 0).toFixed(2)} USDT` : `${Number(node.package_value || 0).toLocaleString()} USDT`}
        </div>
      </div>

      {children.length > 0 && (
        <>
          <div className="w-px h-5 bg-purple-400/40" />
          <div className="flex items-start gap-4 pt-3 border-t border-purple-400/40">
            {children.map((c: any) => (
              <div key={c.id} className="flex flex-col items-center">
                <div className="w-px h-3 bg-purple-400/40 -mt-3" />
                <TreeNodeView node={c} isPool={isPool} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export const MatrixTreePage: React.FC = () => {
  const [tree, setTree] = useState<any>(null);
  useEffect(() => {
    api.get('/genealogy/matrix').then((res) => setTree(res.data.tree));
  }, []);

  return (
    <Layout title="Matrix Tree (2xN)">
      <ZoomableTreeCanvas
        title="2×N Forced Matrix Placement Tree"
        subtitle="Spillover automatically fills left-to-right slots across your matrix — drag to pan or use Zoom / Fit"
        minHeight={480}
      >
        <div className="min-w-[650px] flex justify-center py-2">
          {tree ? <TreeNodeView node={tree} /> : <span className="text-sm text-slate-400">Loading matrix...</span>}
        </div>
      </ZoomableTreeCanvas>
    </Layout>
  );
};

export const AutoPoolTreePage: React.FC = () => {
  const [poolLevel, setPoolLevel] = useState(1);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get('/genealogy/autopool', { params: { pool_level: poolLevel } }).then((res) => setData(res.data));
  }, [poolLevel]);

  return (
    <Layout title="Global AutoPool & Rebirth Tree">
      <div className="space-y-5">
        <div className="hybrid-glass rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((lvl) => (
              <button
                key={lvl}
                onClick={() => setPoolLevel(lvl)}
                className={`px-4 py-2 rounded-xl text-xs font-bold ${poolLevel === lvl ? 'hybrid-active-pill text-white' : 'bg-white/5 text-slate-300'}`}
              >
                Pool {lvl}
              </button>
            ))}
          </div>
          <div className="text-xs text-purple-200">Your Total AutoPool Slots: <strong>{data?.my_entries?.length || 0}</strong></div>
        </div>

        <ZoomableTreeCanvas
          title={`Global AutoPool — Pool ${poolLevel}`}
          subtitle="Interactive AutoPool & Rebirth hierarchy"
          minHeight={460}
        >
          <div className="min-w-[650px] flex justify-center py-2">
            {data?.pool_tree ? <TreeNodeView node={data.pool_tree} isPool /> : <span className="text-sm text-slate-400">No entries in Pool {poolLevel} yet.</span>}
          </div>
        </ZoomableTreeCanvas>
      </div>
    </Layout>
  );
};
