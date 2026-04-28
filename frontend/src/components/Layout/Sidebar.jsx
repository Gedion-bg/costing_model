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
    <aside className="fixed left-0 top-0 h-full w-64 bg-navy/50 backdrop-blur-xl border-r border-white/10 flex flex-col z-40">
      {/* Logo */}
      <div className="p-6 border-b border-white/10">
        <h1 className="text-xl font-light text-white tracking-tight">
          South<span className="text-emerald-400">Spring</span>
        </h1>
        <p className="text-white/30 text-[10px] uppercase tracking-widest">v3.0</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-6 py-3 text-sm font-medium transition ${
                isActive
                  ? 'bg-emerald-500/10 text-emerald-400 border-r-2 border-emerald-500'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`
            }
          >
            <item.icon size={18} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-6 border-t border-white/10">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm text-white/60 hover:text-white hover:bg-white/5 rounded-lg transition"
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  );
}