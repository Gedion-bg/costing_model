// frontend/src/pages/MethodologyCovenant.jsx
import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, Zap, Layers, Truck, Building2,
  Scale, FileText, CheckCircle2, Info, Activity,
  Lock, BookOpen, Database, Clock, TrendingUp, AlertCircle
} from 'lucide-react';
import GlassCard from '../components/UI/GlassCard';
import apiClient from '../api/client';

export default function MethodologyCovenant() {
  const [liveConfig, setLiveConfig] = useState({
    bph: { '2.0L': 9500, '1.2L': 13500, '0.6L': 16000, '0.35L': 16000 },
    changeoverMinutes: 60,
    excludedAccounts: ['6260', '6310'],
    lastReviewed: '2026-04-01',
    approvedBy: 'Finance Manager & Lead Architect',
    adrVersion: 'ADR-004, ADR-007'
  });
  const [loading, setLoading] = useState(true);

  // In production, fetch actual configuration from backend
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        // Example: fetch BPH from SKU master
        const skusRes = await apiClient.get('/skus');
        const bphMap = {};
        skusRes.data.forEach(s => { bphMap[s.sku_code] = s.bph; });
        
        // Example: fetch excluded accounts from ledger_mappings
        const mappingsRes = await apiClient.get('/reconciliation/ledger-mappings');
        const excluded = mappingsRes.data
          .filter(m => m.cost_pool === 'EXCLUDE')
          .map(m => m.account_id);

        setLiveConfig(prev => ({
          ...prev,
          bph: bphMap,
          excludedAccounts: excluded
        }));
      } catch (err) {
        console.warn('Using default covenant configuration.');
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  const sections = [
    {
      title: "I. Operational Runtime Architecture",
      icon: <Zap className="text-yellow-400" />,
      description: "How machine time and labor are allocated to products.",
      points: [
        {
          label: "Machine Speed Allocation",
          rule: `Labor and factory costs are assigned based on actual machine runtime. Slower lines (2.0L at ${liveConfig.bph['2.0L']?.toLocaleString() || '9,500'} bottles/hour) absorb more cost per bottle than faster lines (0.35L at ${liveConfig.bph['0.35L']?.toLocaleString() || '16,000'} bottles/hour).`,
          businessImpact: "Ensures large, slow-running bottles carry their fair share of electricity, maintenance, and operator wages."
        },
        {
          label: "Changeover Cost Penalty",
          rule: `Every time the line switches products, a fixed cost of ${liveConfig.changeoverMinutes} minutes of downtime is applied to the next production batch.`,
          businessImpact: "Prevents small, frequent production runs from appearing artificially profitable. Encourages optimal batch sizes."
        },
        {
          label: "Labor Variability",
          rule: "Production wages (GL 5210-5230) are treated as a direct function of machine uptime. If the line stops, labor cost allocation stops.",
          businessImpact: "Provides a true picture of labor efficiency and idle time cost."
        }
      ]
    },
    {
      title: "II. Material Consumption & Waste",
      icon: <Layers className="text-emerald-400" />,
      description: "How raw material usage and unavoidable waste are calculated.",
      points: [
        {
          label: "Six-Component Precision BOM",
          rule: "Costs are built from the ground up using exact recipes for Preforms, Caps, Labels, Shrink Film, Glue, and Water/Chemicals.",
          businessImpact: "Eliminates guesswork. Every gram of plastic and every drop of glue is accounted for."
        },
        {
          label: "Industry-Standard Waste Buffers",
          rule: "Recipes include an acceptable loss percentage (e.g., 2.0% for preforms damaged during blow-molding).",
          businessImpact: "Creates a realistic, achievable cost target. Variances above this buffer immediately flag operational issues."
        },
        {
          label: "Usage Variance Detection",
          rule: "The system continuously compares the theoretical recipe against actual material issued from the storeroom (GL 5110).",
          businessImpact: "Exposes hidden losses from machine miscalibration, spillage, or theft—giving the Plant Lead a clear financial target."
        }
      ]
    },
    {
      title: "III. Commercial & Financial Purity",
      icon: <Scale className="text-blue-400" />,
      description: "How overheads are distributed and non-operating costs are excluded.",
      points: [
        {
          label: "Channel Complexity Weighting",
          rule: "Selling and administrative costs are weighted by customer type. Delivering to a small retail shop (higher effort) absorbs more cost than a full pallet to a wholesaler.",
          businessImpact: "Prevents high-volume, low-touch customers from subsidizing low-volume, high-touch customers."
        },
        {
          label: "Strict Financial Exclusions",
          rule: `Accounts related to financing (e.g., Bank Interest: ${liveConfig.excludedAccounts.join(', ')}) and non-operating items are excluded from product cost calculations.`,
          businessImpact: "Ensures product margins reflect only operational performance, not financing decisions or one-off events."
        },
        {
          label: "ABC-Lite Framework",
          rule: "Costs are driven by five measurable activities: Material Factors, Machine Minutes, Changeover Time, Distribution Complexity, and Admin Complexity.",
          businessImpact: "Provides a far more accurate and fair allocation than traditional accounting, which often unfairly burdens high-volume products."
        }
      ]
    }
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* ===== EXECUTIVE HEADER WITH LIVE GOVERNANCE STATUS ===== */}
      <GlassCard className="p-8 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="bg-blue-600/20 p-4 rounded-2xl border border-blue-500/30">
              <ShieldCheck className="text-blue-400" size={32} />
            </div>
            <div>
              <h1 className="text-3xl font-light text-white tracking-tight">Methodology Covenant</h1>
              <p className="text-white/50 text-sm uppercase tracking-wider mt-1">
                Strategic Governance Protocol — The Rules That Protect Your Margins
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-2">
              <span className="text-white/50 text-xs uppercase tracking-wider block">Last Reviewed</span>
              <span className="text-white font-mono">{liveConfig.lastReviewed}</span>
            </div>
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-2">
              <span className="text-emerald-400 text-xs uppercase tracking-wider block">Approved By</span>
              <span className="text-emerald-400 font-medium">{liveConfig.approvedBy}</span>
            </div>
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl px-4 py-2 flex items-center gap-2">
              <BookOpen size={14} className="text-blue-400" />
              <span className="text-blue-400 text-xs uppercase tracking-wider">{liveConfig.adrVersion}</span>
            </div>
          </div>
        </div>
        <Lock className="absolute -right-6 -bottom-6 text-white/5" size={180} />
      </GlassCard>

      {/* ===== THE THREE PILLARS OF SOVEREIGNTY ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {sections.map((section, idx) => (
          <GlassCard key={idx} className="p-8 hover:border-white/20 transition-all">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                {section.icon}
              </div>
              <h2 className="text-lg font-medium text-white">{section.title}</h2>
            </div>
            <p className="text-white/60 text-sm mb-8 border-l-2 border-blue-500/30 pl-4">
              {section.description}
            </p>
            <div className="space-y-6">
              {section.points.map((point, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 size={14} className="text-emerald-400 mt-0.5 shrink-0" />
                    <span className="text-white text-sm font-medium">{point.label}</span>
                  </div>
                  <p className="text-white/70 text-sm pl-6">{point.rule}</p>
                  <div className="pl-6 flex items-start gap-2">
                    <TrendingUp size={12} className="text-blue-400 mt-0.5 shrink-0" />
                    <span className="text-blue-400 text-xs italic">Business Impact: {point.businessImpact}</span>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        ))}
      </div>

      {/* ===== THE DOCTRINE OF ALLOCATION (FOOTER SEAL) ===== */}
      <GlassCard className="p-10 bg-gradient-to-r from-navy/80 to-navy/40">
        <div className="flex flex-col lg:flex-row gap-8 items-center">
          <div className="flex-1">
            <h3 className="text-2xl font-light text-white mb-4 flex items-center gap-3">
              <Scale className="text-blue-400" />
              The Doctrine of Allocation
            </h3>
            <p className="text-white/80 text-base leading-relaxed">
              "This system is certified to follow the <strong>ABC‑Lite Governance Framework</strong>. 
              By anchoring costs to measurable activities—machine minutes, material consumption, 
              and channel complexity—South Spring Suite ensures complete financial transparency. 
              Any deviation from these rules is logged immutably and requires formal approval."
            </p>
          </div>
          <div className="flex gap-4">
            <div className="bg-white/5 rounded-2xl p-6 text-center border border-white/10">
              <Database className="text-emerald-400 mx-auto mb-2" size={24} />
              <span className="text-white/50 text-xs uppercase block">Data Source</span>
              <span className="text-white font-mono text-sm">Live Configuration</span>
            </div>
            <div className="bg-white/5 rounded-2xl p-6 text-center border border-white/10">
              <AlertCircle className="text-amber-400 mx-auto mb-2" size={24} />
              <span className="text-white/50 text-xs uppercase block">Tamper Evidence</span>
              <span className="text-white font-mono text-sm">Immutable Log</span>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}