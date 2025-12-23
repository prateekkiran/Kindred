
import React, { useState } from 'react';
import { X, Save, ClipboardList } from 'lucide-react';

interface ABCModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (entry: { antecedent: string, behavior: string, consequence: string, timestamp: number }) => void;
}

const ABCModal: React.FC<ABCModalProps> = ({ isOpen, onClose, onSave }) => {
  const [antecedent, setAntecedent] = useState('');
  const [behavior, setBehavior] = useState('');
  const [consequence, setConsequence] = useState('');

  if (!isOpen) return null;

  const handleSubmit = () => {
    onSave({
        antecedent,
        behavior,
        consequence,
        timestamp: Date.now()
    });
    setAntecedent('');
    setBehavior('');
    setConsequence('');
    onClose();
  };

  const commonAntecedents = ["Demand Placed", "Transition", "Denied Access", "Divided Attention", "Alone/Down Time"];
  const commonConsequences = ["Escape/Avoidance", "Attention Given", "Tangible Given", "Sensory/Automatic", "Redirection"];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden m-4">
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div className="flex items-center space-x-2">
             <div className="bg-indigo-100 p-1.5 rounded-lg text-indigo-600">
                <ClipboardList size={18} />
             </div>
             <h3 className="font-bold text-lg text-stone-800">ABC Data Collection</h3>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
            
            {/* Antecedent */}
            <div>
                <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Antecedent (What happened before?)</label>
                <div className="flex flex-wrap gap-2 mb-3">
                    {commonAntecedents.map(opt => (
                        <button 
                            key={opt}
                            onClick={() => setAntecedent(opt)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${antecedent === opt ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-stone-600 border-stone-200 hover:border-indigo-300'}`}
                        >
                            {opt}
                        </button>
                    ))}
                </div>
                <input 
                    type="text" 
                    value={antecedent}
                    onChange={(e) => setAntecedent(e.target.value)}
                    placeholder="Or type specific trigger..."
                    className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
            </div>

            {/* Behavior */}
            <div>
                <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Behavior</label>
                <input 
                    type="text" 
                    value={behavior}
                    onChange={(e) => setBehavior(e.target.value)}
                    placeholder="Describe the behavior..."
                    className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-bold text-stone-800"
                />
            </div>

            {/* Consequence */}
            <div>
                <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Consequence (What happened after?)</label>
                <div className="flex flex-wrap gap-2 mb-3">
                    {commonConsequences.map(opt => (
                        <button 
                            key={opt}
                            onClick={() => setConsequence(opt)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${consequence === opt ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-stone-600 border-stone-200 hover:border-indigo-300'}`}
                        >
                            {opt}
                        </button>
                    ))}
                </div>
                <input 
                    type="text" 
                    value={consequence}
                    onChange={(e) => setConsequence(e.target.value)}
                    placeholder="Or type specific consequence..."
                    className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                />
            </div>

        </div>

        <div className="px-6 py-4 bg-stone-50 border-t border-stone-100 flex justify-end space-x-3">
           <button onClick={onClose} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700">Cancel</button>
           <button 
             onClick={handleSubmit}
             disabled={!behavior}
             className="bg-stone-900 text-white px-6 py-2 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg flex items-center disabled:opacity-50"
           >
             <Save size={18} className="mr-2" /> Save Entry
           </button>
        </div>
      </div>
    </div>
  );
};

export default ABCModal;
