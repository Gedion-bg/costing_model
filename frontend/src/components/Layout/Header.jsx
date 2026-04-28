import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Calendar, AlertTriangle, User } from 'lucide-react';

export default function Header({ title, period, onPeriodChange, crisisMode, onCrisisToggle }) {
  const { user } = useAuth();

  // Build a value safe for the month input (only "YYYY-MM")
  const monthValue = period ? period.slice(0, 7) : '';

  return (
    <header className="h-16 flex items-center justify-between px-8 border-b border-white/10 bg-navy/30 backdrop-blur-xl">
      <div>
        {title ? (
          <h2 className="text-white text-lg font-light">{title}</h2>
        ) : (
          <h2 className="text-white text-lg font-light">
            Welcome back, <span className="text-white/80">{user?.full_name || user?.username}</span>
          </h2>
        )}
      </div>

      <div className="flex items-center gap-4">
        {/* Period Selector – always returns YYYY-MM-01 to the parent */}
        {period && onPeriodChange && (
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
            <Calendar size={16} className="text-white/50" />
            <input
              type="month"
              value={monthValue}
              onChange={(e) => {
                // A month input always sends "YYYY-MM". Append "-01" for the backend.
                const newPeriod = e.target.value ? `${e.target.value}-01` : '';
                onPeriodChange(newPeriod);
              }}
              className="bg-transparent text-white text-sm focus:outline-none"
            />
          </div>
        )}

        {/* Crisis Mode Toggle */}
        {onCrisisToggle && (
          <button
            onClick={onCrisisToggle}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition ${
              crisisMode
                ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                : 'bg-white/5 text-white/60 hover:bg-white/10'
            }`}
          >
            <AlertTriangle size={16} />
            {crisisMode ? 'CRISIS MODE' : 'Crisis Mode'}
          </button>
        )}

        {/* User Profile */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
            <User size={16} className="text-emerald-400" />
          </div>
        </div>
      </div>
    </header>
  );
}