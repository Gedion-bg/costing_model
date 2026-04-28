import React from 'react';
import GlassCard from './GlassCard';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

/**
 * StatCard – Displays a key metric with a label, value, optional trend, and semantic health color.
 *
 * @param {string} label - The name of the metric (e.g., "Current Profit Margin").
 * @param {string|number} value - The primary value to display.
 * @param {string} healthColor - 'emerald', 'amber', or 'rose' – determines the accent color.
 * @param {number} trend - Optional trend percentage (positive = up, negative = down, 0 = flat).
 * @param {string} trendLabel - Optional label for the trend (e.g., "vs last month").
 */
export default function StatCard({ label, value, healthColor = 'emerald', trend, trendLabel }) {
  const colorClasses = {
    emerald: 'text-emerald-400 border-emerald-500/30',
    amber: 'text-amber-400 border-amber-500/30',
    rose: 'text-rose-400 border-rose-500/30',
  };

  const TrendIcon = trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : Minus;
  const trendColor = trend > 0 ? 'text-emerald-400' : trend < 0 ? 'text-rose-400' : 'text-white/50';

  return (
    <GlassCard className={`p-6 border-l-4 ${colorClasses[healthColor]}`}>
      <div className="space-y-2">
        <p className="text-white/60 text-sm uppercase tracking-wider">{label}</p>
        <p className={`text-4xl font-mono font-bold ${colorClasses[healthColor]}`}>{value}</p>
        {trend !== undefined && (
          <div className="flex items-center gap-1">
            <TrendIcon size={16} className={trendColor} />
            <span className={`text-sm font-medium ${trendColor}`}>
              {Math.abs(trend).toFixed(1)}%
            </span>
            {trendLabel && <span className="text-white/40 text-xs ml-1">{trendLabel}</span>}
          </div>
        )}
      </div>
    </GlassCard>
  );
}