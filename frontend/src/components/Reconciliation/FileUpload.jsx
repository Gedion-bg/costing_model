import { useState } from 'react';
import reconciliationApi from '../../api/reconciliation';
import { Upload, CheckCircle, AlertCircle } from 'lucide-react';

export default function FileUpload({ onSuccess }) {
  const [file, setFile] = useState(null);
  const [period, setPeriod] = useState('');
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !period) {
      setStatus({ type: 'error', message: 'Please select a file and period.' });
      return;
    }
    setUploading(true);
    setStatus({ type: 'info', message: 'Uploading and parsing...' });
    try {
      const result = await reconciliationApi.upload(file, period);
      setStatus({ type: 'success', message: `✅ Imported ${result.rows_imported} rows.` });
      onSuccess && onSuccess();
    } catch (err) {
      setStatus({ type: 'error', message: err.response?.data?.error || 'Upload failed' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-navy/30 backdrop-blur-sm border border-white/10 rounded-xl p-6">
      <h3 className="text-xl font-medium text-white mb-4 flex items-center gap-2">
        <Upload className="text-emerald-400" size={20} />
        Upload Peachtree Export
      </h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-white/70 text-sm mb-2">Period (YYYY-MM-01)</label>
          <input
            type="text"
            placeholder="2026-01-01"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            pattern="\d{4}-\d{2}-01"
            className="w-full bg-navy border border-white/20 rounded-lg px-4 py-2 text-white"
            required
          />
        </div>
        <div>
          <label className="block text-white/70 text-sm mb-2">GL Export File (CSV/Excel)</label>
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={(e) => setFile(e.target.files[0])}
            className="w-full text-white/70 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-white"
            required
          />
        </div>
        {status && (
          <div className={`p-3 rounded-lg text-sm flex items-center gap-2 ${
            status.type === 'success' ? 'bg-emerald-500/10 text-emerald-400' :
            status.type === 'error' ? 'bg-rose-500/10 text-rose-400' :
            'bg-blue-500/10 text-blue-400'
          }`}>
            {status.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            {status.message}
          </div>
        )}
        <button
          type="submit"
          disabled={uploading}
          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-white/20 text-white font-medium py-2 rounded-lg transition"
        >
          {uploading ? 'Processing...' : 'Upload & Parse'}
        </button>
      </form>
    </div>
  );
}