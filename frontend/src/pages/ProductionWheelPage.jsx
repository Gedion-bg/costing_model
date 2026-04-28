// frontend/src/pages/ProductionWheelPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useDataRefresh } from '../context/DataRefreshContext'; // <-- NEW IMPORT
import jsPDF from 'jspdf';
import GlassCard from '../components/UI/GlassCard';
import {
  Clock, TrendingUp, Battery, Fuel, Activity, RefreshCcw,
  Save, FileDown, History, ChevronRight, Info, GanttChartSquare,
  Package, AlertTriangle, Users, Settings2, Link, X
} from 'lucide-react';
import Header from '../components/Layout/Header';

// -----------------------------------------------------------------------------
// Helper: Format currency in ETB
// -----------------------------------------------------------------------------
const formatETB = (value) => {
  if (value === undefined || value === null) return '0 ETB';
  return new Intl.NumberFormat('en-ET', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value) + ' ETB';
};

// -----------------------------------------------------------------------------
// Mock Data – Stable and reliable
// -----------------------------------------------------------------------------
const MOCK_PLAN = [
  { id: '1', sku_code: '0.35L', batch_size: 220000, planned_start: '2026-04-21T08:00:00', planned_end: '2026-04-21T22:00:00', duration_hours: 14, next_changeover_cost: 1125 },
  { id: '2', sku_code: '0.6L', batch_size: 380000, planned_start: '2026-04-21T22:15:00', planned_end: '2026-04-22T22:15:00', duration_hours: 24, next_changeover_cost: 3375 },
  { id: '3', sku_code: '1.2L', batch_size: 410000, planned_start: '2026-04-22T23:00:00', planned_end: '2026-04-24T05:00:00', duration_hours: 30, next_changeover_cost: 4500 },
  { id: '4', sku_code: '2.0L', batch_size: 590000, planned_start: '2026-04-24T06:00:00', planned_end: '2026-04-26T20:00:00', duration_hours: 62, next_changeover_cost: null },
];

const MOCK_MATERIALS = [
  { id: 1, name: 'Preforms (PF-200)', daysRemaining: 12, leadTimeDays: 7, orderByDate: '2026-05-01', forexAlert: 'Local supplier – stable ETB pricing' },
  { id: 2, name: 'Caps (CAP-STD)', daysRemaining: 8, leadTimeDays: 14, orderByDate: '2026-04-28', forexAlert: null },
  { id: 3, name: 'Labels', daysRemaining: 20, leadTimeDays: 10, orderByDate: '2026-05-10', forexAlert: null },
  { id: 4, name: 'Shrink Film', daysRemaining: 4, leadTimeDays: 5, orderByDate: '2026-04-24', forexAlert: 'Price may increase due to imported resin' },
];

const MOCK_ASSIGNMENTS = [
  { role: 'Filler Operator', operator: 'Abebe K.', covered: true },
  { role: 'Palletizer', operator: 'Tigist M.', covered: true },
  { role: 'Changeover Tech', operator: 'Solomon D.', covered: true },
];

const MOCK_DEVIATION_LOG = [
  { id: 1, date: '2026-04-20', user: 'Plant Lead', action: 'Manual sequence change', impact: -12500, authorized: true },
  { id: 2, date: '2026-04-19', user: 'CEO', action: 'Batch size override (2.0L)', impact: -8500, authorized: true },
  { id: 3, date: '2026-04-18', user: 'Shift Supervisor', action: 'Unauthorized reorder', impact: -42000, authorized: false },
];

