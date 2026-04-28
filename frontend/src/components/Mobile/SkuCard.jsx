import { useNavigate } from 'react-router-dom';
import GlassCard from '../UI/GlassCard';

export default function SkuCard({ sku, cost }) {
  const navigate = useNavigate();

  const totalCost = cost?.total_cost ?? 0;
  const margin = sku.current_margin ?? 22.5;
  const healthColor = margin >= 18 ? 'emerald' : margin >= 12 ? 'amber' : 'rose';

  const borderColors = {
    emerald: 'border-emerald-500/30',
    amber: 'border-amber-500/30',
    rose: 'border-rose-500/30',
  };

  return (
    <GlassCard className={`border ${borderColors[healthColor]} p-4 mb-4`}>
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-xl font-medium text-white">{sku.sku_code}</h3>
        <span className={`text-lg font-semibold text-${healthColor}-400`}>
          {margin.toFixed(1)}%
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <p className="text-white/50 text-xs">Unit Cost</p>
          <p className="font-mono text-white text-lg">{totalCost.toFixed(2)} ETB</p>
        </div>
        <div>
          <p className="text-white/50 text-xs">Floor Price</p>
          <p className="font-mono text-white text-lg">{totalCost.toFixed(2)} ETB</p>
        </div>
        <div>
          <p className="text-white/50 text-xs">Volume (MTD)</p>
          <p className="font-mono text-white">{cost?.volume?.toLocaleString() || '—'}</p>
        </div>
        <div>
          <p className="text-white/50 text-xs">Machine Min</p>
          <p className="font-mono text-white">{cost?.machine_minutes?.toFixed(0) || '—'}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => navigate(`/sku/${sku.id}`)}
          className="flex-1 py-2 bg-white/10 hover:bg-white/20 text-white text-sm rounded-lg transition"
        >
          Details
        </button>
        <button
          onClick={() => navigate(`/simulate?sku=${sku.id}`)}
          className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded-lg transition"
        >
          Simulate
        </button>
      </div>
    </GlassCard>
  );
}