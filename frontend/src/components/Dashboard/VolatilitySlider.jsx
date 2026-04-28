import { useState, useEffect } from 'react';
import GlassCard from '../UI/GlassCard';

export default function VolatilitySlider({ value, onChange, scenarios, onScenarioSelect }) {
  const [localValue, setLocalValue] = useState(value);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = (e) => {
    const newValue = parseFloat(e.target.value);
    setLocalValue(newValue);
    onChange(newValue);
  };

  const getScenarioColor = () => {
    if (localValue <= 0) return 'emerald';
    if (localValue <= 0.15) return 'amber';
    return 'rose';
  };

  const colorMap = {
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
  };

  const textColor = {
    emerald: 'text-emerald-400',
    amber: 'text-amber-400',
    rose: 'text-rose-400',
  };

  return (
    <GlassCard className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium text-white">Material Shock Simulator</h3>
        <div className="flex gap-2">
          {scenarios &&
            Object.entries(scenarios).map(([key, scenario]) => (
              <button
                key={key}
                onClick={() => onScenarioSelect(scenario.shockIndex)}
                className="px-3 py-1 text-xs rounded-full bg-white/5 hover:bg-white/10 text-white/70 transition"
              >
                {key}
              </button>
            ))}
        </div>
      </div>
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-white/60 text-sm">Resin Price Adjustment</span>
          <span className={`font-mono text-xl font-medium ${textColor[getScenarioColor()]}`}>
            {(localValue * 100).toFixed(0)}%
          </span>
        </div>
        <input
          type="range"
          min="-0.25"
          max="0.50"
          step="0.01"
          value={localValue}
          onChange={handleChange}
          className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer slider"
          style={{
            background: `linear-gradient(to right, #10b981 0%, #f59e0b ${
              (localValue + 0.25) * 133
            }%, #ef4444 100%)`,
          }}
        />
        <div className="flex justify-between text-xs text-white/40">
          <span>-25%</span>
          <span>0%</span>
          <span>+25%</span>
          <span>+50%</span>
        </div>
      </div>
      {localValue > 0.25 && (
        <p className="mt-4 text-xs text-rose-400">
          ⚠️ Severe shock – review pricing urgently.
        </p>
      )}
    </GlassCard>
  );
}