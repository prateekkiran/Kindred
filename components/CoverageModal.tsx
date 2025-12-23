
import React from 'react';
import { X, UserCheck, MapPin, Battery } from 'lucide-react';
import { CoverageRecommendation } from '../types';

interface CoverageModalProps {
  isOpen: boolean;
  onClose: () => void;
  clientName: string;
  recommendations: CoverageRecommendation[];
  onSelect: (staffId: string) => void;
}

const CoverageModal: React.FC<CoverageModalProps> = ({ isOpen, onClose, clientName, recommendations, onSelect }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
             <h3 className="font-bold text-lg text-stone-800">Session Cancelled</h3>
             <p className="text-xs text-stone-500">AI Coverage Recommendations for {clientName}</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-stone-600 mb-2">
            The following staff have been matched based on location, clinical history, and burnout capacity.
          </p>

          {recommendations.map((rec) => (
            <div 
              key={rec.staffId} 
              className={`p-4 rounded-xl border-2 cursor-pointer transition-all hover:shadow-md relative overflow-hidden group
                ${rec.matchScore > 80 ? 'border-emerald-100 bg-white hover:border-emerald-300' : 'border-stone-100 bg-stone-50 hover:bg-white'}
              `}
              onClick={() => onSelect(rec.staffId)}
            >
              {rec.matchScore > 85 && (
                  <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-bl-lg">
                      BEST MATCH
                  </div>
              )}

              <div className="flex justify-between items-start">
                 <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-full bg-stone-200 flex items-center justify-center text-stone-600 font-bold">
                        {rec.staffName.charAt(0)}
                    </div>
                    <div>
                        <h4 className="font-bold text-stone-800">{rec.staffName}</h4>
                        <div className="flex items-center text-xs text-stone-500 space-x-3 mt-1">
                            <span className="flex items-center"><MapPin size={12} className="mr-1"/> {rec.travelDistanceMinutes} min away</span>
                            <span className={`flex items-center font-semibold ${rec.impactOnBurnout === 'HIGH' ? 'text-red-600' : 'text-emerald-600'}`}>
                                <Battery size={12} className="mr-1"/> {rec.impactOnBurnout} Load
                            </span>
                        </div>
                    </div>
                 </div>
                 <div className="text-right">
                    <span className="text-2xl font-bold text-indigo-600">{rec.matchScore}%</span>
                    <p className="text-[10px] text-stone-400 uppercase tracking-wide">Match</p>
                 </div>
              </div>
              
              <div className="mt-3 pt-3 border-t border-stone-100 text-xs text-stone-500 flex items-start">
                  <UserCheck size={14} className="mr-2 text-indigo-500 mt-0.5 flex-shrink-0" />
                  {rec.reason}
              </div>
            </div>
          ))}
        </div>

        <div className="px-6 py-4 bg-stone-50 border-t border-stone-100 flex justify-end">
           <button onClick={onClose} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700">Skip Coverage</button>
        </div>
      </div>
    </div>
  );
};

export default CoverageModal;
