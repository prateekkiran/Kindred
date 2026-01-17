
import React from 'react';
import { AssentStatus, Session } from '../types';
import { Heart, HeartCrack, HelpCircle, History } from 'lucide-react';

interface AssentTrackerProps {
  status: AssentStatus;
  onChange: (status: AssentStatus) => void;
  logs?: Session['assentLogs'];
}

const AssentTracker: React.FC<AssentTrackerProps> = ({ status, onChange, logs = [] }) => {
  
  const withdrawnCount = logs.filter(l => l.status === AssentStatus.WITHDRAWN).length;

  return (
    <div className={`p-4 rounded-xl border-2 transition-all ${
        status === AssentStatus.WITHDRAWN 
        ? 'bg-red-50 border-red-200 shadow-inner' 
        : status === AssentStatus.GIVEN 
            ? 'bg-emerald-50 border-emerald-200' 
            : 'bg-stone-50 border-stone-200'
    }`}>
        <div className="flex justify-between items-center mb-4">
            <h4 className="text-xs font-bold text-stone-500 uppercase tracking-wide flex items-center">
                Learner Assent Monitoring
                <span className="ml-2 text-[10px] bg-stone-200 text-stone-600 px-1.5 py-0.5 rounded-full flex items-center" title="Times withdrawn this session">
                    <History size={10} className="mr-1"/> {withdrawnCount}
                </span>
            </h4>
            {status === AssentStatus.WITHDRAWN && (
                <span className="text-xs font-bold text-red-600 animate-pulse bg-red-100 px-2 py-1 rounded">
                    STOP: Assent Withdrawn
                </span>
            )}
        </div>

        <div className="grid grid-cols-3 gap-2">
            <button 
                onClick={() => onChange(AssentStatus.GIVEN)}
                className={`py-3 rounded-lg border flex flex-col items-center justify-center transition-all ${
                    status === AssentStatus.GIVEN 
                    ? 'bg-emerald-500 text-white border-emerald-600 shadow-md transform scale-105' 
                    : 'bg-white text-stone-500 border-stone-200 hover:bg-emerald-50 hover:text-emerald-600'
                }`}
            >
                <Heart size={20} className="mb-1" fill={status === AssentStatus.GIVEN ? "currentColor" : "none"} />
                <span className="text-[10px] font-bold uppercase">Given</span>
            </button>

            <button 
                onClick={() => onChange(AssentStatus.WITHDRAWN)}
                className={`py-3 rounded-lg border flex flex-col items-center justify-center transition-all ${
                    status === AssentStatus.WITHDRAWN 
                    ? 'bg-red-500 text-white border-red-600 shadow-md transform scale-105' 
                    : 'bg-white text-stone-500 border-stone-200 hover:bg-red-50 hover:text-red-600'
                }`}
            >
                <HeartCrack size={20} className="mb-1" />
                <span className="text-[10px] font-bold uppercase">Withdrawn</span>
            </button>

            <button 
                onClick={() => onChange(AssentStatus.UNKNOWN)}
                className={`py-3 rounded-lg border flex flex-col items-center justify-center transition-all ${
                    status === AssentStatus.UNKNOWN 
                    ? 'bg-stone-500 text-white border-stone-600 shadow-md' 
                    : 'bg-white text-stone-500 border-stone-200 hover:bg-stone-100'
                }`}
            >
                <HelpCircle size={20} className="mb-1" />
                <span className="text-[10px] font-bold uppercase">Unclear</span>
            </button>
        </div>
        
        {status === AssentStatus.WITHDRAWN && (
            <div className="mt-3 p-3 bg-red-100/50 rounded-lg border border-red-100 text-xs text-red-800">
                <strong>Protocol:</strong> Pause all demands. Enrich environment. Wait for spontaneous re-engagement (approx 2 mins) before re-presenting SD.
            </div>
        )}
    </div>
  );
};

export default AssentTracker;
