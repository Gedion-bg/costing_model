// frontend/src/pages/DashboardPage.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDataRefresh } from '../context/DataRefreshContext';
import { useActivePeriod } from '../context/ActivePeriodContext';
import skusApi from '../api/skus';
import apiClient from '../api/client';
import Sidebar from '../components/Layout/Sidebar';
import Header from '../components/Layout/Header';
import GlassCard from '../components/UI/GlassCard';
import Slider from '../components/UI/Slider';
import DataTable from '../components/UI/DataTable';
import BudgetVarianceCard from '../components/Budget/BudgetVarianceCard';
import ProductionWheel from '../components/OR/ProductionWheel';
import {
  TrendingUp, TrendingDown, Activity, AlertTriangle,
  Battery, Fuel, DollarSign, RefreshCcw, Zap, Gauge, Target
} from 'lucide-react';

const DIESEL_COST_PER_BOTTLE = 0.035;
const ANNUAL_BUDGET = 80_000_000; // 80M ETB yearly budget

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { refreshTrigger } = useDataRefresh();
  const { activePeriod, changePeriod } = useActivePeriod();
  const [skus, setSkus] = useState([]);
  const [costs, setCosts] = useState([]);
  const [priorCosts, setPriorCosts] = useState([]);
  const [shockIndex, setShockIndex] = useState(0);
  const [scenarios, setScenarios] = useState(null);
  const [loading, setLoading] = useState(true);
  const [gridStatus, setGridStatus] = useState({ onGrid: true });

  const getPriorPeriod = (currentPeriod) => {
    const d = new Date(currentPeriod);
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 7) + '-01';
  };

  const fetchData = useCallback(async (shock = shockIndex) => {
    setLoading(true);
    try {
      const priorPeriod = getPriorPeriod(activePeriod);
      const [skusData, scenariosData, currentCostsData, priorCostsData] = await Promise.all([
        skusApi.getAll(),
        skusApi.getScenarios().catch(() => null),
        skusApi.simulateShock(shock, null, activePeriod),
        skusApi.simulateShock(0, null, priorPeriod),
      ]);

      setSkus(skusData);
      setScenarios(scenariosData);
      setCosts(Array.isArray(currentCostsData) ? currentCostsData : [currentCostsData]);
      setPriorCosts(Array.isArray(priorCostsData) ? priorCostsData : []);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [activePeriod, shockIndex, refreshTrigger]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleShockChange = async (newShock) => {
    setShockIndex(newShock);
    try {
      const costsData = await skusApi.simulateShock(newShock, null, activePeriod);
      setCosts(Array.isArray(costsData) ? costsData : [costsData]);
    } catch (err) {
      console.error('Simulation failed:', err);
    }
  };

  const toggleGrid = () => setGridStatus(prev => ({ onGrid: !prev.onGrid }));

  // Apply generator surcharge if off-grid
  const adjustedCosts = costs.map(c => ({
    ...c,
    total_cost: (c.total_cost || 0) + (gridStatus.onGrid ? 0 : DIESEL_COST_PER_BOTTLE),
    breakdown: {
      ...c.breakdown,
      factory_overhead: (c.breakdown?.factory_overhead || 0) + (gridStatus.onGrid ? 0 : DIESEL_COST_PER_BOTTLE),
    },
  }));

  // Aggregated KPIs
  const { totalSpend, totalVolume, portfolioMargin, forecast, powerTarget } = useMemo(() => {
    const activeCosts = adjustedCosts.filter(c => c.volume > 0);
    const spend = activeCosts.reduce((sum, c) => sum + (c.total_cost * c.volume), 0);
    const totalRev = activeCosts.reduce((sum, c) => {
      const sku = skus.find(s => s.id === c.sku_id);
      const price = sku?.selling_price || 0;
      return sum + price * c.volume;
    }, 0);
    const totalVol = activeCosts.reduce((sum, c) => sum + c.volume, 0);
    const margin = totalRev > 0 ? ((totalRev - spend) / totalRev) * 100 : 0;
    // Monthly forecast: assume current month spend * 12 for year-end
    const yearEndForecast = spend * 12;
    return {
      totalSpend: spend,
      totalVolume: totalVol,
      portfolioMargin: margin,
      forecast: yearEndForecast,
      powerTarget: 72_000_000, // from mockup
    };
  }, [adjustedCosts, skus]);

  // Power Sentinel – find the 1.2L SKU if present
  const sentinelSku = useMemo(() => {
    const sku = skus.find(s => s.sku_code === '1.2L') || skus[0];
    const cost = adjustedCosts.find(c => c.sku_id === sku?.id);
    const priorCost = priorCosts.find(pc => pc.sku_id === sku?.id);
    const sellingPrice = sku?.selling_price || 6.5;
    const unitCost = cost?.total_cost || 0;
    const margin = sellingPrice > 0 ? ((sellingPrice - unitCost) / sellingPrice) * 100 : 0;
    const priorUnitCost = priorCost?.total_cost || unitCost;
    const trend = unitCost - priorUnitCost;
    return { sku, margin, trend };
  }, [skus, adjustedCosts, priorCosts]);

  // Presets for Material Shock Simulator
  const presetScenarios = scenarios
    ? Object.entries(scenarios).map(([key, val]) => ({ label: key, value: val.shockIndex }))
    : [
        { label: 'base', value: 0 },
        { label: 'moderate', value: 0.1 },
        { label: 'severe', value: 0.25 },
        { label: 'optimistic', value: -0.05 },
      ];

  // Forensic Ledger columns / data
  const columns = [
    { key: 'sku_code', label: 'SKU', sortable: true },
    { key: 'total_cost', label: 'Unit Cost', align: 'right', sortable: true },
    { key: 'dm', label: 'DM', align: 'right', sortable: true },
    { key: 'dl', label: 'DL', align: 'right', sortable: true },
    { key: 'fo', label: 'FO', align: 'right', sortable: true },
    { key: 'sd', label: 'S&D', align: 'right', sortable: true },
    { key: 'admin', label: 'Admin', align: 'right', sortable: true },
    { key: 'volume', label: 'Volume', align: 'right', sortable: true },
  ];

  const tableData = adjustedCosts.map(c => ({
    ...c,
    sku_code: c.sku_code || '—',
    total_cost: c.total_cost?.toFixed(2) || '—',
    dm: c.breakdown?.direct_material?.toFixed(2) || '—',
    dl: c.breakdown?.direct_labor?.toFixed(2) || '—',
    fo: c.breakdown?.factory_overhead?.toFixed(2) || '—',
    sd: c.breakdown?.selling_distribution?.toFixed(2) || '—',
    admin: c.breakdown?.admin_overhead?.toFixed(2) || '—',
    volume: c.volume?.toLocaleString() || '—',
  }));

  if (loading) {
    return (
      <div className="min-h-screen bg-navy flex">
        <Sidebar />
        <div className="flex-1 ml-64 flex items-center justify-center">
          <RefreshCcw className="animate-spin text-blue-400 mr-3" size={24} />
          <span className="text-white/70 text-lg">Loading Command Center...</span>
        </div>
      </div>
    );
  }

  // Power Sentinel progress
  const currentPower = totalSpend;
  const powerProgress = Math.min((currentPower / powerTarget) * 100, 100);
  const powerOnTrack = currentPower >= powerTarget;

  return (
    <div className="min-h-screen bg-navy flex">
      <Sidebar />
      <div className="flex-1 ml-64">
        <Header
          period={activePeriod}
          onPeriodChange={changePeriod}
        />
        <main className="p-6 space-y-6">
          {/* Executive Pulse – 4 cards */}
          <div className="mb-2">
            <h2 className="text-lg font-bold text-white/90 tracking-wider uppercase mb-4">Command Center</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Spend vs Budget */}
            <GlassCard className="p-5 border-t-4 border-t-blue-500">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-white/70 text-sm font-semibold uppercase">Spend vs Budget</h3>
                <DollarSign className="text-blue-400" size={18} />
              </div>
              <div className="text-2xl font-mono font-black text-white">
                {(totalSpend / 1e6).toFixed(1)}M <span className="text-sm text-white/60">ETB</span>
              </div>
              <div className="text-xs text-white/50">Budget: {(ANNUAL_BUDGET / 1e6).toFixed(1)}M ETB</div>
              <div className="mt-3 w-full h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all"
                  style={{ width: `${Math.min((totalSpend / ANNUAL_BUDGET) * 100, 100)}%` }}
                />
              </div>
            </GlassCard>

            {/* Portfolio Margin */}
            <GlassCard className="p-5 border-t-4 border-t-emerald-500">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-white/70 text-sm font-semibold uppercase">Portfolio Margin</h3>
                <Activity className="text-emerald-400" size={18} />
              </div>
              <div className="text-2xl font-mono font-black text-emerald-400">
                {portfolioMargin.toFixed(1)}%
              </div>
              <div className="text-xs text-white/50">Weighted across all SKUs</div>
            </GlassCard>

            {/* Year-End Forecast */}
            <GlassCard className="p-5 border-t-4 border-t-purple-500">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-white/70 text-sm font-semibold uppercase">Year-End Forecast</h3>
                <TrendingUp className="text-purple-400" size={18} />
              </div>
              <div className="text-2xl font-mono font-black text-white">
                {(forecast / 1e6).toFixed(1)}M <span className="text-sm text-white/60">ETB</span>
              </div>
              <div className="text-xs text-white/50">Based on current run-rate</div>
            </GlassCard>

            {/* Power Sentinel (Tactical Widget) */}
            <GlassCard
              className="p-5 border-t-4 border-t-amber-500 cursor-pointer"
              onClick={toggleGrid}
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-white/70 text-sm font-semibold uppercase">Power Sentinel</h3>
                {gridStatus.onGrid ? <Battery className="text-emerald-400" size={18} /> : <Fuel className="text-amber-400" size={18} />}
              </div>
              {/* Progress Bar */}
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold text-white/80">
                  {powerOnTrack ? 'ON TRACK' : 'OFF TRACK'}
                </span>
                <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${powerOnTrack ? 'bg-emerald-400' : 'bg-amber-400'}`}
                    style={{ width: `${powerProgress}%` }}
                  />
                </div>
              </div>
              <div className="text-xs text-white/60 space-y-1">
                <div className="flex justify-between">
                  <span>Target</span><span className="font-mono">{(powerTarget / 1e6).toFixed(1)}M ETB</span>
                </div>
                <div className="flex justify-between">
                  <span>Current</span><span className="font-mono">{(currentPower / 1e6).toFixed(1)}M ETB</span>
                </div>
                <div className="flex justify-between">
                  <span>Generator</span>
                  <span className={gridStatus.onGrid ? 'text-emerald-400' : 'text-amber-400'}>
                    {gridStatus.onGrid ? 'Inactive' : 'Active'}
                  </span>
                </div>
              </div>
              {/* Sentinel SKU highlight */}
              {sentinelSku.sku && (
                <div className="mt-3 pt-3 border-t border-white/10 text-xs">
                  <div className="flex justify-between">
                    <span className="text-white/60">{sentinelSku.sku.sku_code} Margin</span>
                    <span className="font-mono text-white">{sentinelSku.margin.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/60">Trend</span>
                    <span className={`font-mono ${sentinelSku.trend > 0 ? 'text-rose-400' : sentinelSku.trend < 0 ? 'text-emerald-400' : 'text-white/50'}`}>
                      {sentinelSku.trend > 0 ? '+' : ''}{sentinelSku.trend.toFixed(2)} ETB
                    </span>
                  </div>
                </div>
              )}
            </GlassCard>
          </div>

          {/* Material Shock Simulator */}
          <GlassCard className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Zap className="text-yellow-400" size={20} />
              <h3 className="text-white font-bold tracking-wider text-sm uppercase">Material Shock Simulator</h3>
            </div>
            <Slider
              label="Resin Price Adjustment"
              value={shockIndex}
              onChange={handleShockChange}
              min={-0.25}
              max={0.5}
              step={0.01}
              unit="%"
              presets={presetScenarios}
            />
            {shockIndex > 0.25 && (
              <div className="mt-4 flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 rounded-lg p-3">
                <AlertTriangle className="text-rose-400" size={16} />
                <p className="text-rose-300 text-sm">Severe shock – review pricing urgently.</p>
              </div>
            )}
            {shockIndex < -0.1 && (
              <div className="mt-4 flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3">
                <TrendingDown className="text-emerald-400" size={16} />
                <p className="text-emerald-300 text-sm">Material cost advantage – consider locking in contracts.</p>
              </div>
            )}
          </GlassCard>

          {/* Forensic Cost Ledger */}
          <GlassCard className="overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10 flex items-center gap-3">
              <Gauge className="text-emerald-400" size={20} />
              <h3 className="text-white font-bold tracking-wider text-sm uppercase">Forensic Unit Ledger</h3>
            </div>
            <DataTable
              columns={columns}
              data={tableData}
              onRowClick={(row) => navigate(`/sku-cost`)}
            />
          </GlassCard>

          {/* Bottom Row – Budget Variance, Production Wheel, MRP Action Items */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <BudgetVarianceCard period={activePeriod} />
            <ProductionWheel />
            {/* MRP Action Items */}
            <GlassCard className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Target className="text-blue-400" size={20} />
                <h3 className="text-white font-bold tracking-wider text-sm uppercase">MRP Action Items</h3>
              </div>
              <ul className="space-y-2">
                {skus.map(sku => {
                  const vol = adjustedCosts.find(c => c.sku_id === sku.id)?.volume ?? 0;
                  return (
                    <li key={sku.id} className="flex justify-between text-sm text-white/80">
                      <span>{sku.sku_code}</span>
                      <span className="font-mono">{vol.toFixed(1)}L</span>
                    </li>
                  );
                })}
              </ul>
            </GlassCard>
          </div>
        </main>
      </div>
    </div>
  );
}