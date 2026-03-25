
import React, { useState } from 'react';
import { Authorization } from '../types';
import { X, FileText, BrainCircuit, AlertTriangle, RefreshCw, CheckCircle2 } from 'lucide-react';
import { generateRenewalJustification } from '../services/geminiService';

interface RenewalReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  authorizations: Authorization[];
}

const RenewalReportModal: React.FC<RenewalReportModalProps> = ({ isOpen, onClose, authorizations }) => {
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [justifications, setJustifications] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  // Filter for auths that are close to expiring or exhausted
  const expiringAuths = authorizations.filter(auth => {
      const utilization = auth.totalHours > 0 ? auth.usedHours / auth.totalHours : 0;
      const daysLeft = Math.ceil((new Date(auth.endDate).getTime() - Date.now()) / (1000 * 3600 * 24));
      return utilization > 0.85 || daysLeft < 45 || auth.status === 'WARNING';
  });

  const handleGenerate = async (auth: Authorization) => {
      setProcessingId(auth.id);
      const justification = await generateRenewalJustification(auth);
      setJustifications(prev => ({ ...prev, [auth.id]: justification }));
      setProcessingId(null);
  };

  const handleExport = () => {
      const reportDate = new Date().toLocaleDateString();
      let content = `AUTHORIZATION RENEWAL REPORT\nGenerated: ${reportDate}\n\n`;
      content += `TOTAL AT-RISK AUTHORIZATIONS: ${expiringAuths.length}\n`;
      content += "========================================================\n\n";

      if (expiringAuths.length === 0) {
          content += "No critical authorizations pending renewal.\n";
      } else {
          expiringAuths.forEach((auth, index) => {
              const percent = auth.totalHours > 0 ? Math.round((auth.usedHours / auth.totalHours) * 100) : 0;
              const daysLeft = Math.ceil((new Date(auth.endDate).getTime() - Date.now()) / (1000 * 3600 * 24));
              
              content += `${index + 1}. CLIENT: ${auth.clientName.toUpperCase()}\n`;
              content += `   Payer: ${auth.payer} | Code: ${auth.serviceCode}\n`;
              content += `   Status: ${percent}% Utilized | Expires: ${new Date(auth.endDate).toLocaleDateString()} (${daysLeft} days left)\n`;
              content += `   Usage: ${auth.usedHours.toFixed(1)} / ${auth.totalHours} hours\n`;
              
              if (justifications[auth.id]) {
                  content += `   \n   CLINICAL JUSTIFICATION (AI DRAFT):\n   ${justifications[auth.id].replace(/\n/g, '\n   ')}\n`;
              }
              content += "\n--------------------------------------------------------\n\n";
          });
      }

      // Create downloadable blob
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Auth_Renewal_Report_${new Date().toISOString().split('T')[0]}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
        <div className="bg-stone-900 p-6 text-white flex justify-between items-start">
           <div>
              <div className="flex items-center space-x-2 mb-1">
                 <FileText size={20} className="text-indigo-400" />
                 <h3 className="font-bold text-xl">Authorization Renewal Report</h3>
              </div>
              <p className="text-stone-400 text-sm">Automated analysis of {expiringAuths.length} at-risk authorizations.</p>
           </div>
           <button onClick={onClose} className="text-stone-400 hover:text-white transition-colors">
              <X size={24} />
           </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-stone-50 space-y-4">
            {expiringAuths.length === 0 ? (
                <div className="text-center py-12">
                    <CheckCircle2 size={48} className="text-emerald-500 mx-auto mb-4" />
                    <h4 className="text-xl font-bold text-stone-800">All Clear!</h4>
                    <p className="text-stone-500">No authorizations require immediate attention.</p>
                </div>
            ) : (
                expiringAuths.map(auth => {
                    const percent = auth.totalHours > 0 ? Math.round((auth.usedHours / auth.totalHours) * 100) : 0;
                    const isGenerated = !!justifications[auth.id];
                    const isThinking = processingId === auth.id;

                    return (
                        <div key={auth.id} className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
                            <div className="p-4 border-b border-stone-100 flex justify-between items-center bg-white">
                                <div>
                                    <h4 className="font-bold text-stone-800">{auth.clientName}</h4>
                                    <div className="flex items-center text-xs text-stone-500 mt-1 space-x-2">
                                        <span className="font-mono bg-stone-100 px-1.5 py-0.5 rounded">{auth.serviceCode}</span>
                                        <span>•</span>
                                        <span>Exp: {new Date(auth.endDate).toLocaleDateString()}</span>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="flex items-center justify-end space-x-2 mb-1">
                                        <span className={`text-sm font-bold ${percent > 90 ? 'text-red-600' : 'text-amber-600'}`}>{percent}% Used</span>
                                        {percent > 90 && <AlertTriangle size={14} className="text-red-500" />}
                                    </div>
                                    <div className="w-32 h-1.5 bg-stone-100 rounded-full overflow-hidden ml-auto">
                                        <div className={`h-full ${percent > 90 ? 'bg-red-500' : 'bg-amber-500'}`} style={{width: `${percent}%`}}></div>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 bg-stone-50/50">
                                {isGenerated ? (
                                    <div className="animate-in fade-in slide-in-from-top-2">
                                        <div className="flex items-center space-x-2 mb-2 text-indigo-700">
                                            <BrainCircuit size={16} />
                                            <span className="text-xs font-bold uppercase">AI Medical Justification</span>
                                        </div>
                                        <textarea 
                                            readOnly 
                                            className="w-full h-32 p-3 text-sm text-stone-700 bg-white border border-stone-200 rounded-lg resize-none focus:outline-none"
                                            value={justifications[auth.id]}
                                        />
                                        <div className="flex justify-end mt-2">
                                            <button className="text-xs font-bold text-stone-500 hover:text-indigo-600">Copy to Clipboard</button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs text-stone-500 italic">
                                            Use Thinking Mode to draft a clinical justification based on utilization data.
                                        </p>
                                        <button 
                                            onClick={() => handleGenerate(auth)}
                                            disabled={isThinking}
                                            className="flex items-center px-4 py-2 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-lg text-sm font-bold hover:bg-indigo-100 transition-colors disabled:opacity-50"
                                        >
                                            {isThinking ? (
                                                <><RefreshCw size={16} className="animate-spin mr-2" /> Thinking...</>
                                            ) : (
                                                <><BrainCircuit size={16} className="mr-2" /> Draft Justification</>
                                            )}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })
            )}
        </div>

        <div className="p-4 bg-white border-t border-stone-200 flex justify-end space-x-3">
            <button onClick={onClose} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700">Close</button>
            <button 
                onClick={handleExport}
                className="px-6 py-2 bg-stone-900 text-white font-bold rounded-xl hover:bg-stone-800 transition-colors shadow-lg"
            >
                Export Report (.txt)
            </button>
        </div>
      </div>
    </div>
  );
};

export default RenewalReportModal;
