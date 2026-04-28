import { useState } from 'react';
import apiClient from '../../api/client';
import GlassCard from '../UI/GlassCard';
import { FileText, Download, Shield, Calendar } from 'lucide-react';

export default function AuditPackGenerator() {
  const [period, setPeriod] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth()).padStart(2, '0')}-01`;
  });
  const [generating, setGenerating] = useState(false);
  const [lastGenerated, setLastGenerated] = useState(null);
  const [error, setError] = useState(null);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await apiClient.post('/audit-pack/generate', { period });
      setLastGenerated({
        period,
        fileHash: res.data.fileHash,
        downloadUrl: res.data.downloadUrl,
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = () => {
    if (lastGenerated?.downloadUrl) {
      window.open(`${apiClient.defaults.baseURL}${lastGenerated.downloadUrl}`, '_blank');
    }
  };

  return (
    <GlassCard className="p-6">
      <div className="flex items-center gap-3 mb-6">
        <Shield className="text-emerald-400" size={24} />
        <h2 className="text-2xl font-light text-white">Audit Pack Generator</h2>
      </div>

      <p className="text-white/60 text-sm mb-6">
        Generate a cryptographically signed PDF containing the complete audit record for a given period.
        This pack includes reconciliation statements, period‑end balances, and the immutable audit trail.
      </p>

      <div className="flex items-end gap-4 mb-6">
        <div>
          <label className="block text-white/70 text-sm mb-2">Period (YYYY-MM-01)</label>
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2">
            <Calendar size={16} className="text-white/50" />
            <input
              type="text"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder="2026-01-01"
              pattern="\d{4}-\d{2}-01"
              className="bg-transparent text-white focus:outline-none"
            />
          </div>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-white/20 text-white px-6 py-2 rounded-lg flex items-center gap-2"
        >
          <FileText size={16} />
          {generating ? 'Generating...' : 'Generate Audit Pack'}
        </button>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 text-rose-400 text-sm mb-4">
          {error}
        </div>
      )}

      {lastGenerated && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-4">
          <p className="text-white text-sm mb-2">
            Audit pack generated successfully for <span className="font-mono">{lastGenerated.period}</span>
          </p>
          <p className="text-white/60 text-xs mb-3 font-mono">
            SHA‑256: {lastGenerated.fileHash}
          </p>
          <button
            onClick={handleDownload}
            className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm"
          >
            <Download size={14} />
            Download PDF
          </button>
        </div>
      )}
    </GlassCard>
  );
}