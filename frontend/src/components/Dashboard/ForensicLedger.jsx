import { useState } from 'react';
import GlassCard from '../UI/GlassCard';

export default function ForensicLedger({ data, period }) {
  const [sortField, setSortField] = useState('sku_code');
  const [sortDirection, setSortDirection] = useState('asc');

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedData = [...data].sort((a, b) => {
    let aVal = a[sortField];
    let bVal = b[sortField];
    if (sortField === 'total_cost') {
      const aBreakdown = a.breakdown || {};
      const bBreakdown = b.breakdown || {};
      aVal =
        (aBreakdown.direct_material || 0) +
        (aBreakdown.direct_labor || 0) +
        (aBreakdown.factory_overhead || 0) +
        (aBreakdown.selling_distribution || 0) +
        (aBreakdown.admin_overhead || 0);
      bVal =
        (bBreakdown.direct_material || 0) +
        (bBreakdown.direct_labor || 0) +
        (bBreakdown.factory_overhead || 0) +
        (bBreakdown.selling_distribution || 0) +
        (bBreakdown.admin_overhead || 0);
    }
    if (sortDirection === 'asc') {
      return aVal > bVal ? 1 : -1;
    }
    return aVal < bVal ? 1 : -1;
  });

  const SortIcon = ({ field }) => (
    <span className="ml-1 text-white/40">
      {sortField === field ? (sortDirection === 'asc' ? '↑' : '↓') : '↕'}
    </span>
  );

  return (
    <GlassCard className="overflow-hidden">
      <div className="px-6 py-4 border-b border-white/10 flex justify-between items-center">
        <h3 className="text-lg font-medium text-white">Forensic Ledger</h3>
        <span className="text-sm text-white/50">Period: {period}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-white/5 text-white/60 text-xs uppercase tracking-wider">
            <tr>
              <th
                className="px-6 py-3 text-left cursor-pointer hover:text-white"
                onClick={() => handleSort('sku_code')}
              >
                SKU <SortIcon field="sku_code" />
              </th>
              <th
                className="px-6 py-3 text-right cursor-pointer hover:text-white"
                onClick={() => handleSort('total_cost')}
              >
                Unit Cost <SortIcon field="total_cost" />
              </th>
              <th className="px-6 py-3 text-right">DM</th>
              <th className="px-6 py-3 text-right">DL</th>
              <th className="px-6 py-3 text-right">FO</th>
              <th className="px-6 py-3 text-right">S&D</th>
              <th className="px-6 py-3 text-right">Admin</th>
              <th className="px-6 py-3 text-right">Volume</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {sortedData.map((item) => {
              const breakdown = item.breakdown || {};
              const total =
                (breakdown.direct_material || 0) +
                (breakdown.direct_labor || 0) +
                (breakdown.factory_overhead || 0) +
                (breakdown.selling_distribution || 0) +
                (breakdown.admin_overhead || 0);
              return (
                <tr key={item.sku_id} className="hover:bg-white/5 transition">
                  <td className="px-6 py-4 font-medium text-white">
                    {item.sku_code || `SKU ${item.sku_id}`}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-white">
                    {total.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-white/80">
                    {breakdown.direct_material?.toFixed(2) || '—'}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-white/80">
                    {breakdown.direct_labor?.toFixed(2) || '—'}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-white/80">
                    {breakdown.factory_overhead?.toFixed(2) || '—'}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-white/80">
                    {breakdown.selling_distribution?.toFixed(2) || '—'}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-white/80">
                    {breakdown.admin_overhead?.toFixed(2) || '—'}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-white/80">
                    {item.volume?.toLocaleString() || '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}