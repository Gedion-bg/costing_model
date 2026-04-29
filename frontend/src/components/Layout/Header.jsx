import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Calendar, AlertTriangle, User } from 'lucide-react';

export default function Header({ title, period, onPeriodChange, crisisMode, onCrisisToggle }) {
  const { user } = useAuth();

  // Build a value safe for the month input (only "YYYY-MM")
  const monthValue = period ? period.slice(0, 7) : '';

  return (
    <header className="h-20 flex items-center justify-between px-10 glass-panel rounded-3xl mb-8 relative overflow-hidden group">
      {/* Subtle shine effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />

      <div className="relative z-10">
        {title ? (
          <h2 className="text-white text-xl font-bold tracking-tight">{title}</h2>
        ) : (
          <h2 className="text-white text-xl font-bold tracking-tight">
            Greetings, <span className="text-gradient">{user?.full_name || user?.username}</span>
          </h2>
        )}
      </div>

      <div className="flex items-center gap-6 relative z-10">
        {/* Period Selector */}
        {period && onPeriodChange && (
          <div className="flex items-center gap-3 bg-white/5 border border-white/5 rounded-2xl px-4 py-2 transition-all hover:bg-white/10 hover:border-brand-emerald/30 group/input">
            <Calendar size={18} className="text-brand-emerald opacity-60 group-hover/input:opacity-100 transition-opacity" />
            <input
              type="month"
              value={monthValue}
              onChange={(e) => {
                const newPeriod = e.target.value ? `${e.target.value}-01` : '';
                onPeriodChange(newPeriod);
              }}
              className="bg-transparent text-white text-sm font-bold focus:outline-none cursor-pointer"
            />
          </div>
        )}

        {/* Crisis Mode Toggle */}
        {onCrisisToggle && (
          <button
            onClick={onCrisisToggle}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-widest transition-all duration-300 ${
              crisisMode
                ? 'bg-brand-rose text-navy shadow-glow-rose'
                : 'bg-white/5 text-white/40 hover:bg-white/10 hover:text-white border border-white/5'
            }`}
          >
            <AlertTriangle size={16} />
            {crisisMode ? 'Crisis Mode Active' : 'Crisis Mode'}
          </button>
        )}

        {/* User Profile Badge */}
        <div className="flex items-center gap-3 pl-6 border-l border-white/10">
          <div className="text-right">
            <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest leading-none mb-1">Authenticated</p>
            <p className="text-sm font-bold text-white/80 leading-none">{user?.role || 'Guest'}</p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-emerald/20 to-brand-cyan/20 border border-brand-emerald/20 flex items-center justify-center shadow-glow-emerald">
            <User size={20} className="text-brand-emerald" />
          </div>
        </div>
      </div>
    </header>
  );
}