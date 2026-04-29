import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Database, Package, Scale, FileText,
  Sliders, Upload, GanttChartSquare, Settings, LogOut, Target, Shield
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/master-data', label: 'Master Data', icon: Database },
  { path: '/bom', label: 'BOM Manager', icon: Package },
  { path: '/methodology', label: 'Covenant', icon: Scale },
  { path: '/sku-cost', label: 'SKU Cost Cards', icon: FileText },
  { path: '/simulate', label: 'Simulator', icon: Sliders },
  { path: '/reconciliation', label: 'Integration', icon: Upload },
  { path: '/production-wheel', label: 'Prod. Wheel', icon: GanttChartSquare },
  { path: '/budget', label: 'Budget', icon: Target },
  { path: '/audit-pack', label: 'Audit Pack', icon: Shield },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const { logout } = useAuth();

  return (
    <aside className="fixed left-4 top-4 bottom-4 w-60 glass-panel rounded-3xl flex flex-col z-40 overflow-hidden">
      {/* Logo */}
      <div className="p-8 border-b border-white/5">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          South<span className="text-gradient">Spring</span>
        </h1>
        <p className="text-white/20 text-[10px] font-mono uppercase tracking-[0.3em] mt-1">Sovereign v3.0</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-8 px-4 space-y-2 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-2xl transition-all duration-300 ${
                isActive
                  ? 'bg-brand-emerald/10 text-brand-emerald shadow-glow-emerald border border-brand-emerald/20'
                  : 'text-white/40 hover:text-white hover:bg-white/5'
              }`
            }
          >
            <item.icon size={18} className="transition-transform group-hover:scale-110" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-6 border-t border-white/5 bg-white/5">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white/40 hover:text-brand-rose hover:bg-brand-rose/5 rounded-2xl transition-all duration-300"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}