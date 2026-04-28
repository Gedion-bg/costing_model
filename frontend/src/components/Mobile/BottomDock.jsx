import { useNavigate, useLocation } from 'react-router-dom';
import { Home, Factory, LineChart, User } from 'lucide-react';

export default function BottomDock() {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/plant', label: 'Plant', icon: Factory },
    { path: '/simulate', label: 'Simulate', icon: LineChart },
    { path: '/profile', label: 'Profile', icon: User },
  ];

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden">
      <div className="bg-navy/90 backdrop-blur-xl border-t border-white/10 pb-safe-bottom">
        <div className="flex justify-around items-center h-16 px-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center justify-center w-16 h-full transition ${
                  active ? 'text-emerald-400' : 'text-white/50 hover:text-white/80'
                }`}
              >
                <Icon size={24} />
                <span className="text-xs mt-1 font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}