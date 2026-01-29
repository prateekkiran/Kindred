
import React, { useState } from 'react';
import { Payer } from '../types';
import { Plus, CreditCard, Building2, Calendar, ChevronRight } from 'lucide-react';
import PayerModal from '../components/PayerModal';

interface PayersProps {
  payers: Payer[];
  setPayers: React.Dispatch<React.SetStateAction<Payer[]>>;
}

const Payers: React.FC<PayersProps> = ({ payers, setPayers }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPayer, setSelectedPayer] = useState<Payer | null>(null);

  const handleSave = (payer: Payer) => {
      if (payers.some(p => p.id === payer.id)) {
          setPayers(prev => prev.map(p => p.id === payer.id ? payer : p));
      } else {
          setPayers(prev => [...prev, payer]);
      }
  };

  return (
    <div className="p-8 w-full max-w-full">
      <header className="mb-8 flex justify-between items-center">
        <div>
           <h1 className="text-3xl font-bold text-stone-900">Payer Master File</h1>
           <p className="text-stone-500 mt-2">Manage insurance contracts, fee schedules, and filing rules.</p>
        </div>
        <button 
            onClick={() => { setSelectedPayer(null); setIsModalOpen(true); }}
            className="bg-stone-900 text-white px-4 py-2 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg shadow-stone-200 flex items-center"
        >
            <Plus size={18} className="mr-2" /> Add Payer
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {payers.map(payer => (
              <div 
                key={payer.id}
                onClick={() => { setSelectedPayer(payer); setIsModalOpen(true); }}
                className="bg-white rounded-2xl border border-stone-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group p-6"
              >
                  <div className="flex justify-between items-start mb-4">
                      <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                          {payer.type === 'MEDICAID' ? <Building2 size={24} /> : <CreditCard size={24} />}
                      </div>
                      <span className="text-[10px] font-bold bg-stone-100 text-stone-500 px-2 py-1 rounded uppercase tracking-wide">
                          {payer.type}
                      </span>
                  </div>
                  
                  <h3 className="text-lg font-bold text-stone-900 mb-1 group-hover:text-indigo-600 transition-colors">{payer.name}</h3>
                  <p className="text-xs text-stone-500 mb-6 font-mono">ID: {payer.payerId || 'N/A'}</p>

                  <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm p-2 bg-stone-50 rounded-lg">
                          <span className="text-stone-500 flex items-center"><Calendar size={14} className="mr-2"/> Filing Limit</span>
                          <span className="font-bold text-stone-800">{payer.filingLimitDays} Days</span>
                      </div>
                      <div className="flex justify-between items-center text-sm p-2 bg-stone-50 rounded-lg">
                          <span className="text-stone-500">Fee Schedule</span>
                          <span className="font-bold text-stone-800">{payer.rates.length} Codes</span>
                      </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-stone-100 flex justify-end text-xs font-bold text-stone-400 group-hover:text-indigo-500 items-center">
                      Configure Rates <ChevronRight size={14} className="ml-1" />
                  </div>
              </div>
          ))}
      </div>

      <PayerModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        payer={selectedPayer}
        onSave={handleSave}
      />
    </div>
  );
};

export default Payers;
