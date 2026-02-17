
import React, { useState, useMemo, useEffect } from 'react';
import { Claim, ClaimStatus, BillingRuleResult, Payment, Session, EVVLog, Client, Payer, PayerRate } from '../types';
import { FileText, AlertOctagon, CheckCircle2, DollarSign, Filter, RefreshCw, Send, XCircle, BrainCircuit, ArrowRight, BarChart2, PieChart, CreditCard, X, MousePointerClick, TrendingUp, Layers, Archive, Clock, CheckSquare, Square, Search, Sparkles, Mail, Tag, EyeOff, ShieldAlert, ArrowUpRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart as RePieChart, Pie } from 'recharts';
import PaymentModal from '../components/PaymentModal';
import { analyzeDenialWithThinking, generateAppealLetter, predictClaimRisk } from '../services/geminiService';
import { upsertClaim } from '../services/dataService';
import { SpotlightCard, CountUp, BlurFade } from '../components/ReactBits';

interface BillingProps {
  claims: Claim[];
  setClaims: React.Dispatch<React.SetStateAction<Claim[]>>;
  sessions?: Session[];
  evvLogs?: EVVLog[];
  clients: Client[];
  payers: Payer[];
  settings?: any;
  isPrivacyMode: boolean;
  onNavigate?: (tab: string, resourceId?: string) => void;
  onUpdateSession?: (session: Session) => void;
  initialClaimId?: string | null;
}

// Helper to generate UUIDs
const generateUUID = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
};

