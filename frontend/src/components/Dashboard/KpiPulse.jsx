import { useNavigate } from 'react-router-dom';
import GlassCard from '../UI/GlassCard';

export default function KpiPulse({ sku, cost }) {
  const navigate = useNavigate();

  // Calculate margin (placeholder – in production, derive from cost vs. selling price)
  const margin = sku.current_margin ?? 22.5;
  const getHealthColor = (m) => {
    if (m >= 18) return 'emerald';
    if (m >= 12) return 'amber';
    return 'rose';
  };
  const healthColor = getHealthColor(margin);

  const borderColors = {
    emerald: 'border-emerald-500/30 hover:border-emerald-500/50',
    amber: 'border-amber-500/30 hover:border-amber-500/50',
    rose: 'border-rose-500/30 hover:border-rose-500/50',
  };

  const glowText = {
    emerald: 'text-emerald-400',
    amber: 'text-amber-400',
    rose: 'text-rose-400',
  };

  const totalCost = cost?.total_cost ?? 0;

  return (
    <GlassCard
      className={`cursor-pointer transition-all duration-200 border ${borderColors[healthColor]}`}
      onClick={() => navigate(`/sku/${sku.id}`)}
    >
      <div className="p-5">
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-2xl font-light text-white">{sku.sku_code}</h3>
          <span className={`text-lg font-semibold ${glowText[healthColor]}`}>
            {margin.toFixed(1)}%
          </span>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-white/60">Unit Cost</span>
            <span className="font-mono text-white">
              {totalCost.toFixed(2)} ETB
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-white/60">Floor Price</span>
            <span className="font-mono text-white">
              {totalCost.toFixed(2)} ETB
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-white/60">Volume (MTD)</span>
            <span className="font-mono text-white">
              {cost?.volume?.toLocaleString() || '—'}
            </span>
          </div>
        </div>
        {/* Mini sparkline */}
        <div className="mt-4 h-8 flex items-end gap-1">
          {[0.8, 0.9, 0.85, 0.95, 0.88, 0.92, 0.89].map((val, i) => (
            <div
              key={i}
              className={`flex-1 rounded-sm ${
                healthColor === 'emerald'
                  ? 'bg-emerald-500/40'
                  : healthColor === 'amber'
                  ? 'bg-amber-500/40'
                  : 'bg-rose-500/40'
              }`}
              style={{ height: `${val * 100}%` }}
            />
          ))}
        </div>
      </div>
    </GlassCard>
  );
}