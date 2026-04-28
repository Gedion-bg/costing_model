import { useState, useEffect } from 'react';
import reconciliationApi from '../../api/reconciliation';
import { PieChart, Activity } from 'lucide-react';

export default function SummaryWidget({ period, refreshTrigger }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!period) return;
    const fetchSummary = async () => {
      setLoading(true);
      try {
        const data = await reconciliationApi.getSummary(period);
        setSummary(data);
      } catch (err) {
        console.error('Failed to fetch summary:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, [period, refreshTrigger]);

  if (loading) return <div className="text-white/50 p-4">Loading summary...</div>;
  if (!summary) return null;

  const isPure = summary.purity_status === 'PURE';

  return (
    <div className="bg-navy/30 backdrop-blur-sm border border-white/10 rounded-xl p-5">
      <h3 className="text-white/80 text-sm uppercase tracking-wider mb-4 flex items-center gap-2">
        <PieChart size={16} className="text-emerald-400" />
        Reconciliation Status
      </h3>
      <div className="space-y-3">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-white/70">Mapped Spend</span>
            <span className="font-mono text-white">{summary.mapped_percent.toFixed(2)}%</span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-2">
            <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${summary.mapped_percent}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-white/70">Suspense Pool</span>
            <span className="font-mono text-white">{summary.suspense_percent.toFixed(2)}%</span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-2">
            <div className={`h-2 rounded-full ${isPure ? 'bg-emerald-500' : 'bg-amber-500'}`}
                 style={{ width: `${summary.suspense_percent}%` }} />
          </div>
        </div>
        <div className="pt-3 border-t border-white/10 flex justify-between items-center">
          <span className="text-white/70">Status</span>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            isPure ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
          }`}>
            {summary.purity_status}
          </span>
        </div>
        <div className="flex justify-between text-xs text-white/50">
          <span>Total GL Spend</span>
          <span className="font-mono">{summary.total_gl_spend.toLocaleString()} ETB</span>
        </div>
      </div>
    </div>
  );
}