const Billing: React.FC<BillingProps> = ({ 
    claims, 
    setClaims, 
    sessions = [], 
    evvLogs = [], 
    clients = [], 
    payers = [], 
    isPrivacyMode,
    onNavigate,
    onUpdateSession,
    initialClaimId
}) => {
  const [activeView, setActiveView] = useState<'QUEUE' | 'ANALYTICS'>('QUEUE');
  const [queueTab, setQueueTab] = useState<'WORKLIST' | 'PENDING' | 'CLOSED'>('WORKLIST');
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [isFixing, setIsFixing] = useState(false);
  const [isAnalyzingDenial, setIsAnalyzingDenial] = useState(false);
  const [isGeneratingAppeal, setIsGeneratingAppeal] = useState(false);
  const [appealLetter, setAppealLetter] = useState<string | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  
  const [agingFilter, setAgingFilter] = useState<string | null>(null);
  const [payerFilter, setPayerFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Deep Link Effect
  useEffect(() => {
      if (initialClaimId) {
          const found = claims.find(c => c.id === initialClaimId);
          if (found) {
              setSelectedClaim(found);
              setActiveView('QUEUE');
              // Ensure we are on the right tab to see it in the background list
              if (found.status === 'PAID') setQueueTab('CLOSED');
              else if (found.status === 'SUBMITTED' || found.status === 'PARTIAL') setQueueTab('PENDING');
              else setQueueTab('WORKLIST');
          }
      }
  }, [initialClaimId, claims]);

  const getDisplayName = (clientName: string) => {
      if (!isPrivacyMode) return clientName;
      const client = clients.find(c => c.name === clientName);
      return client ? client.alias : clientName.split(' ').map(n => n[0]).join('.') + '.';
  };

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

  const runScrubber = (claim: Claim): BillingRuleResult[] => {
    const failures: BillingRuleResult[] = [];
    const session = sessions.find(s => s.id === claim.sessionId);
    const evv = evvLogs.find(e => e.sessionId === claim.sessionId);
    const payer = payers.find(p => p.name === claim.payer); 

    if (session) {
        if (!session.notes || session.notes.length < 50) failures.push({ passed: false, message: 'Clinical note length insufficient.', severity: 'critical' });
        if (!session.signedByBCBA && claim.amount > 150) failures.push({ passed: false, message: 'High-value claim missing Supervisor Signature.', severity: 'medium' });
    }
    if (payer) {
        const days = Math.floor((Date.now() - new Date(claim.dateOfService).getTime()) / (1000 * 3600 * 24));
        if (days > payer.filingLimitDays) failures.push({ passed: false, message: `Filing limit exceeded (${payer.filingLimitDays} days).`, severity: 'critical' });
        const rate = payer.rates.find(r => r.code === claim.cptCode);
        if (!rate) failures.push({ passed: false, message: `Code ${claim.cptCode} not in contract.`, severity: 'critical' });
    }
    if (evv) {
        if (!evv.gpsMatch) failures.push({ passed: false, message: 'EVV GPS Mismatch flagged.', severity: 'critical' });
        if (!evv.signatureCaptured) failures.push({ passed: false, message: 'EVV Caregiver Signature missing.', severity: 'critical' });
    } else if (payer?.type === 'MEDICAID') {
        failures.push({ passed: false, message: 'Missing EVV Log for Medicaid claim.', severity: 'critical' });
    }
    return failures;
  };

  const handleScrub = async () => {
    setIsScrubbing(true);
    const claimsToProcess = claims.map(async (c) => {
        if (c.status === ClaimStatus.DRAFT || c.status === ClaimStatus.NEEDS_FIX) {
            const failures = runScrubber(c);
            let updatedClaim = { ...c, scrubFailures: failures, status: failures.length > 0 ? ClaimStatus.NEEDS_FIX : ClaimStatus.SCRUBBED };
            if (failures.length === 0 && c.amount > 100) {
                const session = sessions.find(s => s.id === c.sessionId);
                if (session) {
                    const aiResult = await predictClaimRisk(c, session.notes);
                    updatedClaim = { ...updatedClaim, aiRiskScore: aiResult.riskScore, aiRiskReason: aiResult.riskReason, status: aiResult.riskScore > 80 ? ClaimStatus.NEEDS_FIX : ClaimStatus.SCRUBBED };
                }
            }
            // PERSIST CHANGE
            await upsertClaim(updatedClaim);
            return updatedClaim;
        }
        return c;
    });
    const results = await Promise.all(claimsToProcess);
    setClaims(results);
    setIsScrubbing(false);
  };

  const handleSubmit = async (claimId: string) => {
    const claim = claims.find(c => c.id === claimId);
    if (!claim) return;
    const updated = { ...claim, status: ClaimStatus.SUBMITTED, submissionDate: new Date().toISOString() };
    await upsertClaim(updated);
    setClaims(prev => prev.map(c => c.id === claimId ? updated : c));
  };

  const handleBulkSubmit = async () => {
      const claimsToSubmit = claims.filter(c => selectedIds.has(c.id));
      if (claimsToSubmit.length === 0) return;
      if (confirm(`Submit ${claimsToSubmit.length} claims?`)) {
          // Process sequentially or in parallel, but persist each
          const updates = await Promise.all(claims.map(async (c) => {
              if (selectedIds.has(c.id) && c.status !== ClaimStatus.PAID) {
                  const updated = { ...c, status: ClaimStatus.SUBMITTED, submissionDate: new Date().toISOString() };
                  await upsertClaim(updated);
                  return updated;
              }
              return c;
          }));
          
          setClaims(updates);
          setSelectedIds(new Set());
      }
  };

  const handleBulkPaid = async () => {
      const claimsToPay = claims.filter(c => selectedIds.has(c.id));
      if (claimsToPay.length === 0) return;
      if (confirm(`Mark ${claimsToPay.length} claims as PAID?`)) {
          const updates = await Promise.all(claims.map(async (c) => {
              if (selectedIds.has(c.id)) {
                  const outstanding = c.amount - (c.paidAmount || 0);
                  if (outstanding <= 0 && c.status === ClaimStatus.PAID) return c;
                  const newPayment: Payment = { id: generateUUID(), claimId: c.id, amount: outstanding, date: new Date().toISOString().split('T')[0], referenceNumber: 'BULK', type: 'CHECK' };
                  // Note: Payments should ideally be saved to a payments table, but for now we update the claim json/structure if necessary or just status
                  const updated = { ...c, status: ClaimStatus.PAID, paidAmount: c.amount, payments: [...(c.payments || []), newPayment] };
                  await upsertClaim(updated);
                  return updated;
              }
              return c;
          }));
          
          setClaims(updates);
          setSelectedIds(new Set());
      }
  };
  
  const handleAnalyzeDenial = async (claim: Claim) => {
      setIsAnalyzingDenial(true);
      setAppealLetter(null);
      const prediction = await analyzeDenialWithThinking(claim);
      if (prediction) {
          const updated = { ...claim, denialPrediction: prediction };
          await upsertClaim(updated);
          setClaims(prev => prev.map(c => c.id === claim.id ? updated : c));
          if (selectedClaim && selectedClaim.id === claim.id) setSelectedClaim(updated);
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

  const handleAIFix = async (claim: Claim) => {
      if (!claim.denialPrediction || !onUpdateSession) return;
      setIsFixing(true);
      const action = claim.denialPrediction.suggestedAction.toLowerCase();
      const session = sessions.find(s => s.id === claim.sessionId);
      if (session) {
          let updatedSession = { ...session };
          let fixApplied = false;
          if (action.match(/modifier\s+([a-zA-Z0-9]+)/i)) {
              const mod = action.match(/modifier\s+([a-zA-Z0-9]+)/i)![1].toUpperCase();
              if (!updatedSession.modifiers?.includes(mod)) { updatedSession.modifiers = [...(updatedSession.modifiers || []), mod]; fixApplied = true; }
          }
          if (action.match(/code\s+(\d{5})/i)) {
              updatedSession.serviceCode = action.match(/code\s+(\d{5})/i)![1]; fixApplied = true;
          }
          if (fixApplied) {
              onUpdateSession(updatedSession);
              await new Promise(resolve => setTimeout(resolve, 1000));
              
              const updatedClaim = { ...claim, status: ClaimStatus.SUBMITTED, submissionDate: new Date().toISOString(), aiRiskReason: undefined, aiRiskScore: undefined };
              await upsertClaim(updatedClaim);
              
              setClaims(prev => prev.map(c => c.id === claim.id ? updatedClaim : c));
              setSelectedClaim(null);
          } else alert("AI could not apply the fix.");
      }
      setIsFixing(false);
  };

  const handlePaymentSave = async (payment: Payment) => {
    if (!selectedClaim) return;
    
    // Optimistic update
    const updatedClaims = claims.map(c => {
        if (c.id === payment.claimId) {
            const newPaid = (c.paidAmount || 0) + payment.amount;
            return { ...c, paidAmount: newPaid, status: newPaid >= c.amount ? ClaimStatus.PAID : ClaimStatus.PARTIAL, payments: [...(c.payments || []), payment] };
        }
        return c;
    });
    setClaims(updatedClaims);
    
    const updatedClaim = updatedClaims.find(c => c.id === selectedClaim.id);
    if (updatedClaim) {
        await upsertClaim(updatedClaim);
        setSelectedClaim(updatedClaim);
    }
  };

  const handleAgingBarClick = (data: any) => { if (data?.name) { setAgingFilter(data.name); setActiveView('QUEUE'); } };
  const toggleSelect = (id: string) => { const newSet = new Set(selectedIds); if (newSet.has(id)) newSet.delete(id); else newSet.add(id); setSelectedIds(newSet); };
  const toggleSelectAll = () => {
      const newSet = new Set(selectedIds);
      if (filteredClaims.length > 0 && filteredClaims.every(c => selectedIds.has(c.id))) filteredClaims.forEach(c => newSet.delete(c.id));
      else filteredClaims.forEach(c => newSet.add(c.id));
      setSelectedIds(newSet);
  };

  const filteredClaims = useMemo(() => {
      const today = new Date();
      let list = claims;
      if (agingFilter) list = list.filter(c => {
          if (c.status === ClaimStatus.PAID) return false;
          const days = Math.floor((today.getTime() - new Date(c.dateOfService).getTime()) / (1000 * 3600 * 24));
          if (agingFilter === '0-30') return days <= 30;
          if (agingFilter === '31-60') return days > 30 && days <= 60;
          if (agingFilter === '61-90') return days > 60 && days <= 90;
          return days > 90;
      });
      if (payerFilter !== 'ALL') list = list.filter(c => c.payer === payerFilter);
      if (searchTerm) list = list.filter(c => c.clientName.toLowerCase().includes(searchTerm.toLowerCase()) || c.id.includes(searchTerm));
      if (queueTab === 'WORKLIST') return list.filter(c => ['DRAFT','NEEDS_FIX','SCRUBBED','DENIED'].includes(c.status));
      if (queueTab === 'PENDING') return list.filter(c => ['SUBMITTED','PARTIAL'].includes(c.status));
      return list.filter(c => c.status === ClaimStatus.PAID);
  }, [claims, agingFilter, queueTab, payerFilter, searchTerm]);

  const areAllVisibleSelected = filteredClaims.length > 0 && filteredClaims.every(c => selectedIds.has(c.id));

  return (
    <div className="p-6 w-full max-w-full h-full flex flex-col bg-warm-gray-10 animate-in fade-in duration-500">
      <header className="flex justify-between items-center mb-8">
        <div><h1 className="text-3xl font-bold text-stone-900">Billing & AR Manager</h1><p className="text-stone-500 mt-2">Revenue cycle oversight.</p></div>
        <div className="flex space-x-3">
             <div className="bg-stone-100 p-1 rounded-xl flex">
                 <button onClick={() => setActiveView('QUEUE')} className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center transition-all ${activeView === 'QUEUE' ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500'}`}><FileText size={16} className="mr-2" /> Claims Queue</button>
                 <button onClick={() => setActiveView('ANALYTICS')} className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center transition-all ${activeView === 'ANALYTICS' ? 'bg-white text-indigo-600 shadow-sm' : 'text-stone-500'}`}><BarChart2 size={16} className="mr-2" /> Financials</button>
             </div>
             {activeView === 'QUEUE' && (
                <button onClick={handleScrub} disabled={isScrubbing} className="flex items-center space-x-2 bg-indigo-600 text-white px-5 py-2 rounded-xl font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 shadow-lg">
                    <RefreshCw size={18} className={isScrubbing ? 'animate-spin' : ''} /><span>{isScrubbing ? 'Analyzing...' : 'Deep Scrub (AI)'}</span>
                </button>
             )}
        </div>
      </header>

      {/* KPI Row (Simplified for Brevity) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <BlurFade delay={0.1}>
        <SpotlightCard className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm h-full" spotlightColor="rgba(16, 185, 129, 0.1)">
          <div className="flex justify-between">
            <div><p className="text-xs text-stone-500 font-bold uppercase">Clean Rate</p><h3 className="text-2xl font-bold text-emerald-600">{(Math.round((claims.filter(c => ['PAID','SCRUBBED'].includes(c.status)).length / claims.length) * 100) || 0)}%</h3></div>
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600"><CheckCircle2 size={20}/></div>
          </div>
        </SpotlightCard>
        </BlurFade>
        
        <BlurFade delay={0.2}>
        <SpotlightCard className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm h-full" spotlightColor="rgba(245, 158, 11, 0.1)">
          <div className="flex justify-between">
            <div><p className="text-xs text-stone-500 font-bold uppercase">Needs Fix</p><h3 className="text-2xl font-bold text-amber-600">{claims.filter(c => c.status === 'NEEDS_FIX').length}</h3></div>
            <div className="p-3 bg-amber-50 rounded-xl text-amber-600"><AlertOctagon size={20}/></div>
          </div>
        </SpotlightCard>
        </BlurFade>

        <BlurFade delay={0.3}>
        <SpotlightCard className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm h-full" spotlightColor="rgba(99, 102, 241, 0.1)">
          <div className="flex justify-between">
            <div><p className="text-xs text-stone-500 font-bold uppercase">Revenue</p><h3 className="text-2xl font-bold text-indigo-600">$<CountUp to={claims.reduce((acc,c) => acc + c.amount, 0)} decimals={0} /></h3></div>
            <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600"><DollarSign size={20}/></div>
          </div>
        </SpotlightCard>
        </BlurFade>
      </div>

      {activeView === 'QUEUE' ? (
        <BlurFade delay={0.4}>
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm flex-1 overflow-hidden flex flex-col animate-in fade-in relative">
            <div className="flex border-b border-stone-100 bg-white">
                {['WORKLIST', 'PENDING', 'CLOSED'].map(tab => (
                    <button key={tab} onClick={() => { setQueueTab(tab as any); setAgingFilter(null); setSelectedIds(new Set()); }} className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-colors ${queueTab === tab ? 'border-indigo-500 text-indigo-600 bg-indigo-50/20' : 'border-transparent text-stone-500'}`}>{tab}</button>
                ))}
            </div>
            <div className="p-4 border-b border-stone-100 flex items-center justify-between bg-stone-50">
                <div className="flex items-center space-x-3">
                    <select value={payerFilter} onChange={(e) => setPayerFilter(e.target.value)} className="pl-2 pr-4 py-2 bg-white border border-stone-200 rounded-xl text-sm font-bold text-stone-600 outline-none">
                        <option value="ALL">All Payers</option>{uniquePayers.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                    <input type="text" placeholder="Search..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-3 pr-4 py-2 bg-white border border-stone-200 rounded-xl text-sm font-bold text-stone-600 outline-none w-40 focus:w-60"/>
                    {agingFilter && <div className="flex items-center bg-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg">Aging: {agingFilter} Days <button onClick={() => setAgingFilter(null)}><X size={12} className="ml-2"/></button></div>}
                </div>
                {selectedIds.size > 0 && <div className="flex items-center space-x-2"><span className="text-xs font-bold text-stone-500 mr-2">{selectedIds.size} selected</span>{queueTab === 'WORKLIST' && <button onClick={handleBulkSubmit} className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-bold">Submit</button>}<button onClick={handleBulkPaid} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-bold">Mark Paid</button></div>}
            </div>
            <div className="overflow-y-auto flex-1">
            <table className="w-full text-left border-collapse">
                <thead><tr className="text-stone-500 text-xs border-b border-stone-100 bg-stone-50/50 sticky top-0 z-10">
                    <th className="p-4 w-10"><button onClick={toggleSelectAll} className="text-stone-400 hover:text-stone-600">{areAllVisibleSelected ? <CheckSquare size={18} className="text-indigo-600"/> : <Square size={18}/>}</button></th>
                    <th className="p-4">Claim ID</th><th className="p-4">Client</th><th className="p-4">Service Date</th><th className="p-4">Payer</th><th className="p-4">Amount</th><th className="p-4">Risk</th><th className="p-4">Status</th><th className="p-4">Action</th>
                </tr></thead>
                <tbody className="text-sm">
                {filteredClaims.length === 0 ? <tr><td colSpan={9} className="p-12 text-center text-stone-400 italic">No claims found.</td></tr> : filteredClaims.map((claim) => (
                    <tr key={claim.id} onClick={() => setSelectedClaim(claim)} className={`border-b border-stone-50 hover:bg-stone-50 cursor-pointer ${selectedClaim?.id === claim.id ? 'bg-indigo-50' : ''}`}>
                        <td className="p-4" onClick={(e) => { e.stopPropagation(); toggleSelect(claim.id); }}>{selectedIds.has(claim.id) ? <CheckSquare size={18} className="text-indigo-600"/> : <Square size={18} className="text-stone-300"/>}</td>
                        <td className="p-4 font-mono text-stone-400">#{claim.id.substring(0,8)}</td>
                        <td className="p-4 font-medium text-stone-900 flex items-center">{getDisplayName(claim.clientName)}{isPrivacyMode && <EyeOff size={10} className="ml-1 text-stone-400"/>}</td>
                        <td className="p-4 text-stone-600">{new Date(claim.dateOfService).toLocaleDateString()}</td>
                        <td className="p-4 text-stone-600">{claim.payer}</td>
                        <td className="p-4 font-mono font-medium">${claim.amount.toFixed(2)}</td>
                        <td className="p-4">{claim.aiRiskScore !== undefined ? <span className={`text-xs font-bold px-2 py-0.5 rounded ${claim.aiRiskScore > 50 ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>{claim.aiRiskScore}/100</span> : '-'}</td>
                        <td className="p-4">{getStatusBadge(claim.status)}</td>
                        <td className="p-4">{claim.status === 'SCRUBBED' && <button onClick={(e) => {e.stopPropagation(); handleSubmit(claim.id);}} className="text-indigo-600 text-xs font-medium">Submit</button>}</td>
                    </tr>
                ))}
                </tbody>
            </table>
            </div>
        </div>
        </BlurFade>
      ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">
              <BlurFade delay={0.4}>
              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                  <h3 className="text-lg font-bold text-stone-800 mb-1 flex items-center"><BarChart2 size={20} className="mr-2 text-indigo-500"/> AR Aging</h3>
                  <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={agingData} layout="vertical" onClick={(data) => { if (data?.activePayload?.[0]) handleAgingBarClick(data.activePayload[0].payload); }} cursor="pointer"><CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} /><XAxis type="number" hide /><YAxis dataKey="name" type="category" width={80} tick={{fontSize: 12, fontWeight: 600}} /><Tooltip cursor={{fill: '#EEF2FF'}} /><Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={32}><Cell fill="#10B981"/><Cell fill="#F59E0B"/><Cell fill="#EF4444"/><Cell fill="#7F1D1D"/></Bar></BarChart></ResponsiveContainer></div>
              </div>
              </BlurFade>
              <BlurFade delay={0.5}>
              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                  <h3 className="text-lg font-bold text-stone-800 mb-4 flex items-center"><PieChart size={20} className="mr-2 text-indigo-500"/> Revenue by Payer</h3>
                  <div className="h-72"><ResponsiveContainer width="100%" height="100%"><RePieChart><Pie data={payerMixData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} fill="#8884d8" paddingAngle={5} dataKey="value">{payerMixData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}</Pie><Tooltip /></RePieChart></ResponsiveContainer></div>
              </div>
              </BlurFade>
          </div>
      )}

      {selectedClaim && (
        <div className="fixed inset-y-0 right-0 w-96 bg-white shadow-2xl border-l border-stone-200 z-50 p-6 flex flex-col transform transition-transform duration-300">
          <div className="flex justify-between items-start mb-6">
             <div><h2 className="text-xl font-bold text-stone-900">Claim #{selectedClaim.id.substring(0,8)}</h2><p className="text-sm text-stone-500">{selectedClaim.payer} • {selectedClaim.cptCode}</p></div>
             <button onClick={() => setSelectedClaim(null)} className="text-stone-400 hover:text-stone-600"><XCircle size={24} /></button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-6">
            {selectedClaim.status === 'DENIED' && (
                <div className="bg-inverse-01 border border-red-200 rounded-xl p-5 shadow-sm animate-in fade-in">
                    <div className="flex items-center space-x-2 mb-3"><BrainCircuit size={18} className="text-inverse-02" /><h4 className="font-bold text-inverse-02 text-sm">Thinking Mode Analysis</h4></div>
                    {selectedClaim.denialPrediction ? (
                        <div className="space-y-3">
                            <div className="bg-white p-3 rounded-lg border border-red-100"><p className="text-sm font-medium text-stone-800">{selectedClaim.denialPrediction.reason}</p></div>
                            <div className="bg-support-01 p-3 rounded-lg border border-blue-200"><p className="text-sm font-medium text-blue-900">{selectedClaim.denialPrediction.suggestedAction}</p></div>
                            {appealLetter ? (
                                <div className="bg-white border border-stone-200 rounded-lg p-3 mt-2"><textarea readOnly className="w-full h-32 text-xs text-stone-600 p-2 bg-stone-50 rounded border border-stone-100 resize-none outline-none" value={appealLetter} /><button className="w-full mt-2 bg-stone-900 text-white text-xs font-bold py-1.5 rounded hover:bg-stone-700">Copy to Clipboard</button></div>
                            ) : (
                                <button onClick={() => handleGenerateAppeal(selectedClaim)} disabled={isGeneratingAppeal} className="w-full mt-2 bg-white border border-blue-200 text-blue-700 text-xs font-bold py-2 rounded-lg hover:bg-blue-50 transition-colors flex items-center justify-center">{isGeneratingAppeal ? <RefreshCw size={12} className="animate-spin mr-1"/> : <Mail size={12} className="mr-1"/>} Draft Appeal Letter</button>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-4"><p className="text-sm text-red-700 mb-3">Claim denied.</p><button onClick={() => handleAnalyzeDenial(selectedClaim)} disabled={isAnalyzingDenial} className="w-full bg-white text-red-700 border border-red-200 py-2 rounded-lg text-sm font-bold hover:bg-red-50 transition-colors flex items-center justify-center shadow-sm">{isAnalyzingDenial ? <><RefreshCw size={14} className="animate-spin mr-2"/> Thinking...</> : <><BrainCircuit size={14} className="mr-2"/> Analyze with AI</>}</button></div>
                    )}
                </div>
            )}
            <div className="bg-stone-50 p-4 rounded-xl border border-stone-100">
              <div className="flex justify-between mb-2"><span className="text-xs text-stone-500 uppercase tracking-wide">Status</span>{getStatusBadge(selectedClaim.status)}</div>
              <div className="flex justify-between mb-2"><span className="text-xs text-stone-500 uppercase tracking-wide">Billed Amount</span><span className="font-bold text-stone-900">${selectedClaim.amount.toFixed(2)}</span></div>
              <div className="flex justify-between border-t border-stone-200 pt-2"><span className="text-xs text-stone-500 uppercase tracking-wide">Outstanding Balance</span><span className="font-bold text-stone-900">${(selectedClaim.amount - (selectedClaim.paidAmount || 0)).toFixed(2)}</span></div>
            </div>
            {selectedClaim.scrubFailures.length > 0 ? (
              <div><h4 className="font-bold text-stone-800 mb-3 flex items-center"><AlertOctagon size={16} className="text-amber-500 mr-2" /> Scrubber Issues</h4>
                <div className="space-y-3">{selectedClaim.scrubFailures.map((fail, i) => (<div key={i} className="bg-white border border-stone-200 p-3 rounded-lg text-sm shadow-sm flex flex-col gap-2"><div className="flex items-start"><XCircle size={16} className="text-red-500 mr-2 mt-0.5 flex-shrink-0" /><div><p className="font-bold text-xs uppercase mb-1 text-red-700">{fail.severity} Priority</p><p className="text-stone-600">{fail.message}</p></div></div>{onNavigate && fail.message.includes('Signature') && <button onClick={() => onNavigate('notes', selectedClaim.sessionId)} className="ml-auto text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded font-bold hover:bg-indigo-100 flex items-center">Sign Note <ArrowUpRight size={10} className="ml-1"/></button>}</div>))}</div>
              </div>
            ) : null}
          </div>
          <div className="pt-6 border-t border-stone-200 space-y-3">
             {['SUBMITTED','PARTIAL','DENIED'].includes(selectedClaim.status) && <button onClick={() => setPaymentModalOpen(true)} className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 shadow-lg flex items-center justify-center"><CreditCard size={18} className="mr-2" /> Post Payment</button>}
             {selectedClaim.status === 'SCRUBBED' && <button onClick={() => handleSubmit(selectedClaim.id)} className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700">Submit Claim</button>}
             {selectedClaim.status === 'DRAFT' && <button onClick={handleScrub} className="w-full bg-stone-100 text-stone-700 py-3 rounded-xl font-bold hover:bg-stone-200">Validate Claim</button>}
             {selectedClaim.status === 'DENIED' && selectedClaim.denialPrediction && <button onClick={() => handleAIFix(selectedClaim)} disabled={isFixing} className="w-full bg-stone-900 text-white py-3 rounded-xl font-bold hover:bg-stone-800 transition-colors flex items-center justify-center shadow-lg">{isFixing ? <>Applying Fix...</> : <>Apply AI Fix & Resubmit <ArrowRight size={16} className="ml-2" /></>}</button>}
          </div>
        </div>
      )}
      {selectedClaim && <PaymentModal isOpen={paymentModalOpen} onClose={() => setPaymentModalOpen(false)} claim={selectedClaim} onSave={handlePaymentSave} />}
    </div>
  );
};

export default Billing;
