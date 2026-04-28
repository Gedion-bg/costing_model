import { useState, useEffect } from 'react';
import apiClient from '../../api/client';
import GlassCard from '../UI/GlassCard';
import { Save, CheckCircle } from 'lucide-react';

export default function MachineMinutesEntry() {
  const [skus, setSkus] = useState([]);
  const [minutes, setMinutes] = useState({});
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);

  useEffect(() => {
    const fetchSkus = async () => {
      try {
        const response = await apiClient.get('/skus');
        setSkus(response.data);
        const initial = {};
        response.data.forEach((sku) => { initial[sku.id] = ''; });
        setMinutes(initial);
      } catch (err) {
        console.error('Failed to fetch SKUs:', err);
      }
    };
    fetchSkus();
  }, []);

  const handleChange = (skuId, value) => {
    setMinutes((prev) => ({ ...prev, [skuId]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // In production, this would POST to /production-logs
     await apiClient.post('/production/logs', {
  log_date: new Date().toISOString().split('T')[0],
  entries: minutes,
});
      setLastSaved(new Date().toLocaleTimeString());
    } catch (err) {
      console.error('Save failed:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <GlassCard className="p-6">
      <h3 className="text-lg font-medium text-white mb-4">Machine Minutes Entry</h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        {skus.map((sku) => (
          <div key={sku.id} className="flex items-center gap-4">
            <label className="w-16 text-white/80">{sku.sku_code}</label>
            <input
              type="number"
              min="0"
              step="1"
              value={minutes[sku.id] || ''}
              onChange={(e) => handleChange(sku.id, e.target.value)}
              className="flex-1 bg-navy border border-white/20 rounded-lg px-4 py-3 text-white text-lg"
              placeholder="Minutes"
              inputMode="numeric"
            />
          </div>
        ))}
        <button
          type="submit"
          disabled={saving}
          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-white/20 text-white font-medium py-4 rounded-lg transition text-lg flex items-center justify-center gap-2"
        >
          <Save size={20} />
          {saving ? 'Saving...' : 'Save Machine Minutes'}
        </button>
        {lastSaved && (
          <div className="flex items-center gap-2 text-emerald-400 text-sm justify-center">
            <CheckCircle size={16} />
            Last saved: {lastSaved}
          </div>
        )}
      </form>
    </GlassCard>
  );
}