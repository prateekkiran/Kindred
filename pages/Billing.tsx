
import React, { useState, useMemo } from 'react';
import { Claim, ClaimStatus, BillingRuleResult, Payment, Session, EVVLog, Client, Payer, PayerRate, Notification } from '../types';
import { FileText, AlertOctagon, CheckCircle2, DollarSign, Filter, RefreshCw, Send, XCircle, BrainCircuit, ArrowRight, BarChart2, PieChart, CreditCard, X, MousePointerClick, TrendingUp, Layers, Archive, Clock, CheckSquare, Square, Search, Sparkles, Mail, Tag, EyeOff, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart as RePieChart, Pie } from 'recharts';
import PaymentModal from '../components/PaymentModal';
import { analyzeDenialWithThinking, generateAppealLetter } from '../services/geminiService';

const CustomConfirm = ({ isOpen, message, onConfirm, onCancel }: { isOpen: boolean, message: string, onConfirm: () => void, onCancel: () => void }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 p-6 text-center">
                <div className="mx-auto w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mb-4">
                    <AlertTriangle size={24} />
                </div>
                <p className="text-stone-800 font-medium mb-6 whitespace-pre-wrap">{message}</p>
                <div className="flex gap-3">
                    <button onClick={onCancel} className="flex-1 py-2 bg-stone-100 text-stone-700 rounded-xl font-bold hover:bg-stone-200">Cancel</button>
                    <button onClick={() => { onConfirm(); onCancel(); }} className="flex-1 py-2 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700">Confirm</button>
                </div>
            </div>
        </div>
    );
};

const CustomAlert = ({ isOpen, message, onClose }: { isOpen: boolean, message: string, onClose: () => void }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 p-6 text-center">
                <div className="mx-auto w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mb-4">
                    <AlertTriangle size={24} />
                </div>
                <p className="text-stone-800 font-medium mb-6 whitespace-pre-wrap">{message}</p>
                <button onClick={onClose} className="w-full py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700">OK</button>
            </div>
        </div>
    );
};

interface BillingProps {
  claims: Claim[];
  setClaims: React.Dispatch<React.SetStateAction<Claim[]>>;
  sessions?: Session[];
  evvLogs?: EVVLog[];
  clients: Client[]; // Added for linking claim -> client -> payer
  payers: Payer[];   // Added for rule checking
  settings?: any;
  isPrivacyMode: boolean; // New prop for PHI scrubbing
  onNotificationCreate?: (notification: Omit<Notification, 'id' | 'timestamp' | 'isRead'>) => void;
}

