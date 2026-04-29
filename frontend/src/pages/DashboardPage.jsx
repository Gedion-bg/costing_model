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
  const powerOnTrack = currentPower  return (
    <div className="min-h-screen bg-navy flex selection:bg-brand-emerald/30">
      <Sidebar />
      <div className="flex-1 ml-64 p-8 space-y-8">
        <Header
          period={activePeriod}
          onPeriodChange={changePeriod}
        />

        <main className="space-y-10 animate-slide-up">
          {/* Executive Pulse – 4 cards */}
          <div className="space-y-4">
            <h2 className="text-xs font-bold text-white/30 tracking-[0.4em] uppercase ml-1">Sovereign Pulse</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                label="Spend vs Budget"
                value={`${(totalSpend / 1e6).toFixed(1)}M`}
                healthColor={totalSpend > ANNUAL_BUDGET / 12 ? 'amber' : 'emerald'}
                trendLabel="Monthly Burn"
              />

              <StatCard
                label="Portfolio Margin"
                value={`${portfolioMargin.toFixed(1)}%`}
                healthColor={portfolioMargin < 20 ? 'rose' : portfolioMargin < 30 ? 'amber' : 'emerald'}
                trend={portfolioMargin - 25} // Mock trend vs benchmark
                trendLabel="vs Target"
              />

              <StatCard
                label="Year-End Forecast"
                value={`${(forecast / 1e6).toFixed(1)}M`}
                healthColor="emerald"
                trendLabel="Projected ETB"
              />

              <StatCard
                label="Power Sentinel"
                value={gridStatus.onGrid ? 'ON-GRID' : 'OFF-GRID'}
                healthColor={gridStatus.onGrid ? 'emerald' : 'amber'}
                trendLabel={gridStatus.onGrid ? 'Surcharge Inactive' : 'Generator Active'}
                onClick={toggleGrid}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Material Shock Simulator */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-xs font-bold text-white/30 tracking-[0.4em] uppercase ml-1">Volatility Control</h2>
              <GlassCard className="p-10 border-white/5">
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-2 rounded-xl bg-brand-cyan/10 text-brand-cyan">
                    <Zap size={20} />
                  </div>
                  <h3 className="text-white font-bold tracking-tight text-xl">Material Shock Simulator</h3>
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
                  <div className="mt-8 flex items-center gap-3 bg-brand-rose/10 border border-brand-rose/20 rounded-2xl p-4 animate-pulse">
                    <AlertTriangle className="text-brand-rose" size={20} />
                    <p className="text-brand-rose text-sm font-medium">Critical Shock Index – Immediate price action required.</p>
                  </div>
                )}
              </GlassCard>
            </div>

            {/* Tactical Actions */}
            <div className="space-y-4">
              <h2 className="text-xs font-bold text-white/30 tracking-[0.4em] uppercase ml-1">MRP Action</h2>
              <GlassCard className="p-8 border-white/5 h-[calc(100%-2rem)]">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 rounded-xl bg-brand-indigo/10 text-brand-indigo">
                    <Target size={20} />
                  </div>
                  <h3 className="text-white font-bold tracking-tight text-lg">Next Run Requirements</h3>
                </div>
                <ul className="space-y-4">
                  {skus.map(sku => {
                    const vol = adjustedCosts.find(c => c.sku_id === sku.id)?.volume ?? 0;
                    return (
                      <li key={sku.id} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors">
                        <span className="text-sm font-medium text-white/70">{sku.sku_code}</span>
                        <span className="text-sm font-bold text-brand-cyan font-mono">{vol.toLocaleString()}L</span>
                      </li>
                    );
                  })}
                </ul>
              </GlassCard>
            </div>
          </div>

          {/* Forensic Cost Ledger */}
          <div className="space-y-4">
            <h2 className="text-xs font-bold text-white/30 tracking-[0.4em] uppercase ml-1">Asset Intelligence</h2>
            <GlassCard className="overflow-hidden border-white/5">
              <div className="px-8 py-6 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-brand-emerald/10 text-brand-emerald">
                    <Gauge size={20} />
                  </div>
                  <h3 className="text-white font-bold tracking-tight text-lg">Forensic Cost Ledger</h3>
                </div>
                <div className="text-[10px] font-mono text-white/20 uppercase tracking-widest">Live Audit Mode</div>
              </div>
              <div className="p-4">
                <DataTable
                  columns={columns}
                  data={tableData}
                  onRowClick={(row) => navigate(`/sku-cost`)}
                />
              </div>
            </GlassCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <BudgetVarianceCard period={activePeriod} />
            <ProductionWheel />
          </div>
        </main>
      </div>
    </div>
  );    </div>
    </div>
  );
}