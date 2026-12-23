import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Lock, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import api from '../lib/api';
import { Layout } from '../components/Layout';
import { POOL_TIERS } from './Dashboard';

export const AllAutopoolPage: React.FC = () => {
  const [summary, setSummary] = useState<any>(null);
  useEffect(() => {
    api.get('/dashboard/summary').then((res) => setSummary(res.data));
  }, []);

  const activeCount = Math.max(summary?.user_pool_levels?.length || 0, Number(summary?.user?.package_value || 0) >= 1500 ? 4 : 1);

  return (
    <Layout title="ALL Autopool Tree">
      <div className="hybrid-glass rounded-3xl p-6 space-y-5">
        <div>
          <h2 className="text-lg font-bold text-white">Autopool Matrix Packages ($ 100 – $ 2,100,000)</h2>
          <p className="text-xs text-purple-200/75">Click VIEW TREE on active pools or ACTIVATE on the next pool</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {POOL_TIERS.map((amt, idx) => {
            const isActive = idx < activeCount;
            const isNext = idx === activeCount;
            return (
              <div key={amt} className="p-5 rounded-2xl bg-[#1a1336]/85 border border-purple-400/25 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-extrabold text-white">{amt.toLocaleString()} USDT</span>
                  {isActive ? (
                    <Link to={`/user/pool-tree?pool=${idx + 1}`} className="btn-orange-view px-3 py-1 text-[10px] font-bold">
                      VIEW TREE
                    </Link>
                  ) : isNext ? (
                    <Link to="/user/topup/index" className="btn-cyan px-3 py-1 text-[10px] font-bold">
                      ACTIVATE
                    </Link>
                  ) : (
                    <span className="p-1.5 rounded-lg bg-white/5 text-slate-400"><Lock className="w-3.5 h-3.5" /></span>
                  )}
                </div>
                <div className="text-xs text-purple-200/80">
                  {isActive ? 'Trees: 2 • Tree #1 | Team: 30/30 | First' : isNext ? 'Available to Activate' : 'Complete previous pool'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
};

const PoolTreeNode: React.FC<{ node: any }> = ({ node }) => {
  if (!node) return null;
  const children = node.children || [];
  return (
    <div className="flex flex-col items-center">
      <div className={`px-4 py-2.5 rounded-2xl border text-center min-w-[155px] ${
        node.is_rebirth ? 'border-amber-400/60 bg-amber-500/15' : 'border-cyan-400/50 bg-[#1e1646]'
      }`}>
        <div className="text-xs font-bold text-white">{node.username || node.uid}</div>
        <div className="text-[10px] text-purple-200">{node.uid} {node.is_rebirth ? '• REBIRTH' : ''}</div>
        <div className="text-xs font-extrabold text-cyan-300 mt-1">Earned: {Number(node.earned_amount || 0).toFixed(2)} USDT</div>
      </div>
      {children.length > 0 && (
        <>
          <div className="w-px h-5 bg-purple-400/40" />
          <div className="flex items-start gap-4 pt-3 border-t border-purple-400/40">
            {children.map((c: any) => (
              <div key={c.id} className="flex flex-col items-center">
                <div className="w-px h-3 bg-purple-400/40 -mt-3" />
                <PoolTreeNode node={c} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export const AutopoolTreeZoomPage: React.FC = () => {
  const [params] = useSearchParams();
  const [poolLevel, setPoolLevel] = useState(Number(params.get('pool')) || 1);
  const [data, setData] = useState<any>(null);
  const [zoom, setZoom] = useState(1);

  const loadTree = (lvl = poolLevel) => {
    api.get('/genealogy/autopool', { params: { pool_level: lvl } }).then((res) => setData(res.data));
  };

  useEffect(() => {
    loadTree(poolLevel);
  }, []);

  return (
    <Layout title="Autopool Tree">
      <div className="hybrid-purple-card p-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex-1 min-w-[220px]">
            <label className="block text-xs text-purple-200 mb-1.5">Select Package Entry</label>
            <select
              value={poolLevel}
              onChange={(e) => setPoolLevel(Number(e.target.value))}
              className="w-full bg-[#1a1336] border border-purple-400/30 rounded-xl px-4 py-2.5 text-sm text-white"
            >
              <option value={1}>Pool 1 (Starter Matrix - 50/100 USDT)</option>
              <option value={2}>Pool 2 (Silver AutoPool - 150/200 USDT)</option>
              <option value={3}>Pool 3 (Gold Rebirth - 500 USDT)</option>
              <option value={4}>Pool 4 (Diamond Hybrid - 1,500 USDT)</option>
            </select>
          </div>
          <button onClick={() => loadTree(poolLevel)} className="btn-cyan px-6 py-2.5 rounded-xl text-xs font-bold">
            LOAD TREE
          </button>
          <div className="flex gap-2">
            <button onClick={() => setZoom((z) => Math.min(1.6, z + 0.15))} className="px-3 py-2 rounded-lg border border-cyan-400/40 text-cyan-300 text-xs flex items-center gap-1"><ZoomIn className="w-3.5 h-3.5" /> Zoom +</button>
            <button onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))} className="px-3 py-2 rounded-lg border border-cyan-400/40 text-cyan-300 text-xs flex items-center gap-1"><ZoomOut className="w-3.5 h-3.5" /> Zoom -</button>
            <button onClick={() => setZoom(1)} className="px-3 py-2 rounded-lg border border-white/25 text-slate-200 text-xs flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Reset</button>
          </div>
        </div>

        <div className="overflow-auto rounded-2xl bg-black/25 p-6 min-h-[340px]">
          <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }} className="flex justify-center transition-transform">
            {data?.pool_tree ? <PoolTreeNode node={data.pool_tree} /> : <span className="text-sm text-slate-400">No entries in Pool {poolLevel} yet.</span>}
          </div>
        </div>
      </div>
    </Layout>
  );
};
