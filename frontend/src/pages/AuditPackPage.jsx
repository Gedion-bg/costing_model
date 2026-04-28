// frontend/src/pages/AuditPackPage.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import GlassCard from '../components/UI/GlassCard';
import DataTable from '../components/UI/DataTable';
import {
  ShieldCheck, FileText, Download, Calendar, RefreshCcw,
  CheckCircle2, XCircle, Upload, Info, History,
  Lock, AlertCircle, Eye, Trash2, Search, ChevronLeft, ChevronRight
} from 'lucide-react';
import apiClient from '../api/client';

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------
const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-ET', { year: 'numeric', month: 'short', day: 'numeric' });
};

const formatPeriod = (periodStr) => {
  if (!periodStr) return '—';
  const date = new Date(periodStr);
  return date.toLocaleDateString('en-ET', { year: 'numeric', month: 'long' });
};

const formatFileSize = (kb) => {
  if (!kb) return '—';
  if (kb < 1024) return `${kb} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
};

// -----------------------------------------------------------------------------
// Generate Section
// -----------------------------------------------------------------------------
const GenerateSection = ({ onPackGenerated }) => {
  const [period, setPeriod] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [generating, setGenerating] = useState(false);
  const [lastGenerated, setLastGenerated] = useState(null);
  const [error, setError] = useState(null);
  const [downloadError, setDownloadError] = useState(null);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    setDownloadError(null);
    try {
      const res = await apiClient.post('/audit-pack/generate', { period });
      setLastGenerated({
        period,
        fileHash: res.data.fileHash,
        fileName: res.data.fileName,
        fileSizeKb: res.data.fileSizeKb,
      });
      if (onPackGenerated) onPackGenerated(res.data.fileName);
    } catch (err) {
      setError(err.response?.data?.error || 'Generation failed. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async () => {
    if (!lastGenerated?.fileName) {
      return alert('No pack generated yet.');
    }
    setDownloadError(null);

    const relativePath = `/audit-pack/download/${lastGenerated.fileName}`;

    try {
      const response = await apiClient.get(relativePath, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const objectUrl = window.URL.createObjectURL(blob);
      window.open(objectUrl, '_blank');
      setTimeout(() => window.URL.revokeObjectURL(objectUrl), 5000);
    } catch (err) {
      console.error('Download error:', err);
      setDownloadError(`Download failed (${err.response?.status || 'network error'}).`);
    }
  };

  return (
    <GlassCard className="p-6">
      <div className="flex items-center gap-3 mb-4">
        <ShieldCheck className="text-emerald-400" size={24} />
        <h2 className="text-xl font-medium text-white">Generate New Audit Pack</h2>
      </div>
      <p className="text-white/60 text-sm mb-6">
        Select a financial period to generate a cryptographically signed PDF containing the complete audit record.
      </p>
      <div className="flex flex-col sm:flex-row items-end gap-4">
        <div>
          <label className="block text-white/70 text-sm mb-2">Period (YYYY-MM-01)</label>
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-4 py-2">
            <Calendar className="text-white/50" size={16} />
            <input type="text" value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="2026-03-01" pattern="\d{4}-\d{2}-01" className="bg-transparent text-white focus:outline-none w-32" />
          </div>
        </div>
        <button onClick={handleGenerate} disabled={generating} className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-white/20 text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2">
          {generating ? <><RefreshCcw className="animate-spin" size={16} /> Generating...</> : <><FileText size={16} /> Generate Audit Pack</>}
        </button>
      </div>
      {error && <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400 text-sm">{error}</div>}
      {lastGenerated && (
        <div className="mt-6 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="text-emerald-400" size={16} />
            <span className="text-emerald-400 font-medium">Pack Generated Successfully</span>
          </div>
          <p className="text-white/70 text-sm mb-1">Period: {formatPeriod(lastGenerated.period)}</p>
          <p className="text-white/50 text-xs mb-1">Size: {formatFileSize(lastGenerated.fileSizeKb)}</p>
          <p className="text-white/50 text-xs font-mono mb-3 break-all">SHA‑256: {lastGenerated.fileHash}</p>
          <div className="flex gap-2">
            <button onClick={handleDownload} className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2">
              <Download size={14} /> Download PDF
            </button>
          </div>
          {downloadError && <div className="mt-3 p-2 bg-rose-500/10 border border-rose-500/30 rounded text-rose-400 text-xs">{downloadError}</div>}
        </div>
      )}
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// History Section
// -----------------------------------------------------------------------------
const HistorySection = ({ refreshTrigger, highlightFileName }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [limit] = useState(10);
  const [deleting, setDeleting] = useState(false);
  const rowRefs = useRef({});

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/audit-pack/history', { params: { page, limit, search } });
      setHistory(res.data.data || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error('Failed to fetch history:', err);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory, refreshTrigger]);

  useEffect(() => {
    if (highlightFileName && rowRefs.current[highlightFileName]) {
      rowRefs.current[highlightFileName].scrollIntoView({ behavior: 'smooth', block: 'center' });
      rowRefs.current[highlightFileName].classList.add('bg-blue-500/10');
      setTimeout(() => rowRefs.current[highlightFileName]?.classList.remove('bg-blue-500/10'), 2000);
    }
  }, [history, highlightFileName]);

  const handleDelete = async (id, fileName) => {
    if (!window.confirm(`Delete audit pack ${fileName}?`)) return;
    try {
      await apiClient.delete(`/audit-pack/${id}`);
      fetchHistory();
    } catch (err) {
      alert('Delete failed.');
    }
  };

  const handleCleanup = async () => {
    if (!window.confirm('Delete all audit packs older than 90 days? This cannot be undone.')) return;
    setDeleting(true);
    try {
      const res = await apiClient.post('/audit-pack/cleanup', { days: 90 });
      alert(res.data.message);
      fetchHistory();
    } catch (err) {
      alert('Cleanup failed.');
    } finally {
      setDeleting(false);
    }
  };

  const handleDownload = async (item) => {
    const relativePath = `/audit-pack/download/${item.file_name}`;
    try {
      const response = await apiClient.get(relativePath, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const objectUrl = window.URL.createObjectURL(blob);
      window.open(objectUrl, '_blank');
      setTimeout(() => window.URL.revokeObjectURL(objectUrl), 5000);
    } catch (err) {
      alert('Download failed.');
    }
  };

  const handlePreview = (fileName) => {
    window.open(`${apiClient.defaults.baseURL}/audit-pack/download/${fileName}`, '_blank');
  };

  const totalPages = Math.ceil(total / limit);

  const columns = [
    { key: 'generated_at', label: 'Date' },
    { key: 'period', label: 'Period' },
    { key: 'generated_by_name', label: 'Generated By' },
    { key: 'file_size', label: 'Size', align: 'right' },
    { key: 'file_hash', label: 'File Hash (SHA‑256)' },
    { key: 'actions', label: 'Actions', align: 'center' },
  ];

  const tableData = history.map(item => ({
    ...item,
    generated_at: formatDate(item.generated_at),
    period: formatPeriod(item.period),
    file_size: formatFileSize(item.file_size_kb),
    file_hash: <span className="font-mono text-xs">{item.file_hash?.slice(0, 16)}...</span>,
    actions: (
      <div className="flex justify-center gap-2">
        <button onClick={() => handlePreview(item.file_name)} className="text-blue-400 hover:text-blue-300" title="Preview"><Eye size={16} /></button>
        <button onClick={() => handleDownload(item)} className="text-emerald-400 hover:text-emerald-300" title="Download"><Download size={16} /></button>
        <button onClick={() => handleDelete(item.id, item.file_name)} className="text-rose-400 hover:text-rose-300" title="Delete"><Trash2 size={16} /></button>
      </div>
    ),
  }));

  return (
    <GlassCard className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <History className="text-blue-400" size={24} />
          <h2 className="text-xl font-medium text-white">Previously Generated Packs</h2>
        </div>
        <button onClick={handleCleanup} disabled={deleting} className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2">
          <Trash2 size={14} /> Delete Older Than 90 Days
        </button>
      </div>

      <div className="mb-4 flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" size={16} />
          <input
            type="text"
            placeholder="Search by period or user..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-white"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-white/50 text-center py-8">Loading history...</div>
      ) : history.length === 0 ? (
        <div className="text-white/40 text-center py-8">No audit packs found.</div>
      ) : (
        <>
          <DataTable columns={columns} data={tableData} rowRefs={rowRefs} />
          <div className="flex items-center justify-between mt-4">
            <span className="text-white/50 text-sm">Page {page} of {totalPages} ({total} total)</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 bg-white/5 rounded-lg disabled:opacity-30"><ChevronLeft size={16} className="text-white" /></button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-2 bg-white/5 rounded-lg disabled:opacity-30"><ChevronRight size={16} className="text-white" /></button>
            </div>
          </div>
        </>
      )}
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// Verify Section
// -----------------------------------------------------------------------------
const VerifySection = () => {
  const [file, setFile] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState(null);
  const handleVerify = async () => {
    if (!file) return;
    setVerifying(true);
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiClient.post('/audit-pack/verify', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult({ success: true, message: res.data.message || 'VERIFIED – This file matches the official record.' });
    } catch (err) {
      setResult({ success: false, message: err.response?.data?.message || 'FAILED – This file has been modified or is not recognized.' });
    } finally {
      setVerifying(false);
    }
  };
  return (
    <GlassCard className="p-6">
      <div className="flex items-center gap-3 mb-4"><Lock className="text-amber-400" size={24} /><h2 className="text-xl font-medium text-white">Verify an Existing Audit Pack</h2></div>
      <p className="text-white/60 text-sm mb-4">Upload a previously downloaded PDF to verify its authenticity.</p>
      <div className="flex flex-col sm:flex-row items-end gap-4">
        <div className="flex-1"><input type="file" accept=".pdf" onChange={(e) => setFile(e.target.files[0])} className="w-full text-white/70 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-600 file:text-white" /></div>
        <button onClick={handleVerify} disabled={!file || verifying} className="bg-blue-600 hover:bg-blue-700 disabled:bg-white/20 text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2">{verifying ? <><RefreshCcw className="animate-spin" size={16} /> Verifying...</> : <><Upload size={16} /> Verify File</>}</button>
      </div>
      {result && <div className={`mt-4 p-4 rounded-lg flex items-start gap-3 ${result.success ? 'bg-emerald-500/10 border border-emerald-500/30' : 'bg-rose-500/10 border border-rose-500/30'}`}>{result.success ? <CheckCircle2 className="text-emerald-400" size={18} /> : <XCircle className="text-rose-400" size={18} />}<span className={result.success ? 'text-emerald-400' : 'text-rose-400'}>{result.message}</span></div>}
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// Contents Section
// -----------------------------------------------------------------------------
const ContentsSection = () => {
  const contents = [
    { icon: CheckCircle2, label: 'Reconciliation Statement', description: 'Proves total GL spend equals total allocated cost.' },
    { icon: CheckCircle2, label: 'Purity Check', description: 'Shows all overhead pools are within 1% tolerance.' },
    { icon: CheckCircle2, label: 'SKU Cost Breakdown', description: 'Detailed unit costs for every product.' },
    { icon: CheckCircle2, label: 'Audit Trail Excerpt', description: 'Who changed what and when.' },
    { icon: CheckCircle2, label: 'Signature Blocks', description: 'For Finance Manager, Lead Architect, and CEO.' },
    { icon: CheckCircle2, label: 'Cryptographic Hash', description: 'SHA‑256 fingerprint proves the file has not been tampered with.' },
  ];
  return (
    <GlassCard className="p-6">
      <div className="flex items-center gap-3 mb-4"><Info className="text-blue-400" size={24} /><h2 className="text-xl font-medium text-white">What's Inside the Audit Pack?</h2></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{contents.map((item, idx) => <div key={idx} className="flex items-start gap-3 p-3 bg-white/5 rounded-lg"><item.icon className="text-emerald-400 shrink-0" size={16} /><div><p className="text-white font-medium text-sm">{item.label}</p><p className="text-white/50 text-xs">{item.description}</p></div></div>)}</div>
      <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg"><p className="text-blue-400 text-sm flex items-start gap-2"><AlertCircle size={14} className="shrink-0 mt-0.5" /><span><strong>Why this matters:</strong> This pack provides everything your external auditor needs in a single, tamper‑proof document. It reduces audit preparation time from days to minutes and demonstrates world‑class internal controls.</span></p></div>
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// Main Audit Pack Page Component
// -----------------------------------------------------------------------------
export default function AuditPackPage() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [highlightFileName, setHighlightFileName] = useState(null);
  const handlePackGenerated = (fileName) => {
    setRefreshTrigger(prev => prev + 1);
    setHighlightFileName(fileName);
  };
  return (
    <div className="space-y-6">
      <GenerateSection onPackGenerated={handlePackGenerated} />
      <HistorySection refreshTrigger={refreshTrigger} highlightFileName={highlightFileName} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <VerifySection />
        <ContentsSection />
      </div>
    </div>
  );
}