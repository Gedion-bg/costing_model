import { useState, useEffect } from 'react';
import reconciliationApi from '../../api/reconciliation';
import { AlertTriangle, CheckCircle } from 'lucide-react';

const COST_POOLS = ['DM', 'DL', 'FO', 'SD', 'ADMIN', 'EXCLUDE'];
const DRIVERS = {
  DM: 'material_factor',
  DL: 'machine_minutes',
  FO: 'machine_changeover_minutes',
  SD: 'distribution_complexity',
  ADMIN: 'complexity_weighted_volume',
  EXCLUDE: null,
};

// Auto-suggest cost pool based on account name
const suggestCostPool = (accountName) => {
  const lower = (accountName || '').toLowerCase();
  if (lower.includes('wage') || lower.includes('salary') || lower.includes('labour')) return 'DL';
  if (lower.includes('util') || lower.includes('electric') || lower.includes('repair')) return 'FO';
  if (lower.includes('freight') || lower.includes('transport')) return 'SD';
  if (lower.includes('admin') || lower.includes('office') || lower.includes('rent')) return 'ADMIN';
  if (lower.includes('raw') || lower.includes('material') || lower.includes('preform')) return 'DM';
  return null;
};

export default function SuspensePool({ onResolved }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mappingId, setMappingId] = useState(null);

  const fetchSuspense = async () => {
    setLoading(true);
    try {
      const data = await reconciliationApi.getSuspensePool();
      setItems(data);
    } catch (err) {
      console.error('Failed to fetch suspense pool:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSuspense(); }, []);

  const handleMap = async (item, costPool) => {
    setMappingId(item.id);
    try {
      await reconciliationApi.mapOrphan(
        item.id,
        item.account_id,
        costPool,
        DRIVERS[costPool]
      );
      setItems(prev => prev.filter(i => i.id !== item.id));
      onResolved && onResolved();
    } catch (err) {
      alert('Mapping failed. Please try again.');
    } finally {
      setMappingId(null);
    }
  };

  if (loading) return <div className="text-white/50 p-4">Loading suspense pool...</div>;

  if (items.length === 0) {
    return (
      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-6 text-center">
        <CheckCircle className="text-emerald-400 mx-auto mb-2" size={32} />
        <p className="text-emerald-400 text-lg font-medium">All GL accounts are mapped</p>
        <p className="text-white/60 mt-1">Suspense pool is empty. 100% of spend is allocated.</p>
      </div>
    );
  }

  return (
    <div className="bg-navy/30 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden">
      <div className="p-4 border-b border-white/10 flex justify-between items-center">
        <h3 className="text-lg font-medium text-white flex items-center gap-2">
          <AlertTriangle className="text-amber-400" size={18} />
          Suspense Pool
        </h3>
        <span className="bg-amber-500/20 text-amber-400 px-3 py-1 rounded-full text-sm font-medium">
          {items.length} pending
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-white/5 text-white/60 text-xs uppercase">
            <tr>
              <th className="px-4 py-3 text-left">Account ID</th>
              <th className="px-4 py-3 text-left">Account Name</th>
              <th className="px-4 py-3 text-right">Balance (ETB)</th>
              <th className="px-4 py-3 text-left">Suggested</th>
              <th className="px-4 py-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {items.map(item => {
              const suggestion = suggestCostPool(item.account_name);
              return (
                <tr key={item.id} className="hover:bg-white/5">
                  <td className="px-4 py-3 font-mono text-white">{item.account_id}</td>
                  <td className="px-4 py-3 text-white/80">{item.account_name}</td>
                  <td className="px-4 py-3 text-right font-mono text-white">
                    {Number(item.balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3">
                    {suggestion && (
                      <span className="bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded text-xs">
                        {suggestion}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <select
                      className="bg-navy border border-white/20 rounded px-2 py-1 text-sm text-white"
                      defaultValue=""
                      onChange={(e) => e.target.value && handleMap(item, e.target.value)}
                      disabled={mappingId === item.id}
                    >
                      <option value="">Map to...</option>
                      {COST_POOLS.map(pool => (
                        <option key={pool} value={pool}>{pool}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}