const Billing: React.FC<BillingProps> = ({ claims, setClaims, sessions = [], evvLogs = [], clients = [], payers = [], isPrivacyMode, onNotificationCreate }) => {
  const [activeView, setActiveView] = useState<'QUEUE' | 'ANALYTICS'>('QUEUE');
  const [queueTab, setQueueTab] = useState<'WORKLIST' | 'PENDING' | 'CLOSED'>('WORKLIST');
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [isFixing, setIsFixing] = useState(false);
  const [isAnalyzingDenial, setIsAnalyzingDenial] = useState(false);
  const [isGeneratingAppeal, setIsGeneratingAppeal] = useState(false);
  const [appealLetter, setAppealLetter] = useState<string | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  
  const [confirmConfig, setConfirmConfig] = useState<{ isOpen: boolean, message: string, onConfirm: () => void } | null>(null);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  const showConfirm = (message: string, onConfirm: () => void) => {
      setConfirmConfig({ isOpen: true, message, onConfirm });
  };

  const showAlert = (msg: string) => setAlertMessage(msg);
  
  // Filters
  const [agingFilter, setAgingFilter] = useState<string | null>(null);
  const [payerFilter, setPayerFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Bulk Actions
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Helper to format name based on Privacy Mode
  const getDisplayName = (clientName: string) => {
      if (!isPrivacyMode) return clientName;
      const client = clients.find(c => c.name === clientName);
      return client ? client.alias : clientName.split(' ').map(n => n[0]).join('.') + '.';
  };

  // Status Badge Helper
  const getStatusBadge = (status: ClaimStatus) => {
    switch (status) {
      case ClaimStatus.PAID:
        return <span className="bg-emerald-100 text-emerald-800 text-xs px-2 py-1 rounded-full font-bold flex items-center w-fit"><CheckCircle2 size={12} className="mr-1"/> PAID</span>;
      case ClaimStatus.PARTIAL:
        return <span className="bg-teal-100 text-teal-800 text-xs px-2 py-1 rounded-full font-bold flex items-center w-fit"><Clock size={12} className="mr-1"/> PARTIAL</span>;
      case ClaimStatus.SUBMITTED:
        return <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full font-bold flex items-center w-fit"><Send size={12} className="mr-1"/> SUBMITTED</span>;
      case ClaimStatus.DENIED:
        return <span className="bg-inverse-01 text-inverse-02 text-xs px-2 py-1 rounded-full font-bold flex items-center w-fit"><XCircle size={12} className="mr-1"/> DENIED</span>;
      case ClaimStatus.NEEDS_FIX:
        return <span className="bg-amber-100 text-amber-800 text-xs px-2 py-1 rounded-full font-bold flex items-center w-fit"><AlertOctagon size={12} className="mr-1"/> NEEDS FIX</span>;
      case ClaimStatus.SCRUBBED:
        return <span className="bg-indigo-100 text-indigo-800 text-xs px-2 py-1 rounded-full font-bold flex items-center w-fit"><CheckCircle2 size={12} className="mr-1"/> CLEAN</span>;
      default:
        return <span className="bg-stone-100 text-stone-600 text-xs px-2 py-1 rounded-full font-bold flex items-center w-fit"><FileText size={12} className="mr-1"/> DRAFT</span>;
    }
  };

  // Analytics Data Preparation
  const agingData = useMemo(() => {
    const today = new Date();
    const buckets = { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 };
    
    claims.forEach(c => {
        if (c.status === ClaimStatus.PAID) return;
        const serviceDate = new Date(c.dateOfService);
        const diffDays = Math.floor((today.getTime() - serviceDate.getTime()) / (1000 * 3600 * 24));
        const balance = c.amount - (c.paidAmount || 0);

        if (diffDays <= 30) buckets['0-30'] += balance;
        else if (diffDays <= 60) buckets['31-60'] += balance;
        else if (diffDays <= 90) buckets['61-90'] += balance;
        else buckets['90+'] += balance;
    });

    return Object.entries(buckets).map(([name, value]) => ({ name, value }));
  }, [claims]);

  const payerMixData = useMemo(() => {
    const counts: Record<string, number> = {};
    claims.forEach(c => {
        counts[c.payer] = (counts[c.payer] || 0) + c.amount;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [claims]);
  
  const COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444'];

  const uniquePayers = useMemo(() => Array.from(new Set(claims.map(c => c.payer))), [claims]);

  // --- ADVANCED SCRUBBER ENGINE ---
  const runScrubber = (claim: Claim): BillingRuleResult[] => {
    const failures: BillingRuleResult[] = [];
    const session = sessions.find(s => s.id === claim.sessionId);
    const evv = evvLogs.find(e => e.sessionId === claim.sessionId);
    
    // 1. Resolve Data Hierarchy
    const client = clients.find(c => c.name === claim.clientName); 
    const payer = payers.find(p => p.name === claim.payer); 

    // 2. Clinical Documentation Checks
    if (session) {
        if (!session.notes || session.notes.length < 50) {
            failures.push({ passed: false, message: 'Clinical note length insufficient (<50 chars).', severity: 'critical' });
        }
        if (!session.signedByBCBA && claim.amount > 150) {
             failures.push({ passed: false, message: 'High-value claim missing Supervisor Signature.', severity: 'medium' });
        }
    }

    // 3. Payer Contract Checks (Crucial Upgrade)
    if (payer) {
        // A. Filing Limit
        const daysSinceService = Math.floor((Date.now() - new Date(claim.dateOfService).getTime()) / (1000 * 3600 * 24));
        if (daysSinceService > payer.filingLimitDays) {
            failures.push({ passed: false, message: `Timely filing limit exceeded (${payer.filingLimitDays} days).`, severity: 'critical' });
        }

        // B. Rate/Code Validation
        const contractRate = payer.rates.find(r => r.code === claim.cptCode);
        if (!contractRate) {
            failures.push({ passed: false, message: `Code ${claim.cptCode} not in contract with ${payer.name}.`, severity: 'critical' });
        } else {
            // C. Modifier Validation
            if (session && session.modifiers) {
                // Check if any selected modifier is NOT in the allowed list
                const invalidMods = session.modifiers.filter(m => !contractRate.allowedModifiers?.includes(m));
                if (invalidMods.length > 0) {
                    failures.push({ passed: false, message: `Invalid modifiers for ${payer.name}: ${invalidMods.join(', ')}`, severity: 'critical' });
                }
            }
        }
    }

    // 4. EVV Compliance
    if (evv) {
        if (!evv.gpsMatch) {
            failures.push({ passed: false, message: 'EVV GPS Mismatch flagged.', severity: 'critical' });
        }
        if (!evv.signatureCaptured) {
            failures.push({ passed: false, message: 'EVV Caregiver Signature missing.', severity: 'critical' });
        }
    } else if (payer?.type === 'MEDICAID') {
        failures.push({ passed: false, message: 'Missing EVV Log for Medicaid claim.', severity: 'critical' });
    }

    return failures;
  };

  const handleScrub = () => {
    setIsScrubbing(true);
    setTimeout(() => {
      let failedCount = 0;
      const updatedClaims = claims.map(c => {
        if (c.status === ClaimStatus.DRAFT || c.status === ClaimStatus.NEEDS_FIX) {
          const failures = runScrubber(c);
          if (failures.length > 0) failedCount++;
          return {
            ...c,
            scrubFailures: failures,
            status: failures.length > 0 ? ClaimStatus.NEEDS_FIX : ClaimStatus.SCRUBBED
          };
        }
        return c;
      });
      setClaims(updatedClaims);
      setIsScrubbing(false);
      
      if (failedCount > 0 && onNotificationCreate) {
        onNotificationCreate({
          title: 'Claim Scrubbing Failed',
          message: `${failedCount} claim(s) failed the scrubbing process and need attention.`,
          type: 'WARNING',
          category: 'BILLING',
          actionLabel: 'Review Claims'
        });
      }
    }, 1200);
  };

  const handleSubmit = (claimId: string) => {
    setClaims(prev => prev.map(c => c.id === claimId ? { ...c, status: ClaimStatus.SUBMITTED, submissionDate: new Date().toISOString() } : c));
  };

  const handleBulkSubmit = () => {
      const claimsToSubmit = claims.filter(c => selectedIds.has(c.id));
      if (claimsToSubmit.length === 0) return;

      showConfirm(`Submit ${claimsToSubmit.length} claims to clearinghouse?`, () => {
          setClaims(prev => prev.map(c => {
              if (selectedIds.has(c.id)) {
                  // Ensure we don't overwrite if already paid/closed, though unlikely in this view
                  if (c.status === ClaimStatus.PAID) return c;
                  return { 
                      ...c, 
                      status: ClaimStatus.SUBMITTED, 
                      submissionDate: new Date().toISOString() 
                  };
              }
              return c;
          }));
          setSelectedIds(new Set());
      });
  };

  const handleBulkPaid = () => {
      const claimsToPay = claims.filter(c => selectedIds.has(c.id));
      if (claimsToPay.length === 0) return;

      showConfirm(`Mark ${claimsToPay.length} claims as fully PAID? This will record a full payment for the outstanding balance.`, () => {
          setClaims(prev => prev.map(c => {
              if (selectedIds.has(c.id)) {
                  const outstanding = c.amount - (c.paidAmount || 0);
                  if (outstanding <= 0 && c.status === ClaimStatus.PAID) return c; // Already paid

                  const newPayment: Payment = {
                      id: Math.random().toString(36).substr(2, 9),
                      claimId: c.id,
                      amount: outstanding,
                      date: new Date().toISOString().split('T')[0],
                      referenceNumber: 'BULK-PAY',
                      type: 'CHECK'
                  };

                  return { 
                      ...c, 
                      status: ClaimStatus.PAID, 
                      paidAmount: c.amount,
                      payments: [...(c.payments || []), newPayment]
                  };
              }
              return c;
          }));
          setSelectedIds(new Set());
      });
  };
  
  const handleAnalyzeDenial = async (claim: Claim) => {
      setIsAnalyzingDenial(true);
      setAppealLetter(null); // Reset prev appeal
      
      const prediction = await analyzeDenialWithThinking(claim);
      
      if (prediction) {
          setClaims(prev => prev.map(c => c.id === claim.id ? { ...c, denialPrediction: prediction } : c));
          if (selectedClaim && selectedClaim.id === claim.id) {
              setSelectedClaim(prev => prev ? { ...prev, denialPrediction: prediction } : null);
          }
      }
      setIsAnalyzingDenial(false);
  };

  const handleGenerateAppeal = async (claim: Claim) => {
      if (!claim.denialPrediction?.reason) return;
      
      setIsGeneratingAppeal(true);
      const letter = await generateAppealLetter(claim, claim.denialPrediction.reason);
      setAppealLetter(letter);
      setIsGeneratingAppeal(false);
  };

  const handleAIFix = (claimId: string) => {
      setIsFixing(true);
      setTimeout(() => {
          setClaims(prev => prev.map(c => c.id === claimId ? { ...c, status: ClaimStatus.SUBMITTED, submissionDate: new Date().toISOString() } : c));
          setIsFixing(false);
          setSelectedClaim(null);
      }, 1500);
  };

  const handlePaymentSave = (payment: Payment) => {
    if (!selectedClaim) return;
    
    const updatedClaims = claims.map(c => {
        if (c.id === payment.claimId) {
            const newPaidAmount = (c.paidAmount || 0) + payment.amount;
            const isFullyPaid = newPaidAmount >= c.amount;
            return {
                ...c,
                paidAmount: newPaidAmount,
                status: isFullyPaid ? ClaimStatus.PAID : ClaimStatus.PARTIAL,
                payments: [...(c.payments || []), payment]
            };
        }
        return c;
    });
    setClaims(updatedClaims);
    setSelectedClaim(updatedClaims.find(c => c.id === selectedClaim.id) || null);
  };

  const handleAgingBarClick = (data: any) => {
      if (data && data.name) {
          setAgingFilter(data.name);
          setActiveView('QUEUE');
      }
  };

  const toggleSelect = (id: string) => {
      const newSet = new Set(selectedIds);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      setSelectedIds(newSet);
  };

  const stats = {
    cleanRate: Math.round((claims.filter(c => c.status === ClaimStatus.PAID || c.status === ClaimStatus.SCRUBBED).length / claims.length) * 100) || 0,
    totalDrafts: claims.filter(c => c.status === ClaimStatus.DRAFT).length,
    needsFix: claims.filter(c => c.status === ClaimStatus.NEEDS_FIX).length
  };

  const filteredClaims = useMemo(() => {
      const today = new Date();
      let list = claims;

      // Filter by Aging if active
      if (agingFilter) {
          list = list.filter(c => {
              if (c.status === ClaimStatus.PAID) return false;
              const serviceDate = new Date(c.dateOfService);
              const diffDays = Math.floor((today.getTime() - serviceDate.getTime()) / (1000 * 3600 * 24));
              
              if (agingFilter === '0-30') return diffDays <= 30;
              if (agingFilter === '31-60') return diffDays > 30 && diffDays <= 60;
              if (agingFilter === '61-90') return diffDays > 60 && diffDays <= 90;
              if (agingFilter === '90+') return diffDays > 90;
              return true;
          });
      }

      // Filter by Payer
      if (payerFilter !== 'ALL') {
          list = list.filter(c => c.payer === payerFilter);
      }

      // Search
      if (searchTerm) {
          list = list.filter(c => c.clientName.toLowerCase().includes(searchTerm.toLowerCase()) || c.id.includes(searchTerm));
      }

      // Filter by Workflow Tab
      if (queueTab === 'WORKLIST') {
          return list.filter(c => 
              c.status === ClaimStatus.DRAFT || 
              c.status === ClaimStatus.NEEDS_FIX || 
              c.status === ClaimStatus.SCRUBBED || 
              c.status === ClaimStatus.DENIED
          );
      } else if (queueTab === 'PENDING') {
          return list.filter(c => 
              c.status === ClaimStatus.SUBMITTED || 
              c.status === ClaimStatus.PARTIAL
          );
      } else if (queueTab === 'CLOSED') {
          return list.filter(c => c.status === ClaimStatus.PAID);
      }

      return list;
  }, [claims, agingFilter, queueTab, payerFilter, searchTerm]);

  // Robust Selection Logic
  const areAllVisibleSelected = filteredClaims.length > 0 && filteredClaims.every(c => selectedIds.has(c.id));

  const toggleSelectAll = () => {
      const newSet = new Set(selectedIds);
      if (areAllVisibleSelected) {
          // Deselect only visible
          filteredClaims.forEach(c => newSet.delete(c.id));
      } else {
          // Select only visible
          filteredClaims.forEach(c => newSet.add(c.id));
      }
      setSelectedIds(newSet);
  };

  return (
    <div className="p-6 w-full max-w-full h-full flex flex-col bg-warm-gray-10 animate-in fade-in duration-500">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Billing & AR Manager</h1>
          <p className="text-stone-500 mt-2">Revenue cycle oversight, claim scrubbing, and denial resolution.</p>
        </div>
        
        <div className="flex space-x-3">
             <div className="bg-stone-100 p-1 rounded-xl flex">
                 <button 
                    onClick={() => setActiveView('QUEUE')}
                    className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center transition-all ${activeView === 'QUEUE' ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
                    title="View claims list"
                 >
                     <FileText size={16} className="mr-2" /> Claims Queue
                 </button>
                 <button 
                    onClick={() => setActiveView('ANALYTICS')}
                    className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center transition-all ${activeView === 'ANALYTICS' ? 'bg-white text-indigo-600 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
                    title="View financial reports"
                 >
                     <BarChart2 size={16} className="mr-2" /> Financials
                 </button>
             </div>
             
             {activeView === 'QUEUE' && (
                <button 
                    onClick={handleScrub}
                    disabled={isScrubbing}
                    className="flex items-center space-x-2 bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 shadow-lg shadow-indigo-200"
                    title="Run validation checks on all draft claims"
                >
                    <RefreshCw size={18} className={isScrubbing ? 'animate-spin' : ''} />
                    <span>{isScrubbing ? 'Scrubbing...' : 'Scrub All Drafts'}</span>
                </button>
             )}
        </div>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-center justify-between" title="Percentage of claims ready for submission">
          <div>
            <p className="text-xs text-stone-500 uppercase font-bold tracking-wider">Clean Claim Rate</p>
            <h3 className="text-2xl font-bold text-emerald-600">{stats.cleanRate}%</h3>
          </div>
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600"><CheckCircle2 size={20} /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-center justify-between" title="Claims in Draft status">
          <div>
            <p className="text-xs text-stone-500 uppercase font-bold tracking-wider">Pending Drafts</p>
            <h3 className="text-2xl font-bold text-stone-700">{stats.totalDrafts}</h3>
          </div>
          <div className="p-3 bg-stone-50 rounded-xl text-stone-500"><FileText size={20} /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-center justify-between" title="Claims requiring correction">
          <div>
            <p className="text-xs text-stone-500 uppercase font-bold tracking-wider">Needs Fix</p>
            <h3 className="text-2xl font-bold text-amber-600">{stats.needsFix}</h3>
          </div>
          <div className="p-3 bg-amber-50 rounded-xl text-amber-600"><AlertOctagon size={20} /></div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-center justify-between" title="Total potential revenue from active claims">
          <div>
            <p className="text-xs text-stone-500 uppercase font-bold tracking-wider">Est. Revenue</p>
            <h3 className="text-2xl font-bold text-indigo-600">${claims.reduce((acc, c) => acc + c.amount, 0).toFixed(0)}</h3>
          </div>
          <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600"><DollarSign size={20} /></div>
        </div>
      </div>

      {activeView === 'QUEUE' ? (
        /* Claims List Table */
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm flex-1 overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-2 duration-300 relative">
            {/* Queue Tabs */}
            <div className="flex border-b border-stone-100 bg-white">
                <button 
                    onClick={() => { setQueueTab('WORKLIST'); setAgingFilter(null); setSelectedIds(new Set()); }}
                    className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-colors ${queueTab === 'WORKLIST' ? 'border-indigo-500 text-indigo-600 bg-indigo-50/20' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
                >
                    Worklist
                </button>
                <button 
                    onClick={() => { setQueueTab('PENDING'); setAgingFilter(null); setSelectedIds(new Set()); }}
                    className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-colors ${queueTab === 'PENDING' ? 'border-indigo-500 text-indigo-600 bg-indigo-50/20' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
                >
                    Pending Payer
                </button>
                <button 
                    onClick={() => { setQueueTab('CLOSED'); setAgingFilter(null); setSelectedIds(new Set()); }}
                    className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-colors ${queueTab === 'CLOSED' ? 'border-indigo-500 text-indigo-600 bg-indigo-50/20' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
                >
                    Closed
                </button>
            </div>

            <div className="p-4 border-b border-stone-100 flex items-center justify-between bg-stone-50">
                <div className="flex items-center space-x-3">
                    {/* Filters */}
                    <div className="relative" title="Filter by Insurance Payer">
                        <Filter size={16} className="absolute left-3 top-2.5 text-stone-400" />
                        <select 
                            value={payerFilter}
                            onChange={(e) => setPayerFilter(e.target.value)}
                            className="pl-9 pr-4 py-2 bg-white border border-stone-200 rounded-xl text-sm font-bold text-stone-600 outline-none hover:border-indigo-300 transition-colors"
                        >
                            <option value="ALL">All Payers</option>
                            {uniquePayers.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                    </div>

                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-2.5 text-stone-400" />
                        <input 
                            type="text"
                            placeholder="Search..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-9 pr-4 py-2 bg-white border border-stone-200 rounded-xl text-sm font-bold text-stone-600 outline-none hover:border-indigo-300 transition-colors w-40 focus:w-60"
                        />
                    </div>

                    {agingFilter && (
                        <div className="flex items-center bg-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg animate-in zoom-in-95 shadow-md">
                            Aging: {agingFilter} Days
                            <button onClick={() => setAgingFilter(null)} className="ml-2 hover:bg-indigo-700 rounded-full p-0.5 transition-colors"><X size={12}/></button>
                        </div>
                    )}
                </div>
                
                {selectedIds.size > 0 && (
                    <div className="flex items-center space-x-2 animate-in slide-in-from-right-4">
                        <span className="text-xs font-bold text-stone-500 mr-2">{selectedIds.size} selected</span>
                        
                        {queueTab === 'WORKLIST' && (
                            <button 
                                onClick={handleBulkSubmit}
                                className="flex items-center bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md hover:bg-indigo-700 transition-all"
                            >
                                <Send size={14} className="mr-2" />
                                Submit
                            </button>
                        )}
                        
                        <button 
                            onClick={handleBulkPaid}
                            className="flex items-center bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md hover:bg-emerald-700 transition-all"
                        >
                            <CreditCard size={14} className="mr-2" />
                            Mark Paid
                        </button>
                    </div>
                )}
            </div>
            
            <div className="overflow-y-auto flex-1">
            <table className="w-full text-left border-collapse">
                <thead>
                <tr className="text-stone-500 text-xs border-b border-stone-100 bg-stone-50/50 sticky top-0 z-10">
                    <th className="p-4 w-10">
                        <button onClick={toggleSelectAll} className="text-stone-400 hover:text-stone-600">
                            {areAllVisibleSelected ? <CheckSquare size={18} className="text-indigo-600" /> : <Square size={18} />}
                        </button>
                    </th>
                    <th className="p-4 font-medium">Claim ID</th>
                    <th className="p-4 font-medium">Client</th>
                    <th className="p-4 font-medium">Service Date</th>
                    <th className="p-4 font-medium">Payer</th>
                    <th className="p-4 font-medium">Amount</th>
                    <th className="p-4 font-medium">Balance</th>
                    <th className="p-4 font-medium">Status</th>
                    <th className="p-4 font-medium">Action</th>
                </tr>
                </thead>
                <tbody className="text-sm">
                {filteredClaims.length === 0 ? (
                    <tr>
                        <td colSpan={9} className="p-12 text-center text-stone-400 italic">
                            <div className="flex flex-col items-center">
                                <Archive size={32} className="mb-2 opacity-50" />
                                <p>No claims found in this view.</p>
                            </div>
                        </td>
                    </tr>
                ) : (
                    filteredClaims.map((claim) => (
                    <tr 
                    key={claim.id} 
                    onClick={() => setSelectedClaim(claim)}
                    className={`border-b border-stone-50 hover:bg-stone-50 cursor-pointer transition-colors ${selectedClaim?.id === claim.id ? 'bg-indigo-50 hover:bg-indigo-50' : ''}`}
                    >
                    <td className="p-4" onClick={(e) => { e.stopPropagation(); toggleSelect(claim.id); }}>
                        {selectedIds.has(claim.id) ? <CheckSquare size={18} className="text-indigo-600" /> : <Square size={18} className="text-stone-300 hover:text-stone-500" />}
                    </td>
                    <td className="p-4 font-mono text-stone-400">#{claim.id.substring(0,8)}</td>
                    <td className="p-4 font-medium text-stone-900 flex items-center">
                        {getDisplayName(claim.clientName)}
                        {isPrivacyMode && <EyeOff size={10} className="ml-1 text-stone-400" />}
                    </td>
                    <td className="p-4 text-stone-600">{new Date(claim.dateOfService).toLocaleDateString()}</td>
                    <td className="p-4 text-stone-600">{claim.payer}</td>
                    <td className="p-4 font-mono font-medium">${claim.amount.toFixed(2)}</td>
                    <td className="p-4 font-mono font-medium text-stone-500">
                        ${(claim.amount - (claim.paidAmount || 0)).toFixed(2)}
                    </td>
                    <td className="p-4">{getStatusBadge(claim.status)}</td>
                    <td className="p-4">
                        {claim.status === ClaimStatus.SCRUBBED && (
                        <button 
                            onClick={(e) => { e.stopPropagation(); handleSubmit(claim.id); }}
                            className="text-indigo-600 hover:text-indigo-800 font-medium text-xs flex items-center"
                        >
                            Submit <Send size={12} className="ml-1" />
                        </button>
                        )}
                        {claim.status === ClaimStatus.NEEDS_FIX && (
                        <span className="text-amber-600 text-xs font-medium flex items-center">
                            <AlertOctagon size={12} className="mr-1" /> Review
                        </span>
                        )}
                        {claim.status === ClaimStatus.DENIED && (
                        <span className="text-inverse-02 text-xs font-bold flex items-center bg-inverse-01 px-2 py-1 rounded w-fit border border-red-200">
                            AI Available
                        </span>
                        )}
                    </td>
                    </tr>
                )))}
                </tbody>
            </table>
            </div>
        </div>
      ) : (
          /* Financial Analytics View */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm group hover:border-indigo-200 transition-colors relative overflow-hidden">
                  <h3 className="text-lg font-bold text-stone-800 mb-1 flex items-center">
                      <BarChart2 size={20} className="mr-2 text-indigo-500" /> Accounts Receivable Aging
                  </h3>
                  <p className="text-xs text-stone-500 mb-4 flex items-center"><MousePointerClick size={12} className="mr-1"/> Click bars to filter claims queue</p>
                  
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                            data={agingData} 
                            layout="vertical" 
                            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                            onClick={(data) => {
                                if (data && data.activePayload && data.activePayload.length > 0) {
                                    handleAgingBarClick(data.activePayload[0].payload);
                                }
                            }}
                            cursor="pointer"
                        >
                            <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" width={80} tick={{fontSize: 12, fontWeight: 600, fill: '#6B7280'}} />
                            <Tooltip cursor={{fill: '#EEF2FF'}} formatter={(value: number) => [`$${value.toFixed(0)}`, 'Amount']} />
                            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={32} cursor="pointer">
                                {agingData.map((entry, index) => (
                                    <Cell 
                                        key={`cell-${index}`} 
                                        fill={index === 0 ? '#10B981' : index === 1 ? '#F59E0B' : '#EF4444'} 
                                        className="hover:opacity-80 transition-opacity cursor-pointer"
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                  </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                  <h3 className="text-lg font-bold text-stone-800 mb-4 flex items-center">
                      <PieChart size={20} className="mr-2 text-indigo-500" /> Revenue by Payer
                  </h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                        <RePieChart>
                            <Pie
                                data={payerMixData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                fill="#8884d8"
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {payerMixData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(value: number) => [`$${value.toFixed(0)}`, 'Revenue']} />
                        </RePieChart>
                    </ResponsiveContainer>
                    <div className="flex justify-center space-x-4 mt-2">
                        {payerMixData.map((entry, index) => (
                            <div key={index} className="flex items-center text-xs">
                                <span className="w-3 h-3 rounded-full mr-1" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                                {entry.name}
                            </div>
                        ))}
                    </div>
                  </div>
              </div>

              {/* Collections Performance Widget */}
              <div className="col-span-1 lg:col-span-2 bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                 <h3 className="text-lg font-bold text-stone-800 mb-4 flex items-center">
                    <TrendingUp size={20} className="mr-2 text-indigo-500" /> Collections Performance
                 </h3>
                 <div className="grid grid-cols-3 gap-6">
                     <div className="p-4 bg-stone-50 rounded-xl">
                        <span className="text-xs font-bold text-stone-400 uppercase">Avg Days to Pay</span>
                        <div className="text-2xl font-bold text-stone-800 mt-1">24 Days</div>
                        <div className="text-xs text-emerald-600 font-bold mt-1">↓ 2 days vs last month</div>
                     </div>
                     <div className="p-4 bg-stone-50 rounded-xl">
                        <span className="text-xs font-bold text-stone-400 uppercase">First Pass Yield</span>
                        <div className="text-2xl font-bold text-stone-800 mt-1">94%</div>
                        <div className="text-xs text-emerald-600 font-bold mt-1">↑ 1.2% vs last month</div>
                     </div>
                     <div className="p-4 bg-stone-50 rounded-xl">
                        <span className="text-xs font-bold text-stone-400 uppercase">Denial Rate</span>
                        <div className="text-2xl font-bold text-stone-800 mt-1">4.2%</div>
                        <div className="text-xs text-amber-600 font-bold mt-1">Industry Avg: 5-10%</div>
                     </div>
                 </div>
              </div>
          </div>
      )}

      {/* Slide-over Detail Panel */}
      {selectedClaim && (
        <div className="fixed inset-y-0 right-0 w-96 bg-white shadow-2xl border-l border-stone-200 z-50 p-6 flex flex-col transform transition-transform duration-300">
          <div className="flex justify-between items-start mb-6">
             <div>
               <h2 className="text-xl font-bold text-stone-900">Claim #{selectedClaim.id.substring(0,8)}</h2>
               <p className="text-sm text-stone-500">{selectedClaim.payer} • {selectedClaim.cptCode}</p>
             </div>
             <button onClick={() => setSelectedClaim(null)} className="text-stone-400 hover:text-stone-600">
               <XCircle size={24} />
             </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-6">
            
            {/* AI DENIAL RESOLUTION */}
            {selectedClaim.status === ClaimStatus.DENIED && (
                <div className="bg-inverse-01 border border-red-200 rounded-xl p-5 shadow-sm animate-in fade-in slide-in-from-right-4 duration-300">
                    <div className="flex items-center space-x-2 mb-3">
                        <BrainCircuit size={18} className="text-inverse-02" />
                        <h4 className="font-bold text-inverse-02 text-sm">Thinking Mode Analysis</h4>
                    </div>
                    {selectedClaim.denialPrediction ? (
                        <div className="space-y-3">
                            <div className="bg-white p-3 rounded-lg border border-red-100">
                                <span className="text-xs font-bold text-stone-500 uppercase block mb-1">Detected Root Cause</span>
                                <p className="text-sm font-medium text-stone-800">{selectedClaim.denialPrediction.reason}</p>
                            </div>
                            <div className="bg-support-01 p-3 rounded-lg border border-blue-200">
                                <span className="text-xs font-bold text-support-02 uppercase block mb-1">Recommended Fix</span>
                                <p className="text-sm font-medium text-blue-900">{selectedClaim.denialPrediction.suggestedAction}</p>
                            </div>
                            
                            {/* APPEAL LETTER GEN */}
                            {appealLetter ? (
                                <div className="bg-white border border-stone-200 rounded-lg p-3 mt-2">
                                    <h5 className="text-xs font-bold text-stone-700 uppercase mb-2 flex items-center">
                                        <Mail size={12} className="mr-1"/> Appeal Draft
                                    </h5>
                                    <textarea 
                                        readOnly 
                                        className="w-full h-32 text-xs text-stone-600 p-2 bg-stone-50 rounded border border-stone-100 resize-none outline-none"
                                        value={appealLetter}
                                    />
                                    <button className="w-full mt-2 bg-stone-900 text-white text-xs font-bold py-1.5 rounded hover:bg-stone-700">Copy to Clipboard</button>
                                </div>
                            ) : (
                                <button 
                                    onClick={() => handleGenerateAppeal(selectedClaim)}
                                    disabled={isGeneratingAppeal}
                                    className="w-full mt-2 bg-white border border-blue-200 text-blue-700 text-xs font-bold py-2 rounded-lg hover:bg-blue-50 transition-colors flex items-center justify-center"
                                >
                                    {isGeneratingAppeal ? <RefreshCw size={12} className="animate-spin mr-1"/> : <Mail size={12} className="mr-1"/>}
                                    Draft Appeal Letter
                                </button>
                            )}

                            <div className="flex justify-between items-center text-xs text-stone-500 mt-2">
                                <span className="flex items-center">
                                    <Sparkles size={12} className="mr-1 text-amber-500"/>
                                    Confidence: <strong>{selectedClaim.denialPrediction.confidenceScore}%</strong>
                                </span>
                                <span className="bg-stone-100 px-2 py-0.5 rounded text-stone-600">{selectedClaim.denialPrediction.rootCauseCategory}</span>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-4">
                            <p className="text-sm text-red-700 mb-3">Claim denied. Run deep analysis to identify fix.</p>
                            <button 
                                onClick={() => handleAnalyzeDenial(selectedClaim)}
                                disabled={isAnalyzingDenial}
                                className="w-full bg-white text-red-700 border border-red-200 py-2 rounded-lg text-sm font-bold hover:bg-red-50 transition-colors flex items-center justify-center shadow-sm"
                            >
                                {isAnalyzingDenial ? (
                                    <>
                                        <RefreshCw size={14} className="animate-spin mr-2"/> Thinking...
                                    </>
                                ) : (
                                    <>
                                        <BrainCircuit size={14} className="mr-2"/> Analyze with AI
                                    </>
                                )}
                            </button>
                        </div>
                    )}
                </div>
            )}

            <div className="bg-stone-50 p-4 rounded-xl border border-stone-100">
              <div className="flex justify-between mb-2">
                <span className="text-xs text-stone-500 uppercase tracking-wide">Status</span>
                {getStatusBadge(selectedClaim.status)}
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-xs text-stone-500 uppercase tracking-wide">Billed Amount</span>
                <span className="font-bold text-stone-900">${selectedClaim.amount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2">
                 <span className="text-xs text-stone-500 uppercase tracking-wide">Outstanding Balance</span>
                 <span className="font-bold text-stone-900">${(selectedClaim.amount - (selectedClaim.paidAmount || 0)).toFixed(2)}</span>
              </div>
            </div>

            {/* Payments List */}
            {selectedClaim.payments && selectedClaim.payments.length > 0 && (
                <div>
                    <h4 className="font-bold text-stone-800 mb-3 flex items-center">
                        <CreditCard size={16} className="text-emerald-500 mr-2" /> Payments
                    </h4>
                    <div className="space-y-2">
                        {selectedClaim.payments.map((p) => (
                            <div key={p.id} className="p-3 border border-stone-100 rounded-lg text-sm bg-stone-50 flex justify-between items-center">
                                <div>
                                    <p className="font-bold text-stone-700">${p.amount.toFixed(2)}</p>
                                    <p className="text-xs text-stone-400">{p.date}</p>
                                </div>
                                <div className="text-right">
                                    <span className="text-xs font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded">{p.type}</span>
                                    <p className="text-xs text-stone-400 mt-0.5">#{p.referenceNumber}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {selectedClaim.scrubFailures.length > 0 ? (
              <div>
                <h4 className="font-bold text-stone-800 mb-3 flex items-center">
                  <AlertOctagon size={16} className="text-amber-500 mr-2" />
                  Scrubber Issues
                </h4>
                <div className="space-y-3">
                  {selectedClaim.scrubFailures.map((fail, i) => (
                    <div key={i} className="bg-white border border-stone-200 p-3 rounded-lg text-sm shadow-sm flex items-start">
                      <XCircle size={16} className="text-red-500 mr-2 mt-0.5 flex-shrink-0" />
                      <div>
                          <p className="font-bold text-xs uppercase mb-1 text-red-700">{fail.severity} Priority</p>
                          <p className="text-stone-600">{fail.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : selectedClaim.status === ClaimStatus.SCRUBBED ? (
               <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-center">
                 <CheckCircle2 size={32} className="text-emerald-500 mx-auto mb-2" />
                 <p className="text-emerald-800 font-medium">Claim Passed Inspection</p>
                 <p className="text-emerald-600 text-xs">Ready for submission to clearinghouse.</p>
               </div>
            ) : null}
            
            <div className="border-t border-stone-100 pt-6">
               <h4 className="font-bold text-stone-800 mb-2">Session Data</h4>
               <p className="text-sm text-stone-600 mb-1">Service Date: {new Date(selectedClaim.dateOfService).toLocaleDateString()}</p>
               <p className="text-sm text-stone-600 mb-1">
                   Client: {getDisplayName(selectedClaim.clientName)}
                   {isPrivacyMode && <span className="ml-2 text-xs bg-indigo-100 text-indigo-700 px-1 rounded">PHI HIDDEN</span>}
               </p>
               {sessions.find(s => s.id === selectedClaim.sessionId)?.modifiers && (
                   <div className="flex items-center mt-2">
                       <Tag size={12} className="text-stone-400 mr-1" />
                       <span className="text-xs text-stone-500">Mods: {sessions.find(s => s.id === selectedClaim.sessionId)?.modifiers?.join(', ')}</span>
                   </div>
               )}
            </div>
          </div>
          
          <div className="pt-6 border-t border-stone-200 space-y-3">
             {selectedClaim.status === ClaimStatus.SUBMITTED || selectedClaim.status === ClaimStatus.PARTIAL || selectedClaim.status === ClaimStatus.DENIED ? (
                 <button 
                   onClick={() => setPaymentModalOpen(true)}
                   className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 flex items-center justify-center"
                 >
                   <CreditCard size={18} className="mr-2" /> Post Payment
                 </button>
             ) : null}

             {selectedClaim.status === ClaimStatus.SCRUBBED && (
                <button 
                  onClick={() => handleSubmit(selectedClaim.id)}
                  className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors"
                >
                  Submit Claim
                </button>
             )}
             {selectedClaim.status === ClaimStatus.DRAFT && (
                <button 
                  onClick={handleScrub}
                  className="w-full bg-stone-100 text-stone-700 py-3 rounded-xl font-bold hover:bg-stone-200 transition-colors"
                >
                  Validate Claim
                </button>
             )}
             {selectedClaim.status === ClaimStatus.DENIED && selectedClaim.denialPrediction && (
                 <button 
                    onClick={() => handleAIFix(selectedClaim.id)}
                    disabled={isFixing}
                    className="w-full bg-stone-900 text-white py-3 rounded-xl font-bold hover:bg-stone-800 transition-colors flex items-center justify-center shadow-lg"
                 >
                    {isFixing ? (
                        <>Applying Fix...</>
                    ) : (
                        <>
                            Apply AI Fix & Resubmit <ArrowRight size={16} className="ml-2" />
                        </>
                    )}
                 </button>
             )}
          </div>
        </div>
      )}

      {selectedClaim && (
          <PaymentModal 
             isOpen={paymentModalOpen}
             onClose={() => setPaymentModalOpen(false)}
             claim={selectedClaim}
             onSave={handlePaymentSave}
          />
      )}
    </div>
  );
};

export default Billing;
