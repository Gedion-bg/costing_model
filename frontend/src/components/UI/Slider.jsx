import React, { useState, useEffect } from 'react';

/**
 * Slider – A premium range input styled for the Liquid Glass design system.
 *
 * @param {number} value - Current value of the slider.
 * @param {function} onChange - Callback when value changes.
 * @param {number} min - Minimum value.
 * @param {number} max - Maximum value.
 * @param {number} step - Step increment.
 * @param {string} label - Label for the slider.
 * @param {string} unit - Unit to display after the value (e.g., '%').
 * @param {Array} presets - Optional array of preset values: [{ label: string, value: number }].
 */
export default function Slider({ value, onChange, min, max, step, label, unit = '', presets = [] }) {
  const [localValue, setLocalValue] = useState(value);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = (e) => {
    const newValue = parseFloat(e.target.value);
    setLocalValue(newValue);
    onChange(newValue);
  };

  const percentage = ((localValue - min) / (max - min)) * 100;
  const healthColor = localValue <= 0 ? 'emerald' : localValue <= 0.15 ? 'amber' : 'rose';

  const colorClasses = {
    emerald: 'text-emerald-400',
    amber: 'text-amber-400',
    rose: 'text-rose-400',
  };

  return (
    <div className="space-y-4">
      {label && (
        <div className="flex justify-between items-center">
          <span className="text-white/80 text-sm font-medium">{label}</span>
          <span className={`font-mono text-xl font-bold ${colorClasses[healthColor]}`}>
            {localValue > 0 ? '+' : ''}{localValue * 100}{unit}
          </span>
        </div>
      )}

      <div className="relative">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={localValue}
          onChange={handleChange}
          className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer slider"
          style={{
            background: `linear-gradient(to right, #10b981 0%, #f59e0b ${percentage}%, #ef4444 100%)`,
          }}
        />
      </div>

      {presets.length > 0 && (
        <div className="flex gap-2">
          {presets.map((preset) => (
            <button
              key={preset.label}
              onClick={() => onChange(preset.value)}
              className="px-3 py-1 text-xs rounded-full bg-white/5 hover:bg-white/10 text-white/70 transition"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}