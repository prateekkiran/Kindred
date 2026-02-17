
import React, { useState } from 'react';
import { Authorization, EVVLog } from '../types';
import { Shield, AlertTriangle, CheckCircle2, MapPin, Clock, Lock, FileCheck, RefreshCw } from 'lucide-react';
import EVVAuditModal from '../components/EVVAuditModal';
import AuthRenewalModal from '../components/AuthRenewalModal';
import RenewalReportModal from '../components/RenewalReportModal';
import { BlurFade } from '../components/ReactBits';

interface ComplianceProps {
  authorizations: Authorization[];
  evvLogs: EVVLog[];
  onRenewAuth?: (id: string, newTotal: number, newEndDate: string) => void;
}

const Compliance: React.FC<ComplianceProps> = ({ authorizations, evvLogs, onRenewAuth }) => {
  const [activeTab, setActiveTab] = useState<'auths' | 'evv'>('auths');
  const [selectedEVV, setSelectedEVV] = useState<EVVLog | null>(null);
  const [renewAuth, setRenewAuth] = useState<Authorization | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const getUtilizationColor = (used: number, total: number) => {
    const percentage = (used / total) * 100;
    if (percentage > 95) return 'bg-inverse-02'; // Critical red
    if (percentage > 85) return 'bg-amber-500'; // Warning
    return 'bg-emerald-500'; // Healthy
  };

  const getAuthStatusBadge = (status: Authorization['status']) => {
    switch (status) {
      case 'ACTIVE':
        return <span className="bg-emerald-100 text-emerald-800 text-xs px-2 py-1 rounded-full font-bold">ACTIVE</span>;
      case 'WARNING':
        return <span className="bg-amber-100 text-amber-800 text-xs px-2 py-1 rounded-full font-bold flex items-center"><AlertTriangle size={12} className="mr-1"/> AT RISK</span>;
      case 'EXPIRED':
      case 'EXHAUSTED':
        return <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full font-bold">CRITICAL</span>;
      default:
        return null;
    }
  };

  const getEVVStatusBadge = (status: EVVLog['status']) => {
    switch (status) {
      case 'COMPLIANT':
        return <span className="bg-emerald-50 text-emerald-700 text-xs px-2 py-1 rounded-full font-bold border border-emerald-100">VERIFIED</span>;
      case 'NON_COMPLIANT':
        return <span className="bg-red-50 text-red-700 text-xs px-2 py-1 rounded-full font-bold border border-red-100">GPS MISMATCH</span>;
      case 'MISSING_DATA':
        return <span className="bg-amber-50 text-amber-700 text-xs px-2 py-1 rounded-full font-bold border border-amber-100">MISSING SIG</span>;
    }
  };

  const handleRenewSubmit = (id: string, total: number, end: string) => {
      if (onRenewAuth) {
          onRenewAuth(id, total, end);
      }
      setRenewAuth(null);
  }

  return (
    <div className="p-8 w-full max-w-full">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-stone-900 flex items-center">
          <Shield className="mr-3 text-indigo-600" size={32} />
          Compliance & Authorizations
        </h1>
        <p className="text-stone-500 mt-2">Monitor billing authorization burn-down and EVV integrity.</p>
      </header>

      {/* Tabs */}
      <div className="flex space-x-1 bg-stone-100 p-1 rounded-xl w-fit mb-8">
        <button
          onClick={() => setActiveTab('auths')}
          className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'auths' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-700'
          }`}
        >
          Authorization Watchtower
        </button>
        <button
          onClick={() => setActiveTab('evv')}
          className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'evv' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-700'
          }`}
        >
          EVV Monitor
        </button>
      </div>

      {activeTab === 'auths' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {authorizations.map((auth, idx) => {
            const utilizationPercent = Math.round((auth.usedHours / auth.totalHours) * 100);
            return (
              <BlurFade key={auth.id} delay={idx * 0.05}>
              <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group h-full">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-lg text-stone-900">{auth.clientName}</h3>
                    <p className="text-sm text-stone-500">{auth.payer} • {auth.serviceCode}</p>
                  </div>
                  {getAuthStatusBadge(auth.status)}
                </div>

                <div className="mb-6">
                  <div className="flex justify-between text-xs font-bold text-stone-500 mb-2 uppercase tracking-wide">
                    <span>Utilization</span>
                    <span>{utilizationPercent}%</span>
                  </div>
                  <div className="w-full bg-stone-100 h-3 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ${getUtilizationColor(auth.usedHours, auth.totalHours)}`}
                      style={{ width: `${utilizationPercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between mt-2 text-sm">
                    <span className="font-mono text-stone-700">{auth.usedHours.toFixed(1)} <span className="text-stone-400">used</span></span>
                    <span className="font-mono text-stone-400">/ {auth.totalHours} total</span>
                  </div>
                </div>

                <div className="bg-stone-50 rounded-xl p-3 flex justify-between items-center text-xs text-stone-600 border border-stone-100">
                   <div className="flex items-center">
                     <Clock size={14} className="mr-2 text-stone-400" />
                     Expires: {new Date(auth.endDate).toLocaleDateString()}
                   </div>
                   <button 
                     onClick={() => setRenewAuth(auth)}
                     className="text-indigo-600 font-bold hover:underline flex items-center hover:bg-indigo-50 px-2 py-1 rounded transition-colors"
                   >
                      Renew <RefreshCw size={12} className="ml-1" />
                   </button>
                </div>
              </div>
              </BlurFade>
            );
          })}
          
          {/* Summary Card */}
          <BlurFade delay={authorizations.length * 0.05}>
          <div className="bg-indigo-600 rounded-2xl p-6 text-white flex flex-col justify-center items-center text-center shadow-lg shadow-indigo-200 h-full">
             <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mb-4">
                <FileCheck size={24} />
             </div>
             <h3 className="font-bold text-xl mb-2">Authorization Health</h3>
             <p className="text-indigo-100 text-sm mb-6">
               Clients approaching exhaustion thresholds will appear here.
             </p>
             <button 
                onClick={() => setReportModalOpen(true)}
                className="bg-white text-indigo-600 px-6 py-2 rounded-xl font-bold hover:bg-indigo-50 transition-colors w-full"
             >
               Run Renewal Report
             </button>
          </div>
          </BlurFade>
        </div>
      )}

      {activeTab === 'evv' && (
        <BlurFade delay={0.2}>
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-stone-50 text-stone-500 text-xs font-bold uppercase tracking-wider border-b border-stone-100">
                <tr>
                  <th className="p-4">Staff & Client</th>
                  <th className="p-4">Time & Location</th>
                  <th className="p-4">Validation</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {evvLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-stone-50 transition-colors group">
                    <td className="p-4">
                      <p className="font-bold text-stone-900 text-sm">{log.staffName}</p>
                      <p className="text-xs text-stone-500">with {log.clientName}</p>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center text-sm text-stone-600 mb-1">
                        <Clock size={14} className="mr-2 text-stone-400" />
                        {new Date(log.checkInTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - {new Date(log.checkOutTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </div>
                      <div className="flex items-center text-xs text-stone-500">
                        <MapPin size={14} className="mr-2 text-stone-400" />
                        {log.locationName}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex space-x-2">
                        <div className={`flex items-center px-2 py-1 rounded border text-xs font-bold ${log.gpsMatch ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-red-50 border-red-100 text-red-700'}`}>
                           GPS
                           {log.gpsMatch ? <CheckCircle2 size={12} className="ml-1"/> : <AlertTriangle size={12} className="ml-1"/>}
                        </div>
                        <div className={`flex items-center px-2 py-1 rounded border text-xs font-bold ${log.signatureCaptured ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-amber-50 border-amber-100 text-amber-700'}`}>
                           SIG
                           {log.signatureCaptured ? <CheckCircle2 size={12} className="ml-1"/> : <Lock size={12} className="ml-1"/>}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      {getEVVStatusBadge(log.status)}
                    </td>
                    <td className="p-4">
                       <button 
                         onClick={() => setSelectedEVV(log)}
                         className="text-stone-400 hover:text-indigo-600 font-bold text-xs border border-stone-200 px-3 py-1.5 rounded-lg hover:border-indigo-200 transition-colors"
                       >
                         Audit
                       </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="bg-stone-50 p-4 text-center border-t border-stone-100">
            <p className="text-xs text-stone-500">
              Showing recent EVV captures. Data is immutable per 21st Century Cures Act.
            </p>
          </div>
        </div>
        </BlurFade>
      )}

      {selectedEVV && (
          <EVVAuditModal 
            isOpen={!!selectedEVV}
            onClose={() => setSelectedEVV(null)}
            evvLog={selectedEVV}
          />
      )}

      {renewAuth && (
          <AuthRenewalModal 
            isOpen={!!renewAuth}
            onClose={() => setRenewAuth(null)}
            auth={renewAuth}
            onRenew={handleRenewSubmit}
          />
      )}

      <RenewalReportModal 
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        authorizations={authorizations}
      />
    </div>
  );
};

export default Compliance;
