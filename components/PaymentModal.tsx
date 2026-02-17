
import React, { useState } from 'react';
import { Claim, Payment } from '../types';
import { X, DollarSign, CreditCard, Calendar } from 'lucide-react';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  claim: Claim;
  onSave: (payment: Payment) => void;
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

const PaymentModal: React.FC<PaymentModalProps> = ({ isOpen, onClose, claim, onSave }) => {
  const [amount, setAmount] = useState<number>(claim.amount - (claim.paidAmount || 0));
  const [reference, setReference] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [type, setType] = useState<'ERA' | 'CHECK' | 'PATIENT_PAYMENT'>('ERA');

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (amount <= 0) return;
    
    const newPayment: Payment = {
      id: generateUUID(),
      claimId: claim.id,
      amount,
      date,
      referenceNumber: reference,
      type
    };
    onSave(newPayment);
    onClose();
  };

  const remainingBalance = claim.amount - (claim.paidAmount || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
             <h3 className="font-bold text-lg text-stone-800">Post Payment</h3>
             <p className="text-xs text-stone-500">Claim #{claim.id} • {claim.payer}</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Summary Card */}
          <div className="bg-stone-50 p-4 rounded-xl border border-stone-100 flex justify-between items-center">
            <div>
              <span className="text-xs font-bold text-stone-400 uppercase">Current Balance</span>
              <div className="text-xl font-bold text-stone-800">${remainingBalance.toFixed(2)}</div>
            </div>
            <div>
               <span className="text-xs font-bold text-stone-400 uppercase">Claim Total</span>
               <div className="text-sm font-bold text-stone-600 text-right">${claim.amount.toFixed(2)}</div>
            </div>
          </div>

          <div>
             <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Payment Amount</label>
             <div className="relative">
                <DollarSign size={18} className="absolute left-3 top-3 text-stone-400" />
                <input 
                  type="number" 
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full pl-10 p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-lg"
                  max={remainingBalance}
                />
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Ref / Check #</label>
                <input 
                  type="text" 
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className="w-full p-3 bg-white border border-stone-200 rounded-xl outline-none text-sm"
                  placeholder="e.g. 9876543"
                />
             </div>
             <div>
                <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Payment Date</label>
                <input 
                  type="date" 
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full p-3 bg-white border border-stone-200 rounded-xl outline-none text-sm"
                />
             </div>
          </div>

          <div>
             <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Payment Type</label>
             <div className="flex space-x-2">
                {(['ERA', 'CHECK', 'PATIENT_PAYMENT'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setType(t)}
                    className={`flex-1 py-2 rounded-lg border text-[10px] font-bold transition-all ${
                      type === t
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                        : 'bg-white text-stone-500 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    {t.replace('_', ' ')}
                  </button>
                ))}
             </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-stone-50 border-t border-stone-100 flex justify-end">
           <button onClick={onClose} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700 mr-2">Cancel</button>
           <button 
             onClick={handleSubmit}
             className="bg-emerald-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 flex items-center"
           >
             <CreditCard size={18} className="mr-2" /> Post Payment
           </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;
