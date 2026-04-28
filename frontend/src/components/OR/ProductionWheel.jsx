import { useState, useEffect } from 'react';
import apiClient from '../../api/client';
import GlassCard from '../UI/GlassCard';
import { Calendar, Clock, ChevronRight, Zap } from 'lucide-react';

export default function ProductionWheel() {
  const [plan, setPlan] = useState([]);
  const [loading, setLoading] = useState(false);
  const weekStart = new Date().toISOString().slice(0, 10);

  const fetchPlan = async () => {
    const res = await apiClient.get('/or/plan/current', { params: { weekStart } });
    setPlan(res.data);
  };

  const generatePlan = async () => {
    setLoading(true);
    await apiClient.post('/or/plan/generate', { weekStart });
    await fetchPlan();
    setLoading(false);
  };

  useEffect(() => { fetchPlan(); }, []);

  return (
    <GlassCard className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-medium text-white flex items-center gap-2">
          <Zap className="text-emerald-400" /> Optimized Production Wheel
        </h3>
        <button onClick={generatePlan} disabled={loading} className="bg-emerald-600 px-4 py-2 rounded-lg text-sm">
          {loading ? 'Optimizing...' : 'Regenerate Plan'}
        </button>
      </div>
      {plan.map((run, idx) => (
        <div key={run.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg mb-2">
          <div className="flex items-center gap-3">
            <span className="text-white/40 text-sm">{idx + 1}</span>
            <span className="text-white font-medium">{run.sku_code}</span>
            <span className="text-emerald-400 text-sm">{run.batch_size.toLocaleString()} units</span>
          </div>
          <div className="flex items-center gap-2 text-white/60 text-sm">
            <Clock size={14} /> {new Date(run.planned_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            <ChevronRight size={14} /> {new Date(run.planned_end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      ))}
    </GlassCard>
  );
}