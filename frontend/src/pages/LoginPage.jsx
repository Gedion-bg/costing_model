import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import GlassCard from '../components/UI/GlassCard';
import { LogIn, Factory, Lock, User } from 'lucide-react';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-emerald/10 blur-[120px] rounded-full animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-indigo/10 blur-[120px] rounded-full animate-pulse delay-700" />

      <GlassCard className="w-full max-w-lg p-12 relative z-10 border-white/5">
        <div className="text-center mb-12">
          <div className="bg-gradient-to-br from-brand-emerald/20 to-brand-cyan/20 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-glow-emerald border border-brand-emerald/20">
            <Factory className="text-brand-emerald" size={40} />
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight">
            South<span className="text-gradient">Spring</span>
          </h1>
          <p className="text-white/30 text-xs mt-3 font-mono uppercase tracking-[0.4em]">Sovereign Control Suite v3.0</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/30 uppercase tracking-widest ml-1">Identity</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={20} />
              <input
                type="text"
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-white/5 border border-white/5 rounded-2xl pl-12 pr-4 py-4 text-white placeholder-white/20 focus:outline-none focus:border-brand-emerald/40 focus:ring-4 focus:ring-brand-emerald/10 transition-all duration-300"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-white/30 uppercase tracking-widest ml-1">Access Key</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={20} />
              <input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/5 rounded-2xl pl-12 pr-4 py-4 text-white placeholder-white/20 focus:outline-none focus:border-brand-emerald/40 focus:ring-4 focus:ring-brand-emerald/10 transition-all duration-300"
                required
              />
            </div>
          </div>

          {error && (
            <div className="bg-brand-rose/10 border border-brand-rose/20 rounded-2xl p-4 text-brand-rose text-sm text-center font-medium animate-shake">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="group relative w-full bg-brand-emerald text-navy font-bold py-4 rounded-2xl transition-all duration-300 hover:shadow-glow-emerald hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3 overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            <LogIn size={20} />
            {loading ? 'Validating...' : 'Authenticate'}
          </button>
        </form>

        <div className="mt-10 pt-8 border-t border-white/5 flex flex-col items-center gap-4">
          <p className="text-white/10 text-[10px] uppercase tracking-[0.5em] font-mono">
            System Protocol Active
          </p>
        </div>
      </GlassCard>
    </div>
  );
}