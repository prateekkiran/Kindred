
import React from 'react';
import { EVVLog } from '../types';
import { X, MapPin, CheckCircle2, AlertTriangle, Smartphone, Clock } from 'lucide-react';

interface EVVAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  evvLog: EVVLog;
}

const EVVAuditModal: React.FC<EVVAuditModalProps> = ({ isOpen, onClose, evvLog }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-stone-900 p-6 text-white flex justify-between items-start">
           <div>
              <div className="flex items-center space-x-2 mb-1">
                 <Smartphone size={18} className="text-indigo-400" />
                 <h3 className="font-bold text-lg">EVV Digital Proof</h3>
              </div>
              <p className="text-xs text-stone-400 font-mono">ID: {evvLog.id}</p>
           </div>
           <button onClick={onClose} className="text-stone-400 hover:text-white transition-colors">
              <X size={24} />
           </button>
        </div>

        {/* Mock Map View */}
        <div className="h-48 bg-stone-200 relative w-full overflow-hidden">
             {/* Mock Map Pattern */}
             <div className="absolute inset-0 opacity-20" style={{backgroundImage: 'radial-gradient(#444 1px, transparent 1px)', backgroundSize: '20px 20px'}}></div>
             
             {/* Pin */}
             <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center animate-bounce">
                <MapPin size={32} className={evvLog.gpsMatch ? "text-emerald-600" : "text-red-600"} fill="currentColor" />
                <div className="bg-white px-2 py-1 rounded shadow-md text-[10px] font-bold mt-1">
                    {evvLog.locationName}
                </div>
             </div>
             
             {/* Status Overlay */}
             <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur px-3 py-1.5 rounded-lg border border-stone-200 shadow-sm flex items-center space-x-2">
                 {evvLog.gpsMatch ? (
                     <CheckCircle2 size={16} className="text-emerald-500" />
                 ) : (
                     <AlertTriangle size={16} className="text-red-500" />
                 )}
                 <span className={`text-xs font-bold ${evvLog.gpsMatch ? 'text-emerald-800' : 'text-red-800'}`}>
                    {evvLog.gpsMatch ? 'GPS MATCHED' : 'LOCATION MISMATCH'}
                 </span>
             </div>
        </div>

        <div className="p-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
               <div className="p-3 bg-stone-50 rounded-xl border border-stone-100">
                  <span className="text-xs font-bold text-stone-400 uppercase block mb-1">Check In</span>
                  <div className="flex items-center text-stone-800 font-mono text-sm font-bold">
                     <Clock size={14} className="mr-2 text-indigo-500" />
                     {new Date(evvLog.checkInTime).toLocaleTimeString()}
                  </div>
               </div>
               <div className="p-3 bg-stone-50 rounded-xl border border-stone-100">
                  <span className="text-xs font-bold text-stone-400 uppercase block mb-1">Check Out</span>
                  <div className="flex items-center text-stone-800 font-mono text-sm font-bold">
                     <Clock size={14} className="mr-2 text-indigo-500" />
                     {new Date(evvLog.checkOutTime).toLocaleTimeString()}
                  </div>
               </div>
            </div>

            <div className="border-t border-stone-100 pt-4">
                <h4 className="text-xs font-bold text-stone-500 uppercase mb-3">Electronic Signature</h4>
                <div className="h-24 bg-stone-50 rounded-xl border-2 border-dashed border-stone-200 flex items-center justify-center relative">
                    {evvLog.signatureCaptured ? (
                        <span className="font-handwriting text-2xl text-stone-800 italic font-bold opacity-70 rotate-[-5deg]">
                            {evvLog.clientName} Parent
                        </span>
                    ) : (
                        <span className="flex items-center text-stone-400 text-sm font-bold">
                            <AlertTriangle size={16} className="mr-2" /> Signature Missing
                        </span>
                    )}
                    {evvLog.signatureCaptured && (
                         <div className="absolute bottom-2 right-2 text-[10px] text-emerald-600 font-bold flex items-center">
                             <CheckCircle2 size={10} className="mr-1" /> VERIFIED
                         </div>
                    )}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default EVVAuditModal;
