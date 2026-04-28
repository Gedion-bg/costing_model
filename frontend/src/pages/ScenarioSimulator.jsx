// frontend/src/pages/ScenarioSimulator.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Wind, AlertTriangle, RefreshCcw, ShieldCheck, Settings2,
  TrendingUp, Save, FileDown
} from 'lucide-react';
import GlassCard from '../components/UI/GlassCard';
import apiClient from '../api/client';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function ScenarioSimulator() {
  const [pivots, setPivots] = useState({ material: 0, overhead: 0 });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [scenarios, setScenarios] = useState([]);
  const [scenarioName, setScenarioName] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);

  // Fetch predefined scenarios from backend (if any) or use defaults
  useEffect(() => {
    const fetchScenarios = async () => {
      try {
        const res = await apiClient.get('/simulate/scenarios');
        let scenarioArray = [];
        if (Array.isArray(res.data)) {
          scenarioArray = res.data;
        } else if (typeof res.data === 'object' && res.data !== null) {
          scenarioArray = Object.entries(res.data).map(([key, val]) => ({
            name: key.charAt(0).toUpperCase() + key.slice(1),
            material: (val.shockIndex || 0) * 100,
            overhead: (val.overheadShock || 0) * 100,
          }));
        }
        setScenarios(scenarioArray.length ? scenarioArray : [
          { name: 'Base Case', material: 0, overhead: 0 },
          { name: 'Moderate Shock', material: 15, overhead: 5 },
          { name: 'Severe Crisis', material: 35, overhead: 15 },
          { name: 'Optimistic', material: -5, overhead: 0 },
        ]);
      } catch {
        setScenarios([
          { name: 'Base Case', material: 0, overhead: 0 },
          { name: 'Moderate Shock', material: 15, overhead: 5 },
          { name: 'Severe Crisis', material: 35, overhead: 15 },
          { name: 'Optimistic', material: -5, overhead: 0 },
        ]);
      }
    };
    fetchScenarios();
  }, []);

  const runSimulation = useCallback(async (shockMaterial = pivots.material, shockOverhead = pivots.overhead) => {
    setLoading(true);
    setError(null);
    
    try {
      const res = await apiClient.post('/simulate/shock', { shockIndex: shockMaterial / 100 });
      let simulatedResults = Array.isArray(res.data) ? res.data : [res.data];
      
      // Fetch SKUs to get selling prices
      const skusRes = await apiClient.get('/skus');
      const skus = skusRes.data;
      
      // Temporary fallback selling prices (in case database values are missing)
      const DEFAULT_SELLING_PRICES = {
        '2.0L': 6.50,
        '1.2L': 4.80,
        '0.6L': 3.10,
        '0.35L': 2.60,
      };
      
      simulatedResults = simulatedResults.map(sku => {
        const skuInfo = skus.find(s => s.id === sku.sku_id) || {};
        // Ensure numeric values
        const sellingPrice = parseFloat(skuInfo.selling_price) || DEFAULT_SELLING_PRICES[sku.sku_code] || 0;
        const totalCost = parseFloat(sku.total_cost) || 0;
        const volume = parseFloat(sku.volume) || 100000;
        const margin = sellingPrice - totalCost;
        
        return {
          ...sku,
          selling_price: sellingPrice,
          total_cost: totalCost,
          margin: margin,
          volume: volume,
        };
      });
      
      // Apply overhead shock client-side if needed
      if (shockOverhead !== 0) {
        simulatedResults = simulatedResults.map(sku => {
          const overheadTotal = (sku.breakdown?.factory_overhead || 0) + 
                               (sku.breakdown?.selling_distribution || 0) + 
                               (sku.breakdown?.admin_overhead || 0);
          const newTotalCost = sku.total_cost + (overheadTotal * shockOverhead / 100);
          const newMargin = sku.selling_price - newTotalCost;
          return { ...sku, total_cost: newTotalCost, margin: newMargin };
        });
      }
      
      setResults(simulatedResults);
    } catch (err) {
      console.error('Simulation error:', err);
      setError('Simulation engine unavailable.');
    } finally {
      setLoading(false);
    }
  }, [pivots]);

  useEffect(() => {
    runSimulation();
  }, []);

  const handleShockChange = (type, value) => {
    setPivots(prev => ({ ...prev, [type]: value }));
  };

  const handleApplyScenario = (scenario) => {
    setPivots({ material: scenario.material, overhead: scenario.overhead });
    runSimulation(scenario.material, scenario.overhead);
  };

  const handleSaveScenario = () => {
    if (!scenarioName.trim()) return;
    const newScenario = {
      name: scenarioName,
      material: pivots.material,
      overhead: pivots.overhead,
    };
    setScenarios([...scenarios, newScenario]);
    setScenarioName('');
    setShowSaveDialog(false);
  };

  const portfolioImpact = useMemo(() => {
    const totalMargin = results.reduce((sum, s) => sum + (parseFloat(s.margin) || 0) * (parseFloat(s.volume) || 1), 0);
    const totalCost = results.reduce((sum, s) => sum + (parseFloat(s.total_cost) || 0) * (parseFloat(s.volume) || 1), 0);
    const totalRevenue = results.reduce((sum, s) => sum + (parseFloat(s.selling_price) || 0) * (parseFloat(s.volume) || 1), 0);
    return {
      totalMargin,
      totalCost,
      totalRevenue,
      portfolioMargin: totalRevenue ? (totalMargin / totalRevenue) * 100 : 0,
    };
  }, [results]);

  const criticalSkus = results.filter(s => (parseFloat(s.margin) || 0) < 0);
  const recommendations = useMemo(() => {
    if (criticalSkus.length === 0) return null;
    const skuNames = criticalSkus.map(s => s.sku_code).join(', ');
    return `Consider raising prices on ${skuNames} or renegotiating material contracts.`;
  }, [criticalSkus]);

  // ---------------------------------------------------------------------------
  // 1% EXPERT PDF EXPORT – BOARDROOM READY
  // ---------------------------------------------------------------------------
  const exportToPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(16, 185, 129); // Emerald
    doc.text('South Spring Suite', pageWidth / 2, 20, { align: 'center' });
    doc.setFontSize(14);
    doc.setTextColor(100, 116, 139);
    doc.text('Scenario Simulation Report', pageWidth / 2, 30, { align: 'center' });
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth / 2, 38, { align: 'center' });

    // Scenario Parameters
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.setFillColor(30, 41, 59);
    doc.rect(14, 48, pageWidth - 28, 25, 'F');
    doc.setTextColor(16, 185, 129);
    doc.text('Scenario Parameters', 20, 58);
    doc.setTextColor(200, 200, 200);
    doc.setFontSize(10);
    doc.text(`Material Shock: ${pivots.material > 0 ? '+' : ''}${pivots.material}%`, 20, 68);
    doc.text(`Overhead Shock: ${pivots.overhead > 0 ? '+' : ''}${pivots.overhead}%`, 100, 68);

    // Portfolio Summary
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.setFillColor(30, 41, 59);
    doc.rect(14, 80, pageWidth - 28, 30, 'F');
    doc.setTextColor(16, 185, 129);
    doc.text('Portfolio Impact Summary', 20, 90);
    doc.setTextColor(200, 200, 200);
    doc.setFontSize(10);
    doc.text(`Total Revenue: ${portfolioImpact.totalRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`, 20, 100);
    doc.text(`Total Cost: ${portfolioImpact.totalCost.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`, 100, 100);
    doc.text(`Net Profit: ${portfolioImpact.totalMargin.toLocaleString(undefined, { maximumFractionDigits: 0, signDisplay: 'always' })} ETB`, 20, 108);
    doc.text(`Portfolio Margin: ${portfolioImpact.portfolioMargin.toFixed(1)}%`, 100, 108);

    // SKU Results Table
    const tableData = results.map(sku => {
      const margin = parseFloat(sku.margin) || 0;
      const sellingPrice = parseFloat(sku.selling_price) || 0;
      const totalCost = parseFloat(sku.total_cost) || 0;
      const marginPercent = sellingPrice > 0 ? (margin / sellingPrice) * 100 : 0;
      return [
        sku.sku_code,
        sellingPrice.toFixed(2),
        totalCost.toFixed(4),
        margin.toFixed(4),
        marginPercent.toFixed(1) + '%',
      ];
    });

    autoTable(doc, {
      head: [['SKU', 'Selling Price', 'Simulated Cost', 'Profit/Bottle', 'Margin']],
      body: tableData,
      startY: 115,
      theme: 'grid',
      headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [30, 41, 59] },
      styles: { textColor: [200, 200, 200], fontSize: 9 },
    });

    // Recommendations (if any)
    if (recommendations) {
      const finalY = doc.lastAutoTable.finalY + 10;
      doc.setFontSize(11);
      doc.setTextColor(245, 158, 11);
      doc.text('Strategic Recommendation', 20, finalY);
      doc.setFontSize(9);
      doc.setTextColor(200, 200, 200);
      doc.text(recommendations, 20, finalY + 6, { maxWidth: pageWidth - 40 });
    }

    // Save PDF
    doc.save(`SouthSpring_Simulation_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  if (loading && results.length === 0) {
    return (
      <div className="min-h-screen bg-navy flex items-center justify-center">
        <RefreshCcw className="animate-spin text-blue-400 mr-3" size={24} />
        <span className="text-white/70 text-lg">Loading Strategic Simulator...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <GlassCard className="p-8">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="bg-blue-500/20 p-4 rounded-2xl border border-blue-500/30">
              <Wind className="text-blue-400" size={32} />
            </div>
            <div>
              <h1 className="text-3xl font-light text-white tracking-tight">Scenario Simulator</h1>
              <p className="text-white/50 text-sm uppercase tracking-wider mt-1">
                Stress Test Your Portfolio — See the Future Before It Happens
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="bg-white/5 border border-white/10 rounded-xl px-5 py-3">
              <span className="text-white/50 text-xs uppercase tracking-wider block">Portfolio Health</span>
              <span className={`text-2xl font-mono font-bold ${portfolioImpact.portfolioMargin >= 18 ? 'text-emerald-400' : portfolioImpact.portfolioMargin >= 12 ? 'text-amber-400' : 'text-rose-400'}`}>
                {portfolioImpact.portfolioMargin.toFixed(1)}%
              </span>
            </div>
            <button
              onClick={() => setShowSaveDialog(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition"
            >
              <Save size={16} /> Save Scenario
            </button>
          </div>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Sidebar: Controls & Saved Scenarios */}
        <div className="space-y-6">
          <GlassCard className="p-6">
            <h3 className="text-white font-medium mb-4 flex items-center gap-2">
              <Settings2 className="text-blue-400" size={18} />
              Shock Drivers
            </h3>
            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-white/70">Material Cost Shock</span>
                  <span className={`font-mono font-bold ${pivots.material > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {pivots.material > 0 ? '+' : ''}{pivots.material}%
                  </span>
                </div>
                <input
                  type="range"
                  min="-25"
                  max="100"
                  value={pivots.material}
                  onChange={(e) => handleShockChange('material', parseInt(e.target.value))}
                  className="w-full"
                />
                <p className="text-white/40 text-xs mt-1">PET resin, preforms, caps, labels</p>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-white/70">Overhead Shock</span>
                  <span className={`font-mono font-bold ${pivots.overhead > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {pivots.overhead > 0 ? '+' : ''}{pivots.overhead}%
                  </span>
                </div>
                <input
                  type="range"
                  min="-10"
                  max="50"
                  value={pivots.overhead}
                  onChange={(e) => handleShockChange('overhead', parseInt(e.target.value))}
                  className="w-full"
                />
                <p className="text-white/40 text-xs mt-1">Electricity, fuel, maintenance, admin</p>
              </div>
              <button
                onClick={() => runSimulation()}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition flex items-center justify-center gap-2"
              >
                <RefreshCcw size={16} className={loading ? 'animate-spin' : ''} />
                Run Simulation
              </button>
            </div>
          </GlassCard>

          <GlassCard className="p-6">
            <h3 className="text-white font-medium mb-4 flex items-center gap-2">
              <Save className="text-emerald-400" size={18} />
              Saved Scenarios
            </h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {scenarios.map((s, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 bg-white/5 rounded-lg hover:bg-white/10 cursor-pointer transition"
                  onClick={() => handleApplyScenario(s)}
                >
                  <span className="text-white text-sm">{s.name}</span>
                  <span className="text-white/40 text-xs">
                    M:{s.material > 0 ? '+' : ''}{s.material}% O:{s.overhead > 0 ? '+' : ''}{s.overhead}%
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="p-6 border-l-4 border-l-blue-500">
            <div className="flex items-start gap-3">
              <ShieldCheck className="text-blue-400 shrink-0" size={18} />
              <p className="text-white/70 text-sm leading-relaxed">
                <strong>Non‑Destructive</strong> — This simulation does not alter your official cost data. 
                All changes are temporary and for planning purposes only.
              </p>
            </div>
          </GlassCard>
        </div>

        {/* Right Column: Results & Insights */}
        <div className="lg:col-span-3 space-y-6">
          {/* Portfolio Impact Summary */}
          <GlassCard className="p-6">
            <h3 className="text-white font-medium mb-4">Portfolio Impact Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <span className="text-white/50 text-xs uppercase">Total Revenue</span>
                <p className="text-2xl font-mono font-bold text-white">
                  {portfolioImpact.totalRevenue.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                </p>
              </div>
              <div>
                <span className="text-white/50 text-xs uppercase">Total Cost</span>
                <p className="text-2xl font-mono font-bold text-white">
                  {portfolioImpact.totalCost.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
                </p>
              </div>
              <div>
                <span className="text-white/50 text-xs uppercase">Net Profit</span>
                <p className={`text-2xl font-mono font-bold ${portfolioImpact.totalMargin >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {portfolioImpact.totalMargin.toLocaleString(undefined, { maximumFractionDigits: 0, signDisplay: 'always' })} ETB
                </p>
              </div>
            </div>
          </GlassCard>

          {/* SKU Impact Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {results.map(sku => {
              const marginValue = parseFloat(sku.margin) || 0;
              const sellingPrice = parseFloat(sku.selling_price) || 0;
              const totalCost = parseFloat(sku.total_cost) || 0;
              const isLoss = marginValue < 0;
              const marginPercent = sellingPrice > 0 ? (marginValue / sellingPrice) * 100 : 0;
              
              return (
                <GlassCard key={sku.sku_id} className={`p-6 ${isLoss ? 'border-rose-500/30 bg-rose-500/5' : ''}`}>
                  <div className="flex justify-between items-start mb-4">
                    <h4 className="text-xl font-medium text-white">{sku.sku_code}</h4>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      isLoss ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'
                    }`}>
                      {marginPercent.toFixed(1)}% Margin
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-white/60 text-sm">Selling Price</span>
                      <span className="font-mono text-white">{sellingPrice.toFixed(2)} ETB</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/60 text-sm">Simulated Cost</span>
                      <span className="font-mono text-white">{totalCost.toFixed(4)} ETB</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-white/10">
                      <span className="text-white font-medium">Profit per Bottle</span>
                      <span className={`font-mono font-bold ${isLoss ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {marginValue.toFixed(4)} ETB
                      </span>
                    </div>
                  </div>
                  {isLoss && (
                    <div className="mt-4 p-2 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400 text-xs flex items-center gap-2">
                      <AlertTriangle size={14} /> Margin below break‑even
                    </div>
                  )}
                </GlassCard>
              );
            })}
          </div>

          {/* Strategic Recommendations */}
          {recommendations && (
            <GlassCard className="p-6 border-l-4 border-l-amber-500">
              <h3 className="text-white font-medium mb-2 flex items-center gap-2">
                <TrendingUp className="text-amber-400" size={18} />
                Strategic Recommendation
              </h3>
              <p className="text-white/80 text-sm leading-relaxed">{recommendations}</p>
            </GlassCard>
          )}

          {/* Export Button – NOW FULLY FUNCTIONAL */}
          <div className="flex justify-end">
            <button
              onClick={exportToPDF}
              className="flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-xl transition"
            >
              <FileDown size={16} />
              Export Scenario Report (PDF)
            </button>
          </div>
        </div>
      </div>

      {/* Save Scenario Dialog */}
      {showSaveDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
          <GlassCard className="w-full max-w-md p-6">
            <h3 className="text-white font-medium mb-4">Save Current Scenario</h3>
            <input
              type="text"
              placeholder="Scenario Name (e.g., 'Red Sea Crisis')"
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              className="w-full bg-navy border border-white/20 rounded-lg px-4 py-3 text-white mb-4"
              autoFocus
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowSaveDialog(false)}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveScenario}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition"
              >
                Save
              </button>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}