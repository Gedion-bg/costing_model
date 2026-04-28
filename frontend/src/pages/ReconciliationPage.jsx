import { useState } from 'react';
import FileUpload from '../components/Reconciliation/FileUpload';
import SuspensePool from '../components/Reconciliation/SuspensePool';
import SummaryWidget from '../components/Reconciliation/SummaryWidget';
import { Link2 } from 'lucide-react';

export default function ReconciliationPage() {
  const [period, setPeriod] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [refreshKey, setRefreshKey] = useState(0);

  const handleUploadSuccess = () => setRefreshKey(prev => prev + 1);
  const handleSuspenseResolved = () => setRefreshKey(prev => prev + 1);

  return (
    <div className="min-h-screen bg-navy p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-light text-white flex items-center gap-3">
              <Link2 className="text-emerald-400" />
              Integration Port
            </h1>
            <p className="text-white/50 mt-1">Peachtree GL Reconciliation</p>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-white/70 text-sm">Period:</label>
            <input
              type="text"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder="YYYY-MM-01"
              pattern="\d{4}-\d{2}-01"
              className="bg-navy border border-white/20 rounded-lg px-3 py-1.5 text-white text-sm"
            />
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <FileUpload onSuccess={handleUploadSuccess} />
            <SuspensePool onResolved={handleSuspenseResolved} />
          </div>
          <div>
            <SummaryWidget period={period} refreshTrigger={refreshKey} />
          </div>
        </div>
      </div>
    </div>
  );
}