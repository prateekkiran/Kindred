
import React from 'react';
import { Session, TrialResponse } from '../types';
import { X, Clock, MapPin, User, FileText, CheckCircle2, Activity } from 'lucide-react';

interface SessionDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: Session;
}

const SessionDetailModal: React.FC<SessionDetailModalProps> = ({ isOpen, onClose, session }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
             <h3 className="font-bold text-lg text-stone-800">Session Record</h3>
             <p className="text-xs text-stone-500">ID: {session.id}</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6">
           {/* Header Info */}
           <div className="flex justify-between items-start">
              <div>
                 <h2 className="text-2xl font-bold text-stone-900">{session.clientName}</h2>
                 <div className="flex items-center text-sm text-stone-500 mt-1">
                    <Clock size={14} className="mr-1" />
                    <span>{new Date(session.startTime).toLocaleString()}</span>
                    <span className="mx-2">•</span>
                    <span>{session.durationMinutes} min</span>
                 </div>
              </div>
              <div className="text-right">
                 <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-emerald-100 text-emerald-700`}>
                    {session.status}
                 </span>
                 <div className="mt-2 text-xs text-stone-400 flex items-center justify-end">
                    <MapPin size={12} className="mr-1" /> Home Visit
                 </div>
              </div>
           </div>

           {/* Targets Summary */}
           <div className="bg-stone-50 rounded-xl p-4 border border-stone-100">
              <h4 className="text-sm font-bold text-stone-700 mb-3 uppercase tracking-wide flex items-center">
                 <Activity size={16} className="mr-2 text-indigo-500" /> Clinical Targets
              </h4>
              <div className="space-y-2">
                 {session.targets.length === 0 ? (
                    <p className="text-sm text-stone-400 italic">No targets run during this session.</p>
                 ) : (
                    session.targets.map(target => {
                       const trialCount = target.trials.length;
                       const correct = target.trials.filter(t => t.response === 'CORRECT').length;
                       const percent = trialCount > 0 ? Math.round((correct / trialCount) * 100) : 0;
                       
                       return (
                          <div key={target.id} className="bg-white p-3 rounded-lg border border-stone-200 flex justify-between items-center">
                             <div>
                                <span className="text-xs font-bold text-stone-400 uppercase">{target.program}</span>
                                <p className="font-bold text-stone-800 text-sm">{target.name}</p>
                             </div>
                             <div className="text-right">
                                <span className={`text-lg font-bold ${percent >= 80 ? 'text-emerald-600' : 'text-stone-600'}`}>
                                   {percent}%
                                </span>
                                <p className="text-[10px] text-stone-400">{trialCount} trials</p>
                             </div>
                          </div>
                       );
                    })
                 )}
              </div>
           </div>

           {/* Notes Section */}
           <div>
              <h4 className="text-sm font-bold text-stone-700 mb-2 uppercase tracking-wide flex items-center">
                 <FileText size={16} className="mr-2 text-stone-400" /> Session Note
              </h4>
              <div className="p-5 bg-white border border-stone-200 rounded-xl text-stone-800 leading-relaxed text-sm whitespace-pre-wrap font-serif">
                 {session.notes || <span className="text-stone-300 italic">No narrative recorded.</span>}
              </div>
              <div className="mt-2 flex justify-end">
                 {session.signedByBCBA ? (
                    <span className="flex items-center text-xs font-bold text-emerald-600">
                       <CheckCircle2 size={12} className="mr-1" /> Signed by Supervisor
                    </span>
                 ) : (
                    <span className="text-xs font-bold text-amber-500">Pending Signature</span>
                 )}
              </div>
           </div>
        </div>

        <div className="px-6 py-4 border-t border-stone-100 bg-stone-50 text-right">
           <button onClick={onClose} className="px-6 py-2 bg-white border border-stone-200 rounded-xl font-bold text-stone-600 hover:bg-stone-100 transition-colors shadow-sm">
              Close
           </button>
        </div>
      </div>
    </div>
  );
};

export default SessionDetailModal;
