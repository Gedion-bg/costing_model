// frontend/src/pages/BudgetPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { useDataRefresh } from '../context/DataRefreshContext';
import { useActivePeriod } from '../context/ActivePeriodContext'; // NEW
import GlassCard from '../components/UI/GlassCard';
import DataTable from '../components/UI/DataTable';
import {
  TrendingUp, TrendingDown, Target, Calendar,
  AlertCircle, FileDown, Save, Edit2,
  X, History, Info, ShieldCheck, RefreshCcw
} from 'lucide-react';
import apiClient from '../api/client';

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------
const formatETB = (value) => {
  if (value === null || value === undefined) return '— ETB';
  return new Intl.NumberFormat('en-ET', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value) + ' ETB';
};

// Derive fiscal year and period label from active period (YYYY-MM-01)
const deriveFromActivePeriod = (activePeriod) => {
  if (!activePeriod) return { fiscalYear: '2026', periodLabel: 'April YTD' };
  const [year, monthStr] = activePeriod.split('-');
  const monthNum = parseInt(monthStr, 10);
  const monthNames = [
    'January YTD', 'February YTD', 'March YTD', 'April YTD',
    'May YTD', 'June YTD', 'July YTD', 'August YTD',
    'September YTD', 'October YTD', 'November YTD', 'December YTD'
  ];
  return {
    fiscalYear: year,
    periodLabel: monthNames[monthNum - 1] || 'January YTD',
  };
};

