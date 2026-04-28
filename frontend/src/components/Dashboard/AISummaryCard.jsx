import { useState, useEffect } from 'react';
import apiClient from '../../api/client';
import GlassCard from '../UI/GlassCard';
import { Sparkles } from 'lucide-react';

export default function AISummaryCard({ period }) {
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/ai/summary', { params: { period } })
      .then(res => setSummary(res.data.summary))
      .finally(() => setLoading(false));
  }, [period]);

  return (
    <GlassCard className="p-5">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="text-emerald-400" size={18} />
        <span className="text-white/80 text-sm uppercase tracking-wider">AI Executive Brief</span>
        <span className="bg-white/10 text-white/60 text-xs px-2 py-0.5 rounded-full ml-auto">Read‑Only</span>
      </div>
      {loading ? <div className="text-white/50">Generating insights...</div> : <p className="text-white text-base leading-relaxed">{summary}</p>}
      <p className="text-white/40 text-xs mt-3 italic">These are automated insights. All decisions require human review.</p>
    </GlassCard>
  );
}