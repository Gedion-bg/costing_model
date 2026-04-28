import { useState, useEffect } from 'react';
import apiClient from '../../api/client';
import GlassCard from '../UI/GlassCard';
import { Save, Target } from 'lucide-react';

export default function BudgetForm({ fiscalYear, onSaved }) {
  const [skus, setSkus] = useState([]);
  const [budgets, setBudgets] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Fetch SKUs and existing budget targets
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [skusRes, budgetsRes] = await Promise.all([
          apiClient.get('/skus'),
          apiClient.get('/budget/targets', { params: { fiscalYear } }),
        ]);
        setSkus(skusRes.data);

        // Populate budgets map
        const map = {};
        budgetsRes.data.forEach(b => {
          map[`${b.sku_id}_${b.cost_pool}`] = b.budget_amount;
        });
        setBudgets(map);
      } catch (err) {
        console.error('Failed to fetch budget data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [fiscalYear]);

  const handleChange = (skuId, pool, value) => {
    setBudgets(prev => ({ ...prev, [`${skuId}_${pool}`]: parseFloat(value) || 0 }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      for (const sku of skus) {
        for (const pool of ['DM', 'DL', 'FO', 'SD', 'ADMIN', 'VOLUME']) {
          const key = `${sku.id}_${pool}`;
          if (budgets[key] !== undefined && budgets[key] !== null) {
            await apiClient.post('/budget/targets', {
              fiscalYear,
              skuId: sku.id,
              costPool: pool,
              amount: budgets[key],
            });
          }
        }
      }
      if (onSaved) onSaved();
      alert('Budgets saved successfully');
    } catch (err) {
      console.error('Failed to save budgets:', err);
      alert('Failed to save budgets. Check console for details.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-navy flex items-center justify-center">
        <div className="text-white/70">Loading budget targets...</div>
      </div>
    );
  }

  return (
    <GlassCard className="p-6">
      <div className="flex items-center gap-3 mb-6">
        <Target className="text-emerald-400" size={24} />
        <h2 className="text-2xl font-light text-white">
          Annual Budget Targets <span className="text-emerald-400">{fiscalYear}</span>
        </h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-white/60 text-xs uppercase tracking-wider border-b border-white/10">
            <tr>
              <th className="text-left py-3 px-4">SKU</th>
              <th className="text-right py-3 px-4">Direct Materials (ETB)</th>
              <th className="text-right py-3 px-4">Direct Labour (ETB)</th>
              <th className="text-right py-3 px-4">Factory Overhead (ETB)</th>
              <th className="text-right py-3 px-4">Selling & Dist (ETB)</th>
              <th className="text-right py-3 px-4">Admin Overhead (ETB)</th>
              <th className="text-right py-3 px-4">Volume (Units)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {skus.map(sku => (
              <tr key={sku.id} className="hover:bg-white/5 transition">
                <td className="py-3 px-4 text-white font-medium">{sku.sku_code}</td>
                {['DM', 'DL', 'FO', 'SD', 'ADMIN', 'VOLUME'].map(pool => (
                  <td key={pool} className="py-3 px-2">
                    <input
                      type="number"
                      min="0"
                      step={pool === 'VOLUME' ? '1' : '0.01'}
                      value={budgets[`${sku.id}_${pool}`] || ''}
                      onChange={e => handleChange(sku.id, pool, e.target.value)}
                      className="w-full bg-navy border border-white/20 rounded-lg px-3 py-2 text-white text-right font-mono focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/30 transition"
                      placeholder="0"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-white/20 disabled:text-white/40 text-white font-medium px-6 py-3 rounded-xl transition flex items-center gap-2"
        >
          <Save size={18} />
          {saving ? 'Saving...' : 'Save Budget Targets'}
        </button>
      </div>

      <p className="text-white/40 text-xs mt-4 italic">
        Budget targets are used for year‑to‑date (YTD) variance analysis on the executive dashboard.
      </p>
    </GlassCard>
  );
}