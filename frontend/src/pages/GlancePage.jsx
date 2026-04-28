import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';
import { Activity, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';

export default function GlancePage() {
  const { user } = useAuth();
  const [glanceData, setGlanceData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchGlanceData = async () => {
    try {
      const [skusRes, summaryRes, anomaliesRes] = await Promise.all([
        apiClient.get('/skus'),
        apiClient.get('/variance/summary', { params: { period: new Date().toISOString().slice(0,7)+'-01' } }),
        apiClient.get('/spc/anomalies/pending?limit=1'),
      ]);

      const skus = skusRes.data;
      const costs = await apiClient.post('/simulate/shock', { shockIndex: 0 });
      const costsData = Array.isArray(costs.data) ? costs.data : [costs.data];

      // Calculate portfolio average margin
      let totalMargin = 0;
      let totalVolume = 0;
      skus.forEach(sku => {
        const cost = costsData.find(c => c.sku_id === sku.id) || {};
        const totalCost = cost.total_cost || 0;
        const sellingPrice = sku.selling_price || totalCost * 1.25; // fallback
        const margin = ((sellingPrice - totalCost) / sellingPrice) * 100;
        const volume = cost.volume || 1000;
        totalMargin += margin * volume;
        totalVolume += volume;
      });
      const avgMargin = totalVolume ? totalMargin / totalVolume : 0;

      // Find biggest mover (largest absolute margin change vs prior period)
      // Simplified: use variance summary
      const varianceData = summaryRes.data;
      let biggestMover = { sku: '—', change: 0 };
      if (varianceData.details) {
        varianceData.details.forEach(d => {
          if (Math.abs(d.total_variance) > Math.abs(biggestMover.change)) {
            biggestMover = { sku: d.sku_code, change: d.total_variance };
          }
        });
      }

      const hasCriticalAnomaly = anomaliesRes.data.length > 0 && anomaliesRes.data[0].severity === 'CRITICAL';

      setGlanceData({
        portfolioMargin: avgMargin.toFixed(1),
        portfolioHealth: avgMargin >= 18 ? 'emerald' : avgMargin >= 12 ? 'amber' : 'rose',
        biggestMover: biggestMover.sku,
        biggestMoverChange: biggestMover.change.toFixed(0),
        biggestMoverDirection: biggestMover.change > 0 ? 'up' : 'down',
        crisisAlert: hasCriticalAnomaly,
      });
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Glance fetch failed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGlanceData();
    // Refresh every 5 minutes when page is visible
    const interval = setInterval(fetchGlanceData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-navy flex items-center justify-center">
        <div className="text-white/50">Loading...</div>
      </div>
    );
  }

  const healthColors = {
    emerald: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5',
    amber: 'text-amber-400 border-amber-500/30 bg-amber-500/5',
    rose: 'text-rose-400 border-rose-500/30 bg-rose-500/5',
  };

  return (
    <div className="min-h-screen bg-navy flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-light text-white tracking-tight">South Spring</h1>
          <p className="text-white/40 text-sm uppercase tracking-widest mt-1">Executive Glance</p>
        </div>

        {/* Portfolio Margin Card */}
        <div className={`rounded-2xl border backdrop-blur-xl p-6 ${healthColors[glanceData.portfolioHealth]}`}>
          <div className="flex items-center justify-between">
            <span className="text-white/70 text-sm uppercase tracking-wider">Portfolio Margin</span>
            <Activity size={20} className={healthColors[glanceData.portfolioHealth]} />
          </div>
          <div className="mt-2">
            <span className={`text-5xl font-mono font-bold ${healthColors[glanceData.portfolioHealth]}`}>
              {glanceData.portfolioMargin}%
            </span>
          </div>
          <div className="mt-1 text-white/50 text-xs">
            {glanceData.portfolioHealth === 'emerald' && 'Healthy – Above 18%'}
            {glanceData.portfolioHealth === 'amber' && 'Caution – 12% to 18%'}
            {glanceData.portfolioHealth === 'rose' && 'Critical – Below 12%'}
          </div>
        </div>

        {/* Biggest Mover Card */}
        <div className="bg-navy/30 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <span className="text-white/70 text-sm uppercase tracking-wider">Biggest Mover</span>
            {glanceData.biggestMoverDirection === 'up' ? (
              <TrendingUp className="text-emerald-400" size={20} />
            ) : (
              <TrendingDown className="text-rose-400" size={20} />
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-white text-2xl font-medium">{glanceData.biggestMover}</span>
            <span className={`text-xl font-mono font-bold ${glanceData.biggestMoverDirection === 'up' ? 'text-emerald-400' : 'text-rose-400'}`}>
              {glanceData.biggestMoverDirection === 'up' ? '+' : '-'}{Math.abs(glanceData.biggestMoverChange)} ETB
            </span>
          </div>
        </div>

        {/* Crisis Alert (Conditional) */}
        {glanceData.crisisAlert && (
          <div className="bg-rose-600/20 backdrop-blur-xl border border-rose-500/50 rounded-2xl p-6 animate-pulse">
            <div className="flex items-center gap-3">
              <AlertTriangle className="text-rose-400" size={24} />
              <div>
                <p className="text-rose-400 font-bold uppercase tracking-wider text-sm">Critical Anomaly Detected</p>
                <p className="text-white/80 text-sm mt-1">Open dashboard for details</p>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-white/30 text-xs">
          <p>Last updated: {lastUpdated?.toLocaleTimeString()}</p>
          <button
            onClick={() => window.location.href = '/'}
            className="mt-4 text-emerald-400 text-sm font-medium"
          >
            Open Full Dashboard →
          </button>
        </div>
      </div>
    </div>
  );
}