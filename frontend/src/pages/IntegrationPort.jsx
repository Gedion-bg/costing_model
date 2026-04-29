// frontend/src/pages/IntegrationPort.jsx
import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import axios from 'axios';
import {
  CheckCircle2, AlertCircle, FileSpreadsheet,
  RefreshCcw, Database, Link2, Activity, Upload, Save,
  History
} from 'lucide-react';
import GlassCard from '../components/UI/GlassCard';
import Sidebar from '../components/Layout/Sidebar';
import Header from '../components/Layout/Header';
import { useDataRefresh } from '../context/DataRefreshContext';
import { useActivePeriod } from '../context/ActivePeriodContext'; // NEW

// -----------------------------------------------------------------------------
// Direct backend API base URL
// -----------------------------------------------------------------------------
const API_BASE = 'http://localhost:3001/api/v1';

const getAuthHeaders = () => ({
  Authorization: `Bearer ${sessionStorage.getItem('accessToken')}`,
});

// -----------------------------------------------------------------------------
// Summary Widget (Embedded)
// -----------------------------------------------------------------------------
const SummaryWidget = ({ period, refreshTrigger, onSummaryLoaded }) => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!period) return;
    const fetchSummary = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await axios.get(`${API_BASE}/reconciliation/summary`, {
          params: { period },
          headers: getAuthHeaders(),
        });
        const data = response.data;
        const parsed = {
          total_gl_spend: Number(data.total_gl_spend) || 0,
          mapped_spend: Number(data.mapped_spend) || 0,
          suspense_spend: Number(data.suspense_spend) || 0,
          mapped_percent: Number(data.mapped_percent) || 0,
          suspense_percent: Number(data.suspense_percent) || 0,
          purity_status: data.purity_status,
          gate_g2_ready: data.gate_g2_ready,
        };
        setSummary(parsed);
        if (onSummaryLoaded) onSummaryLoaded(parsed);
      } catch (err) {
        console.error('Summary fetch failed:', err);
        setError('Unable to load reconciliation summary.');
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, [period, refreshTrigger]);

  if (loading) return <div className="text-white/50 text-sm p-4">Loading summary...</div>;
  if (error) return <div className="text-rose-400 text-sm p-4">{error}</div>;
  if (!summary) return null;

  const isPure = summary.purity_status === 'PURE';
  const suspenseOk = summary.suspense_percent < 1.0;

  return (
    <div className="space-y-3">
      <div className="flex justify-between text-sm">
        <span className="text-white/60">Total GL Spend</span>
        <span className="font-mono text-white">{summary.total_gl_spend.toLocaleString()} ETB</span>
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-white/60">Mapped Spend</span>
        <span className="font-mono text-emerald-400">{summary.mapped_percent.toFixed(2)}%</span>
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-white/60">Suspense Pool</span>
        <span className={`font-mono ${suspenseOk ? 'text-emerald-400' : 'text-rose-400'}`}>
          {summary.suspense_percent.toFixed(2)}%
        </span>
      </div>
      <div className="pt-3 border-t border-white/10 flex justify-between items-center">
        <span className="text-white/60">Status</span>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
          isPure && suspenseOk ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
        }`}>
          {isPure && suspenseOk ? 'READY' : 'ACTION NEEDED'}
        </span>
      </div>
    </div>
  );
};

// -----------------------------------------------------------------------------
// Suspense Pool Widget (Embedded)
// -----------------------------------------------------------------------------
const SuspensePoolWidget = ({ period, refreshTrigger, onMappingSuccess, summary }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mappingId, setMappingId] = useState(null);

  const costPoolOptions = [
    'Direct Materials', 'Direct Labour', 'Factory Overhead',
    'Selling & Distribution', 'Admin Overhead', 'Exclude from Costing'
  ];

  const costPoolCodeMap = {
    'Direct Materials': 'DM',
    'Direct Labour': 'DL',
    'Factory Overhead': 'FO',
    'Selling & Distribution': 'SD',
    'Admin Overhead': 'ADMIN',
    'Exclude from Costing': 'EXCLUDE',
  };

  const fetchSuspense = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${API_BASE}/reconciliation/suspense`, {
        headers: getAuthHeaders(),
      });
      setItems(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error('Suspense fetch failed:', err);
      setError('Unable to load suspense pool.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (period) fetchSuspense();
  }, [period, refreshTrigger]);

  const handleMap = async (item, costPoolLabel) => {
    const costPoolCode = costPoolCodeMap[costPoolLabel];
    if (!costPoolCode) {
      alert('Invalid cost pool selection.');
      return;
    }
    setMappingId(item.id);
    try {
      await axios.post(`${API_BASE}/reconciliation/map`, {
        suspenseId: item.id,
        accountId: item.account_id,
        costPool: costPoolCode,
        allocationDriver: costPoolCode === 'DM' ? 'material_factor' : 'machine_minutes',
      }, {
        headers: getAuthHeaders(),
      });
      setItems(prev => prev.filter(i => i.id !== item.id));
      if (onMappingSuccess) onMappingSuccess();
    } catch (err) {
      console.error('Mapping error:', err);
      alert('Mapping failed. ' + (err.response?.data?.error || 'Please try again.'));
    } finally {
      setMappingId(null);
    }
  };

  if (loading) return <div className="text-white/50 text-sm p-4">Loading suspense pool...</div>;
  if (error) return <div className="text-rose-400 text-sm p-4">{error}</div>;

  if (items.length === 0) {
    const hasGLData = summary?.total_gl_spend > 0;
    return (
      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-6 text-center">
        <CheckCircle2 className="text-emerald-400 mx-auto mb-2" size={32} />
        <p className="text-emerald-400 font-medium">
          {hasGLData ? 'All GL accounts are mapped' : 'No suspense items for this period'}
        </p>
        <p className="text-white/60 text-sm mt-1">
          {hasGLData 
            ? 'Suspense pool is empty. 100% of spend is allocated.' 
            : 'Upload a file or select a different period to view suspense accounts.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {items.map(item => (
        <div key={item.id} className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-4">
          <div className="flex justify-between items-start mb-2">
            <div>
              <span className="font-mono text-white">{item.account_id}</span>
              <p className="text-white/70 text-sm">{item.account_name}</p>
            </div>
            <span className="font-mono text-white">{Number(item.balance).toLocaleString()} ETB</span>
          </div>
          <select
            className="w-full bg-navy border border-white/20 rounded-lg px-3 py-2 text-sm text-white"
            defaultValue=""
            onChange={(e) => e.target.value && handleMap(item, e.target.value)}
            disabled={mappingId === item.id}
          >
            <option value="">Map to cost pool...</option>
            {costPoolOptions.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
};

// -----------------------------------------------------------------------------
// History Tab Component
// -----------------------------------------------------------------------------
const HistoryTab = () => {
  const [imports, setImports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await axios.get(`${API_BASE}/reconciliation/imports`, {
          headers: getAuthHeaders(),
        });
        setImports(response.data || []);
      } catch (err) {
        console.error('History fetch failed:', err);
        setError('Unable to load import history.');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  if (loading) return <div className="text-white/50 text-center py-12">Loading history...</div>;
  if (error) return <div className="text-rose-400 text-center py-12">{error}</div>;
  if (imports.length === 0) {
    return (
      <div className="text-center py-12">
        <History className="mx-auto text-white/20 mb-4" size={48} />
        <p className="text-white/40">No import history available.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="border-b border-white/10">
          <tr className="text-white/60 text-xs uppercase tracking-wider">
            <th className="px-6 py-4">Date</th>
            <th className="px-6 py-4">Period</th>
            <th className="px-6 py-4">Filename</th>
            <th className="px-6 py-4 text-right">Rows</th>
            <th className="px-6 py-4 text-right">Total Value</th>
            <th className="px-6 py-4">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {imports.map((imp, idx) => (
            <tr key={idx} className="hover:bg-white/5">
              <td className="px-6 py-4 text-white/70">{new Date(imp.import_date).toLocaleDateString()}</td>
              <td className="px-6 py-4 font-mono text-white">{imp.fiscal_period}</td>
              <td className="px-6 py-4 text-white/70">{imp.source_file || '—'}</td>
              <td className="px-6 py-4 text-right font-mono text-white">{imp.row_count || '—'}</td>
              <td className="px-6 py-4 text-right font-mono text-white">
                {imp.total_value ? imp.total_value.toLocaleString() + ' ETB' : '—'}
              </td>
              <td className="px-6 py-4">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  imp.is_mapped ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                }`}>
                  {imp.is_mapped ? 'MAPPED' : 'PENDING'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// -----------------------------------------------------------------------------
// Main Integration Port Component
// -----------------------------------------------------------------------------
export default function IntegrationPort() {
  const { triggerRefresh } = useDataRefresh();
  const { activePeriod, changePeriod } = useActivePeriod(); // GLOBAL PERIOD (replaces local selectedPeriod)
  const [activeTab, setActiveTab] = useState('reconcile');
  const [fileData, setFileData] = useState([]);
  const [status, setStatus] = useState('idle');
  const [stats, setStats] = useState({ totalRows: 0, totalValue: 0, unmapped: 0, unmappedValue: 0 });
  const [colMapping, setColMapping] = useState({ idColName: '', nameColName: '', balColName: '' });
  // REMOVED local selectedPeriod state – using activePeriod from context
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [latestSummary, setLatestSummary] = useState(null);
  const [crisisMode, setCrisisMode] = useState(false);

  const mapCategory = (accountId) => {
    const id = accountId?.toString() || "";
    if (id.startsWith('5110')) return 'Direct Materials';
    if (id.startsWith('52')) return 'Direct Labour';
    if (id.startsWith('53')) return 'Factory Overhead';
    if (id.startsWith('61')) return 'Selling & Distribution';
    if (id.startsWith('62')) return 'Admin Overhead';
    if (id === '6260' || id === '6310') return 'Exclude from Costing';
    return 'Unmapped';
  };

  const costPoolOptions = [
    'Direct Materials', 'Direct Labour', 'Factory Overhead',
    'Selling & Distribution', 'Admin Overhead', 'Exclude from Costing'
  ];

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setStatus('processing');
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const dataArr = new Uint8Array(event.target.result);
        const workbook = XLSX.read(dataArr, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
        
        if (rows.length < 2) throw new Error("The file appears to be empty or missing data rows.");

        let headerIdx = -1;
        let mapping = { id: -1, name: -1, bal: -1 };
        let colNames = { id: '', name: '', bal: '' };

        const idKeys = ['accountid', 'id', 'glcode', 'account', 'code', 'acct'];
        const nameKeys = ['accountname', 'description', 'name', 'desc'];
        const balKeys = ['balance', 'amount', 'total', 'value', 'debit', 'endingbalance'];

        for (let i = 0; i < Math.min(rows.length, 10); i++) {
          const originalRow = rows[i];
          const cleanedRow = originalRow.map(cell => cell.toString().toLowerCase().replace(/[^a-z0-9]/gi, ''));
          
          const idCol = cleanedRow.findIndex(cell => idKeys.includes(cell));
          const balCol = cleanedRow.findIndex(cell => balKeys.includes(cell));
          
          if (idCol !== -1 && balCol !== -1) {
            headerIdx = i;
            const nameCol = cleanedRow.findIndex(cell => nameKeys.includes(cell));
            mapping = { id: idCol, name: nameCol, bal: balCol };
            colNames = { 
              id: originalRow[idCol] || 'Account ID', 
              name: nameCol !== -1 ? originalRow[nameCol] : 'Account Name',
              bal: originalRow[balCol] || 'Balance' 
            };
            break;
          }
        }

        if (headerIdx === -1) {
          setStatus('error');
          return;
        }

        setColMapping({ idColName: colNames.id, nameColName: colNames.name, balColName: colNames.bal });

        const dataRows = rows.slice(headerIdx + 1);
        const mapped = dataRows.map(row => {
          const rawId = row[mapping.id];
          const rawName = mapping.name !== -1 ? row[mapping.name] : 'Undefined Account';
          let rawBal = row[mapping.bal];

          let cleanBal = 0;
          if (rawBal !== undefined && rawBal !== "") {
            let strBal = rawBal.toString().trim();
            if (strBal.startsWith('(') && strBal.endsWith(')')) strBal = '-' + strBal.replace(/[()]/g, '');
            cleanBal = parseFloat(strBal.replace(/[^\d.-]/g, '')) || 0;
          }

          const accountId = rawId?.toString().trim();
          const category = mapCategory(accountId);

          return {
            account_id: accountId,
            account_name: rawName?.toString().trim(),
            total_amount: Math.abs(cleanBal),
            original_category: category,
            current_category: category,
          };
        }).filter(item => item.account_id && item.total_amount > 0);

        if (mapped.length === 0) {
          setStatus('error');
          return;
        }

        const totalVal = mapped.reduce((sum, item) => sum + item.total_amount, 0);
        const unmappedItems = mapped.filter(i => i.current_category === 'Unmapped');
        const unmappedVal = unmappedItems.reduce((sum, i) => sum + i.total_amount, 0);

        setStats({ 
          totalRows: mapped.length, 
          totalValue: totalVal, 
          unmapped: unmappedItems.length,
          unmappedValue: unmappedVal,
          unmappedPercent: totalVal ? (unmappedVal / totalVal) * 100 : 0
        });
        setFileData(mapped);
        setStatus('preview');
      } catch (err) {
        console.error("File processing error:", err);
        setStatus('error');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleCategoryChange = (accountId, newCategory) => {
    setFileData(prev => prev.map(item => 
      item.account_id === accountId ? { ...item, current_category: newCategory } : item
    ));
    const updated = fileData.map(item => 
      item.account_id === accountId ? { ...item, current_category: newCategory } : item
    );
    const unmappedItems = updated.filter(i => i.current_category === 'Unmapped');
    const unmappedVal = unmappedItems.reduce((sum, i) => sum + i.total_amount, 0);
    setStats(prev => ({
      ...prev,
      unmapped: unmappedItems.length,
      unmappedValue: unmappedVal,
      unmappedPercent: prev.totalValue ? (unmappedVal / prev.totalValue) * 100 : 0
    }));
  };

  const executeSync = async () => {
    if (stats.unmappedPercent > 1.0) {
      if (!window.confirm(`Warning: ${stats.unmappedPercent.toFixed(2)}% of total spend is unmapped. This exceeds the 1% threshold. Continue anyway?`)) {
        return;
      }
    }

    setStatus('uploading');
    try {
      const payload = {
        period: activePeriod, // uses shared period
        entries: fileData.map(item => ({
          account_id: item.account_id,
          account_name: item.account_name,
          balance: item.total_amount,
          mapped_category: item.current_category,
        }))
      };
      
      await axios.post(`${API_BASE}/reconciliation/upload`, payload, {
        headers: getAuthHeaders(),
      });
      setStatus('success');
      
      // Fire the global refresh pulse so all pages reload their data
      triggerRefresh();
      // Sync the global active period to the uploaded period
      changePeriod(activePeriod); // ensures all pages reflect the uploaded period
      
      // Also refresh local widgets after a short delay
      setTimeout(() => {
        setRefreshTrigger(prev => prev + 1);
      }, 500);
    } catch (err) {
      console.error('Sync failed:', err);
      setStatus('error');
      alert('Sync failed: ' + (err.response?.data?.error || err.message));
    }
  };

  // Callback for suspense pool mapping – refreshes both local widgets and the whole system
  const handleSuspenseResolved = () => {
    triggerRefresh();
    setRefreshTrigger(prev => prev + 1);
  };

  const resetUpload = () => {
    setFileData([]);
    setStatus('idle');
    setStats({ totalRows: 0, totalValue: 0, unmapped: 0, unmappedValue: 0 });
  };

  const clearSuccess = () => {
    setStatus('idle');
    setFileData([]);
    setStats({ totalRows: 0, totalValue: 0, unmapped: 0, unmappedValue: 0 });
  };

  return (
    <div className="min-h-screen bg-navy flex selection:bg-brand-emerald/30">
      <Sidebar />
      <div className="flex-1 ml-64">
        <Header
          title="Integration Port"
          period={activePeriod}           // shared period
          onPeriodChange={changePeriod}    // updates globally
          crisisMode={crisisMode}
          onCrisisToggle={() => setCrisisMode(!crisisMode)}
        />
        <main className="p-6 space-y-6">
          {/* Tab Navigation */}
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('reconcile')}
              className={`px-8 py-3 rounded-2xl text-sm font-bold uppercase tracking-widest transition-all duration-300 flex items-center gap-3 ${
                activeTab === 'reconcile'
                  ? 'bg-brand-emerald text-navy shadow-glow-emerald'
                  : 'bg-white/5 text-white/40 hover:text-white hover:bg-white/10 border border-white/5'
              }`}
            >
              <Upload size={18} />
              Reconcile
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-8 py-3 rounded-2xl text-sm font-bold uppercase tracking-widest transition-all duration-300 flex items-center gap-3 ${
                activeTab === 'history'
                  ? 'bg-brand-emerald text-navy shadow-glow-emerald'
                  : 'bg-white/5 text-white/40 hover:text-white hover:bg-white/10 border border-white/5'
              }`}
            >
              <History size={18} />
              History
            </button>
          </div>

          {activeTab === 'reconcile' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* LEFT COLUMN */}
              <div className="space-y-6">
                <GlassCard className="p-6">
                  <h3 className="text-white font-medium mb-4 flex items-center gap-2">
                    <Upload className="text-blue-400" size={18} />
                    1. Upload Peachtree Export
                  </h3>
                  
                  <div className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${
                    status === 'preview' ? 'border-emerald-500/30 bg-emerald-500/5' :
                    status === 'error' ? 'border-rose-500/30 bg-rose-500/5' :
                    'border-white/10 bg-white/5 hover:border-blue-500/40'
                  }`}>
                    <FileSpreadsheet className={`mx-auto mb-4 ${status === 'error' ? 'text-rose-400' : 'text-blue-400'}`} size={48} />
                    
                    {status === 'error' ? (
                      <>
                        <p className="text-rose-400 font-medium mb-2">Unable to Process File</p>
                        <p className="text-white/50 text-sm mb-4">Ensure the file contains 'Account ID' and 'Balance' columns.</p>
                      </>
                    ) : (
                      <>
                        <p className="text-white font-medium mb-2">
                          {status === 'preview' ? 'File Ready for Review' : 'Drop your CSV or Excel file'}
                        </p>
                        <p className="text-white/50 text-sm mb-4">
                          We'll automatically detect the correct columns.
                        </p>
                      </>
                    )}
                    
                    <input type="file" id="glUpload" className="hidden" onChange={handleFileUpload} accept=".xlsx, .xls, .csv" />
                    <label htmlFor="glUpload" className="inline-block px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg cursor-pointer transition">
                      {status === 'preview' ? 'Upload Different File' : 'Select File'}
                    </label>
                    
                    {status === 'error' && (
                      <button onClick={resetUpload} className="mt-4 w-full py-2 bg-white/10 hover:bg-white/20 text-white text-sm rounded-lg transition">
                        Try Again
                      </button>
                    )}
                  </div>

                  {status === 'preview' && colMapping.idColName && (
                    <div className="mt-4 p-4 bg-white/5 rounded-lg">
                      <p className="text-white/70 text-sm flex items-center gap-2 mb-2">
                        <CheckCircle2 className="text-emerald-400" size={14} />
                        Columns Detected Successfully
                      </p>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div><span className="text-white/40">Account ID:</span> <span className="text-white">{colMapping.idColName}</span></div>
                        <div><span className="text-white/40">Account Name:</span> <span className="text-white">{colMapping.nameColName || 'Not Found'}</span></div>
                        <div><span className="text-white/40">Balance:</span> <span className="text-white">{colMapping.balColName}</span></div>
                      </div>
                    </div>
                  )}
                </GlassCard>

                <GlassCard className="p-6">
                  <h3 className="text-white font-medium mb-4 flex items-center gap-2">
                    <Activity className="text-emerald-400" size={18} />
                    Live Reconciliation Status
                  </h3>
                  <SummaryWidget 
                    period={activePeriod}             // shared period
                    refreshTrigger={refreshTrigger} 
                    onSummaryLoaded={setLatestSummary}
                  />
                </GlassCard>

                <GlassCard className="p-6">
                  <h3 className="text-white font-medium mb-4 flex items-center gap-2">
                    <AlertCircle className="text-amber-400" size={18} />
                    Suspense Pool
                  </h3>
                  <SuspensePoolWidget 
                    period={activePeriod}             // shared period
                    refreshTrigger={refreshTrigger} 
                    onMappingSuccess={handleSuspenseResolved}
                    summary={latestSummary}
                  />
                </GlassCard>
              </div>

              {/* RIGHT COLUMN */}
              <div className="lg:col-span-2">
                <GlassCard className="overflow-hidden">
                  <div className="p-6 border-b border-white/10 flex justify-between items-center">
                    <h3 className="text-white font-medium flex items-center gap-2">
                      <Database className="text-blue-400" size={18} />
                      2. Review & Map Accounts
                    </h3>
                    {fileData.length > 0 && (
                      <span className="text-white/40 text-xs bg-white/5 px-3 py-1 rounded-full">
                        {fileData.length} Accounts
                      </span>
                    )}
                  </div>

                  <div className="max-h-[400px] overflow-y-auto">
                    {fileData.length > 0 ? (
                      <table className="w-full text-left">
                        <thead className="sticky top-0 bg-navy z-10 border-b border-white/10">
                          <tr className="text-white/60 text-xs uppercase tracking-wider">
                            <th className="px-6 py-4">Account ID</th>
                            <th className="px-6 py-4">Account Name</th>
                            <th className="px-6 py-4 text-right">Balance (ETB)</th>
                            <th className="px-6 py-4">Cost Category</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {fileData.map((row, i) => (
                            <tr key={i} className="hover:bg-white/5 transition">
                              <td className="px-6 py-4 font-mono text-white">{row.account_id}</td>
                              <td className="px-6 py-4 text-white/70">{row.account_name}</td>
                              <td className="px-6 py-4 text-right font-mono text-white">
                                {row.total_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </td>
                              <td className="px-6 py-4">
                                <select
                                  value={row.current_category}
                                  onChange={(e) => handleCategoryChange(row.account_id, e.target.value)}
                                  className={`text-xs px-3 py-1.5 rounded-lg border ${
                                    row.current_category === 'Unmapped' 
                                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                                      : 'bg-white/5 border-white/10 text-white'
                                  }`}
                                >
                                  {costPoolOptions.map(opt => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <div className="py-20 text-center">
                        <Database className="mx-auto text-white/20 mb-4" size={48} />
                        <p className="text-white/40">Upload a file to preview and map accounts.</p>
                      </div>
                    )}
                  </div>

                  {/* Success Banner */}
                  {status === 'success' && (
                    <div className="p-6 border-t border-white/10 bg-white/5">
                      <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <CheckCircle2 className="text-emerald-400" size={20} />
                          <span className="text-emerald-400 font-medium">
                            ✅ Data successfully committed for period {activePeriod}. All pages have been updated.
                          </span>
                        </div>
                        <button 
                          onClick={clearSuccess}
                          className="text-white/50 hover:text-white transition"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  )}

                  {status === 'preview' && (
                    <div className="p-6 border-t border-white/10 bg-white/5">
                      <div className="flex items-center justify-between">
                        <div className="text-white/60 text-sm">
                          {stats.unmapped > 0 ? (
                            <span className="flex items-center gap-2">
                              <AlertCircle className="text-amber-400" size={14} />
                              {stats.unmapped} account{stats.unmapped !== 1 ? 's' : ''} need{stats.unmapped === 1 ? 's' : ''} mapping
                            </span>
                          ) : (
                            <span className="flex items-center gap-2 text-emerald-400">
                              <CheckCircle2 size={14} />
                              All accounts mapped — ready to commit
                            </span>
                          )}
                        </div>
                        <button
                          onClick={executeSync}
                          disabled={status === 'uploading' || status === 'success'}
                          className={`px-8 py-3 rounded-xl font-medium text-white transition flex items-center gap-2 ${
                            status === 'success' 
                              ? 'bg-emerald-600' 
                              : 'bg-blue-600 hover:bg-blue-700'
                          } disabled:opacity-50`}
                        >
                          {status === 'uploading' ? (
                            <><RefreshCcw className="animate-spin" size={16} /> Syncing...</>
                          ) : status === 'success' ? (
                            <><CheckCircle2 size={16} /> Sync Complete</>
                          ) : (
                            <><Save size={16} /> Commit to Master Ledger</>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </GlassCard>
              </div>
            </div>
          ) : (
            <GlassCard className="p-6">
              <h3 className="text-white font-medium mb-4 flex items-center gap-2">
                <History className="text-blue-400" size={18} />
                Import History
              </h3>
              <HistoryTab />
            </GlassCard>
          )}
        </main>
      </div>
    </div>
  );
}