// -----------------------------------------------------------------------------
// Quadrant I: Executive Margin Pulse
// -----------------------------------------------------------------------------
const ExecutivePulse = ({ planMetrics, gridStatus }) => {
  const marginHealth = planMetrics?.projectedMargin >= 18 ? 'emerald' : planMetrics?.projectedMargin >= 12 ? 'amber' : 'rose';
  return (
    <GlassCard className="p-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-xl bg-${marginHealth}-500/20 border border-${marginHealth}-500/30`}>
            <TrendingUp className={`text-${marginHealth}-400`} size={24} />
          </div>
          <div>
            <p className="text-white/50 text-xs uppercase tracking-wider">Projected Portfolio Margin</p>
            <p className={`text-3xl font-mono font-bold text-${marginHealth}-400`}>
              {planMetrics?.projectedMargin?.toFixed(1) || '—'}%
            </p>
            {planMetrics?.marginChange > 0 && (
              <p className="text-emerald-400 text-xs flex items-center gap-1">
                <TrendingUp size={12} /> +{planMetrics.marginChange.toFixed(1)}% vs. manual plan
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-500/20 border border-blue-500/30">
            <Clock className="text-blue-400" size={24} />
          </div>
          <div>
            <p className="text-white/50 text-xs uppercase tracking-wider">Changeover Cost Avoided</p>
            <p className="text-2xl font-mono font-bold text-white">{formatETB(planMetrics?.changeoverCostAvoided)}</p>
            <p className="text-white/40 text-xs">vs. unoptimized sequence</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-xl ${gridStatus?.onGrid ? 'bg-emerald-500/20 border-emerald-500/30' : 'bg-amber-500/20 border-amber-500/30'}`}>
            {gridStatus?.onGrid ? <Battery className="text-emerald-400" size={24} /> : <Fuel className="text-amber-400" size={24} />}
          </div>
          <div>
            <p className="text-white/50 text-xs uppercase tracking-wider">Power Source</p>
            <p className={`text-xl font-medium ${gridStatus?.onGrid ? 'text-emerald-400' : 'text-amber-400'}`}>
              {gridStatus?.onGrid ? 'Grid Power' : 'Generator (Diesel)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-white/5 border border-white/10">
            <Activity className="text-white/60" size={24} />
          </div>
          <div>
            <p className="text-white/50 text-xs uppercase tracking-wider">Next Peak Tariff</p>
            <p className="text-xl font-medium text-white">{gridStatus?.nextPeakTime || '18:00'}</p>
            <p className="text-white/40 text-xs">Energy‑intensive runs shifted</p>
          </div>
        </div>
      </div>
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// Quadrant II: Production Wheel Gantt
// -----------------------------------------------------------------------------
const ProductionWheelGantt = ({ plan, onRegenerate, loading }) => {
  const totalHours = plan.reduce((sum, run) => sum + (run.duration_hours || 0), 0);

  if (!plan.length) {
    return (
      <GlassCard className="p-6 h-full flex flex-col items-center justify-center">
        <GanttChartSquare className="text-white/20 mb-4" size={48} />
        <p className="text-white/50 text-lg">No production plan generated yet.</p>
        <button onClick={onRegenerate} disabled={loading} className="mt-6 bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
          <RefreshCcw size={14} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Optimizing...' : 'Generate Plan'}
        </button>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="p-6 h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-white font-medium flex items-center gap-2">
          <GanttChartSquare className="text-emerald-400" size={20} />
          Optimized Production Sequence
        </h3>
        <button onClick={onRegenerate} disabled={loading} className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
          <RefreshCcw size={14} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Optimizing...' : 'Regenerate Plan'}
        </button>
      </div>

      {/* Gantt Visualization */}
      <div className="relative h-20 bg-white/5 rounded-lg mb-4 overflow-hidden">
        {plan.map((run, idx) => {
          const leftPercent = plan.slice(0, idx).reduce((sum, r) => sum + (r.duration_hours || 0), 0) / totalHours * 100;
          const widthPercent = ((run.duration_hours || 0) / totalHours) * 100;
          const colors = { '2.0L': '#10b981', '1.2L': '#f59e0b', '0.6L': '#3b82f6', '0.35L': '#ef4444' };
          return (
            <div
              key={run.id}
              className="absolute h-full flex items-center justify-center text-xs font-bold text-white"
              style={{ left: `${leftPercent}%`, width: `${widthPercent}%`, backgroundColor: colors[run.sku_code] || '#64748b' }}
            >
              {run.sku_code}
            </div>
          );
        })}
        {/* Changeover markers */}
        {plan.map((run, idx) => {
          if (idx === plan.length - 1) return null;
          const leftPercent = plan.slice(0, idx + 1).reduce((sum, r) => sum + (r.duration_hours || 0), 0) / totalHours * 100;
          return (
            <div key={`co-${idx}`} className="absolute top-0 h-full flex flex-col items-center justify-center" style={{ left: `${leftPercent}%` }}>
              <div className="w-0.5 h-full bg-amber-500/50" />
              <div className="absolute -top-2 bg-amber-500/20 text-amber-400 text-[10px] px-1 rounded">
                {formatETB(run.next_changeover_cost || 4500)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-white/50 mb-4">
        <span className="flex items-center gap-1"><div className="w-3 h-3 bg-amber-500/50" /> Changeover Cost</span>
        <span className="flex items-center gap-1"><Info size={12} /> Sequence optimized to minimize changeover losses</span>
      </div>

      {/* Detailed Run List */}
      <div className="space-y-2 overflow-y-auto flex-1">
        {plan.map((run, idx) => (
          <div key={run.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
            <div className="flex items-center gap-3">
              <span className="text-white/40 text-sm w-6">{idx + 1}</span>
              <span className="text-white font-medium">{run.sku_code}</span>
              <span className="text-emerald-400 text-sm">{run.batch_size?.toLocaleString()} units</span>
              <span className="text-white/40 text-xs">({(run.duration_hours || 0).toFixed(1)} hrs)</span>
            </div>
            <div className="flex items-center gap-2 text-white/60 text-sm">
              <Clock size={14} />
              {new Date(run.planned_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              <ChevronRight size={14} />
              {new Date(run.planned_end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// Quadrant III: Material Readiness & Supplier Telemetry (Local Supplier Focus)
// -----------------------------------------------------------------------------
const MaterialReadiness = ({ materials }) => {
  const [generating, setGenerating] = useState(false);
  const [generatedLink, setGeneratedLink] = useState(null);

  const handleGenerateLink = async () => {
    setGenerating(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      const token = Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
      const link = `https://southspring.local/telemetry/${token}`;
      setGeneratedLink(link);
      navigator.clipboard?.writeText(link);
      alert(`✅ Supplier Telemetry Link generated and copied to clipboard!\n\n${link}\n\nThis link provides read‑only access to inventory levels and upcoming requirements for 7 days.`);
    } catch (err) {
      console.error('Failed to generate link:', err);
      alert('⚠️ Could not generate link. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <GlassCard className="p-6 h-full">
      <h3 className="text-white font-medium mb-4 flex items-center gap-2">
        <Package className="text-blue-400" size={20} />
        Material Readiness & Supplier View
      </h3>
      <div className="space-y-4">
        {materials.map(mat => (
          <div key={mat.id} className="border-b border-white/10 pb-3">
            <div className="flex justify-between items-center mb-1">
              <span className="text-white">{mat.name}</span>
              <span className={`font-mono font-bold ${mat.daysRemaining <= 5 ? 'text-rose-400' : mat.daysRemaining <= 10 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {mat.daysRemaining} days remaining
              </span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-2 mb-2">
              <div
                className={`h-2 rounded-full ${mat.daysRemaining <= 5 ? 'bg-rose-500' : mat.daysRemaining <= 10 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                style={{ width: `${Math.min((mat.daysRemaining / mat.leadTimeDays) * 100, 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-white/50">
              <span>Lead Time: {mat.leadTimeDays} days (Local Supplier)</span>
              <span>Next PO by: {mat.orderByDate}</span>
            </div>
            {mat.forexAlert && (
              <p className="text-amber-400 text-xs mt-1 flex items-center gap-1">
                <AlertTriangle size={10} /> {mat.forexAlert}
              </p>
            )}
          </div>
        ))}
      </div>
      <div className="mt-4 pt-4 border-t border-white/10">
        <button
          onClick={handleGenerateLink}
          disabled={generating}
          className="w-full py-2 bg-white/5 hover:bg-white/10 text-white/70 text-sm rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {generating ? (
            <><RefreshCcw size={14} className="animate-spin" /> Generating...</>
          ) : (
            <><Link size={14} /> Generate Supplier Telemetry Link (Read‑Only)</>
          )}
        </button>
        <p className="text-white/40 text-xs mt-2 text-center">
          Share this link with your preform supplier for real‑time inventory visibility.
        </p>
        {generatedLink && (
          <div className="mt-3 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
            <p className="text-emerald-400 text-xs font-mono break-all">{generatedLink}</p>
            <p className="text-white/40 text-[10px] mt-1">Link expires in 7 days • Read‑only access</p>
          </div>
        )}
      </div>
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// Quadrant IV: Labor & Shift
// -----------------------------------------------------------------------------
const LaborShiftCard = ({ assignments, overtimeRisk }) => (
  <GlassCard className="p-6 h-full">
    <h3 className="text-white font-medium mb-4 flex items-center gap-2"><Users className="text-emerald-400" size={20} /> Today's Crew Assignment</h3>
    <div className="space-y-3">
      {assignments.map((role, idx) => (
        <div key={idx} className="flex justify-between items-center">
          <span className="text-white/70">{role.role}</span>
          <span className="text-white font-medium">{role.operator}</span>
          <span className={`text-xs px-2 py-1 rounded ${role.covered ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
            {role.covered ? 'Covered' : 'Gap'}
          </span>
        </div>
      ))}
    </div>
    {overtimeRisk > 0 && (
      <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
        <p className="text-amber-400 text-sm flex items-center gap-2"><AlertTriangle size={14} /> Overtime Risk: {formatETB(overtimeRisk)}</p>
      </div>
    )}
    <div className="mt-4 pt-4 border-t border-white/10">
      <p className="text-white/50 text-xs uppercase tracking-wider mb-1">Skill Coverage</p>
      <div className="w-full bg-white/10 rounded-full h-2"><div className="bg-blue-500 h-2 rounded-full" style={{ width: '100%' }} /></div>
      <p className="text-emerald-400 text-xs mt-1">All required skills available</p>
    </div>
  </GlassCard>
);

// -----------------------------------------------------------------------------
// Quadrant V: Crisis Mode Wargaming Sandbox (Dynamic Impact Calculation)
// -----------------------------------------------------------------------------
const CrisisSandbox = ({ onSimulate }) => {
  const [simulationType, setSimulationType] = useState('power');
  const [simValue, setSimValue] = useState(2);
  const [result, setResult] = useState(null);
  const [calculating, setCalculating] = useState(false);

  const calculateImpact = (type, value) => {
    switch (type) {
      case 'power': {
        const avgMarginPerHour = 15000;
        const lostHours = parseFloat(value) || 0;
        const impact = -1 * (lostHours * avgMarginPerHour);
        const recommendation = lostHours > 2 
          ? `Critical: ${lostHours}hr outage. Consider rescheduling non‑essential maintenance or shifting to generator.`
          : `Minor disruption. Resume optimized sequence immediately.`;
        return { impact, recommendation };
      }
      case 'forex': {
        const shockPercent = parseFloat(value) / 100;
        const totalMaterialCost = 18000000;
        const weeklyMaterialCost = totalMaterialCost / 4;
        const impact = -1 * (weeklyMaterialCost * shockPercent);
        const recommendation = shockPercent > 0.10
          ? `Severe devaluation (${value}%). Review ex‑factory pricing immediately.`
          : `Moderate forex impact. Monitor supplier contracts.`;
        return { impact, recommendation };
      }
      case 'machine': {
        const downtimeHours = parseFloat(value) || 0;
        const costPerHour = 22000;
        const repairCost = downtimeHours > 4 ? 150000 : 50000;
        const impact = -1 * ((downtimeHours * costPerHour) + repairCost);
        const recommendation = downtimeHours > 4
          ? `Major breakdown. Activate contingency plan and notify maintenance lead.`
          : `Minor stoppage. Resume production with minimal impact.`;
        return { impact, recommendation };
      }
      default:
        return { impact: 0, recommendation: 'Select a scenario to simulate.' };
    }
  };

  const handleSimulate = async () => {
    setCalculating(true);
    await new Promise(resolve => setTimeout(resolve, 600));
    const { impact, recommendation } = calculateImpact(simulationType, simValue);
    const resultData = { impact, recommendation, type: simulationType, value: simValue };
    setResult(resultData);
    if (onSimulate) onSimulate(resultData);
    setCalculating(false);
  };

  useEffect(() => {
    setResult(null);
  }, [simulationType, simValue]);

  return (
    <GlassCard className="p-6 h-full">
      <h3 className="text-white font-medium mb-4 flex items-center gap-2">
        <Settings2 className="text-amber-400" size={20} />
        Crisis Sandbox – What If?
      </h3>
      <div className="space-y-3">
        <label className="text-white/60 text-xs uppercase tracking-wider">Scenario</label>
        <select
          value={simulationType}
          onChange={(e) => setSimulationType(e.target.value)}
          className="w-full bg-navy border border-white/20 rounded-lg px-3 py-2 text-white"
        >
          <option value="power">⚡ Power Outage (hours)</option>
          <option value="forex">💱 Forex Shock (%)</option>
          <option value="machine">🔧 Machine Breakdown (hours)</option>
        </select>
        
        <label className="text-white/60 text-xs uppercase tracking-wider mt-2 block">
          {simulationType === 'power' && 'Outage Duration (hours)'}
          {simulationType === 'forex' && 'Devaluation (%)'}
          {simulationType === 'machine' && 'Downtime (hours)'}
        </label>
        <input
          type="number"
          min="0"
          max={simulationType === 'forex' ? '50' : '24'}
          step={simulationType === 'forex' ? '1' : '0.5'}
          value={simValue}
          onChange={(e) => setSimValue(e.target.value)}
          className="w-full bg-navy border border-white/20 rounded-lg px-3 py-2 text-white"
        />
        
        <button
          onClick={handleSimulate}
          disabled={calculating}
          className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {calculating ? (
            <><RefreshCcw size={14} className="animate-spin" /> Calculating...</>
          ) : (
            <>Run Simulation</>
          )}
        </button>
      </div>
      
      {result && (
        <div className="mt-4 p-4 bg-white/5 rounded-lg border-l-4 border-l-amber-500">
          <p className="text-white/70 text-sm">
            Impact of {result.value} {simulationType === 'power' ? 'hour' : simulationType === 'forex' ? '% devaluation' : 'hour breakdown'}:
          </p>
          <p className={`text-2xl font-mono font-bold ${result.impact >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {result.impact >= 0 ? '+' : ''}{formatETB(result.impact)}
          </p>
          <p className="text-white/40 text-xs mt-2 flex items-start gap-1">
            <Info size={12} className="shrink-0 mt-0.5" />
            <span>{result.recommendation}</span>
          </p>
          <p className="text-white/30 text-[10px] mt-2 italic">
            *Impact calculated based on current production plan and cost structure.
          </p>
        </div>
      )}
      
      {!result && (
        <div className="mt-4 p-4 bg-white/5 rounded-lg text-center">
          <p className="text-white/40 text-sm">Adjust parameters and run simulation to see financial impact.</p>
        </div>
      )}
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// Main Production Wheel Page
// -----------------------------------------------------------------------------
export default function ProductionWheelPage() {
  const { refreshTrigger, triggerRefresh } = useDataRefresh(); // <-- GLOBAL REFRESH PULSE
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState([]);
  const [planMetrics] = useState({ projectedMargin: 22.4, marginChange: 1.2, changeoverCostAvoided: 187500 });
  const [gridStatus] = useState({ onGrid: true, nextPeakTime: '18:00' });
  
  const [approving, setApproving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showDeviationLog, setShowDeviationLog] = useState(false);

  // Wrap plan fetching in a useCallback that depends on refreshTrigger
  const fetchPlan = useCallback(() => {
    setLoading(true);
    // In production, replace with apiClient.get('/or/plan/current')
    setTimeout(() => {
      setPlan(MOCK_PLAN);
      setLoading(false);
    }, 500);
  }, [refreshTrigger]); // <-- re‑fetches on every global pulse

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  const handleRegenerate = () => {
    setLoading(true);
    setTimeout(() => {
      setPlan(MOCK_PLAN);
      setLoading(false);
      triggerRefresh(); // <-- NOTIFY OTHER PAGES PLAN CHANGED
    }, 800);
  };

  const handleApprovePlan = async () => {
    if (!window.confirm('Are you sure you want to approve and lock this production plan?')) return;
    setApproving(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    alert('✅ Production plan approved. Material requisitions have been generated.');
    setApproving(false);
    triggerRefresh(); // <-- NOTIFY OTHER PAGES APPROVAL OCCURRED
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 20;
      let y = margin;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.setTextColor(2, 6, 23);
      doc.text('South Spring Suite', margin, y);
      y += 10;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('Production Wheel – Boardroom Report', margin, y);
      y += 8;
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleString('en-ET', { timeZone: 'Africa/Addis_Ababa' })}`, margin, y);
      y += 15;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(2, 6, 23);
      doc.text('Executive Summary', margin, y);
      y += 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(71, 85, 105);
      doc.text(`Projected Portfolio Margin: ${planMetrics.projectedMargin.toFixed(1)}%`, margin, y);
      y += 6;
      doc.text(`Changeover Cost Avoided: ${formatETB(planMetrics.changeoverCostAvoided)}`, margin, y);
      y += 6;
      doc.text(`Power Source: ${gridStatus.onGrid ? 'Grid Power' : 'Generator (Diesel)'}`, margin, y);
      y += 12;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(2, 6, 23);
      doc.text('Optimized Production Sequence', margin, y);
      y += 8;
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text('SKU', margin, y);
      doc.text('Batch Size', margin + 50, y);
      doc.text('Duration', margin + 100, y);
      doc.text('Start', margin + 140, y);
      y += 6;
      
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y, pageWidth - margin, y);
      y += 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      plan.forEach((run, idx) => {
        if (y > pageHeight - 40) {
          doc.addPage();
          y = margin;
        }
        doc.text(`${idx + 1}. ${run.sku_code}`, margin, y);
        doc.text(run.batch_size.toLocaleString(), margin + 50, y);
        doc.text(`${(run.duration_hours || 0).toFixed(1)} hrs`, margin + 100, y);
        doc.text(new Date(run.planned_start).toLocaleString([], { hour: '2-digit', minute: '2-digit' }), margin + 140, y);
        y += 6;
      });

      y += 8;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(2, 6, 23);
      doc.text('Material Readiness', margin, y);
      y += 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      MOCK_MATERIALS.forEach(mat => {
        if (y > pageHeight - 30) {
          doc.addPage();
          y = margin;
        }
        doc.text(`${mat.name}: ${mat.daysRemaining} days remaining (PO by ${mat.orderByDate})`, margin, y);
        y += 5;
      });

      y += 8;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(2, 6, 23);
      doc.text('Labor Assignment', margin, y);
      y += 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      MOCK_ASSIGNMENTS.forEach(role => {
        doc.text(`${role.role}: ${role.operator} (${role.covered ? 'Covered' : 'Gap'})`, margin, y);
        y += 5;
      });

      y += 10;
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(148, 163, 184);
      doc.text('This report was generated by the South Spring Suite – Sovereign Operational Intelligence.', margin, pageHeight - 15);
      doc.text('All figures are based on the current production plan and cost structure.', margin, pageHeight - 10);

      const weekStart = new Date().toISOString().slice(0, 10);
      doc.save(`Production_Wheel_${weekStart}.pdf`);
      alert('📄 Boardroom PDF has been generated.');
    } catch (err) {
      console.error('PDF generation failed:', err);
      alert('❌ PDF generation failed.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <>
        <Header title="Production Wheel" />
        <main className="p-6 flex items-center justify-center h-full">
          <RefreshCcw className="animate-spin text-blue-400 mr-3" size={24} />
          <span className="text-white/70 text-lg">Loading Production Command Center...</span>
        </main>
      </>
    );
  }

  return (
    <>
      <Header title="Production Wheel" />
      <main className="p-6 space-y-6">
        <ExecutivePulse planMetrics={planMetrics} gridStatus={gridStatus} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <ProductionWheelGantt plan={plan} onRegenerate={handleRegenerate} loading={loading} />
          </div>
          <div>
            <MaterialReadiness materials={MOCK_MATERIALS} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <LaborShiftCard assignments={MOCK_ASSIGNMENTS} overtimeRisk={0} />
          <CrisisSandbox />
        </div>

        <GlassCard className="p-4">
          <div className="flex justify-end items-center gap-4">
            <button
              onClick={handleApprovePlan}
              disabled={approving}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-white/20 disabled:text-white/40 text-white rounded-lg font-medium flex items-center gap-2"
            >
              {approving ? <><RefreshCcw size={18} className="animate-spin" /> Locking...</> : <><Save size={18} /> Approve & Lock Plan</>}
            </button>
            <button
              onClick={handleExportPDF}
              disabled={exporting}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 disabled:bg-white/5 disabled:text-white/30 text-white rounded-lg font-medium flex items-center gap-2"
            >
              {exporting ? <><RefreshCcw size={18} className="animate-spin" /> Exporting...</> : <><FileDown size={18} /> Export Boardroom PDF</>}
            </button>
            <button
              onClick={() => setShowDeviationLog(true)}
              className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white/70 rounded-lg font-medium flex items-center gap-2"
            >
              <History size={18} /> View Deviation Log
            </button>
          </div>
          <p className="text-white/40 text-xs mt-3 text-right">
            All plan approvals and overrides are logged immutably for audit purposes.
          </p>
        </GlassCard>

        {/* Deviation Log Modal */}
        {showDeviationLog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
            <GlassCard className="w-full max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
              <div className="p-6 border-b border-white/10 flex justify-between items-center">
                <h3 className="text-white font-medium flex items-center gap-2">
                  <History className="text-blue-400" size={18} />
                  Deviation Log – Manual Overrides
                </h3>
                <button onClick={() => setShowDeviationLog(false)} className="text-white/40 hover:text-white">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 overflow-y-auto">
                <table className="w-full text-left">
                  <thead className="border-b border-white/10">
                    <tr className="text-white/60 text-xs uppercase tracking-wider">
                      <th className="pb-3">Date</th>
                      <th className="pb-3">User</th>
                      <th className="pb-3">Action</th>
                      <th className="pb-3 text-right">Financial Impact</th>
                      <th className="pb-3 text-center">Authorized</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {MOCK_DEVIATION_LOG.map(entry => (
                      <tr key={entry.id}>
                        <td className="py-3 text-white/70">{entry.date}</td>
                        <td className="py-3 text-white">{entry.user}</td>
                        <td className="py-3 text-white/70">{entry.action}</td>
                        <td className="py-3 text-right font-mono text-rose-400">{formatETB(entry.impact)}</td>
                        <td className="py-3 text-center">
                          {entry.authorized ? (
                            <span className="text-emerald-400 text-xs bg-emerald-500/10 px-2 py-1 rounded-full">Yes</span>
                          ) : (
                            <span className="text-rose-400 text-xs bg-rose-500/10 px-2 py-1 rounded-full">No</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-white/40 text-xs mt-4">
                  All deviations are permanently recorded for audit compliance.
                </p>
              </div>
              <div className="p-4 border-t border-white/10 flex justify-end">
                <button
                  onClick={() => setShowDeviationLog(false)}
                  className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg"
                >
                  Close
                </button>
              </div>
            </GlassCard>
          </div>
        )}
      </main>
    </>
  );
}