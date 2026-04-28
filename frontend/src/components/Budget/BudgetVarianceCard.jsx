import { useState, useEffect } from 'react';
import apiClient from '../../api/client';
import GlassCard from '../UI/GlassCard';
import { Target, TrendingUp, TrendingDown } from 'lucide-react';

export default function BudgetVarianceCard({ period }) {
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!period) return;
    apiClient.get('/budget/summary', { params: { period } })
      .then(res => setSummary(res.data))
      .finally(() => setLoading(false));
  }, [period]);

  if (loading) return <GlassCard className="p-4"><div className="text-white/50 text-sm">Loading budget...</div></GlassCard>;
  if (!summary.length) return <GlassCard className="p-4"><div className="text-white/50 text-sm">No budget targets set for this fiscal year.</div></GlassCard>;

  const totalCostVariance = summary.reduce((sum, s) => sum + s.total_cost_variance, 0);
  const isFavorable = totalCostVariance <= 0;

  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-white font-medium flex items-center gap-2">
          <Target className="text-blue-400" size={16} />
          Budget vs. Actual (YTD)
        </h3>
        <span className={`text-xs px-2 py-1 rounded-full ${isFavorable ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
          {isFavorable ? 'Under Budget' : 'Over Budget'}
        </span>
      </div>
      <div className="space-y-2">
        {summary.map(s => (
          <div key={s.sku_id} className="flex items-center justify-between text-sm border-b border-white/5 pb-2">
            <span className="text-white">{s.sku_code}</span>
            <div className="flex items-center gap-3">
              <span className={`font-mono ${s.total_cost_variance <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {s.total_cost_variance.toFixed(0)} ETB
              </span>
              <span className={`text-xs ${s.total_cost_variance <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {s.total_cost_variance_percent.toFixed(1)}%
              </span>
              {s.total_cost_variance <= 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 pt-3 border-t border-white/10 flex justify-between">
        <span className="text-white/60 text-sm">Net Budget Impact</span>
        <span className={`font-mono font-bold ${isFavorable ? 'text-emerald-400' : 'text-rose-400'}`}>
          {totalCostVariance.toFixed(0)} ETB
        </span>
      </div>
    </GlassCard>
  );
}