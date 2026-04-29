// frontend/src/pages/BOMManager.jsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useDataRefresh } from '../context/DataRefreshContext'; // <-- NEW IMPORT
import GlassCard from '../components/UI/GlassCard';
import {
  Package, Save, Layers, Calculator, Activity,
  ShieldCheck, ArrowRightLeft, PieChart, Info, AlertCircle,
  Edit2, CheckCircle, Clock, RefreshCcw, BarChart3, Eye, TrendingUp
} from 'lucide-react';
import apiClient from '../api/client';

export default function BOMManager() {
  const { user } = useAuth();
  const { refreshTrigger, triggerRefresh } = useDataRefresh(); // <-- GLOBAL REFRESH PULSE
  const [skus, setSkus] = useState([]);
  const [selectedSku, setSelectedSku] = useState(null);
  const [recipe, setRecipe] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState('');
  const [editingItemId, setEditingItemId] = useState(null);
  const [pendingChanges, setPendingChanges] = useState({}); // Local edits not yet saved
  const [crossSkuData, setCrossSkuData] = useState([]);

  const canEdit = user?.role === 'PLANT' || user?.role === 'EXECUTIVE';

  // ---------------------------------------------------------------------------
  // Fetch all SKUs and initial data
  // ---------------------------------------------------------------------------
  const fetchSkus = useCallback(async () => {
    try {
      const res = await apiClient.get('/skus');
      setSkus(res.data);
      if (res.data.length > 0 && !selectedSku) {
        setSelectedSku(res.data[0]);
      }
    } catch (err) {
      console.error('Failed to fetch SKUs:', err);
    }
  }, [selectedSku, refreshTrigger]); // <-- ADDED refreshTrigger

  const fetchRecipe = useCallback(async (skuId) => {
    if (!skuId) return;
    setLoading(true);
    try {
      const res = await apiClient.get(`/skus/${skuId}/bom`);
      // Transform data to include effective quantity (with waste) and ensure numbers
      const recipeWithWaste = res.data.map(item => {
        const qty = parseFloat(item.quantity_required) || 0;
        const cost = parseFloat(item.unit_cost) || 0;
        const waste = parseFloat(item.wastage_buffer) || 0;
        
        return {
          ...item,
          quantity_required: qty,
          unit_cost: cost,
          wastage_buffer: waste,
          effective_quantity: qty * (1 + waste),
          display_waste_percent: (waste * 100).toFixed(1)
        };
      });
      setRecipe(recipeWithWaste);
      setPendingChanges({});
      setEditingItemId(null);
    } catch (err) {
      console.error('Failed to fetch recipe:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCrossSkuData = useCallback(async () => {
    try {
      // Fetch summary for all SKUs to populate comparison table
      const summaries = await Promise.all(
        skus.map(async sku => {
          const res = await apiClient.get(`/skus/${sku.id}/bom`);
          const totalDM = res.data.reduce((sum, item) => {
            const qty = parseFloat(item.quantity_required) || 0;
            const cost = parseFloat(item.unit_cost) || 0;
            return sum + (qty * cost);
          }, 0);
          return {
            ...sku,
            total_dm_cost: totalDM,
            preform_weight: sku.preform_weight_grams,
            component_count: res.data.length
          };
        })
      );
      setCrossSkuData(summaries);
    } catch (err) {
      console.error('Failed to fetch cross-SKU data:', err);
    }
  }, [skus, refreshTrigger]); // <-- ADDED refreshTrigger

  useEffect(() => {
    fetchSkus();
  }, [fetchSkus]);

  useEffect(() => {
    if (selectedSku) {
      fetchRecipe(selectedSku.id);
    }
  }, [selectedSku, fetchRecipe, refreshTrigger]); // <-- ADDED refreshTrigger

  useEffect(() => {
    if (skus.length > 0) {
      fetchCrossSkuData();
    }
  }, [skus, fetchCrossSkuData]);

  // ---------------------------------------------------------------------------
  // Handlers for inline editing and saving
  // ---------------------------------------------------------------------------
  const handleQuantityChange = (itemId, newValue) => {
    setPendingChanges(prev => ({
      ...prev,
      [itemId]: parseFloat(newValue) || 0
    }));
  };

  const handleWasteChange = (itemId, newWastePercent) => {
    const wasteDecimal = (parseFloat(newWastePercent) || 0) / 100;
    setPendingChanges(prev => ({
      ...prev,
      [`waste_${itemId}`]: wasteDecimal
    }));
  };

  const saveItem = async (item) => {
    const newQuantity = pendingChanges[item.id] !== undefined ? pendingChanges[item.id] : item.quantity_required;
    const newWaste = pendingChanges[`waste_${item.id}`] !== undefined ? pendingChanges[`waste_${item.id}`] : item.wastage_buffer;

    setSaveStatus(`Saving ${item.component_name}...`);
    try {
      await apiClient.put(`/bom/${item.id}`, {
        quantity_required: newQuantity,
        wastage_buffer: newWaste
      });
      setSaveStatus(`✅ ${item.component_name} updated.`);
      triggerRefresh(); // <-- TELL OTHER PAGES RECIPE CHANGED
      // Refresh recipe
      fetchRecipe(selectedSku.id);
      setTimeout(() => setSaveStatus(''), 2000);
    } catch (err) {
      setSaveStatus(`❌ Failed to update ${item.component_name}.`);
    }
  };

  const cancelEdit = () => {
    setPendingChanges({});
    setEditingItemId(null);
  };

  // Calculate total theoretical DM cost
  const totalCost = useMemo(() => {
    return recipe.reduce((sum, item) => {
      const qty = pendingChanges[item.id] !== undefined ? pendingChanges[item.id] : item.quantity_required;
      return sum + (qty * item.unit_cost);
    }, 0);
  }, [recipe, pendingChanges]);

  const totalEffectiveCost = useMemo(() => {
    return recipe.reduce((sum, item) => {
      const baseQty = pendingChanges[item.id] !== undefined ? pendingChanges[item.id] : item.quantity_required;
      const waste = pendingChanges[`waste_${item.id}`] !== undefined ? pendingChanges[`waste_${item.id}`] : (item.wastage_buffer || 0);
      const effectiveQty = baseQty * (1 + waste);
      return sum + (effectiveQty * item.unit_cost);
    }, 0);
  }, [recipe, pendingChanges]);

  if (loading && !selectedSku) {
    return (
      <div className="min-h-screen bg-navy flex items-center justify-center">
        <div className="text-white/70 text-lg flex items-center gap-3">
          <RefreshCcw className="animate-spin" size={20} />
          Loading Engineering DNA...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* ===== HEADER ===== */}
      <GlassCard className="p-8">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="bg-blue-500/20 p-4 rounded-2xl border border-blue-500/30">
              <Layers className="text-blue-400" size={32} />
            </div>
            <div>
              <h1 className="text-3xl font-light text-white tracking-tight">BOM Recipe Manager</h1>
              <p className="text-white/50 text-sm uppercase tracking-wider mt-1">
                Engineering DNA — Standard Recipes & Waste Factors
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="bg-white/5 border border-white/10 rounded-xl px-5 py-3">
              <span className="text-white/50 text-xs uppercase tracking-wider block">Theoretical DM Cost</span>
              <span className="text-2xl font-mono font-bold text-white">
                {totalCost.toFixed(4)} ETB
              </span>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-5 py-3">
              <span className="text-amber-400 text-xs uppercase tracking-wider block">Effective (with Waste)</span>
              <span className="text-2xl font-mono font-bold text-amber-400">
                {totalEffectiveCost.toFixed(4)} ETB
              </span>
            </div>
            {saveStatus && (
              <div className={`px-4 py-2 rounded-xl text-xs font-medium ${
                saveStatus.startsWith('✅') ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
              }`}>
                {saveStatus}
              </div>
            )}
          </div>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* ===== LEFT SIDEBAR: SKU SELECTION & CROSS-SKU COMPARISON ===== */}
        <div className="space-y-6">
          <GlassCard className="p-6">
            <h3 className="text-white text-sm font-medium mb-4 flex items-center gap-2">
              <Package size={16} className="text-blue-400" />
              Select Product SKU
            </h3>
            <div className="space-y-2">
              {skus.map(sku => (
                <button
                  key={sku.id}
                  onClick={() => setSelectedSku(sku)}
                  className={`w-full px-4 py-3 rounded-xl text-left font-medium transition ${
                    selectedSku?.id === sku.id
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'bg-white/5 text-white/70 hover:bg-white/10'
                  }`}
                >
                  {sku.sku_code} Bottle
                </button>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="p-6">
            <h3 className="text-white text-sm font-medium mb-4 flex items-center gap-2">
              <BarChart3 size={16} className="text-emerald-400" />
              Cross-SKU Comparison
            </h3>
            <div className="space-y-3 text-sm">
              {crossSkuData.map(sku => (
                <div key={sku.id} className="flex justify-between items-center border-b border-white/5 pb-2">
                  <span className="text-white">{sku.sku_code}</span>
                  <span className="font-mono text-emerald-400">{sku.total_dm_cost.toFixed(2)} ETB</span>
                </div>
              ))}
            </div>
            <p className="text-white/40 text-xs mt-4 flex items-center gap-1">
              <Info size={12} /> Preform weights: 2.0L=40g, 1.2L=28g, 0.6L=18g, 0.35L=14g
            </p>
          </GlassCard>

          <GlassCard className="p-6 border border-blue-500/20">
            <div className="flex items-center gap-2 text-blue-400 mb-3">
              <ShieldCheck size={16} />
              <span className="text-xs uppercase tracking-wider">Governance</span>
            </div>
            <p className="text-white/70 text-sm leading-relaxed">
              Recipe changes are logged immutably. Waste factors are based on industry standards (2% for preforms).
            </p>
            {canEdit && pendingChanges && Object.keys(pendingChanges).length > 0 && (
              <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                <p className="text-amber-400 text-xs">You have unsaved changes.</p>
              </div>
            )}
          </GlassCard>
        </div>

        {/* ===== MAIN CONTENT: RECIPE TABLE ===== */}
        <div className="lg:col-span-3">
          <GlassCard className="overflow-hidden">
            <div className="p-6 border-b border-white/10 flex justify-between items-center">
              <h2 className="text-white text-lg font-medium flex items-center gap-2">
                <Layers size={18} className="text-blue-400" />
                Recipe for {selectedSku?.sku_code} Bottle
              </h2>
              <span className="text-white/40 text-xs bg-white/5 px-3 py-1 rounded-full">
                {recipe.length} Components
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-white/5 text-white/60 text-xs uppercase tracking-wider border-b border-white/10">
                  <tr>
                    <th className="px-6 py-4">Component</th>
                    <th className="px-6 py-4 text-center">Standard Qty</th>
                    <th className="px-6 py-4 text-center">Waste Factor</th>
                    <th className="px-6 py-4 text-center">Effective Qty</th>
                    <th className="px-6 py-4">Unit</th>
                    <th className="px-6 py-4 text-right">Unit Cost</th>
                    <th className="px-6 py-4 text-right">Subtotal</th>
                    <th className="px-6 py-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {recipe.map(item => {
                    const isEditing = editingItemId === item.id;
                    const pendingQty = pendingChanges[item.id] !== undefined ? pendingChanges[item.id] : item.quantity_required;
                    const pendingWaste = pendingChanges[`waste_${item.id}`] !== undefined ? pendingChanges[`waste_${item.id}`] : (item.wastage_buffer || 0);
                    const effectiveQty = pendingQty * (1 + pendingWaste);
                    const itemCost = pendingQty * item.unit_cost;
                    const effectiveItemCost = effectiveQty * item.unit_cost;
                    const costContribution = (effectiveItemCost / totalEffectiveCost) * 100;

                    return (
                      <tr key={item.id} className="hover:bg-white/5 transition">
                        <td className="px-6 py-4">
                          <div className="font-medium text-white">{item.component_name}</div>
                          <div className="text-white/40 text-xs">{item.component_id}</div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {isEditing ? (
                            <input
                              type="number"
                              step="0.000001"
                              value={pendingQty}
                              onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                              className="w-24 bg-navy border border-blue-500/50 rounded-lg px-2 py-1 text-white text-center font-mono"
                              autoFocus
                            />
                          ) : (
                            <span className="font-mono text-white">{Number(item.quantity_required).toFixed(6)}</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          {isEditing ? (
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              max="10"
                              value={(pendingWaste * 100).toFixed(1)}
                              onChange={(e) => handleWasteChange(item.id, e.target.value)}
                              className="w-20 bg-navy border border-blue-500/50 rounded-lg px-2 py-1 text-white text-center font-mono"
                            />
                          ) : (
                            <span className={`font-mono ${item.wastage_buffer > 0 ? 'text-amber-400' : 'text-white/60'}`}>
                              {item.display_waste_percent}%
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="font-mono text-amber-400">{effectiveQty.toFixed(6)}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-white/60 text-xs bg-white/10 px-2 py-1 rounded">{item.unit}</span>
                        </td>
                        <td className="px-6 py-4 text-right font-mono text-white/70">
                          {Number(item.unit_cost).toFixed(4)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="font-mono font-bold text-white">
                            {effectiveItemCost.toFixed(4)}
                          </div>
                          <div className="w-full bg-white/10 h-1 rounded-full mt-1">
                            <div
                              className="bg-blue-500 h-1 rounded-full"
                              style={{ width: `${Math.min(costContribution, 100)}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {canEdit && (
                            isEditing ? (
                              <div className="flex items-center justify-center gap-2">
                                <button onClick={() => saveItem(item)} className="text-emerald-400 hover:text-emerald-300">
                                  <CheckCircle size={18} />
                                </button>
                                <button onClick={cancelEdit} className="text-rose-400 hover:text-rose-300">
                                  <AlertCircle size={18} />
                                </button>
                              </div>
                            ) : (
                              <button onClick={() => setEditingItemId(item.id)} className="text-white/40 hover:text-blue-400">
                                <Edit2 size={16} />
                              </button>
                            )
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-6 border-t border-white/10 bg-white/5">
              <p className="text-white/60 text-sm flex items-center gap-2">
                <Info size={14} className="text-blue-400" />
                Waste factors reflect unavoidable material loss (e.g., 2% for blow‑molding). Adjust based on actual production data.
              </p>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}