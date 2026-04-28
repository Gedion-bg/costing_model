import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine, ResponsiveContainer } from 'recharts';
import apiClient from '../../api/client';
import GlassCard from '../UI/GlassCard';

export default function ControlChart({ skuId, componentId = 'ALL', varianceType = 'USAGE' }) {
  const [data, setData] = useState({ values: [], limits: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await apiClient.get('/spc/chart', {
          params: { skuId, componentId, varianceType, months: 12 }
        });
        setData(res.data);
      } catch (err) {
        console.error('Failed to fetch chart data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [skuId, componentId, varianceType]);

  if (loading) return <GlassCard className="p-4 h-64"><div className="text-white/50">Loading chart...</div></GlassCard>;
  if (!data.limits) return <GlassCard className="p-4 h-64"><div className="text-white/50">Insufficient data for control limits.</div></GlassCard>;

  const chartData = data.values.map(v => ({
    period: v.period.slice(0, 7),
    value: v.value,
    ucl: data.limits.upper_control_limit,
    lcl: data.limits.lower_control_limit,
    mean: data.limits.mean_value,
    uwl: data.limits.upper_warning_limit,
    lwl: data.limits.lower_warning_limit,
  }));

  return (
    <GlassCard className="p-4">
      <h3 className="text-white font-medium mb-4">
        {varianceType} Control Chart — {componentId}
      </h3>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
          <XAxis dataKey="period" stroke="#64748b" fontSize={10} />
          <YAxis stroke="#64748b" fontSize={10} />
          <Tooltip
            contentStyle={{ backgroundColor: '#020617', border: '1px solid #ffffff20', borderRadius: '8px' }}
            labelStyle={{ color: '#fff' }}
          />
          <Legend />
          <Line type="monotone" dataKey="value" stroke="#10b981" dot={{ r: 3 }} name="Actual" />
          <Line type="monotone" dataKey="mean" stroke="#64748b" strokeDasharray="5 5" name="Mean" />
          <ReferenceLine y={data.limits.upper_control_limit} stroke="#ef4444" strokeDasharray="3 3" label={{ value: 'UCL', fill: '#ef4444', fontSize: 10 }} />
          <ReferenceLine y={data.limits.lower_control_limit} stroke="#ef4444" strokeDasharray="3 3" label={{ value: 'LCL', fill: '#ef4444', fontSize: 10 }} />
          <ReferenceLine y={data.limits.upper_warning_limit} stroke="#f59e0b" strokeDasharray="2 2" />
          <ReferenceLine y={data.limits.lower_warning_limit} stroke="#f59e0b" strokeDasharray="2 2" />
        </LineChart>
      </ResponsiveContainer>
    </GlassCard>
  );
}