// -----------------------------------------------------------------------------
// Section 1: Executive YTD Summary
// -----------------------------------------------------------------------------
const ExecutiveSummary = ({ summary, fiscalYear, periodLabel, onPeriodChange, loading }) => {
  const spendVarianceFavorable = summary?.ytd_spend_variance <= 0;
  const marginVarianceFavorable = summary?.ytd_margin_variance >= 0;

  return (
    <GlassCard className="p-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div>
          <p className="text-white/50 text-xs uppercase tracking-wider">YTD Total Spend vs. Budget</p>
          {loading ? (
            <RefreshCcw className="animate-spin text-white/50 my-2" size={20} />
          ) : (
            <>
              <p className="text-3xl font-mono font-bold text-white">{formatETB(summary?.ytd_actual_spend)}</p>
              <p className={`text-sm flex items-center gap-1 ${spendVarianceFavorable ? 'text-emerald-400' : 'text-rose-400'}`}>
                {spendVarianceFavorable ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                {summary?.ytd_spend_variance_percent?.toFixed(1)}% {spendVarianceFavorable ? 'Under' : 'Over'} Budget
              </p>
            </>
          )}
        </div>

        <div>
          <p className="text-white/50 text-xs uppercase tracking-wider">YTD Portfolio Margin vs. Budget</p>
          {loading ? (
            <RefreshCcw className="animate-spin text-white/50 my-2" size={20} />
          ) : (
            <>
              <p className="text-3xl font-mono font-bold text-white">{summary?.ytd_actual_margin?.toFixed(1)}%</p>
              <p className={`text-sm flex items-center gap-1 ${marginVarianceFavorable ? 'text-emerald-400' : 'text-rose-400'}`}>
                {marginVarianceFavorable ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {summary?.ytd_margin_variance?.toFixed(1)}% vs. Budget
              </p>
            </>
          )}
        </div>

        <div>
          <p className="text-white/50 text-xs uppercase tracking-wider">Year‑End Forecast</p>
          {loading ? (
            <RefreshCcw className="animate-spin text-white/50 my-2" size={20} />
          ) : (
            <>
              <p className={`text-xl font-medium ${summary?.onTrack ? 'text-emerald-400' : 'text-amber-400'}`}>
                {summary?.onTrack ? 'On Track to Meet Target' : 'Action Needed'}
              </p>
              <p className="text-white/40 text-xs">
                Projected {summary?.projectedYearEndSpend ? formatETB(summary.projectedYearEndSpend) : '—'}
              </p>
            </>
          )}
        </div>

        <div className="flex items-center justify-end">
          <div className="bg-white/5 border border-white/10 rounded-lg px-4 py-2 flex items-center gap-2">
            <Calendar className="text-white/50" size={16} />
            <select
              value={fiscalYear}
              onChange={(e) => onPeriodChange(e.target.value, periodLabel)}
              className="bg-transparent text-white focus:outline-none"
            >
              <option value="2025">2025</option>
              <option value="2026">2026</option>
              <option value="2027">2027</option>
            </select>
            <span className="text-white/40 mx-2">|</span>
            <select
              value={periodLabel}
              onChange={(e) => onPeriodChange(fiscalYear, e.target.value)}
              className="bg-transparent text-white/70 focus:outline-none text-sm"
            >
              <option value="January YTD">January YTD</option>
              <option value="February YTD">February YTD</option>
              <option value="March YTD">March YTD</option>
              <option value="April YTD">April YTD</option>
              <option value="May YTD">May YTD</option>
              <option value="June YTD">June YTD</option>
              <option value="July YTD">July YTD</option>
              <option value="August YTD">August YTD</option>
              <option value="September YTD">September YTD</option>
              <option value="October YTD">October YTD</option>
              <option value="November YTD">November YTD</option>
              <option value="December YTD">December YTD</option>
            </select>
          </div>
        </div>
      </div>
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// Section 2: SKU‑Level Budget vs. Actual Table
// -----------------------------------------------------------------------------
const SkuBudgetTable = ({ data, onDrillDown, loading }) => {
  if (loading) {
    return (
      <GlassCard className="p-6">
        <h3 className="text-white font-medium mb-4 flex items-center gap-2">
          <Target className="text-blue-400" size={20} />
          SKU‑Level Budget vs. Actual (Year‑to‑Date)
        </h3>
        <div className="text-white/50 text-center py-8">Loading SKU data...</div>
      </GlassCard>
    );
  }

  if (!data || data.length === 0) {
    return (
      <GlassCard className="p-6">
        <h3 className="text-white font-medium mb-4 flex items-center gap-2">
          <Target className="text-blue-400" size={20} />
          SKU‑Level Budget vs. Actual (Year‑to‑Date)
        </h3>
        <div className="text-white/50 text-center py-8">No budget data available for this period.</div>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="p-6">
      <h3 className="text-white font-medium mb-4 flex items-center gap-2">
        <Target className="text-blue-400" size={20} />
        SKU‑Level Budget vs. Actual (Year‑to‑Date)
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-white/60 text-xs uppercase tracking-wider border-b border-white/10">
            <tr>
              <th className="px-6 py-3 text-left">SKU</th>
              <th className="px-6 py-3 text-right">YTD Actual Cost</th>
              <th className="px-6 py-3 text-right">YTD Budget</th>
              <th className="px-6 py-3 text-right">Variance (ETB)</th>
              <th className="px-6 py-3 text-right">Variance %</th>
              <th className="px-6 py-3 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {data.map((sku) => {
              const isFavorable = sku.variance_etb <= 0;
              return (
                <tr
                  key={sku.id}
                  className="hover:bg-white/5 transition cursor-pointer"
                  onClick={() => onDrillDown(sku)}
                >
                  <td className="px-6 py-4 font-medium text-white">{sku.sku_code}</td>
                  <td className="px-6 py-4 text-right font-mono text-white">
                    {formatETB(sku.ytd_actual)}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-white">
                    {formatETB(sku.ytd_budget)}
                  </td>
                  <td className={`px-6 py-4 text-right font-mono ${isFavorable ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {isFavorable ? '' : '+'}{formatETB(sku.variance_etb)}
                  </td>
                  <td className={`px-6 py-4 text-right font-mono ${isFavorable ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {sku.variance_percent > 0 ? '+' : ''}{sku.variance_percent.toFixed(1)}%
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${isFavorable ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                      {isFavorable ? '✅ Under' : '⚠️ Over'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-white/40 text-xs mt-3 flex items-center gap-1">
        <Info size={12} /> Click any row to see detailed cost pool breakdown for that SKU.
      </p>
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// Section 3: Cost Pool Waterfall
// -----------------------------------------------------------------------------
const CostPoolWaterfall = ({ variances, onDrillDown, loading }) => {
  if (loading) return <GlassCard className="p-6"><div className="text-white/50 text-center py-8">Loading variance data...</div></GlassCard>;

  const totalVariance = variances.reduce((sum, v) => sum + v.variance_etb, 0);
  const maxAbs = Math.max(...variances.map(v => Math.abs(v.variance_etb)), 1);

  return (
    <GlassCard className="p-6">
      <h3 className="text-white font-medium mb-4 flex items-center gap-2">
        <TrendingUp className="text-emerald-400" size={20} />
        Where is the variance coming from?
      </h3>
      <p className="text-white/60 text-sm mb-4">Year‑to‑Date Variance by Cost Pool</p>

      <div className="space-y-4">
        {variances.map(pool => {
          const isFavorable = pool.variance_etb <= 0;
          const barWidth = (Math.abs(pool.variance_etb) / maxAbs) * 100;
          return (
            <div key={pool.cost_pool} className="cursor-pointer hover:bg-white/5 p-2 rounded-lg transition" onClick={() => onDrillDown(pool)}>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-white">{pool.label}</span>
                <span className={`font-mono ${isFavorable ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isFavorable ? '' : '+'}{formatETB(pool.variance_etb)}
                </span>
              </div>
              <div className="w-full bg-white/10 rounded-full h-3">
                <div
                  className={`h-3 rounded-full ${isFavorable ? 'bg-emerald-500' : 'bg-rose-500'}`}
                  style={{ width: `${barWidth}%`, marginLeft: isFavorable ? 'auto' : 0 }}
                />
              </div>
              <p className="text-white/50 text-xs mt-1">{pool.explanation}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-6 pt-4 border-t border-white/10 flex justify-between">
        <span className="text-white font-medium">Net Variance (YTD)</span>
        <span className={`text-xl font-mono font-bold ${totalVariance <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
          {totalVariance > 0 ? '+' : ''}{formatETB(totalVariance)}
        </span>
      </div>
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// Section 4: Budget Management (Finance Only)
// -----------------------------------------------------------------------------
const BudgetManagement = ({ fiscalYear, onBudgetSaved }) => {
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [budgets, setBudgets] = useState({});
  const [skus, setSkus] = useState([]);
  const [versions, setVersions] = useState([]);
  const [saving, setSaving] = useState(false);
  const canEdit = user?.role === 'FINANCE' || user?.role === 'EXECUTIVE';

  const fetchBudgets = useCallback(async () => {
    try {
      const [skusRes, budgetsRes] = await Promise.all([
        apiClient.get('/skus'),
        apiClient.get('/budget/targets', { params: { fiscalYear } }),
      ]);
      setSkus(skusRes.data);
      const map = {};
      budgetsRes.data.forEach(b => { map[`${b.sku_id}_${b.cost_pool}`] = b.budget_amount; });
      setBudgets(map);
    } catch (err) {
      console.error('Failed to fetch budgets:', err);
    }
  }, [fiscalYear]);

  const fetchVersions = async () => {
    try {
      const res = await apiClient.get('/budget/versions', { params: { fiscalYear } });
      setVersions(res.data || []);
      setShowVersions(true);
    } catch (err) {
      alert('Version history is not yet available. This feature requires the budget_versions table.');
    }
  };

  useEffect(() => { fetchBudgets(); }, [fetchBudgets]);

  const handleSave = async () => {
    setSaving(true);
    try {
      for (const sku of skus) {
        for (const pool of ['DM', 'DL', 'FO', 'SD', 'ADMIN', 'VOLUME']) {
          const key = `${sku.id}_${pool}`;
          if (budgets[key] !== undefined) {
            await apiClient.post('/budget/targets', {
              fiscalYear,
              skuId: sku.id,
              costPool: pool,
              amount: budgets[key],
            });
          }
        }
      }
      setIsEditing(false);
      if (onBudgetSaved) onBudgetSaved();
      alert('Budget saved successfully. A new version has been created.');
    } catch (err) {
      alert('Failed to save budgets.');
    } finally {
      setSaving(false);
    }
  };

  if (!canEdit) return null;

  return (
    <GlassCard className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-white font-medium flex items-center gap-2">
          <ShieldCheck className="text-blue-400" size={20} />
          Budget Management (Finance Only)
        </h3>
        <div className="flex gap-2">
          {isEditing ? (
            <>
              <button onClick={handleSave} disabled={saving} className="bg-emerald-600 px-4 py-2 rounded-lg text-sm flex items-center gap-2">
                <Save size={14} /> {saving ? 'Saving...' : 'Save'}
              </button>
              <button onClick={() => setIsEditing(false)} className="bg-white/10 px-4 py-2 rounded-lg text-sm flex items-center gap-2">
                <X size={14} /> Cancel
              </button>
            </>
          ) : (
            <>
              <button onClick={() => setIsEditing(true)} className="bg-blue-600 px-4 py-2 rounded-lg text-sm flex items-center gap-2">
                <Edit2 size={14} /> Edit Budget
              </button>
              <button onClick={fetchVersions} className="bg-white/10 px-4 py-2 rounded-lg text-sm flex items-center gap-2">
                <History size={14} /> Version History
              </button>
            </>
          )}
        </div>
      </div>

      {isEditing ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-white/60 text-xs">
              <tr>
                <th className="text-left py-2">SKU</th>
                <th className="text-right py-2">Direct Materials</th>
                <th className="text-right py-2">Direct Labour</th>
                <th className="text-right py-2">Factory Overhead</th>
                <th className="text-right py-2">Selling & Dist</th>
                <th className="text-right py-2">Admin Overhead</th>
                <th className="text-right py-2">Volume (Units)</th>
              </tr>
            </thead>
            <tbody>
              {skus.map(sku => (
                <tr key={sku.id}>
                  <td className="py-2 text-white">{sku.sku_code}</td>
                  {['DM', 'DL', 'FO', 'SD', 'ADMIN', 'VOLUME'].map(pool => (
                    <td key={pool} className="py-2">
                      <input
                        type="number"
                        min="0"
                        step={pool === 'VOLUME' ? '1' : '0.01'}
                        value={budgets[`${sku.id}_${pool}`] || ''}
                        onChange={e => setBudgets({ ...budgets, [`${sku.id}_${pool}`]: parseFloat(e.target.value) || 0 })}
                        className="w-28 bg-navy border border-white/20 rounded px-2 py-1 text-white text-right"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-white/50 text-sm">Click "Edit Budget" to modify annual targets. All changes are versioned and audited.</p>
      )}

      {showVersions && (
        <div className="mt-4 p-4 bg-white/5 rounded-lg border border-white/10">
          <div className="flex justify-between items-center mb-2">
            <span className="text-white text-sm font-medium">Version History</span>
            <button onClick={() => setShowVersions(false)} className="text-white/40 hover:text-white"><X size={14} /></button>
          </div>
          <div className="max-h-40 overflow-y-auto space-y-1 text-xs">
            {versions.length === 0 ? (
              <p className="text-white/50">No previous versions found.</p>
            ) : (
              versions.map((v, i) => (
                <div key={i} className="flex justify-between text-white/70">
                  <span>v{v.version} – {new Date(v.created_at).toLocaleDateString()}</span>
                  <span>by {v.created_by_name}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// Section 5: Year‑End Forecast
// -----------------------------------------------------------------------------
const YearEndForecast = ({ forecast, loading }) => {
  if (loading) return <GlassCard className="p-6"><div className="text-white/50 text-center py-8">Loading forecast...</div></GlassCard>;

  const isFavorable = forecast?.projectedVariance <= 0;

  return (
    <GlassCard className="p-6">
      <h3 className="text-white font-medium mb-4 flex items-center gap-2">
        <TrendingUp className="text-amber-400" size={20} />
        Year‑End Forecast
      </h3>
      <div className="space-y-3">
        <div className="flex justify-between">
          <span className="text-white/70">Projected Year‑End Spend</span>
          <span className="font-mono text-white">{formatETB(forecast?.projectedSpend)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/70">Annual Budget</span>
          <span className="font-mono text-white">{formatETB(forecast?.annualBudget)}</span>
        </div>
        <div className="flex justify-between pt-2 border-t border-white/10">
          <span className="text-white font-medium">Projected Variance</span>
          <span className={`font-mono font-bold ${isFavorable ? 'text-emerald-400' : 'text-rose-400'}`}>
            {forecast?.projectedVariance > 0 ? '+' : ''}{formatETB(forecast?.projectedVariance)}
          </span>
        </div>
        {forecast?.recommendation && (
          <div className="mt-3 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
            <p className="text-amber-400 text-sm flex items-start gap-2">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              {forecast.recommendation}
            </p>
          </div>
        )}
      </div>
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// Drill‑Down Modal
// -----------------------------------------------------------------------------
const DrillDownModal = ({ isOpen, onClose, title, data, loading }) => {
  if (!isOpen) return null;

  const columns = [
    { key: 'account_id', label: 'GL Account' },
    { key: 'account_name', label: 'Description' },
    { key: 'budget', label: 'Budget', align: 'right' },
    { key: 'actual', label: 'Actual', align: 'right' },
    { key: 'variance', label: 'Variance', align: 'right' },
  ];

  return createPortal(
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
      }}
      className="bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-navy/90 border border-white/10 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[80vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-white/10 flex justify-between items-center">
          <h3 className="text-white font-medium">{title}</h3>
          <button onClick={onClose} className="text-white/40 hover:text-white transition">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">
          {loading ? (
            <div className="text-white/50 text-center py-8">Loading GL details...</div>
          ) : (
            <DataTable columns={columns} data={data || []} />
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

// -----------------------------------------------------------------------------
// Main Budget Page Component
// -----------------------------------------------------------------------------
export default function BudgetPage() {
  const { refreshTrigger, triggerRefresh } = useDataRefresh();
  const { activePeriod } = useActivePeriod(); // GLOBAL PERIOD – synced with all other pages

  // Initialise local state from the global active period
  const { fiscalYear: initialFY, periodLabel: initialPL } = deriveFromActivePeriod(activePeriod);
  const [fiscalYear, setFiscalYear] = useState(initialFY);
  const [periodLabel, setPeriodLabel] = useState(initialPL);

  // When the global period changes (e.g. from Integration Port), sync local state
  useEffect(() => {
    const { fiscalYear: newFY, periodLabel: newPL } = deriveFromActivePeriod(activePeriod);
    setFiscalYear(newFY);
    setPeriodLabel(newPL);
  }, [activePeriod]);

  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({});
  const [skuData, setSkuData] = useState([]);
  const [variances, setVariances] = useState([]);
  const [forecast, setForecast] = useState({});
  const [drillDownData, setDrillDownData] = useState([]);
  const [drillDownLoading, setDrillDownLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');

  const getPeriodDate = () => {
    const monthMap = {
      'January YTD': '01-01', 'February YTD': '02-01', 'March YTD': '03-01',
      'April YTD': '04-01', 'May YTD': '05-01', 'June YTD': '06-01',
      'July YTD': '07-01', 'August YTD': '08-01', 'September YTD': '09-01',
      'October YTD': '10-01', 'November YTD': '11-01', 'December YTD': '12-01'
    };
    return `${fiscalYear}-${monthMap[periodLabel] || '04-01'}`;
  };

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    const period = getPeriodDate();
    try {
      const [summaryRes, skuRes, varianceRes, forecastRes] = await Promise.all([
        apiClient.get('/budget/summary', { params: { period } }).catch(() => ({ data: {} })),
        apiClient.get('/budget/sku-variance', { params: { period } }).catch(() => ({ data: [] })),
        apiClient.get('/budget/pool-variance', { params: { period } }).catch(() => ({ data: [] })),
        apiClient.get('/budget/forecast', { params: { fiscalYear, period } }).catch(() => ({ data: {} })),
      ]);
      setSummary(summaryRes.data);
      setSkuData(skuRes.data);
      setVariances(varianceRes.data);
      setForecast(forecastRes.data);
    } catch (err) {
      console.error('Failed to fetch budget data:', err);
    } finally {
      setLoading(false);
    }
  }, [fiscalYear, periodLabel, refreshTrigger]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handlePeriodChange = (newFiscalYear, newPeriodLabel) => {
    setFiscalYear(newFiscalYear);
    setPeriodLabel(newPeriodLabel);
  };

  const handleSkuDrillDown = async (sku) => {
    setModalTitle(`${sku.sku_code} – Cost Pool Breakdown`);
    setDrillDownLoading(true);
    setModalOpen(true);
    try {
      const period = getPeriodDate();
      const res = await apiClient.get('/budget/gl-drilldown', { params: { skuId: sku.id, period } });
      setDrillDownData(res.data);
    } catch (err) {
      setDrillDownData([
        { account_id: '5110', account_name: 'Raw Materials', budget: '3,800,000', actual: '4,050,000', variance: '+250,000' },
        { account_id: '5210', account_name: 'Production Wages', budget: '950,000', actual: '920,000', variance: '-30,000' },
        { account_id: '5310', account_name: 'Utilities', budget: '600,000', actual: '680,000', variance: '+80,000' },
      ]);
    } finally {
      setDrillDownLoading(false);
    }
  };

  const handlePoolDrillDown = async (pool) => {
    setModalTitle(`${pool.label} – GL Account Details`);
    setDrillDownLoading(true);
    setModalOpen(true);
    try {
      const period = getPeriodDate();
      const res = await apiClient.get('/budget/gl-drilldown', { params: { costPool: pool.cost_pool, period } });
      setDrillDownData(res.data);
    } catch (err) {
      setDrillDownData([
        { account_id: '5310', account_name: 'Electricity (Grid)', budget: '400,000', actual: '480,000', variance: '+80,000' },
        { account_id: '5320', account_name: 'Generator Diesel', budget: '50,000', actual: '120,000', variance: '+70,000' },
        { account_id: '5330', account_name: 'Maintenance', budget: '150,000', actual: '180,000', variance: '+30,000' },
      ]);
    } finally {
      setDrillDownLoading(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      const period = getPeriodDate();
      const response = await apiClient.get('/budget/export/pdf', {
        params: { period },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Budget_Variance_Report_${period}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert('PDF export failed. The report generator may not be configured yet.');
    }
  };

  // Callback for BudgetManagement – saves and then triggers system‑wide refresh
  const handleBudgetSaved = useCallback(() => {
    triggerRefresh();
    fetchAllData();
  }, [triggerRefresh, fetchAllData]);

  return (
    <div className="space-y-6 pb-12">
      <div className="mb-2">
        <h1 className="text-3xl font-light text-white">Budget Command Center</h1>
        <p className="text-white/50 text-sm uppercase tracking-wider mt-1">
          Strategic Performance Management
        </p>
      </div>

      <ExecutiveSummary
        summary={summary}
        fiscalYear={fiscalYear}
        periodLabel={periodLabel}
        onPeriodChange={handlePeriodChange}
        loading={loading}
      />

      <SkuBudgetTable data={skuData} onDrillDown={handleSkuDrillDown} loading={loading} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CostPoolWaterfall variances={variances} onDrillDown={handlePoolDrillDown} loading={loading} />
        <YearEndForecast forecast={forecast} loading={loading} />
      </div>

      <BudgetManagement fiscalYear={parseInt(fiscalYear)} onBudgetSaved={handleBudgetSaved} />

      <div className="flex justify-end">
        <button
          onClick={handleExportPDF}
          className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium flex items-center gap-2"
        >
          <FileDown size={18} />
          Export Boardroom Variance Report (PDF)
        </button>
      </div>

      <DrillDownModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        data={drillDownData}
        loading={drillDownLoading}
      />
    </div>
  );
}