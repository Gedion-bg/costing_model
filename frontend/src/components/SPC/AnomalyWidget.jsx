import { useState, useEffect } from 'react';
import apiClient from '../../api/client';
import GlassCard from '../UI/GlassCard';
import { AlertTriangle, CheckCircle, Bell, TrendingUp, TrendingDown } from 'lucide-react';

export default function AnomalyWidget() {
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAnomalies = async () => {
    try {
      const res = await apiClient.get('/spc/anomalies/pending?limit=5');
      setAnomalies(res.data);
    } catch (err) {
      console.error('Failed to fetch anomalies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnomalies();
  }, []);

  const handleAcknowledge = async (id) => {
    try {
      await apiClient.post(`/spc/anomalies/${id}/acknowledge`);
      setAnomalies(prev => prev.filter(a => a.id !== id));
    } catch (err) {
      console.error('Failed to acknowledge:', err);
    }
  };

  const severityConfig = {
    WARNING: { color: 'amber', icon: TrendingUp, bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400' },
    ALERT: { color: 'rose', icon: AlertTriangle, bg: 'bg-rose-500/10', border: 'border-rose-500/30', text: 'text-rose-400' },
    CRITICAL: { color: 'rose', icon: Bell, bg: 'bg-rose-600/20', border: 'border-rose-500/50', text: 'text-rose-500' },
  };

  if (loading) {
    return (
      <GlassCard className="p-4">
        <div className="text-white/50 text-sm">Loading SPC...</div>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-white font-medium flex items-center gap-2">
          <Bell className="text-emerald-400" size={16} />
          SPC Anomaly Detection
        </h3>
        {anomalies.length === 0 && (
          <span className="text-emerald-400 text-xs bg-emerald-500/10 px-2 py-1 rounded-full">
            All Clear
          </span>
        )}
      </div>

      {anomalies.length === 0 ? (
        <p className="text-white/50 text-sm text-center py-4">
          No anomalies detected. Process is in control.
        </p>
      ) : (
        <div className="space-y-2">
          {anomalies.map(a => {
            const config = severityConfig[a.severity] || severityConfig.WARNING;
            const Icon = config.icon;
            return (
              <div
                key={a.id}
                className={`${config.bg} border ${config.border} rounded-lg p-3`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-2">
                    <Icon className={config.text} size={16} />
                    <div>
                      <p className="text-white text-sm">
                        <span className="font-medium">{a.sku_code}</span> — {a.variance_type} Variance
                      </p>
                      <p className="text-white/60 text-xs">
                        Z‑Score: {a.z_score} | Actual: {a.actual_value?.toFixed(2)} ETB
                      </p>
                      <p className="text-white/40 text-[10px] mt-1">
                        {new Date(a.detection_time).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleAcknowledge(a.id)}
                    className="text-white/40 hover:text-emerald-400 transition"
                    title="Acknowledge"
                  >
                    <CheckCircle size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}