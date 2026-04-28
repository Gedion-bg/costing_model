// frontend/src/pages/MasterDataPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useDataRefresh } from '../context/DataRefreshContext';
import { useActivePeriod } from '../context/ActivePeriodContext';   // NEW
import { useToast } from '../context/ToastContext';                 // NEW
import GlassCard from '../components/UI/GlassCard';
import DataTable from '../components/UI/DataTable';
import {
  Database, Factory, ShoppingCart, Zap, RefreshCcw,
  ShieldCheck, Activity, AlertCircle, Edit2, Save, X,
  CheckCircle2, History, FileText, Target, Calendar, Package
} from 'lucide-react';
import apiClient from '../api/client';

export default function MasterDataPage() {
  const { user } = useAuth();
  const { refreshTrigger, triggerRefresh } = useDataRefresh();
  const { activePeriod, changePeriod } = useActivePeriod();          // GLOBAL PERIOD
  const { showToast } = useToast();                                   // TOAST ALERTS
  const [loading, setLoading] = useState(true);
  // REMOVED local period state, using activePeriod
  const [coaData, setCoaData] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [skus, setSkus] = useState([]);
  const [editingSkuId, setEditingSkuId] = useState(null);
  const [editingSkuPrice, setEditingSkuPrice] = useState('');
  const [editingMatId, setEditingMatId] = useState(null);
  const [editingMatCost, setEditingMatCost] = useState('');
  const [saveStatus, setSaveStatus] = useState('');
  const [totalPool, setTotalPool] = useState(0);
  const [pendingApprovals, setPendingApprovals] = useState(3);
  const [recentActivity] = useState([
    { text: 'Finance Manager updated PF-200 cost from 2.80 to 2.95 ETB', time: 'Today, 10:23 AM' },
    { text: 'Plant Lead adjusted 2.0L selling price to 6.75 ETB', time: 'Today, 11:05 AM' },
    { text: 'System detected 3.5% preform waste', time: 'Yesterday, 9:02 AM' },
  ]);

  const canEdit = user?.role === 'FINANCE' || user?.role === 'EXECUTIVE';
  const canEditOps = user?.role === 'PLANT' || user?.role === 'EXECUTIVE';

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [coaRes, matRes, skuRes] = await Promise.all([
        apiClient.get(`/coa/balances?period=${activePeriod}`),  // uses shared period
        apiClient.get('/materials'),
        apiClient.get('/skus'),
      ]);
      const coa = coaRes.data || [];
      setCoaData(coa);
      const activeTotal = coa
        .filter(r => r.cost_pool !== 'EXCLUDE' && r.is_active)
        .reduce((sum, r) => sum + Number(r.balance), 0);
      setTotalPool(activeTotal);
      setMaterials(matRes.data || []);
      setSkus(skuRes.data || []);
    } catch (err) {
      console.error('Failed to fetch master data:', err);
    } finally {
      setLoading(false);
    }
  }, [activePeriod, refreshTrigger]); // depends on activePeriod

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleMaterialCostSave = async (materialId, newCost) => {
    try {
      const oldCost = editingMatCost; // capture before reset
      await apiClient.put(`/materials/${materialId}`, { base_unit_cost: parseFloat(newCost) });
      setSaveStatus('Material cost updated.');
      setEditingMatId(null);

      // Critical change alert (Enhancement 3)
      if (oldCost && Math.abs((newCost - oldCost) / oldCost) > 0.05) {
        showToast(`⚠️ Material cost changed by >5%. Margins recalculated.`, 'warning');
      }

      triggerRefresh();
      fetchAllData();
    } catch (err) {
      alert('Failed to update material cost.');
    }
  };

  const handleSellingPriceSave = async (skuId, price) => {
    try {
      await apiClient.put(`/skus/admin/${skuId}`, { selling_price: parseFloat(price) });
      setSaveStatus('Selling price updated.');
      setEditingSkuId(null);
      triggerRefresh();
      fetchAllData();
    } catch (err) {
      alert('Failed to update selling price. You may need Executive or Plant Lead role.');
    }
  };

  const handleApprove = () => {
    setPendingApprovals(p => Math.max(0, p - 1));
    alert('Change approved (demo).');
  };

  const handleReject = () => {
    setPendingApprovals(p => Math.max(0, p - 1));
    alert('Change rejected (demo).');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-navy flex items-center justify-center">
        <RefreshCcw className="animate-spin text-blue-400 mr-3" size={24} />
        <span className="text-white/70 text-lg">Loading Master Data Hub...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* ===== HEADER ===== */}
      <GlassCard className="p-8">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="bg-emerald-500/20 p-4 rounded-2xl border border-emerald-500/30">
              <Database className="text-emerald-400" size={32} />
            </div>
            <div>
              <h1 className="text-3xl font-light text-white tracking-tight">Master Data Hub</h1>
              <p className="text-white/50 text-sm uppercase tracking-wider mt-1">
                Financial Ledger & Engineering Standards — Live Data
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-2">
              <Calendar className="text-white/50" size={16} />
              <input
                type="text"
                value={activePeriod}                          // shared period
                onChange={(e) => changePeriod(e.target.value)} // updates globally
                placeholder="YYYY-MM-01"
                className="bg-transparent text-white text-sm focus:outline-none w-28"
              />
            </div>

            <div className="bg-white/5 border border-white/10 rounded-xl px-5 py-3">
              <span className="text-white/50 text-xs uppercase tracking-wider block">Monthly Operating Pool</span>
              <span className="text-2xl font-mono font-bold text-white">
                {totalPool.toLocaleString()} ETB
              </span>
            </div>

            {pendingApprovals > 0 && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-5 py-3 flex items-center gap-3">
                <AlertCircle className="text-amber-400" size={20} />
                <div>
                  <span className="text-amber-400 text-xs uppercase tracking-wider block">Pending Approvals</span>
                  <span className="text-xl font-bold text-amber-400">{pendingApprovals} Changes</span>
                </div>
              </div>
            )}

            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-5 py-3 flex items-center gap-3">
              <ShieldCheck className="text-emerald-400" size={20} />
              <span className="text-emerald-400 text-xs uppercase tracking-wider">Audit Mode: Active</span>
            </div>
          </div>
        </div>

        {saveStatus && (
          <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-sm flex items-center gap-2">
            <CheckCircle2 size={16} /> {saveStatus}
          </div>
        )}
      </GlassCard>

      {/* ===== QUADRANT I: CHART OF ACCOUNTS ===== */}
      <section>
        <div className="flex items-center gap-3 mb-4">
          <Factory className="text-blue-400" size={20} />
          <h2 className="text-white text-lg font-medium">I. Chart of Accounts — Where Every Birr is Allocated ({activePeriod})</h2>
          <span className="bg-white/10 text-white/60 text-xs px-3 py-1 rounded-full ml-auto">Source: Peachtree</span>
        </div>
        <GlassCard className="overflow-hidden">
          <DataTable
            columns={[
              { key: 'account_id', label: 'Account ID', sortable: true },
              { key: 'account_name', label: 'Description', sortable: true },
              { key: 'cost_pool', label: 'Cost Category', sortable: true },
              { key: 'allocation_driver', label: 'Allocation Driver', sortable: true },
              { key: 'balance', label: 'Monthly Actual (ETB)', align: 'right', sortable: true },
            ]}
            data={coaData.map(row => ({
              ...row,
              balance: Number(row.balance).toLocaleString(undefined, { minimumFractionDigits: 2 }),
            }))}
          />
        </GlassCard>
      </section>

      {/* ===== QUADRANT II: MATERIAL & PACKAGING STANDARD COSTS ===== */}
      <section>
        <div className="flex items-center gap-3 mb-4">
          <Package className="text-emerald-400" size={20} />
          <h2 className="text-white text-lg font-medium">II. Material & Packaging Standard Costs</h2>
          <span className="bg-white/10 text-white/60 text-xs px-3 py-1 rounded-full ml-auto">Last Updated: Today</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {materials.map(material => (
            <GlassCard key={material.id} className="p-6 hover:border-emerald-500/30 transition-all">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="text-emerald-400 text-xs uppercase tracking-wider">{material.component_id}</span>
                  <h3 className="text-xl font-medium text-white mt-1">{material.component_name}</h3>
                  <p className="text-white/40 text-xs mt-1">Unit: {material.unit}</p>
                </div>
                {canEdit && (
                  <button onClick={() => { setEditingMatId(material.id); setEditingMatCost(material.base_unit_cost); }} className="text-white/40 hover:text-emerald-400 transition">
                    <Edit2 size={16} />
                  </button>
                )}
              </div>
              <div className="pt-4 border-t border-white/10">
                <p className="text-white/50 text-xs uppercase tracking-wider">Standard Unit Cost</p>
                {editingMatId === material.id ? (
                  <div className="flex items-center gap-2 mt-2">
                    <input
                      type="number"
                      step="0.0001"
                      value={editingMatCost}
                      onChange={(e) => setEditingMatCost(e.target.value)}
                      className="w-32 bg-navy border border-emerald-500/50 rounded-lg px-3 py-2 text-white text-xl font-mono"
                      autoFocus
                    />
                    <button onClick={() => handleMaterialCostSave(material.id, editingMatCost)} className="text-emerald-400"><Save size={18} /></button>
                    <button onClick={() => setEditingMatId(null)} className="text-rose-400"><X size={18} /></button>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-mono font-bold text-emerald-400">{Number(material.base_unit_cost).toFixed(4)}</span>
                    <span className="text-white/40 text-sm">ETB</span>
                  </div>
                )}
                <p className="text-white/30 text-xs mt-3">Effective {material.effective_date?.split('T')[0]}</p>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* ===== QUADRANT III: OPERATIONAL THROUGHPUT & PRICING ===== */}
      <section>
        <div className="flex items-center gap-3 mb-4">
          <Zap className="text-yellow-400" size={20} />
          <h2 className="text-white text-lg font-medium">III. Operational Throughput — Machine Speeds & Selling Prices</h2>
          <span className="bg-amber-500/10 text-amber-400 text-xs px-3 py-1 rounded-full ml-auto flex items-center gap-1">
            <AlertCircle size={12} /> Setup Friction: 60 min penalty
          </span>
        </div>
        <GlassCard className="overflow-hidden">
          <DataTable
            columns={[
              { key: 'sku_code', label: 'SKU', sortable: true },
              { key: 'volume', label: 'Monthly Volume (Est.)', align: 'right', sortable: true },
              { key: 'bph', label: 'Rated Speed (BPH)', align: 'right', sortable: true },
              { key: 'batch_size', label: 'Standard Batch', align: 'right', sortable: true },
              { key: 'changeover_time_mins', label: 'Changeover Time (min)', align: 'right', sortable: true },
              { key: 'selling_price', label: 'Selling Price (ETB)', align: 'right', sortable: true },
              { key: 'actions', label: '', align: 'center' },
            ]}
            data={skus.map(sku => ({
              ...sku,
              volume: '380,000',
              batch_size: '500,000',
              changeover_time_mins: 60,
              selling_price: editingSkuId === sku.id ? (
                <div className="flex items-center justify-end gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={editingSkuPrice}
                    onChange={(e) => setEditingSkuPrice(e.target.value)}
                    className="w-20 bg-navy border border-emerald-500/50 rounded px-2 py-1 text-white text-right"
                  />
                  <button onClick={() => handleSellingPriceSave(sku.id, editingSkuPrice)} className="text-emerald-400"><Save size={14} /></button>
                  <button onClick={() => setEditingSkuId(null)} className="text-rose-400"><X size={14} /></button>
                </div>
              ) : (
                sku.selling_price?.toFixed(2) || '—'
              ),
              actions: canEditOps && editingSkuId !== sku.id ? (
                <button onClick={() => { setEditingSkuId(sku.id); setEditingSkuPrice(sku.selling_price || ''); }} className="text-white/40 hover:text-yellow-400">
                  <Edit2 size={14} />
                </button>
              ) : null,
            }))}
          />
        </GlassCard>
      </section>

      {/* ===== QUADRANT IV: RECENT ACTIVITY & GOVERNANCE ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="p-6">
          <h3 className="text-white font-medium mb-4 flex items-center gap-2">
            <FileText className="text-blue-400" size={18} /> Recent Activity
          </h3>
          <div className="space-y-3">
            {recentActivity.map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-emerald-400 mt-2" />
                <div>
                  <p className="text-white/80">{item.text}</p>
                  <p className="text-white/30 text-xs mt-1">{item.time}</p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-6">
          <h3 className="text-white font-medium mb-4 flex items-center gap-2">
            <ShieldCheck className="text-emerald-400" size={18} /> Governance & Approvals
          </h3>
          {pendingApprovals > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 mb-4">
              <p className="text-amber-400 font-medium text-sm">Pending Approval: Selling Price Change</p>
              <p className="text-white/70 text-sm mt-1">2.0L price increase from 6.50 to 6.75 ETB (3.8%)</p>
              <div className="flex gap-3 mt-3">
                <button onClick={handleApprove} className="bg-emerald-600 px-4 py-2 rounded-lg text-white text-sm">Approve</button>
                <button onClick={handleReject} className="bg-white/10 px-4 py-2 rounded-lg text-white/70 text-sm">Reject</button>
              </div>
            </div>
          )}
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
            <p className="text-blue-400 font-medium text-sm">Audit Trail Ready</p>
            <p className="text-white/70 text-sm mt-1">All master data changes are logged immutably.</p>
            <button
              onClick={() => window.location.hash = '#/audit-pack'}
              className="mt-3 text-blue-400 text-sm flex items-center gap-1 hover:underline"
            >
              View Audit Log <History size={14} />
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}