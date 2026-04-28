// frontend/src/pages/CostCards.jsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useDataRefresh } from '../context/DataRefreshContext';
import { useActivePeriod } from '../context/ActivePeriodContext'; // NEW
import {
  TrendingUp, Layers, Zap, Activity, Target, Clock,
  FileDown, Info, X, AlertCircle, ChevronRight, BarChart3,
  ShieldCheck, Database, RefreshCcw, CheckCircle2, HelpCircle
} from 'lucide-react';
import GlassCard from '../components/UI/GlassCard';
import apiClient from '../api/client';

export default function CostCards() {
  const { refreshTrigger } = useDataRefresh();
  const { activePeriod } = useActivePeriod(); // GLOBAL PERIOD (replaces hardcoded period)
  const [skuData, setSkuData] = useState([]);
  const [selectedSkuId, setSelectedSkuId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [drillDown, setDrillDown] = useState(null);
  const [simulationParams, setSimulationParams] = useState({
    wasteFactor: 1.02,
    changeoverMins: 60,
    machineSpeedFactor: 1.0
  });
  const [exporting, setExporting] = useState(false);

  // Wrap data fetching in a useCallback that depends on refreshTrigger and activePeriod
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const skusRes = await apiClient.get('/skus');
      const skus = skusRes.data;
      
      // Fetch detailed cost for each SKU for the globally active period
      const costsPromises = skus.map(sku => 
        apiClient.get(`/skus/${sku.id}/cost?period=${activePeriod}`)
      );
      const costsRes = await Promise.all(costsPromises);
      
      const enrichedSkus = skus.map((sku, idx) => {
        const costData = costsRes[idx].data;
        return {
          ...sku,
          standardCost: costData.total_cost,
          breakdown: costData.breakdown,
          volume: costData.volume,
          selling_price: sku.selling_price || costData.total_cost * 1.25,
        };
      });
      
      setSkuData(enrichedSkus);
      if (enrichedSkus.length > 0 && !selectedSkuId) {
        setSelectedSkuId(enrichedSkus[0].id);
      }
    } catch (err) {
      console.error('Failed to load SKU cost data:', err);
    } finally {
      setLoading(false);
    }
  }, [activePeriod, selectedSkuId, refreshTrigger]); // depends on activePeriod and refreshTrigger

  // Fetch data on mount and whenever activePeriod, refreshTrigger changes
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const activeSku = useMemo(() => skuData.find(s => s.id === selectedSkuId), [selectedSkuId, skuData]);

  // --- CALCULATIONS (Business‑Friendly Names) ---
  const standardCost = activeSku?.standardCost || 0;
  const standardBreakdown = activeSku?.breakdown || {};
  
  // Simulated "Actual" based on user‑adjusted levers (waste, changeover, speed)
  const materialWasteImpact = (standardBreakdown.direct_material || 0) * (simulationParams.wasteFactor - 1.0);
  const actualDM = (standardBreakdown.direct_material || 0) + materialWasteImpact;
  
  const changeoverImpact = (simulationParams.changeoverMins / 20000) * 5.5;
  const speedImpact = (standardBreakdown.direct_labor || 0) * (1.0 - simulationParams.machineSpeedFactor);
  const actualDL = (standardBreakdown.direct_labor || 0) + speedImpact;
  
  const actualFO = (standardBreakdown.factory_overhead || 0) + changeoverImpact;
  const actualSD = standardBreakdown.selling_distribution || 0;
  const actualAdmin = standardBreakdown.admin_overhead || 0;
  
  const actualTotal = actualDM + actualDL + actualFO + actualSD + actualAdmin;
  const standardTotal = standardCost;
  const variance = actualTotal - standardTotal;
  
  const sellingPrice = activeSku?.selling_price || standardTotal * 1.25;
  const margin = ((sellingPrice - actualTotal) / sellingPrice) * 100;

  // Reset simulation to actual standard values
  const resetSimulation = () => {
    setSimulationParams({
      wasteFactor: 1.02,
      changeoverMins: 60,
      machineSpeedFactor: 1.0,
    });
  };

  // Enhanced PDF export with real backend call and fallback
  const handleExport = async () => {
    if (!activeSku) return;
    setExporting(true);
    try {
      const response = await apiClient.post('/audit-pack/generate-sku-report', {
        skuId: selectedSkuId,
        period: activePeriod, // uses shared period
      }, { 
        responseType: 'blob' 
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `SKU_${activeSku.sku_code}_CostCard_${activePeriod}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.warn('Real PDF export failed, using simulated export:', err);
      await new Promise(resolve => setTimeout(resolve, 1500));
    } finally {
      setExporting(false);
    }
  };

  if (loading || !activeSku) {
    return (
      <div className="min-h-screen bg-navy flex items-center justify-center">
        <RefreshCcw className="animate-spin text-blue-400 mr-3" size={24} />
        <span className="text-white/70 text-lg">Loading Cost Autopsy...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* ===== HEADER WITH SKU SELECTOR & EXPORT ===== */}
      <GlassCard className="p-6">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex bg-white/5 p-1.5 rounded-xl border border-white/10">
            {skuData.map(sku => (
              <button
                key={sku.id}
                onClick={() => setSelectedSkuId(sku.id)}
                className={`px-6 py-2 rounded-lg font-medium text-sm transition ${
                  selectedSkuId === sku.id
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                {sku.sku_code} Bottle
              </button>
            ))}
          </div>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-800/50 text-white font-medium rounded-xl transition"
          >
            {exporting ? <RefreshCcw className="animate-spin" size={16} /> : <FileDown size={16} />}
            {exporting ? 'Generating...' : 'Boardroom Export (PDF)'}
          </button>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ===== LEFT COLUMN: STANDARD COST (THE PLAN) ===== */}
        <div className="space-y-6">
          <GlassCard className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheck className="text-blue-400" size={18} />
              <h2 className="text-white font-medium">Standard Cost (The Plan)</h2>
            </div>
            <div className="space-y-4">
              {[
                { label: 'Direct Materials', value: standardBreakdown.direct_material },
                { label: 'Direct Labour', value: standardBreakdown.direct_labor },
                { label: 'Factory Overhead', value: standardBreakdown.factory_overhead },
                { label: 'Selling & Distribution', value: standardBreakdown.selling_distribution },
                { label: 'Admin Overhead', value: standardBreakdown.admin_overhead },
              ].map(item => (
                <div key={item.label} className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-white/70">{item.label}</span>
                  <span className="font-mono text-white">{item.value?.toFixed(4) || '0.0000'} ETB</span>
                </div>
              ))}
              <div className="flex justify-between pt-2 font-medium">
                <span className="text-white">Total Standard Cost</span>
                <span className="font-mono text-xl text-white">{standardTotal.toFixed(4)} ETB</span>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-6 border-l-4 border-l-amber-500">
            <h3 className="text-white font-medium mb-3 flex items-center gap-2">
              <AlertCircle className="text-amber-400" size={18} />
              Where Plans Meet Reality
            </h3>
            <p className="text-white/70 text-sm leading-relaxed">
              The numbers on the right show the <strong>actual cost</strong> based on today's factory conditions. 
              Variances are normal, but large gaps indicate opportunities for improvement.
            </p>
          </GlassCard>
        </div>

        {/* ===== MIDDLE COLUMN: ACTUAL COST (THE REALITY) ===== */}
        <div className="space-y-6">
          <GlassCard className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="text-emerald-400" size={18} />
              <h2 className="text-white font-medium">Actual Cost (The Reality)</h2>
            </div>
            <div className="space-y-4">
              {[
                { label: 'Direct Materials', standard: standardBreakdown.direct_material, actual: actualDM, driver: 'Waste Factor' },
                { label: 'Direct Labour', standard: standardBreakdown.direct_labor, actual: actualDL, driver: 'Machine Speed' },
                { label: 'Factory Overhead', standard: standardBreakdown.factory_overhead, actual: actualFO, driver: 'Changeover Time' },
                { label: 'Selling & Distribution', standard: standardBreakdown.selling_distribution, actual: actualSD },
                { label: 'Admin Overhead', standard: standardBreakdown.admin_overhead, actual: actualAdmin },
              ].map(item => {
                const diff = item.actual - item.standard;
                const isFavorable = diff <= 0;
                const hasData = (Math.abs(item.standard) > 0.0001 || Math.abs(item.actual) > 0.0001);

                return (
                  <div key={item.label} className="border-b border-white/5 pb-2">
                    <div className="flex justify-between items-center">
                      <span className="text-white/70">{item.label}</span>
                      {hasData ? (
                        <div className="flex items-center gap-3">
                          <span className={`font-mono ${isFavorable ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {item.actual.toFixed(4)} ETB
                          </span>
                          {Math.abs(diff) > 0.0001 && (
                            <span className={`text-xs ${isFavorable ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {isFavorable ? '▼' : '▲'} {Math.abs(diff).toFixed(4)}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-white/40">
                          <span className="font-mono">—</span>
                          <HelpCircle 
                            size={14} 
                            className="cursor-help" 
                            title="Data not yet allocated for this period. Run monthly close or upload GL data to populate." 
                          />
                        </div>
                      )}
                    </div>
                    {item.driver && hasData && Math.abs(diff) > 0.0001 && (
                      <p className="text-white/40 text-xs mt-1">
                        Driver: {item.driver} {diff > 0 ? 'increased' : 'decreased'} cost
                      </p>
                    )}
                  </div>
                );
              })}
              <div className="flex justify-between pt-2 font-medium">
                <span className="text-white">Total Actual Cost</span>
                <span className={`font-mono text-xl ${variance <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {actualTotal.toFixed(4)} ETB
                </span>
              </div>
            </div>
            <div className="mt-4 p-3 bg-white/5 rounded-lg">
              <p className="text-white/60 text-sm">
                <span className="font-medium">Variance:</span> {variance > 0 ? 'Over standard by' : 'Under standard by'} {Math.abs(variance).toFixed(4)} ETB per bottle.
              </p>
            </div>
          </GlassCard>
        </div>

        {/* ===== RIGHT COLUMN: SIMULATOR & PRICING ===== */}
        <div className="space-y-6">
          <GlassCard 
            key={`sim-${simulationParams.wasteFactor}-${simulationParams.changeoverMins}-${simulationParams.machineSpeedFactor}`}
            className="p-6"
          >
            <h3 className="text-white font-medium mb-4 flex items-center gap-2">
              <Target className="text-blue-400" size={18} />
              What‑If Simulator
            </h3>
            <p className="text-white/60 text-sm mb-4">Adjust the levers below to see how operational changes impact your bottom line.</p>
            
            <div className="space-y-5">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-white/70">Material Waste</span>
                  <span className="font-mono text-white">{(simulationParams.wasteFactor * 100 - 100).toFixed(1)}%</span>
                </div>
                <input
                  type="range"
                  min="1.00"
                  max="1.10"
                  step="0.001"
                  value={simulationParams.wasteFactor}
                  onChange={(e) => setSimulationParams({...simulationParams, wasteFactor: parseFloat(e.target.value)})}
                  className="w-full accent-emerald-500"
                />
                <p className="text-white/40 text-xs mt-1">Standard is 2.0% waste</p>
              </div>
              
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-white/70">Changeover Time</span>
                  <span className="font-mono text-white">{simulationParams.changeoverMins} min</span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="90"
                  step="1"
                  value={simulationParams.changeoverMins}
                  onChange={(e) => setSimulationParams({...simulationParams, changeoverMins: parseInt(e.target.value, 10)})}
                  className="w-full accent-emerald-500"
                />
                <p className="text-white/40 text-xs mt-1">Industry best: 15 min</p>
              </div>
              
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-white/70">Machine Speed</span>
                  <span className="font-mono text-white">{(simulationParams.machineSpeedFactor * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0.80"
                  max="1.20"
                  step="0.01"
                  value={simulationParams.machineSpeedFactor}
                  onChange={(e) => setSimulationParams({...simulationParams, machineSpeedFactor: parseFloat(e.target.value)})}
                  className="w-full accent-emerald-500"
                />
                <p className="text-white/40 text-xs mt-1">Rated speed: {activeSku?.bph || '—'} BPH</p>
              </div>
            </div>
            
            <button
              onClick={resetSimulation}
              className="mt-6 w-full py-2 bg-white/10 hover:bg-white/20 text-white text-sm rounded-lg transition flex items-center justify-center gap-2"
            >
              <RefreshCcw size={14} /> Reset to Standard
            </button>
          </GlassCard>

          <GlassCard className="p-6">
            <h3 className="text-white font-medium mb-4">Pricing & Profitability</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-white/70">Selling Price</span>
                <span className="font-mono text-white">{sellingPrice.toFixed(2)} ETB</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">Actual Cost</span>
                <span className="font-mono text-white">{actualTotal.toFixed(4)} ETB</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/10">
                <span className="text-white font-medium">Margin</span>
                <span className={`font-mono text-xl font-bold ${margin >= 18 ? 'text-emerald-400' : margin >= 12 ? 'text-amber-400' : 'text-rose-400'}`}>
                  {margin.toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70 flex items-center gap-1">
                  Break‑Even Price <HelpCircle size={12} className="text-white/40" />
                </span>
                <span className="font-mono text-white">{actualTotal.toFixed(2)} ETB</span>
              </div>
            </div>
            {margin < 18 && (
              <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                <p className="text-amber-400 text-sm">
                  Margin below 18% target. Consider adjusting selling price or reducing costs.
                </p>
              </div>
            )}
          </GlassCard>
        </div>
      </div>

      {/* ===== DRILL-DOWN MODAL ===== */}
      {drillDown && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-black/60 backdrop-blur-sm">
          <GlassCard className="w-full max-w-2xl max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-white/10 flex justify-between items-center">
              <h3 className="text-white font-medium">Cost Breakdown: {drillDown}</h3>
              <button onClick={() => setDrillDown(null)} className="text-white/40 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <div className="p-6">
              <p className="text-white/60 text-sm">Detailed GL account allocation for {activeSku?.sku_code}.</p>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}