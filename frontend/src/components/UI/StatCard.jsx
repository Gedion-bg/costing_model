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
  const colorMap = {
    emerald: { text: 'text-brand-emerald', glow: 'shadow-glow-emerald', border: 'border-brand-emerald/20' },
    amber: { text: 'text-brand-amber', glow: 'shadow-brand-amber/20', border: 'border-brand-amber/20' },
    rose: { text: 'text-brand-rose', glow: 'shadow-brand-rose/20', border: 'border-brand-rose/20' },
  };

  const current = colorMap[healthColor] || colorMap.emerald;

  const TrendIcon = trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : Minus;
  const trendColor = trend > 0 ? 'text-brand-emerald' : trend < 0 ? 'text-brand-rose' : 'text-white/20';

  return (
    <GlassCard className={`p-8 relative overflow-hidden group ${current.border}`}>
      {/* Decorative Glow */}
      <div className={`absolute -right-12 -top-12 w-24 h-24 blur-3xl opacity-20 rounded-full transition-all duration-500 group-hover:scale-150 ${current.text.replace('text', 'bg')}`} />

      <div className="space-y-4 relative z-10">
        <p className="text-white/30 text-[11px] font-bold uppercase tracking-[0.2em]">{label}</p>
        <p className={`text-4xl font-bold tracking-tight ${current.text}`}>
          {value}
        </p>
        {trend !== undefined && (
          <div className="flex items-center gap-2">
            <div className={`p-1 rounded-lg bg-white/5 ${trendColor}`}>
              <TrendIcon size={14} />
            </div>
            <span className={`text-sm font-semibold ${trendColor}`}>
              {Math.abs(trend).toFixed(1)}%
            </span>
            {trendLabel && <span className="text-white/20 text-xs ml-1">{trendLabel}</span>}
          </div>
        )}
      </div>
    </GlassCard>
  );
}